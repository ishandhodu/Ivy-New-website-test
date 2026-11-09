import Image from "next/image";
import Link from "next/link";

import { PillLink } from "@/components/ui/pill-link";
import { servicePages } from "@/data/content/service-pages";
import { services } from "@/data/content/services";
import { companyLinks, contactLinks, footerLinks, founders, type NavLink } from "@/data/content/site-links";
import { NEON_MARK } from "@/lib/brand";
import { siteConfig } from "@/lib/site";

export interface SiteFooterProps {
  /** Closing heading — two lines, the second faded like every heading on the site. */
  heading: string;
  headingFaded: string;
  cta: NavLink;
}

/**
 * Sub-page footer — GetLayers composition `lumora-footer`: an inverted slab
 * (paper on the black page) with rounded top corners in three ruled tiers — a
 * baseline-aligned CTA row, a five-column bank (brand + tagline, pages,
 * services, contact, elsewhere), a legal bar — over an enormous IVY DEVS wordmark cropped by the
 * bottom edge, bookending the page. Server-rendered; the only client leaf is
 * the CTA's spring hover.
 */
export const SiteFooter = ({ heading, headingFaded, cta }: SiteFooterProps) => {
  const year = new Date().getFullYear();
  const columns: { title: string; links: (NavLink & { external?: boolean })[] }[] = [
    { title: "Pages", links: [{ label: "Home", href: "/" }, ...footerLinks.filter((l) => l.href !== "/privacy-policy"), ...companyLinks] },
    {
      // Every service detail page, linked from every sub-page (ADR-0048).
      title: "Services",
      links: servicePages.map((p) => ({ label: services.find((s) => s.id === p.serviceId)?.title ?? p.heading, href: `/services/${p.slug}` })),
    },
    {
      title: "Talk to us",
      links: [
        ...founders.map((f) => ({ label: f.email, href: `mailto:${f.email}` })),
        { label: "Book a 30-min call", href: contactLinks.booking, external: true },
      ],
    },
    { title: "Elsewhere", links: [{ label: "LinkedIn", href: contactLinks.linkedin, external: true }] },
  ];

  return (
    <footer className="relative overflow-hidden rounded-t-[2.5rem] bg-paper text-ink">
      <div className="relative z-[1] mx-auto flex w-full max-w-[90rem] flex-col px-[2.5rem] pt-[5rem] max-sm:px-[1.25rem] max-sm:pt-[3.5rem]">
        {/* Tier 1 — the closing line + one pill. */}
        <div className="flex items-end justify-between gap-[2rem] border-b border-black/10 pb-[3.5rem] max-md:flex-col max-md:items-start max-sm:gap-[1.5rem] max-sm:pb-[2.5rem]">
          <h2 className="m-0 flex max-w-[16ch] flex-col text-[clamp(2.5rem,5vw,5.5rem)] font-normal leading-[0.95] tracking-[-0.03em]">
            <span>{heading}</span>
            <span className="opacity-40">{headingFaded}</span>
          </h2>
          <PillLink
            href={cta.href}
            external={cta.href.startsWith("http")}
            variant="ink"
            className="shrink-0 px-[2rem] py-[1.1rem] text-[1.0625rem]"
          >
            {cta.label}
          </PillLink>
        </div>

        {/* Tier 2 — brand + three link columns. */}
        <div className="grid grid-cols-5 gap-[2rem] border-b border-black/10 py-[3rem] max-lg:grid-cols-3 max-md:grid-cols-2 max-sm:gap-x-[1rem] max-sm:gap-y-[1.75rem] max-sm:py-[2.25rem]">
          <div className="flex flex-col gap-[1rem] max-sm:col-span-2 max-sm:gap-[0.75rem]">
            <Link href="/" className="flex items-center gap-[0.75rem] text-[1.25rem] font-medium">
              <span aria-hidden="true" className="flex size-[2.25rem] items-center justify-center rounded-btn bg-nav-cta">
                <Image src={NEON_MARK} alt="" width={26} height={26} />
              </span>
              {siteConfig.name}
            </Link>
            <p className="m-0 max-w-[24ch] text-[0.9375rem] leading-relaxed text-black/60">
              Websites, AI agents and automations from two founders in {contactLinks.location}.
            </p>
          </div>
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-[0.875rem]">
              <h3 className="m-0 text-[0.75rem] font-medium uppercase tracking-[0.16em] text-black/50">{col.title}</h3>
              <ul className="m-0 flex list-none flex-col gap-[0.5rem] p-0">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="text-[0.9375rem] underline-offset-4 hover:underline focus-visible:underline max-sm:break-all max-sm:text-[0.875rem]"
                    >
                      {link.label}
                      {link.external && <span className="sr-only"> (opens in a new tab)</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Tier 3 — legal bar. */}
        <div className="flex flex-wrap items-center justify-between gap-[1rem] py-[1.75rem] text-[0.8125rem] text-black/55">
          <p className="m-0">
            © {year} {siteConfig.legalName} · {contactLinks.location}
          </p>
          <Link href="/privacy-policy" className="underline-offset-4 hover:underline focus-visible:underline">
            Privacy policy
          </Link>
        </div>
      </div>

      {/* The wordmark — a texture, not a heading: cropped by the slab's bottom. */}
      <p
        aria-hidden="true"
        className="pointer-events-none m-0 -mb-[0.22em] select-none whitespace-nowrap text-center text-[17.5vw] font-bold leading-[0.8] tracking-[-0.04em] text-black/[0.06]"
      >
        IVY DEVS
      </p>
    </footer>
  );
};
