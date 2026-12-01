import { getKeyRecord, computeStatus } from "@/lib/keys";
import { redis } from "@/lib/redis";

export async function POST(request) {
  const { code } = await request.json();
  const record = await getKeyRecord((code || "").trim().toUpperCase());

  if (!record) return Response.json({ error: "Key không tồn tại" }, { status: 404 });

  const status = computeStatus(record);
  if (status === "cancelled") return Response.json({ error: "Key đã bị hủy" }, { status: 403 });
  if (status === "expired") return Response.json({ error: "Key đã hết hạn, đội hình không còn" }, { status: 410 });

  // Confirmed keys are view-only: send the lineup only
  if (status === "confirmed") {
    return Response.json({ status, result: record.result });
  }

  // Members are listed without pots
  const all = await redis.hgetall("players");
  const players = Object.values(all || {}).map((p) => ({
    id: p.id,
    name: p.name,
    positions: p.positions,
    note: p.note,
    avatar: p.avatar || "",
  }));

  return Response.json({
    status,
    expiresAt: record.expiresAt,
    players,
    draft: record.draft || null,
    result: record.result || null,
  });
}
