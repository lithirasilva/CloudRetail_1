# CloudRetail Testing Guide

## Manual API Tests (Postman/cURL)

### Login
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"password123"}'
```

### List Products
```bash
curl http://localhost:8080/products/products
```

### Create Order (use token from login)
```bash
curl -X POST http://localhost:8080/orders/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"productId":1,"quantity":2}'
```

### List Orders
```bash
curl http://localhost:8080/orders/orders \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## E2E Flow

1. Start backend: `docker compose up -d`
2. Start frontend: `cd frontend/ecommerce-frontend && npm start`
3. Login as alice / password123
4. Add products to cart
5. Checkout
6. View order in My Orders
7. Open Order Detail – status polls every 5 seconds
