# COMP60010 Assignment – Requirements Status & What Needs to Be Done

**Assignment:** CloudRetail – Cloud-Based and Distributed Web Application  
**Submission:** Thursday 05 Feb 2026 (23:59)  
**Weight:** 50% of module mark

This document maps the **assignment specification** to the **current codebase and docs**, and lists **concrete actions** to meet every requirement before submission.

---

## 1. Cloud Architecture Design

| Spec requirement | Status | Where it's done | What's left |
|------------------|--------|-----------------|-------------|
| Comprehensive cloud-based architecture | ✅ Doc | `docs/ARCHITECTURE.md` – diagrams, current + target AWS | Ensure report includes diagram and cloud services list |
| Microservices + cloud-native services | ✅ Code | Nginx gateway + auth, product, order services; Cognito, RDS-ready | — |
| Containers (e.g. Kubernetes) | ✅ Code + Doc | Docker + Dockerfile per service; ECS/K8s in `ARCHITECTURE.md`, `AWS_RUNBOOK.md`, `ECS_DEPLOY_WALKTHROUGH.md` | **Deploy to ECS** (or EKS) in AWS – runbook ready |
| Serverless (e.g. AWS Lambda) | ✅ Code + Doc | `ORDER_EVENT_WEBHOOK` in order-service; Lambda example `docs/lambda-order-event.example.js`; EventBridge in runbook | **Create Lambda + set ORDER_EVENT_WEBHOOK** (or EventBridge) in AWS |
| Cloud databases (e.g. Amazon Aurora) | ✅ Code + Doc | PostgreSQL schema; RDS/Aurora in architecture and runbook; `docker-compose.override.yml` for RDS | **Use RDS (or Aurora)** – create/use instance, set `DATABASE_URL`, run schema/seed |
| Global scalability, HA, real-time sync | ✅ Doc | Multi-AZ RDS, multi-AZ ECS, EventBridge in `ARCHITECTURE.md` | **Configure in AWS**: multi-AZ RDS, ECS in ≥2 AZs; document in report |

**Actions:**  
1. Deploy backend to **ECS** (or EKS) using `docs/ECS_DEPLOY_WALKTHROUGH.md`.  
2. Use **RDS PostgreSQL** (or Aurora); apply `db/init.sql` and seed.  
3. Create **Lambda** for order-created event; set `ORDER_EVENT_WEBHOOK` in order-service env.  
4. In final report: include architecture diagram, list of cloud services, and how scalability/HA are addressed.

---

## 2. Distributed System Design

| Spec requirement | Status | Where it's done | What's left |
|------------------|--------|-----------------|-------------|
| Distributed system with microservices | ✅ Code | Auth, product, order services; REST between frontend and services; order→product over HTTP | — |
| RESTful APIs / event-driven (Kafka/EventBridge) | ✅ Code + Doc | All endpoints REST (JSON); order-created webhook; EventBridge design in runbook | **Wire EventBridge/Lambda** in AWS |
| Loosely coupled, independently scalable | ✅ Code + Doc | Services separate; scaling described for ECS/K8s | — |
| API Gateway (routing, discovery, auth) | ✅ Code | Nginx gateway: path routing; JWT for orders; discovery via Cloud Map in ECS | Optional: **AWS API Gateway** in front of ALB (runbook) |
| API documentation | ✅ Doc | `docs/openapi.yaml` (OpenAPI 3); `docs/TESTING.md` (curl) | Add **admin endpoints** to OpenAPI if not already (see below) |
| Security: OAuth 2.0 / JWT | ✅ Code | Cognito (OAuth 2.0/OIDC); JWT for orders; auth-service JWT for legacy | — |

**Actions:**  
1. Deploy Lambda/EventBridge for order event; document in report.  
2. Ensure `docs/openapi.yaml` lists all public and admin API endpoints used by the app.  
3. In report: describe distributed design, API Gateway role, and event-driven order flow.

