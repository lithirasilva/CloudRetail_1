# CloudRetail – Project Handoff Summary

Use this document to bring another AI (e.g. GPT) or a developer up to speed on what has been built so far.

---

## 1. Project Context

- **Course:** COMP60010 – Enterprise Cloud and Distributed Web Applications  
- **Goal:** Cloud-based, distributed web application with microservices, APIs, real-time considerations, fault tolerance, and security (AWS-focused).  
- **Deliverables:** Architecture docs, source code, testing reports, final report.

---

## 2. What Exists Today

### High-Level Architecture

- **Frontend:** React SPA (Create React App) at `frontend/ecommerce-frontend/`. Runs on port 3000. Uses **AWS Cognito** for user sign-up/sign-in; JWT from Cognito is used for protected API calls.
- **API Gateway:** Nginx reverse proxy at `api-gateway/`. Exposes port **8080**. Routes:
  - `/auth/` → auth-service (3001)
  - `/products/` → product-service (3002)
  - `/orders/` → order-service (3003)
  CORS is configured for the frontend.
- **Backend microservices:** Node.js + Express, each in its own folder, Dockerized:
  - **auth-service** (3001): Login with username/password, issues JWT. Uses PostgreSQL `users` table when DB is available; has in-memory fallback (alice/bob).
  - **product-service** (3002): Product catalog. Reads from PostgreSQL `products`; fallback in-memory list. Supports optional `?category=...` query.
  - **order-service** (3003): Create and list orders. **Verifies Cognito JWT** via AWS JWKS (not the auth-service JWT). Calls product-service to resolve product details. Writes to PostgreSQL `orders`; has in-memory fallback.
- **Database:** PostgreSQL 15 in Docker. Single DB used by auth, product, and order services. Schema and seed data in `db/init.sql`.

So: **frontend and order-service use Cognito JWT**; **auth-service** is a separate, DB-backed login that can be used for demo or legacy (e.g. Postman).

---

## 3. Tech Stack

| Layer        | Technology |
|-------------|------------|
| Frontend    | React (CRA), React Router, TailwindCSS, Framer Motion, Lucide icons, Recharts, react-hot-toast, Axios |
| Auth (UI)   | AWS Cognito (amazon-cognito-identity-js), JWT in memory/localStorage |
| API Gateway | Nginx |
| Backend     | Node.js, Express |
| Auth (API)  | auth-service: jsonwebtoken (symmetric secret); order-service: jwks-rsa + Cognito JWKS (RS256) |
| Database    | PostgreSQL 15, `pg` driver |
| Orchestration | Docker Compose |

---

## 4. Database Schema (`db/init.sql`)

- **users:** id, username, password, created_at. Seed: alice, bob (plaintext passwords for demo).
- **products:** id, name, price, category, description, created_at. **66 seed products** across 11 categories: Electronics, Home & Kitchen, Clothing, Books, Sports & Outdoors, Beauty, Grocery, Toys & Games, Pet Supplies, Baby & Kids.
- **orders:** order_id (PK), product_id, product_name, product_price, quantity, username, status, created_at. Order-service sets username from Cognito JWT (e.g. `email` or `cognito:username`).

---

## 5. API Summary (via Gateway :8080)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST   | /auth/login | No | Body: `{ username, password }`. Returns JWT (auth-service, DB users). |
| GET    | /auth/health | No | Health check. |
| GET    | /products/products | No | List all products. Optional: `?category=Electronics` (or any category). |
| GET    | /products/products/:id | No | Product by id. |
| GET    | /products/health | No | Health check. |
| POST   | /orders/orders | **Bearer (Cognito JWT)** | Body: `{ productId, quantity }`. Creates order. |
| GET    | /orders/orders | **Bearer (Cognito JWT)** | List orders for the authenticated user. |
| GET    | /orders/orders/:id | **Bearer (Cognito JWT)** | Order by id. |
| GET    | /orders/health | No | Health check. |

Base URL for frontend: `http://localhost:8080` (or env `REACT_APP_API_URL`).

---

## 6. Frontend Structure (Important Paths)

- **Auth:** `src/context/AuthContext.js` – global user state, Cognito session, `isAuthenticated`, `isAdmin` (from Cognito group `admin`).  
  `src/services/cognito.js` – Cognito sign-up, sign-in, sign-out, getSession.  
  `src/services/api.js` – Axios instance; interceptor adds JWT; on 401 tries to refresh session.
