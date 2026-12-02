import type { Metadata } from "next";

import { ContactView } from "@/views/admin/contact";

export const metadata: Metadata = { title: "Contact" };

export default async function DeskContactPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ContactView id={id} />;
}