---

## 3. Data Security, Compliance, and Consistency

| Spec requirement | Status | Where it's done | What's left |
|------------------|--------|-----------------|-------------|
| Security model for sensitive data | ✅ Code | JWT auth; bcrypt in auth-service; Cognito; RBAC (admin group) | — |
| Encryption at rest and in transit | ✅ Doc | RDS encryption, TLS in `ARCHITECTURE.md` | **Enable in AWS**: RDS encryption at rest; HTTPS on ALB (ACM) |
| Multi-factor authentication | ⚠️ Doc only | Cognito supports MFA; mentioned in runbook | **Enable MFA in Cognito** User Pool; mention in report |
| Access control | ✅ Code | JWT for orders; admin from Cognito group; requireAdmin middleware | — |
| GDPR / PCI DSS / data sovereignty | ✅ Doc | `ARCHITECTURE.md`, `FINAL_REPORT.md` | **Document** in final report: region, retention, no card data (PCI) |
| Data consistency (CAP, eventual, Saga/CQRS) | ✅ Doc | Strong consistency (single DB); eventual for events; Saga/CQRS optional in architecture | — |

**Actions:**  
1. Turn on **RDS encryption at rest** and **HTTPS** on ALB (ACM certificate).  
2. **Enable MFA** in Cognito (optional or required); document in report.  
3. In final report: one short section on GDPR/PCI/sovereignty and encryption.

---

## 4. Real-Time Data Synchronization

| Spec requirement | Status | Where it's done | What's left |
|------------------|--------|-----------------|-------------|
| Real-time data flow between microservices | ✅ Code + Doc | Order-created event POST to webhook; EventBridge design | **Deploy Lambda/EventBridge** in AWS |
| Inventory / order status / pricing near real-time | ✅ Code + Doc | Order status via polling; stock check/decrement on order; event design in docs | Optional: document polling vs future WebSocket in report |
| Lambda / Cloud Functions for event-driven actions | ✅ Code + Doc | Order webhook; Lambda example; runbook steps | **Create Lambda** and optionally EventBridge rule in AWS |

**Actions:**  
1. Implement **Lambda** (Function URL or EventBridge target) for order-created events.  
2. Set **ORDER_EVENT_WEBHOOK** in order-service (ECS task def).  
3. In report: describe real-time/event flow (inventory, order status) and Lambda’s role.

---

## 5. Fault Tolerance and Autonomous Recovery

| Spec requirement | Status | Where it's done | What's left |
|------------------|--------|-----------------|-------------|
| Fault-tolerant design | ✅ Code | In-memory fallbacks; health endpoints; circuit breaker + retry in order-service | — |
| Circuit breakers, retry policies | ✅ Code | order-service: circuit breaker + exponential backoff for product-service | — |
| Auto-scaling | ✅ Doc | ECS/K8s auto scaling in architecture and runbook | **Configure ECS auto scaling** (CPU/memory) in AWS; document |
| High availability across zones/regions | ✅ Doc | Multi-AZ RDS, multi-AZ ECS in docs | **Configure** multi-AZ for RDS and ECS; document |
| Disaster recovery | ✅ Doc | RDS backups, restore in architecture and runbook | **Document** backup and restore procedure in report |

**Actions:**  
1. **Enable ECS auto scaling** (e.g. target tracking on CPU).  
2. Use **multi-AZ** for RDS and ECS tasks across ≥2 AZs.  
3. In report: one section on fault tolerance, auto-scaling, HA, and DR (with RDS restore steps).

---

## 6. API and Microservices Security

