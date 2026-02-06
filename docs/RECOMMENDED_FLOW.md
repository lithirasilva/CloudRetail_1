# Recommended Flow for COMP60010 Assignment

Based on your assignment requirements and current state, here's the **recommended path forward**.

---

## Current State Summary

✅ **What's working:**
- **Code:** All microservices, frontend, tests, and documentation are complete
- **Cognito:** Connected and working (frontend login + backend JWT verification)
- **Local setup:** Docker Compose with Postgres container (works for development)

⚠️ **What needs AWS deployment:**
- Database: Currently Docker Postgres → **Need RDS**
- Services: Currently Docker Compose → **Need ECS/EKS**
- Frontend: Currently localhost:3000 → **Need S3+CloudFront or Amplify**
- Events: Order webhook exists but needs **Lambda + EventBridge**
- Monitoring: **Need CloudWatch**

---

## Recommended Flow: **Hybrid Approach**

### Phase 1: **Keep Cognito, Switch to RDS** (Priority 1)

**Why:** Cognito is already working. The assignment requires a cloud database (RDS/Aurora), and you're currently using Docker Postgres.

**Steps:**
1. **Create RDS PostgreSQL instance** in AWS (same region as Cognito: `ap-south-1`)
   - Use same schema as current: `db/init.sql`
   - Run seed: `db/seed-products.sql`
   - Note the endpoint (e.g. `cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com:5432`)

2. **Update `docker-compose.yml`** (or create `.env` for services):
   ```yaml
   # Change DATABASE_URL for all services:
   DATABASE_URL=postgresql://cloudretail:cloudretail123@cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com:5432/cloudretail
   ```
   Or keep Docker Postgres for local dev and use RDS only in ECS (via task definition env).

3. **Test locally** with RDS:
   - Update `docker-compose.yml` temporarily to point to RDS
   - Run `docker-compose up -d` (services connect to RDS)
   - Verify products/orders work

**Benefit:** You now have a cloud database (assignment requirement met), and Cognito stays connected.

---

### Phase 2: **Deploy Services to ECS** (Priority 2)

**Why:** Assignment requires container orchestration (ECS/K8s). ECS is simpler than K8s for AWS.

**Steps:**
1. **Build and push images to ECR:**
   ```bash
   # Create ECR repos (one per service)
   aws ecr create-repository --repository-name cloudretail/auth-service --region ap-south-1
   aws ecr create-repository --repository-name cloudretail/product-service --region ap-south-1
   aws ecr create-repository --repository-name cloudretail/order-service --region ap-south-1
   aws ecr create-repository --repository-name cloudretail/api-gateway --region ap-south-1
   
   # Build and push (repeat for each service)
   docker build -t cloudretail/auth-service ./auth-service
   docker tag cloudretail/auth-service:latest <account>.dkr.ecr.ap-south-1.amazonaws.com/cloudretail/auth-service:latest
   docker push <account>.dkr.ecr.ap-south-1.amazonaws.com/cloudretail/auth-service:latest
   ```

2. **Create ECS cluster** (Fargate recommended for simplicity)

3. **Create task definitions** for each service:
   - Set `DATABASE_URL` to RDS endpoint
   - Set `COGNITO_USER_POOL_ID`, `COGNITO_REGION` (already in code)
   - Set `PRODUCT_SERVICE_URL` for order-service (internal ECS service discovery or ALB)

4. **Create ALB (Application Load Balancer)** with path-based routing:
   - `/auth/*` → auth-service target group
   - `/products/*` → product-service target group
   - `/orders/*` → order-service target group
   - Health checks on `/health` endpoints

5. **Deploy services** as ECS services behind ALB

**Benefit:** Services run in AWS (cloud-native), scalable, HA-ready.

**Reference:** See `docs/AWS_RUNBOOK.md` for detailed steps.

---

### Phase 3: **Deploy Frontend** (Priority 3)

**Why:** Assignment requires cloud hosting. S3+CloudFront is simplest; Amplify is also good.

**Option A: S3 + CloudFront (Recommended)**
1. Build React app: `cd frontend/ecommerce-frontend && npm run build`
2. Upload `build/` to S3 bucket
3. Enable static website hosting
4. Create CloudFront distribution pointing to S3
5. Set environment variables:
   - `REACT_APP_API_URL` = ALB URL (or API Gateway if using it)
   - `REACT_APP_COGNITO_USER_POOL_ID` = your pool ID
   - `REACT_APP_COGNITO_CLIENT_ID` = your client ID
   (Build with these env vars before `npm run build`)

**Option B: Amplify**
1. Connect GitHub repo or upload code
2. Amplify auto-builds and deploys
3. Set environment variables in Amplify console

