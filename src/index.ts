import type { Project } from "./types.ts"
import { pool } from "./db.ts"

const result = await pool.query<Project>("select id, name, kind from projects");
console.log(result.rows)
await pool.end();
