// Hidden skill score of each pot. Pot 6 is for guests.
export const POT_SCORES = { 1: 10, 2: 7.5, 3: 6, 4: 4, 5: 0, 6: 6 };
export const GUEST_POT = 6;

export const POSITIONS = ["GK", "CB", "CM", "ST"];
export const POSITION_NAMES = { GK: "Thủ môn", CB: "Hậu vệ", CM: "Tiền vệ", ST: "Tiền đạo" };

// Number of players per role, besides the goalkeeper
export const FORMATIONS = {
  "2-3-1": { CB: 2, CM: 3, ST: 1 },
  "3-2-1": { CB: 3, CM: 2, ST: 1 },
  "2-2-2": { CB: 2, CM: 2, ST: 2 },
};

export const TEAM_SIZE = 7;
export const MIN_PLAYERS = 7;
export const TARGET_SCORE = 42;
export const TOLERANCE = 3;

export const KEY_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
export const MAX_KEYS_PER_DAY = 10;
