# Cloud Retail Assignment – Planning and Strategy

This document summarizes **what was planned**, **what was implemented**, and **what remains** for the CloudRetail project (COMP60010 – Enterprise Cloud and Distributed Web Applications). Use it as the single reference for assignment planning and strategy.

---

## 1. Project Context and Goals

| Item | Detail |
|------|--------|
| **Course** | COMP60010 – Enterprise Cloud and Distributed Web Applications |
| **Project name** | CloudRetail |
| **Goal** | Cloud-based, distributed e-commerce web application with microservices, REST APIs, real-time considerations, fault tolerance, and security (AWS-focused). |
| **Deliverables** | Architecture documentation, source code, testing reports, final report. |

---

## 2. High-Level Strategy

### Approach

- **Microservices:** One API gateway (Nginx) + three backend services (auth, product, order), each containerised and independently deployable.
- **Single database:** One PostgreSQL instance (Docker locally; RDS in AWS) shared by all services to minimise migration effort.
- **Auth:** AWS Cognito for frontend (sign-up/sign-in); backends verify Cognito JWT via JWKS; legacy auth-service JWT for demo/Postman.
- **Cloud-first:** Design and code are AWS-ready; local Docker Compose for dev; deployment to ECS, RDS, CloudFront, Lambda/EventBridge, CloudWatch via runbooks.

### Phased Deployment (Recommended Flow)

| Phase | Focus | Status / Notes |
|-------|--------|----------------|
| **Phase 1** | RDS – move from Docker Postgres to AWS RDS | Docs + scripts + override template in place; RDS optional via `docker-compose.override.yml` |
| **Phase 2** | ECS – run gateway + services on Fargate behind ALB | ECS walkthrough in `docs/ECS_DEPLOY_WALKTHROUGH.md`; ALB → api-gateway only; Cloud Map for service discovery |
| **Phase 3** | Frontend – host on S3 + CloudFront (or Amplify) | Production URL in use: `REACT_APP_API_URL=https://dnvv6gc711n1q.cloudfront.net` |
| **Phase 4** | Lambda + EventBridge – order-created events | Order-service has `ORDER_EVENT_WEBHOOK`; example Lambda in `docs/lambda-order-event.example.js`; configure in AWS |
| **Phase 5** | CloudWatch – logs, metrics, alarms | Documented; configure in ECS task defs (awslogs) and CloudWatch console |

**Decision matrix (what to use):** Cognito (keep), Database → RDS PostgreSQL, Compute → ECS Fargate, Frontend → S3 + CloudFront, Events → Lambda + EventBridge, Monitoring → CloudWatch.

---

## 3. What Was Done (Implementation Summary)

### 3.1 Architecture and Design

- **Current architecture:** Frontend (React) → API Gateway (Nginx :8080) → auth (:3001), product (:3002), order (:3003) → PostgreSQL (:5432).
- **Target AWS architecture:** Documented in `docs/ARCHITECTURE.md` (S3/CloudFront, ALB, ECS Fargate, RDS/Aurora, Cognito, EventBridge, Lambda, CloudWatch).
- **RDS vs DynamoDB:** Decision and rationale in architecture doc; RDS chosen for minimal change (same schema and `pg` client).

### 3.2 Backend Services

| Service | Responsibility | Notable implementation |
|--------|----------------|-------------------------|
| **api-gateway** | Nginx reverse proxy; path routing; rate limits (20 r/s API, 5 r/s login); CORS | `nginx.conf` (Docker); `nginx-ecs.conf` (ECS + Cloud Map); proxy timeouts added for 504 resilience |
| **auth-service** | Login (username/password), JWT; Cognito JWKS for admin; list users (admin) | bcrypt for DB passwords; `GET /admin/users`, `GET /auth/admin/users` (Cognito admin group) |
| **product-service** | Product catalog; categories; admin product and category CRUD | Stock, image_url, discount_percent; fallback in-memory when DB down |
| **order-service** | Create/list/get orders; admin list all + PATCH status; customer cancel | Cognito JWT verification; circuit breaker + retry to product-service; `ORDER_EVENT_WEBHOOK` for Lambda/EventBridge |

### 3.3 Database