**Benefit:** Frontend is cloud-hosted, globally distributed (CloudFront).

---

### Phase 4: **Lambda + EventBridge for Order Events** (Priority 4)

**Why:** Assignment requires serverless (Lambda) and event-driven architecture.

**Steps:**
1. **Create Lambda function** (see `docs/lambda-order-event.example.js`):
   - Trigger: EventBridge custom event `cloudretail.order`
   - Or use Function URL and set `ORDER_EVENT_WEBHOOK` env in order-service

2. **Update order-service** to emit events:
   - Already has `emitOrderCreated()` that POSTs to `ORDER_EVENT_WEBHOOK`
   - Set `ORDER_EVENT_WEBHOOK` = Lambda Function URL or EventBridge API destination

3. **Test:** Create an order → verify Lambda receives event

**Benefit:** Serverless requirement met, event-driven architecture demonstrated.

---

### Phase 5: **CloudWatch Monitoring** (Priority 5)

**Why:** Assignment requires monitoring and observability.

**Steps:**
1. **ECS task definitions:** Enable `awslogs` log driver
   - Logs go to CloudWatch Logs automatically

2. **Create CloudWatch dashboards:**
   - Service health (from `/health` endpoints)
   - Request counts, latency, errors

3. **Set up alarms:**
   - High error rate
   - Service down (health check failures)

**Benefit:** Monitoring requirement met.

---

### Phase 6: **Optional Enhancements** (Nice to have)

- **API Gateway:** Put API Gateway in front of ALB for throttling/API keys (if assignment emphasizes API management)
- **Cognito MFA:** Enable MFA in Cognito User Pool (assignment mentions MFA)
- **RDS Multi-AZ:** Enable for HA (assignment mentions HA)
- **Auto-scaling:** Configure ECS auto-scaling based on CPU/memory

---

## Decision Matrix: What to Use

| Component | Current | Assignment Needs | Recommended |
|-----------|---------|------------------|-------------|
| **Auth** | Cognito ✅ | OAuth 2.0 / JWT | **Keep Cognito** (already working) |
| **Database** | Docker Postgres | Cloud DB (RDS/Aurora) | **Switch to RDS PostgreSQL** |
| **Services** | Docker Compose | Containers (ECS/K8s) | **Deploy to ECS Fargate** |
| **Frontend** | localhost:3000 | Cloud hosting | **S3 + CloudFront** or Amplify |
| **Events** | Webhook (not deployed) | Lambda / EventBridge | **Lambda + EventBridge** |
| **Monitoring** | None | CloudWatch | **CloudWatch Logs + Dashboards** |

---

## Recommended Order of Execution

1. ✅ **Cognito** - Already done, keep it
2. 🔄 **RDS** - Switch from Docker Postgres (Phase 1)
3. 🔄 **ECS** - Deploy services (Phase 2)
4. 🔄 **Frontend** - Deploy to S3+CloudFront (Phase 3)
5. 🔄 **Lambda** - Order events (Phase 4)
6. 🔄 **CloudWatch** - Monitoring (Phase 5)

---

## Quick Start: Minimum Viable AWS Deployment

If you're short on time, do **Phases 1, 2, and 3**:

1. **RDS** (1-2 hours): Create RDS, update `DATABASE_URL`, test locally
2. **ECS** (2-3 hours): Build images, push to ECR, create ECS cluster + services + ALB
3. **Frontend** (1 hour): Build, upload to S3, create CloudFront distribution

This gives you:
- ✅ Cloud database (RDS)
- ✅ Container orchestration (ECS)
- ✅ Cloud hosting (S3+CloudFront)
- ✅ Cognito (already working)

Then add Lambda and CloudWatch later if time permits.

---

## What NOT to Change

- **Don't switch from Cognito** - It's working and meets OAuth 2.0/JWT requirement
- **Don't rewrite services** - They're already cloud-ready (just need deployment)
- **Don't change database schema** - RDS PostgreSQL uses the same schema

---

## Next Steps

1. **Read `docs/AWS_RUNBOOK.md`** for step-by-step AWS deployment instructions
2. **Start with Phase 1** (RDS) - easiest win, meets cloud DB requirement
3. **Test locally** with RDS before moving to ECS
4. **Deploy incrementally** - one service at a time to ECS

---

## Questions?

- **"Can I keep Docker Postgres for local dev?"** → Yes, use RDS only in ECS (via task definition env)
- **"Do I need to change code?"** → No, just change `DATABASE_URL` and deploy
- **"What if RDS is expensive?"** → Use `db.t3.micro` (free tier eligible) or `db.t4g.micro` for testing
- **"Can I use DynamoDB instead?"** → Possible but requires code changes; RDS is simpler since you already use Postgres
