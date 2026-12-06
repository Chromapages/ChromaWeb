"use client";

import Image from "next/image";
import Link from "next/link";
import {useRouter, useSearchParams} from "next/navigation";
import React, {Suspense, useState} from "react";

import {PortalButton} from "@/components/portal/PortalButton";

function ResetPasswordForm() {
  const mode = useSearchParams().get("mode");
  const router = useRouter();
  const isUpdate = mode === "update";
  const isCode = mode === "code";
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/recovery", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(isUpdate ? {password} : isCode ? {email: email.trim(), code} : {email: email.trim()}),
      });
      const result = (await response.json()) as {error?: string};
      if (!response.ok) {
        setError(result.error ?? "Password recovery failed.");
        return;
      }
      if (isCode) {
        setCode("");
        router.replace("/reset-password?mode=update");
        return;
      }
      setPassword("");
      setIsSubmitted(true);
    } catch {
      setError("Password recovery failed. Try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-canvas">
      <div className="w-full max-w-md bg-canvas border border-ink/15 rounded-2xl shadow-xl p-6 sm:p-8">
        <div className="text-center mb-6">
          <Link className="inline-block focus-visible:outline-2 focus-visible:outline-teal" href="/">
            <Image
              alt="Chromapages"
              className="h-7 w-auto mx-auto"
              height={28}
              priority
              src="/brand/chromapages-logo.svg"
              width={140}
            />
          </Link>
          <h1 className="mt-4 font-display text-xl font-bold text-ink">
            Reset Your Password
          </h1>
          <p className="mt-1 text-xs text-ink/65">
            {isUpdate ? "Choose a new password" : isCode ? "Enter the code from your setup email" : "Enter your email to receive password reset instructions"}
          </p>
        </div>

        {isSubmitted ? (
          <div className="space-y-4 text-center">
            <div className="p-4 bg-green-50 border border-green-200 rounded-xl text-xs text-green-900 leading-relaxed">
              {isUpdate
                ? "Your password has been updated. Sign in again."
                : "If an account exists, you’ll receive password setup instructions."}
            </div>
            <Link
              className="inline-block text-sm font-semibold text-teal hover:underline focus-visible:outline-2 focus-visible:outline-teal"
              href={isUpdate ? "/login" : "/reset-password?mode=code"}
            >
              {isUpdate ? "Return to Sign In" : "Enter recovery code"}
            </Link>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={handleSubmit}>
            {mode === "expired" ? <p role="status" className="text-xs text-ink/70">That link could not be verified. Request a new link.</p> : null}
            {isUpdate ? <div>
              <label className="block text-xs font-semibold text-ink mb-1" htmlFor="reset-password">New Password</label>
              <input
                autoComplete="new-password"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-ink/20 bg-white"
                id="reset-password"
                minLength={8}
                maxLength={256}
                onChange={(e) => setPassword(e.target.value)}
                required
                type="password"
                value={password}
              />
            </div> : <div>
              <label className="block text-xs font-semibold text-ink mb-1" htmlFor="reset-email">
                Account Email
              </label>
              <input
                autoComplete="email"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-ink/20 bg-white text-ink placeholder:text-ink/40 focus:border-teal focus:ring-1 focus:ring-teal focus-visible:outline-hidden"
                id="reset-email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
                type="email"
                value={email}
              />
            </div>}

            {isCode ? (
              <div>
                <label className="block text-xs font-semibold text-ink mb-1" htmlFor="reset-code">Recovery code</label>
                <input
                  autoComplete="one-time-code"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-ink/20 bg-white"
                  id="reset-code"
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(event) => setCode(event.target.value)}
                  pattern="[0-9]{6,10}"
                  required
                  value={code}
                />
              </div>
            ) : null}
            {error ? <p role="alert" className="text-xs text-red-700">{error}</p> : null}

            <PortalButton
              className="w-full"
              disabled={isLoading}
              isLoading={isLoading}
              size="md"
              type="submit"
              variant="primary"
            >
              {isUpdate ? "Update Password" : isCode ? "Verify Code" : "Send Reset Instructions"}
            </PortalButton>

            <div className="text-center pt-2">
              <Link
                className="text-xs text-ink/60 hover:text-ink hover:underline focus-visible:outline-1 focus-visible:outline-teal"
                href="/login"
              >
                Remember your password? Sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<p>Loading password recovery…</p>}><ResetPasswordForm /></Suspense>;
}
