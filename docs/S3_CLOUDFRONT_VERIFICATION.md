# S3 and CloudFront Verification Report

**Date:** 2026-02-06  
**Distribution ID:** E5NDUHWUOTIHT  
**Domain:** https://dnvv6gc711n1q.cloudfront.net  
**S3 Bucket:** cloudretail-bucket (ap-south-1)

---

## 1. S3 Bucket Status

| Check | Status | Details |
|-------|--------|---------|
| **Bucket exists** | ✅ | `cloudretail-bucket` in ap-south-1 |
| **Contents** | ✅ | `index.html`, `asset-manifest.json`, `static/css/`, `static/js/` |
| **Bucket policy** | ✅ | Allows CloudFront (OAC) to GetObject. Condition: `AWS:SourceArn` = distribution E5NDUHWUOTIHT |
| **CORS** | ✅ | Configured: GET, HEAD from CloudFront and localhost origins |
| **Public access** | ✅ | Blocked; access only via CloudFront (OAC) |
| **index.html** | ✅ | Content-Type: text/html, 451 bytes |
| **Static assets** | ✅ | main.*.js, main.*.css and maps present |

**S3 structure:**
```
s3://cloudretail-bucket/
├── index.html
├── asset-manifest.json
└── static/
    ├── css/
    │   └── main.*.css (+ .map)
    └── js/
        └── main.*.js (+ .LICENSE.txt, .map)
```

---

## 2. CloudFront Distribution Status

| Check | Status | Details |
|-------|--------|---------|
| **Distribution** | ✅ | E5NDUHWUOTIHT, Status: Deployed, Enabled |
| **Domain** | ✅ | dnvv6gc711n1q.cloudfront.net |
| **HTTPS** | ✅ | ViewerProtocolPolicy: redirect-to-https |
| **Default root** | ✅ | DefaultRootObject: index.html |
| **Compression** | ✅ | Compress: true |
| **Custom errors** | ✅ | 403 and 404 → /index.html (200) for SPA routing |

### Origins

| Origin | Type | Purpose |
|--------|------|---------|
| **S3 (cloudretail-bucket)** | S3, OAC | Default origin – static frontend |
| **ALB (cloudretail-alb-...)** | Custom, HTTP | API – auth, products, orders |

### Cache behaviors (path → origin)

| Path pattern | Target | Methods | Purpose |
|--------------|--------|---------|---------|
| **Default (*)** | S3 | GET, HEAD | Static assets, index.html, SPA routes |
| **/api/*** | ALB | GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS | API (if used) |
| **products/*** | ALB | All + OPTIONS | Product service |
| **auth/*** | ALB | All + OPTIONS | Auth service |
| **orders/*** | ALB | All + OPTIONS | Order service |

**Note:** Path patterns `products/*`, `auth/*`, `orders/*` match request paths like `/products/...`, `/auth/...`, `/orders/...` (leading slash is optional in CloudFront).

---

## 3. Connectivity Summary

1. **Frontend (SPA)**  
   - User visits `https://dnvv6gc711n1q.cloudfront.net/`  
   - CloudFront default behavior → S3 → returns `index.html`  
   - JS/CSS loaded from same CloudFront domain (e.g. `/static/js/main.*.js`).

2. **API calls**  
   - Frontend uses relative URLs (e.g. `/orders/orders`, `/products/products`) when `REACT_APP_API_URL` is empty.  
   - Same host: `https://dnvv6gc711n1q.cloudfront.net/orders/orders`  
   - CloudFront matches `orders/*` → forwards to ALB → order-service.

3. **SPA deep links**  
   - e.g. `https://dnvv6gc711n1q.cloudfront.net/orders`  
   - Without a file, S3 returns 403/404 → CloudFront custom error → serves `/index.html` with 200 → React Router handles `/orders`.

4. **Security**  
   - S3 has no public read; only CloudFront (with OAC) can read.  
   - HTTPS enforced at CloudFront.

---

## 4. Changes Made

- **S3 CORS:** Added CORS for `https://dnvv6gc711n1q.cloudfront.net` and `http://localhost:3000` (GET, HEAD). Ensures correct behavior if assets or future endpoints need CORS.

---

## 5. Quick Verification Commands

```bash
# List S3 contents
aws s3 ls s3://cloudretail-bucket/ --region ap-south-1

# Check bucket policy
aws s3api get-bucket-policy --bucket cloudretail-bucket --region ap-south-1

# Check CloudFront distribution
aws cloudfront get-distribution --id E5NDUHWUOTIHT --query "Distribution.{Status:Status,DomainName:DomainName}"

# Invalidate cache after frontend deploy
aws cloudfront create-invalidation --distribution-id E5NDUHWUOTIHT --paths "/*"
```

---

## 6. Conclusion

- **S3:** Correct contents, policy (CloudFront OAC only), CORS, and no public access.  
- **CloudFront:** Default (S3) and API behaviors (ALB) configured, HTTPS, default root object, and 403/404 → index.html for the SPA.  
- **Connection:** Frontend and API are correctly served and routed through CloudFront.

If the app still fails (e.g. API errors or blank page), check in order:  
1) Browser console and network tab,  
2) ALB and ECS health and target groups,  
3) Cognito and `REACT_APP_*` env in the build.
