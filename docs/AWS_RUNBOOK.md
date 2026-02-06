# CloudRetail – AWS Runbook

What to do **in AWS** to meet the assignment’s cloud and distributed-system requirements. Use this after the application runs locally with Docker and (optionally) RDS.

---

## 1. Already in Use (If Configured)

| Item | Purpose |
|------|--------|
| **Amazon Cognito** | User pool and app client; frontend sign-up/sign-in; JWT for order APIs. |
| **RDS PostgreSQL** | Database (e.g. `cloudretail-db.xxx.ap-south-1.rds.amazonaws.com`). |

Ensure:

- Cognito User Pool has an app client (no secret for public SPA).
- RDS security group allows inbound 5432 from your ECS tasks or VPN/EC2.
- Run `db/seed-products.sql` (and init if new) against RDS so products and schema are present.

---

## 2. What You Need to Do in AWS

### 2.1 Database (RDS / Aurora)

- **Create or use RDS PostgreSQL** (or Aurora PostgreSQL) in one region (e.g. `ap-south-1`).
- Enable **encryption at rest** and **multi-AZ** for high availability.
- Set **DATABASE_URL** in ECS task definitions (or Lambda/other compute) to the RDS endpoint.
- **Backups:** Use automated backups and document restore (point-in-time recovery) for the final report.

**Optional:** Create a **read replica** in another AZ/region and document it for scalability and DR.

---

### 2.2 Containers (ECS or EKS)

- **Push images:** Build and push auth-service, product-service, order-service, and api-gateway to **Amazon ECR** (one repo per service or one repo with tags).
- **Create ECS cluster** (Fargate or EC2).
- **Task definitions:** One per service; set env vars (e.g. `DATABASE_URL`, `JWT_SECRET`, `COGNITO_USER_POOL_ID`, `COGNITO_REGION`, `PRODUCT_SERVICE_URL` for order-service).
- **Services:** Run tasks across **≥2 AZs**; attach to an **Application Load Balancer (ALB)**.
- **ALB:** Path-based routing: `/auth/*` → auth-service, `/products/*` → product-service, `/orders/*` → order-service; HTTPS listener (ACM certificate).

**Optional:** Add **auto scaling** (CPU/memory target) to ECS services and document in the report.

**Kubernetes (EKS):** Alternatively, deploy the same Docker images to EKS; use Deployment, Service, and Ingress (or ALB Ingress Controller). Document in the architecture.

---

### 2.3 API Gateway (Optional but Recommended)

- **Create REST API** in **API Gateway**; create resources and methods that proxy to the ALB (or directly to ECS/NLB).
- **Stages:** e.g. `prod`; enable **throttling** (rate limit) and **API keys** if required.
- **CORS:** Enable for your frontend origin.
- **Custom domain:** Optional; attach ACM certificate.

If you keep Nginx as the gateway in front of ECS, document that and add AWS API Gateway as the “target” architecture in the report.

---

### 2.4 Event-Driven (EventBridge + Lambda)

- **Order-created event:** Order-service sends a POST to `ORDER_EVENT_WEBHOOK` when an order is created. On AWS you can:
  - **Option A:** Create an **EventBridge partner event source** or **API destination** and set its URL as `ORDER_EVENT_WEBHOOK`.
  - **Option B:** Create a **Lambda** with a **Function URL**; set that URL as `ORDER_EVENT_WEBHOOK`. Lambda can log the event, send SNS/SES notification, or push to EventBridge for other consumers.
- **EventBridge rule:** Rule with `source = cloudretail.order`, `detail-type = OrderCreated`; target = Lambda (e.g. send email or update analytics). Implement at least one Lambda that reacts to the event and document it.

---

### 2.5 Frontend Hosting

- **S3 + CloudFront:** Build React app (`npm run build`); upload to S3; create CloudFront distribution with S3 origin; set **CORS** and **error pages** (e.g. 404 → index.html for SPA).
- **Environment:** Set `REACT_APP_API_URL` to your API Gateway or ALB URL; set Cognito env vars.
- **Amplify Hosting:** Alternatively, use Amplify to connect repo and build; set env vars in Amplify console.

---

### 2.6 Monitoring and Observability

- **CloudWatch Logs:** Send ECS task logs to CloudWatch (log driver `awslogs` in task definition); create log groups per service.
- **CloudWatch Metrics:** Use ECS metrics (CPU, memory); optionally publish custom metrics from the app.
- **Alarms:** Create alarms for high error rate or high latency; document in the report.
- **AWS X-Ray (optional):** Enable X-Ray in the application or sidecar for distributed tracing; document in the architecture.

---

### 2.7 Security and Compliance

- **MFA:** In Cognito User Pool, enable **MFA** (e.g. optional or required) and mention in the report.
- **Encryption:** RDS encryption at rest; HTTPS (TLS) on ALB/API Gateway; document in the report.
- **GDPR / data sovereignty:** Document where data is stored (region), retention, and access control; no card data in the app (PCI: use a payment provider).

---

## 3. Checklist for Submission

| Task | Done |
|------|------|
| RDS (or Aurora) created; DATABASE_URL set; schema/seed applied | ☐ |
| ECR images built and pushed; ECS cluster and services running | ☐ |
| ALB with path routing to auth, product, order (and gateway if used) | ☐ |
| Cognito configured; frontend and order-service use it | ☐ |
| Optional: API Gateway in front of ALB; throttling documented | ☐ |
| Optional: Lambda + EventBridge for order-created event | ☐ |
| Frontend deployed (S3/CloudFront or Amplify); env vars set | ☐ |
| CloudWatch logs (and optional metrics/alarms) configured | ☐ |
| MFA and encryption documented in report | ☐ |

---

## 4. Environment Variables (Reference)

| Variable | Service | Purpose |
|----------|---------|---------|
| DATABASE_URL | auth, product, order | PostgreSQL connection string (RDS) |
| JWT_SECRET | auth, order | Symmetric secret for legacy JWT |
| COGNITO_USER_POOL_ID | order | Verify Cognito JWT |
| COGNITO_REGION | order | Cognito region |
| PRODUCT_SERVICE_URL | order | Internal URL for product-service (e.g. http://product-service:3002 in ECS) |
| ORDER_EVENT_WEBHOOK | order | Optional; Lambda URL or EventBridge destination for order-created events |

Use **Secrets Manager** or **Parameter Store** for `JWT_SECRET` and `DATABASE_URL` in production; reference them in the ECS task definition.
