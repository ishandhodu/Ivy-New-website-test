import Link from "next/link";

import { Funnel, SeriesChart, ShareBars } from "@/components/admin/insight-charts";
import { KpiTile } from "@/components/admin/kpi-tile";
import { FOCUS } from "@/components/admin/styles";
import { adminPaths } from "@/lib/admin/paths";
import { getDeskDb } from "@/lib/desk/db/client";
import { INSIGHT_RANGES, getInsights, parseInsightRange } from "@/lib/desk/insights";

import { Empty, NotConnected, PageHeader, Panel } from "./parts";

/** `/admin/insights?range=30|90|365`: volume, sources, funnel, money (ADR-0050). */
export const InsightsView = async ({ range: param }: { range?: string | string[] }) => {
  const db = getDeskDb();
  if (!db) return <NotConnected />;
  const range = parseInsightRange(param);
  const s = await getInsights(db, range);

  return (
    <>
      <PageHeader
        title="Insights"
        lede={`${s.total} leads in the last ${range} days`}
        actions={
          <nav aria-label="Range" className="flex rounded-desk-sm border border-desk-line bg-desk-raised p-[0.2rem]">
            {INSIGHT_RANGES.map((r) => (
              <Link
                key={r}
                href={adminPaths.insights(r)}
                aria-current={r === range ? "page" : undefined}
                className={`rounded-[0.45rem] px-[0.75rem] py-[0.3rem] text-[0.8125rem] tabular-nums ${FOCUS} ${r === range ? "bg-desk-ivy-soft text-desk-ink" : "text-desk-muted hover:text-desk-ink"}`}
              >
                {r === 365 ? "1 year" : `${r} days`}
              </Link>
            ))}
          </nav>
        }
      />
      <div className="grid grid-cols-2 gap-[0.75rem] lg:grid-cols-4">
        <KpiTile order={1} label="Won" value={s.wonValue} format="money" hint={`${s.wonCount} ${s.wonCount === 1 ? "deal" : "deals"}`} glow={s.wonValue > 0} />
        <KpiTile order={2} label="Weighted forecast" value={s.forecast} format="money" hint={`of $${s.openValue.toLocaleString("en-US")} open`} />
        <KpiTile order={3} label="Median first reply" value={s.medianResponseHours} format="hours" />
        <KpiTile order={4} label="Answered in 24 h" value={s.answeredInADay} format="percent" />
      </div>
      {s.total === 0 ? (
        <div className="mt-[1rem]">
          <Empty>No leads in this range yet — the charts fill in as inquiries arrive.</Empty>
        </div>
      ) : (
        <div className="mt-[1rem] grid gap-[1rem] lg:grid-cols-2">
          <Panel order={5} hero title={range === 365 ? "Leads per month" : "Leads per week"} className="lg:col-span-2">
            <SeriesChart series={s.series} id="insights-series" />
          </Panel>
          <Panel order={6} title="Where they heard about us">
            <ShareBars items={s.sources} total={s.total} />
          </Panel>
          <Panel order={7} title="What they want built">
            <ShareBars items={s.projects} total={s.total} />
          </Panel>
          <Panel order={8} title="How far they got" className="lg:col-span-2">
            <Funnel funnel={s.funnel} total={s.total} />
          </Panel>
        </div>
      )}
    </>
  );
};
