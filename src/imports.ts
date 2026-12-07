import { readFile } from "node:fs/promises"
import { pool } from "./db.ts"

const data = JSON.parse(await readFile("data/notion.json", "utf8"))
let imported = 0

for (const feature of data.features) {
    const result = await pool.query(
        `insert into features (project_id, code, title, status)
        select id, $2, $3, $4 from projects where name = $1
        on conflict (code) do update set title = excluded.title, status = excluded.status`, [data.project, feature.code, feature.title, feature.status]
    )
    imported += result.rowCount ?? 0
}

for (const task of data.tasks) {
    const result = await pool.query(
        `insert into tasks (project_id, feature_id, code, title, status, verification, commit_hash)
        select project_id, id, $2, $3, $4, $5, $6 from features where code = $1
        on conflict (code) do update set title = excluded.title, status = excluded.status, verification = excluded.verification, commit_hash = excluded.commit_hash`,
        [task.featureCode, task.code, task.title, task.status, task.verification, task.commit]
    )
    imported += result.rowCount ?? 0
}

console.log(`Imported ${imported} rows`)
await pool.end()
