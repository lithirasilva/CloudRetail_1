const request = require("supertest");
const jwt = require("jsonwebtoken");

process.env.DATABASE_URL = "";
process.env.COGNITO_USER_POOL_ID = "";
jest.mock("axios", () => ({ get: jest.fn() }));
const app = require("./index");
const axios = require("axios");

const SECRET = process.env.JWT_SECRET || "supersecret123";

beforeAll(() => {
  axios.get.mockResolvedValue({
    data: { id: 1, name: "Test Product", price: 99.99 },
  });
});

function token() {
  return jwt.sign({ username: "testuser", id: 1 }, SECRET, { expiresIn: "1h" });
}

describe("Order Service", () => {
  describe("GET /health", () => {
    it("returns 200 and status ok", async () => {
      const res = await request(app).get("/health");
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: "ok", service: "order" });
    });
  });

  describe("POST /orders", () => {
    it("returns 401 without token", async () => {
      const res = await request(app).post("/orders").send({ productId: 1, quantity: 1 });
      expect(res.status).toBe(401);
    });

    it("returns 201 and order with valid token", async () => {
      const res = await request(app)
        .post("/orders")
        .set("Authorization", `Bearer ${token()}`)
        .send({ productId: 1, quantity: 2 });
      expect(res.status).toBe(201);
      expect(res.body.orderId).toBeDefined();
      expect(res.body.product).toEqual({ id: 1, name: "Test Product", price: 99.99 });
      expect(res.body.quantity).toBe(2);
      expect(res.body.user).toBe("testuser");
      expect(res.body.status).toBe("CONFIRMED");
    });
  });

  describe("GET /orders", () => {
    it("returns 401 without token", async () => {
      const res = await request(app).get("/orders");
      expect(res.status).toBe(401);
    });

    it("returns 200 and array with valid token", async () => {
      const res = await request(app).get("/orders").set("Authorization", `Bearer ${token()}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });
});
