"use client";
import { useState } from "react";
import { formatIST } from "@/lib/format";
import type { ReviewFlag, ReviewItem } from "@/lib/types";
import { decideReferral } from "@/services/api";

const FLAGS: Record<ReviewFlag, string> = {
  disposable_email: "Disposable email",
  shared_device: "Many signups from one device",
};

export function ReviewQueue({ items, onDecided }: { items: ReviewItem[]; onDecided: () => void }) {
  if (items.length === 0) return <p className="card p-6 text-muted">Nothing to review.</p>;
  return <ul className="space-y-3">{items.map((item) => <Review key={item.id} item={item} onDecided={onDecided} />)}</ul>;
}

function Review({ item, onDecided }: { item: ReviewItem; onDecided: () => void }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function decide(decision: "approve" | "reject") {
    if (!reason.trim()) return setError("Enter a reason first.");
    setBusy(true);
    setError("");
    try {
      await decideReferral(item.id, decision, reason.trim());
      onDecided();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work. Please try again.");
      setBusy(false);
    }
  }

  return (
    <li className="card flex flex-col gap-4 p-5">
      <div>
        <p className="font-semibold text-white">{FLAGS[item.flag]}</p>
        <p>{item.refereeEmailMasked}, referred by {item.referrerName}</p>
        <p className="text-sm text-muted">{item.id}, signed up {formatIST(item.createdAt)}</p>
      </div>
      <label className="flex flex-col gap-2 text-white">
        Reason
        <input className="field" value={reason} onChange={(e) => setReason(e.target.value)} disabled={busy} />
      </label>
      {error && <p role="alert" className="text-red-400">{error}</p>}
      <div className="flex gap-3">
        <button type="button" className="btn btn-primary flex-1 sm:flex-none" disabled={busy} onClick={() => decide("approve")}>Approve</button>
        <button type="button" className="btn flex-1 sm:flex-none" disabled={busy} onClick={() => decide("reject")}>Reject</button>
      </div>
    </li>
  );
}
