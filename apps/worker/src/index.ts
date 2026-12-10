import pino from "pino";

import { loadConfig } from "./config.ts";

const config = loadConfig();
const logger = pino({
  level: config.NODE_ENV === "production" ? "info" : "debug",
});

logger.info(
  { pollIntervalMs: config.WORKER_POLL_INTERVAL_MS },
  "ViralLens worker started",
);

const pollTimer = setInterval(() => {
  logger.debug("Worker poll completed; no job provider configured yet");
}, config.WORKER_POLL_INTERVAL_MS);

function shutdown(signal: NodeJS.Signals) {
  clearInterval(pollTimer);
  logger.info({ signal }, "ViralLens worker stopped");
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