- **Config:** `src/cognitoConfig.js` – reads `REACT_APP_COGNITO_USER_POOL_ID`, `REACT_APP_COGNITO_CLIENT_ID` (and optionally region).
- **Routing:** `src/App.js` – `AuthProvider`, routes for Home, Products, ProductDetail, Cart, Checkout, OrderConfirmation, Orders, OrderDetail, Login, Register. **ProtectedRoute** for cart/checkout/orders; **AdminRoute** for `/admin/*`.
- **Layout:** `MainLayout` (Navbar + Outlet + Footer), `AdminLayout` (sidebar) for admin pages.
- **Services:** `productService.js`, `orderService.js`, `cartService.js` – use shared `api.js` (so JWT is sent for orders).
- **Pages:** Home, Products (with category display), ProductDetail, Cart, Checkout, OrderConfirmation, Orders, OrderDetail, Login, Register.  
  **Admin:** AdminDashboard, ProductManagement, OrderManagement, CustomerManagement (structure in place; may call backend or mock).

---

## 7. Environment / Configuration

- **Backend (Docker):**  
  - `DATABASE_URL` – Postgres connection string (e.g. `postgresql://cloudretail:cloudretail123@postgres:5432/cloudretail`).  
  - auth/order: `JWT_SECRET` (auth-service only).  
  - order-service: `COGNITO_USER_POOL_ID`, `COGNITO_REGION` for Cognito JWT verification; `PRODUCT_SERVICE_URL` for internal call to product-service.
- **Frontend:**  
  - `.env`: `REACT_APP_COGNITO_USER_POOL_ID`, `REACT_APP_COGNITO_CLIENT_ID`, and optionally `REACT_APP_API_URL` (defaults to `http://localhost:8080`).
- **Cognito:** User pool and app client must exist in AWS; admin users are assigned to an `admin` group for admin UI.

---

## 8. How to Run

1. **Backend (with DB):**  
   `docker compose up -d --build`  
   If Postgres is problematic: `docker compose -f docker-compose.no-db.yml up -d --build` (services use in-memory fallbacks).
2. **Frontend:**  
   `cd frontend/ecommerce-frontend && npm install && npm start`  
   Opens on port 3000; ensure `REACT_APP_API_URL` points to gateway (e.g. http://localhost:8080).

---

## 9. Auth Flows (Important for GPT)

- **Cognito (frontend → order-service):**  
  User signs in via Cognito → frontend stores Cognito JWT → `api.js` sends it as `Authorization: Bearer <token>` → order-service validates with Cognito JWKS and uses decoded claims (e.g. email) as `username` for orders.
- **Auth-service (optional/demo):**  
  POST /auth/login with DB username/password → auth-service returns a separate JWT (symmetric secret). This is **not** used by the current frontend for orders; frontend uses Cognito only for protected routes.

---

## 10. Known Gaps / Possible Next Steps

- Auth-service JWT and Cognito JWT are two different systems; admin role is from Cognito groups only.
- Passwords in `users` are stored in plaintext (demo only).
- Admin dashboard pages may need real backend endpoints (e.g. list all orders, list users).
- No real-time updates (e.g. WebSocket) for order status.
- Testing reports and final report for the assignment may still need to be written or expanded.
- API docs: `docs/openapi.yaml`; architecture: `docs/ARCHITECTURE.md`; testing: `docs/TESTING.md`.

---

## 11. File Map (Quick Reference)

| Purpose | Location |
|--------|----------|
| DB schema + seeds | `db/init.sql` |
| Gateway config | `api-gateway/nginx.conf` |
| Auth API (DB login, JWT) | `auth-service/index.js` |
| Product API + category filter | `product-service/index.js` |
| Order API (Cognito JWT) | `order-service/index.js` |
| Frontend auth state & Cognito | `frontend/ecommerce-frontend/src/context/AuthContext.js`, `src/services/cognito.js`, `src/cognitoConfig.js` |
| API client (JWT attach) | `frontend/ecommerce-frontend/src/services/api.js` |
| App routes & guards | `frontend/ecommerce-frontend/src/App.js` |
| Docker orchestration | `docker-compose.yml`, `docker-compose.no-db.yml` |

You can give this file (or its contents) to GPT so it has full context on what CloudRetail is and what has been done so far.
