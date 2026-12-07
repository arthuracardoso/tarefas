import type { FeatureStatus, Status } from "../../src/types.ts"

export const taskColumns: { status: Status; title: string }[] = [
  { status: "todo", title: "To do" },
  { status: "in_progress", title: "In progress" },
  { status: "done", title: "Done" }
]

export const featureColumns: { status: FeatureStatus; title: string }[] = [
  { status: "backlog", title: "Backlog" },
  { status: "specify", title: "Specify" },
  { status: "design", title: "Design" },
  { status: "tasks", title: "Tasks" },
  { status: "execute", title: "Execute" },
  { status: "review", title: "Review" },
  { status: "done", title: "Done" }
]
