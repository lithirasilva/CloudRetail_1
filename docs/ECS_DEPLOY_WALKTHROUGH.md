# Phase 2: ECS Deploy Walkthrough

Deploy CloudRetail backend to AWS ECS (Fargate) with ALB and RDS. Region used: **ap-south-1**. Replace `YOUR_AWS_ACCOUNT_ID` and any placeholder values with your own.

---

## Prerequisites

- AWS CLI installed and configured (`aws configure`)
- Docker installed and running
- RDS instance `cloudretail-db` in **ap-south-1** (and its security group allows ECS)
- Same VPC for ECS and RDS (or peering/security groups so ECS can reach RDS on 5432)

---

## Step 1: Get your AWS account ID and set variables

```bash
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export AWS_REGION=ap-south-1
export ECR_PREFIX=$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com
export RDS_URL="postgresql://cloudretail:cloudretail123@cloudretail-db.ch8qwac8k0e2.ap-south-1.rds.amazonaws.com:5432/cloudretail"
```

(On Windows CMD: use `set AWS_ACCOUNT_ID=...` etc. and run the `aws sts` command to get the account ID.)

---

## Step 2: Create ECR repositories and push images

**2.1 Create repos**

```bash
aws ecr create-repository --repository-name cloudretail/api-gateway --region $AWS_REGION
aws ecr create-repository --repository-name cloudretail/auth-service --region $AWS_REGION
aws ecr create-repository --repository-name cloudretail/product-service --region $AWS_REGION
aws ecr create-repository --repository-name cloudretail/order-service --region $AWS_REGION
```

**2.2 Log in to ECR**

```bash
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR_PREFIX
```

**2.3 Build and push (from project root)**

```bash
# Api-gateway (ECS config with service discovery)
docker build -f api-gateway/Dockerfile.ecs -t cloudretail/api-gateway ./api-gateway
docker tag cloudretail/api-gateway:latest $ECR_PREFIX/cloudretail/api-gateway:latest
docker push $ECR_PREFIX/cloudretail/api-gateway:latest

# Auth service
docker build -t cloudretail/auth-service ./auth-service
docker tag cloudretail/auth-service:latest $ECR_PREFIX/cloudretail/auth-service:latest
docker push $ECR_PREFIX/cloudretail/auth-service:latest

# Product service
docker build -t cloudretail/product-service ./product-service
docker tag cloudretail/product-service:latest $ECR_PREFIX/cloudretail/product-service:latest
docker push $ECR_PREFIX/cloudretail/product-service:latest

# Order service
docker build -t cloudretail/order-service ./order-service
docker tag cloudretail/order-service:latest $ECR_PREFIX/cloudretail/order-service:latest
docker push $ECR_PREFIX/cloudretail/order-service:latest
```

---

## Step 3: VPC and networking

Use **default VPC** (or a VPC where RDS is reachable). Note:

- **Subnets:** at least 2 private (or public) subnets in different AZs for Fargate.
- **RDS:** Must be in the same VPC or reachable; RDS security group must allow **inbound 5432** from the **ECS task security group** (create this in Step 5).

Get subnet IDs (example for default VPC):

```bash
aws ec2 describe-subnets --filters "Name=default-for-az,Values=true" --query "Subnets[*].[SubnetId,AvailabilityZone]" --output table --region $AWS_REGION
```

Pick two subnets (e.g. `subnet-xxx`, `subnet-yyy`) and set:

```bash
export SUBNET_1=subnet-xxxx
export SUBNET_2=subnet-yyyy
```

Get default VPC ID:

```bash
export VPC_ID=$(aws ec2 describe-vpcs --filters "Name=is-default,Values=true" --query "Vpcs[0].VpcId" --output text --region $AWS_REGION)
```

---

## Step 4: ECS cluster and Cloud Map (service discovery)

**4.1 Create cluster**

```bash
aws ecs create-cluster --cluster-name cloudretail-cluster --region $AWS_REGION
```

**4.2 Create private DNS namespace for service discovery**

