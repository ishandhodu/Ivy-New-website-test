import Link from "next/link";

/**
 * 404 page. Rendered for unmatched routes and `notFound()` calls; Next serves
 * it with a 404 status, so crawlers see a proper not-found response.
 */
export default function NotFound() {
  return (
    <main className="flex min-h-lvh flex-col items-center justify-center gap-6 bg-background px-6 text-center text-foreground">
      <p className="text-[0.875rem] uppercase tracking-[0.2em] text-foreground/60">404</p>
      <h1 className="text-[clamp(2.5rem,6vw,4.5rem)] font-normal leading-[0.95] tracking-[-0.03em]">
        This page wasn&apos;t built yet.
      </h1>
      <p className="max-w-[28rem] text-foreground/70">The link may be old, or the page moved. Everything we&apos;ve built lives on the work page.</p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Link href="/" className="rounded-btn bg-paper px-6 py-3 text-ink">Back to home</Link>
        <Link href="/work" className="rounded-btn border border-hairline px-6 py-3">See the work</Link>
      </div>
    </main>
  );
}
