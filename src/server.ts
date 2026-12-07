import Fastify from "fastify"
import { pool } from "./db.ts"
import type { Project } from "./types.ts"

const app = Fastify({ logger: true })

app.get("/projects", async () => {
    const result = await pool.query<Project>("select id, name, kind from projects")
    return result.rows
})

await app.listen({ port: 3333 })
