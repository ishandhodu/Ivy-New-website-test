import type { Metadata } from "next";

import { ContactsView } from "@/views/admin/contacts";

export const metadata: Metadata = { title: "Contacts" };

export default async function DeskContactsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  return <ContactsView q={(Array.isArray(q) ? q[0] : q)?.trim() || undefined} />;
}
