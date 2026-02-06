const express = require("express");
const axios = require("axios");
const jwt = require("jsonwebtoken");
const jwksClient = require("jwks-rsa");
const { Pool } = require("pg");

const app = express();
app.use(express.json());

// CORS: allow all origins for API access
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept, X-Requested-With, Origin");
  res.setHeader("Access-Control-Max-Age", "86400");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

const COGNITO_USER_POOL_ID = process.env.COGNITO_USER_POOL_ID;
const COGNITO_REGION = process.env.COGNITO_REGION || (COGNITO_USER_POOL_ID && COGNITO_USER_POOL_ID.split("_")[0]) || "ap-south-1";
const SECRET_KEY = process.env.JWT_SECRET || "supersecret123";
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || "http://localhost:3002";
const ORDER_EVENT_WEBHOOK = process.env.ORDER_EVENT_WEBHOOK || ""; // e.g. Lambda Function URL or EventBridge partner
// Remove sslmode from URL if present (we set ssl config explicitly)
const dbUrl = process.env.DATABASE_URL ? process.env.DATABASE_URL.replace(/[?&]sslmode=[^&]*/g, '') : null;
const pool = dbUrl
  ? new Pool({
      connectionString: dbUrl,
      connectionTimeoutMillis: 10000,
      ssl: dbUrl.includes("rds.amazonaws.com") ? { rejectUnauthorized: false } : false,
    })
  : null;

// Circuit breaker for product-service calls
const CIRCUIT_FAILURE_THRESHOLD = 5;
const CIRCUIT_RESET_MS = 30000;
const circuit = { state: "closed", failures: 0, lastFailure: 0 };
function isCircuitOpen() {
  if (circuit.state !== "open") return false;
  if (Date.now() - circuit.lastFailure > CIRCUIT_RESET_MS) {
    circuit.state = "half_open";
    circuit.failures = 0;
    return false;
  }
  return true;
}
function recordSuccess() {
  circuit.failures = 0;
  circuit.state = "closed";
}
function recordFailure() {
  circuit.failures++;
  circuit.lastFailure = Date.now();
  if (circuit.failures >= CIRCUIT_FAILURE_THRESHOLD) circuit.state = "open";
}

// Retry with exponential backoff for product-service GET
const MAX_RETRIES = 3;
const RETRY_BASE_MS = 500;
async function fetchProductWithRetry(productId) {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (isCircuitOpen()) {
      throw new Error("Circuit breaker open: product service unavailable");
    }
    try {
      const res = await axios.get(`${PRODUCT_SERVICE_URL}/products/${productId}`, { timeout: 5000 });
      recordSuccess();
      return res.data;
    } catch (err) {
      recordFailure();
      if (attempt === MAX_RETRIES) throw err;
      await new Promise((r) => setTimeout(r, RETRY_BASE_MS * Math.pow(2, attempt)));
    }
  }
}

// Emit order.created event (EventBridge/Lambda webhook)
function emitOrderCreated(order) {
  if (!ORDER_EVENT_WEBHOOK) return;
  axios.post(ORDER_EVENT_WEBHOOK, { source: "cloudretail.order", "detail-type": "OrderCreated", detail: order }, { timeout: 3000 }).catch((err) => console.error("Order event webhook error:", err.message));
}

const ordersStore = new Map();

const COGNITO_JWKS = process.env.COGNITO_JWKS; // Optional: embedded JWKS JSON

// Parse embedded JWKS if provided
let embeddedJwks = null;
if (COGNITO_JWKS) {
  try {
    embeddedJwks = JSON.parse(COGNITO_JWKS);
    console.log("Using embedded JWKS with", embeddedJwks.keys?.length || 0, "keys");
  } catch (e) {
    console.error("Failed to parse COGNITO_JWKS:", e.message);
  }
}

