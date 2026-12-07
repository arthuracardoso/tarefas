import { useEffect, useState } from "react"
import type { Task, Status, Project } from "../../src/types.ts"

const statuses: Status[] = ["todo", "in_progress", "done"]
const nextStatus: Record<Status, Status> = {
  todo: "in_progress",
  in_progress: "done",
  done: "todo"
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])

  useEffect(() => {
    fetch("/api/tasks")
      .then((response) => response.json())
      .then((data: Task[]) => setTasks(data))
    fetch("/api/projects")
      .then((response) => response.json())
      .then((data: Project[]) => setProjects(data))
  }, [])

  async function changeStatus(task: Task) {
    const response = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus[task.status]})
    })
    const updated: Task = await response.json()
    setTasks(tasks.map( (t) => (t.id === updated.id ? updated : t)))
  }

  async function createTask(formData: FormData) {
    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: Number(formData.get("projectId")),
        title: formData.get("title")
      })
    })
    const created: Task = await response.json()
    setTasks([...tasks, created])
  }

  return (
    <main>
      <form action={createTask}>
        <input name="title" placeholder="Title" required></input>
        <select name="projectId">
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
        <button type="submit">Add</button>
      </form>
      {statuses.map((status) => (
        <section key={status}>
          <h2>{status}</h2>
          <ul>
            {tasks
              .filter((task) => task.status === status)
              .map((task) => (
                <li key={task.id}>
                  {task.title} <button onClick={() => changeStatus(task)}>Next</button></li>
              ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
