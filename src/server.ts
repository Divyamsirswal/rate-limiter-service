import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import { initRedis } from "./lib/redis";
import { initDb, pool } from "./lib/db";
import { rateLimiter } from "./middleware/rateLimiter";

const PORT = Number(process.env.PORT || 8080);
const DEFAULT_WINDOW = Number(process.env.RATE_LIMIT_WINDOW_SEC || 60);
const DEFAULT_MAX = Number(process.env.RATE_LIMIT_MAX || 100);

async function start() {
    await initRedis();
    await initDb();

    const app = express();
    app.set("trust proxy", 1);
    app.use(helmet());
    app.use(cors());
    app.use(express.json());
    app.use(morgan("dev"));

    app.use(
        rateLimiter({
            windowSec: DEFAULT_WINDOW,
            max: DEFAULT_MAX
        })
    );

    app.get("/health", (_, res) => {
        res.json({ ok: true, service: "rate-limiter", time: new Date().toISOString() });
    });

    app.get("/test", (_req, res) => {
        res.json({ ok: true, route: "/test" });
    });

    app.get(
        "/burst",
        rateLimiter({ windowSec: 10, max: 5, prefix: "rl" }),
        (_req, res) => {
            res.json({ ok: true, route: "/burst" });
        }
    );


    app.get("/metrics/blocked-24h", async (_req, res) => {
        const q = `
        SELECT route, COUNT(*)::int AS blocks
        FROM rate_limit_events
        WHERE ts > now() - interval '24 hours'
        GROUP BY route
        ORDER BY blocks DESC;
    `;
        const { rows } = await pool.query(q);
        res.json({ window: "24h", data: rows });
    });

    app.listen(PORT, () => {
        console.log(`API on http://localhost:${PORT}`);
    });
}

start().catch((e) => {
    console.error("Fatal start error:", e);
    process.exit(1);
});

