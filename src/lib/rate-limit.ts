import { redis } from "./redis";
import { ApiError } from "./api";

export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const count = await redis.incr(key);
  if (count === 1) {
    await redis.expire(key, windowSeconds);
  }

  if (count > limit) {
    throw new ApiError(429, "Too many requests");
  }
}
