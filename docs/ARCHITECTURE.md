# CloudRetail Architecture

## Overview

CloudRetail is a microservices-based e-commerce platform designed for cloud deployment (AWS-ready). All backend services share a single PostgreSQL database; the frontend is a React SPA that can use AWS Cognito for auth.

---

## Architecture Diagram

```
                    ┌─────────────────────────────────────────────────────────┐
                    │                    Frontend (React SPA)                  │
                    │  Home | Products | Cart | Checkout | Orders | Admin      │
                    │  Auth: Cognito (optional) / Auth Service JWT             │
                    └───────────────────────────┬─────────────────────────────┘
                                                │
                                                │ HTTP (CORS)
                                                ▼
                    ┌─────────────────────────────────────────────────────────┐
                    │              API Gateway (Nginx) :8080                   │
                    │  /auth/*  → auth-service    /products/*  → product-svc  │
                    │  /orders/* → order-service  /health → 200                │
                    └───────┬─────────────┬───────────────┬───────────────────┘
                            │             │               │
            ┌───────────────▼──┐  ┌────────▼────────┐  ┌──▼──────────────────┐
            │  Auth Service    │  │ Product Service  │  │  Order Service      │
            │  :3001           │  │ :3002           │  │  :3003              │
            │  POST /login     │  │ GET /products   │  │  POST /orders (JWT) │
            │  GET /health     │  │ GET /products/:id│  │  GET /orders        │
            └────────┬────────┘  └────────┬────────┘  │  GET /orders/:id    │
                     │                     │           └──────────┬───────────┘
                     │                     │                      │
                     │                     │                      │
                     └─────────────────────┼──────────────────────┘
                                           │
                                           ▼
                    ┌─────────────────────────────────────────────────────────┐
                    │           PostgreSQL 15 (shared DB) :5432                │
                    │  Tables: users | products | orders                       │
                    │  init: db/init.sql (+ db/seed-products.sql for refresh)  │
                    └─────────────────────────────────────────────────────────┘
```

---

## Components

| Component        | Tech           | Port | Role |
|-----------------|----------------|------|------|
| **Frontend**    | React (CRA)    | 3000 | SPA: customer + admin UI; Cart in memory; calls gateway :8080 |
| **API Gateway** | Nginx          | 8080 | Single entry; route by path; CORS |
| **Auth Service**| Node/Express   | 3001 | Login (username/password), issue JWT; reads `users` |
| **Product Service** | Node/Express | 3002 | List/get products; optional `?category=`; reads `products` |
| **Order Service**  | Node/Express | 3003 | Create/list/get orders; verifies JWT (Cognito or shared secret); reads/writes `orders`, reads product via product-service |
| **PostgreSQL**  | Postgres 15    | 5432 | Single database; all services use same DB |

---

## Data Model (Current)

Single database, three tables—no foreign-key constraints in schema; logical relationships below.

| Table     | Key / identity      | Main fields | Used by      |
|----------|----------------------|-------------|--------------|
| **users**   | `id` (SERIAL), `username` (UNIQUE) | username, password, created_at | Auth Service (login) |
| **products**| `id` (SERIAL)        | name, price, category, description, created_at | Product Service (list, get by id, filter by category) |
| **orders**  | `order_id` (PK)      | product_id, product_name, product_price, quantity, username, status, created_at | Order Service (insert, list by username, get by order_id) |

**Access patterns:**

- **Auth:** Lookup user by `username` + `password` (single row).
- **Products:** List all (ordered by id); get by `id`; filter by `category` (in app after fetch, or could be SQL).
- **Orders:** Insert one row per order; list by `username` ORDER BY created_at; get by `order_id` (and enforce username for security).

---

## Data Flow (Summary)

1. **Login:** Frontend → Gateway `/auth/login` → Auth Service → DB `users` → JWT returned (or Cognito for frontend).
2. **Products:** Frontend → Gateway `/products/products` (and `/products/products/:id`) → Product Service → DB `products`.
3. **Cart:** Kept in frontend (CartContext); not persisted until checkout.
4. **Checkout:** Frontend sends one `POST /orders/orders` per cart line (Bearer JWT) → Order Service validates JWT, optionally fetches product from Product Service, then INSERT into `orders`.
5. **Orders:** Frontend → `GET /orders/orders` (by user) and `GET /orders/orders/:id` (polling) → Order Service → DB `orders`.

---

## AWS: RDS vs DynamoDB

Use this to decide whether to use **RDS (PostgreSQL)** or **DynamoDB** when moving to AWS.

### Current fit: **RDS (PostgreSQL)** — recommended

- You already use a **single shared relational database** with tables that have clear relationships (users, products, orders).
- Access patterns are **simple SQL**: point lookups (user, product by id, order by id), list by user, list all products, optional filter by category.
- **Minimal change:** Point `DATABASE_URL` to an RDS PostgreSQL instance; keep schema and `pg` client; no app logic rewrite.
- **RDS** (or Aurora PostgreSQL) gives you: backups, replication, same SQL and tooling you use today.

### When **DynamoDB** can still be used

- **DynamoDB** is key–value/document; no SQL, no joins. You’d model per-table and per–access-pattern (partition key + optional sort key).
- **Products:** Easy fit — partition key `id`; get by id and scan/list for “all products”; category filter = filter on scan or a GSI (e.g. partition key `category`).
- **Orders:** Good fit — partition key `username`, sort key `order_id` (or `created_at`); “list my orders” and “get this order” are natural. One table or GSI by `order_id` for “get by order id.”
- **Users:** You already use Cognito for frontend; backend auth could rely on Cognito only and drop the `users` table, or keep a small “users” table in RDS/DynamoDB for backend-only login if needed.

