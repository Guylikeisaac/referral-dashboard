"use client";
import { useState } from "react";
import { shareMessage } from "@/lib/config";
import { plural } from "@/lib/format";
import type { Contest, MyReferrals } from "@/lib/types";
import { Icon } from "./icons";
import { LiveNumber } from "./ui";

export function Progress({ me, contest, wide }: { me: MyReferrals; contest: Contest; wide: boolean }) {
  const min = contest.minReferrals;
  const ended = contest.status === "ended";
  const qualified = me.toQualify === 0;
  const rank = me.overall ? "#" + me.overall.rank : "–";

  return (
    <section id="progress" aria-labelledby="progress-title" className={"card scroll-mt-4 p-5 sm:p-8 " + (wide ? "lg:col-span-3" : "lg:col-span-2")}>
      <h2 id="progress-title" className="text-2xl font-bold">Your progress</h2>
      {/* Announces changes as one full sentence instead of loose numbers. */}
      <p role="status" className="sr-only">
        {(me.overall ? "You are number " + me.overall.rank : "You are not ranked yet") + " with " + plural(me.verifiedCount, "verified referral") + "."}
      </p>

      <dl className="mt-6 grid grid-cols-3 divide-x divide-line">
        <Stat label="Rank" value={rank} />
        <Stat label="Verified" value={me.verifiedCount} />
        <Stat label="Pending" value={me.pendingCount} />
      </dl>
      {me.underReviewCount > 0 && (
        <p className="mt-4 text-sm text-muted">Under review: {me.underReviewCount}. These count only if approved.</p>
      )}

      <div
        role="progressbar" aria-label="Verified referrals towards qualifying" aria-valuemin={0} aria-valuemax={min}
        aria-valuenow={Math.min(me.verifiedCount, min)} aria-valuetext={me.verifiedCount + " of " + min}
        className="mt-6 h-3 overflow-hidden rounded-full bg-line"
      >
        <div
          className={"h-full origin-left rounded-full transition-transform duration-500 ease-settle " + (qualified ? "bg-success" : "bg-white")}
          style={{ transform: "scaleX(" + Math.min(1, me.verifiedCount / min) + ")" }}
        />
      </div>
      <p aria-hidden className="mt-2 flex justify-between text-sm text-muted tabular-nums"><span>0</span><span>{min} to qualify</span></p>

      {!ended && (
        <ul className="mt-5 space-y-1 text-lg text-white">
          <li>{qualified
            ? <span className="inline-flex items-center gap-2"><Icon name="check" className="size-5 text-success" />You&apos;ve qualified</span>
            : <><strong><LiveNumber value={me.toQualify} /> more</strong> to qualify</>}</li>
          <li>
            {me.toFirst > 0
              ? <><strong><LiveNumber value={me.toFirst} /> more</strong> to take first place</>
              : qualified
                ? "You're in first place. Stay there until the end to win"
                : "You're in first place, but you can't win until you qualify"}
          </li>
        </ul>
      )}

      {!ended && <Share link={me.referralLink} />}
      {contest.status === "not_started" && <p className="text-sm text-muted">Signups count once the contest starts.</p>}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="pl-4 first:pl-0 sm:pl-6">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-4xl font-bold tracking-tight text-white sm:text-5xl"><LiveNumber value={value} /></dd>
    </div>
  );
}

function Share({ link }: { link: string }) {
  const [notice, setNotice] = useState("");
  const message = shareMessage(link);

  async function copy(text: string, success: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(success);
    } catch {
      setNotice("Copying is blocked in this browser. Select the link and copy it.");
    }
  }

  return (
    <div className="mt-6 border-t border-line pt-6">
      <label htmlFor="referral-link" className="font-medium text-white">Your referral link</label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input id="referral-link" readOnly value={link} className="field min-w-0 flex-1" onFocus={(e) => e.target.select()} />
        <button type="button" className="btn btn-primary" onClick={() => copy(link, "Link copied")}><Icon name="copy" />Copy link</button>
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        <a className="btn" target="_blank" rel="noopener noreferrer" href={"https://wa.me/?text=" + encodeURIComponent(message)}>WhatsApp</a>
        {/* LinkedIn doesn't accept pre-written text, so we copy the message for pasting. */}
        <a
          className="btn" target="_blank" rel="noopener noreferrer"
          href={"https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(link)}
          onClick={() => copy(message, "Message copied. Paste it into your LinkedIn post")}
        >LinkedIn</a>
        <a className="btn" href={"mailto:?subject=" + encodeURIComponent("Join me on SyncUp") + "&body=" + encodeURIComponent(message)}>Email</a>
      </div>
      <p role="status" className="mt-3 min-h-6 text-sm text-white">{notice}</p>
    </div>
  );
}
