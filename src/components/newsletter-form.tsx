"use client";

import React from "react";
import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// TODO: save the email. There is no newsletter backend yet (no Sanity type,
// no mailing-list service), so subscribe() only validates for now.
async function subscribe(email: string): Promise<void> {
  void email;
}

const NewsletterForm = () => {
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<
    "idle" | "sending" | "done" | "error"
  >("idle");
  const [message, setMessage] = React.useState("");
  const messageId = React.useId();

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim();

    if (!EMAIL.test(value)) {
      setStatus("error");
      setMessage("Enter a valid email address.");
      return;
    }

    setStatus("sending");
    try {
      await subscribe(value);
      setStatus("done");
      setMessage("You're subscribed. Watch your inbox for offers.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Please try again.");
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="w-full">
      <div
        className={cn(
          "flex items-center gap-1.5 rounded-brand-pill border bg-white/5 p-1.5 transition-colors focus-within:border-brand-light",
          status === "error" ? "border-red-400/70" : "border-white/15",
        )}
      >
        <label htmlFor={`${messageId}-email`} className="sr-only">
          Email address
        </label>
        <input
          id={`${messageId}-email`}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Enter your email address"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status !== "idle") setStatus("idle");
          }}
          aria-invalid={status === "error"}
          aria-describedby={message ? messageId : undefined}
          className="h-10 min-w-0 flex-1 bg-transparent px-4 text-[13px] text-white outline-none placeholder:text-white/45"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-brand-pill bg-brand px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 sm:px-5"
        >
          {status === "done" ?
            <Check className="h-4 w-4" aria-hidden />
          : <ArrowRight className="h-4 w-4 sm:hidden" aria-hidden />}
          <span className="hidden sm:inline">
            {status === "sending" ? "Subscribing…" : "Subscribe"}
          </span>
          <span className="sr-only sm:hidden">Subscribe</span>
        </button>
      </div>

      <p
        id={messageId}
        role="status"
        aria-live="polite"
        className={cn(
          "mt-2 min-h-[18px] pl-4 text-[12px]",
          status === "error" ? "text-red-300" : "text-emerald-300",
        )}
      >
        {status === "error" || status === "done" ? message : ""}
      </p>
    </form>
  );
};

export default NewsletterForm;
