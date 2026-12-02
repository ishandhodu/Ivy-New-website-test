"use client";

import { animated, useSpring } from "@react-spring/web";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";

import { useMotionOff } from "@/hooks/animation/use-motion-off";

import { adminPaths } from "@/lib/admin/paths";

import { Icon, type IconName } from "./icons";
import { FOCUS } from "./styles";

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** On phones these four sit in the bottom bar; the rest scroll after them. */
  primary?: boolean;
}

const NAV: NavItem[] = [
  { href: adminPaths.home(), label: "Today", icon: "today", primary: true },
  { href: adminPaths.inbox(), label: "Inbox", icon: "inbox", primary: true },
  { href: adminPaths.pipeline(), label: "Pipeline", icon: "pipeline", primary: true },
  { href: adminPaths.tasks(), label: "Tasks", icon: "tasks", primary: true },
  { href: adminPaths.contacts(), label: "Contacts", icon: "contacts" },
  { href: adminPaths.calendar(), label: "Calendar", icon: "calendar" },
  { href: adminPaths.insights(), label: "Insights", icon: "insights" },
  { href: adminPaths.settings(), label: "Settings", icon: "settings" },
];

const isActive = (pathname: string, href: string) =>
  href === adminPaths.home() ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

const Badge = ({ n }: { n: number }) =>
  n > 0 ? (
    <span className="ml-auto min-w-[1.25rem] rounded-full bg-desk-ivy px-[0.4rem] text-center text-[0.6875rem] font-medium leading-[1.25rem] text-desk-on-accent tabular-nums">
      {n > 99 ? "99+" : n}
      <span className="sr-only"> unread</span>
    </span>
  ) : null;

/**
 * The active-item highlight, sliding between items on a spring. It measures
 * the active `<li>` (top/left/size) inside the list after each navigation.
 */
const useIndicator = (activeIndex: number) => {
  const reduced = useMotionOff();
  const items = useRef<(HTMLLIElement | null)[]>([]);
  /** `jump`: the first placement (or a resize) lands without sliding. */
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number; jump: boolean } | null>(null);
  useLayoutEffect(() => {
    const measure = (jump: boolean) => {
      const el = items.current[activeIndex];
      setBox((prev) => (el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight, jump: jump || !prev } : null));
    };
    const onResize = () => measure(true);
    measure(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeIndex]);
  // Declarative, so a re-render (the inbox refresh, a new unread count) never resets it.
  const style = useSpring({
    x: box?.x ?? 0,
    y: box?.y ?? 0,
    w: box?.w ?? 0,
    h: box?.h ?? 0,
    o: box ? 1 : 0,
    immediate: reduced || Boolean(box?.jump),
    config: { tension: 340, friction: 30 },
  });
  return { items, style };
};

/** Sidebar list on desktop. */
export const DeskSideNav = ({ unread }: { unread: number }) => {
  const pathname = usePathname() ?? "";
  const activeIndex = NAV.findIndex((item) => isActive(pathname, item.href));
  const { items, style } = useIndicator(activeIndex);
  return (
    <ul className="relative flex flex-col gap-[0.15rem]">
      <animated.li
        aria-hidden
        style={{ transform: style.y.to((y) => `translate3d(0, ${y}px, 0)`), height: style.h, opacity: style.o }}
        className="pointer-events-none absolute inset-x-0 top-0 rounded-desk-sm border border-desk-ivy-soft bg-desk-ivy-soft shadow-desk-glow"
      >
        <span className="absolute top-[22%] bottom-[22%] left-0 w-[0.2rem] rounded-full bg-[image:var(--desk-unread-bar)]" />
      </animated.li>
      {NAV.map((item, i) => {
        const active = i === activeIndex;
        return (
          <li
            key={item.href}
            ref={(el) => {
              items.current[i] = el;
            }}
            className="relative"
          >
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex items-center gap-[0.7rem] rounded-desk-sm px-[0.75rem] py-[0.5rem] text-[0.875rem] ${FOCUS} ${
                active ? "text-desk-ink" : "text-desk-muted hover:bg-desk-raised-hover hover:text-desk-ink"
              }`}
            >
              <span className={active ? "text-desk-ivy" : undefined}>
                <Icon name={item.icon} />
              </span>
              {item.label}
              {item.icon === "inbox" ? <Badge n={unread} /> : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
};

/** Bottom tab bar on phones: every section, the first four always in reach. */
export const DeskTabBar = ({ unread }: { unread: number }) => {
  const pathname = usePathname() ?? "";
  const activeIndex = NAV.findIndex((item) => isActive(pathname, item.href));
  const { items, style } = useIndicator(activeIndex);
  return (
    <ul className="scrollbar-none desk-fade-x relative flex overflow-x-auto px-[0.35rem] py-[0.35rem]">
      <animated.li
        aria-hidden
        style={{ transform: style.x.to((x) => `translate3d(${x}px, 0, 0)`), width: style.w, height: style.h, opacity: style.o }}
        className="pointer-events-none absolute top-[0.35rem] left-0 rounded-[1.05rem] bg-desk-tab-pill shadow-desk-glow"
      />
      {NAV.map((item, i) => {
        const active = i === activeIndex;
        return (
          <li
            key={item.href}
            ref={(el) => {
              items.current[i] = el;
            }}
            className="relative min-w-[4.4rem] flex-1"
          >
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center gap-[0.2rem] rounded-[1.05rem] py-[0.5rem] text-[0.6875rem] ${FOCUS} ${active ? "text-desk-ivy" : "text-desk-muted"}`}
            >
              <Icon name={item.icon} className="size-[1.3rem]" />
              {item.label}
              {item.icon === "inbox" && unread > 0 ? (
                <span className="absolute top-[0.35rem] right-[calc(50%-1.1rem)] size-[0.5rem] rounded-full bg-desk-ivy shadow-desk-glow">
                  <span className="sr-only">{unread} unread</span>
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
};
