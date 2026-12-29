"use client";
import { useState } from "react";
import { MAX_ALLOWED, MIN_ALLOWED } from "@/lib/contest";
import type { Contest } from "@/lib/types";
import { updateAdminContest } from "@/services/api";

// Date inputs have no time zone, so convert to and from IST explicitly.
const toInput = (iso: string) => new Date(Date.parse(iso) + 5.5 * 3600_000).toISOString().slice(0, 16);
const fromInput = (value: string) => new Date(value + ":00+05:30").toISOString();

export function ContestSettingsForm({ contest, onSaved }: { contest: Contest; onSaved: () => void }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = contest.status !== "not_started";

  async function save(form: FormData) {
    setBusy(true);
    setMessage(null);
    try {
      await updateAdminContest({
        startsAt: fromInput(String(form.get("startsAt"))),
        endsAt: fromInput(String(form.get("endsAt"))),
        minReferrals: Number(form.get("minReferrals")),
        prize: String(form.get("prize")).trim(),
      });
      setMessage({ ok: true, text: "Settings saved" });
      onSaved();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Couldn't save. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  const label = "flex flex-col gap-2 text-white";
  return (
    <form className="card p-5 sm:p-8" onSubmit={(e) => { e.preventDefault(); save(new FormData(e.currentTarget)); }}>
      {locked && <p className="mb-5">Settings are locked because the contest {contest.status === "live" ? "is live" : "has ended"}.</p>}
      <fieldset disabled={locked || busy} className="grid min-w-0 gap-5 sm:grid-cols-2">
        <label className={label}>Starts (IST)<input className="field" type="datetime-local" name="startsAt" required defaultValue={toInput(contest.startsAt)} /></label>
        <label className={label}>Ends (IST)<input className="field" type="datetime-local" name="endsAt" required defaultValue={toInput(contest.endsAt)} /></label>
        <label className={label}>Minimum referrals ({MIN_ALLOWED} to {MAX_ALLOWED})<input className="field" type="number" name="minReferrals" required min={MIN_ALLOWED} max={MAX_ALLOWED} step={1} defaultValue={contest.minReferrals} /></label>
        <label className={label}>Prize<input className="field" name="prize" required defaultValue={contest.prize} /></label>
        {!locked && <button className="btn btn-primary sm:justify-self-start">Save settings</button>}
      </fieldset>
      <p role="status" className={"mt-3 " + (message?.ok === false ? "text-red-400" : "")}>{message?.text}</p>
    </form>
  );
}
