/**
 * Every data call in the app goes through this file.
 *
 * To connect a backend: build the endpoints described below, then set
 * NEXT_PUBLIC_USE_MOCK=false. No component needs to change.
 *
 * The server calculates all counts and ranks. No endpoint here accepts a count,
 * a rank or a leaderboard entry, and none should be added.
 */
import { USE_MOCK } from "@/lib/config";
import type {
  ActivityLogItem, Contest, ContestSettings, FinalResult, Leaderboard, MyReferrals,
  Range, Referral, ReviewItem,
} from "@/lib/types";

// Loaded on demand, so visitors never download sample data when USE_MOCK is off.
const mock = () => import("@/lib/mock/server");

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => undefined);
  if (!res.ok) throw new ApiError(res.status, data?.error ?? "Something went wrong. Please try again.");
  return data as T;
}

// ---------------------------------------------------------------- Contest

/**
 * TODO: BACKEND  GET /api/contest
 * Response: { "id": "c1", "startsAt": "2027-01-10T00:00:00+05:30", "endsAt": "2027-02-10T00:00:00+05:30",
 *   "minReferrals": 50, "prize": "One pair of Apple AirPods", "status": "live", "result": null }
 * After it ends, result is { "state": "checking" }, { "state": "nobody_qualified" } or
 *   { "state": "winner", "displayName": "Asha V.", "verifiedCount": 71 }
 */
export async function getContest(): Promise<Contest> {
  return USE_MOCK ? (await mock()).getContest() : request("/api/contest");
}

// ---------------------------------------------------------------- Leaderboard

/**
 * TODO: BACKEND  GET /api/leaderboard?range=overall|week
 * Response: { "range": "overall", "minReferrals": 50, "scoreToBeat": 58, "updatedAt": "2027-01-15T10:00:00Z",
 *   "entries": [{ "userId": "u1", "rank": 1, "displayName": "Asha V.", "initials": "AV",
 *                 "verifiedCount": 57, "movement": 2, "qualified": true }] }
 * - entries: top 20 real users only. Never return the target as an entry.
 * - movement: places gained in 24 hours, null if new.
 * - week counts referrals verified since Monday 00:00 IST. qualified always uses the overall count.
 */
export async function getLeaderboard(range: Range): Promise<Leaderboard> {
  return USE_MOCK ? (await mock()).getLeaderboard(range) : request("/api/leaderboard?range=" + range);
}

const POLL_MS = 30_000;

/**
 * TODO: BACKEND  GET /api/leaderboard/stream?range=overall|week   (Server-Sent Events)
 * Send this whenever the board changes, and a ": ping" comment every 15 seconds:
 *   event: leaderboard
 *   data: { ...same JSON as GET /api/leaderboard }
 *
 * If the stream fails we poll every 30 seconds and try the stream again after each poll.
 * Returns a function that stops the updates.
 */
export function subscribeLeaderboard(range: Range, onData: (board: Leaderboard) => void): () => void {
  let stopped = false;

  if (USE_MOCK) {
    let stop = () => {};
    mock().then((m) => {
      if (!stopped) stop = m.subscribe(range, onData);
    });
    return () => { stopped = true; stop(); };
  }

  let source: EventSource | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const connect = () => {
    source = new EventSource("/api/leaderboard/stream?range=" + range);
    source.addEventListener("leaderboard", (event) => {
      try {
        onData(JSON.parse((event as MessageEvent<string>).data));
      } catch {
        // Ignore one malformed message; the next one replaces it.
      }
    });
    source.onerror = () => {
      source?.close();
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const board = await getLeaderboard(range);
          if (!stopped) onData(board);
        } catch {
          // Keep the last good board; its "Updated" time shows its age.
        }
        if (!stopped) connect();
      }, POLL_MS);
    };
  };
  connect();

  return () => { stopped = true; clearTimeout(timer); source?.close(); };
}

// ---------------------------------------------------------------- Signed-in user

/**
 * TODO: BACKEND  GET /api/me/referrals      (401 when logged out)
 * Response: { "user": { "id": "u1", "displayName": "Asha Verma", "showOnBoard": true },
 *   "referralLink": "https://example.com/?ref=AB12CD", "overall": { ...LeaderboardEntry } | null, "week": null,
 *   "verifiedCount": 2, "pendingCount": 1, "underReviewCount": 0, "toQualify": 48, "toFirst": 0 }
 */
