import type { Metadata } from "next";

import { TodayView } from "@/views/admin/today";

export const metadata: Metadata = { title: "Today" };

export default function DeskTodayPage() {
  return <TodayView />;
}
