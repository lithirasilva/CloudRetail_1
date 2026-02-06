# RDS Setup Guide - Phase 1

Step-by-step guide to switch from Docker Postgres to AWS RDS PostgreSQL.

---

## Step 1: Create RDS PostgreSQL Instance

### Via AWS Console:

1. **Go to RDS Console** → **Create database**
2. **Engine:** PostgreSQL 15 (or latest compatible)
3. **Template:** Free tier (for testing) or Production
4. **Settings:**
   - **DB instance identifier:** `cloudretail-db`
   - **Master username:** `cloudretail`
   - **Master password:** `cloudretail123` (or generate a secure one; save it!)
   - **Database name:** `cloudretail`
5. **Instance configuration:**
   - **DB instance class:** `db.t3.micro` (free tier) or `db.t4g.micro` for testing
6. **Storage:** Default (20 GB for free tier)
7. **Connectivity:**
   - **VPC:** Default VPC (or your ECS VPC)
   - **Subnet group:** Default (or create one with public/private subnets)
   - **Public access:** **Yes** (for testing from local machine) or **No** (if only ECS will access)
   - **VPC security group:** Create new or use existing
   - **Availability Zone:** Any (or specific for multi-AZ later)
8. **Database authentication:** Password authentication
9. **Additional configuration:**
   - **Initial database name:** `cloudretail`
   - **Backup retention:** 7 days (or 0 for testing)
   - **Enable encryption:** Yes (recommended)
   - **Multi-AZ:** No (for testing; enable for production)
10. **Create database**

**Wait 5-10 minutes** for the instance to be available.

---

## Step 2: Configure Security Group

1. **Go to EC2 Console** → **Security Groups**
2. **Find the security group** attached to your RDS instance (e.g. `rds-launch-wizard-xxx`)
3. **Edit inbound rules:**
   - **Type:** PostgreSQL
   - **Port:** 5432
   - **Source:** 
     - For local testing: `My IP` (your current IP)
     - For ECS: The security group of your ECS tasks (or VPC CIDR)
   - **Description:** Allow PostgreSQL from local/ECS

**Save rules.**

---

## Step 3: Get RDS Endpoint

1. **Go to RDS Console** → **Databases** → Click your instance (`cloudretail-db`)
2. **Copy the endpoint** (e.g. `cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com`)
3. **Note the port:** Usually `5432`

**Your DATABASE_URL will be:**
```
postgresql://cloudretail:cloudretail123@cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com:5432/cloudretail
```

---

## Step 4: Test Connection Locally

### Option A: Using psql (if installed)

```bash
psql -h cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com -U cloudretail -d cloudretail
# Enter password when prompted
```

### Option B: Using Docker

```bash
docker run -it --rm postgres:15-alpine psql -h cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com -U cloudretail -d cloudretail
# Enter password: cloudretail123
```

### Option C: Using Node.js script

Run the test script (see `scripts/test-rds-connection.js`):

```bash
node scripts/test-rds-connection.js
```

---

## Step 5: Initialize Database Schema

### Option A: Using psql

```bash
# From your local machine (if psql installed)
psql -h cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com -U cloudretail -d cloudretail -f db/init.sql
```

### Option B: Using Docker

```bash
# Run init.sql
docker run -it --rm -v "$(pwd)/db:/db" postgres:15-alpine psql -h cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com -U cloudretail -d cloudretail -f /db/init.sql

# Run seed-products.sql
docker run -it --rm -v "$(pwd)/db:/db" postgres:15-alpine psql -h cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com -U cloudretail -d cloudretail -f /db/seed-products.sql
```

### Option C: Using Node.js script

```bash
node scripts/migrate-to-rds.js
```

---

## Step 6: Update docker-compose.yml for RDS

### Option A: Use override file (Recommended - keeps local Docker Postgres)

1. **Create `docker-compose.override.yml`** (see `docker-compose.override.yml.example`):

```yaml
services:
  auth-service:
    environment:
      - DATABASE_URL=postgresql://cloudretail:cloudretail123@cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com:5432/cloudretail
  product-service:
    environment:
      - DATABASE_URL=postgresql://cloudretail:cloudretail123@cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com:5432/cloudretail
  order-service:
    environment:
      - DATABASE_URL=postgresql://cloudretail:cloudretail123@cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com:5432/cloudretail
```

2. **Comment out or remove the `postgres` service** in `docker-compose.yml` (or leave it; services will use RDS from override):

```yaml
# postgres:
#   image: postgres:15-alpine
#   ...
```

3. **Update `depends_on`** in services to remove `postgres`:

```yaml
auth-service:
  depends_on:
    # postgres:
    #   condition: service_healthy
```

### Option B: Direct edit (simpler but loses local Postgres)

Edit `docker-compose.yml` directly:

1. **Comment out `postgres` service**
2. **Update `DATABASE_URL`** in all services to RDS endpoint
3. **Remove `depends_on: postgres`** from services

---

## Step 7: Test with Docker Compose

```bash
# Start services (they'll connect to RDS)
docker-compose up -d --build

# Check logs
docker-compose logs auth-service
docker-compose logs product-service
docker-compose logs order-service

# Test API
curl http://localhost:8080/products/products
curl http://localhost:8080/health
```

**Expected:** Services start without errors, products are returned from RDS.

---

## Step 8: Verify Data

```bash
# Connect to RDS and check tables
psql -h cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com -U cloudretail -d cloudretail

# In psql:
\dt                    # List tables
SELECT COUNT(*) FROM products;  # Should show 66
SELECT COUNT(*) FROM orders;    # Should show 0 (or your orders)
SELECT * FROM categories LIMIT 5;
\q
```

---

## Troubleshooting

### Connection refused / timeout

- **Check security group:** Ensure inbound rule allows your IP (or ECS security group)
- **Check public access:** If connecting from local, RDS must have "Publicly accessible = Yes"
- **Check VPC:** Ensure RDS is in a VPC with internet gateway (for public access)

### Authentication failed

- **Check username/password:** Use the master username and password you set
- **Check database name:** Ensure database `cloudretail` exists

### SSL required

RDS may require SSL. Update connection string:

```
postgresql://cloudretail:cloudretail123@cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com:5432/cloudretail?sslmode=require
```

Or set `sslmode=disable` for testing (not recommended for production).

---

## Next Steps

Once RDS is working locally:

1. ✅ **Phase 1 Complete:** Database is in the cloud
2. **Phase 2:** Deploy services to ECS (they'll use the same RDS endpoint)
3. **Phase 3:** Deploy frontend to S3+CloudFront

---

## Cost Estimate

- **db.t3.micro (free tier):** $0/month for 12 months (750 hours/month)
- **db.t3.micro (after free tier):** ~$15/month
- **db.t4g.micro:** ~$13/month
- **Storage:** $0.115/GB/month (20 GB = ~$2.30/month)

**Total for testing:** ~$0-15/month depending on free tier eligibility.

---

## Security Best Practices

1. **Use strong password:** Don't use `cloudretail123` in production
2. **Use Secrets Manager:** Store `DATABASE_URL` in AWS Secrets Manager, reference in ECS task definition
3. **Restrict access:** Only allow ECS security group, not `0.0.0.0/0`
4. **Enable encryption:** Already enabled in step 1
5. **Enable backups:** Set retention > 0 for production
6. **Multi-AZ:** Enable for production (high availability)
