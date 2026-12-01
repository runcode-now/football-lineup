import { getKeyRecord, saveKeyRecord, computeStatus } from "@/lib/keys";
import { redis } from "@/lib/redis";

export async function POST(request) {
  const { code } = await request.json();
  const record = await getKeyRecord(code);

  if (!record) return Response.json({ error: "Key không tồn tại" }, { status: 404 });
  if (computeStatus(record) !== "active" || !record.result) {
    return Response.json({ error: "Chưa có đội hình để confirm" }, { status: 400 });
  }

  // Atomic lock: only the first request gets "OK", the rest get null
  const won = await redis.set(`confirm:${code}`, 1, { nx: true });
  if (!won) {
    return Response.json({ error: "Đội hình đã được người khác chốt" }, { status: 409 });
  }

  // Re-read so we confirm the latest generated result
  const latest = await getKeyRecord(code);
  latest.confirmedAt = Date.now();
  await saveKeyRecord(latest);

  return Response.json({ result: latest.result });
}
