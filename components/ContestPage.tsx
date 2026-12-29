"use client";
import { useEffect, useState } from "react";
import { useContest } from "@/hooks/useContest";
import type { Range } from "@/lib/types";
import { trackReferralClick } from "@/services/api";
import { Header } from "./Header";
import { Hero } from "./Hero";
import { Footer, HowItWorks, Milestones, Rules } from "./InfoSections";
import { Leaderboard } from "./Leaderboard";
import { Progress } from "./Progress";
import { ScoreToBeat } from "./ScoreToBeat";
import { ErrorCard } from "./ui";

export const REF_KEY = "syncup-referral-code";

export function ContestPage() {
  const [range, setRange] = useState<Range>("overall");
  const { contest, me, setMe, board, scoreToBeat, error, boardError, reload } = useContest(range);

  // Remember the friend's code from ?ref= until they sign up.
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("ref");
    if (!code || !/^[A-Za-z0-9_-]{4,32}$/.test(code) || sessionStorage.getItem(REF_KEY) === code) return;
    sessionStorage.setItem(REF_KEY, code);
    trackReferralClick(code).catch(() => {});
  }, []);

  const showScore = contest?.status !== "ended" && !error;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <Header me={me} ready={contest !== null || error} onMeChange={setMe} />
      <main id="main" tabIndex={-1} className="flex flex-col gap-16 py-8 outline-none sm:gap-28 sm:py-14">
        <Hero contest={contest} loggedIn={me !== null} failed={error} />
        {error && <ErrorCard message="We couldn't load the contest. Check your connection and try again." onRetry={reload} />}
        {((me && contest) || showScore) && (
          <div className="grid gap-4 lg:grid-cols-3">
            {me && contest && <Progress me={me} contest={contest} wide={!showScore} />}
            {showScore && <ScoreToBeat score={scoreToBeat} min={contest?.minReferrals ?? null} wide={!me} />}
          </div>
        )}
        <Leaderboard
          range={range} onRangeChange={setRange} board={board} me={me}
          status={contest?.status ?? null} failed={boardError} onRetry={reload}
        />
        <Milestones contest={contest} verifiedCount={me?.verifiedCount ?? 0} />
        <HowItWorks />
        <Rules contest={contest} />
      </main>
      <Footer />
    </div>
  );
}
