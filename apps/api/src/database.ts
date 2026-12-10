import { Pool } from "pg";

import type { ApiConfig } from "./config.ts";

export function createDatabasePool(config: ApiConfig) {
  return new Pool({
    connectionString: config.DATABASE_URL,
    max: config.NODE_ENV === "test" ? 2 : 10,
  });
}
