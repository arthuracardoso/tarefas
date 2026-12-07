import { useEffect, useState } from "react"
import type { Task, Status } from "../../src/types.ts"

const statuses: Status[] = ["todo", "in_progress", "done"]
const nextStatus: Record<Status, Status> = {
  todo: "in_progress",
  in_progress: "done",
  done: "todo"
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    fetch("/api/tasks")
      .then((response) => response.json())
      .then((data: Task[]) => setTasks(data))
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

  return (
    <main>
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
