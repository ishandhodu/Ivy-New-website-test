import { DeskFrame } from "@/views/admin/shell";

/** Every signed-in desk page shares the shell (ADR-0050). */
export default function DeskLayout({ children }: { children: React.ReactNode }) {
  return <DeskFrame>{children}</DeskFrame>;
}
