import { Pool } from "pg";

import { loadConfig } from "./config.ts";

const config = loadConfig();
const targetUrl = new URL(config.DATABASE_URL);
const databaseName = decodeURIComponent(targetUrl.pathname.replace(/^\//, ""));

if (!databaseName || databaseName.includes("/")) {
  throw new Error("DATABASE_URL must contain exactly one database name.");
}

const maintenanceUrl = new URL(config.DATABASE_URL);
maintenanceUrl.pathname = "/postgres";

const maintenancePool = new Pool({
  connectionString: maintenanceUrl.toString(),
  max: 1,
});

function quoteIdentifier(identifier: string) {
  return `"${identifier.replaceAll('"', '""')}"`;
}

try {
  const existingDatabase = await maintenancePool.query<{ exists: boolean }>(
    "SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname = $1) AS exists",
    [databaseName],
  );

  if (existingDatabase.rows[0]?.exists) {
    console.info(`Database "${databaseName}" already exists.`);
  } else {
    await maintenancePool.query(
      `CREATE DATABASE ${quoteIdentifier(databaseName)}`,
    );
    console.info(`Database "${databaseName}" created.`);
  }
} finally {
  await maintenancePool.end();
}
