# Postman Test Cases for CloudRetail API

## Setup Instructions

### Base URLs
- **Local Development**: `http://localhost:8080` (API Gateway)
- **AWS Production**: `https://your-alb-url.ap-south-1.elb.amazonaws.com` (replace with your actual ALB URL)

### Authentication
Most endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-token>
```

**Note**: For Cognito authentication, you'll need to get the ID token from the frontend after logging in, or use AWS Cognito CLI/SDK to get tokens.

---

## 1. Health Check Endpoints

### 1.1 Gateway Health Check
- **Method**: GET
- **URL**: `{{baseUrl}}/health`
- **Headers**: None
- **Expected Response**: `200 OK`
```json
{
  "status": "ok",
  "gateway": true
}
```

### 1.2 Auth Service Health
- **Method**: GET
- **URL**: `{{baseUrl}}/auth/health`
- **Headers**: None
- **Expected Response**: `200 OK`
```json
{
  "status": "ok",
  "service": "auth"
}
```

### 1.3 Product Service Health
- **Method**: GET
- **URL**: `{{baseUrl}}/products/health`
- **Headers**: None
- **Expected Response**: `200 OK`
```json
{
  "status": "ok",
  "service": "product"
}
```

### 1.4 Order Service Health
- **Method**: GET
- **URL**: `{{baseUrl}}/orders/health`
- **Headers**: None
- **Expected Response**: `200 OK`
```json
{
  "status": "ok",
  "service": "order"
}
```

---

## 2. Authentication Endpoints

### 2.1 Login (Legacy - if using JWT auth service)
- **Method**: POST
- **URL**: `{{baseUrl}}/auth/login`
- **Headers**: 
  - `Content-Type: application/json`
- **Body** (JSON):
```json
{
  "username": "alice",
  "password": "password123"
}
```
- **Expected Response**: `200 OK`
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```
- **Test Cases**:
  - ✅ Valid credentials
  - ❌ Invalid username
  - ❌ Invalid password
  - ❌ Missing username
  - ❌ Missing password

**Note**: If using Cognito, login is handled client-side. You'll need to extract the ID token from the browser's localStorage or use Cognito SDK.

---

## 3. Product Endpoints

### 3.1 List All Products
- **Method**: GET
- **URL**: `{{baseUrl}}/products/products`
- **Headers**: None
- **Query Parameters** (optional):
  - `category`: Filter by category (e.g., `?category=Electronics`)
- **Expected Response**: `200 OK`
```json
[
  {
    "id": 1,
    "name": "Wireless Bluetooth Headphones",
    "price": 89.99,
    "category": "Electronics",
    "description": "Over-ear noise-cancelling headphones...",
    "stock": 99,
    "image_url": "https://images.unsplash.com/...",
    "discount_percent": 0
  }
]
```
- **Test Cases**:
  - ✅ Get all products
  - ✅ Filter by category
  - ✅ Empty category filter
  - ✅ Invalid category

### 3.2 Get Product by ID
- **Method**: GET
- **URL**: `{{baseUrl}}/products/products/1`
- **Headers**: None
- **Expected Response**: `200 OK`
```json
{
  "id": 1,
  "name": "Wireless Bluetooth Headphones",
  "price": 89.99,
  "category": "Electronics",
  "description": "Over-ear noise-cancelling headphones...",
  "stock": 99,
  "image_url": "https://images.unsplash.com/...",
  "discount_percent": 0
}
```
- **Test Cases**:
  - ✅ Valid product ID
  - ❌ Invalid product ID (404)
  - ❌ Non-numeric ID (400/404)

### 3.3 Create Product (Admin Only)
- **Method**: POST
- **URL**: `{{baseUrl}}/products/products`
- **Headers**: 
  - `Content-Type: application/json`
  - `Authorization: Bearer {{adminToken}}`
- **Body** (JSON):
```json
{
  "name": "Test Product",
  "price": 29.99,
  "category": "Electronics",
  "description": "Test product description",
  "stock": 50,
  "image_url": "https://example.com/image.jpg",
  "discount_percent": 10
}
```
- **Expected Response**: `201 Created`
```json
{
  "id": 67,
  "name": "Test Product",
  "price": 29.99,
  "category": "Electronics",
  "description": "Test product description",
  "stock": 50,
  "image_url": "https://example.com/image.jpg",
  "discount_percent": 10
}
```
- **Test Cases**:
  - ✅ Valid product data (admin)
  - ❌ Missing name (400)
  - ❌ Missing price (400)
  - ❌ Negative price (400)
  - ❌ Negative stock (400)
  - ❌ Invalid discount_percent (>100) (400)
  - ❌ Without admin token (403)
  - ❌ Without token (401)

