import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SampleBanner } from "@/components/SampleBanner";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Refer friends. Win Apple AirPods. | SyncUp",
  description: "Invite friends to SyncUp. The qualified person with the most verified referrals wins a pair of Apple AirPods.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-dvh font-sans antialiased">
        <a href="#main" className="btn btn-primary fixed top-3 left-3 z-50 -translate-y-24 focus:translate-y-0">Skip to main content</a>
        <SampleBanner />
        {children}
      </body>
    </html>
  );
}
