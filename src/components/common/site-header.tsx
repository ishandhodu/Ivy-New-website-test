"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { animated, easings, to, useSpring } from "@react-spring/web";
import { Hover } from "@/components/animation/springs/hover";
import { useRobot } from "@/components/common/robot-view";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { useLoaderStore } from "@/hooks/use-loader";
import { PHONE_QUERY, useMediaQuery } from "@/hooks/use-media-query";
import { welcomePath, type NavLink } from "@/data/content/site-links";
import { NEON_MARK } from "@/lib/brand";
import { fadeMask } from "@/utils/animation/fade-mask";

export interface SiteHeaderProps {
  nav: NavLink[];
  /** Black call-to-action pinned to the right of the bar. */
  cta?: { label: string; href: string };
  /**
   * Every link replaces the current history entry instead of pushing one —
   * the phone welcome screen, so the back button never returns to it.
   */
  replace?: boolean;
}

/**
 * Floating, opaque **segmented** nav bar, shared by every page (home showreel,
 * `/work`, `/services`, `/contact`). Links are `next/link`; the current route's
 * link carries `aria-current="page"` and reads at full weight. The header itself is click-through
 * (`pointer-events-none`); only the bar is interactive. Each item is its own
 * container, sitting 1px from the bar edges and from each other (the base shows
 * through as hairlines): a square logo tile (slightly darker), equal-width link
 * tiles, and a black CTA. The logo spins 90° on hover and links fade — both
 * spring-driven (no CSS transitions).
 *
 * Responsive: the links stay in the bar at every width (a phone's bar is the
 * same bar, with smaller tiles) — a menu behind an icon went unnoticed, so
 * there isn't one. On the sub-pages, phones also slide the bar up out of the
 * way while the visitor scrolls down and bring it back on any scroll up
 * (`useHideOnScroll`); it stays put near the top. The homepage never hides it
 * (its showreel is left exactly as it was), and neither does desktop.
 *
 * `data-tour-target` marks what the homepage tour's arrows point at
 * (`views/home/tour-handoff.tsx`): the inline links. `data-home-logo` marks
 * the logo tile for the phone welcome screen's arrow and auto-tap
 * (`views/welcome/welcome-stage.tsx`), which also keeps the bar from sliding
 * away there.
 *
 * Entrance: the visible `<nav>` bar (a normal-flow element) fades + slides in
 * (the fade drawn as a uniform mask, opacity stays 1 — see `fade-mask.ts`)
 * once the intro loader has fully lifted (`useLoaderStore.revealed`). The fade
 * lives here — NOT on a wrapper around the fixed `<header>` — because opacity on
 * a wrapper of a `position: fixed` child gets composited separately and snaps
 * instead of animating.
 */
export const SiteHeader = ({ nav, cta, replace = false }: SiteHeaderProps) => {
  const robot = useRobot();
  // The robot form has no loader to wait for: the bar is served at rest.
  const revealed = useLoaderStore((s) => s.revealed) || robot;
  const reveal = useSpring({
    immediate: robot,
    opacity: revealed ? 1 : 0,
    y: revealed ? 0 : -10,
    config: { duration: 700, easing: easings.easeInOutCubic },
  });

  const pathname = usePathname();
  // Phone sub-pages only: slide away on scroll down, back on scroll up. The
  // homepage keeps the bar in place through its showreel, as it always had,
  // and so does the welcome screen, whose arrow points at the logo.
  const phone = useMediaQuery(PHONE_QUERY);
  const scrolledAway = useHideOnScroll(phone && !robot && pathname !== "/" && pathname !== welcomePath);
  const hide = useSpring({
    y: scrolledAway ? 1 : 0,
    config: { tension: 320, friction: 34 },
  });
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="pointer-events-none fixed left-0 top-[2vmin] z-[100] flex w-full flex-col items-center">
      <animated.nav
        className="pointer-events-auto flex items-stretch gap-[1px] rounded-btn bg-nav-surface p-[1px]"
        style={{
          // The fade is a mask, not `opacity` (fade-mask.ts): same pixels, but
          // a contrast check sampled mid-entrance reads the resting colours.
          maskImage: reveal.opacity.to(fadeMask),
          WebkitMaskImage: reveal.opacity.to(fadeMask),
          // `hide` (phones only) lifts the bar by its own height plus the top
          // offset; at 0 the string is the desktop's plain entrance transform.
          // Flat terms: Chrome mis-simplifies `calc(a - 1 * (b + c))` to `a - b + c`.
          transform: to([reveal.y, hide.y], (y, h) =>
            h === 0 ? `translateY(${y}px)` : `translateY(calc(${y}px - ${h * 100}% - ${h * 2}vmin - ${h * 4}px))`,
          ),
        }}
      >
        <Link
          href="/"
          replace={replace}
          aria-label="Ivy Devs — home"
          data-home-logo
          className="flex h-[40px] w-[40px] items-center justify-center rounded-btn bg-nav-cta"
        >
          <Hover
            tag="span"
            from={{ transform: "rotate(0deg)" }}
            to={{ transform: "rotate(90deg)" }}
            config={{ tension: 200, friction: 18 }}
            className="flex items-center justify-center"
          >
            <Image src={NEON_MARK} alt="" width={26} height={26} priority />
          </Hover>
        </Link>

        {/* Link row — every width; tiles shrink on narrower screens. */}
        <ul className="flex items-stretch gap-[1px]">
          {nav.map((link) => (
            <li key={link.label} className="flex">
              <Link
                href={link.href}
                replace={replace}
                aria-current={isCurrent(link.href) ? "page" : undefined}
                data-tour-target="link"
                className="flex h-[40px] w-[88px] items-center justify-center rounded-btn bg-nav-item max-[760px]:w-[66px] max-sm:w-[58px]"
              >
                <Hover
                  tag="span"
                  from={{ opacity: 1 }}
                  to={{ opacity: 0.55 }}
                  config={{ tension: 300, friction: 26 }}
                  className={`block text-[15px] text-nav-ink max-[760px]:text-[13px] max-sm:text-[12px] ${isCurrent(link.href) ? "font-bold" : ""}`}
                >
                  {link.label}
                </Hover>
              </Link>
            </li>
          ))}
        </ul>

        {cta && (
          <Link
            href={cta.href}
            replace={replace}
            className="flex h-[40px] items-center justify-center rounded-btn bg-nav-cta px-[22px] text-[15px] font-medium text-nav-cta-ink max-[760px]:px-[16px] max-[760px]:text-[13px] max-sm:px-[12px] max-sm:text-[12px]"
          >
            {cta.label}
          </Link>
        )}
      </animated.nav>
    </header>
  );
};
