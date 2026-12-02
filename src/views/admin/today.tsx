import Link from "next/link";

import { DeskPulse } from "@/components/admin/desk-pulse";
import { KpiTile } from "@/components/admin/kpi-tile";
import { LeadRow } from "@/components/admin/lead-row";
import { PipelineFlow } from "@/components/admin/pipeline-flow";
import { GRADIENT_TEXT, LINK } from "@/components/admin/styles";
import { TaskList } from "@/components/admin/task-list";
import { adminPaths } from "@/lib/admin/paths";
import { getDeskDb } from "@/lib/desk/db/client";
import { DESK_TIME_ZONE } from "@/lib/desk/format";
import { stageCounts } from "@/lib/desk/mutations";
import { todaySummary } from "@/lib/desk/queries";

import { Rise } from "@/components/admin/motion";

import { Empty, NotConnected, PageHeader, Panel } from "./parts";
import { toTaskItem } from "./serialize";

const greeting = (now: Date) => {
  const hour = Number(now.toLocaleString("en-US", { timeZone: DESK_TIME_ZONE, hour: "numeric", hour12: false }));
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
};

/** `/admin`: what needs the founders today (ADR-0050). */
export const TodayView = async () => {
  const db = getDeskDb();
  if (!db) return <NotConnected />;
  const now = new Date();
  const [t, counts] = await Promise.all([todaySummary(db, now), stageCounts(db)]);
  const dueTasks = [...t.overdueTasks, ...t.dueToday].map(toTaskItem);
  const dateLine = now.toLocaleDateString("en-US", { timeZone: DESK_TIME_ZONE, weekday: "long", month: "long", day: "numeric" });

  return (
    <>
      <PageHeader
        aside={<DeskPulse excited={t.unread > 0} />}
        title={<span className={GRADIENT_TEXT}>{greeting(now)}.</span>}
        lede={
          <>
            {dateLine} ·{" "}
            {t.unread > 0 ? (
              <Link href={`${adminPaths.inbox()}?unread=1`} className={LINK}>
                {t.unread} unread {t.unread === 1 ? "lead" : "leads"}
              </Link>
            ) : (
              "Inbox zero"
            )}
          </>
        }
      />
      <div className="grid grid-cols-2 gap-[0.75rem] lg:grid-cols-4">
        <KpiTile order={1} label="New this week" value={t.newThisWeek} glow={t.newThisWeek > 0} />
        <KpiTile order={2} label="Open pipeline" value={t.openValue} format="money" hint={`Weighted $${t.weightedValue.toLocaleString("en-US")}`} />
        <KpiTile order={3} label="Win rate · 90d" value={t.winRate} format="percent" />
        <KpiTile order={4} label="Median first reply" value={t.medianResponseHours} format="hours" hint="Goal: under 24 h" />
      </div>

      <Rise order={5} className="mt-[0.75rem]">
        <PipelineFlow counts={counts} />
      </Rise>

      <div className="mt-[1rem] grid gap-[1rem] xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel order={6} title="Latest leads" actions={<Link href={adminPaths.inbox()} className={`text-[0.8125rem] ${LINK}`}>Inbox →</Link>}>
          {t.latest.length ? (
            <ul className="-mx-[0.5rem] flex flex-col">
              {t.latest.map((l) => (
                <LeadRow key={l.id} lead={l} now={now} />
              ))}
            </ul>
          ) : (
            <Empty>No leads yet. They land here the moment someone sends the contact form.</Empty>
          )}
        </Panel>
        <div className="flex min-w-0 flex-col gap-[1rem]">
          <Panel order={7} title="Due today & overdue" actions={<Link href={adminPaths.tasks()} className={`text-[0.8125rem] ${LINK}`}>All tasks →</Link>}>
            {dueTasks.length ? <TaskList tasks={dueTasks} /> : <Empty>Nothing due. Nice.</Empty>}
          </Panel>
          <Panel order={8} title="Going cold" label="Proposals with no movement for 7+ days">
            {t.goingCold.length ? (
              <ul className="-mx-[0.5rem] flex flex-col">
                {t.goingCold.map((l) => (
                  <LeadRow key={l.id} lead={l} now={now} />
                ))}
              </ul>
            ) : (
              <Empty>No proposal has gone quiet.</Empty>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
};
