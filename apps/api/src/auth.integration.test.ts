import assert from "node:assert/strict";
import { after, describe, it } from "node:test";

import { newDb } from "pg-mem";
import type { Pool } from "pg";
import request from "supertest";

import { createApp } from "./app.ts";
import { createAuth, createAuthHandlers } from "./auth.ts";
import type { ApiConfig } from "./config.ts";

const config: ApiConfig = {
  API_HOST: "127.0.0.1",
  API_PORT: 4000,
  BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
  BETTER_AUTH_URL: "http://localhost:4000",
  CORS_ORIGIN: "http://localhost:3000",
  DATABASE_URL: "postgresql://test:test@localhost:5432/test",
  NODE_ENV: "test",
};

const memoryDatabase = newDb();
memoryDatabase.public.none(`
  CREATE TABLE "user" (
    "id" text PRIMARY KEY,
    "name" text NOT NULL,
    "email" text NOT NULL UNIQUE,
    "emailVerified" boolean NOT NULL,
    "image" text,
    "createdAt" timestamp NOT NULL,
    "updatedAt" timestamp NOT NULL
  );

  CREATE TABLE "session" (
    "id" text PRIMARY KEY,
    "expiresAt" timestamp NOT NULL,
    "token" text NOT NULL UNIQUE,
    "createdAt" timestamp NOT NULL,
    "updatedAt" timestamp NOT NULL,
    "ipAddress" text,
    "userAgent" text,
    "userId" text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE
  );

  CREATE TABLE "account" (
    "id" text PRIMARY KEY,
    "accountId" text NOT NULL,
    "providerId" text NOT NULL,
    "userId" text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
    "accessToken" text,
    "refreshToken" text,
    "idToken" text,
    "accessTokenExpiresAt" timestamp,
    "refreshTokenExpiresAt" timestamp,
    "scope" text,
    "password" text,
    "createdAt" timestamp NOT NULL,
    "updatedAt" timestamp NOT NULL
  );

  CREATE TABLE "verification" (
    "id" text PRIMARY KEY,
    "identifier" text NOT NULL,
    "value" text NOT NULL,
    "expiresAt" timestamp NOT NULL,
    "createdAt" timestamp,
    "updatedAt" timestamp
  );
`);
const postgresAdapter = memoryDatabase.adapters.createPg();
const database = new postgresAdapter.Pool() as unknown as Pool;
const auth = createAuth(config, database);
const app = createApp(config, createAuthHandlers(auth));

after(async () => {
  await database.end();
});

describe("email and password authentication", () => {
  it("registers a user and returns the authenticated profile", async () => {
    const agent = request.agent(app);

    await agent
      .post("/api/auth/sign-up/email")
      .set("Origin", config.CORS_ORIGIN)
      .send({
        email: "alex@example.com",
        name: "Alex Morgan",
        password: "password123",
      })
      .expect(200);

    const response = await agent.get("/api/me").expect(200);

    assert.equal(response.body.user.email, "alex@example.com");
    assert.equal(response.body.user.name, "Alex Morgan");
    assert.equal(typeof response.body.user.id, "string");
  });

  it("prevents duplicate registration", async () => {
    const response = await request(app)
      .post("/api/auth/sign-up/email")
      .set("Origin", config.CORS_ORIGIN)
      .send({
        email: "alex@example.com",
        name: "Another Alex",
        password: "password123",
      });

    assert.notEqual(response.status, 200);
  });
});