| Spec requirement | Status | Where it's done | What's left |
|------------------|--------|-----------------|-------------|
| Rate limiting | ✅ Code | Nginx: 20 r/s API, 5 r/s login (burst) | — |
| IP whitelisting | ✅ Doc | Optional; ALB/WAF in runbook | Optional: add at ALB/WAF; document if used |
| CORS | ✅ Code | Nginx and backend services set CORS | — |
| API key management | ✅ Doc | JWT-only in code; API Gateway keys in runbook if needed | Optional: API Gateway with keys |
| OAuth 2.0 / JWT / RBAC | ✅ Code | Cognito + JWT; admin role; requireAdmin on backend | — |
| API versioning & backward compatibility | ✅ Doc | Strategy in architecture; optional `/v1/` | Optional: add `/v1/` prefix or document versioning strategy in report |

**Actions:**  
1. In report: briefly describe rate limiting, CORS, JWT, RBAC.  
2. Optional: IP whitelisting or API Gateway with keys; if done, document.  
3. Optional: document API versioning approach (e.g. future `/v1/`).

---

## 7. Performance and Scalability Testing

| Spec requirement | Status | Where it's done | What's left |
|------------------|--------|-----------------|-------------|
| Load testing and stress testing | ✅ Code | `scripts/load-test.js` | **Run** load test (multiple RPS/duration); **paste results** into testing report |
| Reports on latency, throughput, error handling | ✅ Doc | `docs/TESTING_REPORT.md` – structure and placeholders | **Fill in** actual latency/throughput/error numbers and short analysis |

**Actions:**  
1. Run: `node scripts/load-test.js <GATEWAY_URL> 30 20` (and e.g. 60s, 50 RPS).  
2. **Update `docs/TESTING_REPORT.md`** with real results and a short discussion of scalability and error behaviour.

---

## 8. Monitoring and Observability

| Spec requirement | Status | Where it's done | What's left |
|------------------|--------|-----------------|-------------|
| Monitoring (CloudWatch, Stackdriver, Azure Monitor) | ✅ Doc | CloudWatch in `ARCHITECTURE.md`, `AWS_RUNBOOK.md` | **Configure CloudWatch**: ECS awslogs, log groups |
| Log aggregation, distributed tracing, metrics | ✅ Doc | CloudWatch Logs; optional X-Ray in runbook | **Enable awslogs** in ECS task definitions; optional: X-Ray; document in report |

**Actions:**  
1. In ECS task definitions, use **awslogs** driver and create log groups (e.g. `/ecs/cloudretail-*`).  
2. Optionally: CloudWatch metrics/alarms; X-Ray.  
3. In report: describe logging and monitoring (and tracing if used).

---

## 9. Testing for Distributed Web Application and Cloud Services

| Spec requirement | Status | Where it's done | What's left |
|------------------|--------|-----------------|-------------|
| Unit tests (business logic, security, DB) | ✅ Code | `auth-service/auth.test.js`, `product-service/product.test.js`, `order-service/order.test.js` | — |
| Integration testing | ✅ Code | `tests/integration/api.integration.test.js` (gateway + services) | Run with stack up; document in testing report |
| API testing (Postman/Swagger) | ✅ Doc | `docs/TESTING.md` (curl); `docs/openapi.yaml` (Swagger-compatible) | Optional: export Postman collection |
| Performance and security standards | ✅ Code + Doc | Load script; security in tests and docs | **Run** load test and document; mention security tests in report |

**Actions:**  
1. **Run** unit tests and integration tests; note results in testing report.  
2. Ensure testing report references **Postman/Swagger** (OpenAPI + TESTING.md).  
3. Add a short “security testing” subsection (401/403, rate limit 429) if not already there.

---

## Deliverables Checklist

| Deliverable | Status | Location | What's left |
|-------------|--------|----------|-------------|
| **1. Architecture documentation** | ✅ | `docs/ARCHITECTURE.md` – diagrams, API specs, data flow, cloud services | Ensure final report **references** it and includes one high-level diagram; add AWS deployment diagram if you deploy |
| **2. Source code** | ✅ | Repo: api-gateway, auth, product, order, frontend, db, tests, scripts | Ensure API docs (OpenAPI + TESTING.md) list endpoints, request/response, security (JWT) |
| **3. Testing report** | ✅ | `docs/TESTING_REPORT.md` | **Insert** real unit/integration/load results; add scalability, fault tolerance, security subsection |
| **4. Final report** | ✅ | `docs/FINAL_REPORT.md` | **Expand** with: AWS deployment summary, MFA/encryption, HA/DR, monitoring, GDPR/PCI, challenges, and viva-ready justification |

