import Fastify from "fastify"
import { pool } from "./db.ts"
import type { Project, Task, NewTask, Status } from "./types.ts"

const app = Fastify({ logger: true })
const taskColumns = `id, project_id as "projectId", title, status, due_date as "dueDate"`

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

const updateTaskSchema = {
    body: {
        type: "object",
        required: ["status"],
        properties: {
            status: { type: "string", enum: ["todo", "in_progress", "done"] }
        }
    }
}

app.get("/projects", async () => {
    const result = await pool.query<Project>("select id, name, kind from projects")
    return result.rows
})

app.get("/tasks", async () => {
    const result = await pool.query<Task>(`select ${taskColumns} from tasks`)
    return result.rows
})

app.post<{ Body: NewTask }>(
    "/tasks",
    {schema: newTaskSchema},
    async (request, reply) => {
    const { projectId, title, dueDate } = request.body
    const result = await pool.query<Task>(
        `insert into tasks (project_id, title, due_date) values ($1, $2, $3) returning ${taskColumns}`, [projectId, title, dueDate]
    )
    reply.code(201)
    return result.rows[0]
})

app.patch< {Params: {id: string }; Body: { status: Status }}>(
    "/tasks/:id",
    { schema: updateTaskSchema },
    async (request, reply) => {
        const result = await pool.query<Task>(
            `update tasks set status = $1 where id = $2 returning ${taskColumns}`, [request.body.status, request.params.id]
        )
        if (result.rowCount === 0) {
            reply.code(404)
            return { message: "Task not found" }
        }
        return result.rows[0]
    }
)


await app.listen({ port: 3333 })
