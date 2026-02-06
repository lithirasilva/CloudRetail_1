process.env.DATABASE_URL = "";
const request = require("supertest");
const app = require("./index");

describe("Product Service", () => {

  describe("GET /health", () => {
    it("returns 200 and status ok", async () => {
      const res = await request(app).get("/health");
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: "ok", service: "product" });
    });
  });

  describe("GET /products", () => {
    it("returns 200 and array of products (fallback)", async () => {
      const res = await request(app).get("/products");
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body[0]).toHaveProperty("id");
      expect(res.body[0]).toHaveProperty("name");
      expect(res.body[0]).toHaveProperty("price");
    });
  });

  describe("GET /products/:id", () => {
    it("returns 200 and product for valid id", async () => {
      const res = await request(app).get("/products/1");
      expect(res.status).toBe(200);
      expect(res.body.id).toBe(1);
      expect(res.body.name).toBeDefined();
      expect(res.body.price).toBeDefined();
    });

    it("returns 404 for invalid id", async () => {
      const res = await request(app).get("/products/99999");
      expect(res.status).toBe(404);
    });
  });
});
