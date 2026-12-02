import type { Metadata } from "next";

import { SettingsView } from "@/views/admin/settings";

export const metadata: Metadata = { title: "Settings" };

export default function DeskSettingsPage() {
  return <SettingsView />;
}