```bash
aws servicediscovery create-private-dns-namespace \
  --name cloudretail.local \
  --vpc $VPC_ID \
  --region $AWS_REGION
```

Note the **NamespaceId** from the output (e.g. `ns-xxxx`). Set it:

```bash
export NAMESPACE_ID=ns-xxxx
```

**4.3 Create discovery services (one per backend)**

```bash
# Auth
aws servicediscovery create-service \
  --name auth-service \
  --dns-config "NamespaceId=$NAMESPACE_ID,RoutingPolicy=MULTIVALUE,DnsRecords=[{Type=A,TTL=10}]" \
  --health-check-custom-config FailureThreshold=1 \
  --region $AWS_REGION

# Product
aws servicediscovery create-service \
  --name product-service \
  --dns-config "NamespaceId=$NAMESPACE_ID,RoutingPolicy=MULTIVALUE,DnsRecords=[Type=A,TTL=10]" \
  --health-check-custom-config FailureThreshold=1 \
  --region $AWS_REGION

# Order
aws servicediscovery create-service \
  --name order-service \
  --dns-config "NamespaceId=$NAMESPACE_ID,RoutingPolicy=MULTIVALUE,DnsRecords=[Type=A,TTL=10]" \
  --health-check-custom-config FailureThreshold=1 \
  --region $AWS_REGION
```

Note each service **Arn** or **Id**; you’ll need them for the ECS service definitions (e.g. `auth-service` → use the auth-service discovery service ID).

---

## Step 5: Security group for ECS tasks

Create a security group for ECS tasks (allow outbound; RDS SG must allow inbound 5432 from this SG):

```bash
export ECS_SG_NAME=cloudretail-ecs-tasks
export ECS_SG_ID=$(aws ec2 create-security-group \
  --group-name $ECS_SG_NAME \
  --description "CloudRetail ECS tasks" \
  --vpc-id $VPC_ID \
  --region $AWS_REGION \
  --query GroupId --output text)

# Allow inbound 80 from ALB (we'll add ALB SG next)
# For now allow inbound from VPC for ALB (or 0.0.0.0/0 for testing)
aws ec2 authorize-security-group-ingress \
  --group-id $ECS_SG_ID \
  --protocol tcp --port 80 --cidr 0.0.0.0/0 \
  --region $AWS_REGION
```

**RDS:** Edit the RDS security group; add **inbound** rule: Type PostgreSQL, Port 5432, Source = this `ECS_SG_ID` (so ECS tasks can reach RDS).

---

## Step 6: Application Load Balancer (ALB)

**6.1 Create ALB**

```bash
export ALB_NAME=cloudretail-alb
export ALB_ARN=$(aws elbv2 create-load-balancer \
  --name $ALB_NAME \
  --subnets $SUBNET_1 $SUBNET_2 \
  --scheme internet-facing \
  --type application \
  --region $AWS_REGION \
  --query LoadBalancerArn --output text)
```

**6.2 Create target group for api-gateway (port 80)**

```bash
export TG_GATEWAY_NAME=cloudretail-gateway
export TG_GATEWAY_ARN=$(aws elbv2 create-target-group \
  --name $TG_GATEWAY_NAME \
  --protocol HTTP \
  --port 80 \
  --vpc-id $VPC_ID \
  --target-type ip \
  --health-check-path /health \
  --region $AWS_REGION \
  --query TargetGroupArn --output text)
```

**6.3 Create listener (HTTP 80) – forward to api-gateway**

```bash
aws elbv2 create-listener \
  --load-balancer-arn $ALB_ARN \
  --protocol HTTP \
  --port 80 \
  --default-actions Type=forward,TargetGroupArn=$TG_GATEWAY_ARN \
  --region $AWS_REGION
```

**6.4 Get ALB security group** (so we can allow 80 from internet)

```bash
export ALB_SG_ID=$(aws elbv2 describe-load-balancers --load-balancer-arns $ALB_ARN --query "LoadBalancers[0].SecurityGroups[0]" --output text --region $AWS_REGION)
aws ec2 authorize-security-group-ingress --group-id $ALB_SG_ID --protocol tcp --port 80 --cidr 0.0.0.0/0 --region $AWS_REGION
```

