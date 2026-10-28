import { Inview } from "@/components/animation/springs/in-view";
import type { AutomationGroup } from "@/data/content/services";

export interface AutomationCatalogProps {
  eyebrow: string;
  heading: string;
  groups: AutomationGroup[];
}

/**
 * The automations menu (from the Ivy Devs playbook) — a dense, ruled
 * four-column index after the two lighter sections above it (sparse → dense →
 * sparse rhythm). Each column reveals once on entry.
 */
export const AutomationCatalog = ({ eyebrow, heading, groups }: AutomationCatalogProps) => (
  <section aria-labelledby="automations-heading" className="mx-auto w-full max-w-[90rem] px-[2.5rem] py-[7rem] max-sm:px-[1.25rem] max-sm:py-[4.5rem]">
    <div className="grid grid-cols-12 gap-[2rem] border-b border-line pb-[3rem] max-md:grid-cols-1 max-sm:gap-[1rem] max-sm:pb-[2rem]">
      <p className="col-span-4 m-0 flex items-center gap-[0.75rem] text-[0.75rem] font-medium uppercase tracking-[0.18em] text-ink-subtle max-md:col-span-1">
        <span aria-hidden="true" className="h-px w-[1.5rem] bg-accent" />
        {eyebrow}
      </p>
      <h2 id="automations-heading" className="col-span-8 m-0 max-w-[22ch] text-[clamp(2rem,3.6vw,3.5rem)] font-normal leading-[1] tracking-[-0.03em] max-md:col-span-1">
        {heading}
      </h2>
    </div>
    <ul className="m-0 grid list-none grid-cols-4 gap-[2rem] p-0 pt-[3rem] max-md:grid-cols-2 max-sm:gap-x-[1rem] max-sm:gap-y-[2rem] max-sm:pt-[2rem]">
      {groups.map((group, i) => (
        <Inview
          key={group.title}
          tag="li"
          mode="once"
          from={{ opacity: 0, transform: "translateY(24px)" }}
          to={{ opacity: 1, transform: "translateY(0px)" }}
          delayIn={i * 90}
          className="flex flex-col gap-[1.25rem] max-sm:gap-[0.75rem]"
        >
          <h3 className="m-0 flex items-baseline gap-[0.75rem] text-[1.125rem] font-medium max-sm:gap-[0.5rem] max-sm:text-[1rem]">
            <span className="text-[0.75rem] tabular-nums text-accent">{String(i + 1).padStart(2, "0")}</span>
            {group.title}
          </h3>
          <ul className="m-0 flex list-none flex-col p-0">
            {group.items.map((item) => (
              <li key={item} className="border-t border-line py-[0.85rem] text-[0.9375rem] text-ink-muted max-sm:py-[0.6rem] max-sm:text-[0.8125rem] max-sm:leading-[1.35]">
                {item}
              </li>
            ))}
          </ul>
        </Inview>
      ))}
    </ul>
  </section>
);