// Convert JWK to PEM format
function jwkToPem(jwk) {
  if (jwk.kty !== "RSA") throw new Error("Only RSA keys supported");
  const n = Buffer.from(jwk.n, "base64url");
  const e = Buffer.from(jwk.e, "base64url");
  
  function encodeLength(len) {
    if (len < 128) return Buffer.from([len]);
    if (len < 256) return Buffer.from([0x81, len]);
    return Buffer.from([0x82, (len >> 8) & 0xff, len & 0xff]);
  }
  
  function encodeInteger(buf) {
    if (buf[0] & 0x80) buf = Buffer.concat([Buffer.from([0]), buf]);
    return Buffer.concat([Buffer.from([0x02]), encodeLength(buf.length), buf]);
  }
  
  const nEnc = encodeInteger(n);
  const eEnc = encodeInteger(e);
  const seq = Buffer.concat([nEnc, eEnc]);
  const seqEnc = Buffer.concat([Buffer.from([0x30]), encodeLength(seq.length), seq]);
  
  const bitString = Buffer.concat([Buffer.from([0x00]), seqEnc]);
  const bitStringEnc = Buffer.concat([Buffer.from([0x03]), encodeLength(bitString.length), bitString]);
  
  const algId = Buffer.from([0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00]);
  
  const pubKeyInfo = Buffer.concat([algId, bitStringEnc]);
  const pubKeyInfoEnc = Buffer.concat([Buffer.from([0x30]), encodeLength(pubKeyInfo.length), pubKeyInfo]);
  
  return `-----BEGIN PUBLIC KEY-----\n${pubKeyInfoEnc.toString("base64").match(/.{1,64}/g).join("\n")}\n-----END PUBLIC KEY-----`;
}

const pemCache = {};

function getKeyFromEmbeddedJwks(kid) {
  if (!embeddedJwks || !embeddedJwks.keys) return null;
  if (pemCache[kid]) return pemCache[kid];
  
  const key = embeddedJwks.keys.find(k => k.kid === kid);
  if (!key) return null;
  
  try {
    pemCache[kid] = jwkToPem(key);
    return pemCache[kid];
  } catch (e) {
    console.error("Failed to convert JWK to PEM:", e.message);
    return null;
  }
}

let cognitoJwksClient = null;
if (COGNITO_USER_POOL_ID && !embeddedJwks) {
  cognitoJwksClient = jwksClient({
    jwksUri: `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}/.well-known/jwks.json`,
    cache: true,
    cacheMaxAge: 86400000,
    rateLimit: true,
    jwksRequestsPerMinute: 5,
    timeout: 10000,
  });
}

function getSigningKey(header, callback) {
  if (embeddedJwks) {
    const pem = getKeyFromEmbeddedJwks(header.kid);
    if (pem) return callback(null, pem);
    console.warn("Key not found in embedded JWKS, kid:", header.kid);
  }
  
  if (!cognitoJwksClient) return callback(new Error("Cognito not configured"));
  cognitoJwksClient.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    const signingKey = key?.getPublicKey();
    callback(null, signingKey);
  });
}

function verifyCognitoToken(token) {
  return new Promise((resolve, reject) => {
    jwt.verify(
      token,
      getSigningKey,
      {
        algorithms: ["RS256"],
        issuer: `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}`,
      },
      (err, decoded) => {
        if (err) return reject(err);
        resolve(decoded);
      }
    );
  });
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) return res.status(401).json({ message: "Missing token" });

  if (cognitoJwksClient || embeddedJwks) {
    verifyCognitoToken(token)
      .then((payload) => {
        if (payload.token_use !== "id") {
          return res.status(403).json({ message: "Invalid token" });
        }
        req.user = {
          username: payload.email || payload["cognito:username"] || payload.sub,
          sub: payload.sub,
        };
        next();
      })
      .catch((err) => {
        console.error("Cognito verify error:", err.message);
        res.status(403).json({ message: "Invalid token" });
      });
    return;
  }

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ message: "Invalid token" });
    req.user = user;
    next();
  });
}

function requireAdmin(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Missing token" });
  if (!cognitoJwksClient && !embeddedJwks) return res.status(503).json({ message: "Admin auth not configured" });
  verifyCognitoToken(token)
    .then((payload) => {
      if (payload.token_use !== "id") return res.status(403).json({ message: "Invalid token" });
      const groups = payload["cognito:groups"] || [];
      if (!groups.some((g) => String(g).toLowerCase() === "admin")) {
        return res.status(403).json({ message: "Admin access required" });
      }
      req.user = { username: payload.email || payload["cognito:username"] || payload.sub, sub: payload.sub };
      next();
    })
    .catch((err) => {
      console.error("Admin verify error:", err.message);
      res.status(403).json({ message: "Invalid token" });
    });
}

