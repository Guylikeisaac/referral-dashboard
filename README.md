# SyncUp referral contest

Landing page and admin panel for the "Refer friends. Win Apple AirPods." contest.
The front end is complete. The backend is a set of marked placeholders.

## Setup

    npm install
    npm run dev      # http://localhost:3000, with sample data
    npm test         # contest rules: ranking, ties, winner, week start
    npm run lint
    npm run build    # sample data off

In development a yellow "Sample data" banner has a **Preview** menu that shows every state
(live, target crossed, empty, not started, ended, loading, error). The admin panel is at /admin.
Log out from the profile menu to see the logged-out page.

The home page (/) is just the referral table. The full landing page is at /contest. Before using
/contest with referral links, make sure links point to the page that reads ?ref= (ContestPage.tsx).

## Fill in before launch

| What | Where |
| --- | --- |
| Rewards for 5, 10 and 25 referrals | lib/config.ts |
| Instagram, LinkedIn and WhatsApp links | lib/config.ts |
| Link to complete a profile | lib/config.ts |
| Start and end dates, minimum (50 to 100) | Admin panel, once the backend exists |

## The "Target to beat" row

The overall board shows a target row at the minimum (50 by default). It sits above everyone until
someone reaches it, then drops below them. It is drawn by components/Leaderboard.tsx from
minReferrals. It is labelled "Not a person", has no rank, can't win and is never in the API data.
Keep it that way: a fake participant would mislead people competing for a real prize.

## Sample data and production

NEXT_PUBLIC_USE_MOCK=true turns on sample data. It is on only for "npm run dev", and a production
build fails if it is on. For a local or preview demo build, also set ALLOW_SAMPLE_BUILD=true
(ignored on Vercel production).

## Where things are

- services/api.ts: every data call, with example request and response JSON
- lib/contest.ts: the rules as tested functions, for the backend to reuse
- lib/mock/: sample data
- components/ and components/admin/: the UI
- app/globals.css: colours, buttons, fields and motion
- app/api/[...path]/route.ts: placeholder that answers 501 until you add real routes

## Backend checklist

Search the code for "TODO: BACKEND".

- [ ] Database: User, Referral and Contest (lib/types.ts), plus an activity log
- [ ] Login: email codes with rate limits, httpOnly session cookie
- [ ] Admin role checked on the server for every /api/admin route and the /admin page
- [ ] GET /api/contest, with status set from the server clock
- [ ] GET /api/leaderboard and GET /api/leaderboard/stream (SSE)
- [ ] GET /api/me/referrals, PUT /api/me/visibility
- [ ] POST /api/referrals/click (never changes a count) and POST /api/referrals/signup
- [ ] Mark a referral verified only after the email code and a complete profile, and only inside the contest dates
- [ ] Unique email and phone; block existing users and self-referrals
- [ ] Fraud checks: disposable emails and shared devices go to under_review
- [ ] Decide which time an approved referral counts from. The sample uses the signup time, so a slow review can't cost someone a tie
- [ ] Admin: contest settings (reject changes once live), review queue, approve, reject, activity log
- [ ] Weekly board from verifiedAt since Monday 00:00 IST. No reset job needed unless you cache counts
- [ ] Final winner: use selectWinner, wait for open reviews, then an admin confirms
- [ ] No endpoint that accepts a count, a rank or a leaderboard entry
- [ ] Have the contest terms checked for local law, and follow Apple's rules for using its name and product photos in promotions
