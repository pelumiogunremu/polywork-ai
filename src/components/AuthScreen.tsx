"use client";

import React, { useState } from "react";
import { ArrowRight, Loader2, Lock, Mail, Sparkles } from "lucide-react";
import { ActivityStep } from "@/types/polywork";
import { AuthUser, DEMO_EMAIL } from "@/lib/store/auth-store";

interface AuthScreenProps {
  onSignedIn: (
    user: AuthUser,
    isNewUser: boolean,
    backendSteps: ActivityStep[]
  ) => void;
}

export function AuthScreen({ onSignedIn }: AuthScreenProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const submitEmail = async (targetEmail: string) => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Please enter a valid email address.");
        return;
      }
      onSignedIn(data.user, Boolean(data.isNewUser), data.activitySteps || []);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    submitEmail(email.trim());
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F8FB] px-4 py-12 text-[#171717]">
      <div className="w-full max-w-[440px] space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#DCE3ED] bg-white px-3 py-1 text-[11.5px] font-medium text-[#147A4B]">
            <Lock className="h-3 w-3" />
            Private Multi-Job Workspace
          </div>
          <h1 className="font-serif text-[34px] font-medium tracking-[-0.02em] text-[#171717]">
            PolyWork
          </h1>
          <p className="mt-1.5 text-[14px] text-[#64748B]">
            Sign in or create an account with just your email. Every job stays
            completely separate.
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE3ED] bg-white p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-[12.5px] font-medium text-[#334155]"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-[10px] border border-[#CBD5E1] bg-white py-2.5 pl-10 pr-3.5 text-[14px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#171717] focus:outline-none"
                />
              </div>
              <p className="mt-1.5 text-[12px] text-[#64748B]">
                New email? We’ll set up your first job desk right away.
                Returning email? Your saved jobs load automatically.
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-[#FECACA] bg-[#FEECEC] px-3 py-2 text-[12.5px] text-[#B91C1C]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#171717] px-4 text-[13.5px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Continue with Email
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E6ECF4]" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
              Or explore the 4-job demo
            </span>
            <div className="h-px flex-1 bg-[#E6ECF4]" />
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => submitEmail(DEMO_EMAIL)}
            className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-[10px] border border-[#CBD5E1] bg-white px-4 text-[13px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#6B3FC2]" />
            Sign in to 4-Job Demo ({DEMO_EMAIL})
          </button>
        </div>
      </div>
    </div>
  );
}