**6.5 Allow ALB to reach ECS tasks on 80**

Allow traffic from ALB SG to ECS SG on 80:

```bash
aws ec2 authorize-security-group-ingress \
  --group-id $ECS_SG_ID \
  --protocol tcp --port 80 --source-group $ALB_SG_ID \
  --region $AWS_REGION
```

---

## Step 7: ECS task execution role and task role

**7.1 Task execution role** (for ECR pull, CloudWatch Logs, etc.)

Create a role `ecsTaskExecutionRole` with trust policy for `ecs-tasks.amazonaws.com` and attach:

- `AmazonECSTaskExecutionRolePolicy`
- (Optional) a custom policy that allows reading secrets from Secrets Manager if you store RDS URL there later.

If it doesn’t exist:

```bash
# Create role (simplified; you can do this in IAM console)
aws iam create-role --role-name ecsTaskExecutionRole --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"ecs-tasks.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
aws iam attach-role-policy --role-name ecsTaskExecutionRole --policy-arn arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy
```

**7.2 Task role** (for app; can be same as execution or minimal)

For this walkthrough you can use the same role or a minimal role. Set:

```bash
export TASK_EXEC_ROLE=ecsTaskExecutionRole
export TASK_ROLE=ecsTaskExecutionRole
```

---

## Step 8: Task definitions

Use **Fargate** (0.25 vCPU, 0.5 GB for backends; 0.25/0.5 for api-gateway). Replace `$ECR_PREFIX`, `$AWS_ACCOUNT_ID`, `$AWS_REGION`, `$RDS_URL` in the JSON. Required env for each:

- **auth-service:** `PORT=3001`, `DATABASE_URL`, `JWT_SECRET`, `COGNITO_USER_POOL_ID`, `COGNITO_REGION`
- **product-service:** `PORT=3002`, `DATABASE_URL`, `COGNITO_USER_POOL_ID`, `COGNITO_REGION`
- **order-service:** `PORT=3003`, `JWT_SECRET`, `DATABASE_URL`, `COGNITO_USER_POOL_ID`, `COGNITO_REGION`, `PRODUCT_SERVICE_URL=http://product-service.cloudretail.local:3002`
- **api-gateway:** no env (nginx only)

Example **auth-service** task definition (save as `task-auth.json`; replace placeholders):

```json
{
  "family": "cloudretail-auth",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "executionRoleArn": "arn:aws:iam::YOUR_AWS_ACCOUNT_ID:role/ecsTaskExecutionRole",
  "taskRoleArn": "arn:aws:iam::YOUR_AWS_ACCOUNT_ID:role/ecsTaskExecutionRole",
  "containerDefinitions": [
    {
      "name": "auth",
      "image": "YOUR_ECR_PREFIX/cloudretail/auth-service:latest",
      "portMappings": [{ "containerPort": 3001 }],
      "environment": [
        { "name": "PORT", "value": "3001" },
        { "name": "JWT_SECRET", "value": "supersecret123" },
        { "name": "DATABASE_URL", "value": "YOUR_RDS_URL" },
        { "name": "COGNITO_USER_POOL_ID", "value": "ap-south-1_5Io9lnRib" },
        { "name": "COGNITO_REGION", "value": "ap-south-1" }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/cloudretail-auth",
          "awslogs-region": "ap-south-1"
        }
      },
      "healthCheck": {
        "command": ["CMD-SHELL", "curl -f http://localhost:3001/health || exit 1"],
        "interval": 30,
        "timeout": 5,
        "retries": 3,
        "startPeriod": 60
      }
    }
  ]
}
```

Create log groups first:

```bash
aws logs create-log-group --log-group-name /ecs/cloudretail-auth --region $AWS_REGION
aws logs create-log-group --log-group-name /ecs/cloudretail-product --region $AWS_REGION
aws logs create-log-group --log-group-name /ecs/cloudretail-order --region $AWS_REGION
aws logs create-log-group --log-group-name /ecs/cloudretail-gateway --region $AWS_REGION
```

