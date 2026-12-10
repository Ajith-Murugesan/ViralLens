import { betterAuth } from "better-auth";
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import type { RequestHandler } from "express";
import type { Pool } from "pg";

import type { ApiConfig } from "./config.ts";

export interface AuthSession {
  session: {
    id: string;
    userId: string;
    expiresAt: Date;
  };
  user: {
    id: string;
    email: string;
    name: string;
  };
}

export interface AuthHandlers {
  getSession(headers: NodeJS.Dict<string | string[]>): Promise<AuthSession | null>;
  nodeHandler: RequestHandler;
}

export function createAuth(config: ApiConfig, database: Pool) {
  return betterAuth({
    advanced: {
      database: {
        validateSchema: config.NODE_ENV !== "test",
      },
    },
    baseURL: config.BETTER_AUTH_URL,
    database,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    secret: config.BETTER_AUTH_SECRET,
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    trustedOrigins: [config.CORS_ORIGIN],
  });
}

export function createAuthHandlers(
  auth: ReturnType<typeof createAuth>,
): AuthHandlers {
  return {
    async getSession(headers) {
      return auth.api.getSession({
        headers: fromNodeHeaders(headers),
      });
    },
    nodeHandler: toNodeHandler(auth),
  };
}
