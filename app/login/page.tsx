import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { Logo } from "@/components/ui";

export const metadata: Metadata = { title: "Log in or sign up | SyncUp" };

export default function LoginPage() {
  return (
    <main id="main" tabIndex={-1} className="outline-none mx-auto flex max-w-md flex-col gap-8 px-4 py-10">
      <Logo />
      <Suspense fallback={<div className="card skeleton h-80" />}>
        <AuthForm />
      </Suspense>
    </main>
  );
}
