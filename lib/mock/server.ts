/**
 * SAMPLE DATA ONLY. Loaded only when USE_MOCK is on; never used in a production build.
 *
 * It behaves like the real server: it stores referral records and derives every count
 * and rank from them. There is no function that sets a count directly.
 */
import {
  initials, isValidMinimum, publicName, rankStandings, referralsToFirst,
  referralsToQualify, scoreToBeat, selectWinner, startOfWeekIST, type Standing,
} from "@/lib/contest";
import type {
  ActivityLogItem, Contest, ContestSettings, FinalResult, Leaderboard, LeaderboardEntry,
  MyReferrals, Range, Referral, ReviewFlag, ReviewItem, User,
} from "@/lib/types";
import { getScenario, type Scenario } from "./scenarios";

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const YOU = "sample-you";
const SESSION_KEY = "syncup-sample-session";
const ADMIN_KEY = "syncup-sample-admin";

const NAMES = [
  "Meera Iyer", "Rohan Gupta", "Aarav Sharma", "Zoya Khan", "Dev Patel", "Ananya Rao",
  "Kabir Singh", "Isha Nair", "Arjun Das", "Priya Menon", "Vikram Joshi", "Sara Thomas",
  "Neil Bose", "Tara Kapoor", "Yash Kulkarni", "Diya Reddy", "Omar Sheikh", "Nisha Jain",
  "Karan Malhotra", "Leela Pillai", "Aditya Roy", "Riya Sen", "Farhan Ali", "Maya Dutta",
];
const YOU_INDEX = 2;

type Stored = Referral & { flag?: ReviewFlag };
interface Db {
  scenario: Scenario;
  users: User[];
  referrals: Stored[];
  contest: Contest;
  confirmed: boolean;
  log: ActivityLogItem[];
}

/** How many sample referral records to create for each person in NAMES. */
const COUNTS: Record<Scenario, number[]> = {
  live: [43, 41, 38, 35, 31, 28, 27, 24, 22, 19, 17, 16, 14, 12, 11, 9, 8, 7, 6, 5, 4, 3, 2, 1],
  crossed: [57, 52, 2, 35, 31, 28, 27, 24, 22, 19, 17, 16, 14, 12, 11, 9, 8, 7, 6, 5, 4, 4, 3, 1],
  early: [1, 1, 2, 1],
  empty: [],
  not_started: [],
  ended_checking: [71, 64, 38, 35, 31, 28, 27, 24, 22, 19, 17, 16],
  ended_winner: [71, 64, 38, 35, 31, 28, 27, 24, 22, 19, 17, 16],
  ended_none: [43, 41, 38, 35, 31, 28, 27, 24, 22, 19, 17, 16],
  loading: [],
  error: [],
};

let nextId = 1;
const id = (prefix: string) => prefix + "-" + nextId++;

function seed(scenario: Scenario): Db {
  const now = Date.now();
  const ended = scenario.startsWith("ended");
  const notStarted = scenario === "not_started";
  const startsAt = notStarted ? now + 3 * DAY : now - (ended ? 31 : 10) * DAY;
  const endsAt = notStarted ? now + 33 * DAY : ended ? now - DAY : now + 11 * DAY;

  const users = NAMES.map((displayName, i) => ({
    id: i === YOU_INDEX ? YOU : "sample-" + i,
    displayName,
    showOnBoard: i !== 7, // one person has chosen to hide their name
  }));

  const referrals: Stored[] = [];
  const last = Math.min(now, endsAt);
  COUNTS[scenario].forEach((count, u) => {
    for (let i = 0; i < count; i++) {
      // Spread verifications over the contest, a little faster for some people so ranks move.
      const progress = ((i + 1) / (count + 1)) ** (u % 3 === 0 ? 0.7 : 1);
      const at = startsAt + progress * (last - startsAt);
      referrals.push({
        id: id("r"), referrerId: users[u].id, refereeId: id("friend"), status: "verified",
        createdAt: new Date(at - HOUR).toISOString(), verifiedAt: new Date(at).toISOString(),
      });
    }
  });

  if (["live", "crossed", "early", "ended_checking"].includes(scenario)) {
    const open = (referrerId: string, status: Referral["status"], flag?: ReviewFlag) =>
      referrals.push({
        id: id("r"), referrerId, refereeId: id("friend"), status, flag,
        createdAt: new Date(last - nextId * 1000).toISOString(), verifiedAt: null,
      });
    for (let i = 0; i < 4; i++) open(YOU, "pending");
    open(YOU, "under_review", "shared_device");
    open("sample-0", "under_review", "disposable_email");
    open("sample-1", "under_review", "shared_device");
  }

  return {
    scenario, users, referrals, log: [],
    confirmed: scenario === "ended_winner" || scenario === "ended_none",
    contest: {
      id: "sample-contest", minReferrals: 50, prize: "One pair of Apple AirPods",
      startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString(),
      status: notStarted ? "not_started" : ended ? "ended" : "live", result: null,
    },
  };
}

