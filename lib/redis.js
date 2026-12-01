import { Redis } from "@upstash/redis";

// Reads KV_REST_API_URL / KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_*) from env
export const redis = Redis.fromEnv();
