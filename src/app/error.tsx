"use client";

import { useEffect } from "react";

/**
 * Route-segment error boundary. Must be a Client Component. Catches render and
 * data errors in this segment and offers a recovery action via `reset()`.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface the error for logging/monitoring (kept by removeConsole's exclude).
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-lvh flex-col items-center justify-center gap-6 bg-background px-6 text-center text-foreground">
      <h1 className="text-[clamp(2rem,5vw,3.5rem)] font-normal leading-[1] tracking-[-0.03em]">Something went wrong</h1>
      <p className="max-w-[28rem] text-foreground/70">That one is on us. Try again, or email viraj@ivy-dev.com if it keeps happening.</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-btn bg-paper px-6 py-3 text-ink"
      >
        Try again
      </button>
    </main>
  );
}