### 3.4 Update Product (Admin Only)
- **Method**: PUT
- **URL**: `{{baseUrl}}/products/products/1`
- **Headers**: 
  - `Content-Type: application/json`
  - `Authorization: Bearer {{adminToken}}`
- **Body** (JSON):
```json
{
  "name": "Updated Product Name",
  "price": 39.99,
  "stock": 75
}
```
- **Expected Response**: `200 OK`
```json
{
  "id": 1,
  "name": "Updated Product Name",
  "price": 39.99,
  "category": "Electronics",
  "description": "Over-ear noise-cancelling headphones...",
  "stock": 75,
  "image_url": "https://images.unsplash.com/...",
  "discount_percent": 0
}
```
- **Test Cases**:
  - ✅ Update name and price (admin)
  - ✅ Partial update (only stock)
  - ❌ Invalid product ID (404)
  - ❌ Without admin token (403)
  - ❌ Negative values (400)

### 3.5 Delete Product (Admin Only)
- **Method**: DELETE
- **URL**: `{{baseUrl}}/products/products/1`
- **Headers**: 
  - `Authorization: Bearer {{adminToken}}`
- **Expected Response**: `204 No Content`
- **Test Cases**:
  - ✅ Delete existing product (admin)
  - ❌ Delete non-existent product (404)
  - ❌ Without admin token (403)
  - ❌ Without token (401)

---

## 4. Category Endpoints

### 4.1 List Categories
- **Method**: GET
- **URL**: `{{baseUrl}}/products/categories`
- **Headers**: None
- **Query Parameters** (optional):
  - `visible=true`: Show only visible categories
- **Expected Response**: `200 OK`
```json
[
  {
    "id": 1,
    "name": "Electronics",
    "is_visible": true
  },
  {
    "id": 2,
    "name": "Home & Kitchen",
    "is_visible": true
  }
]
```
- **Test Cases**:
  - ✅ Get all categories
  - ✅ Filter visible categories only

### 4.2 List All Categories (Admin Only - includes hidden)
- **Method**: GET
- **URL**: `{{baseUrl}}/products/categories/all`
- **Headers**: 
  - `Authorization: Bearer {{adminToken}}`
- **Expected Response**: `200 OK` (same as above, but includes hidden)
- **Test Cases**:
  - ✅ Get all including hidden (admin)
  - ❌ Without admin token (403)

### 4.3 Create Category (Admin Only)
- **Method**: POST
- **URL**: `{{baseUrl}}/products/categories`
- **Headers**: 
  - `Content-Type: application/json`
  - `Authorization: Bearer {{adminToken}}`
- **Body** (JSON):
```json
{
  "name": "New Category"
}
```
- **Expected Response**: `201 Created`
```json
{
  "id": 10,
  "name": "New Category",
  "is_visible": true
}
```
- **Test Cases**:
  - ✅ Create new category (admin)
  - ❌ Duplicate category name (409 or 400)
  - ❌ Empty name (400)
  - ❌ Without admin token (403)

### 4.4 Update Category (Admin Only)
- **Method**: PUT
- **URL**: `{{baseUrl}}/products/categories/1`
- **Headers**: 
  - `Content-Type: application/json`
  - `Authorization: Bearer {{adminToken}}`
- **Body** (JSON):
```json
{
  "name": "Updated Category Name",
  "is_visible": false
}
```
- **Expected Response**: `200 OK`
```json
{
  "id": 1,
  "name": "Updated Category Name",
  "is_visible": false
}
```
- **Test Cases**:
  - ✅ Update name and visibility (admin)
  - ✅ Partial update (only name)
  - ❌ Invalid category ID (404)
  - ❌ Without admin token (403)

### 4.5 Delete Category (Admin Only)
- **Method**: DELETE
- **URL**: `{{baseUrl}}/products/categories/1`
- **Headers**: 
  - `Authorization: Bearer {{adminToken}}`
- **Expected Response**: `204 No Content`
- **Test Cases**:
  - ✅ Delete existing category (admin)
  - ❌ Delete non-existent category (404)
  - ❌ Without admin token (403)

---

## 5. Order Endpoints

### 5.1 Create Order (Authenticated User)
- **Method**: POST
- **URL**: `{{baseUrl}}/orders/orders`
- **Headers**: 
  - `Content-Type: application/json`
  - `Authorization: Bearer {{userToken}}`
- **Body** (JSON):
```json
{
  "productId": 1,
  "quantity": 2
}
```
- **Expected Response**: `201 Created`
```json
{
  "orderId": "1736179200000",
  "product": {
    "id": 1,
    "name": "Wireless Bluetooth Headphones",
    "price": 89.99
  },
  "quantity": 2,
  "user": "alice@test.com",
  "status": "CONFIRMED"
}
```
- **Test Cases**:
  - ✅ Create order with valid product (authenticated)
  - ✅ Create order with quantity > 1
  - ❌ Invalid productId (400)
  - ❌ Product not found (400)
  - ❌ Insufficient stock (400)
  - ❌ Quantity < 1 (400)
  - ❌ Missing productId (400)
  - ❌ Without token (401)
  - ❌ Invalid token (403)

