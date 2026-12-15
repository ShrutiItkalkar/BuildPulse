import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../src/app.js";

describe("GET /api/v1/health", () => {
  it("returns 200 and the standard BuildPulse success envelope", async () => {
    const response = await request(app).get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Service is healthy");
    expect(response.body.data).toMatchObject({
      status: "ok",
      database: "not_configured",
    });
    expect(typeof response.body.data.timestamp).toBe("string");
    expect(Number.isNaN(Date.parse(response.body.data.timestamp))).toBe(false);
  });

  it("includes CORS allow-origin header for configured frontend origin", async () => {
    const response = await request(app)
      .get("/api/v1/health")
      .set("Origin", "http://localhost:5173");

    expect(response.status).toBe(200);
    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
  });

  it("rejects disallowed origins with 403 CORS_FORBIDDEN", async () => {
    const response = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://malicious-site.example");

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      success: false,
      message: "Origin not allowed by CORS policy",
      error: {
        code: "CORS_FORBIDDEN",
      },
    });
  });

  it("returns 404 standard error envelope for unknown routes", async () => {
    const response = await request(app).get("/api/v1/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: "Route GET /api/v1/does-not-exist not found",
      error: {
        code: "RESOURCE_NOT_FOUND",
      },
    });
  });

  it("returns 400 BAD_REQUEST when sent malformed JSON", async () => {
    const response = await request(app)
      .post("/api/v1/health")
      .set("Content-Type", "application/json")
      .send("{ invalid-json");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: "Malformed JSON request body",
      error: {
        code: "BAD_REQUEST",
      },
    });
  });
});
