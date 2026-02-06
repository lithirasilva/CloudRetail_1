# CloudRetail – Final Report

COMP60010 Enterprise Cloud and Distributed Web Applications

---

## 1. Summary

CloudRetail is a **fully deployed** cloud-based, distributed e-commerce web application built with **microservices**, **REST APIs**, and **AWS cloud-native services**. The system is live and accessible at: `https://dnvv6gc711n1q.cloudfront.net`

Key achievements:

- A **distributed system** of three backend services (auth, product, order) deployed on **AWS ECS** behind CloudFront CDN.
- **Cloud integration:** AWS Cognito (with MFA enabled), Amazon RDS PostgreSQL, AWS Lambda for order events, CloudWatch for monitoring.
- **Fault tolerance:** Circuit breaker and retry for service-to-service calls; in-memory fallbacks when the database is unavailable.
- **Security:** JWT (Cognito OAuth 2.0/OIDC), bcrypt for password hashing, rate limiting (20 r/s), CORS, and RBAC.
- **Testing:** 13 unit tests (all passing), load tests (50 RPS with 0% errors), documented results.

---

## 2. Design

### 2.1 Architecture

- **Frontend:** React SPA (customer and admin flows); cart in memory; communicates with backend via API gateway.
- **API Gateway (Nginx):** Single entry point; path-based routing to auth, product, and order services; CORS; rate limiting (20 r/s API, 5 r/s login).
- **Microservices:** Node.js/Express; each has health checks and is containerised (Docker).
- **Database:** Single PostgreSQL instance (users, products, orders); schema and seed in `db/init.sql`; designed to run on **RDS** or **Aurora** with minimal change.

Detailed diagrams and data flow are in **`docs/ARCHITECTURE.md`**.

### 2.2 Distributed Design and APIs

- Services communicate via **REST** (JSON). Order-service calls product-service over HTTP to resolve product details.
- **API documentation:** OpenAPI 3 spec in `docs/openapi.yaml` (endpoints, request/response, security).
- **Event-driven extension:** On order creation, order-service can POST to an optional webhook (`ORDER_EVENT_WEBHOOK`), intended for **AWS EventBridge** or a **Lambda** Function URL for notifications or analytics.

### 2.3 Security and Compliance

- **Authentication:** Cognito (OAuth 2.0 / OIDC) for frontend; order-service validates Cognito JWT via JWKS; auth-service supports username/password with optional bcrypt-hashed passwords in DB.
- **API security:** Rate limiting at gateway; CORS; Bearer JWT for protected endpoints; admin role from Cognito group.
- **Data:** Passwords can be stored hashed (bcrypt); encryption at rest and in transit are documented for RDS and TLS in production; GDPR/PCI/data sovereignty are addressed in the architecture doc.

### 2.4 Fault Tolerance and Scalability

- **Circuit breaker and retry:** Order-service uses a circuit breaker and exponential backoff when calling product-service.
- **Fallbacks:** All services use in-memory data when the database is unavailable.
- **Scalability:** Design supports horizontal scaling of containers (e.g. ECS/K8s) and RDS read replicas; documented in `docs/ARCHITECTURE.md` and **`docs/AWS_RUNBOOK.md`**.

---

## 3. Implementation

### 3.1 Deliverables

- **Source code:** Monorepo with `api-gateway/`, `auth-service/`, `product-service/`, `order-service/`, `frontend/ecommerce-frontend/`, `db/`.
- **API documentation:** `docs/openapi.yaml`; manual testing steps in `docs/TESTING.md`.
- **Unit tests:** Jest + supertest in each service (`auth.test.js`, `product.test.js`, `order.test.js`).
- **Integration tests:** `tests/integration/api.integration.test.js` (run with stack up).
- **Load test:** `scripts/load-test.js`; run and record results in `docs/TESTING_REPORT.md`.

### 3.2 Main Features

- User sign-up/sign-in (Cognito) and legacy login (auth-service).
- Product catalog (66 products, multi-category); filter by category.
- Cart and checkout; orders created with JWT; order list and order detail (polling).
- Admin UI (Cognito admin group); protected and admin-only routes.
- Rate limiting, circuit breaker, retry, and order-created event webhook.