### 5.2 Get User Orders (Authenticated User)
- **Method**: GET
- **URL**: `{{baseUrl}}/orders/orders`
- **Headers**: 
  - `Authorization: Bearer {{userToken}}`
- **Expected Response**: `200 OK`
```json
[
  {
    "orderId": "1736179200000",
    "product": {
      "id": 1,
      "name": "Wireless Bluetooth Headphones",
      "price": 89.99
    },
    "quantity": 2,
    "user": "alice@test.com",
    "status": "CONFIRMED",
    "createdAt": "2026-02-06T15:00:00.000Z"
  }
]
```
- **Test Cases**:
  - ✅ Get orders for authenticated user
  - ✅ Empty list if no orders
  - ❌ Without token (401)
  - ❌ Invalid token (403)

### 5.3 Get Order by ID (Authenticated User)
- **Method**: GET
- **URL**: `{{baseUrl}}/orders/orders/1736179200000`
- **Headers**: 
  - `Authorization: Bearer {{userToken}}`
- **Expected Response**: `200 OK`
```json
{
  "orderId": "1736179200000",
  "product": {
    "id": 1,
    "name": "Wireless Bluetooth Headphones",
    "price": 89.99
  },
  "quantity": 2,
  "user": "alice@test.com",
  "status": "CONFIRMED",
  "createdAt": "2026-02-06T15:00:00.000Z"
}
```
- **Test Cases**:
  - ✅ Get own order (authenticated)
  - ❌ Get another user's order (403 or 404)
  - ❌ Invalid order ID (404)
  - ❌ Without token (401)

### 5.4 Cancel Order (Authenticated User - CONFIRMED only)
- **Method**: POST
- **URL**: `{{baseUrl}}/orders/orders/1736179200000/cancel`
- **Headers**: 
  - `Authorization: Bearer {{userToken}}`
- **Expected Response**: `200 OK`
```json
{
  "orderId": "1736179200000",
  "product": {
    "id": 1,
    "name": "Wireless Bluetooth Headphones",
    "price": 89.99
  },
  "quantity": 2,
  "user": "alice@test.com",
  "status": "CANCELLED",
  "createdAt": "2026-02-06T15:00:00.000Z"
}
```
- **Test Cases**:
  - ✅ Cancel CONFIRMED order (owner)
  - ❌ Cancel SHIPPED order (400)
  - ❌ Cancel DELIVERED order (400)
  - ❌ Cancel another user's order (403/404)
  - ❌ Invalid order ID (404)
  - ❌ Without token (401)

### 5.5 List All Orders (Admin Only)
- **Method**: GET
- **URL**: `{{baseUrl}}/orders/orders/admin/all`
- **Headers**: 
  - `Authorization: Bearer {{adminToken}}`
- **Expected Response**: `200 OK`
```json
[
  {
    "orderId": "1736179200000",
    "product": {
      "id": 1,
      "name": "Wireless Bluetooth Headphones",
      "price": 89.99
    },
    "quantity": 2,
    "user": "alice@test.com",
    "status": "CONFIRMED",
    "createdAt": "2026-02-06T15:00:00.000Z"
  },
  {
    "orderId": "1736179201000",
    "product": {
      "id": 2,
      "name": "Mechanical Gaming Keyboard",
      "price": 129.99
    },
    "quantity": 1,
    "user": "bob@test.com",
    "status": "SHIPPED",
    "createdAt": "2026-02-06T15:01:00.000Z"
  }
]
```
- **Test Cases**:
  - ✅ Get all orders (admin)
  - ✅ Empty list if no orders
  - ❌ Without admin token (403)
  - ❌ Without token (401)
  - ❌ Regular user token (403)

### 5.6 Update Order Status (Admin Only)
- **Method**: PATCH
- **URL**: `{{baseUrl}}/orders/orders/1736179200000/status`
- **Headers**: 
  - `Content-Type: application/json`
  - `Authorization: Bearer {{adminToken}}`
- **Body** (JSON):
```json
{
  "status": "SHIPPED"
}
```
- **Expected Response**: `200 OK`
```json
{
  "orderId": "1736179200000",
  "product": {
    "id": 1,
    "name": "Wireless Bluetooth Headphones",
    "price": 89.99
  },
  "quantity": 2,
  "user": "alice@test.com",
  "status": "SHIPPED",
  "createdAt": "2026-02-06T15:00:00.000Z"
}
```
- **Valid Status Values**: `CONFIRMED`, `SHIPPED`, `DELIVERED`, `CANCELLED`
- **Test Cases**:
  - ✅ Update to SHIPPED (admin)
  - ✅ Update to DELIVERED (admin)
  - ✅ Update to CANCELLED (admin)
  - ❌ Invalid status value (400)
  - ❌ Invalid order ID (404)
  - ❌ Without admin token (403)
  - ❌ Without token (401)

