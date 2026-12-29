/** Shared data models. The backend should return exactly these shapes. */

export type Range = "overall" | "week";
export type ContestStatus = "not_started" | "live" | "ended";
export type ReferralStatus = "pending" | "verified" | "under_review" | "rejected";

export interface User {
  id: string;
  displayName: string;
  /** false = the row stays on the board (so ranks stay honest) but the name is hidden. */
  showOnBoard: boolean;
}

export interface Referral {
  id: string;
  referrerId: string;
  refereeId: string;
  status: ReferralStatus;
  createdAt: string;
  verifiedAt: string | null;
}

/** Set by the server after the contest ends. */
export type ContestResult =
  | { state: "checking" }
  | { state: "winner"; displayName: string; verifiedCount: number }
  | { state: "nobody_qualified" };

export interface Contest {
  id: string;
  startsAt: string;
  endsAt: string;
  /** 50 to 100. Locked once the contest is live. */
  minReferrals: number;
  prize: string;
  status: ContestStatus;
  /** null until the contest has ended. */
  result: ContestResult | null;
}

/** One real participant. There is deliberately no "bot" or "target" entry type. */
export interface LeaderboardEntry {
  userId: string;
  rank: number;
  displayName: string;
  initials: string;
  verifiedCount: number;
  /** Places gained (+) or lost (-) in the last 24 hours. null = new to the board. */
  movement: number | null;
  qualified: boolean;
}

export interface Leaderboard {
  range: Range;
  /** Top 20 only. */
  entries: LeaderboardEntry[];
  minReferrals: number;
  /** max(minReferrals, leader's overall count + 1). Always about the overall race. */
  scoreToBeat: number;
  updatedAt: string;
}

export interface MyReferrals {
  user: User;
  referralLink: string;
  overall: LeaderboardEntry | null;
  week: LeaderboardEntry | null;
  verifiedCount: number;
  pendingCount: number;
  underReviewCount: number;
  toQualify: number;
  toFirst: number;
}

export type ReviewFlag = "disposable_email" | "shared_device";

export interface ReviewItem extends Referral {
  referrerName: string;
  /** Masked by the server, e.g. "ro***@example.com". */
  refereeEmailMasked: string;
  flag: ReviewFlag;
}

export interface ActivityLogItem {
  id: string;
  at: string;
  actor: string;
  action: string;
  reason: string | null;
}

export interface FinalResult {
  /** null = nobody reached the minimum. */
  winner: { userId: string; displayName: string; verifiedCount: number; reachedAt: string } | null;
  confirmed: boolean;
  openReviews: number;
}

export interface ContestSettings {
  startsAt: string;
  endsAt: string;
  minReferrals: number;
  prize: string;
}
