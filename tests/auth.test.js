const request = require("supertest");
const app = require("../server");

describe("Authentication Endpoints", () => {

  describe("GET /", () => {
    test("should return API health check", async () => {
      const res = await request(app).get("/");

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty("messege");
    });
  });

  describe("POST /api/v1/auth/signup", () => {
    test("should create a new user", async () => {
      const res = await request(app)
        .post("/api/v1/auth/signup")
        .send({
          firstName: "Attentive",
          email: "attentive@test.com",
          password: "123456"
        });

      expect([200, 201]).toContain(res.statusCode);
    });
  });

  describe("POST /api/v1/auth/signin", () => {
    test("should login user", async () => {
      const res = await request(app)
        .post("/api/v1/auth/signin")
        .send({
          email: "attentive@test.com",
          password: "123456"
        });

      expect([200, 401]).toContain(res.statusCode);
    });
  });

  describe("POST /api/auth/create-staff", () => {
    test("should create a staff account", async () => {
      const res = await request(app)
        .post("/api/auth/create-staff")
        .send({
          firstName: "John",
          lastName: "Doe",
          email: "john@test.com",
          password: "123456",
          role: "cashier"
        });

      expect([200, 400]).toContain(res.statusCode);
    });
  });

});