---

## 6. Admin User Management Endpoints

### 6.1 List All Users (Admin Only)
- **Method**: GET
- **URL**: `{{baseUrl}}/auth/admin/users`
- **Headers**: 
  - `Authorization: Bearer {{adminToken}}`
- **Expected Response**: `200 OK`
```json
[
  {
    "id": 1,
    "username": "alice",
    "createdAt": "2026-02-01T10:00:00.000Z"
  },
  {
    "id": 2,
    "username": "bob",
    "createdAt": "2026-02-01T11:00:00.000Z"
  }
]
```
- **Test Cases**:
  - ✅ Get all users (admin)
  - ❌ Without admin token (403)
  - ❌ Without token (401)

---

## Postman Collection Setup

### Environment Variables
Create a Postman environment with these variables:

```json
{
  "baseUrl": "http://localhost:8080",
  "userToken": "",
  "adminToken": "",
  "orderId": "",
  "productId": "1"
}
```

### Pre-request Scripts

**For endpoints requiring authentication**, add this pre-request script to automatically set the token:

```javascript
// Set token based on endpoint
if (pm.request.url.toString().includes('/admin/')) {
    pm.request.headers.add({
        key: 'Authorization',
        value: 'Bearer ' + pm.environment.get('adminToken')
    });
} else if (pm.request.url.toString().includes('/orders/') || pm.request.url.toString().includes('/products/products')) {
    // Check if it's a POST/PUT/DELETE (requires auth)
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(pm.request.method)) {
        pm.request.headers.add({
            key: 'Authorization',
            value: 'Bearer ' + pm.environment.get('userToken')
        });
    }
}
```

### Test Scripts

Add these test scripts to validate responses:

**For successful responses (200, 201, 204)**:
```javascript
pm.test("Status code is 200/201/204", function () {
    pm.expect(pm.response.code).to.be.oneOf([200, 201, 204]);
});

pm.test("Response time is less than 2000ms", function () {
    pm.expect(pm.response.responseTime).to.be.below(2000);
});
```

**For error responses (400, 401, 403, 404)**:
```javascript
pm.test("Status code is error", function () {
    pm.expect(pm.response.code).to.be.oneOf([400, 401, 403, 404, 500]);
});

pm.test("Error message exists", function () {
    const jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('message');
});
```

**For order creation**:
```javascript
pm.test("Order created successfully", function () {
    pm.response.to.have.status(201);
    const jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('orderId');
    pm.expect(jsonData).to.have.property('product');
    pm.expect(jsonData).to.have.property('status');
    
    // Save orderId for later use
    pm.environment.set("orderId", jsonData.orderId);
});
```

---

## Test Execution Order

### Recommended Test Sequence:

1. **Health Checks** (1.1-1.4)
   - Verify all services are running

2. **Authentication** (2.1)
   - Get tokens for user and admin (if using JWT auth service)
   - Or extract tokens from Cognito after frontend login

3. **Products** (3.1-3.5)
   - List products
   - Get product by ID
   - Create product (admin)
   - Update product (admin)
   - Delete product (admin)

4. **Categories** (4.1-4.5)
   - List categories
   - Create category (admin)
   - Update category (admin)
   - Delete category (admin)

5. **Orders** (5.1-5.6)
   - Create order (user)
   - Get user orders
   - Get order by ID
   - Cancel order (user)
   - List all orders (admin)
   - Update order status (admin)

6. **Admin Users** (6.1)
   - List all users (admin)

---

## Notes

1. **Cognito Authentication**: If your system uses AWS Cognito, you'll need to:
   - Log in through the frontend
   - Extract the ID token from browser localStorage (`cloudretail_token`)
   - Use that token in Postman's Authorization header

2. **Token Expiration**: JWT tokens expire after 1 hour. Refresh tokens as needed.

3. **Rate Limiting**: The API gateway has rate limiting:
   - API endpoints: 20 req/s per IP
   - Login endpoints: 5 req/s per IP

4. **CORS**: All endpoints support CORS from any origin.

5. **Error Responses**: All error responses follow this format:
```json
{
  "message": "Error description"
}
```

---

## Export Postman Collection

To export this as a Postman Collection JSON, you can use Postman's collection builder or manually create a collection file. The collection should include:
- All endpoints listed above
- Environment variables
- Pre-request scripts
- Test scripts
- Example requests and responses
