/** Everything you need to fill in lives here. Search for "FILL IN". */

/** Sample data. Off unless explicitly "true"; next.config.ts blocks it in production builds. */
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

export const LOGO_SRC = "/logo.png";
export const PRIZE_IMAGE_SRC = "/prize.png";

/** FILL IN: rewards. null shows "Reward to be announced". */
export const MILESTONES: { count: number; reward: string | null }[] = [
  { count: 5, reward: null },
  { count: 10, reward: null },
  { count: 25, reward: null },
];

/** FILL IN: full https:// URLs. A null link is shown as plain text. */
export const SOCIAL_LINKS: { label: string; href: string | null }[] = [
  { label: "Instagram", href: null },
  { label: "LinkedIn", href: null },
  { label: "WhatsApp", href: null },
];

/** FILL IN: where new users complete their SyncUp profile. */
export const PROFILE_URL: string | null = null;

/** The pre-written share message. It mentions the contest so friends know why they're being asked. */
export const shareMessage = (link: string) =>
  "I'm on SyncUp, a platform for finding jobs. Join with my link: " + link +
  " (I'm taking part in their referral contest, so your signup helps me too.)";
