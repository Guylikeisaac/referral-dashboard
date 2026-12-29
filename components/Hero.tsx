"use client";
import Image from "next/image";
import Link from "next/link";
import { useNow } from "@/hooks/useNow";
import { PRIZE_IMAGE_SRC } from "@/lib/config";
import { MIN_ALLOWED } from "@/lib/contest";
import { formatIST, plural } from "@/lib/format";
import type { Contest } from "@/lib/types";

export function Hero({ contest, loggedIn, failed }: { contest: Contest | null; loggedIn: boolean; failed: boolean }) {
  const min = contest?.minReferrals ?? MIN_ALLOWED;
  return (
    <section className="grid items-center gap-8 md:grid-cols-[1.1fr_1fr]">
      <div className="flex flex-col items-start gap-6">
        <h1 className="text-[2.75rem] leading-none font-bold tracking-tighter sm:text-6xl lg:text-7xl">Refer friends. Win Apple AirPods.</h1>
        <p className="text-lg">Bring at least {min} friends to SyncUp and finish first to win.</p>
        {contest?.status === "ended" ? <Result contest={contest} /> : !failed && <Countdown contest={contest} />}
        {contest ? <MainAction contest={contest} loggedIn={loggedIn} /> : !failed && <span className="skeleton h-12 w-full sm:w-48" />}
      </div>
      <Image
        src={PRIZE_IMAGE_SRC} alt="Apple AirPods in an open charging case" width={530} height={516} preload
        sizes="(min-width: 768px) 530px, 288px" className="mx-auto w-full max-w-72 contrast-110 md:max-w-[530px]"
      />
    </section>
  );
}

function MainAction({ contest, loggedIn }: { contest: Contest; loggedIn: boolean }) {
  const style = "btn btn-primary w-full text-lg sm:w-auto sm:px-8";
  if (contest.status === "ended") return <a href="#leaderboard" className={style}>See final standings</a>;
  if (!loggedIn) return <Link href="/login?mode=signup" className={style}>Sign up to join</Link>;
  return <a href="#progress" className={style}>Refer a friend</a>;
}

function Countdown({ contest }: { contest: Contest | null }) {
  const now = useNow();
  const notStarted = contest?.status === "not_started";
  const target = contest && Date.parse(notStarted ? contest.startsAt : contest.endsAt);
  const left = target && now !== null ? Math.max(0, Math.floor((target - now) / 1000)) : null;
  const parts = [
    { label: "days", value: left === null ? null : Math.floor(left / 86400) },
    { label: "hours", value: left === null ? null : Math.floor(left / 3600) % 24 },
    { label: "mins", value: left === null ? null : Math.floor(left / 60) % 60 },
    { label: "secs", value: left === null ? null : left % 60 },
  ];
  return (
    <div className="w-full max-w-sm">
      <p className="mb-2 text-sm text-muted">{notStarted ? "Contest starts in" : "Contest ends in"}</p>
      <div role="timer" className="grid grid-cols-4 gap-2">
        {parts.map(({ label, value }) => (
          <div key={label} className="card py-3 text-center">
            {value === null
              ? <span className="skeleton mx-auto block h-8 w-9" />
              : <span className="block text-2xl font-bold text-white tabular-nums">{String(value).padStart(2, "0")}</span>}
            <span className="text-xs text-muted">{label}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 min-h-6 text-sm text-muted">{contest && formatIST(notStarted ? contest.startsAt : contest.endsAt)}</p>
    </div>
  );
}

function Result({ contest }: { contest: Contest }) {
  const result = contest.result;
  const [title, detail] =
    result?.state === "winner"
      ? [result.displayName + " won the AirPods", "They finished first with " + plural(result.verifiedCount, "verified referral") + "."]
      : result?.state === "nobody_qualified"
        ? ["Nobody qualified", "No one reached " + contest.minReferrals + " verified referrals, so no prize was given."]
        : ["The contest has ended", "We're checking the final referrals. The result will appear here."];
  return (
    <div role="status" className="card w-full p-5">
      <p className="text-xl font-semibold text-white">{title}</p>
      <p className="mt-1">{detail}</p>
    </div>
  );
}
