const express = require("express");
const jwt = require("jsonwebtoken");
const jwksClient = require("jwks-rsa");
const bcrypt = require("bcrypt");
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

const SECRET_KEY = process.env.JWT_SECRET || "supersecret123";
const COGNITO_USER_POOL_ID = process.env.COGNITO_USER_POOL_ID;
const COGNITO_REGION = process.env.COGNITO_REGION || (COGNITO_USER_POOL_ID && COGNITO_USER_POOL_ID.split("_")[0]) || "ap-south-1";
const COGNITO_JWKS = process.env.COGNITO_JWKS; // Optional: embedded JWKS JSON

// Remove sslmode from URL if present (we set ssl config explicitly)
const dbUrl = process.env.DATABASE_URL ? process.env.DATABASE_URL.replace(/[?&]sslmode=[^&]*/g, '') : null;
const pool = dbUrl
  ? new Pool({
      connectionString: dbUrl,
      connectionTimeoutMillis: 10000,
      ssl: dbUrl.includes("rds.amazonaws.com") ? { rejectUnauthorized: false } : false,
    })
  : null;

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

// Fallback users if DB unavailable (plaintext for demo only)
const fallbackUsers = [
  { id: 1, username: "alice", password: "password123" },
  { id: 2, username: "bob", password: "mypassword" },
];

function isBcryptHash(str) {
  return typeof str === "string" && str.startsWith("$2");
}

async function findUser(username, password) {
  if (pool) {
    try {
      const res = await pool.query("SELECT id, username, password FROM users WHERE username = $1", [username]);
      const row = res.rows[0];
      if (!row) return null;
      const stored = row.password;
      if (isBcryptHash(stored)) {
        const match = await bcrypt.compare(password, stored);
        return match ? { id: row.id, username: row.username } : null;
      }
      return password === stored ? { id: row.id, username: row.username } : null;
    } catch (err) {
      console.error("DB error, using fallback:", err.message);
    }
  }
  const u = fallbackUsers.find(x => x.username === username);
  return u && password === u.password ? { id: u.id, username: u.username } : null;
}

// Health check (and /auth/health when ALB forwards path without rewrite)
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "auth" });
});
app.get("/auth/health", (req, res) => {
  res.json({ status: "ok", service: "auth" });
});

// Login endpoint
app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = await findUser(username, password);

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username },
    SECRET_KEY,
    { expiresIn: "1h" }
  );

  res.json({ token });
});

async function handleAdminUsers(req, res) {
  if (!pool) return res.status(503).json({ message: "Database unavailable" });
  try {
    const result = await pool.query("SELECT id, username, created_at FROM users ORDER BY id");
    res.json(result.rows.map((r) => ({ id: r.id, username: r.username, createdAt: r.created_at })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to list users" });
  }
}

// Admin: list users (no password)
app.get("/admin/users", requireAdmin, handleAdminUsers);
// Gateway may forward full path without rewrite
app.get("/auth/admin/users", requireAdmin, handleAdminUsers);

const PORT = process.env.PORT || 3001;

if (require.main === module) {
  app.listen(PORT, () => console.log(`Auth Service running on port ${PORT}`));
}

module.exports = app;
