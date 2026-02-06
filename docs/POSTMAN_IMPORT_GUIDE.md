# Import Postman Collection & Environment

## Files Ready for Import

You have two files ready to import into Postman Desktop:

1. **`postman-collection.json`** - Complete API test collection (19 requests)
2. **`postman-environment.json`** - Environment with tokens and variables (already configured with Cognito tokens)

**Location:** Both files are in the project root: `d:\Cloud final\cloudretail\`

---

## Step-by-Step Import Instructions

### 1. Import the Collection

1. Open **Postman Desktop**
2. Click **Import** button (top left)
3. Click **Upload Files** or drag and drop
4. Select: `postman-collection.json`
5. Click **Import**

You should now see **"CloudRetail API"** collection in the left sidebar.

### 2. Import the Environment

1. Click the **Environments** icon (eye icon) in the top right
2. Click **Import** button
3. Select: `postman-environment.json`
4. Click **Import**

You should now see **"CloudRetail Local"** environment in the environments dropdown.

### 3. Select the Environment

1. Click the environment dropdown (top right, next to the eye icon)
2. Select **"CloudRetail Local"**

---

## What's Included

### Collection Structure:
- ✅ **Health Checks** (4 requests)
  - Gateway Health Check
  - Auth Service Health
  - Product Service Health
  - Order Service Health

- ✅ **Authentication** (1 request)
  - Login

- ✅ **Products** (5 requests)
  - List All Products
  - Get Product by ID
  - Create Product (Admin)
  - Update Product (Admin)
  - Delete Product (Admin)

- ✅ **Categories** (2 requests)
  - List Categories
  - Create Category (Admin)

- ✅ **Orders** (6 requests)
  - Create Order
  - Get User Orders
  - Get Order by ID
  - Cancel Order
  - List All Orders (Admin)
  - Update Order Status (Admin)

- ✅ **Admin** (1 request)
  - List All Users

### Environment Variables:
- `baseUrl`: `http://localhost:8080`
- `userToken`: ✅ **Already set** (Cognito ID token for alice@test.com)
- `adminToken`: ✅ **Already set** (Same token - user is in admin group)
- `orderId`: (Will be set automatically when you create an order)
- `productId`: `1`

---

## Running Tests

### Run Individual Requests:
1. Select a request from the collection
2. Click **Send**
3. Check the **Test Results** tab at the bottom

### Run Entire Collection:
1. Right-click on **"CloudRetail API"** collection
2. Click **Run collection**
3. Click **Run CloudRetail API**
4. View results in the **Test Results** tab

### Run Specific Folder:
1. Right-click on a folder (e.g., "Health Checks")
2. Click **Run collection**
3. Select the folder you want to run
4. Click **Run**

---

## Test Scripts Included

Each request has automated test scripts that check:
- ✅ Status codes (200, 201, 204)
- ✅ Response time (< 2000ms)
- ✅ Response structure (arrays, required fields)
- ✅ Auto-saves `orderId` and `productId` for dependent requests

---

## Important Notes

### Token Expiration:
- Cognito tokens expire after **1 hour** (3600 seconds)
- If you get 401/403 errors, refresh the token:
  ```powershell
  cd "d:\Cloud final\cloudretail"
  $env:COGNITO_EMAIL="alice@test.com"
  $env:COGNITO_PASSWORD="TempPass123!"
  $token = (node scripts/get-cognito-token.js 2>$null | ConvertFrom-Json).idToken
  ```
  Then update `userToken` and `adminToken` in the environment.

### Prerequisites:
- Make sure your services are running: `docker-compose up -d`
- API Gateway should be accessible at `http://localhost:8080`

### Test Order:
For best results, run tests in this order:
1. Health Checks (verify services are up)
2. Authentication (get fresh token if needed)
3. Products (list → get → create → update → delete)
4. Categories (list → create)
5. Orders (create → get → cancel → admin operations)

---

## Troubleshooting

### "Invalid token" errors:
- Token expired - refresh using the script above
- Wrong environment selected - make sure "CloudRetail Local" is selected

### 500 errors:
- Check service logs: `docker-compose logs`
- Verify database is running: `docker-compose ps`

### 404 errors:
- Some requests need `orderId` or `productId` to exist first
- Run "Create Order" before "Get Order by ID"
- Run "Create Product" before "Update Product"

---

## Quick Reference

**Collection File:** `d:\Cloud final\cloudretail\postman-collection.json`  
**Environment File:** `d:\Cloud final\cloudretail\postman-environment.json`  
**Base URL:** `http://localhost:8080`  
**Test User:** `alice@test.com` (admin group member)
