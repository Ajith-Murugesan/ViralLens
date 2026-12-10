import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";

const config = loadConfig();
const app = createApp(config);

const server = app.listen(config.API_PORT, config.API_HOST, () => {
  console.info(
    `ViralLens API listening at http://${config.API_HOST}:${config.API_PORT}`,
  );
});

function shutdown(signal: NodeJS.Signals) {
  console.info(`Received ${signal}; shutting down ViralLens API.`);
  server.close((error) => {
    if (error) {
      console.error("API shutdown failed.", error);
      process.exitCode = 1;
    }
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
