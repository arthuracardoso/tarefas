import { useEffect, useState } from "react"
import type { Feature, FeatureChanges, NewFeature, NewTask, Project, Task, TaskChanges } from "../../src/types.ts"
import { api } from "./api.ts"
import Board from "./Board.tsx"
import { featureColumns, taskColumns } from "./columns.ts"
import { FeatureCard, FeatureComposer, FeatureDialog } from "./Features.tsx"
import { TaskCard, TaskComposer, TaskDialog } from "./Tasks.tsx"

type View = "tasks" | "features"

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [features, setFeatures] = useState<Feature[]>([])
  const [view, setView] = useState<View>("tasks")
  const [projectFilter, setProjectFilter] = useState("all")
  const [kindFilter, setKindFilter] = useState("all")
  const [search, setSearch] = useState("")
  const [openId, setOpenId] = useState<number | null>(null)
  const [error, setError] = useState("")

  async function run(action: () => Promise<void>) {
    try {
      await action()
      setError("")
      return true
    } catch (problem) {
      setError((problem as Error).message)
      return false
    }
  }

  useEffect(() => {
    function load() {
      Promise.all([api<Task[]>("/tasks"), api<Project[]>("/projects"), api<Feature[]>("/features")])
        .then(([loadedTasks, loadedProjects, loadedFeatures]) => {
          setTasks(loadedTasks)
          setProjects(loadedProjects)
          setFeatures(loadedFeatures)
          setError("")
        })
        .catch((problem: Error) => setError(problem.message))
    }
    load()
    window.addEventListener("focus", load)
    return () => window.removeEventListener("focus", load)
  }, [])

  const createTask = (task: NewTask) => run(async () => {
    const created = await api<Task>("/tasks", "POST", task)
    setTasks((current) => [...current, created])
  })

  const updateTask = (id: number, changes: TaskChanges) => run(async () => {
    const updated = await api<Task>(`/tasks/${id}`, "PATCH", changes)
    setTasks((current) => current.map((task) => (task.id === id ? updated : task)))
  })

  const deleteTask = (id: number) => run(async () => {
    await api(`/tasks/${id}`, "DELETE")
    setTasks((current) => current.filter((task) => task.id !== id))
  })

  const createFeature = (feature: NewFeature) => run(async () => {
    const created = await api<Feature>("/features", "POST", feature)
    setFeatures((current) => [...current, created])
  })

  const updateFeature = (id: number, changes: FeatureChanges) => run(async () => {
    const updated = await api<Feature>(`/features/${id}`, "PATCH", changes)
    setFeatures((current) => current.map((feature) => (feature.id === id ? updated : feature)))
  })

  const projectOf = (id: number | null) => projects.find((project) => project.id === id)
  const featureOf = (id: number | null) => features.find((feature) => feature.id === id)
  const tasksOf = (featureId: number) => tasks.filter((task) => task.featureId === featureId)

  const text = search.trim().toLowerCase()
  const matches = (projectId: number, words: string) =>
    (projectFilter === "all" || projectId === Number(projectFilter)) &&
    (kindFilter === "all" || projectOf(projectId)?.kind === kindFilter) &&
    words.toLowerCase().includes(text)
  const initialProject = projectFilter === "all" ? projects[0]?.id : Number(projectFilter)

  const openTask = view === "tasks" ? tasks.find((task) => task.id === openId) : undefined
  const openFeature = view === "features" ? features.find((feature) => feature.id === openId) : undefined

  function switchView(next: View) {
    setView(next)
    setOpenId(null)
  }

  return (
    <>
      <header className="topbar">
        <h1>Board</h1>
        <nav>
          <button aria-pressed={view === "tasks"} onClick={() => switchView("tasks")}>Tasks</button>
          <button aria-pressed={view === "features"} onClick={() => switchView("features")}>Features</button>
        </nav>
        <select aria-label="Project" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}>
          <option value="all">All projects</option>
          {projects.map((project) => (<option key={project.id} value={project.id}>{project.name}</option>))}
        </select>
        <select aria-label="Kind" value={kindFilter} onChange={(event) => setKindFilter(event.target.value)}>
          <option value="all">Work and personal</option>
          <option value="work">Work</option>
          <option value="personal">Personal</option>
        </select>
        <input type="search" aria-label="Search" placeholder="Search title or code" value={search}
          onChange={(event) => setSearch(event.target.value)} />
      </header>

      {error && <p className="error" role="alert">{error}</p>}

      {view === "tasks" ? (
        <Board key="tasks" columns={taskColumns} showEverything={text !== ""}
          items={tasks.filter((task) => matches(task.projectId, `${task.code ?? `#${task.id}`} ${task.title} ${projectOf(task.tagProjectId)?.name ?? ""}`))}
          onMove={(task, status) => void updateTask(task.id, { status })}
          onOpen={(task) => setOpenId(task.id)}
          card={(task) => (
            <TaskCard task={task} project={projectOf(task.projectId)} feature={featureOf(task.featureId)} tag={projectOf(task.tagProjectId)}/>
          )}
          composer={(status, close) => (
            <TaskComposer projects={projects} features={features} initialProject={initialProject}
              onAdd={(task) => createTask({ ...task, status })} onClose={close} />
          )} />
      ) : (
        <Board key="features" columns={featureColumns} showEverything={text !== ""}
          items={features.filter((feature) => matches(feature.projectId, `${feature.code} ${feature.title}`))}
          onMove={(feature, status) => void updateFeature(feature.id, { status })}
          onOpen={(feature) => setOpenId(feature.id)}
          card={(feature) => (
            <FeatureCard feature={feature} project={projectOf(feature.projectId)} tasks={tasksOf(feature.id)} />
          )}
          composer={(status, close) => (
            <FeatureComposer projects={projects} initialProject={initialProject}
              onAdd={(feature) => createFeature({ ...feature, status })} onClose={close} />
          )} />
      )}

      {openTask && (
        <TaskDialog key={openTask.id} task={openTask}
          project={projectOf(openTask.projectId)} feature={featureOf(openTask.featureId)}
          projects={projects}
          onSave={(changes) => updateTask(openTask.id, changes)}
          onDelete={() => deleteTask(openTask.id)}
          onClose={() => setOpenId(null)} />
      )}
      {openFeature && (
        <FeatureDialog key={openFeature.id} feature={openFeature}
          project={projectOf(openFeature.projectId)} tasks={tasksOf(openFeature.id)}
          onSave={(changes) => updateFeature(openFeature.id, changes)}
          onClose={() => setOpenId(null)} />
      )}
    </>
  )
}
