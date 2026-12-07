import { pool } from "./db.ts"

const [command, first, second, third] = process.argv.slice(2)
const byTask = "code = $1 or id::text = $1"

if (command === "list") {
    const result = await pool.query(
        `select coalesce(t.code, '#' || t.id) as ref, p.name as project, t.status, t.title
        from tasks t
        join projects p on p.id = t.project_id
        left join features f on f.id = t.feature_id
        where t.status <> 'done' and ($1::text is null or f.code = $1)
        order by p.name, t.id`,
        [first ?? null]
    )
    for (const task of result.rows) {
        console.log(`${task.ref} [${task.status}] ${task.project}: ${task.title}`)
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
} else if (command === "add" && first?.startsWith("FEAT-") && second) {
    const result = await pool.query(
        `insert into tasks (project_id, feature_id, title, code)
        select f.project_id, f.id, $2,
            'F' || split_part(f.code, '-', 2) || '-T' || (coalesce(max(substring(t.code from '-T([0-9]+)')::int), 0) + 1)
        from features f
        left join tasks t on t.feature_id = f.id
        where f.code = $1
        group by f.id
        returning code`,
        [first, second]
    )
    console.log(result.rows[0] ? `Added ${result.rows[0].code}` : `Feature not found: ${first}`)
} else if (command === "features") {
    const result = await pool.query(
        "select code, status, title from features where status <> 'done' order by split_part(code, '-', 2)::int"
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
        select id, $2, 'FEAT-' || (select coalesce(max(split_part(code, '-', 2)::int), 0) + 1 from features)
        from projects where name = $1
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
} else {
    console.log('Usage: cli.ts list [feature] | show <task> | add <project> "<title>" | start <task> | done <task> | note <task> "<text>" [commit]')
}

await pool.end()
