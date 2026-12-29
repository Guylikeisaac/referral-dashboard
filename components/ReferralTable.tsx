"use client";
import { useContest } from "@/hooks/useContest";
import { useNow } from "@/hooks/useNow";
import { updatedLabel } from "@/lib/format";
import type { LeaderboardEntry } from "@/lib/types";
import { ErrorCard, LiveNumber, Logo } from "./ui";

const cell = "px-3 py-4 sm:px-5";

/** The whole home page: one live table of who has referred how many people. */
export function ReferralTable() {
  const { me, board, boardError, reload } = useContest("overall");
  const now = useNow();

  const entries = board?.entries ?? [];
  const min = board?.minReferrals ?? 0;
  const above = entries.filter((e) => e.qualified);
  const below = entries.filter((e) => !e.qualified);
  // Show the signed-in user even when they are outside the top 20.
  if (me?.overall && !entries.some((e) => e.userId === me.user.id)) below.push(me.overall);

  const row = (entry: LeaderboardEntry) => {
    const isYou = entry.userId === me?.user.id;
    return (
      <tr key={entry.userId} className={isYou ? "bg-line" : ""}>
        <td className={cell + " tabular-nums"}><LiveNumber value={entry.rank} /></td>
        <th scope="row" className={cell + " text-left font-medium text-white"}>{entry.displayName}{isYou && " (You)"}</th>
        <td className={cell + " text-right font-semibold text-white"}><LiveNumber value={entry.verifiedCount} /></td>
        <td className={cell + " text-right"}>
          {entry.qualified ? <span className="text-success">Qualified</span> : min - entry.verifiedCount + " more"}
        </td>
      </tr>
    );
  };

  return (
    <main id="main" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-6 outline-none">
      <Logo />
      <div className="mt-6 mb-4 flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-3xl font-bold">Referrals</h1>
        {board && <p className="text-sm text-muted">{updatedLabel(board.updatedAt, now)}</p>}
      </div>

      {boardError ? <ErrorCard message="We couldn't load the referrals." onRetry={reload} /> : !board ? (
        <div role="status" className="card skeleton h-96"><span className="sr-only">Loading referrals</span></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-line text-sm text-muted">
              <tr>
                <th scope="col" className={cell + " text-left font-medium"}>Rank</th>
                <th scope="col" className={cell + " text-left font-medium"}>Name</th>
                <th scope="col" className={cell + " text-right font-medium"}>Referrals</th>
                <th scope="col" className={cell + " text-right font-medium"}>To qualify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {above.map(row)}
              {/* The rule drawn as a line, not a participant. Keep the "not a person" label. */}
              <tr className="bg-black">
                <td className={cell}><span aria-hidden>–</span></td>
                <th scope="row" className={cell + " text-left font-semibold text-white"}>
                  Target to beat <span className="block text-sm font-normal text-muted">Not a person</span>
                </th>
                <td className={cell + " text-right text-2xl font-bold text-white"}>{min}</td>
                <td className={cell + " text-right"}>AirPods</td>
              </tr>
              {below.map(row)}
              {entries.length === 0 && <tr><td colSpan={4} className="p-8 text-center">No referrals yet. Be the first to refer.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
