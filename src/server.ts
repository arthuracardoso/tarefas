import Fastify from "fastify"
import type { QueryResultRow } from "pg"
import { pool } from "./db.ts"
import type { Feature, FeatureChanges, NewFeature, NewTask, Project, Task, TaskChanges } from "./types.ts"
import fastifyStatic from "@fastify/static"
import { fileURLToPath } from "node:url"

const app = Fastify({
    logger: true,
    ajv: { customOptions: { removeAdditional: false} },
    rewriteUrl: request => request.url!.replace(/^\/api/,"")
})

await app.register(fastifyStatic, { root: fileURLToPath( new URL("../web/dist", import.meta.url))})

const taskColumns = `id, project_id as "projectId", feature_id as "featureId", code, title, status,
    due_date as "dueDate", verification, commit_hash as "commit", tag_project_id as "tagProjectId"`
const featureColumns = `id, project_id as "projectId", code, title, status, spec, design, branch, pr,
    priority, area, start_date as "startDate", target_date as "targetDate"`

const taskFields: Record<string, string> = {
    title: "title",
    status: "status",
    dueDate: "due_date",
    verification: "verification",
    commit: "commit_hash",
    tagProjectId: "tag_project_id"
}
const featureFields: Record<string, string> = {
    title: "title",
    status: "status",
    spec: "spec",
    design: "design",
    branch: "branch",
    pr: "pr",
    priority: "priority",
    area: "area",
    startDate: "start_date",
    targetDate: "target_date"
}

const titleSchema = { type: "string", minLength: 1 }
const tagSchema = { type: ["integer", "null"]}
const textSchema = { type: ["string", "null"] }
const dateSchema = { type: ["string", "null"], format: "date" }
const taskStatusSchema = { type: "string", enum: ["todo", "in_progress", "done"] }
const featureStatusSchema = {
    type: "string",
    enum: ["backlog", "specify", "design", "tasks", "execute", "review", "done"]
}

const idSchema = {
    type: "object",
    properties: { id: { type: "integer" } }
}

const newTaskSchema = {
    body: {
        type: "object",
        required: ["projectId", "title"],
        properties: {
            projectId: { type: "integer" },
            title: titleSchema,
            status: taskStatusSchema,
            featureId: { type: ["integer", "null"] },
            dueDate: { type: "string", format: "date" },
            tagProjectId: tagSchema
        }
    }
}

const newFeatureSchema = {
    body: {
        type: "object",
        required: ["projectId", "title"],
        properties: {
            projectId: { type: "integer" },
            title: titleSchema,
            status: featureStatusSchema
        }
    }
}

const updateSchema = (properties: object) => ({
    params: idSchema,
    body: { type: "object", minProperties: 1, additionalProperties: false, properties }
})

const updateTaskSchema = updateSchema({
    title: titleSchema,
    status: taskStatusSchema,
    dueDate: dateSchema,
    verification: textSchema,
    commit: textSchema,
    tagProjectId: tagSchema
})

const updateFeatureSchema = updateSchema({
    title: titleSchema,
    status: featureStatusSchema,
    spec: textSchema,
    design: textSchema,
    branch: textSchema,
    pr: textSchema,
    priority: { type: ["string", "null"], enum: ["low", "medium", "high", null] },
    area: textSchema,
    startDate: dateSchema,
    targetDate: dateSchema
})

async function updateRow<Row extends QueryResultRow>(
    table: "tasks" | "features",
    fields: Record<string, string>,
    returning: string,
    id: number,
    changes: object
) {
    const entries = Object.entries(changes)
    const assignments = entries.map(([field], index) => `${fields[field]} = $${index + 2}`)
    const result = await pool.query<Row>(
        `update ${table} set ${assignments.join(", ")} where id = $1 returning ${returning}`,
        [id, ...entries.map(([, value]) => value)]
    )
    return result.rows[0]
}

app.get("/projects", async () => {
    const result = await pool.query<Project>("select id, name, kind from projects order by id")
    return result.rows
})

app.get("/features", async () => {
    const result = await pool.query<Feature>(
        `select ${featureColumns} from features order by project_id, split_part(code, '-', 2)::int`
    )
    return result.rows
})

app.get("/tasks", async () => {
    const result = await pool.query<Task>(`select ${taskColumns} from tasks order by id`)
    return result.rows
})

app.post<{ Body: NewTask }>(
    "/tasks",
    { schema: newTaskSchema },
    async (request, reply) => {
        const { projectId, title, status, featureId, dueDate, tagProjectId } = request.body
        const result = await pool.query<Task>(
            `insert into tasks (project_id, feature_id, title, status, due_date, tag_project_id, code)
            select p.id, f.id, $2::text, $3::text, $4::date, $6::bigint,
                case
                    when f.code like 'CC-%'
                        then 'CCT-' || (select coalesce(max(split_part(code, '-', 2)::int), 0) + 1 from tasks where code like 'CCT-%')
                    when f.id is not null
                        then 'F' || split_part(f.code, '-', 2) || '-T' ||
                            (select coalesce(max(substring(code from '-T([0-9]+)')::int), 0) + 1 from tasks where feature_id = f.id)
                end
            from projects p
            left join features f on f.id = $5::bigint and f.project_id = p.id
            where p.id = $1 and ($5::bigint is null or f.id is not null)
            returning ${taskColumns}`,
            [projectId, title, status ?? "todo", dueDate ?? null, featureId ?? null, tagProjectId ?? null]
        )
        if (result.rowCount === 0) {
            reply.code(400)
            return { message: "Unknown project or feature" }
        }
        reply.code(201)
        return result.rows[0]
    }
)

app.post<{ Body: NewFeature }>(
    "/features",
    { schema: newFeatureSchema },
    async (request, reply) => {
        const { projectId, title, status } = request.body
        const result = await pool.query<Feature>(
            `insert into features (project_id, title, status, code)
            select p.id, $2::text, $3::text, x.prefix || '-' ||
                (select coalesce(max(split_part(code, '-', 2)::int), 0) + 1 from features where code like x.prefix || '-%')
            from projects p
            cross join lateral (select case when p.name = 'Controle Cartao' then 'CC' else 'FEAT' end as prefix) x
            where p.id = $1
            returning ${featureColumns}`,
            [projectId, title, status ?? "backlog"]
        )
        if (result.rowCount === 0) {
            reply.code(400)
            return { message: "Unknown project" }
        }
        reply.code(201)
        return result.rows[0]
    }
)

app.patch<{ Params: { id: number }; Body: TaskChanges }>(
    "/tasks/:id",
    { schema: updateTaskSchema },
    async (request, reply) => {
        const task = await updateRow<Task>("tasks", taskFields, taskColumns, request.params.id, request.body)
        if (!task) {
            reply.code(404)
            return { message: "Task not found" }
        }
        return task
    }
)

app.patch<{ Params: { id: number }; Body: FeatureChanges }>(
    "/features/:id",
    { schema: updateFeatureSchema },
    async (request, reply) => {
        const feature = await updateRow<Feature>("features", featureFields, featureColumns, request.params.id, request.body)
        if (!feature) {
            reply.code(404)
            return { message: "Feature not found" }
        }
        return feature
    }
)

app.delete<{ Params: { id: number } }>(
    "/tasks/:id",
    { schema: { params: idSchema } },
    async (request, reply) => {
        const result = await pool.query("delete from tasks where id = $1", [request.params.id])
        if (result.rowCount === 0) {
            reply.code(404)
            return { message: "Task not found" }
        }
        return reply.code(204).send()
    }
)

await app.listen({ port: 3333, host: process.env.HOST ?? "localhost" })
