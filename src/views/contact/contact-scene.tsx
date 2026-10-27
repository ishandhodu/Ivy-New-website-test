"use client";

import { animated, useInView, useSpring } from "@react-spring/web";
import { useEffect, useState } from "react";

import { Handle } from "@/components/animation/springs/handle";
import { StudioDesk } from "@/components/3d/lazy";
import { contactContent } from "@/data/content/contact";
import { useMotionOff } from "@/hooks/animation/use-motion-off";

const hud = contactContent.studio;
const TICKER_MS = 2600;
const PILL =
  "pointer-events-none absolute z-[3] inline-flex items-center gap-[0.5rem] rounded-[0.625rem] border border-glass-border bg-studio-hud px-[0.7rem] py-[0.45rem] font-mono text-[0.625rem] uppercase leading-none tracking-[0.08em] text-paper/80 backdrop-blur-md";

/**
 * The contact page's 3D plate — the "Studio Scene": a developer typing at a
 * desk, framed by four HUD readouts (live pulse, URL bar, a "shipping now"
 * ticker, a pointer nudge). Renders only while on screen; every HUD motion is
 * a spring, and the loops stop under reduced motion.
 */
export const ContactScene = ({ className = "" }: { className?: string }) => {
  const [ref, inView] = useInView({ rootMargin: "10% 0px" });
  const still = useMotionOff();
  const live = inView && !still;
  const [touched, setTouched] = useState(false);
  const [phrase, setPhrase] = useState(0);

  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => setPhrase((i) => (i + 1) % hud.phrases.length), TICKER_MS);
    return () => window.clearInterval(id);
  }, [live]);

  const pulse = useSpring({
    from: { opacity: 1, scale: 1 },
    to: live ? [{ opacity: 0.55, scale: 0.78 }, { opacity: 1, scale: 1 }] : { opacity: 1, scale: 1 },
    loop: live,
    config: { tension: 60, friction: 14 },
  });
  const cursor = useSpring({
    from: { opacity: 1 },
    to: live ? [{ opacity: 0, delay: 500 }, { opacity: 1, delay: 500 }] : { opacity: 1 },
    loop: live,
    config: { tension: 900, friction: 50 },
  });
  const nudge = useSpring({ opacity: touched ? 0.35 : 1 });

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`relative cursor-crosshair select-none overflow-hidden rounded-panel border border-glass-border bg-[image:var(--studio-backdrop)] ${className}`}
    >
      <div className="studio-floor pointer-events-none absolute -inset-x-[20%] -bottom-[10%] z-[1] h-[55%] opacity-55" />
      <StudioDesk className="absolute inset-0 z-[2]" active={inView} onPointer={touched ? undefined : () => setTouched(true)} />

      <div className={`${PILL} left-[1.125rem] top-[1.125rem] border-studio-amber-line`}>
        <animated.span style={pulse} className="size-[0.375rem] rounded-full bg-studio-amber shadow-[0_0_0.5rem_var(--studio-amber-glow)]" />
        <span className="text-[0.6rem] tracking-[0.18em]">{hud.live}</span>
      </div>

      <div className={`${PILL} right-[1.125rem] top-[1.125rem] max-sm:hidden`}>
        <span className="inline-flex items-center gap-[0.25rem]">
          <i className="inline-block size-[0.375rem] rounded-full bg-studio-dot-red" />
          <i className="inline-block size-[0.375rem] rounded-full bg-studio-dot-amber" />
          <i className="inline-block size-[0.375rem] rounded-full bg-studio-dot-green" />
        </span>
        <span className="ml-[0.25rem] border-l border-glass-border pl-[0.5rem] normal-case tracking-[0.04em]">
          <span className="text-ink-subtle">https://</span>
          {hud.url}
        </span>
      </div>

      <div className={`${PILL} bottom-[1.125rem] left-[1.125rem] flex-col !items-start gap-[0.25rem] px-[0.75rem] py-[0.55rem]`}>
        <span className="text-[0.56rem] tracking-[0.18em] text-ink-subtle">{hud.statLabel}</span>
        <span className="inline-flex items-center gap-[0.25rem] text-[0.72rem] normal-case tracking-[0.02em]">
          <Handle className="min-w-[8.25rem] text-studio-amber tabular-nums">{hud.phrases[phrase]}</Handle>
          <animated.span style={cursor} className="h-[0.75rem] w-[0.45rem] translate-y-px bg-studio-amber" />
        </span>
      </div>

      <animated.div style={nudge} className={`${PILL} bottom-[1.125rem] right-[1.125rem] max-sm:hidden`}>
        <svg viewBox="0 0 24 24" className="size-[0.8rem] text-studio-amber" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
        <span className="text-[0.6rem] tracking-[0.16em] text-ink-muted">{hud.nudge}</span>
      </animated.div>
    </div>
  );
};
