import { useState } from "react"
import type { FormEvent } from "react"
import type { Feature, FeatureChanges, FeatureStatus, NewFeature, Priority, Project, Task } from "../../src/types.ts"
import { dueClass, formatDate, projectColor } from "./api.ts"
import { featureColumns } from "./columns.ts"
import Dialog from "./Dialog.tsx"

interface FeatureCardProps {
  feature: Feature
  project: Project | undefined
  tasks: Task[]
}

export function FeatureCard({ feature, project, tasks }: FeatureCardProps) {
  const done = tasks.filter((task) => task.status === "done").length

  return (
    <>
      <div className="labels">
        {project && <span className="label" style={{ background: projectColor(project.id) }}>{project.name}</span>}
        {feature.priority && <span className={`label ${feature.priority}`}>{feature.priority}</span>}
        {feature.area && <span className="label area">{feature.area}</span>}
      </div>
      <p>{feature.title}</p>
      <footer>
        <span>{feature.code}</span>
        {tasks.length > 0 && <span title="Tasks done">{done}/{tasks.length}</span>}
        {feature.targetDate && (
          <span className={dueClass(feature.targetDate, feature.status === "done")}>{formatDate(feature.targetDate)}</span>
        )}
        {feature.spec && <span title="Has a spec">spec</span>}
        {feature.pr && <span title={feature.pr}>PR</span>}
      </footer>
    </>
  )
}

interface FeatureComposerProps {
  projects: Project[]
  initialProject: number | undefined
  onAdd: (feature: NewFeature) => Promise<boolean>
  onClose: () => void
}

export function FeatureComposer({ projects, initialProject, onAdd, onClose }: FeatureComposerProps) {
  const [title, setTitle] = useState("")
  const [projectId, setProjectId] = useState(initialProject)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim() || projectId === undefined) return
    if (await onAdd({ projectId, title: title.trim() })) setTitle("")
  }

  return (
    <form className="composer" onSubmit={submit}
      onKeyDown={(event) => { if (event.key === "Escape") onClose() }}>
      <textarea aria-label="Title" placeholder="Title for this feature" autoFocus required value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }
        }} />
      <select aria-label="Project" value={projectId} onChange={(event) => setProjectId(Number(event.target.value))}>
        {projects.map((project) => (<option key={project.id} value={project.id}>{project.name}</option>))}
      </select>
      <div className="actions">
        <button type="submit" className="primary">Add feature</button>
        <button type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

interface FeatureDialogProps {
  feature: Feature
  project: Project | undefined
  tasks: Task[]
  onSave: (changes: FeatureChanges) => Promise<boolean>
  onClose: () => void
}

export function FeatureDialog({ feature, project, tasks, onSave, onClose }: FeatureDialogProps) {
  const [original] = useState(feature)
  const [title, setTitle] = useState(feature.title)
  const [status, setStatus] = useState(feature.status)
  const [priority, setPriority] = useState<string>(feature.priority ?? "")
  const [area, setArea] = useState(feature.area ?? "")
  const [startDate, setStartDate] = useState(feature.startDate ?? "")
  const [targetDate, setTargetDate] = useState(feature.targetDate ?? "")
  const [branch, setBranch] = useState(feature.branch ?? "")
  const [pr, setPr] = useState(feature.pr ?? "")
  const [spec, setSpec] = useState(feature.spec ?? "")
  const [design, setDesign] = useState(feature.design ?? "")

  async function save() {
    const changes: FeatureChanges = {}
    if (title.trim() !== original.title) changes.title = title.trim()
    if (status !== original.status) changes.status = status
    if (priority !== (original.priority ?? "")) changes.priority = (priority || null) as Priority | null
    if (area !== (original.area ?? "")) changes.area = area || null
    if (startDate !== (original.startDate ?? "")) changes.startDate = startDate || null
    if (targetDate !== (original.targetDate ?? "")) changes.targetDate = targetDate || null
    if (branch !== (original.branch ?? "")) changes.branch = branch || null
    if (pr !== (original.pr ?? "")) changes.pr = pr || null
    if (spec !== (original.spec ?? "")) changes.spec = spec || null
    if (design !== (original.design ?? "")) changes.design = design || null
    return Object.keys(changes).length === 0 || onSave(changes)
  }

  return (
    <Dialog onSave={save} onClose={onClose}>
      <p className="context">{feature.code} · {project?.name}</p>
      <label>Title
        <input required value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <div className="row">
        <label>Status
          <select value={status} onChange={(event) => setStatus(event.target.value as FeatureStatus)}>
            {featureColumns.map((column) => (<option key={column.status} value={column.status}>{column.title}</option>))}
          </select>
        </label>
        <label>Priority
          <select value={priority} onChange={(event) => setPriority(event.target.value)}>
            <option value="">None</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label>Area
          <input value={area} onChange={(event) => setArea(event.target.value)} />
        </label>
      </div>
      <div className="row">
        <label>Start date
          <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
        </label>
        <label>Target date
          <input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
        </label>
      </div>
      <div className="row">
        <label>Branch
          <input value={branch} onChange={(event) => setBranch(event.target.value)} />
        </label>
        <label>PR
          <input value={pr} placeholder="https://github.com/..." onChange={(event) => setPr(event.target.value)} />
        </label>
      </div>
      {/^https?:\/\//.test(pr) && <a href={pr} target="_blank" rel="noreferrer">Open PR</a>}
      <label>Spec
        <textarea className="document" rows={10} value={spec} onChange={(event) => setSpec(event.target.value)} />
      </label>
      <label>Design
        <textarea className="document" rows={10} value={design} onChange={(event) => setDesign(event.target.value)} />
      </label>
      {tasks.length > 0 && (
        <details>
          <summary>Tasks ({tasks.length})</summary>
          <ul>
            {tasks.map((task) => (
              <li key={task.id}>{task.code ?? `#${task.id}`} [{task.status}] {task.title}</li>
            ))}
          </ul>
        </details>
      )}
    </Dialog>
  )
}
