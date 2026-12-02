import type { Metadata } from "next";

import { LeadView } from "@/views/admin/lead";

export const metadata: Metadata = { title: "Lead" };

export default async function DeskLeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LeadView id={id} />;
}