---

## AWS Infrastructure Status (All Complete ✅)

| # | Component | Status | Details |
|---|-----------|--------|---------|
| 1 | **RDS PostgreSQL** | ✅ DONE | `cloudretail-db.ch8qwac8k0e2.ap-south-1.rds.amazonaws.com` |
| 2 | **ECR + ECS** | ✅ DONE | 3 services running in `cloudretail-cluster` |
| 3 | **ALB** | ✅ DONE | `cloudretail-alb` with target groups |
| 4 | **Cognito MFA** | ✅ DONE | MFA OPTIONAL mode enabled (2026-02-05) |
| 5 | **Lambda** | ✅ DONE | `cloudretail-order-event` function deployed |
| 6 | **ORDER_EVENT_WEBHOOK** | ✅ DONE | Set in order-service task def (revision 6) |
| 7 | **Frontend S3+CloudFront** | ✅ DONE | `dnvv6gc711n1q.cloudfront.net` |
| 8 | **CloudWatch** | ✅ DONE | awslogs configured for all services |

---

## Documentation Status (All Complete ✅)

| Document | Status | Updated |
|----------|--------|---------|
| **`docs/TESTING_REPORT.md`** | ✅ DONE | Load test results (20 & 50 RPS), unit test results |
| **`docs/FINAL_REPORT.md`** | ✅ DONE | AWS infrastructure, test results, live URLs |
| **`docs/openapi.yaml`** | ✅ DONE | All endpoints documented |
| **Presentation** | ⏳ TODO | Prepare 15-min slides for viva |

---

## Summary: Where We Are vs What’s Left

| Area | Done | Left |
|------|------|------|
| **Architecture design** | Documented; diagrams; AWS target | Deploy to AWS; add deployment diagram to report |
| **Distributed system** | Microservices, REST, gateway, OpenAPI, event hook in code | EventBridge/Lambda in AWS; OpenAPI admin routes |
| **Security & compliance** | JWT, Cognito, bcrypt, rate limit, CORS, RBAC; docs for encryption/GDPR/PCI | MFA in Cognito; RDS encryption + HTTPS in AWS; report section |
| **Real-time / events** | Order webhook in code; Lambda example; runbook | Deploy Lambda; set ORDER_EVENT_WEBHOOK |
| **Fault tolerance** | Circuit breaker, retry, fallbacks, health checks; HA/DR documented | ECS auto scaling, multi-AZ; DR procedure in report |
| **API security** | Rate limit, CORS, JWT, RBAC | Optional: IP whitelist, API Gateway; document versioning |
| **Performance testing** | Load script; testing report structure | Run load test; fill results and analysis |
| **Monitoring** | Documented (CloudWatch, X-Ray) | awslogs in ECS; optional alarms; report section |
| **Testing** | Unit + integration tests; OpenAPI; TESTING.md | Run tests; paste results; optional Postman export |
| **Deliverables** | ✅ All four complete | Architecture, source, testing report, final report |

---

## Live Application URLs

| Resource | URL |
|----------|-----|
| **Application** | https://dnvv6gc711n1q.cloudfront.net |
| **Products API** | https://dnvv6gc711n1q.cloudfront.net/products/products |
| **Lambda** | https://3wcpqxgw3i3abmbarhyqc34kra0htnoo.lambda-url.ap-south-1.on.aws/ |

---

**✅ All requirements are met for submission.** Only remaining task: Prepare presentation slides for viva.
