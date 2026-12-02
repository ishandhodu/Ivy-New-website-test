import type { Metadata } from "next";

import { InboxView } from "@/views/admin/inbox";

export const metadata: Metadata = { title: "Inbox" };

export default async function DeskInboxPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <InboxView params={await searchParams} />;
}