- **Schema:** `db/init.sql` – users, products, categories, orders; product columns for stock, image_url, discount_percent.
- **Seed:** 66 products in `db/init.sql`; optional `db/seed-products.sql`.
- **RDS option:** `docker-compose.override.yml` (or example) points `DATABASE_URL` at RDS; scripts: `test-rds-connection.js`, `migrate-to-rds.js`; npm: `rds:test`, `rds:migrate`.

### 3.4 Frontend

- **Stack:** React (CRA), React Router, TailwindCSS, Framer Motion, Lucide, Recharts, react-hot-toast, Axios.
- **Auth:** Cognito (amazon-cognito-identity-js); AuthContext; admin from Cognito group `admin`; ProtectedRoute / AdminRoute.
- **Flows:** Home, Products, ProductDetail, Category, Search (sort/filter/pagination), Cart (localStorage), Checkout (multi-step with shipping validation), OrderConfirmation, Orders, OrderDetail, Login, Register, ForgotPassword, ResetPassword, Account (profile, addresses, order history).
- **Admin:** AdminDashboard, ProductManagement (CRUD), OrderManagement (list all, update status), CustomerManagement (list users), CategoryManagement (CRUD + visibility).
- **Config:** `REACT_APP_API_URL` (production: CloudFront); `cognitoConfig.js` (User Pool, Client ID).

### 3.5 Security and Resilience

- **Auth:** Cognito OAuth 2.0/OIDC; JWT for orders; admin routes require Cognito JWT + `admin` group (backend).
- **API:** Rate limiting at gateway; CORS; no API keys (JWT only).
- **Fault tolerance:** In-memory fallbacks when DB unavailable; circuit breaker and exponential retry (order → product); health endpoints (`/health`); DB connection timeout (product-service) and gateway proxy timeouts to avoid long hangs (504 mitigation).

### 3.6 Testing and Scripts

- **Unit tests:** Jest in auth-service, product-service, order-service.
- **Integration:** `tests/integration/api.integration.test.js` (gateway + services).
- **Load test:** `scripts/load-test.js`; `npm run test:load`.
- **RDS:** `scripts/test-rds-connection.js`, `scripts/migrate-to-rds.js`; `scripts/check-local-api.js`.

### 3.7 Documentation Created

- **ARCHITECTURE.md** – Current + target AWS architecture; security; consistency; fault tolerance; RDS vs DynamoDB.
- **AWS_RUNBOOK.md** – Step-by-step AWS tasks (RDS, ECS, ALB, Lambda/EventBridge, frontend, CloudWatch, MFA, encryption).
- **ECS_DEPLOY_WALKTHROUGH.md** – ECR, ECS cluster, Cloud Map, ALB, target group, listener, task definitions, services (api-gateway behind ALB; auth/product/order with service discovery).
- **PROJECT_HANDOFF.md** – Tech stack, auth flows, API summary, frontend structure, env, file map.
- **ASSIGNMENT_PROGRESS.md** – Mapping of assignment requirements to implemented work and remaining AWS tasks.
- **RECOMMENDED_FLOW.md** – Phased deployment (RDS → ECS → Frontend → Lambda → CloudWatch); decision matrix.
- **RDS_SETUP_GUIDE.md**, **RDS_QUICK_START.md**, **PHASE1_RDS_SUMMARY.md** – RDS setup and migration.
- **COGNITO_AND_DATABASE_STATUS.md** – What’s connected (Cognito yes; RDS optional via override).
- **VERIFICATION_AUDIT.md** – Pre-completion checklist (e-commerce flows, admin CRUD, validation, UX).
- **FINAL_REPORT.md** – Design, implementation, testing, challenges, scaling/security.
- **openapi.yaml** – OpenAPI 3 API spec; **TESTING.md** – manual curl testing.

---

## 4. Assignment Requirements vs Status

- **Req 1 – Cloud architecture:** Microservices, containers, cloud DB, serverless design – done in code/docs; HA/global/real-time documented for AWS.
- **Req 2 – Distributed system:** REST, event webhook, API gateway, OpenAPI – done; EventBridge/Lambda to be configured in AWS.
- **Req 3 – Security, compliance, consistency:** JWT, bcrypt, rate limiting, CORS, encryption/MFA/GDPR documented – MFA and encryption to be enabled in AWS.
- **Req 4 – Real-time:** Order event webhook – done; Lambda/EventBridge in AWS.
- **Req 5 – Fault tolerance:** Fallbacks, circuit breaker, retry, health – done; auto-scaling/HA/DR documented for AWS.
- **Req 6 – API security:** Rate limiting, CORS, OAuth 2.0/JWT, RBAC – done.
- **Req 7 – Performance testing:** Load script and testing report – done; add run results to TESTING_REPORT.md.
- **Req 8 – Monitoring:** CloudWatch (and optional X-Ray) documented – configure in AWS.
- **Req 9 – Testing:** Unit, integration, API testing – done.

