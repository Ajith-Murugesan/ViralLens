import { z } from "zod";

export const requestIdSchema = z.uuid();

export const apiErrorCodeSchema = z.enum([
  "INTERNAL_ERROR",
  "NOT_FOUND",
  "UNAUTHORIZED",
  "VALIDATION_ERROR",
]);

export const apiErrorSchema = z.object({
  error: z.object({
    code: apiErrorCodeSchema,
    message: z.string().min(1),
    requestId: requestIdSchema,
  }),
});

export type ApiError = z.infer<typeof apiErrorSchema>;

export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.enum(["api", "worker"]),
  timestamp: z.iso.datetime(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
