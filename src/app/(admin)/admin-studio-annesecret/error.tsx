"use client";

import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function AdminStudioError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-lg px-4 py-16">
      <div className="flex flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-10 text-center shadow-brand-sm">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertCircle className="h-5 w-5" aria-hidden />
        </div>
        <h1 className="mt-4 text-lg font-bold text-ink-dark">
          Couldn&apos;t load Admin Studio
        </h1>
        <p className="mt-1.5 text-[13px] text-ink-light">
          {error.message || "Something went wrong while loading store data."}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-brand-pill bg-brand px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
            Try again
          </button>
          <Link
            href="/"
            className="rounded-brand-pill border border-line bg-white px-5 py-2.5 text-[13px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand"
          >
            Back to store
          </Link>
        </div>
      </div>
    </div>
  );
}
