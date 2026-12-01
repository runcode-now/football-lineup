import { isAdmin, unauthorized } from "@/lib/adminAuth";
import { redis } from "@/lib/redis";

// Only accept http(s) image URLs; anything else becomes empty (default icon)
function cleanAvatar(value) {
  const url = typeof value === "string" ? value.trim().slice(0, 500) : "";
  return /^https?:\/\//i.test(url) ? url : "";
}

export async function GET(request) {
  if (!isAdmin(request)) return unauthorized();
  const all = await redis.hgetall("players");
  return Response.json({ players: Object.values(all || {}) });
}

// Create a new player
export async function POST(request) {
  if (!isAdmin(request)) return unauthorized();
  const body = await request.json();
  const player = {
    id: crypto.randomUUID(),
    name: body.name,
    pot: Number(body.pot),
    positions: body.positions || [],
    note: body.note || "",
    avatar: cleanAvatar(body.avatar),
  };
  await redis.hset("players", { [player.id]: player });
  return Response.json({ player });
}

// Update a player (also used to move between pots)
export async function PUT(request) {
  if (!isAdmin(request)) return unauthorized();
  const body = await request.json();
  const existing = await redis.hget("players", body.id);
  if (!existing) return Response.json({ error: "Không tìm thấy" }, { status: 404 });

  const updated = {
    ...existing,
    ...body,
    pot: Number(body.pot ?? existing.pot),
    avatar: "avatar" in body ? cleanAvatar(body.avatar) : existing.avatar || "",
  };
  await redis.hset("players", { [updated.id]: updated });
  return Response.json({ player: updated });
}

export async function DELETE(request) {
  if (!isAdmin(request)) return unauthorized();
  const { id } = await request.json();
  await redis.hdel("players", id);
  return Response.json({ ok: true });
}
