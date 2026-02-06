const express = require("express");
const jwt = require("jsonwebtoken");
const jwksClient = require("jwks-rsa");
const crypto = require("crypto");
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
const COGNITO_JWKS = process.env.COGNITO_JWKS; // Optional: embedded JWKS JSON

// Remove sslmode from URL if present (we set ssl config explicitly)
const dbUrl = process.env.DATABASE_URL ? process.env.DATABASE_URL.replace(/[?&]sslmode=[^&]*/g, '') : null;
const pool = dbUrl
  ? new Pool({
      connectionString: dbUrl,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 10000,
      statement_timeout: 10000,
      query_timeout: 10000,
      ssl: dbUrl.includes("rds.amazonaws.com") ? { rejectUnauthorized: false } : false,
    })
  : null;

// Log DB connection status and fix sequences
if (pool) {
  console.log("Database URL configured:", dbUrl ? dbUrl.replace(/:[^:@]+@/, ':***@') : 'none');
  // Fix product sequence if out of sync
  pool.query("SELECT setval('products_id_seq', COALESCE((SELECT MAX(id) FROM products), 0) + 1, false)")
    .then(() => console.log("Product sequence synchronized"))
    .catch(err => console.error("Failed to sync product sequence:", err.message));
  // Fix categories sequence if out of sync
  pool.query("SELECT setval('categories_id_seq', COALESCE((SELECT MAX(id) FROM categories), 0) + 1, false)")
    .then(() => console.log("Category sequence synchronized"))
    .catch(err => console.error("Failed to sync category sequence:", err.message));
  
  // Add images to products (one-time update - only updates NULL image_url)
  const imageUpdates = [
    [1, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400'],
    [2, 'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=400'],
    [3, 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=400'],
    [4, 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400'],
    [5, 'https://images.unsplash.com/photo-1625723044792-44de16ccb4e9?w=400'],
    [6, 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400'],
    [7, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400'],
    [8, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400'],
    [9, 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=400'],
    [10, 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=400'],
    [11, 'https://images.unsplash.com/photo-1594385208974-2e75f8d7bb48?w=400'],
    [12, 'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?w=400'],
    [13, 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=400'],
    [14, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400'],
    [15, 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'],
    [16, 'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=400'],
    [17, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400'],
    [18, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400'],
    [19, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400'],
    [20, 'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?w=400'],
    [21, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a45?w=400'],
    [22, 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400'],
    [23, 'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=400'],
    [24, 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=400'],
    [25, 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400'],
    [26, 'https://images.unsplash.com/photo-1490633874781-1c63cc424610?w=400'],
    [27, 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=400'],
    [28, 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=400'],
    [29, 'https://images.unsplash.com/photo-1507925921958-8a62f3d1a50d?w=400'],
    [30, 'https://images.unsplash.com/photo-1506784365847-bbad939e9335?w=400'],
    [31, 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400'],
    [32, 'https://images.unsplash.com/photo-1598289431512-b97b0917affc?w=400'],
    [33, 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400'],
    [34, 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=400'],
    [35, 'https://images.unsplash.com/photo-1520454974749-611b7248ffdb?w=400'],
    [36, 'https://images.unsplash.com/photo-1434682881908-b43d0467b798?w=400'],
    [37, 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400'],
    [38, 'https://images.unsplash.com/photo-1559590846-4d5b96ef33dc?w=400'],
    [39, 'https://images.unsplash.com/photo-1522338140262-f46f5913618a?w=400'],
    [40, 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=400'],
    [41, 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=400'],
    [42, 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400'],
    [43, 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400'],
    [44, 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400'],
    [45, 'https://images.unsplash.com/photo-1517686469429-8bdb88b9f907?w=400'],
    [46, 'https://images.unsplash.com/photo-1481391319762-47dff72954d9?w=400'],
    [47, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400'],
    [48, 'https://images.unsplash.com/photo-1598511726623-d2e9996892f0?w=400'],
    [49, 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=400'],
    [50, 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=400'],
    [51, 'https://images.unsplash.com/photo-1494059980473-813e73ee784b?w=400'],
    [52, 'https://images.unsplash.com/photo-1529480780361-12a2318e5bc1?w=400'],
    [53, 'https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=400'],
    [54, 'https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?w=400'],
    [55, 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=400'],
    [56, 'https://images.unsplash.com/photo-1545249390-6bdfa286032f?w=400'],
    [57, 'https://images.unsplash.com/photo-1601758174114-e711c0cbaa69?w=400'],
    [58, 'https://images.unsplash.com/photo-1535294435445-d7249524ef2e?w=400'],
    [59, 'https://images.unsplash.com/photo-1589883661923-6476cb0ae9f2?w=400'],
    [60, 'https://images.unsplash.com/photo-1425082661705-1834bfd09dca?w=400'],
    [61, 'https://images.unsplash.com/photo-1584839404042-8bc21d240de7?w=400'],
    [62, 'https://images.unsplash.com/photo-1559589689-577aabd1db4f?w=400'],
    [63, 'https://images.unsplash.com/photo-1519689680058-324335c77eba?w=400'],
    [64, 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=400'],
    [65, 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400'],
    [66, 'https://images.unsplash.com/photo-1571210862729-78a52d3779a2?w=400'],
  ];
  
  // Update images only where image_url is NULL
  Promise.all(imageUpdates.map(([id, url]) => 
    pool.query('UPDATE products SET image_url = $1 WHERE id = $2 AND image_url IS NULL', [url, id])
  )).then(results => {
    const updated = results.filter(r => r.rowCount > 0).length;
    console.log(`Product images updated: ${updated} products`);
  }).catch(err => console.error("Failed to update product images:", err.message));
}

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
  
  // Build RSA public key in DER format
  function encodeLength(len) {
    if (len < 128) return Buffer.from([len]);
    if (len < 256) return Buffer.from([0x81, len]);
    return Buffer.from([0x82, (len >> 8) & 0xff, len & 0xff]);
  }
  
  function encodeInteger(buf) {
    // Add leading zero if high bit set (to indicate positive number)
    if (buf[0] & 0x80) buf = Buffer.concat([Buffer.from([0]), buf]);
    return Buffer.concat([Buffer.from([0x02]), encodeLength(buf.length), buf]);
  }
  
  const nEnc = encodeInteger(n);
  const eEnc = encodeInteger(e);
  const seq = Buffer.concat([nEnc, eEnc]);
  const seqEnc = Buffer.concat([Buffer.from([0x30]), encodeLength(seq.length), seq]);
  
  // BitString wrapper
  const bitString = Buffer.concat([Buffer.from([0x00]), seqEnc]);
  const bitStringEnc = Buffer.concat([Buffer.from([0x03]), encodeLength(bitString.length), bitString]);
  
  // AlgorithmIdentifier for RSA
  const algId = Buffer.from([0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00]);
  
  const pubKeyInfo = Buffer.concat([algId, bitStringEnc]);
  const pubKeyInfoEnc = Buffer.concat([Buffer.from([0x30]), encodeLength(pubKeyInfo.length), pubKeyInfo]);
  
  return `-----BEGIN PUBLIC KEY-----\n${pubKeyInfoEnc.toString("base64").match(/.{1,64}/g).join("\n")}\n-----END PUBLIC KEY-----`;
}

// Cache for converted PEM keys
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
    cacheMaxAge: 86400000, // 24 hours
    rateLimit: true,
    jwksRequestsPerMinute: 5,
    timeout: 10000,
  });
}

function getSigningKey(header, callback) {
  // Try embedded JWKS first
  if (embeddedJwks) {
    const pem = getKeyFromEmbeddedJwks(header.kid);
    if (pem) return callback(null, pem);
    console.warn("Key not found in embedded JWKS, kid:", header.kid);
  }
  
  // Fall back to remote JWKS
  if (!cognitoJwksClient) return callback(new Error("Cognito not configured"));
  cognitoJwksClient.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    callback(null, key?.getPublicKey());
  });
}

function verifyCognitoToken(token) {
  return new Promise((resolve, reject) => {
    jwt.verify(token, getSigningKey, {
      algorithms: ["RS256"],
      issuer: `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}`,
    }, (err, decoded) => (err ? reject(err) : resolve(decoded)));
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
      req.user = payload;
      next();
    })
    .catch((err) => {
      console.error("Admin verify error:", err.message);
      res.status(403).json({ message: "Invalid token" });
    });
}

// Fallback if DB unavailable (subset of seed data)
const fallbackProducts = [
  { id: 1, name: "Wireless Bluetooth Headphones", price: 89.99, category: "Electronics", description: "Over-ear noise-cancelling headphones with 30hr battery.", stock: 99 },
  { id: 2, name: "Mechanical Gaming Keyboard", price: 129.99, category: "Electronics", description: "RGB backlit, Cherry MX switches, programmable keys.", stock: 99 },
  { id: 3, name: "27\" 4K Monitor", price: 349.99, category: "Electronics", description: "IPS panel, HDR, 60Hz. Ideal for work and media.", stock: 99 },
];

function mapRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    name: r.name,
    price: Number(r.price) || 0,
    category: r.category || null,
    description: r.description || null,
    stock: r.stock != null ? parseInt(String(r.stock), 10) : 99,
    image_url: r.image_url != null ? String(r.image_url) : null,
    discount_percent: r.discount_percent != null ? parseInt(String(r.discount_percent), 10) : 0,
  };
}

const productSelectCols = "id, name, price, category, description, COALESCE(stock, 99) AS stock, image_url, COALESCE(discount_percent, 0) AS discount_percent";
const productSelectColsMinimal = "id, name, price, category, description, COALESCE(stock, 99) AS stock";

async function getProducts() {
  console.log("getProducts called, pool:", !!pool);
  if (pool) {
    try {
      console.log("Querying products from DB...");
      const res = await pool.query(`SELECT ${productSelectCols} FROM products ORDER BY id`);
      console.log("Got", res.rows.length, "products from DB");
      return res.rows.map(mapRow);
    } catch (err) {
      console.error("DB error getProducts, trying minimal columns:", err.message);
      try {
        const res = await pool.query(`SELECT ${productSelectColsMinimal} FROM products ORDER BY id`);
        return res.rows.map((r) => mapRow({ ...r, image_url: null, discount_percent: 0 }));
      } catch (e) {
        console.error("DB fallback getProducts error:", e.message);
      }
    }
  }
  console.log("Using fallback products");
  return fallbackProducts.map((p) => ({ ...p, stock: p.stock != null ? p.stock : 99, image_url: null, discount_percent: 0 }));
}

async function getProductById(id) {
  const safeId = parseInt(String(id), 10);
  if (Number.isNaN(safeId) || safeId < 1) return null;
  if (pool) {
    try {
      const res = await pool.query(`SELECT ${productSelectCols} FROM products WHERE id = $1`, [safeId]);
      if (res.rows[0]) return mapRow(res.rows[0]);
    } catch (err) {
      console.error("DB error getProductById:", err.message);
      try {
        const res = await pool.query(`SELECT ${productSelectColsMinimal} FROM products WHERE id = $1`, [safeId]);
        if (res.rows[0]) {
          const r = res.rows[0];
          return mapRow({ ...r, image_url: null, discount_percent: 0 });
        }
      } catch (e) {
        console.error("DB fallback query error:", e.message);
      }
    }
  }
  const p = fallbackProducts.find((x) => x.id == safeId);
  return p ? { ...p, stock: p.stock != null ? p.stock : 99, image_url: null, discount_percent: 0 } : null;
}

async function getCategories() {
  if (pool) {
    try {
      const res = await pool.query("SELECT id, name, is_visible FROM categories ORDER BY name");
      return res.rows.map((r) => ({ id: r.id, name: r.name, is_visible: r.is_visible !== false }));
    } catch (err) {
      console.error("DB error categories:", err.message);
    }
  }
  return [];
}

async function createCategory(name) {
  if (!pool) return null;
  const res = await pool.query("INSERT INTO categories (name) VALUES ($1) RETURNING id, name, is_visible", [String(name).trim()]);
  return res.rows[0] ? { id: res.rows[0].id, name: res.rows[0].name, is_visible: res.rows[0].is_visible !== false } : null;
}

async function updateCategory(id, body) {
  if (!pool) return null;
  const updates = [];
  const values = [];
  let i = 1;
  if (body.name !== undefined) { updates.push(`name = $${i++}`); values.push(String(body.name).trim()); }
  if (body.is_visible !== undefined) { updates.push(`is_visible = $${i++}`); values.push(!!body.is_visible); }
  if (updates.length === 0) return getCategoryById(id);
  values.push(id);
  const res = await pool.query(`UPDATE categories SET ${updates.join(", ")} WHERE id = $${i} RETURNING id, name, is_visible`, values);
  return res.rows[0] ? { id: res.rows[0].id, name: res.rows[0].name, is_visible: res.rows[0].is_visible !== false } : null;
}

async function getCategoryById(id) {
  if (!pool) return null;
  const res = await pool.query("SELECT id, name, is_visible FROM categories WHERE id = $1", [id]);
  return res.rows[0] ? { id: res.rows[0].id, name: res.rows[0].name, is_visible: res.rows[0].is_visible !== false } : null;
}

async function deleteCategory(id) {
  if (!pool) return false;
  const res = await pool.query("DELETE FROM categories WHERE id = $1 RETURNING id", [id]);
  return res.rowCount > 0;
}

// Validation helpers
function sanitizeString(s, maxLen) {
  if (s == null || typeof s !== "string") return null;
  return s.trim().slice(0, maxLen || 255) || null;
}
function validateProductBody(body, isUpdate) {
  const errors = [];
  const name = sanitizeString(body.name, 255);
  if (!isUpdate && !name) errors.push("name is required");
  if (body.price != null) {
    const price = Number(body.price);
    if (Number.isNaN(price) || price < 0) errors.push("price must be a non-negative number");
  } else if (!isUpdate) errors.push("price is required");
  if (body.stock != null) {
    const stock = parseInt(body.stock, 10);
    if (Number.isNaN(stock) || stock < 0) errors.push("stock must be a non-negative integer");
  }
  const image_url = body.image_url != null ? sanitizeString(body.image_url, 500) : undefined;
  let discount_percent = undefined;
  if (body.discount_percent != null) {
    const d = parseInt(body.discount_percent, 10);
    if (Number.isNaN(d) || d < 0 || d > 100) errors.push("discount_percent must be 0-100");
    else discount_percent = d;
  }
  return { errors, name, price: body.price != null ? Number(body.price) : undefined, category: sanitizeString(body.category, 100), description: body.description != null ? String(body.description).trim().slice(0, 5000) : undefined, stock: body.stock != null ? parseInt(body.stock, 10) : undefined, image_url, discount_percent };
}

// Health check (both paths for ALB direct and gateway path)
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "product" });
});
app.get("/products/health", (req, res) => {
  res.json({ status: "ok", service: "product" });
});

const listProductsHandler = async (req, res) => {
  try {
    let products = await getProducts();
    const category = req.query.category;
    if (category && Array.isArray(products)) {
      products = products.filter((p) => p.category && p.category.toLowerCase() === category.toLowerCase());
    }
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to list products" });
  }
};

// Literal routes first so /products/products is not matched as /products/:id
app.get("/products/products", listProductsHandler);
app.get("/products", listProductsHandler);

app.get("/products/products/:id", async (req, res) => {
  try {
    const product = await getProductById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    return res.json(product);
  } catch (err) {
    console.error("GET /products/products/:id error:", err);
    return res.status(500).json({ message: "Failed to get product" });
  }
});

app.get("/products/:id", async (req, res) => {
  try {
    const product = await getProductById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    return res.json(product);
  } catch (err) {
    console.error("GET /products/:id error:", err);
    return res.status(500).json({ message: "Failed to get product" });
  }
});

// Categories (public list) - both paths for gateway compatibility
const listCategoriesHandler = async (req, res) => {
  try {
    const list = await getCategories();
    const visible = (req.query.visible === "true" || req.query.visible === "1") ? list.filter((c) => c.is_visible) : list;
    res.json(visible);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to list categories" });
  }
};
app.get("/categories", listCategoriesHandler);
app.get("/products/categories", listCategoriesHandler);

// Admin: list all categories (including hidden) - both paths for gateway
const listAllCategoriesHandler = async (req, res) => {
  try {
    const list = await getCategories();
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to list categories" });
  }
};
app.get("/categories/all", requireAdmin, listAllCategoriesHandler);
app.get("/products/categories/all", requireAdmin, listAllCategoriesHandler);

// Admin: create category - both paths for gateway
const createCategoryHandler = async (req, res) => {
  try {
    console.log("createCategory called");
    const name = req.body && req.body.name ? String(req.body.name).trim() : "";
    if (!name) return res.status(400).json({ message: "Category name is required" });
    const created = await createCategory(name);
    if (!created) return res.status(503).json({ message: "Database unavailable" });
    console.log("Category created:", created.id);
    res.status(201).json(created);
  } catch (err) {
    console.error("Create category error:", err);
    res.status(500).json({ message: "Failed to create category" });
  }
};
app.post("/categories", requireAdmin, createCategoryHandler);
app.post("/products/categories", requireAdmin, createCategoryHandler);

// Admin: update category - both paths for gateway
const updateCategoryHandler = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    console.log("updateCategory called, id:", id);
    if (Number.isNaN(id) || id < 1) return res.status(400).json({ message: "Invalid category id" });
    const updated = await updateCategory(id, req.body || {});
    if (!updated) return res.status(404).json({ message: "Category not found" });
    console.log("Category updated:", id);
    res.json(updated);
  } catch (err) {
    console.error("Update category error:", err);
    res.status(500).json({ message: "Failed to update category" });
  }
};
app.put("/categories/:id", requireAdmin, updateCategoryHandler);
app.put("/products/categories/:id", requireAdmin, updateCategoryHandler);

// Admin: delete category - both paths for gateway
const deleteCategoryHandler = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    console.log("deleteCategory called, id:", id);
    if (Number.isNaN(id) || id < 1) return res.status(400).json({ message: "Invalid category id" });
    const deleted = await deleteCategory(id);
    if (!deleted) return res.status(404).json({ message: "Category not found" });
    console.log("Category deleted:", id);
    res.status(204).send();
  } catch (err) {
    console.error("Delete category error:", err);
    res.status(500).json({ message: "Failed to delete category" });
  }
};
app.delete("/categories/:id", requireAdmin, deleteCategoryHandler);
app.delete("/products/categories/:id", requireAdmin, deleteCategoryHandler);

// Admin: create product (both paths for gateway compatibility)
const createProductHandler = async (req, res) => {
  try {
    console.log("createProduct called");
    const { errors, name, price, category, description, stock, image_url, discount_percent } = validateProductBody(req.body, false);
    if (errors.length) return res.status(400).json({ message: "Validation failed", errors });
    if (price < 0) return res.status(400).json({ message: "price must be non-negative" });
    if (pool) {
      const resq = await pool.query(
        `INSERT INTO products (name, price, category, description, stock, image_url, discount_percent) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, name, price, category, description, COALESCE(stock, 99) AS stock, image_url, COALESCE(discount_percent, 0) AS discount_percent`,
        [name, price, category || null, description || null, stock != null ? stock : 99, image_url || null, discount_percent != null ? discount_percent : 0]
      );
      const row = resq.rows[0];
      console.log("Product created:", row.id);
      return res.status(201).json(mapRow(row));
    }
    return res.status(503).json({ message: "Database unavailable" });
  } catch (err) {
    console.error("Create product error:", err);
    res.status(500).json({ message: "Failed to create product" });
  }
};
app.post("/products", requireAdmin, createProductHandler);
app.post("/products/products", requireAdmin, createProductHandler);

// Admin: update product (both paths for gateway compatibility)
const updateProductHandler = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    console.log("updateProduct called, id:", id);
    if (Number.isNaN(id) || id < 1) return res.status(400).json({ message: "Invalid product id" });
    const { errors, name, price, category, description, stock } = validateProductBody(req.body, true);
    if (errors.length) return res.status(400).json({ message: "Validation failed", errors });
    if (pool) {
      const updates = [];
      const values = [];
      let i = 1;
      if (name !== undefined) { updates.push(`name = $${i++}`); values.push(name); }
      if (price !== undefined) { updates.push(`price = $${i++}`); values.push(price); }
      if (category !== undefined) { updates.push(`category = $${i++}`); values.push(category); }
      if (description !== undefined) { updates.push(`description = $${i++}`); values.push(description); }
      if (stock !== undefined) { updates.push(`stock = $${i++}`); values.push(stock); }
      if (req.body && "image_url" in req.body) { updates.push(`image_url = $${i++}`); values.push(sanitizeString(req.body.image_url, 500) || null); }
      if (req.body && "discount_percent" in req.body) { updates.push(`discount_percent = $${i++}`); values.push(Math.min(100, Math.max(0, parseInt(req.body.discount_percent, 10) || 0))); }
      if (updates.length === 0) {
        const product = await getProductById(id);
        if (!product) return res.status(404).json({ message: "Product not found" });
        return res.json(product);
      }
      values.push(id);
      const resq = await pool.query(
        `UPDATE products SET ${updates.join(", ")} WHERE id = $${i} RETURNING id, name, price, category, description, COALESCE(stock, 99) AS stock, image_url, COALESCE(discount_percent, 0) AS discount_percent`,
        values
      );
      if (resq.rows.length === 0) return res.status(404).json({ message: "Product not found" });
      console.log("Product updated:", id);
      return res.json(mapRow(resq.rows[0]));
    }
    return res.status(503).json({ message: "Database unavailable" });
  } catch (err) {
    console.error("Update product error:", err);
    res.status(500).json({ message: "Failed to update product" });
  }
};
app.put("/products/:id", requireAdmin, updateProductHandler);
app.put("/products/products/:id", requireAdmin, updateProductHandler);

// Admin: delete product (both paths for gateway compatibility)
const deleteProductHandler = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    console.log("deleteProduct called, id:", id);
    if (Number.isNaN(id) || id < 1) return res.status(400).json({ message: "Invalid product id" });
    if (pool) {
      const resq = await pool.query("DELETE FROM products WHERE id = $1 RETURNING id", [id]);
      if (resq.rows.length === 0) return res.status(404).json({ message: "Product not found" });
      console.log("Product deleted:", id);
      return res.status(204).send();
    }
    return res.status(503).json({ message: "Database unavailable" });
  } catch (err) {
    console.error("Delete product error:", err);
    res.status(500).json({ message: "Failed to delete product" });
  }
};
app.delete("/products/:id", requireAdmin, deleteProductHandler);
app.delete("/products/products/:id", requireAdmin, deleteProductHandler);

// Seed products data (66 products)
const seedProductsData = [
  { id: 1, name: 'Wireless Bluetooth Headphones', price: 89.99, category: 'Electronics', description: 'Over-ear noise-cancelling headphones with 30hr battery.' },
  { id: 2, name: 'Mechanical Gaming Keyboard', price: 129.99, category: 'Electronics', description: 'RGB backlit, Cherry MX switches, programmable keys.' },
  { id: 3, name: '27" 4K Monitor', price: 349.99, category: 'Electronics', description: 'IPS panel, HDR, 60Hz. Ideal for work and media.' },
  { id: 4, name: 'Wireless Mouse', price: 34.99, category: 'Electronics', description: 'Ergonomic, 16000 DPI, long battery life.' },
  { id: 5, name: 'USB-C Hub (7-in-1)', price: 49.99, category: 'Electronics', description: 'HDMI, USB 3.0, SD card reader, power delivery.' },
  { id: 6, name: 'Portable Power Bank 20000mAh', price: 39.99, category: 'Electronics', description: 'Fast charge, dual USB-A and USB-C.' },
  { id: 7, name: 'Smart Watch', price: 199.99, category: 'Electronics', description: 'Heart rate, GPS, notifications, 7-day battery.' },
  { id: 8, name: 'Bluetooth Speaker', price: 59.99, category: 'Electronics', description: 'Water-resistant, 12hr playtime, rich bass.' },
  { id: 9, name: 'Stainless Steel Coffee Maker', price: 79.99, category: 'Home & Kitchen', description: '12-cup programmable, thermal carafe.' },
  { id: 10, name: 'Air Fryer 5.8L', price: 89.99, category: 'Home & Kitchen', description: 'Digital touchscreen, non-stick basket, easy clean.' },
  { id: 11, name: 'Stand Mixer', price: 249.99, category: 'Home & Kitchen', description: '5.5qt bowl, 10 speeds, includes dough hook.' },
  { id: 12, name: 'Cast Iron Skillet Set (2pc)', price: 44.99, category: 'Home & Kitchen', description: 'Pre-seasoned, oven safe, lifetime quality.' },
  { id: 13, name: 'Cotton Bed Sheet Set', price: 52.99, category: 'Home & Kitchen', description: 'Queen, 400 thread count, breathable.' },
  { id: 14, name: 'LED Desk Lamp', price: 29.99, category: 'Home & Kitchen', description: 'Dimmable, USB port, adjustable arm.' },
  { id: 15, name: 'Robot Vacuum', price: 279.99, category: 'Home & Kitchen', description: 'Wi-Fi, app control, auto docking, 2hr runtime.' },
  { id: 16, name: 'Glass Food Storage Set (12pc)', price: 32.99, category: 'Home & Kitchen', description: 'BPA-free, stackable, microwave safe.' },
  { id: 17, name: 'Classic Cotton T-Shirt', price: 19.99, category: 'Clothing', description: '100% cotton, unisex, multiple colors.' },
  { id: 18, name: 'Running Sneakers', price: 89.99, category: 'Clothing', description: 'Lightweight, cushioned sole, breathable mesh.' },
  { id: 19, name: 'Leather Belt', price: 34.99, category: 'Clothing', description: 'Genuine leather, adjustable, classic buckle.' },
  { id: 20, name: 'Winter Wool Scarf', price: 24.99, category: 'Clothing', description: 'Soft wool blend, one size, neutral tones.' },
  { id: 21, name: 'Backpack (25L)', price: 54.99, category: 'Clothing', description: 'Laptop sleeve, water-resistant, multiple pockets.' },
  { id: 22, name: 'Sunglasses Polarized', price: 39.99, category: 'Clothing', description: 'UV400, lightweight frame, case included.' },
  { id: 23, name: 'Yoga Leggings', price: 29.99, category: 'Clothing', description: 'High waist, 4-way stretch, moisture wicking.' },
  { id: 24, name: 'Denim Jacket', price: 69.99, category: 'Clothing', description: 'Classic fit, medium wash, durable cotton.' },
  { id: 25, name: 'Bestseller Novel (Hardcover)', price: 18.99, category: 'Books', description: 'Award-winning fiction, 400 pages.' },
  { id: 26, name: 'Cooking Recipe Book', price: 22.99, category: 'Books', description: '100+ recipes with photos, spiral bound.' },
  { id: 27, name: 'Pocket Notebook 3-Pack', price: 12.99, category: 'Books', description: 'Lined, 80 pages each, durable cover.' },
  { id: 28, name: 'Ballpoint Pen Set (12)', price: 9.99, category: 'Books', description: 'Smooth writing, assorted colors, retractable.' },
  { id: 29, name: 'Desk Organizer', price: 24.99, category: 'Books', description: 'Multi-compartment, bamboo, fits pens and clips.' },
  { id: 30, name: 'Wirebound Planner A5', price: 16.99, category: 'Books', description: '12-month, weekly view, includes stickers.' },
  { id: 31, name: 'Yoga Mat 6mm', price: 24.99, category: 'Sports & Outdoors', description: 'Non-slip, eco-friendly, carry strap.' },
  { id: 32, name: 'Resistance Bands Set', price: 19.99, category: 'Sports & Outdoors', description: '5 levels, includes door anchor and bag.' },
  { id: 33, name: 'Water Bottle 1L Insulated', price: 29.99, category: 'Sports & Outdoors', description: 'Stainless steel, keeps cold 24hr, BPA-free.' },
  { id: 34, name: 'Camping Headlamp', price: 26.99, category: 'Sports & Outdoors', description: 'LED, rechargeable, waterproof.' },
  { id: 35, name: 'Beach Towel Large', price: 22.99, category: 'Sports & Outdoors', description: 'Quick-dry, sand-resistant, vibrant print.' },
  { id: 36, name: 'Jump Rope Adjustable', price: 14.99, category: 'Sports & Outdoors', description: 'Weighted handles, length adjustable.' },
  { id: 37, name: 'Moisturizing Face Cream', price: 24.99, category: 'Beauty', description: 'SPF 30, fragrance-free, 50ml.' },
  { id: 38, name: 'Electric Toothbrush', price: 44.99, category: 'Beauty', description: '2-min timer, 3 modes, travel case.' },
  { id: 39, name: 'Hair Dryer Ionic', price: 49.99, category: 'Beauty', description: '1875W, 2 heat settings, concentrator nozzle.' },
  { id: 40, name: 'Shampoo & Conditioner Set', price: 18.99, category: 'Beauty', description: 'Sulfate-free, 400ml each, for all hair types.' },
  { id: 41, name: 'Nail Polish Set (6 colors)', price: 15.99, category: 'Beauty', description: 'Long-lasting, quick dry, vegan.' },
  { id: 42, name: 'Makeup Brush Set (12pc)', price: 29.99, category: 'Beauty', description: 'Synthetic bristles, soft, easy to clean.' },
  { id: 43, name: 'Organic Honey 500g', price: 12.99, category: 'Grocery', description: 'Raw, unfiltered, from local hives.' },
  { id: 44, name: 'Extra Virgin Olive Oil 1L', price: 14.99, category: 'Grocery', description: 'Cold-pressed, rich flavor, glass bottle.' },
  { id: 45, name: 'Granola Mix 400g', price: 8.99, category: 'Grocery', description: 'Oats, nuts, dried fruit, no added sugar.' },
  { id: 46, name: 'Dark Chocolate Bar 100g', price: 5.99, category: 'Grocery', description: '70% cocoa, fair trade, single origin.' },
  { id: 47, name: 'Green Tea Bags (50)', price: 9.99, category: 'Grocery', description: 'Premium sencha, antioxidant-rich.' },
  { id: 48, name: 'Peanut Butter 500g', price: 6.99, category: 'Grocery', description: 'Crunchy, no palm oil, high protein.' },
  { id: 49, name: 'Board Game Family', price: 34.99, category: 'Toys & Games', description: '2-6 players, 45 min, ages 8+.' },
  { id: 50, name: 'Building Blocks Set (200pc)', price: 29.99, category: 'Toys & Games', description: 'Compatible with major brands, storage box.' },
  { id: 51, name: 'Puzzle 1000 Pieces', price: 19.99, category: 'Toys & Games', description: 'Landscape art, sturdy pieces, poster included.' },
  { id: 52, name: 'Card Game Classic', price: 8.99, category: 'Toys & Games', description: 'Standard deck, plastic-coated, long lasting.' },
  { id: 53, name: 'Soft Plush Toy', price: 16.99, category: 'Toys & Games', description: 'Machine washable, child-safe, 12 inches.' },
  { id: 54, name: 'Science Kit for Kids', price: 39.99, category: 'Toys & Games', description: '20 experiments, age 6+, educational.' },
  { id: 55, name: 'Dog Food 5kg Dry', price: 42.99, category: 'Pet Supplies', description: 'Adult, grain-free, high protein.' },
  { id: 56, name: 'Cat Scratching Post', price: 34.99, category: 'Pet Supplies', description: 'Sisal wrapped, 70cm, stable base.' },
  { id: 57, name: 'Pet Water Fountain', price: 44.99, category: 'Pet Supplies', description: 'Quiet pump, filter included, 2L capacity.' },
  { id: 58, name: 'Dog Chew Toys 3-Pack', price: 18.99, category: 'Pet Supplies', description: 'Durable rubber, dental care.' },
  { id: 59, name: 'Cat Treats 200g', price: 9.99, category: 'Pet Supplies', description: 'Salmon flavor, grain-free, crunchy.' },
  { id: 60, name: 'Small Animal Cage Accessories', price: 22.99, category: 'Pet Supplies', description: 'Hideaway, tunnel, chew sticks.' },
  { id: 61, name: 'Baby Bottle Set (4pc)', price: 24.99, category: 'Baby & Kids', description: 'BPA-free, anti-colic, 240ml.' },
  { id: 62, name: 'Kids Toothbrush 3-Pack', price: 7.99, category: 'Baby & Kids', description: 'Soft bristles, fun designs, age 2-6.' },
  { id: 63, name: 'Stroller Organizer', price: 19.99, category: 'Baby & Kids', description: 'Fits most strollers, pockets for bottles and phone.' },
  { id: 64, name: 'Baby Wipes 3-Pack', price: 14.99, category: 'Baby & Kids', description: 'Hypoallergenic, fragrance-free, 80 wipes each.' },
  { id: 65, name: 'Children Storybook Set (5)', price: 21.99, category: 'Baby & Kids', description: 'Bedtime stories, illustrated, ages 2-5.' },
  { id: 66, name: 'Kids Lunch Box', price: 16.99, category: 'Baby & Kids', description: 'Insulated, BPA-free, easy to clean.' }
];

// Admin: seed products (idempotent - upserts)
app.post("/products/seed", requireAdmin, async (req, res) => {
  if (!pool) return res.status(503).json({ message: "Database unavailable" });
  try {
    let inserted = 0, updated = 0;
    for (const p of seedProductsData) {
      const result = await pool.query(
        `INSERT INTO products (id, name, price, category, description, stock)
         VALUES ($1, $2, $3, $4, $5, 99)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, price = EXCLUDED.price, category = EXCLUDED.category, description = EXCLUDED.description
         RETURNING (xmax = 0) AS is_insert`,
        [p.id, p.name, p.price, p.category, p.description]
      );
      if (result.rows[0]?.is_insert) inserted++; else updated++;
    }
    // Sync categories
    await pool.query(`
      INSERT INTO categories (name)
      SELECT DISTINCT category FROM products WHERE category IS NOT NULL AND category != ''
      ON CONFLICT (name) DO NOTHING
    `);
    res.json({ message: "Seed complete", inserted, updated, total: seedProductsData.length });
  } catch (err) {
    console.error("Seed error:", err);
    res.status(500).json({ message: "Failed to seed products", error: err.message });
  }
});

const PORT = process.env.PORT || 3002;

if (require.main === module) {
  app.listen(PORT, () => console.log(`Product Service running on port ${PORT}`));
}

module.exports = app;
