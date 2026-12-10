import { readFile } from "node:fs/promises"
import { pool } from "./db.ts"

const [command, first, second, third] = process.argv.slice(2)
const byTask = "code = $1 or id::text = $1"
const isFeature = /^(FEAT|CC)-\d+$/.test(first ?? "")
const featureFields = new Map([
    ["priority", "priority"],
    ["area", "area"],
    ["start", "start_date"],
    ["target", "target_date"],
    ["branch", "branch"],
    ["pr", "pr"],
    ["spec", "spec"],
    ["design", "design"]
])

if (command === "list") {
    const result = await pool.query(
        `select coalesce(t.code, '#' || t.id) as ref, p.name as project, tag.name as tag, t.status, t.title
        from tasks t
        join projects p on p.id = t.project_id
        left join projects tag on tag.id = t.tag_project_id
        left join features f on f.id = t.feature_id
        where t.status <> 'done' and ($1::text is null or f.code = $1 or p.name = $1)
        order by p.name, t.id`,
        [first ?? null]
    )
    for (const task of result.rows) {
        const tag = task.tag ? `[${task.tag}] ` : ""
        console.log(`${task.ref} [${task.status}] ${task.project}: ${tag}${task.title}`)
    }
} else if (command === "show" && isFeature) {
    const result = await pool.query("select * from features where code = $1", [first])
    const feature = result.rows[0]
    if (!feature) {
        console.log(`Feature not found: ${first}`)
    } else {
        console.log(`${feature.code} [${feature.status}] ${feature.title}`)
        for (const [name, column] of featureFields) {
            if (feature[column]) console.log(`${name}: ${feature[column]}`)
        }
    }
} else if ((command === "set" || command === "load") && isFeature && second && third !== undefined) {
    const column = featureFields.get(second)
    if (!column) {
        console.log(`Unknown field: ${second}. Use one of: ${[...featureFields.keys()].join(", ")}`)
    } else {
        const value = command === "load" ? await readFile(third, "utf8") : third
        const result = await pool.query(`update features set ${column} = $2 where code = $1`, [first, value || null])
        console.log(result.rowCount === 1 ? `${first} ${second} saved` : `Feature not found: ${first}`)
    }
} else if (command === "show" && first) {
    const result = await pool.query(
        `select coalesce(code, '#' || id) as ref, status, title, verification, commit_hash
        from tasks where ${byTask}`,
        [first]
    )
    const task = result.rows[0]
    console.log(task
        ? `${task.ref} [${task.status}] ${task.title}\nVerification: ${task.verification}\nCommit: ${task.commit_hash}`
        : `Task not found: ${first}`)
} else if (command === "add" && /^[A-Z]+-\d+$/.test(first ?? "") && second) {
    const result = await pool.query(
        `insert into tasks (project_id, feature_id, title, code)
        select f.project_id, f.id, $2,
            case when f.code like 'CC-%'
                then 'CCT-' || (select coalesce(max(split_part(code, '-', 2)::int), 0) + 1 from tasks where code like 'CCT-%')
                else 'F' || split_part(f.code, '-', 2) || '-T' ||
                    (select coalesce(max(substring(code from '-T([0-9]+)')::int), 0) + 1 from tasks where feature_id = f.id)
            end
        from features f
        where f.code = $1
        returning code`,
        [first!, second]
    )
    console.log(result.rows[0] ? `Added ${result.rows[0].code}` : `Feature not found: ${first}`)
} else if (command === "features") {
    const result = await pool.query(
        "select code, status, title from features where status <> 'done' order by project_id, split_part(code, '-', 2)::int"
    )
    for (const feature of result.rows) {
        console.log(`${feature.code} [${feature.status}] ${feature.title}`)
    }
} else if (command === "feature" && first && second) {
    const result = await pool.query("update features set status = $2 where code = $1", [first, second])
    console.log(result.rowCount === 1 ? `${first} -> ${second}` : `Feature not found: ${first}`)
} else if (command === "new-feature" && first && second) {
    const result = await pool.query(
        `insert into features (project_id, title, code)
        select p.id, $2, x.prefix || '-' ||
            (select coalesce(max(split_part(code, '-', 2)::int), 0) + 1 from features where code like x.prefix || '-%')
        from projects p
        cross join lateral (select case when p.name = 'Controle Cartao' then 'CC' else 'FEAT' end as prefix) x
        where p.name = $1
        returning code`,
        [first, second]
    )
    console.log(result.rows[0] ? `Added ${result.rows[0].code}` : `Project not found: ${first}`)
} else if (command === "add" && first && second) {
    const result = await pool.query(
        `insert into tasks (project_id, title)
        select id, $2 from projects where name = $1
        returning id`,
        [first, second]
    )
    const task = result.rows[0]
    console.log(task ? `Added #${task.id}` : `Project not found: ${first}`)

} else if ((command === "start" || command === "done") && first) {
    const status = command === "start" ? "in_progress" : "done"
    const result = await pool.query(`update tasks set status = $2 where ${byTask}`, [first, status])
    console.log(result.rowCount === 1 ? `${first} -> ${status}` : `Task not found: ${first}`)

} else if (command === "note" && first && second) {
    const result = await pool.query(
        `update tasks set
            verification = concat_ws(chr(10), verification, $2::text),
            commit_hash = nullif(concat_ws(', ', commit_hash, $3::text), '')
        where ${byTask}`,
        [first, second, third ?? null]
    )
    console.log(result.rowCount === 1 ? `Noted ${first}` : `Task not found: ${first}`)

} else if (command === "tag" && first && second) {
    const result = await pool.query(
        `update tasks set tag_project_id = p.id
        from projects p
        where p.name = $2 and (tasks.code = $1 or tasks.id::text = $1)`,
        [first, second]
    )
    console.log(result.rowCount === 1 ? `${first} tagged ${second}` : "Task or project not found")

} else if (command === "new-project" && first && second) {
    await pool.query("insert into projects (name, kind) values ($1, $2)", [first, second])
    console.log(`Added project ${first}`)

} else {
    console.log(`Usage: cli.ts <command>
  list [feature or project] | show <task or feature> | features
  add <project or feature> "<title>" | start <task> | done <task> | note <task> "<text>" [commit] | tag <task> <project>
  new-project <name> <work|personal> | new-feature <project> "<title>" | feature <code> <status>
  set <feature> <field> "<value>" | load <feature> <spec|design> <file>`)
}

await pool.end()
