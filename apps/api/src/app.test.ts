import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { apiErrorSchema, healthResponseSchema } from "@virallens/contracts";
import request from "supertest";

import { createApp } from "./app.ts";

const app = createApp({
  API_HOST: "127.0.0.1",
  API_PORT: 4000,
  CORS_ORIGIN: "http://localhost:3000",
  NODE_ENV: "test",
});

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
});
