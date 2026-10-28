/**
 * Contact view (`/contact`). GetLayers composition `artist-hero`, mirrored: a
 * tall 3D plate (the "Pixel Glass" scene) faces a copy column — eyebrow →
 * one `<h1>` → lede → the form → a three-cell fact ledger. Then the founders,
 * then the footer slab. Server Component; the scene, form and founder clips
 * are client leaves.
 */
import type { Metadata } from "next";

import { Appear } from "@/components/ui/appear";
import { TextReveal } from "@/components/ui/text-reveal";
import { contactContent } from "@/data/content/contact";
import { contactLinks, founders } from "@/data/content/site-links";
import { SubPageLayout } from "@/layouts/sub-page-layout";
import { generateMetadata } from "@/utils/seo/generate-page-metadata";
import { ContactForm } from "@/views/contact/contact-form";
import { ContactScene } from "@/views/contact/contact-scene";
import { FoundersStrip } from "@/views/contact/founders-strip";

export const contactMetadata: Metadata = generateMetadata({
  title: "Contact",
  description: `${contactContent.heading} ${contactContent.lede}`,
  url: "/contact",
});

const c = contactContent;

export const ContactView = () => (
  <SubPageLayout
    footer={{ heading: "Rather talk it through?", headingFaded: "Book a 30-minute call.", cta: { label: c.bookingLabel, href: contactLinks.booking } }}
  >
    <section aria-labelledby="contact-heading" className="mx-auto grid min-h-lvh w-full max-w-[90rem] grid-cols-12 gap-[2.5rem] px-[2.5rem] pb-[5rem] pt-[7.5rem] max-md:grid-cols-1 max-sm:px-[1.25rem] max-sm:pt-[6.5rem]">
      {/* The plate — sticky beside the (taller) form column on desktop. Phones
          order the column heading → plate → form → facts (the copy column is
          `contents` there), so the page opens on the heading, not the scene. */}
      <div className="col-span-5 max-md:col-span-1 max-sm:order-2">
        <ContactScene className="sticky top-[6.5rem] h-[calc(100lvh-9rem)] min-h-[32rem] max-md:relative max-md:top-auto max-md:h-[56vh] max-md:min-h-[22rem] max-sm:h-[42svh] max-sm:min-h-[16rem]" />
      </div>

      <div className="col-span-7 flex flex-col gap-[2.5rem] max-md:col-span-1 max-sm:contents">
        <header className="flex flex-col gap-[1.25rem] max-sm:order-1">
          <Appear delay={80} y={16} blur={8}>
            <p className="m-0 flex items-center gap-[0.75rem] text-[0.75rem] font-medium uppercase tracking-[0.18em] text-ink-subtle">
              <span aria-hidden="true" className="h-px w-[1.5rem] bg-accent" />
              {c.eyebrow}
            </p>
          </Appear>
          <h1 id="contact-heading" className="m-0 flex flex-col text-[clamp(2.75rem,5.4vw,5.75rem)] font-normal leading-[0.95] tracking-[-0.03em]">
            <TextReveal tag="span" className="block" delayIn={150}>{c.heading}</TextReveal>
            <TextReveal tag="span" className="block opacity-40" delayIn={320}>{c.headingFaded}</TextReveal>
          </h1>
          <Appear delay={420} y={16} blur={8}>
            <p className="m-0 max-w-[46ch] text-[1.125rem] leading-relaxed text-ink-muted">{c.lede}</p>
          </Appear>
        </header>

        <Appear delay={520} y={24} blur={10} gated className="max-sm:order-3">
          <ContactForm />
        </Appear>

        <dl className="m-0 grid grid-cols-3 gap-[1rem] border-t border-line pt-[1.5rem] max-sm:order-4 max-sm:grid-cols-1">
          {[
            { label: "Reply", value: "Inside 24 hours" },
            { label: "Studio", value: contactLinks.location },
            { label: "Team", value: "Two founders, no handoffs" },
          ].map((item) => (
            <div key={item.label} className="flex flex-col gap-[0.35rem]">
              <dt className="text-[0.75rem] uppercase tracking-[0.16em] text-ink-subtle">{item.label}</dt>
              <dd className="m-0 text-[1rem]">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>

    <FoundersStrip founders={founders} heading={c.foundersHeading} lede={c.foundersLede} />
  </SubPageLayout>
);
