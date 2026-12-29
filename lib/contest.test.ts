import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isValidMinimum, publicName, rankStandings, referralsToFirst, referralsToQualify,
  scoreToBeat, selectWinner, startOfWeekIST,
} from "./contest.ts";

const s = (userId: string, count: number, reachedAt = 0) => ({ userId, count, reachedAt });

test("2 referrals can be #1, needs 48 more, and cannot win", () => {
  const board = rankStandings([s("a", 2), s("b", 1)]);
  assert.equal(board[0].userId, "a");
  assert.equal(board[0].rank, 1);
  assert.equal(referralsToQualify(2, 50), 48);
  assert.equal(selectWinner(board, 50), null);
});

test("most referrals wins, not the first to reach the minimum", () => {
  assert.equal(selectWinner([s("first-to-50", 50, 1), s("most", 61, 9)], 50)?.userId, "most");
});

test("a tie goes to whoever reached the count first", () => {
  assert.equal(selectWinner([s("late", 55, 200), s("early", 55, 100)], 50)?.userId, "early");
});

test("49 does not qualify, 50 does", () => {
  assert.equal(selectWinner([s("a", 49)], 50), null);
  assert.equal(selectWinner([s("a", 50)], 50)?.userId, "a");
});

test("score to beat is the higher of the minimum and leader + 1", () => {
  assert.equal(scoreToBeat(0, 50), 50);
  assert.equal(scoreToBeat(49, 50), 50);
  assert.equal(scoreToBeat(57, 50), 58);
});

test("referrals needed for first place", () => {
  assert.equal(referralsToFirst(38, 3, 43), 6);
  assert.equal(referralsToFirst(43, 2, 43), 1);
  assert.equal(referralsToFirst(43, 1, 43), 0);
});

test("minimum must be a whole number from 50 to 100", () => {
  assert.deepEqual([49, 50, 100, 101, 50.5].map(isValidMinimum), [false, true, true, false, false]);
});

test("the week starts Monday 00:00 IST", () => {
  const monday = Date.parse("2026-12-28T00:00:00+05:30");
  assert.equal(startOfWeekIST(monday), monday);
  assert.equal(startOfWeekIST(monday - 1), monday - 7 * 86400000);
  assert.equal(startOfWeekIST(Date.parse("2027-01-03T23:59:59+05:30")), monday);
});

test("names show as first name and last initial", () => {
  assert.equal(publicName("Asha Rani Verma"), "Asha V.");
  assert.equal(publicName("Asha"), "Asha");
});
