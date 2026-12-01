import { POT_SCORES, TEAM_SIZE, TARGET_SCORE, TOLERANCE, FORMATIONS } from "./constants";

const ATTEMPTS = 2000;

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildSlots(formation) {
  const counts = FORMATIONS[formation];
  const slots = ["GK"];
  for (const role of ["CB", "CM", "ST"]) {
    for (let i = 0; i < counts[role]; i++) {
      slots.push(role);
    }
  }
  return slots;
}

// One player per slot. Scarce roles are filled first.
// Slots nobody can fill are given to the remaining players (temporary assignment).
function assignPositions(team, slots) {
  const candidatesOf = (role) => team.filter((p) => p.positions.includes(role)).length;

  const slotOrder = slots
    .map((role, index) => ({ role, index }))
    .sort((a, b) => candidatesOf(a.role) - candidatesOf(b.role));

  const remaining = [...team];
  const lineup = new Array(slots.length);

  for (const { role, index } of slotOrder) {
    const matchIndex = remaining.findIndex((p) => p.positions.includes(role));
    if (matchIndex >= 0) {
      lineup[index] = remaining.splice(matchIndex, 1)[0];
    }
  }

  const offSlots = new Set();
  let offPosition = 0;
  for (let i = 0; i < slots.length; i++) {
    if (!lineup[i]) {
      lineup[i] = remaining.shift();
      offSlots.add(i);
      offPosition++;
    }
  }
  return { lineup, offPosition, offSlots };
}

function teamScore(team) {
  return team.reduce((sum, p) => sum + POT_SCORES[p.pot], 0);
}

// Lower is better. Priority 1: score range. Priority 2: positions.
function compare(a, b) {
  if (a.outsideRange !== b.outsideRange) return a.outsideRange - b.outsideRange;
  if (a.offPosition !== b.offPosition) return a.offPosition - b.offPosition;
  return a.distance - b.distance;
}

function tryOnce(players, teamCount, slots) {
  const shuffled = shuffle(players);
  const teams = [];
  for (let t = 0; t < teamCount; t++) {
    teams.push(shuffled.slice(t * TEAM_SIZE, (t + 1) * TEAM_SIZE));
  }
  const subs = shuffled.slice(teamCount * TEAM_SIZE);

  let outsideRange = 0;
  let distance = 0;
  let offPosition = 0;
  const lineups = [];

  for (const team of teams) {
    const diff = Math.abs(teamScore(team) - TARGET_SCORE);
    outsideRange += Math.max(0, diff - TOLERANCE);
    distance += diff;

    const assigned = assignPositions(team, slots);
    offPosition += assigned.offPosition;
    lineups.push(assigned);
  }
  return { lineups, subs, outsideRange, offPosition, distance };
}

// players: [{ name, pot, positions }]. Returns a result WITHOUT scores or pots.
export function generateTeams(players, formation) {
  const teamCount = Math.floor(players.length / TEAM_SIZE);
  const slots = buildSlots(formation);

  let best = null;
  for (let i = 0; i < ATTEMPTS; i++) {
    const attempt = tryOnce(players, teamCount, slots);
    const isBetter = !best || compare(attempt, best) < 0;
    const isTie = best && compare(attempt, best) === 0 && Math.random() < 0.3;
    if (isBetter || isTie) best = attempt;
  }

  const teams = best.lineups.map((assigned, index) => ({
    name: `Đội ${String.fromCharCode(65 + index)}`,
    slots: assigned.lineup.map((player, slotIndex) => ({
      role: slots[slotIndex],
      name: player.name,
      avatar: player.avatar || "",
      ok: !assigned.offSlots.has(slotIndex),
    })),
  }));

  let explanation = "Các đội được chia để sức mạnh cân bằng, mỗi người ưu tiên đá đúng vị trí sở trường.";
  if (best.offPosition > 0) {
    explanation += " Một vài vị trí được xếp tạm vì thiếu người đúng sở trường.";
  }

  return { teams, subs: best.subs.map((p) => p.name), explanation };
}
