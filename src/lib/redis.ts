import Redis from "ioredis";

const globalForRedis = globalThis as unknown as { redis?: Redis };

export const redis =
  globalForRedis.redis ??
  new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
    lazyConnect: true,
    maxRetriesPerRequest: null
  });

redis.on("error", () => {
  // Consumers surface Redis failures through request/job errors; this prevents noisy build-time event emissions.
});

if (process.env.NODE_ENV !== "production") {
  globalForRedis.redis = redis;
}
