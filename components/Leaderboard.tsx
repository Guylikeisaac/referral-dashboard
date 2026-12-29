"use client";
import { Fragment, useLayoutEffect, useRef } from "react";
import { useNow } from "@/hooks/useNow";
import { plural, updatedLabel } from "@/lib/format";
import type { ContestStatus, Leaderboard as Board, LeaderboardEntry, MyReferrals, Range } from "@/lib/types";
import { Icon } from "./icons";
import { ErrorCard, LiveNumber, Section } from "./ui";

const TABS: { range: Range; label: string; note: string }[] = [
  { range: "overall", label: "Overall", note: "This board decides who wins the AirPods." },
  { range: "week", label: "This week", note: "Resets Monday 00:00 IST. No prize." },
];

interface Props {
  range: Range;
  onRangeChange: (range: Range) => void;
  board: Board | null;
  me: MyReferrals | null;
  status: ContestStatus | null;
  failed: boolean;
  onRetry: () => void;
}

export function Leaderboard({ range, onRangeChange, board, me, status, failed, onRetry }: Props) {
  const now = useNow();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = TABS.findIndex((t) => t.range === range);

  return (
    <Section id="leaderboard" title="Leaderboard">
      <div role="tablist" aria-label="Leaderboard period" className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-card p-1 sm:inline-grid">
        {TABS.map((tab, i) => (
          <button
            key={tab.range} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={"tab-" + tab.range}
            aria-selected={i === current} aria-controls="board-panel" tabIndex={i === current ? 0 : -1}
            onClick={() => onRangeChange(tab.range)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              const next = 1 - i;
              onRangeChange(TABS[next].range);
              tabs.current[next]?.focus();
            }}
            className={"min-h-11 cursor-pointer rounded-md px-6 font-semibold " + (i === current ? "bg-white text-black" : "text-body hover:text-white")}
          >{tab.label}</button>
        ))}
      </div>
      <div className="mt-3 mb-4 flex flex-wrap justify-between gap-x-4 text-sm text-muted">
        <p>{TABS[current].note}</p>
        {board && <p>{updatedLabel(board.updatedAt, now)}</p>}
      </div>
      <div id="board-panel" role="tabpanel" aria-labelledby={"tab-" + range} tabIndex={-1}>
        {failed
          ? <ErrorCard message="We couldn't load the leaderboard." onRetry={onRetry} />
          : board ? <Rows key={range} board={board} me={me} status={status} /> : <BoardSkeleton />}
      </div>
    </Section>
  );
}

