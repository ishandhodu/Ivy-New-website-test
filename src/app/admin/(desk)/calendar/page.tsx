import type { Metadata } from "next";

import { CalendarView } from "@/views/admin/calendar";

export const metadata: Metadata = { title: "Calendar" };

export default async function DeskCalendarPage({ searchParams }: { searchParams: Promise<{ month?: string | string[] }> }) {
  const { month } = await searchParams;
  return <CalendarView month={Array.isArray(month) ? month[0] : month} />;
}
