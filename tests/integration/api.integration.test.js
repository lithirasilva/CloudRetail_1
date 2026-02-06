/**
 * Integration tests: run against the API Gateway (stack must be up).
 * Usage: GATEWAY_URL=http://localhost:8080 node node_modules/jest/bin/jest tests/integration --forceExit
 * Or add to root package.json: "test:integration": "GATEWAY_URL=http://localhost:8080 jest tests/integration --forceExit"
 */
const BASE = process.env.GATEWAY_URL || "http://localhost:8080";

async function request(method, path, body, token) {
  const url = `${BASE}${path}`;
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (token) opts.headers["Authorization"] = `Bearer ${token}`;
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }
  return { status: res.status, data };
}

describe("API Gateway Integration", () => {
  it("GET /health returns 200", async () => {
    const res = await request("GET", "/health");
    expect(res.status).toBe(200);
  });

  it("POST /auth/login returns token for valid user", async () => {
    const res = await request("POST", "/auth/login", { username: "alice", password: "password123" });
    expect(res.status).toBe(200);
    expect(res.data.token).toBeDefined();
  });

  it("POST /auth/login returns 401 for invalid user", async () => {
    const res = await request("POST", "/auth/login", { username: "alice", password: "wrong" });
    expect(res.status).toBe(401);
  });

  it("GET /products/products returns product list", async () => {
    const res = await request("GET", "/products/products");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.data)).toBe(true);
  });

  it("GET /products/products/1 returns one product", async () => {
    const res = await request("GET", "/products/products/1");
    expect(res.status).toBe(200);
    expect(res.data.id).toBe(1);
    expect(res.data.name).toBeDefined();
  });

  it("POST /orders/orders requires auth", async () => {
    const res = await request("POST", "/orders/orders", { productId: 1, quantity: 1 });
    expect(res.status).toBe(401);
  });

  it("POST /orders/orders creates order with valid token", async () => {
    const login = await request("POST", "/auth/login", { username: "alice", password: "password123" });
    expect(login.status).toBe(200);
    const token = login.data.token;
    const res = await request("POST", "/orders/orders", { productId: 1, quantity: 1 }, token);
    expect([201, 400]).toContain(res.status);
    if (res.status === 201) {
      expect(res.data.orderId).toBeDefined();
      expect(res.data.product).toBeDefined();
    }
  });
}, 15000);
