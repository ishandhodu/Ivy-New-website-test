import { deskMetadata, deskViewport } from "@/views/admin/metadata";

export const metadata = deskMetadata;
export const viewport = deskViewport;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
