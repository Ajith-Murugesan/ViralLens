import { createAuth, createAuthHandlers } from "./auth.ts";
import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { createDatabasePool } from "./database.ts";

const config = loadConfig();
const database = createDatabasePool(config);
const auth = createAuth(config, database);
const app = createApp(config, createAuthHandlers(auth));

const server = app.listen(config.API_PORT, config.API_HOST, () => {
  console.info(
    `ViralLens API listening at http://${config.API_HOST}:${config.API_PORT}`,
  );
});

function shutdown(signal: NodeJS.Signals) {
  console.info(`Received ${signal}; shutting down ViralLens API.`);
  server.close(async (error) => {
    if (error) {
      console.error("API shutdown failed.", error);
      process.exitCode = 1;
    }

    await database.end();
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
