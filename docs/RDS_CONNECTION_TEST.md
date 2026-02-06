# RDS Connection Test - Your Setup

## Your RDS Details

- **Endpoint:** `cloudretail-db.ch8qwac8k0e2.ap-south-1.rds.amazonaws.com`
- **Port:** `5432`
- **Database:** `cloudretail` (not `postgres` - use your actual database name!)
- **Username:** `cloudretail`
- **Password:** `cloudretail123`

---

## Quick Connection Test (PowerShell)

### Option 1: Simple psql (Recommended for Testing)

```powershell
# Set password as environment variable
$env:PGPASSWORD="cloudretail123"

# Connect (simpler SSL mode for testing)
psql -h cloudretail-db.ch8qwac8k0e2.ap-south-1.rds.amazonaws.com -p 5432 -U cloudretail -d cloudretail
```

**Note:** Changed `dbname=postgres` to `dbname=cloudretail` (your actual database name)

### Option 2: Connection String (Simplified SSL)

```powershell
psql "host=cloudretail-db.ch8qwac8k0e2.ap-south-1.rds.amazonaws.com port=5432 dbname=cloudretail user=cloudretail sslmode=prefer password=cloudretail123"
```

**Changes from AWS console:**
- `dbname=cloudretail` (not `postgres`)
- `sslmode=prefer` (instead of `verify-full` - no certificate needed for testing)
- `password=cloudretail123` (your actual password)

### Option 3: Using Our Test Script

```powershell
# Set DATABASE_URL
$env:DATABASE_URL="postgresql://cloudretail:cloudretail123@cloudretail-db.ch8qwac8k0e2.ap-south-1.rds.amazonaws.com:5432/cloudretail"

# Run test
node scripts/test-rds-connection.js
```

### Option 4: PowerShell Script

```powershell
.\scripts\test-rds-simple.ps1
```

---

## What "Config Security" Means

**Security Configuration = Security Groups + Public Accessibility**

### Where to Check:

1. **Security Groups** (You're already looking at this!)
   - RDS Console → Your Database → **"Connectivity & security"** tab
   - Look at **"Security group rules"**
   - You have: `0.0.0.0/0` on port 5432 ✅ (allows all IPs - good for testing)

2. **Public Accessibility**
   - RDS Console → Your Database → **"Summary"** section (top)
   - Look for **"Publicly accessible"**
   - Should be **"Yes"** for local testing ✅

### What You Have:

✅ **Security group allows `0.0.0.0/0`** (all IPs) - **Good for testing**  
✅ **Port 5432 open** - **Correct**  
⚠️ **Very permissive** - **OK for testing, change for production**

---

## Next Steps

1. **Test connection** using one of the methods above
2. **If connection works:** Run migration script to initialize database
3. **Update Docker Compose** to use RDS endpoint

See `docs/RDS_SECURITY_EXPLAINED.md` for detailed security explanation.
