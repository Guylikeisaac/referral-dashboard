const IST = "Asia/Kolkata";

/** "10 Jan 2027, 12:00 am IST" */
export const formatIST = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: IST }).format(new Date(iso)) + " IST";

export const plural = (n: number, word: string) => n + " " + word + (n === 1 ? "" : "s");

/** "Updated just now", "Updated 40s ago", "Updated 3m ago" */
export function updatedLabel(iso: string, now: number | null): string {
  const seconds = now === null ? 0 : Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
  if (seconds < 10) return "Updated just now";
  return seconds < 60 ? "Updated " + seconds + "s ago" : "Updated " + Math.floor(seconds / 60) + "m ago";
}
