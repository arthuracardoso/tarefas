create table features (
    id          bigint generated always as identity primary key,
    project_id  bigint not null references projects(id),
    code        text not null unique,
    title       text not null,
    status      text not null default 'backlog' check(status in ('backlog', 'specify', 'design', 'tasks', 'execute', 'review', 'done')),
    created_at  timestamptz not null default now()
);

alter table tasks
    add column feature_id   bigint references features(id),
    add column code         text unique,
    add column verification text,
    add column commit_hash  text;
