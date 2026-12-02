"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";

import { adminPaths } from "@/lib/admin/paths";
import { apiFetch } from "@/lib/api-client";
import type { SearchHit } from "@/lib/desk/queries";

import { DeskDialog } from "./desk-dialog";
import { useDeskUi } from "./desk-ui-store";
import { Icon, type IconName } from "./icons";

interface Command {
  id: string;
  label: string;
  hint: string;
  icon: IconName;
  run: () => void;
}

/**
 * ⌘K (ADR-0050): jump to any lead or contact, any page, or start a new lead
 * or task — from anywhere on the desk. Arrow keys move, Enter runs, Esc closes.
 */
export const CommandPalette = () => {
  const router = useRouter();
  const { overlay, open, close } = useDeskUi();
  const isOpen = overlay === "palette";
  const listId = useId();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [active, setActive] = useState(0);

  // ⌘K / Ctrl+K toggles from anywhere.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (useDeskUi.getState().overlay === "palette") close();
        else open("palette");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setHits([]);
    }
  }, [isOpen]);

  // Debounced search.
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setHits([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      apiFetch<SearchHit[]>(`/api/admin/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        .then(setHits)
        .catch(() => {});
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const commands = useMemo<Command[]>(() => {
    const go = (href: string) => () => {
      close();
      router.push(href);
    };
    const statics: Command[] = [
      { id: "new-lead", label: "New lead", hint: "Add one by hand", icon: "plus", run: () => open("new-lead") },
      { id: "new-task", label: "New task", hint: "A follow-up to remember", icon: "tasks", run: () => open("new-task") },
      { id: "today", label: "Today", hint: "Go to", icon: "today", run: go(adminPaths.home()) },
      { id: "inbox", label: "Inbox", hint: "Go to", icon: "inbox", run: go(adminPaths.inbox()) },
      { id: "pipeline", label: "Pipeline", hint: "Go to", icon: "pipeline", run: go(adminPaths.pipeline()) },
      { id: "contacts", label: "Contacts", hint: "Go to", icon: "contacts", run: go(adminPaths.contacts()) },
      { id: "tasks", label: "Tasks", hint: "Go to", icon: "tasks", run: go(adminPaths.tasks()) },
      { id: "calendar", label: "Calendar", hint: "Go to", icon: "calendar", run: go(adminPaths.calendar()) },
      { id: "insights", label: "Insights", hint: "Go to", icon: "insights", run: go(adminPaths.insights()) },
      { id: "settings", label: "Settings", hint: "Go to", icon: "settings", run: go(adminPaths.settings()) },
    ];
    const q = query.trim().toLowerCase();
    const found: Command[] = hits.map((h) => ({
      id: `${h.kind}-${h.id}`,
      label: h.title,
      hint: h.subtitle,
      icon: h.kind === "lead" ? "inbox" : "contacts",
      run: go(h.kind === "lead" ? adminPaths.lead(h.id) : adminPaths.contact(h.id)),
    }));
    return [...found, ...statics.filter((c) => !q || c.label.toLowerCase().includes(q))];
  }, [hits, query, close, open, router]);

  useEffect(() => setActive(0), [commands.length]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, commands.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      commands[active]?.run();
    }
  };

  return (
    <DeskDialog open={isOpen} onClose={close} title="Command palette" hideTitle size="md" top>
      <div className="flex items-center gap-[0.75rem] border-b border-desk-line px-[1.1rem]">
        <Icon name="search" className="size-[1.1rem] text-desk-subtle" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={commands[active] ? `${listId}-${commands[active].id}` : undefined}
          aria-label="Search leads, contacts and commands"
          placeholder="Search leads, contacts, or type a command…"
          className="w-full bg-transparent py-[1rem] text-[1rem] text-desk-ink placeholder:text-desk-subtle focus:outline-none"
        />
        <kbd className="rounded-[0.3rem] border border-desk-line px-[0.4rem] text-[0.6875rem] text-desk-subtle">esc</kbd>
      </div>
      <ul id={listId} role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto p-[0.5rem]">
        {commands.map((c, i) => (
          <li
            key={c.id}
            id={`${listId}-${c.id}`}
            role="option"
            aria-selected={i === active}
            onMouseEnter={() => setActive(i)}
            onClick={c.run}
            className={`flex cursor-pointer items-center gap-[0.75rem] rounded-desk-sm px-[0.75rem] py-[0.6rem] ${
              i === active ? "bg-desk-ivy-soft text-desk-ink" : "text-desk-muted"
            }`}
          >
            <span className={i === active ? "text-desk-ivy" : "text-desk-subtle"}>
              <Icon name={c.icon} />
            </span>
            <span className="min-w-0 flex-1 truncate text-[0.875rem]">{c.label}</span>
            <span className="max-w-[45%] truncate text-[0.75rem] text-desk-subtle">{c.hint}</span>
          </li>
        ))}
        {commands.length === 0 ? <li className="px-[0.75rem] py-[1rem] text-[0.875rem] text-desk-subtle">Nothing matches “{query}”.</li> : null}
      </ul>
    </DeskDialog>
  );
};
