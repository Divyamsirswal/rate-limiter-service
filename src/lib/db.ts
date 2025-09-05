import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/rate_limit";

export const pool = new Pool({ connectionString });

export async function initDb() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS rate_limit_events (
            id BIGSERIAL PRIMARY KEY,
            ts TIMESTAMPTZ NOT NULL DEFAULT now(),
            identifier TEXT NOT NULL,
            route TEXT NOT NULL,
            allowed BOOLEAN NOT NULL,
            count INT NOT NULL,
            limit_max INT NOT NULL,
            window_sec INT NOT NULL,
            ip INET
        );
    `);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_rle_ts ON rate_limit_events(ts);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_rle_identifier ON rate_limit_events(identifier);`);
    console.log("[Postgres] migrations done");
}

