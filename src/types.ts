export type ProjectKind = "work" | "personal"
export type Status = "todo" | "in_progress" | "done"
export type FeatureStatus = "backlog" | "specify" | "design" | "tasks" | "execute" | "review" | "done"
export type Priority = "low" | "medium" | "high"

export interface Project {
    id: number,
    name: string,
    kind: ProjectKind
}

export interface Feature {
    id: number,
    projectId: number,
    code: string,
    title: string,
    status: FeatureStatus,
    spec: string | null,
    design: string | null,
    branch: string | null,
    pr: string | null,
    priority: Priority | null,
    area: string | null,
    startDate: string | null,
    targetDate: string | null
}

export interface Task {
    id: number,
    projectId: number,
    featureId: number | null,
    code: string | null,
    title: string,
    status: Status,
    dueDate: string | null,
    verification: string | null,
    commit: string | null,
    tagProjectId: number | null
}

export interface NewTask {
    projectId: number,
    title: string,
    status?: Status,
    featureId?: number | null,
    dueDate?: string,
    tagProjectId?: number | null
}

export interface NewFeature {
    projectId: number,
    title: string,
    status?: FeatureStatus
}

export type TaskChanges = Partial<Pick<Task, "title" | "status" | "dueDate" | "verification" | "commit" | "tagProjectId">>
export type FeatureChanges = Partial<Omit<Feature, "id" | "projectId" | "code">>
