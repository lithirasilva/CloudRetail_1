# CloudRetail – Microservices E-Commerce Platform

COMP60010 Enterprise Cloud and Distributed Web Applications – Academic project.

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌──────────────────┐
│   Frontend  │────▶│ API Gateway │────▶│ Auth Service     │
│  (React)    │     │  (Nginx)    │     │ Product Service  │
│  :3000      │     │  :8080      │     │ Order Service    │
└─────────────┘     └─────────────┘     └──────────────────┘
```

## Quick Start

### 1. Start backend (Docker)

**Option A – with PostgreSQL:**
```bash
docker compose up -d --build
```

**Option B – without PostgreSQL** (in-memory fallback, use if Postgres pull fails):
```bash
docker compose -f docker-compose.no-db.yml up -d --build
```

- Gateway: http://localhost:8080  
- Auth: http://localhost:3001  
- Product: http://localhost:3002  
- Order: http://localhost:3003  

### 2. Start frontend

```bash
cd frontend/ecommerce-frontend
npm install
npm start
```

- Frontend: http://localhost:3000  

### 3. Demo login

- **alice** / password123  
- **bob** / mypassword  

## API (via gateway :8080)

| Method | Path              | Auth   | Description          |
|--------|-------------------|--------|----------------------|
| POST   | /auth/login       | No     | Login, get JWT       |
| GET    | /products/products| No     | List products        |
| GET    | /products/products/:id | No | Product by id    |
| POST   | /orders/orders    | Bearer | Create order         |
| GET    | /orders/orders    | Bearer | List user orders     |
| GET    | /orders/orders/:id| Bearer | Get order (polling)  |

## Project Structure

```
cloudretail/
├── api-gateway/       # Nginx reverse proxy + CORS
├── auth-service/      # JWT login (PostgreSQL)
├── product-service/   # Product catalog (PostgreSQL)
├── order-service/     # Orders (PostgreSQL)
├── db/
│   └── init.sql       # Schema + seed data
├── frontend/
│   └── ecommerce-frontend/  # React SPA
├── docs/
│   ├── ARCHITECTURE.md   # Architecture + AWS target, security, fault tolerance
│   ├── AWS_RUNBOOK.md    # What to do in AWS (RDS, ECS, Lambda, etc.)
│   ├── ASSIGNMENT_PROGRESS.md  # Progress vs assignment; what’s left via AWS
│   ├── TESTING_REPORT.md # Unit, integration, load testing
│   ├── FINAL_REPORT.md   # Final report for submission
│   ├── openapi.yaml      # API documentation
│   └── TESTING.md
├── tests/integration/    # Gateway integration tests
├── scripts/load-test.js  # Load test script
├── docker-compose.yml
└── README.md
```

## Tests

- **Unit:** `cd auth-service && npm test`; `cd product-service && npm test`; `cd order-service && npm test`
- **Integration:** Start stack, then `GATEWAY_URL=http://localhost:8080 npm run test:integration`
- **Load:** `node scripts/load-test.js http://localhost:8080 10 20`

See **`docs/TESTING_REPORT.md`** for details.

## Environment

- `REACT_APP_API_URL` – Frontend API base (http://localhost:8080)
- `JWT_SECRET` – Shared secret (auth + order services)
- `PRODUCT_SERVICE_URL` – Order → Product internal URL
- `DATABASE_URL` – PostgreSQL connection string (services)
- `ORDER_EVENT_WEBHOOK` – Optional; Lambda/EventBridge URL for order-created events

## Features

- **Rate limiting:** Gateway limits (20 r/s API, 5 r/s login)
- **Resilience:** Circuit breaker and retry in order-service when calling product-service
- **Security:** Bcrypt for auth-service passwords (run `npm run hash-passwords` in auth-service for production SQL)
- **Event:** Order-created events POST to `ORDER_EVENT_WEBHOOK`; see **`docs/AWS_RUNBOOK.md`** and **`docs/lambda-order-event.example.js`**

## API Docs

OpenAPI spec: **`docs/openapi.yaml`**. View at [editor.swagger.io](https://editor.swagger.io) or run Swagger UI locally.
