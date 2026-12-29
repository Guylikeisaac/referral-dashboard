import type { NextConfig } from "next";

// Sample data must never reach real users, so production builds fail if it is on.
// ALLOW_SAMPLE_BUILD is for local or preview demos and is ignored on Vercel production.
if (
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PUBLIC_USE_MOCK === "true" &&
  (process.env.VERCEL_ENV === "production" || process.env.ALLOW_SAMPLE_BUILD !== "true")
) {
  throw new Error("NEXT_PUBLIC_USE_MOCK is on. Turn sample data off for production builds.");
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
