/** Sample-data scenarios, so every page state can be seen without a backend. */
export const SCENARIOS = {
  live: "Live: nobody over the target yet",
  crossed: "Live: leader is over the target",
  early: "Live: you are #1 with 2",
  empty: "Live: no referrals yet",
  not_started: "Not started",
  ended_checking: "Ended: awaiting confirmation",
  ended_winner: "Ended: winner announced",
  ended_none: "Ended: nobody qualified",
  loading: "Loading",
  error: "Error",
} as const;
export type Scenario = keyof typeof SCENARIOS;

const KEY = "syncup-sample-scenario";

/** Browser only. Adding ?sample=early to the URL also works. */
export function getScenario(): Scenario {
  const fromUrl = new URLSearchParams(window.location.search).get("sample");
  const value = fromUrl ?? sessionStorage.getItem(KEY) ?? "live";
  return value in SCENARIOS ? (value as Scenario) : "live";
}

export function setScenario(scenario: Scenario) {
  sessionStorage.setItem(KEY, scenario);
  const url = new URL(window.location.href);
  url.searchParams.delete("sample");
  if (url.href === window.location.href) window.location.reload();
  else window.location.replace(url);
}