let current: Db | null = null;
const db = () => (current ??= seed(getScenario()));

async function respond<T>(make: () => T): Promise<T> {
  const { scenario } = db();
  if (scenario === "loading") return new Promise<T>(() => {});
  await new Promise((r) => setTimeout(r, 400));
  if (scenario === "error") throw new Error("Sample error");
  return structuredClone(make());
}

// ---------- Derived counts and ranks ----------

function standings(range: Range, at = Date.now()): Standing[] {
  const from = range === "week" ? startOfWeekIST(Date.now()) : 0;
  const byUser = new Map<string, Standing>();
  for (const r of db().referrals) {
    if (r.status !== "verified" || !r.verifiedAt) continue;
    const t = Date.parse(r.verifiedAt);
    if (t < from || t > at) continue;
    const s = byUser.get(r.referrerId) ?? { userId: r.referrerId, count: 0, reachedAt: 0 };
    byUser.set(r.referrerId, { ...s, count: s.count + 1, reachedAt: Math.max(s.reachedAt, t) });
  }
  return [...byUser.values()];
}

function entries(range: Range): LeaderboardEntry[] {
  const { users, contest } = db();
  const dayAgo = new Map(rankStandings(standings(range, Date.now() - DAY)).map((s) => [s.userId, s.rank]));
  const overall = new Map(standings("overall").map((s) => [s.userId, s.count]));
  return rankStandings(standings(range)).map((s) => {
    const user = users.find((u) => u.id === s.userId)!;
    const before = dayAgo.get(s.userId);
    return {
      userId: s.userId,
      rank: s.rank,
      displayName: user.showOnBoard ? publicName(user.displayName) : "Name hidden",
      initials: user.showOnBoard ? initials(user.displayName) : "–",
      verifiedCount: s.count,
      movement: before === undefined ? null : before - s.rank,
      qualified: (overall.get(s.userId) ?? 0) >= contest.minReferrals,
    };
  });
}

const leaderCount = () => rankStandings(standings("overall"))[0]?.count ?? 0;

function board(range: Range): Leaderboard {
  const { contest } = db();
  return {
    range,
    entries: entries(range).slice(0, 20),
    minReferrals: contest.minReferrals,
    scoreToBeat: scoreToBeat(leaderCount(), contest.minReferrals),
    updatedAt: new Date().toISOString(),
  };
}

function finalResult(): FinalResult {
  const { contest, users, referrals, confirmed } = db();
  const top = selectWinner(standings("overall"), contest.minReferrals);
  return {
    winner: top && {
      userId: top.userId, verifiedCount: top.count, reachedAt: new Date(top.reachedAt).toISOString(),
      displayName: publicName(users.find((u) => u.id === top.userId)!.displayName),
    },
    confirmed,
    openReviews: referrals.filter((r) => r.status === "under_review").length,
  };
}

function contestWithResult(): Contest {
  const { contest, confirmed } = db();
  if (contest.status !== "ended") return contest;
  if (!confirmed) return { ...contest, result: { state: "checking" } };
  const { winner } = finalResult();
  return {
    ...contest,
    result: winner
      ? { state: "winner", displayName: winner.displayName, verifiedCount: winner.verifiedCount }
      : { state: "nobody_qualified" },
  };
}

// ---------- Public endpoints ----------

export const getContest = () => respond(contestWithResult);
export const getLeaderboard = (range: Range) => respond(() => board(range));

/** Imitates the live stream: every few seconds one sample friend gets verified. */
export function subscribe(range: Range, onData: (b: Leaderboard) => void): () => void {
  const timer = setInterval(() => {
    const { scenario, referrals, users } = db();
    if (scenario !== "live" && scenario !== "crossed") return;
    const user = users[Math.floor(Math.random() ** 2 * 12)];
    const now = new Date().toISOString();
    referrals.push({
      id: id("r"), referrerId: user.id, refereeId: id("friend"),
      status: "verified", createdAt: now, verifiedAt: now,
    });
    onData(board(range));
  }, 8000);
  return () => clearInterval(timer);
}

