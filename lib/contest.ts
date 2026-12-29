/**
 * The contest rules as pure functions.
 * The sample-data server uses them, and the real backend should reuse them,
 * so counts and ranks are never calculated in a component.
 */
export const MIN_ALLOWED = 50;
export const MAX_ALLOWED = 100;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface Standing {
  userId: string;
  count: number;
  /** When the user reached their current count (epoch ms). Breaks ties. */
  reachedAt: number;
}

/** Most verified referrals first; on a tie, whoever reached that count first. */
export function rankStandings<T extends Standing>(standings: T[]): (T & { rank: number })[] {
  return standings
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count || a.reachedAt - b.reachedAt)
    .map((s, i) => ({ ...s, rank: i + 1 }));
}

export const isValidMinimum = (n: number) =>
  Number.isInteger(n) && n >= MIN_ALLOWED && n <= MAX_ALLOWED;

export const referralsToQualify = (count: number, min: number) => Math.max(0, min - count);

/** 0 when the user is already first. */
export const referralsToFirst = (count: number, rank: number | null, leaderCount: number) =>
  rank === 1 ? 0 : Math.max(1, leaderCount + 1 - count);

export const scoreToBeat = (leaderCount: number, min: number) => Math.max(min, leaderCount + 1);

/** The top-ranked user, only if they qualified. Otherwise null: no prize is given. */
export function selectWinner<T extends Standing>(standings: T[], min: number): T | null {
  const leader = rankStandings(standings)[0];
  return leader && leader.count >= min ? leader : null;
}

/** Monday 00:00 IST of the week containing "now", as epoch ms. */
export function startOfWeekIST(now: number): number {
  const ist = now + IST_OFFSET_MS;
  const daysSinceMonday = (new Date(ist).getUTCDay() + 6) % 7;
  return Math.floor(ist / DAY_MS) * DAY_MS - daysSinceMonday * DAY_MS - IST_OFFSET_MS;
}

const words = (fullName: string) => fullName.trim().split(" ").filter(Boolean);

/** "Asha Verma" becomes "Asha V." */
export function publicName(fullName: string): string {
  const parts = words(fullName);
  if (parts.length < 2) return parts[0] ?? "";
  return parts[0] + " " + parts[parts.length - 1][0].toUpperCase() + ".";
}

export function initials(fullName: string): string {
  const parts = words(fullName);
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return ((parts[0]?.[0] ?? "") + last).toUpperCase();
}
