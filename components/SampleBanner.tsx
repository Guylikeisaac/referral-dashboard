"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { USE_MOCK } from "@/lib/config";
import { getScenario, SCENARIOS, setScenario, type Scenario } from "@/lib/mock/scenarios";

/** Shown on every page while USE_MOCK is on. The menu previews each page state. */
export function SampleBanner() {
  const scenario = useSyncExternalStore<Scenario>(() => () => {}, getScenario, () => "live");
  if (!USE_MOCK) return null;
  return (
    <aside aria-label="Sample data" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-amber-300 px-4 py-1 text-sm text-black">
      <p><strong>Sample data.</strong> These people and numbers are made up.</p>
      <label className="flex min-h-11 items-center gap-2">
        Preview
        <select
          value={scenario}
          onChange={(e) => setScenario(e.target.value as Scenario)}
          className="min-h-9 max-w-52 rounded border border-black bg-white px-2 text-black focus-visible:outline-black"
        >
          {Object.entries(SCENARIOS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <Link href="/admin" className="inline-flex min-h-11 items-center underline focus-visible:outline-black">Admin panel</Link>
    </aside>
  );
}
