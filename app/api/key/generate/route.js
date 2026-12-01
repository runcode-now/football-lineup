import { getKeyRecord, saveKeyRecord, computeStatus } from "@/lib/keys";
import { redis } from "@/lib/redis";
import { generateTeams } from "@/lib/generateTeams";
import { FORMATIONS, GUEST_POT, MIN_PLAYERS } from "@/lib/constants";

export async function POST(request) {
  const { code, attendeeIds, guests, formation } = await request.json();
  const record = await getKeyRecord(code);

  if (!record) return Response.json({ error: "Key không tồn tại" }, { status: 404 });

  const status = computeStatus(record);
  if (status !== "unused" && status !== "active") {
    return Response.json({ error: "Key không còn dùng được để generate" }, { status: 403 });
  }
  if (!FORMATIONS[formation]) {
    return Response.json({ error: "Sơ đồ không hợp lệ" }, { status: 400 });
  }

  const all = await redis.hgetall("players");
  const members = (attendeeIds || [])
    .map((id) => all?.[id])
    .filter(Boolean);

  const guestPlayers = (guests || []).map((g) => ({
    name: g.name,
    positions: g.positions || [],
    pot: GUEST_POT,
  }));

  const players = [...members, ...guestPlayers];
  if (players.length < MIN_PLAYERS) {
    return Response.json({ error: `Cần tối thiểu ${MIN_PLAYERS} người` }, { status: 400 });
  }

  const result = generateTeams(players, formation);

  record.draft = { attendeeIds, guests, formation };
  record.result = result;
  await saveKeyRecord(record);

  return Response.json({ result });
}
