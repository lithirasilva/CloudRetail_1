# CloudRetail E-Commerce Frontend

React frontend for the CloudRetail microservices platform. API-first design, ready for AWS deployment.

## Run

**Products (and auth/orders) need the backend running.** Start it first.

1. **Start backend** (from repo root):
   ```bash
   docker compose up -d --build
   ```
   This starts the API gateway on **http://localhost:8080** and the three services (auth, product, order) with a local Postgres. Wait until containers are healthy.

2. **Install and run frontend:**
   ```bash
   cd frontend/ecommerce-frontend
   npm install
   npm start
   ```

3. Open **http://localhost:3000**. Products should load from the gateway.

**If you see no products on localhost:** Ensure the backend is running (`docker compose up -d` from repo root). The frontend calls `http://localhost:8080` (see `.env.development`). With no backend, requests fail and the list stays empty.

## Environment

- **Development:** `.env.development` sets `REACT_APP_API_URL=http://localhost:8080` (gateway). Backend must be running.
- **Production:** `.env.production` sets your CloudFront or API URL.

## Demo Login

- alice / password123
- bob / mypassword

## Structure

- `/src/api/` - Auth, Product, Order API (env-based URLs)
- `/src/context/` - Auth, Cart, Orders (localStorage)
- `/src/pages/` - Customer pages
- `/src/admin/` - Admin pages
- Order Detail polls every 5s for status updates