export const getMyReferrals = () =>
  respond<MyReferrals | null>(() => {
    if (sessionStorage.getItem(SESSION_KEY) === "out") return null;
    const { users, referrals, contest } = db();
    const mine = referrals.filter((r) => r.referrerId === YOU);
    const count = (status: Referral["status"]) => mine.filter((r) => r.status === status).length;
    const overall = entries("overall").find((e) => e.userId === YOU) ?? null;
    return {
      user: users[YOU_INDEX],
      referralLink: window.location.origin + "/?ref=SAMPLE1",
      overall,
      week: entries("week").find((e) => e.userId === YOU) ?? null,
      verifiedCount: count("verified"),
      pendingCount: count("pending"),
      underReviewCount: count("under_review"),
      toQualify: referralsToQualify(count("verified"), contest.minReferrals),
      toFirst: referralsToFirst(count("verified"), overall?.rank ?? null, leaderCount()),
    };
  });

export const setShowOnBoard = (show: boolean) =>
  respond(() => { db().users[YOU_INDEX].showOnBoard = show; });

/** Accepted but ignored: sample mode never creates participants from form input. */
export const accept = () => respond(() => undefined);

export const verifyCode = (code: string) =>
  respond(() => {
    if (!/^[0-9]{6}$/.test(code)) throw new Error("That code isn't right. Check it and try again.");
    sessionStorage.setItem(SESSION_KEY, "in");
  });
export const logout = () => respond(() => sessionStorage.setItem(SESSION_KEY, "out"));

// ---------- Admin endpoints ----------

export const isAdmin = async () => sessionStorage.getItem(ADMIN_KEY) === "in";
export const adminLogin = async () => sessionStorage.setItem(ADMIN_KEY, "in");
export const adminLogout = async () => sessionStorage.removeItem(ADMIN_KEY);

function record(action: string, reason: string | null = null) {
  db().log.unshift({ id: id("log"), at: new Date().toISOString(), actor: "Sample admin", action, reason });
}

export const updateContest = (settings: ContestSettings) =>
  respond(() => {
    const { contest } = db();
    if (contest.status !== "not_started") throw new Error("Settings are locked once the contest is live.");
    if (!isValidMinimum(settings.minReferrals)) throw new Error("The minimum must be from 50 to 100.");
    if (Date.parse(settings.endsAt) <= Date.parse(settings.startsAt)) throw new Error("The end must be after the start.");
    Object.assign(contest, settings);
    record("Updated contest settings (minimum " + settings.minReferrals + ")");
    return contest;
  });

export const getReviewQueue = () =>
  respond<ReviewItem[]>(() =>
    db().referrals.filter((r) => r.status === "under_review").map((r) => ({
      ...r,
      flag: r.flag!,
      referrerName: publicName(db().users.find((u) => u.id === r.referrerId)!.displayName),
      refereeEmailMasked: "sa***@example.com",
    })),
  );

export const decide = (referralId: string, decision: "approve" | "reject", reason: string) =>
  respond(() => {
    if (!reason.trim()) throw new Error("A reason is required.");
    const referral = db().referrals.find((r) => r.id === referralId && r.status === "under_review");
    if (!referral) throw new Error("This referral has already been reviewed.");
    referral.status = decision === "approve" ? "verified" : "rejected";
    // Counts from when the friend signed up, so a slow review can't cost someone a tie.
    if (decision === "approve") referral.verifiedAt = referral.createdAt;
    record((decision === "approve" ? "Approved" : "Rejected") + " referral " + referralId, reason.trim());
  });

export const getActivity = () => respond(() => db().log);
export const getFinalResult = () => respond(finalResult);
export const getReferralsForExport = () =>
  respond<Referral[]>(() => db().referrals.map((r) => ({
    id: r.id, referrerId: r.referrerId, refereeId: r.refereeId, status: r.status,
    createdAt: r.createdAt, verifiedAt: r.verifiedAt,
  })));

export const confirmResult = () =>
  respond(() => {
    const result = finalResult();
    if (db().contest.status !== "ended") throw new Error("The contest hasn't ended.");
    if (result.openReviews) throw new Error("Finish the review queue first.");
    db().confirmed = true;
    record(result.winner ? "Confirmed winner " + result.winner.displayName : "Confirmed that nobody qualified");
    return finalResult();
  });
