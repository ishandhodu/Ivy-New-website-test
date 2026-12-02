"use client";

import { animated, useSpring, useTransition } from "@react-spring/web";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { Hover } from "@/components/animation/springs/hover";
import { LEAD_SOURCES, MESSAGE_MAX, MESSAGE_MIN, PROJECT_TYPES, contactContent, type ProjectType } from "@/data/content/contact";
import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { apiFetch } from "@/lib/api-client";
import { ensureBotId } from "@/lib/botid/client";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; ref: string; email: string } | { kind: "error"; message: string };

const copy = contactContent.form;
const field =
  "w-full rounded-[0.875rem] border border-line bg-surface-raised px-[1.1rem] py-[0.9rem] text-[1rem] text-paper placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const label = "text-[0.8125rem] font-medium uppercase tracking-[0.14em] text-ink-subtle";

/**
 * The contact form. Posts to same-origin `/api/contact` (validated again
 * server-side; Ivy Desk stores it and alerts the founders (ADR-0050) — no secret reaches the
 * browser). Native controls throughout: a radio group for the project type,
 * labelled inputs, a live character count, a hidden honeypot. The success
 * receipt swaps in with a spring cross-fade (no CSS transitions).
 */
export const ContactForm = () => {
  const ids = useId();
  const reduced = useMotionOff();
  const [projectType, setProjectType] = useState<ProjectType>(PROJECT_TYPES[0].value);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  // One key per message: a retried send is stored once (ADR-0050).
  const sendKey = useRef<string | null>(null);

  useEffect(() => {
    void ensureBotId();
  }, []);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "");
    setStatus({ kind: "sending" });
    sendKey.current ??= crypto.randomUUID();
    try {
      const { ref } = await apiFetch<{ ref: string }>("/api/contact", {
        method: "POST",
        body: JSON.stringify({
          projectType,
          name: String(data.get("name") ?? ""),
          email,
          message,
          source: String(data.get("source") ?? ""),
          company: String(data.get("company") ?? ""),
          key: sendKey.current,
          page: window.location.pathname + window.location.search,
          referrer: document.referrer.slice(0, 500),
        }),
      });
      setStatus({ kind: "sent", ref, email });
    } catch {
      setStatus({ kind: "error", message: copy.error });
    }
  };

  const reset = () => {
    sendKey.current = null;
    setMessage("");
    setStatus({ kind: "idle" });
  };

  const sent = status.kind === "sent";
  const views = useTransition(sent, {
    from: { opacity: 0, y: 16 },
    enter: { opacity: 1, y: 0 },
    leave: { opacity: 0, y: -16, position: "absolute" as const },
    immediate: reduced,
    config: { tension: 220, friction: 26 },
  });
  const errorSpring = useSpring({ opacity: status.kind === "error" ? 1 : 0, immediate: reduced });
  const count = message.trim().length;
  const tooShort = count > 0 && count < MESSAGE_MIN;

  return (
    <div className="relative">
      {views((style, isSent) =>
        isSent && status.kind === "sent" ? (
          <animated.div
            style={{ opacity: style.opacity, transform: style.y.to((y) => `translateY(${y}px)`) }}
            className="flex flex-col gap-[1.5rem] rounded-panel border border-line bg-surface p-[2rem]"
            role="status"
          >
            <h3 className="m-0 text-[2rem] font-normal leading-[1] tracking-[-0.02em]">{contactContent.success.title}</h3>
            <p className="m-0 text-ink-muted">{contactContent.success.body.replace("{email}", status.email)}</p>
            <p className="m-0 flex items-center justify-between rounded-[0.875rem] border border-line px-[1.1rem] py-[0.9rem] text-[0.875rem]">
              <span className="uppercase tracking-[0.14em] text-ink-subtle">{contactContent.success.refLabel}</span>
              <span className="font-medium tracking-[0.08em]">{status.ref}</span>
            </p>
            <button type="button" onClick={reset} className="self-start text-[0.9375rem] underline underline-offset-4">
              {contactContent.success.again}
            </button>
          </animated.div>
        ) : (
          <animated.form
            style={{ opacity: style.opacity, transform: style.y.to((y) => `translateY(${y}px)`) }}
            onSubmit={onSubmit}
            className="flex flex-col gap-[1.5rem]"
            aria-describedby={`${ids}-policy`}
          >
            <fieldset className="m-0 flex flex-col gap-[0.75rem] border-0 p-0">
              <legend className={`${label} mb-[0.75rem]`}>{copy.typeLabel}</legend>
              <div className="flex flex-wrap gap-[0.5rem]">
                {PROJECT_TYPES.map((t) => {
                  const checked = projectType === t.value;
                  return (
                    <label
                      key={t.value}
                      className={`relative cursor-pointer rounded-full border px-[1rem] py-[0.55rem] text-[0.9375rem] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                        checked ? "border-accent bg-accent-soft text-paper" : "border-line text-ink-muted"
                      }`}
                    >
                      <input
                        type="radio"
                        name="projectType"
                        value={t.value}
                        checked={checked}
                        onChange={() => setProjectType(t.value)}
                        className="sr-only"
                      />
                      {t.label}
                      <span className="sr-only"> — {t.sub}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid grid-cols-2 gap-[1rem] max-sm:grid-cols-1">
              <div className="flex flex-col gap-[0.5rem]">
                <label htmlFor={`${ids}-name`} className={label}>{copy.nameLabel}</label>
                <input id={`${ids}-name`} name="name" required maxLength={120} autoComplete="name" placeholder={copy.namePlaceholder} className={field} />
              </div>
              <div className="flex flex-col gap-[0.5rem]">
                <label htmlFor={`${ids}-email`} className={label}>{copy.emailLabel}</label>
                <input id={`${ids}-email`} name="email" type="email" required maxLength={180} autoComplete="email" placeholder={copy.emailPlaceholder} className={field} />
              </div>
            </div>

            <div className="flex flex-col gap-[0.5rem]">
              <label htmlFor={`${ids}-source`} className={label}>{copy.sourceLabel}</label>
              <select id={`${ids}-source`} name="source" defaultValue="" className={field}>
                <option value="">{copy.sourcePlaceholder}</option>
                {LEAD_SOURCES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-[0.5rem]">
              <div className="flex items-baseline justify-between">
                <label htmlFor={`${ids}-message`} className={label}>{copy.messageLabel}</label>
                <span aria-live="polite" className={`text-[0.8125rem] tabular-nums ${tooShort ? "text-accent" : "text-ink-subtle"}`}>
                  {count} / {MESSAGE_MAX}
                </span>
              </div>
              <textarea
                id={`${ids}-message`}
                name="message"
                required
                minLength={MESSAGE_MIN}
                maxLength={MESSAGE_MAX}
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={copy.messagePlaceholder}
                className={`${field} resize-y`}
              />
              <ul className="m-0 flex list-none flex-wrap gap-x-[1.25rem] gap-y-[0.25rem] p-0 text-[0.8125rem] text-ink-subtle">
                {copy.tips.map((tip) => <li key={tip}>{tip}</li>)}
              </ul>
            </div>

            {/* Honeypot — off-screen for people, irresistible to bots. */}
            <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
              <label htmlFor={`${ids}-company`}>Company</label>
              <input id={`${ids}-company`} name="company" tabIndex={-1} autoComplete="off" />
            </div>

            <div className="flex flex-wrap items-center gap-[1.25rem]">
              <button
                type="submit"
                disabled={status.kind === "sending"}
                className="relative isolate overflow-hidden rounded-btn bg-paper px-[2rem] py-[1.05rem] text-[1.0625rem] font-medium leading-none text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
              >
                <Hover tag="span" aria-hidden="true" from={{ opacity: 0 }} to={{ opacity: 0.1 }} className="absolute inset-0 -z-10 bg-black" />
                <span className="pointer-events-none">{status.kind === "sending" ? copy.sending : copy.submit}</span>
              </button>
              <p id={`${ids}-policy`} className="m-0 text-[0.8125rem] text-ink-subtle">{copy.policy}</p>
            </div>

            <animated.p role="alert" style={errorSpring} className="m-0 min-h-[1.5em] text-[0.9375rem] text-accent">
              {status.kind === "error" ? status.message : ""}
            </animated.p>
          </animated.form>
        ),
      )}
    </div>
  );
};
