import type { Metadata } from "next";

import { InsightsView } from "@/views/admin/insights";

export const metadata: Metadata = { title: "Insights" };

export default async function DeskInsightsPage({ searchParams }: { searchParams: Promise<{ range?: string | string[] }> }) {
  const { range } = await searchParams;
  return <InsightsView range={range} />;
}
