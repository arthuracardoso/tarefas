alter table tasks
    add column tag_project_id bigint references projects(id);
