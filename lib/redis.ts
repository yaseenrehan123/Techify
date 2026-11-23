import { createClient } from "redis";
import { GetOrSetCacheFields } from "./types";

function buildClient() {
    const client = createClient({
        url: process.env.REDIS_URL || "redis://localhost:6379",
    });

    client.on("error", (err) => {
        console.error("Redis Client Error:", err);
    });

    return client;
}

type AppRedisClient = ReturnType<typeof buildClient>;

const globalForRedis = globalThis as unknown as {
    redisClient?: AppRedisClient;
    redisConnectPromise?: Promise<AppRedisClient>;
};

export async function getRedis(): Promise<AppRedisClient> {
    const client = globalForRedis.redisClient ?? buildClient();
    globalForRedis.redisClient = client;

    if (!client.isOpen) {
        if (!globalForRedis.redisConnectPromise) {
            globalForRedis.redisConnectPromise = client.connect()
                .catch((e) => {
                    console.error("Redis Connect Failed", e)
                    throw e
                })
                .finally(() => {
                    globalForRedis.redisConnectPromise = undefined;
                });
        }
        await globalForRedis.redisConnectPromise;
    }

    return client;
}

export async function getOrSetCache<T>({ key, ttlSeconds, fetcher }: GetOrSetCacheFields<T>) {
    const redis = await getRedis();
    if (redis) {
        try {
            const cached = await redis.get(key);
            if (cached) {
                console.log(`[Cache HIT] ${key}`);
                return JSON.parse(cached) as T;
            }
        } catch (err) {
            console.error(`[Cache GET ERROR] ${key}`, err);
        }
    }

    console.log(`[Cache MISS] Fetching fresh data for ${key}`);
    const freshData = await fetcher();

    if (redis) {
        try {
            await redis.set(key, JSON.stringify(freshData), { EX: ttlSeconds });
            console.log(`[Cache SET] Stored ${key} (TTL: ${ttlSeconds}s)`);
        } catch (err) {
            console.error(`[Cache SET ERROR] ${key}`, err);
        }
    }

    return freshData;
}