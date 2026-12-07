import type { Project, Task, ProjectKind } from "./types.ts"

export const tasksByProject = (tasks: Task[], projectId: number): Task[] => tasks.filter(task => task.projectId === projectId);

export function openTasksByKind(kind: ProjectKind, projects: Project[] , tasks: Task[]): Task[] {
    const projectIds = projects.filter(project => project.kind === kind).map(project => project.id)

    return tasks.filter(task => projectIds.includes(task.projectId) && task.status !== "done")
}
