import { z } from "zod";

const configSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  WORKER_POLL_INTERVAL_MS: z.coerce.number().int().min(250).default(2_000),
});

export type WorkerConfig = z.infer<typeof configSchema>;

export function loadConfig(
  environment: NodeJS.ProcessEnv = process.env,
): WorkerConfig {
  return configSchema.parse(environment);
}
