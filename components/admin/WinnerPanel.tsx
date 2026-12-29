"use client";
import { useState } from "react";
import { formatIST, plural } from "@/lib/format";
import type { Contest, FinalResult } from "@/lib/types";
import { confirmFinalResult } from "@/services/api";

/** The server picks the winner. An admin can confirm that result but can't choose someone else. */
export function WinnerPanel({ contest, result, onConfirmed }: { contest: Contest; result: FinalResult; onConfirmed: () => void }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (contest.status !== "ended") return <p className="card p-6 text-muted">You can confirm the result after the contest ends.</p>;

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await confirmFinalResult();
      onConfirmed();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const { winner, confirmed, openReviews } = result;
  return (
    <div className="card flex flex-col items-start gap-4 p-6">
      <div>
        <p className="text-xl font-semibold text-white">{winner ? winner.displayName : "Nobody qualified"}</p>
        <p>
          {winner
            ? plural(winner.verifiedCount, "verified referral") + ", reached " + formatIST(winner.reachedAt)
            : "No one reached " + contest.minReferrals + " verified referrals, so no prize is given."}
        </p>
      </div>
      {confirmed && <p className="text-white">✓ Confirmed and shown on the contest page</p>}
      {!confirmed && openReviews > 0 && <p>Finish the {plural(openReviews, "open review")} first. They could change the result.</p>}
      {!confirmed && openReviews === 0 && (asking ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="w-full">This announces the result to everyone and can&apos;t be undone here.</p>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={confirm}>Announce result</button>
          <button type="button" className="btn" disabled={busy} onClick={() => setAsking(false)}>Cancel</button>
        </div>
      ) : <button type="button" className="btn btn-primary" onClick={() => setAsking(true)}>Confirm result</button>)}
      {error && <p role="alert" className="text-red-400">{error}</p>}
    </div>
  );
}
