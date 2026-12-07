create table projects (
    id          bigint generated always as identity primary key,
    name        text not null unique,
    kind        text not null check(kind in ('work', 'personal')),
    created_at  timestamptz not null default now()
);

create table tasks (
    id          bigint generated always as identity primary key,
    project_id  bigint not null references projects(id),
    title       text not null,
    status      text not null default 'todo' check(status in ('todo', 'in_progress', 'done')),
    due_date    date,
    created_at  timestamptz not null default now()
);
