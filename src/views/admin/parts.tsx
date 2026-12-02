import type { ReactNode } from "react";

import { Rise } from "@/components/admin/motion";
import { H2, LABEL, PANEL, PANEL_HERO } from "@/components/admin/styles";

/** A page's title row: the page's single `<h1>`, an optional line and actions. */
export const PageHeader = ({
  title,
  lede,
  actions,
  aside,
}: {
  title: ReactNode;
  lede?: ReactNode;
  actions?: ReactNode;
  /** Decoration beside the title (the Today orb). */
  aside?: ReactNode;
}) => (
  <Rise>
    <header className="mb-[1.5rem] flex flex-wrap items-end justify-between gap-[1rem]">
      <div className="flex min-w-0 items-center gap-[1.1rem]">
        {aside}
        <div className="flex min-w-0 flex-col gap-[0.35rem]">
          <h1 className="text-[1.75rem] font-medium leading-[1.1] tracking-[-0.015em] text-desk-ink lg:text-[2.25rem]">{title}</h1>
          {lede ? <p className="text-[0.875rem] text-desk-muted">{lede}</p> : null}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-[0.5rem]">{actions}</div> : null}
    </header>
  </Rise>
);

/** A titled glass panel. */
export const Panel = ({
  title,
  label,
  actions,
  children,
  className = "",
  order = 1,
  hero,
}: {
  title?: string;
  label?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Entrance stagger step (0 = with the page title). */
  order?: number;
  /** The page's one deeper, glowing panel. */
  hero?: boolean;
}) => (
  <Rise order={order} className={`min-w-0 ${className}`}>
    <section aria-label={title ?? label} className={`${hero ? PANEL_HERO : PANEL} flex h-full min-w-0 flex-col gap-[1rem] p-[1.1rem] lg:p-[1.35rem]`}>
      {title || label || actions ? (
        <div className="flex items-center justify-between gap-[0.75rem]">
          {title ? (
            <h2 className={`${H2} flex items-center gap-[0.55rem]`}>
              <span aria-hidden className="size-[0.35rem] rounded-full bg-desk-ivy shadow-desk-glow" />
              {title}
            </h2>
          ) : label ? (
            <p className={LABEL}>{label}</p>
          ) : (
            <span />
          )}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  </Rise>
);

/** A quiet "nothing here yet" line. */
export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-desk-sm border border-dashed border-desk-line px-[1rem] py-[1.25rem] text-center text-[0.8125rem] text-desk-subtle">
    {children}
  </p>
);

/** Shown on any desk page while `DATABASE_URL` is unset. */
export const NotConnected = () => (
  <>
    <PageHeader title="Database not connected" lede="The desk is signed in, but it has nowhere to store leads yet." />
    <Panel title="Connect Neon Postgres (free plan is enough)">
      <ol className="flex list-decimal flex-col gap-[0.6rem] pl-[1.25rem] text-[0.875rem] text-desk-muted">
        <li>
          In your own Terminal, in the project: <code className="text-desk-ink">vercel integration add neon</code> — accept
          the terms and connect it to this project for all environments.
        </li>
        <li>
          That sets <code className="text-desk-ink">DATABASE_URL</code> in Vercel. Pull it locally with{" "}
          <code className="text-desk-ink">vercel env pull .env.local</code>.
        </li>
        <li>
          Create the tables: <code className="text-desk-ink">yarn db:migrate</code>.
        </li>
        <li>Redeploy (or restart the dev server). New inquiries are stored from then on.</li>
      </ol>
    </Panel>
  </>
);
