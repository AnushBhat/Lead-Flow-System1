import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "@shared/schema";

export let poolConnection: mysql.Pool | undefined;
export let db: ReturnType<typeof drizzle> | undefined;

if (!process.env.DATABASE_URL) {
  console.warn("DATABASE_URL must be set. Did you forget to provision a database?");
} else if (process.env.DATABASE_URL.startsWith('postgres')) {
  console.warn("DATABASE_URL is set to PostgreSQL but MySQL is required. Database features will be disabled.");
} else {
  try {
    poolConnection = mysql.createPool(process.env.DATABASE_URL);
    db = drizzle(poolConnection, { schema, mode: 'default' });
  } catch (err) {
    console.error("Failed to initialize MySQL connection:", err);
  }
}
