import { useState } from "react"
import type { FormEvent } from "react"
import type { Feature, NewTask, Project, Status, Task, TaskChanges } from "../../src/types.ts"
import { dueClass, formatDate, projectColor } from "./api.ts"
import { taskColumns } from "./columns.ts"
import Dialog from "./Dialog.tsx"

interface TaskCardProps {
  task: Task
  project: Project | undefined
  feature: Feature | undefined
  tag: Project | undefined
}

export function TaskCard({ task, project, feature, tag }: TaskCardProps) {
  return (
    <>
      <div className="labels">
        {project && <span className="label" style={{ background: projectColor(project.id) }}>{project.name}</span>}
        {feature && <span className="label feature" title={feature.title}>{feature.code}</span>}
        {tag && <span className="label tag" style={{ color: projectColor(tag.id) }}>{tag.name}</span>}
      </div>
      <p>{task.title}</p>
      <footer>
        <span>{task.code ?? `#${task.id}`}</span>
        {task.dueDate && (
          <span className={dueClass(task.dueDate, task.status === "done")}>{formatDate(task.dueDate)}</span>
        )}
        {task.verification && <span title="Has verification notes">≡</span>}
      </footer>
    </>
  )
}

interface TaskComposerProps {
  projects: Project[]
  features: Feature[]
  initialProject: number | undefined
  onAdd: (task: NewTask) => Promise<boolean>
  onClose: () => void
}

export function TaskComposer({ projects, features, initialProject, onAdd, onClose }: TaskComposerProps) {
  const [title, setTitle] = useState("")
  const [projectId, setProjectId] = useState(initialProject)
  const [featureId, setFeatureId] = useState("")
  const [tagId, setTagId] = useState("")

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim() || projectId === undefined) return
    const added = await onAdd({ projectId, title: title.trim(), featureId: featureId ? Number(featureId) : null, tagProjectId: tagId ? Number(tagId) : null })
    if (added) setTitle("")
  }

  return (
    <form className="composer" onSubmit={submit}
      onKeyDown={(event) => { if (event.key === "Escape") onClose() }}>
      <textarea aria-label="Title" placeholder="Title for this card" autoFocus required value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }
        }} />
      <select aria-label="Project" value={projectId}
        onChange={(event) => { setProjectId(Number(event.target.value)); setFeatureId("") }}>
        {projects.map((project) => (<option key={project.id} value={project.id}>{project.name}</option>))}
      </select>
      <select aria-label="Feature" value={featureId} onChange={(event) => setFeatureId(event.target.value)}>
        <option value="">No feature</option>
        {features.filter((f) => f.projectId === projectId).map((feature) => (
          <option key={feature.id} value={feature.id}>{feature.code} {feature.title}</option>
        ))}
      </select>
      <select aria-label="Tag" value={tagId} onChange={(event) => setTagId(event.target.value)}>
        <option value="">No tag</option>
        {projects.map((project) => (<option key={project.id} value={project.id}>{project.name}</option>))}
      </select>
      <div className="actions">
        <button type="submit" className="primary">Add card</button>
        <button type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

interface TaskDialogProps {
  task: Task
  project: Project | undefined
  feature: Feature | undefined
  projects: Project[]
  onSave: (changes: TaskChanges) => Promise<boolean>
  onDelete: () => Promise<boolean>
  onClose: () => void
}

export function TaskDialog({ task, project, feature, projects, onSave, onDelete, onClose }: TaskDialogProps) {
  const [original] = useState(task)
  const [title, setTitle] = useState(task.title)
  const [status, setStatus] = useState(task.status)
  const [dueDate, setDueDate] = useState(task.dueDate ?? "")
  const [verification, setVerification] = useState(task.verification ?? "")
  const [commit, setCommit] = useState(task.commit ?? "")
  const [tagId, setTagId] = useState(String(task.tagProjectId ?? ""))

  async function save() {
    const changes: TaskChanges = {}
    if (title.trim() !== original.title) changes.title = title.trim()
    if (status !== original.status) changes.status = status
    if (dueDate !== (original.dueDate ?? "")) changes.dueDate = dueDate || null
    if (verification !== (original.verification ?? "")) changes.verification = verification || null
    if (commit !== (original.commit ?? "")) changes.commit = commit || null
    if (tagId !== String(original.tagProjectId ?? "")) changes.tagProjectId = tagId ? Number(tagId) : null
    return Object.keys(changes).length === 0 || onSave(changes)
  }

  return (
    <Dialog onSave={save} onDelete={onDelete} onClose={onClose}>
      <p className="context">
        {task.code ?? `#${task.id}`} · {project?.name}{feature && ` · ${feature.code} ${feature.title}`}
      </p>
      <label>Title
        <input required value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <div className="row">
        <label>Status
          <select value={status} onChange={(event) => setStatus(event.target.value as Status)}>
            {taskColumns.map((column) => (<option key={column.status} value={column.status}>{column.title}</option>))}
          </select>
        </label>
        <label>Due date
          <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </label>
      </div>
      <label>Tag
        <select value={tagId} onChange={(event) => setTagId(event.target.value)}>
          <option value= "">No tag</option>
          {projects.map((project) => (<option key={project.id} value={project.id}>{project.name}</option>))}
        </select>
      </label>
      <label>Verification
        <textarea rows={8} value={verification} onChange={(event) => setVerification(event.target.value)} />
      </label>
      <label>Commit
        <input value={commit} onChange={(event) => setCommit(event.target.value)} />
      </label>
    </Dialog>
  )
}
