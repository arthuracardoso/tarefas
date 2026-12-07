import Fastify from "fastify"
import { pool } from "./db.ts"
import type { Project, Task, NewTask } from "./types.ts"

const app = Fastify({ logger: true })

const newTaskSchema = {
    body: {
        type: "object",
        required: ["projectId", "title"],
        properties: {
            projectId: { type: "integer" },
            title: { type: "string", minLength: 1 },
            dueDate: { type: "string", format: "date" }
        }
    }
}

app.get("/projects", async () => {
    const result = await pool.query<Project>("select id, name, kind from projects")
    return result.rows
})

app.get("/tasks", async () => {
    const result = await pool.query<Task>('select id, project_id as "projectId", title, status, due_date as "dueDate" from tasks')
    return result.rows
})

app.post<{ Body: NewTask }>(
    "/tasks",
    {schema: newTaskSchema},
    async (request, reply) => {
    const { projectId, title, dueDate } = request.body
    const result = await pool.query<Task>(
        `insert into tasks (project_id, title, due_date) values ($1, $2, $3) returning id, project_id as "projectId", title, status, due_date as "dueDate"`, [projectId, title, dueDate]
    )
    reply.code(201)
    return result.rows[0]
})


await app.listen({ port: 3333 })