async function saveOrder(order) {
  if (pool) {
    try {
      await pool.query(
        `INSERT INTO orders (order_id, product_id, product_name, product_price, quantity, username, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          order.orderId,
          order.product.id,
          order.product.name,
          order.product.price,
          order.quantity,
          order.user,
          order.status,
        ]
      );
      return true;
    } catch (err) {
      console.error("DB error:", err.message);
    }
  }
  ordersStore.set(order.orderId, order);
  return true;
}

async function getOrdersByUser(username) {
  if (pool) {
    try {
      // Join with products table to get current product info as fallback
      const res = await pool.query(
        `SELECT o.order_id as "orderId", o.product_id as "productId",
                COALESCE(o.product_name, p.name, 'Product') as "productName", 
                COALESCE(o.product_price, p.price, 0) as "productPrice",
                o.quantity, o.username as "user", o.status, o.created_at as "createdAt"
         FROM orders o
         LEFT JOIN products p ON o.product_id = p.id
         WHERE o.username = $1 ORDER BY o.created_at DESC`,
        [username]
      );
      return res.rows.map(r => ({
        orderId: r.orderId,
        product: { 
          id: r.productId, 
          name: r.productName || 'Product', 
          price: parseFloat(r.productPrice) || 0 
        },
        quantity: r.quantity || 1,
        user: r.user,
        status: r.status || 'CONFIRMED',
        createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
      }));
    } catch (err) {
      console.error("DB error getOrdersByUser:", err.message);
    }
  }
  return Array.from(ordersStore.values())
    .filter(o => o.user === username)
    .sort((a, b) => Number(b.orderId) - Number(a.orderId));
}

async function getOrderById(orderId, username) {
  if (pool) {
    try {
      // Join with products table to get current product info as fallback
      const res = await pool.query(
        `SELECT o.order_id as "orderId", o.product_id as "productId",
                COALESCE(o.product_name, p.name, 'Product') as "productName", 
                COALESCE(o.product_price, p.price, 0) as "productPrice",
                o.quantity, o.username as "user", o.status, o.created_at as "createdAt"
         FROM orders o
         LEFT JOIN products p ON o.product_id = p.id
         WHERE o.order_id = $1`,
        [orderId]
      );
      if (res.rows[0]) {
        const r = res.rows[0];
        if (username && r.user !== username) return null;
        return {
          orderId: r.orderId,
          product: { 
            id: r.productId, 
            name: r.productName || 'Product', 
            price: parseFloat(r.productPrice) || 0 
          },
          quantity: r.quantity || 1,
          user: r.user,
          status: r.status || 'CONFIRMED',
          createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
        };
      }
    } catch (err) {
      console.error("DB error getOrderById:", err.message);
    }
  }
  const order = ordersStore.get(orderId);
  return order && (!username || order.user === username) ? order : null;
}

async function getAllOrders() {
  if (pool) {
    try {
      // Join with products table to get current product info as fallback
      const res = await pool.query(
        `SELECT o.order_id as "orderId", o.product_id as "productId",
                COALESCE(o.product_name, p.name, 'Product') as "productName", 
                COALESCE(o.product_price, p.price, 0) as "productPrice",
                o.quantity, o.username as "user", o.status, o.created_at as "createdAt"
         FROM orders o
         LEFT JOIN products p ON o.product_id = p.id
         ORDER BY o.created_at DESC`
      );
      console.log("getAllOrders: found", res.rows.length, "orders");
      return res.rows.map((r) => ({
        orderId: r.orderId,
        product: { 
          id: r.productId, 
          name: r.productName || 'Product', 
          price: parseFloat(r.productPrice) || 0 
        },
        quantity: r.quantity || 1,
        user: r.user,
        status: r.status || 'CONFIRMED',
        createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
      }));
    } catch (err) {
      console.error("DB error getAllOrders:", err.message);
    }
  }
  return Array.from(ordersStore.values()).sort((a, b) => Number(b.orderId) - Number(a.orderId));
}

const ALLOWED_STATUSES = ["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];
async function updateOrderStatus(orderId, status) {
  if (!ALLOWED_STATUSES.includes(status)) return false;
  if (pool) {
    try {
      const res = await pool.query("UPDATE orders SET status = $1 WHERE order_id = $2 RETURNING order_id", [status, orderId]);
      return res.rowCount > 0;
    } catch (err) {
      console.error("DB error:", err.message);
    }
  }
  const order = ordersStore.get(orderId);
  if (order) { order.status = status; return true; }
  return false;
}

async function decrementProductStock(productId, quantity) {
  if (!pool) return true;
  try {
    const res = await pool.query("UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock >= $1 RETURNING id", [quantity, productId]);
    return res.rowCount > 0;
  } catch (err) {
    console.error("DB error decrementing stock:", err.message);
    return false;
  }
}

// Health check (and /orders/health when ALB forwards path without rewrite)
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "order" });
});
app.get("/orders/health", (req, res) => {
  res.json({ status: "ok", service: "order" });
});

app.post("/orders", authenticateToken, async (req, res) => {
  const productId = req.body != null && req.body.productId != null ? Number(req.body.productId) : NaN;
  let quantity = req.body != null && req.body.quantity != null ? parseInt(req.body.quantity, 10) : 1;
  if (Number.isNaN(productId) || productId < 1) {
    return res.status(400).json({ message: "Invalid or missing productId" });
  }
  if (Number.isNaN(quantity) || quantity < 1) {
    return res.status(400).json({ message: "Quantity must be at least 1" });
  }

  try {
    const product = await fetchProductWithRetry(productId);
    const stock = product.stock != null ? parseInt(product.stock, 10) : 99;
    if (stock < quantity) {
      return res.status(400).json({ message: "Insufficient stock", available: stock });
    }

    const decremented = await decrementProductStock(productId, quantity);
    if (!decremented) {
      return res.status(400).json({ message: "Insufficient stock or product unavailable" });
    }

    const orderId = String(Date.now());
    const order = {
      orderId,
      product,
      quantity,
      user: req.user.username,
      status: "CONFIRMED",
    };

    await saveOrder(order);
    emitOrderCreated(order);
    res.status(201).json(order);
  } catch (error) {
    console.error("Order Service: Failed to get product:", error.message);
    res.status(400).json({
      message: "Order failed - Product not available",
      details: error.message,
    });
  }
});

app.get("/orders", authenticateToken, async (req, res) => {
  const userOrders = await getOrdersByUser(req.user.username);
  res.json(userOrders);
});

app.get("/orders/:id", authenticateToken, async (req, res) => {
  const order = await getOrderById(req.params.id, req.user.username);
  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }
  res.json(order);
});

// Admin: list all orders (and fallback for gateway path /orders/orders/admin/all)
const adminListOrders = async (req, res) => {
  try {
    console.log("Admin list orders requested by:", req.user?.username);
    const orders = await getAllOrders();
    console.log("Returning", orders.length, "orders to admin");
    res.json(orders);
  } catch (err) {
    console.error("Admin list orders error:", err);
    res.status(500).json({ message: "Failed to list orders" });
  }
};
app.get("/orders/admin/all", requireAdmin, adminListOrders);
app.get("/orders/orders/admin/all", requireAdmin, adminListOrders);

// Cancel order handler (shared for both path shapes for gateway compatibility)
async function handleCancelOrder(req, res) {
  const orderId = req.params.id;
  const order = await getOrderById(orderId, req.user.username);
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.status !== "CONFIRMED") {
    return res.status(400).json({ message: "Only confirmed orders can be cancelled" });
  }
  const updated = await updateOrderStatus(orderId, "CANCELLED");
  if (!updated) return res.status(500).json({ message: "Failed to cancel order" });
  const updatedOrder = await getOrderById(orderId, null);
  res.json(updatedOrder);
}

// Customer: cancel own order (only when CONFIRMED)
app.post("/orders/:id/cancel", authenticateToken, handleCancelOrder);
// Gateway may forward full path without rewrite
app.post("/orders/orders/:id/cancel", authenticateToken, handleCancelOrder);

// Admin: update order status (and fallback for gateway path /orders/orders/:id/status)
const adminUpdateStatus = async (req, res) => {
  const status = req.body && req.body.status != null ? String(req.body.status).toUpperCase() : "";
  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Invalid status", allowed: ALLOWED_STATUSES });
  }
  const orderId = req.params.id;
  if (!orderId) return res.status(400).json({ message: "Order id required" });
  const updated = await updateOrderStatus(orderId, status);
  if (!updated) return res.status(404).json({ message: "Order not found" });
  const order = await getOrderById(orderId, null);
  res.json(order);
};
app.patch("/orders/:id/status", requireAdmin, adminUpdateStatus);
app.patch("/orders/orders/:id/status", requireAdmin, adminUpdateStatus);

const PORT = process.env.PORT || 3003;

if (require.main === module) {
  app.listen(PORT, () => console.log(`Order Service running on port ${PORT}`));
}

module.exports = app;
