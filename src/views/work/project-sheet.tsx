"use client";

import { animated, useSpringValue } from "@react-spring/web";
import Image from "next/image";
import { useCallback, useEffect, useId, useRef, type MouseEvent, type SyntheticEvent } from "react";

import { IconArrow } from "@/components/ui/icon-arrow";
import { PillLink } from "@/components/ui/pill-link";
import { caseStudyBySlug } from "@/data/content/case-studies";
import { categoryLabels, type Project } from "@/data/content/projects";
import { useScroll } from "@/hooks/smooth-scroll/use-scroll";
import { fadeMask } from "@/utils/animation/fade-mask";

export const pad2 = (value: number) => String(value).padStart(2, "0");

export interface ProjectSheetProps {
  /** The project to show; `null` keeps the sheet shut. */
  project: Project | null;
  /** Its position in the set, for the `07 / 20` index. */
  index: number;
  count: number;
  /** The exit has finished — the parent can clear `project`. */
  onClose: () => void;
}

const SHEET_SPRING = { tension: 280, friction: 28 };

/**
 * One project, opened from the `/work` wall or its chips: a native modal
 * `<dialog>` (focus trap, Esc, inert page for free) holding the screenshot,
 * what the build is, how long it took, and the live link. Entrance and exit
 * are one spring; the panel's fade is drawn as a mask (`fadeMask`) so an a11y
 * pass never samples its text mid-fade. Esc, the backdrop and the close button
 * all play the exit before the dialog closes. Page scroll is held while open.
 */
export const ProjectSheet = ({ project, index, count, onClose }: ProjectSheetProps) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const a = useSpringValue(0, { config: SHEET_SPRING });
  const stopScroll = useScroll((s) => s.stop);
  const startScroll = useScroll((s) => s.start);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !project) return;
    if (!dialog.open) dialog.showModal();
    stopScroll();
    void a.start(1);
  }, [project, a, stopScroll]);

  useEffect(
    () => () => {
      a.stop();
    },
    [a],
  );

  const requestClose = useCallback(() => {
    void a.start(0).then(() => {
      dialogRef.current?.close();
      startScroll();
      onClose();
    });
  }, [a, onClose, startScroll]);

  const onCancel = (e: SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault();
    requestClose();
  };

  // The dialog fills the viewport; a click that lands on it (not the panel) is the backdrop.
  const onBackdrop = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) requestClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={onCancel}
      onClick={onBackdrop}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none items-center justify-center border-0 bg-transparent p-[1.25rem] text-paper open:flex backdrop:bg-transparent"
    >
      <animated.div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-black/75 backdrop-blur-sm"
        style={{ opacity: a }}
      />
      {project && (
        <animated.article
          data-lenis-prevent
          className="relative grid max-h-[88dvh] w-[min(64rem,100%)] overflow-y-auto rounded-panel bg-surface shadow-2xl shadow-black/60 ring-1 ring-line md:grid-cols-[1.4fr_1fr]"
          style={{
            maskImage: a.to(fadeMask),
            WebkitMaskImage: a.to(fadeMask),
            transform: a.to((v) => `translateY(${(1 - v) * 1.5}rem) scale(${0.97 + 0.03 * v})`),
          }}
        >
          <div className="relative aspect-[16/10] w-full md:aspect-auto md:min-h-[26rem]">
            <Image
              src={project.image}
              alt={`${project.name} website`}
              fill
              sizes="(max-width: 768px) 92vw, 38rem"
              className="object-cover object-top"
            />
          </div>

          <div className="flex flex-col gap-[1rem] p-[2rem] max-sm:p-[1.5rem]">
            <p className="m-0 flex items-center justify-between gap-[1rem] text-[0.75rem] md:pr-[3rem] font-medium uppercase tracking-[0.18em] text-ink-muted tabular-nums">
              <span>
                {pad2(index + 1)} / {pad2(count)}
              </span>
              <span className="rounded-full bg-accent-soft px-[0.75em] py-[0.35em] text-paper ring-1 ring-accent/40">
                {categoryLabels[project.category]}
              </span>
            </p>
            <h3 id={titleId} className="m-0 text-[clamp(2rem,3.2vw,3rem)] font-normal leading-[1] tracking-[-0.02em]">
              {project.name}
            </h3>
            <p className="m-0 text-[1.0625rem] text-paper/85">{project.tag}</p>
            {project.summary && <p className="m-0 text-[0.9375rem] leading-relaxed text-ink-muted">{project.summary}</p>}
            <p className="m-0 flex flex-wrap gap-x-[0.5em] text-[0.875rem] text-ink-muted">
              <span>Built in {project.days} days</span>
              <span aria-hidden="true">·</span>
              <span>{project.stack}</span>
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-[1rem] pt-[1rem]">
              {project.offline ? (
                // The live site is down — no dead link (see projects.ts).
                <span className="inline-flex rounded-btn border border-line px-[1.25rem] py-[0.85rem] text-[0.9375rem] leading-none text-ink-muted">
                  Site offline
                </span>
              ) : (
                <PillLink href={project.url} external variant="paper" className="gap-[0.5rem] px-[1.5rem] py-[0.9rem] text-[0.9375rem] font-medium">
                  <span className="inline-flex items-center gap-[0.5rem]">
                    Visit site
                    <IconArrow className="size-[1em]" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </span>
                </PillLink>
              )}
              {caseStudyBySlug(project.slug) && (
                <PillLink href={`/work/${project.slug}`} variant="ghost" className="px-[1.5rem] py-[0.9rem] text-[0.9375rem] font-medium">
                  Read the case study
                </PillLink>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={requestClose}
            aria-label="Close project"
            className="absolute right-[1rem] top-[1rem] flex size-[2.5rem] items-center justify-center rounded-full bg-black/55 text-paper ring-1 ring-white/20 backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </animated.article>
      )}
    </dialog>
  );
};