export async function getMyReferrals(): Promise<MyReferrals | null> {
  if (USE_MOCK) return (await mock()).getMyReferrals();
  try {
    return await request<MyReferrals>("/api/me/referrals");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/** TODO: BACKEND  PUT /api/me/visibility   Request: { "showOnBoard": false }   Response: 204 */
export async function setShowOnBoard(showOnBoard: boolean): Promise<void> {
  return USE_MOCK ? (await mock()).setShowOnBoard(showOnBoard) : request("/api/me/visibility", "PUT", { showOnBoard });
}

// ---------------------------------------------------------------- Referrals

/**
 * TODO: BACKEND  POST /api/referrals/click
 * Request: { "code": "AB12CD" }   Response: 204
 * For analytics only. A click never changes a count.
 */
export async function trackReferralClick(code: string): Promise<void> {
  return USE_MOCK ? (await mock()).accept() : request("/api/referrals/click", "POST", { code });
}

/**
 * TODO: BACKEND  POST /api/referrals/signup
 * Request: { "name": "Ravi Shah", "email": "ravi@example.com", "phone": "+919800000000", "code": "AB12CD" }
 * Response: { "status": "pending" }
 * Creates the account, sends the email code and, if code is valid, a pending referral.
 * It becomes verified only after the email code is confirmed AND the profile is complete.
 * TODO: BACKEND (fraud checks) one referral per email and phone; reject existing users and self-referrals;
 *   set under_review for disposable emails or many signups from one device.
 */
export async function signUp(input: { name: string; email: string; phone: string; code: string | null }): Promise<void> {
  if (USE_MOCK) return (await mock()).accept();
  await request("/api/referrals/signup", "POST", input);
}

// ---------------------------------------------------------------- Login and email codes

/** TODO: BACKEND  POST /api/auth/code   Request: { "email": "a@example.com" }   Response: 204. Rate limit it. */
export async function requestEmailCode(email: string): Promise<void> {
  return USE_MOCK ? (await mock()).accept() : request("/api/auth/code", "POST", { email });
}

/**
 * TODO: BACKEND  POST /api/auth/verify
 * Request: { "email": "a@example.com", "code": "123456" }   Response: 204 and an httpOnly session cookie
 */
export async function verifyEmailCode(email: string, code: string): Promise<void> {
  return USE_MOCK ? (await mock()).verifyCode(code) : request("/api/auth/verify", "POST", { email, code });
}

/** TODO: BACKEND  POST /api/auth/logout   Response: 204 */
export async function logOut(): Promise<void> {
  return USE_MOCK ? (await mock()).logout() : request("/api/auth/logout", "POST");
}

// ---------------------------------------------------------------- Admin
// TODO: BACKEND  Check the admin role on the server for EVERY /api/admin request.

/** TODO: BACKEND  GET /api/admin/session   Response: 204 for admins, 401 or 403 otherwise */
export async function isAdmin(): Promise<boolean> {
  if (USE_MOCK) return (await mock()).isAdmin();
  try {
    await request("/api/admin/session");
    return true;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return false;
    throw error;
  }
}

/** Sample mode only. Real admins use the normal login, and the server checks their role. */
export async function sampleAdminLogin(): Promise<void> {
  if (USE_MOCK) await (await mock()).adminLogin();
}

export async function adminLogOut(): Promise<void> {
  return USE_MOCK ? (await mock()).adminLogout() : logOut();
}

/** TODO: BACKEND  GET /api/admin/contest   Response: same as GET /api/contest */
export async function getAdminContest(): Promise<Contest> {
  return USE_MOCK ? (await mock()).getContest() : request("/api/admin/contest");
}

/**
 * TODO: BACKEND  PUT /api/admin/contest
 * Request: { "startsAt": "...", "endsAt": "...", "minReferrals": 50, "prize": "One pair of Apple AirPods" }
 * Response: the updated contest. 409 unless status is not_started; 422 unless minReferrals is 50 to 100.
 */
export async function updateAdminContest(settings: ContestSettings): Promise<Contest> {
  return USE_MOCK ? (await mock()).updateContest(settings) : request("/api/admin/contest", "PUT", settings);
}

/**
 * TODO: BACKEND  GET /api/admin/referrals?status=under_review
 * Response: [{ "id": "r1", "referrerId": "u1", "refereeId": "u9", "status": "under_review", "createdAt": "...",
 *   "verifiedAt": null, "referrerName": "Asha V.", "refereeEmailMasked": "ra***@example.com", "flag": "shared_device" }]
 */
export async function getReviewQueue(): Promise<ReviewItem[]> {
  return USE_MOCK ? (await mock()).getReviewQueue() : request("/api/admin/referrals?status=under_review");
}

/** TODO: BACKEND  GET /api/admin/referrals   Response: every Referral, for the CSV export */
export async function getReferralsForExport(): Promise<Referral[]> {
  return USE_MOCK ? (await mock()).getReferralsForExport() : request("/api/admin/referrals");
}

/**
 * TODO: BACKEND  POST /api/admin/referrals/:id/approve  and  POST /api/admin/referrals/:id/reject
 * Request: { "reason": "Two flatmates sharing one laptop" }   Response: 204. 409 if already reviewed.
 * reason is required. Write the decision to the activity log in the same transaction.
 */
export async function decideReferral(id: string, decision: "approve" | "reject", reason: string): Promise<void> {
  if (USE_MOCK) return (await mock()).decide(id, decision, reason);
  await request("/api/admin/referrals/" + encodeURIComponent(id) + "/" + decision, "POST", { reason });
}

/**
 * TODO: BACKEND  GET /api/admin/activity
 * Response: [{ "id": "l1", "at": "...", "actor": "Admin name", "action": "Approved referral r1", "reason": "..." }]
 */
export async function getActivityLog(): Promise<ActivityLogItem[]> {
  return USE_MOCK ? (await mock()).getActivity() : request("/api/admin/activity");
}

/**
 * TODO: BACKEND  GET /api/admin/result     (final winner selection; see selectWinner in lib/contest.ts)
 * Response: { "winner": { "userId": "u1", "displayName": "Asha V.", "verifiedCount": 71, "reachedAt": "..." } | null,
 *   "confirmed": false, "openReviews": 2 }
 */
export async function getFinalResult(): Promise<FinalResult> {
  return USE_MOCK ? (await mock()).getFinalResult() : request("/api/admin/result");
}

/**
 * TODO: BACKEND  POST /api/admin/result/confirm
 * No request body: the server picks the winner and the admin can only confirm it.
 * Response: same as GET /api/admin/result. 409 if the contest is live or reviews are open.
 */
export async function confirmFinalResult(): Promise<FinalResult> {
  return USE_MOCK ? (await mock()).confirmResult() : request("/api/admin/result/confirm", "POST");
}

// TODO: BACKEND  Weekly reset job: none is needed if the week count is calculated from verifiedAt
// (see startOfWeekIST). If you cache weekly counts, clear them every Monday at 00:00 IST.
