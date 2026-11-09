import Link from "next/link";

import { JsonLd } from "@/components/common/json-ld";
import { getBreadcrumbStructuredData, type Crumb } from "@/utils/seo/structured-data";

export interface BreadcrumbsProps {
  /** Home first, the current page last. */
  crumbs: readonly Crumb[];
  className?: string;
}

/**
 * Visible breadcrumb trail + its `BreadcrumbList` JSON-LD — the pairing
 * `html-semantics.md` asks for (`<nav aria-label="Breadcrumb">` + `<ol>`). The
 * last crumb is the current page: plain text with `aria-current`.
 */
export const Breadcrumbs = ({ crumbs, className = "" }: BreadcrumbsProps) => (
  <nav aria-label="Breadcrumb" className={className}>
    <JsonLd data={getBreadcrumbStructuredData(crumbs)} />
    <ol className="m-0 flex list-none flex-wrap items-center gap-x-[0.5rem] gap-y-[0.25rem] p-0 text-[0.8125rem] text-ink-muted">
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
        return (
          <li key={c.path} className="flex items-center gap-[0.5rem]">
            {last ? (
              <span aria-current="page" className="text-paper">{c.name}</span>
            ) : (
              <>
                <Link href={c.path} className="underline-offset-4 hover:underline focus-visible:underline">
                  {c.name}
                </Link>
                <span aria-hidden="true">/</span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  </nav>
);
