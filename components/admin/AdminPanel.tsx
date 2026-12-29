"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { USE_MOCK } from "@/lib/config";
import { formatIST } from "@/lib/format";
import type { ActivityLogItem, Contest, FinalResult, ReviewItem } from "@/lib/types";
import {
  adminLogOut, getActivityLog, getAdminContest, getFinalResult, getReferralsForExport,
  getReviewQueue, isAdmin, sampleAdminLogin,
} from "@/services/api";
import { ErrorCard, Logo, Section } from "../ui";
import { ContestSettingsForm } from "./ContestSettingsForm";
import { ReviewQueue } from "./ReviewQueue";
import { WinnerPanel } from "./WinnerPanel";

interface AdminData {
  contest: Contest;
  queue: ReviewItem[];
  log: ActivityLogItem[];
  result: FinalResult;
}

/** Admins can review referrals and confirm the result. Nothing here can add or edit a count. */
export function AdminPanel() {
  const [access, setAccess] = useState<"checking" | "denied" | "granted" | "error">("checking");
  const [data, setData] = useState<AdminData | null>(null);

  // Checks access, then loads everything. Also used to refresh after each change.
  const load = useCallback(async () => {
    try {
      if (!(await isAdmin())) return setAccess("denied");
      const [contest, queue, log, result] = await Promise.all([
        getAdminContest(), getReviewQueue(), getActivityLog(), getFinalResult(),
      ]);
      setData({ contest, queue, log, result });
      setAccess("granted");
    } catch {
      setAccess("error");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after a request
    load();
  }, [load]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <header className="flex items-center justify-between border-b border-line py-3">
        <Logo />
        {access === "granted" && (
          <button type="button" className="btn" onClick={async () => { await adminLogOut(); setAccess("denied"); setData(null); }}>Log out</button>
        )}
      </header>
      <main id="main" tabIndex={-1} className="outline-none flex flex-col gap-14 py-8">
        <h1 className="text-3xl font-bold">Contest admin</h1>
        {access === "checking" && <div role="status" className="card skeleton h-64"><span className="sr-only">Loading</span></div>}
        {access === "error" && <ErrorCard message="We couldn't load the admin panel." onRetry={load} />}
        {access === "denied" && (
          <div className="card flex flex-col items-start gap-4 p-6">
            <p>Only SyncUp admins can use this page.</p>
            {USE_MOCK
              ? <button type="button" className="btn btn-primary" onClick={async () => { await sampleAdminLogin(); await load(); }}>Enter as sample admin</button>
              : <Link href="/login" className="btn btn-primary">Log in</Link>}
          </div>
        )}
        {access === "granted" && data && (
          <>
            <Section id="settings" title="Contest settings">
              <ContestSettingsForm key={data.contest.status} contest={data.contest} onSaved={load} />
            </Section>
            <Section id="queue" title={"Review queue (" + data.queue.length + ")"} intro="A referral here counts only if you approve it. Each decision needs a reason.">
              <ReviewQueue items={data.queue} onDecided={load} />
            </Section>
            <Section id="winner" title="Winner">
              <WinnerPanel contest={data.contest} result={data.result} onConfirmed={load} />
            </Section>
            <Section id="log" title="Activity log">
              <ActivityLog items={data.log} />
            </Section>
            <Section id="export" title="Export" intro="Every referral with its status and dates.">
              <ExportButton />
            </Section>
          </>
        )}
      </main>
    </div>
  );
}

function ActivityLog({ items }: { items: ActivityLogItem[] }) {
  if (items.length === 0) return <p className="card p-6 text-muted">No activity yet.</p>;
  return (
    <ul className="card divide-y divide-line">
      {items.map((item) => (
        <li key={item.id} className="p-4 sm:px-6">
          <p className="text-white">{item.action}</p>
          {item.reason && <p className="break-words">Reason: {item.reason}</p>}
          <p className="text-sm text-muted">{item.actor}, {formatIST(item.at)}</p>
        </li>
      ))}
    </ul>
  );
}

/** Quotes each value, and stops spreadsheets from running a value as a formula. */
function csvCell(value: string | null): string {
  const text = value ?? "";
  const safe = "=+-@".includes(text.charAt(0)) && text !== "" ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function ExportButton() {
  const [error, setError] = useState("");
  async function download() {
    setError("");
    try {
      const rows = await getReferralsForExport();
      const lines = rows.map((r) => [r.id, r.referrerId, r.refereeId, r.status, r.createdAt, r.verifiedAt].map(csvCell).join(","));
      const csv = ["id,referrerId,refereeId,status,createdAt,verifiedAt", ...lines].join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = USE_MOCK ? "SAMPLE-referrals.csv" : "referrals.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("The export failed. Please try again.");
    }
  }
  return (
    <>
      <button type="button" className="btn" onClick={download}>Download CSV</button>
      {error && <p role="alert" className="mt-3 text-red-400">{error}</p>}
    </>
  );
}