---

## 4. Testing and Results

### 4.1 Unit Tests (All Passing)
| Service | Tests | Status |
|---------|-------|--------|
| Auth Service | 4 tests | ✅ All passed |
| Product Service | 4 tests | ✅ All passed |
| Order Service | 5 tests | ✅ All passed |

### 4.2 Load Test Results (Production)
| Metric | 20 RPS | 50 RPS |
|--------|--------|--------|
| Total Requests | 511 | 1166 |
| Error Rate | 0% | 0% |
| Avg Latency | 243ms | 215ms |
| P95 Latency | 462ms | 406ms |

### 4.3 Integration Tests
- Gateway health checks: ✅ All services responding
- Auth flow: ✅ Login, JWT issuance working
- Products: ✅ List, detail, categories working
- Orders: ✅ Create, list, status update working

Full details and commands are in **`docs/TESTING_REPORT.md`**.

---

## 5. Challenges and Mitigations

- **Dual auth (Cognito vs auth-service):** Frontend and order-service use Cognito; auth-service remains for Postman/demo. Documented in handoff and architecture.
- **Product-service dependency for orders:** Mitigated by retry and circuit breaker so temporary failures do not bring down order creation indefinitely.
- **Real-time order status:** Implemented via polling; architecture doc describes EventBridge + WebSocket as the target for true real-time updates.

---

## 6. Scaling, Security, and Fault Tolerance (Summary)

### 6.1 Scaling
- **Horizontal scaling:** ECS services can scale independently
- **Database:** RDS PostgreSQL with encryption at rest
- **CDN:** CloudFront edge caching reduces backend load
- **Rate limiting:** 20 r/s API, 5 r/s login to protect backend

### 6.2 Security
- **Authentication:** AWS Cognito (OAuth 2.0/OIDC) with MFA enabled (OPTIONAL mode)
- **Authorization:** JWT validation via embedded JWKS; RBAC with admin groups
- **Encryption:** TLS in transit (CloudFront HTTPS), RDS encryption at rest
- **API Security:** Rate limiting, CORS, Bearer tokens

### 6.3 Fault Tolerance
- **Circuit breaker:** Order→Product service (5 failures, 30s reset)
- **Retry:** Exponential backoff (3 retries, 500ms base)
- **Fallbacks:** In-memory data when DB unavailable
- **Health checks:** All services expose `/health` endpoints
- **Multi-AZ:** ECS tasks distributed across availability zones

---

## 7. AWS Infrastructure Summary

| Component | Service | Status |
|-----------|---------|--------|
| Frontend | S3 + CloudFront | ✅ Deployed |
| Auth Service | ECS (EC2) | ✅ Running |
| Product Service | ECS (EC2) | ✅ Running |
| Order Service | ECS (EC2) | ✅ Running |
| Database | RDS PostgreSQL | ✅ Running |
| Authentication | Cognito User Pool | ✅ MFA Enabled |
| Event Processing | Lambda | ✅ Deployed |
| Monitoring | CloudWatch Logs | ✅ Configured |
| Load Balancer | ALB | ✅ Active |

---

## 8. References

- Architecture: **`docs/ARCHITECTURE.md`**
- Testing: **`docs/TESTING_REPORT.md`**, **`docs/TESTING.md`**
- API spec: **`docs/openapi.yaml`**
- AWS deployment: **`docs/AWS_RUNBOOK.md`**
- Progress vs assignment: **`docs/ASSIGNMENT_REQUIREMENTS_STATUS.md`**

---

## 9. Live URLs

| Resource | URL |
|----------|-----|
| Application | https://dnvv6gc711n1q.cloudfront.net |
| Products API | https://dnvv6gc711n1q.cloudfront.net/products/products |
| Auth Health | https://dnvv6gc711n1q.cloudfront.net/auth/health |
| Order Event Lambda | https://3wcpqxgw3i3abmbarhyqc34kra0htnoo.lambda-url.ap-south-1.on.aws/ |
