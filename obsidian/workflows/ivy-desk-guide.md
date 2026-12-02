---
tags: [workflow, crm, guide]
updated: 2026-12-02
---

# Ivy Desk — how to use it

The founders' guide to the CRM at **ivy-dev.com/admin**. How it's built: [[backend/crm]].

## 1. Sign in

- Go to `ivy-dev.com/admin`. Username **`ivydevs`** plus the shared password. Capitals in the username don't matter.
- You stay signed in for 14 days on each device.
- **Faster next time:** go to **Settings → Passkeys → Add passkey** and name it (e.g. "Viraj's iPhone"). After that, tap **Sign in with Face ID / passkey** on the sign-in page. Each person adds one per device.
- Eight wrong tries from one place locks sign-in for 15 minutes.

## 2. Turn on alerts (do this once per device)

A panel at the top of the desk walks you through it: tap **Turn on alerts**, then **Allow**. A first alert confirms it. (The same switch, plus **Send a test**, is in **Settings → Alerts**.)

- **iPhone:** in Safari, open the desk, tap **Share → Add to Home Screen** (keep *Open as Web App* on), then open **Ivy Desk** from the Home Screen and sign in there. The panel then shows **Turn on alerts**. iPhones only allow alerts from the Home Screen app, so Safari only shows the how-to.
- **Mac/PC:** do it in the browser you keep open.

**What alerts you get:**

| When | Push | Email |
|---|---|---|
| A new lead arrives | ✓ | ✓ |
| A client replies to your email | ✓ | — |
| A new lead is unanswered after 2 hours | ✓ | ✓ |
| A task is due, or a lead's next-step date is reached | ✓ | — |
| A proposal has had no movement for 7 days ("going cold") | ✓ | ✓ |
| Daily digest, 8:30 am Boston time | ✓ | ✓ |

## 3. The daily loop

1. **Today** (`/admin`) shows:
   - new leads this week
   - open pipeline value, and the weighted forecast
   - win rate
   - median time to first reply
   - the pipeline strip
   - tasks due today and overdue (tick them off here)
   - latest leads
   - deals going cold
2. **Inbox** lists every lead, newest first.
   - A glowing bar or dot means unread. Opening a lead marks it read.
   - Filter by stage, project type, source or unread, or search by name, company, email, message or reference (`NOC-…`).
   - It refreshes every 30 seconds by itself.
3. Open a lead and **answer it** (section 4). Moving it out of *New* or sending an email marks it answered, which stops the 2-hour reminder.

## 4. Working a lead (the lead page)

- **Stage stepper** (top): click to move the lead through New → Contacted → Discovery → Proposal → Won / Lost. Every move is logged.
- **Deal panel:**
  - **Value (USD)**: your internal estimate, never shown on the site.
  - **Next step** + **date**: shows on the calendar and triggers a reminder.
  - **Answered** checkbox: tick it if you replied outside the desk, e.g. by phone.
- **Email:**
  - Pick a template (fills in their first name and project) or write your own, then **Send email**.
  - It goes from our address, and **their reply lands back in this thread** and pings your phone.
  - Emails sent from Gmail directly are *not* logged, so reply from the desk to keep the history.
- **Tasks:** add follow-ups with an optional due date; tick to complete. Done tasks are logged on the timeline.
- **Notes:** type and press **⌘↵** (or *Add note*). Use notes for call summaries.
- **Timeline:** everything that happened to this lead, newest first.
- **Delete lead:** removes the lead with its emails and tasks; the contact stays.

## 5. Pipeline (kanban)

- Drag a card by its **grip (⋮⋮)** to another column, or to reorder it within one. Column headers show the count and total value.
- Moving a card to **Lost** asks for an optional reason. Write one, because it shows patterns later.
- On a phone, or from the keyboard, use the stage menu on the card instead of dragging.
- Won and Lost columns show the last 90 days.

## 6. Everything else

| Page | Use it for |
|---|---|
| **New lead** (button, top left) | Someone who called, DM'd or was introduced. Same record as a form lead, with source "Added by hand". |
| **⌘K / Ctrl+K** (or *Search…*) | Jump to any lead, contact or page, or start a new lead from anywhere. |
| **Contacts** | One row per person or company, with total leads and won value. Open one to edit company, phone, website, tags and notes. |
| **Tasks** | Every follow-up: Overdue, Today, Upcoming, No date, Done. |
| **Calendar** | Next steps and task due dates by month (an agenda list on phones). |
| **Insights** | 30 / 90 / 365 days: leads per week, where they heard about us, what they want built, how far leads get (the funnel), won value, forecast, reply speed. |
| **Settings** | Alerts, passkeys, reply templates, CSV import/export, and a setup checklist showing what's connected. |

**Reply templates** (Settings): use `{first}`, `{name}` and `{project}` and they're filled in per lead. Four starters are included; edit them to sound like us.

**CSV:** **Export** downloads all leads or contacts for a spreadsheet or backup. **Import** takes columns `name, email, company, phone, project_type, message, value, stage, created_at, source`, in any order; only name and email are required. Imported leads count as already answered, so they don't trigger reminders.

## 7. House rules

- Reply to every new lead **within 24 hours**; the desk nags at 2 hours.
- Always set a **next step + date** when a call or proposal happens.
- Close leads honestly (Won / Lost + reason) so Insights stays truthful.
- Values are internal. **Never put prices on the public site.**

## 8. Going live (one-time, owner steps)

See the checklist in [[backend/crm#Owner setup checklist]]: Neon via the Vercel Marketplace, the sign-in env vars, VAPID keys, `CRON_SECRET`, then Resend DNS for email. Until Resend is connected, sending shows "Email isn't connected yet". Push alerts work without it.

## Related
[[backend/crm]] · [[desk-pages]]
