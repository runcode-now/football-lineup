import { isAdmin, unauthorized } from "@/lib/adminAuth";
import { redis } from "@/lib/redis";
import { getKeyRecord, saveKeyRecord, computeStatus } from "@/lib/keys";
import { KEY_TTL_MS, MAX_KEYS_PER_DAY } from "@/lib/constants";

// Characters without look-alikes (no 0/O, 1/I)
const KEY_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += KEY_CHARS[Math.floor(Math.random() * KEY_CHARS.length)];
  }
  return code;
}

// "Today" in Vietnam time (UTC+7)
function todayVN() {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

export async function GET(request) {
  if (!isAdmin(request)) return unauthorized();

  const codes = await redis.smembers("keys:all");
  const records = [];
  for (const code of codes) {
    const record = await getKeyRecord(code);
    if (record) {
      records.push({
        code: record.code,
        createdAt: record.createdAt,
        status: computeStatus(record),
        result: record.confirmedAt ? record.result : null,
      });
    }
  }
  records.sort((a, b) => b.createdAt - a.createdAt);
  return Response.json({ keys: records });
}

export async function POST(request) {
  if (!isAdmin(request)) return unauthorized();

  const dayKey = `keys:count:${todayVN()}`;
  const count = await redis.incr(dayKey);
  await redis.expire(dayKey, 60 * 60 * 48);

  if (count > MAX_KEYS_PER_DAY) {
    return Response.json({ error: `Đã đủ ${MAX_KEYS_PER_DAY} key hôm nay` }, { status: 429 });
  }

  const now = Date.now();
  const record = { code: generateCode(), createdAt: now, expiresAt: now + KEY_TTL_MS };
  await saveKeyRecord(record);
  await redis.sadd("keys:all", record.code);
  return Response.json({ code: record.code });
}

export async function DELETE(request) {
  if (!isAdmin(request)) return unauthorized();

  const { code } = await request.json();
  const record = await getKeyRecord(code);
  if (!record) return Response.json({ error: "Key không tồn tại" }, { status: 404 });
  if (record.confirmedAt) return Response.json({ error: "Key đã confirm, không thể hủy" }, { status: 400 });

  record.cancelled = true;
  await saveKeyRecord(record);
  return Response.json({ ok: true });
}
