import type { Request, Response, NextFunction } from "express";
import { redis } from "../lib/redis";
import { pool } from "../lib/db";

export type RateLimitConfig = {
    windowSec: number;
    max: number;
    keyFn?: (req: Request) => string;
    prefix?: string;
};

function defaultKeyFn(req: Request): string {
    const apiKey = (req.headers["x-api-key"] as string) || "";
    const ip = (req.ip || req.socket.remoteAddress || "unknown").toString();
    return apiKey ? `apiKey:${apiKey}` : `ip:${ip}`;
}

export function rateLimiter(cfg: RateLimitConfig) {
    const windowSec = cfg.windowSec;
    const max = cfg.max;
    const keyFn = cfg.keyFn || defaultKeyFn;
    const prefix = cfg.prefix || "rl";

    return async (req: Request, res: Response, next: NextFunction) => {
        const identifier = keyFn(req);
        const route = req.path;
        const key = `${prefix}:${identifier}:${route}`;

        try {
            const current = await redis.incr(key);
            if (current === 1) {
                await redis.expire(key, windowSec);
            }
            let ttl = await redis.ttl(key);
            if (ttl < 0) ttl = windowSec;

            res.setHeader("X-RateLimit-Limit", String(max));
            res.setHeader("X-RateLimit-Remaining", String(Math.max(0, max - current)));
            res.setHeader("X-RateLimit-Reset", String(Math.floor(Date.now() / 1000) + ttl));

            if (current > max) {
                res.setHeader("Retry-After", String(ttl));

                pool
                    .query(
                        `INSERT INTO rate_limit_events(identifier, route, allowed, count, limit_max, window_sec, ip)
                VALUES ($1,$2,$3,$4,$5,$6,$7)`,
                        [
                            identifier,
                            route,
                            false,
                            current,
                            max,
                            windowSec,
                            (req.ip || null) as any
                        ]
                    )
                    .catch(() => { });

                return res.status(429).json({
                    error: "Too Many Requests",
                    message: `Rate limit exceeded. Try again in ${ttl}s`
                });
            }

            return next();
        } catch (err) {
            res.setHeader("X-RateLimit-Bypass", "true");
            return next();
        }
    };
}