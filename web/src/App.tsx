import { useEffect, useState } from "react"
import type { Task, Status } from "../../src/types.ts"

const statuses: Status[] = ["todo", "in_progress", "done"]

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    fetch("/api/tasks")
      .then((response) => response.json())
      .then((data: Task[]) => setTasks(data))
  }, [])

  return (
    <main>
      {statuses.map((status) => (
        <section key={status}>
          <h2>{status}</h2>
          <ul>
            {tasks
              .filter((task) => task.status === status)
              .map((task) => (
                <li key={task.id}>{task.title}</li>
              ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