function Rows({ board, me, status }: { board: Board; me: MyReferrals | null; status: ContestStatus | null }) {
  const list = useRef<HTMLOListElement>(null);
  useRowAnimation(list, board);

  const { entries, range } = board;
  const mine = me && me[range];
  const mineIsListed = entries.some((e) => e.userId === me?.user.id);
  // People who reached the minimum sit above the target; everyone else sits below it.
  const crossed = entries.filter((e) => e.qualified).length;
  const showTarget = range === "overall";

  return (
    <ol ref={list} className="card divide-y divide-line">
      {entries.map((entry, i) => (
        <Fragment key={entry.userId}>
          {showTarget && i === crossed && <TargetRow min={board.minReferrals} crossed={crossed} />}
          <Row entry={entry} isYou={entry.userId === me?.user.id} />
        </Fragment>
      ))}
      {showTarget && crossed === entries.length && <TargetRow min={board.minReferrals} crossed={crossed} />}
      {entries.length === 0 && (
        <li className="p-8 text-center">
          <p className="text-lg font-semibold text-white">{status === "ended" ? "No verified referrals" : "Be the first to refer"}</p>
          {status !== "ended" && <p className="mt-1 text-muted">The first verified referral takes the #1 spot.</p>}
        </li>
      )}
      {mine && !mineIsListed && <Row entry={mine} isYou />}
    </ol>
  );
}

/**
 * The target, pinned above everyone who hasn't reached the minimum.
 * It is the contest rule drawn on the board, not a participant: it has no name, avatar
 * or rank, and it always says so. Don't restyle it to look like a person.
 */
function TargetRow({ min, crossed }: { min: number; crossed: number }) {
  return (
    <li data-row="target" className="flex items-center gap-3 border-y-2 border-dashed border-white! bg-black px-3 py-5 first:rounded-t-2xl last:rounded-b-2xl sm:gap-4 sm:px-5">
      <Icon name="target" className="size-7 text-white" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-white">Target to beat</p>
        <p className="text-sm text-muted">
          {crossed > 0 ? "Not a person. Everyone above has qualified." : "Not a person. Reach it to qualify for the AirPods."}
        </p>
      </div>
      <p className="text-4xl font-bold tracking-tight text-white tabular-nums">{min}</p>
    </li>
  );
}

function Row({ entry, isYou }: { entry: LeaderboardEntry; isYou: boolean }) {
  const top = entry.rank <= 3;
  // The "You" row sticks to the edge of the screen so it stays visible while scrolling the board.
  const surface = isYou ? "sticky top-0 bottom-0 z-10 bg-line" : top ? "bg-raised" : "";
  return (
    <li data-row={isYou ? undefined : entry.userId} className={"flex items-center gap-3 px-3 py-2 first:rounded-t-2xl last:rounded-b-2xl sm:gap-4 sm:px-5 " + (top ? "min-h-20 " : "min-h-16 ") + surface}>
      <span className={"w-7 shrink-0 text-center tabular-nums " + (top ? "text-xl font-bold text-white" : "text-muted")}>
        <span className="sr-only">Rank </span><LiveNumber value={entry.rank} />
      </span>
      <span aria-hidden className={"grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold " + (top ? "bg-white text-black" : "bg-line text-white")}>
        {entry.initials}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-white">{entry.displayName}{isYou && <span className="text-muted"> (You)</span>}</p>
        {entry.qualified && <span className="inline-flex items-center gap-1 text-xs font-medium text-success"><Icon name="check" className="size-3.5" />Qualified</span>}
      </div>
      <Movement value={entry.movement} />
      <p className="w-10 shrink-0 text-right text-lg font-semibold text-white">
        <LiveNumber value={entry.verifiedCount} />
        <span className="sr-only"> verified {entry.verifiedCount === 1 ? "referral" : "referrals"}</span>
      </p>
    </li>
  );
}

function Movement({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-muted">New</span>;
  if (value === 0) return <span className="text-muted"><span aria-hidden>–</span><span className="sr-only">No change</span></span>;
  const up = value > 0;
  return (
    <span className={"text-sm tabular-nums " + (up ? "text-success" : "text-danger")}>
      <span aria-hidden>{(up ? "▲" : "▼") + Math.abs(value)}</span>
      <span className="sr-only">{(up ? "Up " : "Down ") + plural(Math.abs(value), "place") + " in 24 hours"}</span>
    </span>
  );
}

/** Slides rows to their new place when ranks change, unless the user prefers less motion. */
function useRowAnimation(list: React.RefObject<HTMLOListElement | null>, board: Board) {
  const positions = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.current?.querySelectorAll<HTMLElement>("[data-row]").forEach((row) => {
      const key = row.dataset.row!;
      const before = positions.current.get(key);
      const after = row.offsetTop;
      positions.current.set(key, after);
      if (still || before === undefined || before === after) return;
      row.animate([{ transform: "translateY(" + (before - after) + "px)" }, { transform: "none" }], { duration: 400, easing: "ease-out" });
    });
  }, [list, board]);
}

function BoardSkeleton() {
  return (
    <div role="status" className="card divide-y divide-line">
      <span className="sr-only">Loading leaderboard</span>
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <div key={n} className="flex min-h-16 items-center gap-4 px-5">
          <span className="skeleton size-9 rounded-full" />
          <span className="skeleton h-4 flex-1" />
          <span className="skeleton h-5 w-8" />
        </div>
      ))}
    </div>
  );
}
