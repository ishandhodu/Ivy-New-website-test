"use client";

import { useSpringValue } from "@react-spring/web";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { Handle } from "@/components/animation/springs/handle";
import { Hover } from "@/components/animation/springs/hover";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Project } from "@/data/content/projects";

import { ProjectSheet, pad2 } from "./project-sheet";
import { WorkWall } from "./work-wall";

export interface ProjectWallProps {
  projects: Project[];
  eyebrow: string;
  heading: string;
  headingFaded?: string;
  lede: string;
  /** Small-caps interaction hint, top-right of the stage. */
  hint: string;
}

/**
 * `/work` project wall — GetLayers composition `stride-works` (a full-bleed
 * dark stage, a display heading floating over it, an index / title / action
 * row across its foot) around the Image Motion "Endless Board" (`WorkWall`).
 *
 * The row names whichever build the pointer last rested on; "View project",
 * a click on a tile, or a chip opens it in the `ProjectSheet` dialog. The
 * chips under the stage list every build — the keyboard / screen-reader way
 * in, since the canvas is decorative. `/work#<slug>` opens a project directly
 * (the testimonials link that way).
 */
export const ProjectWall = ({ projects, eyebrow, heading, headingFaded, lede, hint }: ProjectWallProps) => {
  const headingId = useId();
  const [focus, setFocus] = useState(0);
  const [open, setOpen] = useState<number | null>(null);

  const onHover = useCallback((index: number) => setFocus(index), []);
  const onOpen = useCallback((index: number) => {
    setFocus(index);
    setOpen(index);
  }, []);
  const onClose = useCallback(() => {
    setOpen(null);
    // Drop a `#slug` deep link once its sheet is closed, so following it again re-opens it.
    if (window.location.hash) history.replaceState(history.state, "", window.location.pathname + window.location.search);
  }, []);

  // `/work#<slug>` (the testimonials' "See the build") opens that project.
  useEffect(() => {
    const openFromHash = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      const index = projects.findIndex((p) => p.slug === slug);
      if (index >= 0) onOpen(index);
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [projects, onOpen]);

  // The phone chip row scrolls sideways: glide the focused chip to its middle.
  // (A wrapped row — desktop — has nothing to scroll, so this is a no-op there.)
  const chipsRef = useRef<HTMLUListElement>(null);
  const chipGlide = useSpringValue(0, { config: { tension: 220, friction: 30 } });
  useEffect(() => {
    const row = chipsRef.current;
    const chip = row?.children[focus] as HTMLElement | undefined;
    if (!row || !chip || row.scrollWidth <= row.clientWidth) return;
    const max = row.scrollWidth - row.clientWidth;
    const to = Math.min(max, Math.max(0, chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2));
    chipGlide.set(row.scrollLeft);
    void chipGlide.start({
      to,
      onChange: () => {
        row.scrollLeft = chipGlide.get();
      },
    });
  }, [focus, chipGlide]);
  useEffect(
    () => () => {
      chipGlide.stop();
    },
    [chipGlide],
  );

  const current = projects[focus];

  return (
    <section aria-labelledby={headingId} className="relative">
      {/* Desktop: one full-bleed stage with the heading floating over it.
          Phone: the heading sits above a shorter stage — over a column of
          screenshots it wouldn't read. */}
      <div className="relative h-svh min-h-[36rem] overflow-hidden bg-background max-sm:flex max-sm:h-auto max-sm:min-h-0 max-sm:flex-col">
        <SectionHeading
          id={headingId}
          eyebrow={eyebrow}
          heading={heading}
          headingFaded={headingFaded}
          lede={lede}
          className="pointer-events-none absolute left-[2.5rem] top-[3rem] z-[2] max-w-[40rem] max-sm:static max-sm:px-[1.25rem] max-sm:pb-[1.5rem] max-sm:pt-[2.5rem]"
        />

        <div className="absolute inset-0 max-sm:relative max-sm:inset-auto max-sm:h-[60svh]">
          <WorkWall projects={projects} onHover={onHover} onOpen={onOpen} />

          {/* Scrims: the heading and the row read over any screenshot, and the
              board melts into the page at every edge so it never ends on a line. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[24rem] bg-linear-to-b from-background via-background/75 to-transparent max-sm:h-[5rem] max-sm:via-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[13rem] bg-linear-to-t from-background via-background/85 to-transparent max-sm:h-[7rem]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[6rem] bg-linear-to-r from-background to-transparent max-sm:w-[2rem]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-[6rem] bg-linear-to-l from-background to-transparent max-sm:w-[2rem]" />

          <p className="pointer-events-none absolute right-[2.5rem] top-[3.25rem] m-0 text-[0.6875rem] font-medium uppercase tracking-[0.3em] text-ink-muted max-md:hidden">
            {hint}
          </p>
          {/* Index / title / action — the `stride-works` mid-row, at the foot. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 grid grid-cols-[auto_1fr_auto] items-end gap-[2rem] px-[2.5rem] pb-[2rem] max-sm:grid-cols-[1fr_auto] max-sm:gap-[1rem] max-sm:px-[1.25rem] max-sm:pb-[1.25rem]">
            <p className="m-0 text-[clamp(2rem,3.4vw,3.25rem)] leading-none tracking-[-0.02em] tabular-nums max-sm:hidden">
              {pad2(focus + 1)}
              <span className="text-[0.4em] text-ink-muted"> / {pad2(projects.length)}</span>
            </p>
            <Handle
              from={{ opacity: 0, transform: "translateY(0.4rem)" }}
              to={{ opacity: 1, transform: "translateY(0rem)" }}
              config={{ tension: 320, friction: 30 }}
              className="flex min-w-0 flex-col gap-[0.35rem] text-center max-sm:text-left"
            >
              <p className="m-0 truncate text-[clamp(1.5rem,2.4vw,2.25rem)] leading-[1.05] tracking-[-0.02em]">{current.name}</p>
              <p className="m-0 truncate text-[0.9375rem] text-ink-muted">{current.tag}</p>
            </Handle>
            <button
              type="button"
              onClick={() => onOpen(focus)}
              className="pointer-events-auto relative isolate inline-flex items-center justify-center overflow-hidden rounded-btn bg-paper px-[1.5rem] py-[0.9rem] text-[0.9375rem] font-medium leading-none text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Hover
                tag="span"
                aria-hidden="true"
                from={{ opacity: 0 }}
                to={{ opacity: 0.12 }}
                config={{ tension: 300, friction: 28 }}
                className="absolute inset-0 -z-10 bg-black"
              />
              <span className="pointer-events-none">
                View project<span className="sr-only">: {current.name}</span>
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Phones: one swipeable row instead of ~10 wrapped rows — every chip
          stays (the accessible way in), the focused one glides into view. */}
      <nav aria-label="All projects" className="px-[2.5rem] pb-[2rem] pt-[1.5rem] max-sm:px-0 max-sm:pb-[1.5rem] max-sm:pt-[1.25rem]">
        <ul
          ref={chipsRef}
          className="m-0 flex list-none flex-wrap gap-[0.5rem] p-0 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-[1.25rem] max-sm:py-[0.25rem] scrollbar-none max-sm:[mask-image:linear-gradient(90deg,transparent,black_1.25rem,black_calc(100%-1.25rem),transparent)]"
        >
          {projects.map((p, i) => (
            <li key={p.slug} className="max-sm:shrink-0">
              <button
                type="button"
                onClick={() => onOpen(i)}
                className={`rounded-full border px-[1rem] py-[0.55rem] text-[0.875rem] leading-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-sm:whitespace-nowrap ${
                  i === focus ? "border-accent/70 bg-accent-soft text-paper" : "border-line text-ink-muted"
                }`}
              >
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <ProjectSheet project={open === null ? null : projects[open]} index={open ?? 0} count={projects.length} onClose={onClose} />
    </section>
  );
};
