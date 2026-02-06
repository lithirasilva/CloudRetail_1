# RDS Quick Start Checklist

Follow these steps to switch from Docker Postgres to AWS RDS.

---

## ✅ Pre-Flight Checklist

- [ ] AWS account with RDS access
- [ ] AWS CLI configured (optional, for scripts)
- [ ] Local Docker Compose working (to test RDS connection)

---

## 🚀 Step-by-Step (15-20 minutes)

### 1. Create RDS Instance (5-10 min)

1. **AWS Console** → **RDS** → **Create database**
2. **Engine:** PostgreSQL 15
3. **Template:** Free tier (or Production)
4. **Settings:**
   - Identifier: `cloudretail-db`
   - Username: `cloudretail`
   - Password: `cloudretail123` (or secure password)
   - Database name: `cloudretail`
5. **Instance:** `db.t3.micro` (free tier)
6. **Connectivity:** 
   - Public access: **Yes** (for testing)
   - Security group: Create new
7. **Create database** → Wait for "Available"

**📝 Copy the endpoint:** `cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com`

---

### 2. Configure Security Group (2 min)

1. **EC2 Console** → **Security Groups**
2. Find RDS security group → **Edit inbound rules**
3. **Add rule:**
   - Type: PostgreSQL
   - Port: 5432
   - Source: `My IP` (or `0.0.0.0/0` for testing only)
4. **Save**

---

### 3. Test Connection (2 min)

```bash
# Option A: Using test script
node scripts/test-rds-connection.js postgresql://cloudretail:cloudretail123@cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com:5432/cloudretail

# Option B: Using Docker
docker run -it --rm postgres:15-alpine psql -h cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com -U cloudretail -d cloudretail
# Password: cloudretail123
```

**Expected:** Connection successful ✅

---

### 4. Initialize Database (3 min)

```bash
# Option A: Using migration script
node scripts/migrate-to-rds.js postgresql://cloudretail:cloudretail123@cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com:5432/cloudretail

# Option B: Using Docker
docker run -it --rm -v "$(pwd)/db:/db" postgres:15-alpine psql -h cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com -U cloudretail -d cloudretail -f /db/init.sql
docker run -it --rm -v "$(pwd)/db:/db" postgres:15-alpine psql -h cloudretail-db.xxxxx.ap-south-1.rds.amazonaws.com -U cloudretail -d cloudretail -f /db/seed-products.sql
```

**Expected:** 66 products, 2 users, 10+ categories ✅

---

### 5. Update Docker Compose (2 min)

**Option A: Use override file (recommended)**

```bash
# Copy example
cp docker-compose.override.yml.example docker-compose.override.yml

# Edit docker-compose.override.yml
# Replace xxxxx with your RDS endpoint
```

**Option B: Edit docker-compose.yml directly**

Comment out `postgres` service and update `DATABASE_URL` in all services.

---

### 6. Test Services (2 min)

```bash
# Start services (they'll use RDS)
docker-compose up -d --build

# Check logs
docker-compose logs auth-service | tail -20
docker-compose logs product-service | tail -20

# Test API
curl http://localhost:8080/products/products | jq 'length'
# Should return 66
```

**Expected:** Services start, products returned from RDS ✅

---

## ✅ Verification

- [ ] RDS instance is "Available"
- [ ] Security group allows your IP
- [ ] Connection test passes
- [ ] Database has 66 products
- [ ] Docker services connect to RDS
- [ ] API returns products from RDS

---

## 🎉 Success!

**Phase 1 Complete:** Database is now in AWS RDS.

**Next:** Phase 2 - Deploy services to ECS (see `docs/RECOMMENDED_FLOW.md`)

---

## 🆘 Troubleshooting

| Issue | Solution |
|-------|----------|
| Connection timeout | Check security group inbound rules |
| Authentication failed | Verify username/password |
| Database doesn't exist | Run init.sql manually |
| SSL required | Add `?sslmode=require` to DATABASE_URL |

See `docs/RDS_SETUP_GUIDE.md` for detailed troubleshooting.
