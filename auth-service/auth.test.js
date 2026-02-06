process.env.DATABASE_URL = "";
const request = require("supertest");
const app = require("./index");

describe("Auth Service", () => {

  describe("GET /health", () => {
    it("returns 200 and status ok", async () => {
      const res = await request(app).get("/health");
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: "ok", service: "auth" });
    });
  });

  describe("POST /login", () => {
    it("returns 401 when credentials missing", async () => {
      const res = await request(app).post("/login").send({});
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/invalid/i);
    });

    it("returns 401 for wrong password", async () => {
      const res = await request(app).post("/login").send({ username: "alice", password: "wrong" });
      expect(res.status).toBe(401);
    });

    it("returns 200 and JWT for valid credentials (fallback user)", async () => {
      const res = await request(app).post("/login").send({ username: "alice", password: "password123" });
      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(typeof res.body.token).toBe("string");
    });
  });
});
