"use client";
import { useCallback, useEffect, useState } from "react";
import type { Contest, Leaderboard, MyReferrals, Range } from "@/lib/types";
import { getContest, getLeaderboard, getMyReferrals, subscribeLeaderboard } from "@/services/api";

/** Loads the contest, the signed-in user and the chosen leaderboard, then keeps them live. */
export function useContest(range: Range) {
  const [data, setData] = useState<{ contest: Contest; me: MyReferrals | null } | null>(null);
  const [boards, setBoards] = useState<Partial<Record<Range, Leaderboard>>>({});
  const [error, setError] = useState(false);
  const [boardError, setBoardError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([getContest(), getMyReferrals()])
      .then(([contest, me]) => active && setData({ contest, me }))
      .catch(() => active && setError(true));
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    let active = true;
    const showBoard = (board: Leaderboard) => {
      if (!active) return;
      setBoards((previous) => ({ ...previous, [range]: board }));
      setBoardError(false);
    };
    getLeaderboard(range).then(showBoard).catch(() => active && setBoardError(true));
    const stop = subscribeLeaderboard(range, (board) => {
      showBoard(board);
      // The stream is the same for everyone, so refresh the user's own numbers separately.
      getMyReferrals()
        .then((me) => active && setData((d) => d && { ...d, me }))
        .catch(() => {});
    });
    return () => { active = false; stop(); };
  }, [range, attempt]);

  const reload = useCallback(() => {
    setError(false);
    setBoardError(false);
    setAttempt((n) => n + 1);
  }, []);

  // Refresh when the contest starts or ends while the page is open.
  const contest = data?.contest;
  const nextChange = contest?.status === "not_started" ? contest.startsAt : contest?.status === "live" ? contest.endsAt : null;
  useEffect(() => {
    if (!nextChange) return;
    const wait = Date.parse(nextChange) - Date.now();
    if (wait <= 0 || wait > 2 ** 31 - 2000) return;
    const timer = setTimeout(reload, wait + 1500);
    return () => clearTimeout(timer);
  }, [nextChange, reload]);

  const setMe = useCallback((me: MyReferrals | null) => setData((d) => d && { ...d, me }), []);

  return {
    contest: contest ?? null,
    me: data?.me ?? null,
    setMe,
    board: boards[range] ?? null,
    // Either board carries the overall score to beat; use whichever has loaded.
    scoreToBeat: (boards[range] ?? boards.overall ?? boards.week)?.scoreToBeat ?? null,
    error,
    boardError: boardError && !boards[range],
    reload,
  };
}
