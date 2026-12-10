import { getMigrations } from "better-auth/db/migration";

import { createAuth } from "./auth.ts";
import { loadConfig } from "./config.ts";
import { createDatabasePool } from "./database.ts";

const config = loadConfig();
const database = createDatabasePool(config);
const auth = createAuth(config, database);

try {
  const { runMigrations, toBeAdded, toBeCreated } = await getMigrations(
    auth.options,
  );

  if (toBeCreated.length === 0 && toBeAdded.length === 0) {
    console.info("Better Auth database schema is up to date.");
  } else {
    await runMigrations();
    console.info(
      `Better Auth migration complete: ${toBeCreated.length} tables created, ${toBeAdded.length} columns added.`,
    );
  }
} finally {
  await database.end();
}
