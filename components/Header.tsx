"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { MyReferrals } from "@/lib/types";
import { getMyReferrals, logOut, setShowOnBoard } from "@/services/api";
import { Icon } from "./icons";
import { Logo } from "./ui";

export function Header({ me, ready, onMeChange }: {
  me: MyReferrals | null; ready: boolean; onMeChange: (me: MyReferrals | null) => void;
}) {
  return (
    <header className="flex items-center justify-between border-b border-line py-3">
      <Logo />
      {!ready ? <span className="skeleton h-11 w-24" /> : me
        ? <ProfileMenu me={me} onMeChange={onMeChange} />
        : <Link href="/login" className="btn">Log in</Link>}
    </header>
  );
}

function ProfileMenu({ me, onMeChange }: { me: MyReferrals; onMeChange: (me: MyReferrals | null) => void }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch {
      setError("That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={root} className="relative">
      <button ref={trigger} type="button" className="btn max-w-44" aria-expanded={open} aria-controls="profile-menu" onClick={() => setOpen(!open)}>
        <span className="truncate">{me.user.displayName}</span>
        <Icon name="chevron" className="size-4" />
      </button>
      {open && (
        <div id="profile-menu" className="card absolute right-0 z-20 mt-2 flex w-72 flex-col gap-3 p-4">
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox" className="size-5 accent-white" checked={me.user.showOnBoard} disabled={busy}
              onChange={(e) => {
                const show = e.target.checked;
                run(async () => { await setShowOnBoard(show); onMeChange(await getMyReferrals()); });
              }}
            />
            Show my name on the leaderboard
          </label>
          <p className="text-sm text-muted">If you turn this off, your rank stays but your name is hidden.</p>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <button type="button" className="btn" disabled={busy} onClick={() => run(async () => { await logOut(); onMeChange(null); })}>
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
