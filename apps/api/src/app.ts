import { randomUUID } from "node:crypto";

import type { ApiError, HealthResponse } from "@virallens/contracts";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import type { AuthHandlers } from "./auth.ts";
import type { ApiConfig } from "./config.ts";

export function createApp(config: ApiConfig, authHandlers: AuthHandlers) {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      origin: config.CORS_ORIGIN,
    }),
  );
  app.all("/api/auth/*splat", authHandlers.nodeHandler);
  app.use(express.json({ limit: "1mb" }));
  app.use(
    pinoHttp({
      genReqId(request, response) {
        const requestId =
          typeof request.headers["x-request-id"] === "string"
            ? request.headers["x-request-id"]
            : randomUUID();
        response.setHeader("x-request-id", requestId);
        return requestId;
      },
    }),
  );

  app.get("/health/live", (_request, response) => {
    const body: HealthResponse = {
      service: "api",
      status: "ok",
      timestamp: new Date().toISOString(),
    };

    response.status(200).json(body);
  });

  app.get("/api/me", async (request, response) => {
    const session = await authHandlers.getSession(request.headers);
    if (!session) {
      const body: ApiError = {
        error: {
          code: "UNAUTHORIZED",
          message: "Authentication is required.",
          requestId: String(request.id),
        },
      };

      response.status(401).json(body);
      return;
    }

    response.status(200).json({
      user: session.user,
    });
  });

  app.use((request, response) => {
    const body: ApiError = {
      error: {
        code: "NOT_FOUND",
        message: "The requested resource was not found.",
        requestId: String(request.id),
      },
    };

    response.status(404).json(body);
  });

  return app;
}
