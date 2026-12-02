import type { TaskItem } from "@/components/admin/task-list";
import type { Task } from "@/lib/desk/db/schema";

/** A task row for the client list (dates as ISO strings). */
export const toTaskItem = (t: Task & { leadRef?: string | null; contactName?: string | null }): TaskItem => ({
  id: t.id,
  title: t.title,
  dueAt: t.dueAt?.toISOString() ?? null,
  doneAt: t.doneAt?.toISOString() ?? null,
  leadId: t.leadId,
  leadRef: t.leadRef ?? null,
  contactName: t.contactName ?? null,
});
