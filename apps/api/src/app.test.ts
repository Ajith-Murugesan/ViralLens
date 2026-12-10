import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { apiErrorSchema, healthResponseSchema } from "@virallens/contracts";
import request from "supertest";

import { createApp } from "./app.ts";

const anonymousAuth = {
  async getSession() {
    return null;
  },
  nodeHandler(_request, response) {
    response.status(501).end();
  },
} satisfies import("./auth.ts").AuthHandlers;

const app = createApp({
  API_HOST: "127.0.0.1",
  API_PORT: 4000,
  BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
  BETTER_AUTH_URL: "http://localhost:4000",
  CORS_ORIGIN: "http://localhost:3000",
  DATABASE_URL: "postgresql://test:test@localhost:5432/test",
  NODE_ENV: "test",
}, anonymousAuth);

describe("API foundation", () => {
  it("reports liveness using the shared contract", async () => {
    const response = await request(app).get("/health/live").expect(200);
    const body = healthResponseSchema.parse(response.body);

    assert.equal(body.service, "api");
  });

  it("returns a typed error for unknown routes", async () => {
    const response = await request(app).get("/missing").expect(404);
    const body = apiErrorSchema.parse(response.body);

    assert.equal(body.error.code, "NOT_FOUND");
    assert.match(body.error.requestId, /^[0-9a-f-]{36}$/);
  });

  it("rejects unauthenticated access to the current user", async () => {
    const response = await request(app).get("/api/me").expect(401);
    const body = apiErrorSchema.parse(response.body);

    assert.equal(body.error.code, "UNAUTHORIZED");
  });
});
