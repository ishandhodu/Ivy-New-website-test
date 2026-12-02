import { TaskAddForm } from "@/components/admin/task-add-form";
import { TaskList, type TaskItem } from "@/components/admin/task-list";
import { getDeskDb } from "@/lib/desk/db/client";
import { DESK_TIME_ZONE } from "@/lib/desk/format";
import { listTasks } from "@/lib/desk/queries";

import { Empty, NotConnected, PageHeader, Panel } from "./parts";
import { toTaskItem } from "./serialize";

/** The Boston calendar day of a date, `YYYY-MM-DD`. */
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: DESK_TIME_ZONE });

/** `/admin/tasks`: every follow-up, grouped by when it's due (ADR-0050). */
export const TasksView = async () => {
  const db = getDeskDb();
  if (!db) return <NotConnected />;
  const { open, done } = await listTasks(db);
  const now = new Date();
  const today = dayKey(now);

  const groups: { title: string; items: TaskItem[]; tone?: "danger" }[] = [
    { title: "Overdue", items: open.filter((t) => t.dueAt && t.dueAt < now).map(toTaskItem), tone: "danger" },
    { title: "Today", items: open.filter((t) => t.dueAt && t.dueAt >= now && dayKey(t.dueAt) === today).map(toTaskItem) },
    { title: "Upcoming", items: open.filter((t) => t.dueAt && dayKey(t.dueAt) > today).map(toTaskItem) },
    { title: "No date", items: open.filter((t) => !t.dueAt).map(toTaskItem) },
  ];

  return (
    <>
      <PageHeader title="Tasks" lede={`${open.length} open · ${groups[0].items.length} overdue`} />
      <div className="flex flex-col gap-[1rem]">
        <Panel title="Add a task">
          <TaskAddForm />
        </Panel>
        <div className="grid gap-[1rem] lg:grid-cols-2">
          {groups.map((g) => (
            <Panel key={g.title} title={`${g.title} (${g.items.length})`} className={g.tone === "danger" && g.items.length ? "border-desk-danger-soft" : ""}>
              {g.items.length ? <TaskList tasks={g.items} /> : <Empty>Nothing here.</Empty>}
            </Panel>
          ))}
        </div>
        <Panel title={`Done (last ${done.length})`}>
          {done.length ? <TaskList tasks={done.map(toTaskItem)} /> : <Empty>Finished tasks show here.</Empty>}
        </Panel>
      </div>
    </>
  );
};
