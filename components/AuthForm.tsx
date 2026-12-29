"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { PROFILE_URL, USE_MOCK } from "@/lib/config";
import { requestEmailCode, signUp, verifyEmailCode } from "@/services/api";
import { REF_KEY } from "./ContestPage";

/** Login and signup by email code. TODO: BACKEND  see the login section of services/api.ts. */
export function AuthForm() {
  const router = useRouter();
  const signingUp = useSearchParams().get("mode") === "signup";
  const [step, setStep] = useState<"details" | "code" | "done">("details");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const sendDetails = (form: FormData) =>
    submit(async () => {
      if (signingUp) {
        await signUp({
          name: String(form.get("name")).trim(), email, phone: String(form.get("phone")).trim(),
          code: sessionStorage.getItem(REF_KEY),
        });
      } else {
        await requestEmailCode(email);
      }
      setStep("code");
    });

  const checkCode = (form: FormData) =>
    submit(async () => {
      await verifyEmailCode(email, String(form.get("code")).replace(/[ -]/g, ""));
      if (signingUp) return setStep("done");
      // Next keeps this page in memory, so reset it for the next visit.
      setStep("details");
      router.push("/");
    });

  if (step === "done") {
    return (
      <div className="card flex flex-col gap-4 p-6">
        <h1 className="text-2xl font-bold">Email verified</h1>
        <p>Complete your SyncUp profile so your signup counts for the friend who invited you.</p>
        {PROFILE_URL && <a href={PROFILE_URL} className="btn btn-primary">Complete your profile</a>}
        <Link href="/" className="btn" onClick={() => setStep("details")}>Go to the contest</Link>
      </div>
    );
  }

  return (
    <form
      className="card flex flex-col gap-5 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        if (step === "details") sendDetails(form);
        else checkCode(form);
      }}
    >
      <h1 className="text-2xl font-bold">{step === "code" ? "Enter your code" : signingUp ? "Sign up to join" : "Log in"}</h1>
      {step === "details" ? (
        <>
          {signingUp && <Field label="Full name" name="name" autoComplete="name" />}
          <Field key="email" label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          {signingUp && <Field label="Phone number" name="phone" type="tel" autoComplete="tel" />}
        </>
      ) : (
        <>
          <p>We sent a 6-digit code to {email}.</p>
          <Field key="code" label="6-digit code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{3}[ \-]?[0-9]{3}" maxLength={7} title="Enter the 6 digits from the email" autoFocus aria-invalid={error !== ""} aria-describedby="auth-error" />
        </>
      )}
      {USE_MOCK && <p className="text-sm text-amber-300">Sample mode: nothing is sent or saved. Any 6 digits work as the code.</p>}
      {error && <p id="auth-error" role="alert" className="text-danger">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Please wait…" : step === "code" ? "Verify" : "Send code"}</button>
      {step === "code"
        ? <button type="button" className="btn" onClick={() => { setStep("details"); setError(""); }}>Change email</button>
        : <Link href={signingUp ? "/login" : "/login?mode=signup"} className="inline-flex min-h-11 items-center justify-center underline">
            {signingUp ? "Already on SyncUp? Log in" : "New to SyncUp? Sign up"}
          </Link>}
    </form>
  );
}

function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-2 text-white">
      {label}
      <input required className="field" {...input} />
    </label>
  );
}
