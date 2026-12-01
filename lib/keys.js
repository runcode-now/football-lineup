import { redis } from "./redis";

export async function getKeyRecord(code) {
  if (!code) return null;
  return await redis.get(`key:${code}`);
}

export async function saveKeyRecord(record) {
  await redis.set(`key:${record.code}`, record);
}

// Status is always computed from the record, never stored
export function computeStatus(record) {
  if (record.cancelled) return "cancelled";
  if (record.confirmedAt) return "confirmed";
  if (Date.now() > record.expiresAt) return "expired";
  if (record.draft) return "active";
  return "unused";
}