**Deliverables:** Architecture doc, source code, testing report, final report – all present; remaining work is **deployment and configuration in AWS** (see AWS_RUNBOOK.md).

---

## 5. What Remains (AWS and Optional)

| # | Task | Reference |
|---|------|-----------|
| 1 | RDS: create/use instance; set DATABASE_URL; run schema/seed | AWS_RUNBOOK.md; ECS_DEPLOY_WALKTHROUGH (task defs) |
| 2 | ECR: build and push images; ECS: cluster, task definitions, services; ALB + target group + listener | ECS_DEPLOY_WALKTHROUGH.md |
| 3 | Cognito: ensure User Pool + app client; optionally enable MFA | AWS_RUNBOOK.md |
| 4 | Optional: API Gateway in front of ALB; throttling | AWS_RUNBOOK.md |
| 5 | Order event: Lambda (Function URL or EventBridge target); set ORDER_EVENT_WEBHOOK | AWS_RUNBOOK.md; lambda-order-event.example.js |
| 6 | Frontend: S3 + CloudFront (or Amplify); REACT_APP_API_URL and Cognito env | AWS_RUNBOOK.md; .env.production already has CloudFront URL |
| 7 | CloudWatch: awslogs in ECS task defs; optional metrics/alarms | AWS_RUNBOOK.md |
| 8 | Encryption: RDS at rest; HTTPS on ALB/API Gateway (ACM) | AWS_RUNBOOK.md |

---

## 6. Key Design Decisions (Strategy)

- **Single DB:** One PostgreSQL for all services to simplify migration to RDS and keep strong consistency; no DynamoDB in current implementation.
- **ALB usage:** ALB fronts only the api-gateway (Nginx); path-based routing is done inside Nginx (and on ECS via Cloud Map), not at ALB listener rules.
- **Dual auth:** Cognito for frontend and order-service; auth-service JWT for legacy/demo; admin from Cognito group only.
- **Order events:** Fire-and-forget POST to ORDER_EVENT_WEBHOOK (Lambda URL or EventBridge); no in-app real-time (polling only; WebSocket/EventBridge described as target).
- **No code change for RDS:** Only DATABASE_URL and optional SSL; same schema and application code.

---

## 7. Document Index (Quick Reference)

| Document | Purpose |
|----------|---------|
| **CLOUD_RETAIL_ASSIGNMENT_PLANNING_AND_STRATEGY.md** | This file – planning and strategy overview |
| **ARCHITECTURE.md** | Current + target AWS architecture; security; fault tolerance |
| **AWS_RUNBOOK.md** | What to do in AWS (RDS, ECS, Lambda, EventBridge, Cognito, CloudWatch, etc.) |
| **ECS_DEPLOY_WALKTHROUGH.md** | ECR, ECS, Cloud Map, ALB, task defs, services |
| **RECOMMENDED_FLOW.md** | Phased deployment order; decision matrix |
| **PROJECT_HANDOFF.md** | Handoff for developers/AI (stack, flows, file map) |
| **ASSIGNMENT_PROGRESS.md** | Requirements vs implemented vs AWS remaining |
| **COGNITO_AND_DATABASE_STATUS.md** | What’s connected (Cognito; RDS optional) |
| **VERIFICATION_AUDIT.md** | Pre-completion feature and compliance checklist |
| **FINAL_REPORT.md** | Final report (design, implementation, testing, challenges) |
| **RDS_SETUP_GUIDE.md**, **RDS_QUICK_START.md**, **PHASE1_RDS_SUMMARY.md** | RDS setup and migration |
| **openapi.yaml**, **TESTING.md** | API spec and manual testing |

---

*This document was generated from the repository and existing docs to serve as the single reference for Cloud Retail assignment planning and strategy. It does not depend on any prior chat history.*
