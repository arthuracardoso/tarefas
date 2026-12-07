
export type ProjectKind = "work" | "personal"
export type Status = "todo" | "in_progress" | "done"

export interface Project {
    id: number,
    name: string,
    kind: ProjectKind
}

export interface Task {
    projectId: number,
    id: number,
    title: string,
    status: Status,
    dueDate: string | null
}

export interface NewTask {
    projectId: number,
    title: string,
    dueDate?: string
}
