import type { Metadata } from "next";

import { TasksView } from "@/views/admin/tasks";

export const metadata: Metadata = { title: "Tasks" };

export default function DeskTasksPage() {
  return <TasksView />;
}