So: **you can use DynamoDB** for products and orders (and optionally users) if you want a NoSQL, managed, auto-scaling store, but it requires rewriting service logic to use the AWS SDK and designing partition keys/GSIs. **You can use RDS** with almost no change—just swap the DB endpoint.

### Practical recommendation

| Goal                         | Use              |
|-----------------------------|-------------------|
| Easiest AWS migration       | **RDS PostgreSQL** (same schema, same code) |
| Need scale + NoSQL + single-digit ms | **DynamoDB** (per-service tables, new code) |
| Hybrid                      | RDS for users/products if you like SQL; DynamoDB for orders (high write, query by user) |

---

## AWS Migration Path (High Level)

- **API Gateway:** Replace Nginx with AWS API Gateway (or ALB + path routing).
- **Compute:** Run containers on ECS/EKS or Lambda behind API Gateway.
- **Database:** **RDS PostgreSQL** (or Aurora) for drop-in replacement; or **DynamoDB** for products/orders after redesigning access patterns and rewriting service code.
- **Auth:** Frontend already uses Cognito; Order Service already verifies Cognito JWT; Auth Service can be deprecated or kept for a simple username/password fallback.
- **Real-time (optional):** Replace order-detail polling with EventBridge + WebSocket or API Gateway WebSocket for live status updates.

---

## Target AWS Architecture (Cloud-Native)

For production, CloudRetail is designed to run on AWS as follows:

| Layer | Current (Local) | Target (AWS) |
|-------|------------------|--------------|
| **Frontend** | React on localhost | S3 + CloudFront (static) or Amplify Hosting |
| **API entry** | Nginx :8080 | AWS API Gateway (REST) or ALB with path-based routing |
| **Compute** | Docker Compose | **ECS Fargate** (auth, product, order as tasks) or **EKS**; optional **Lambda** for event handlers |
| **Database** | PostgreSQL in Docker | **RDS PostgreSQL** or **Aurora PostgreSQL** (multi-AZ for HA) |
| **Auth** | Cognito + auth-service | **Cognito** (user pools, MFA, OAuth 2.0 / OIDC) |
| **Events** | Optional webhook | **EventBridge** (order.created) → **Lambda** (notifications, analytics) |
| **Monitoring** | Health endpoints | **CloudWatch** (metrics, logs, alarms); optional **X-Ray** for tracing |

**Containers:** Each microservice has a Dockerfile. Deploy to ECS by defining task definitions and services (Fargate or EC2). For Kubernetes, add Kubernetes manifests (Deployment, Service, Ingress) and use EKS.

**Serverless:** Order-created events are sent to `ORDER_EVENT_WEBHOOK` (env). On AWS, set this to an EventBridge partner URL or a Lambda Function URL. A Lambda function can subscribe to EventBridge rule `source = cloudretail.order`, `detail-type = OrderCreated` to send emails, update analytics, or trigger inventory.

**High availability:** Run ECS tasks across multiple AZs; use RDS multi-AZ; put ALB in front of ECS. For disaster recovery, use RDS automated backups and optional cross-region read replica; document restore procedure.

---

## Security, Compliance, and Data Consistency

**Security model**
- **Encryption in transit:** TLS for all client↔gateway and gateway↔services in production (ALB/API Gateway termination; optional mTLS between services).
- **Encryption at rest:** RDS encryption at rest; S3 for frontend assets.
- **Authentication:** Cognito (OAuth 2.0 / OIDC) for frontend; JWT (Cognito ID token or auth-service token) for order APIs.
- **Passwords:** Auth-service supports **bcrypt**-hashed passwords in DB; run `npm run hash-passwords` in auth-service to generate UPDATE statements for production.
- **Access control (RBAC):** Admin role derived from Cognito group `admin`; order endpoints require valid JWT and scope to the authenticated user.
- **API security:** Rate limiting at gateway (Nginx: 20 r/s API, 5 r/s login); CORS configured; no API keys in current design (JWT only).

**Compliance (GDPR / PCI DSS / data sovereignty)**
- **GDPR:** Document data retention, consent, and right to erasure; store personal data only in RDS/Cognito in a chosen region; use encryption and access controls.
- **PCI DSS:** For payment data, use a certified payment provider (Stripe, etc.); do not store card numbers in CloudRetail DB.
- **Data sovereignty:** Deploy RDS and Cognito in the target region(s); document where data resides.

**Data consistency**
- **Current:** Single RDS instance → **strong consistency** for users, products, and orders.
- **Eventual consistency:** If order events are consumed by other services (e.g. inventory, analytics), those consumers are eventually consistent with the order DB; document this in the architecture.
- **Saga / CQRS:** For complex workflows (e.g. order + inventory + payment), the report can describe a Saga (compensating transactions) or CQRS (command vs query side); implementation is optional for this assignment.

---

## Fault Tolerance and Resilience

- **In-memory fallbacks:** Auth, product, and order services use in-memory data when the database is unavailable (demo resilience).
- **Circuit breaker:** Order-service uses a **circuit breaker** when calling product-service: after 5 failures, calls fail fast for 30s, then one attempt (half-open) before closing again.
- **Retry:** Order-service **retries** product-service GET with exponential backoff (3 retries, 500ms base).
- **Health checks:** All services and the gateway expose `/health` for ALB/ECS/K8s probes.
- **Auto-scaling:** Document ECS Service auto scaling (CPU/memory) or K8s HPA; RDS can scale storage and optionally read replicas.
- **Disaster recovery:** RDS automated backups and point-in-time recovery; document restore steps and RTO/RPO in the final report.
