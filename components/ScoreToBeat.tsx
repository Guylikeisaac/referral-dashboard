import { LiveNumber } from "./ui";

/** The higher of the minimum and (leader + 1), calculated by the server. Just a number. */
export function ScoreToBeat({ score, min, wide }: { score: number | null; min: number | null; wide: boolean }) {
  return (
    <section
      aria-labelledby="score-title"
      className={"card flex justify-between gap-6 p-5 sm:p-8 " + (wide ? "items-center lg:col-span-3" : "items-center lg:flex-col lg:items-start")}
    >
      <div>
        <h2 id="score-title" className="text-2xl font-bold">Score to beat</h2>
        <p className="mt-2 text-muted">
          {score !== null && min !== null && score > min
            ? "One more than the current leader. It goes up when they do."
            : "The minimum needed to win. It goes up once someone reaches it."}
        </p>
      </div>
      <p className={"font-bold leading-none tracking-tighter text-white " + (wide ? "text-6xl sm:text-8xl" : "text-6xl sm:text-8xl lg:text-[9rem]")}>
        {score === null ? <span className="skeleton block h-16 w-20" /> : <LiveNumber value={score} />}
      </p>
    </section>
  );
}
