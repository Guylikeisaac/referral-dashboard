import { MILESTONES, SOCIAL_LINKS } from "@/lib/config";
import { MIN_ALLOWED } from "@/lib/contest";
import { formatIST } from "@/lib/format";
import type { Contest } from "@/lib/types";
import { Icon } from "./icons";
import { Section } from "./ui";

/** A connected track: vertical on phones, horizontal on larger screens. */
export function Milestones({ contest, verifiedCount }: { contest: Contest | null; verifiedCount: number }) {
  const min = contest?.minReferrals ?? MIN_ALLOWED;
  const all = [...MILESTONES, { count: min, reward: "Qualifies you for the AirPods" }];
  return (
    <Section id="milestones" title="Milestones">
      <ol className="grid md:grid-cols-4">
        {all.map(({ count, reward }, i) => {
          const reached = verifiedCount >= count;
          const next = all[i + 1];
          return (
            <li key={count} className="relative flex gap-5 pb-8 last:pb-0 md:flex-col md:pr-6 md:pb-0">
              {next && (
                <span aria-hidden className={"absolute top-14 bottom-0 left-7 w-px md:top-7 md:right-0 md:bottom-auto md:left-14 md:h-px md:w-auto " + (verifiedCount >= next.count ? "bg-success" : "bg-[#525252]")} />
              )}
              <span className={"relative grid size-14 shrink-0 place-items-center rounded-full border text-xl font-bold tabular-nums " + (reached ? "border-success bg-success text-black" : "border-[#525252] bg-card text-white")}>
                {count}
              </span>
              <div className="self-center md:self-auto">
                <p className="font-medium text-white">{reward ?? "Reward to be announced"}</p>
                {reached
                  ? <p className="flex items-center gap-1 text-sm text-success"><Icon name="check" className="size-4" />Reached</p>
                  : <p className="text-sm text-muted">{count} verified referrals</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

const STEPS = [
  { icon: "share", title: "Share", text: "Send your personal link to friends who are looking for work." },
  { icon: "user", title: "Friend signs up", text: "They sign up with your link, verify their email with a code and complete their profile." },
  { icon: "climb", title: "Climb", text: "Each verified friend adds one to your count and moves you up the board." },
] as const;

export function HowItWorks() {
  return (
    <Section id="how" title="How it works">
      <ol className="card grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
        {STEPS.map((step) => (
          <li key={step.title} className="p-6 sm:p-8">
            <Icon name={step.icon} className="size-7 text-white" />
            <h3 className="mt-5 text-xl font-semibold">{step.title}</h3>
            <p className="mt-2">{step.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function Rules({ contest }: { contest: Contest | null }) {
  const min = contest?.minReferrals ?? MIN_ALLOWED;
  const faqs = [
    ["I'm #1 but have fewer than " + min + ". Do I win?", "Not yet. Your rank shows your place, but you need at least " + min + " verified referrals to win."],
    ["Does the first person to reach " + min + " win?", "No. Reaching " + min + " qualifies you. The qualified person with the most verified referrals when the contest ends wins."],
    ["What is the “Target to beat” row?", "It marks the " + min + " referrals needed to qualify. It isn't a person and can't win. Everyone else on the board is a real SyncUp user."],
    ["Why is a referral pending?", "Your friend has signed up but hasn't verified their email or completed their profile yet."],
    ["Why is a referral under review?", "We check signups that use disposable emails, or many signups from one device. They count only if approved."],
  ];
  return (
    <Section id="rules" title="Rules and FAQ">
      <div className="grid items-start gap-10 lg:grid-cols-2">
        <ul className="list-disc space-y-3 pl-5 marker:text-muted">
          <li>{contest ? "The contest runs from " + formatIST(contest.startsAt) + " to " + formatIST(contest.endsAt) + "." : "Contest dates appear here once loaded."}</li>
          <li>The prize is one pair of Apple AirPods.</li>
          <li>You need at least {min} verified referrals to qualify.</li>
          <li>The qualified person with the most verified referrals at the end wins. If there&apos;s a tie, whoever reached that count first wins.</li>
          <li><strong className="text-white">If nobody qualifies, no prize is given.</strong></li>
          <li>A referral counts when a friend uses your link, signs up, verifies their email with a code and completes their profile.</li>
          <li>Each email and phone number counts once. Existing users and referring yourself don&apos;t count.</li>
          <li>Bots, fake accounts and manually added referrals are not allowed.</li>
        </ul>
        <div className="divide-y divide-line border-y border-line">
          {faqs.map(([question, answer]) => (
            <details key={question}>
              <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-4 font-medium text-white">
                {question}<Icon name="chevron" className="size-5 text-muted" />
              </summary>
              <p className="pb-5">{answer}</p>
            </details>
          ))}
        </div>
      </div>
      <p className="mt-10 text-sm text-muted">Apple is not a participant in or sponsor of this promotion.</p>
    </Section>
  );
}

export function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-6 text-muted">
      <p>SyncUp</p>
      <ul className="flex gap-5">
        {SOCIAL_LINKS.map(({ label, href }) => (
          <li key={label}>
            {href
              ? <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center transition-colors hover:text-white">{label}</a>
              : <span className="inline-flex min-h-11 items-center">{label}</span>}
          </li>
        ))}
      </ul>
    </footer>
  );
}