Register task definitions (after creating JSON files with correct image URLs and RDS URL):

```bash
aws ecs register-task-definition --cli-input-json file://task-auth.json --region $AWS_REGION
aws ecs register-task-definition --cli-input-json file://task-product.json --region $AWS_REGION
aws ecs register-task-definition --cli-input-json file://task-order.json --region $AWS_REGION
aws ecs register-task-definition --cli-input-json file://task-gateway.json --region $AWS_REGION
```

---

## Step 9: ECS services (with service discovery)

Create **backends first** (auth, product, order) with **service discovery** so they register under `auth-service.cloudretail.local`, etc. Then create **api-gateway** so it can resolve those names.

For each backend service you need:

- Cluster: `cloudretail-cluster`
- Task definition: `cloudretail-auth` (or product/order)
- Desired count: 1
- Launch type: FARGATE
- Network: awsvpc, subnets = `$SUBNET_1,$SUBNET_2`, security groups = `$ECS_SG_ID`, assign public IP = ENABLED (if using public subnets; otherwise use private subnets + NAT)
- Service discovery: register with the Cloud Map service you created for that backend

Example create-service for **auth-service** (get the discovery service ID from Step 4.3):

```bash
# Get discovery service IDs (from Step 4.3 output)
export AUTH_DISCOVERY_ARN=arn:aws:servicediscovery:ap-south-1:ACCOUNT:service/srv-xxxx
# Then:
aws ecs create-service \
  --cluster cloudretail-cluster \
  --service-name auth-service \
  --task-definition cloudretail-auth \
  --desired-count 1 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[$SUBNET_1,$SUBNET_2],securityGroups=[$ECS_SG_ID],assignPublicIp=ENABLED}" \
  --service-registries "registryArn=$AUTH_DISCOVERY_ARN" \
  --region $AWS_REGION
```

Repeat for **product-service** and **order-service** (with their task definitions and discovery ARNs).

**Api-gateway service** (no service discovery; it’s the one behind the ALB):

```bash
aws ecs create-service \
  --cluster cloudretail-cluster \
  --service-name api-gateway \
  --task-definition cloudretail-gateway \
  --desired-count 1 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[$SUBNET_1,$SUBNET_2],securityGroups=[$ECS_SG_ID],assignPublicIp=ENABLED}" \
  --load-balancers "targetGroupArn=$TG_GATEWAY_ARN,containerName=gateway,containerPort=80" \
  --region $AWS_REGION
```

(Ensure the gateway task definition’s container name is `gateway` and exposes port 80.)

---

## Step 10: Verify

1. Wait for services to become stable (tasks running).
2. Get ALB DNS name:

```bash
aws elbv2 describe-load-balancers --load-balancer-arns $ALB_ARN --query "LoadBalancers[0].DNSName" --output text --region $AWS_REGION
```

3. Test:

```bash
curl http://<ALB_DNS>/health
curl http://<ALB_DNS>/products/products
```

4. Point the frontend’s `REACT_APP_API_URL` at `http://<ALB_DNS>` (or later at an API Gateway or custom domain).

---

## Summary checklist

- [ ] ECR repos created and images pushed (api-gateway with Dockerfile.ecs, auth, product, order)
- [ ] ECS cluster and Cloud Map namespace `cloudretail.local` created
- [ ] Discovery services created for auth, product, order
- [ ] Security group for ECS tasks; RDS SG allows 5432 from ECS SG
- [ ] ALB + target group + listener (port 80 → api-gateway)
- [ ] Task definitions with RDS URL and Cognito env; log groups created
- [ ] ECS services: auth, product, order (with service discovery), then api-gateway (with ALB)
- [ ] Tests: `/health` and `/products/products` return 200

For a **quicker path** you can use the **AWS Console** for ECS: create cluster, task definitions, services, and ALB from the UI using the same settings above; the walkthrough gives you the exact values and structure to enter.
