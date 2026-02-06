# Cognito & Database Status

## Current setup (what’s actually connected)

### Cognito — **connected and in use**

| Where | How it’s used |
|-------|----------------|
| **Frontend** | `cognitoConfig.js` uses User Pool `ap-south-1_5Io9lnRib` and Client ID. Login and Register go through **AWS Cognito**; the app gets a JWT (id token) from Cognito. |
| **Backends** (auth, product, order) | `COGNITO_USER_POOL_ID` and `COGNITO_REGION` are set in `docker-compose.yml`. They verify the JWT using Cognito’s public keys (JWKS). So when you log in with Cognito in the UI, the API trusts that token. |

So: **Cognito is connected**. The frontend authenticates with Cognito; the backend only verifies the token and does not issue its own login tokens for that flow.

**Admin features** (e.g. Admin Dashboard, Orders, Products, Customers) **require** a Cognito user that is in an **“admin”** group. If you get 403 or “Admin auth not configured”, either:

- The user is not in the Cognito group named `admin`, or  
- Cognito/JWKS is unreachable (e.g. network or wrong pool/region).

---

### Database (RDS vs Docker Postgres)

| Item | Status |
|------|--------|
| **RDS** | **Not used** in the current config. There is no RDS endpoint in `docker-compose.yml` or in the service code. |
| **PostgreSQL** | **In use** via **Docker**: the `postgres` service in `docker-compose.yml` runs Postgres 15. All services use `DATABASE_URL=postgresql://cloudretail:cloudretail123@postgres:5432/cloudretail`. So the database is the **local Postgres container**, not RDS. |

So: **RDS is not connected**. Everything runs against the Docker Postgres instance. To use RDS you would need to point `DATABASE_URL` to your RDS instance (and ensure network/security group allows the app to reach it).

---

## Summary

| Component | Connected? | Notes |
|-----------|------------|--------|
| **Cognito** | Yes | Frontend login/register; backends verify JWT. Admin requires user in Cognito “admin” group. |
| **RDS** | No | Database in use is Docker Postgres. RDS would require changing `DATABASE_URL`. |
| **Docker Postgres** | Yes | This is the current database for users, products, orders, categories. |

---

## Suggested next steps

1. **Confirm Cognito login**  
   - Open the app, register or log in with a Cognito user.  
   - If login fails, check: User Pool ID and Client ID in `frontend/src/cognitoConfig.js`, and that the app can reach `cognito-idp.ap-south-1.amazonaws.com`.

2. **Confirm admin access**  
   - In AWS Cognito → User Pools → your pool → Users and groups: add your user to a group named **`admin`** (case can matter; backends use `admin`).  
   - Log in again and open `/admin`; you should no longer get 403 for admin-only routes.

3. **Confirm database (Docker Postgres)**  
   - Run: `docker-compose up -d` and ensure the `postgres` service is healthy.  
   - Optionally run the product seed:  
     `type db\seed-products.sql | docker-compose exec -T postgres psql -U cloudretail -d cloudretail`  
   - Then check that products and categories load in the UI.

4. **Optional: switch to RDS**  
   - Create an RDS Postgres instance (same schema as current DB).  
   - Set `DATABASE_URL` for auth, product, and order services to the RDS URL (e.g. in `docker-compose.yml` or env).  
   - Restore or run migrations/seed so RDS has the same tables and data.  
   - No code change is required beyond the connection string; the app does not care whether Postgres is in Docker or RDS.

5. **Optional: use env for Cognito in frontend**  
   - Right now `cognitoConfig.js` has fixed values. You can move them to `.env` (e.g. `REACT_APP_COGNITO_USER_POOL_ID`, `REACT_APP_COGNITO_CLIENT_ID`) and read those in `cognitoConfig.js` so you can switch pools without code changes.

---

## Quick reference

- **Cognito pool (current):** `ap-south-1_5Io9lnRib`  
- **DB (current):** Docker Postgres, `cloudretail` @ `postgres:5432`  
- **RDS:** Not configured; add it by changing `DATABASE_URL` when you want to use it.
