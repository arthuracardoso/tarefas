alter table features
    add column spec        text,
    add column design      text,
    add column branch      text,
    add column pr          text,
    add column priority    text check(priority in ('low', 'medium', 'high')),
    add column area        text,
    add column start_date  date,
    add column target_date date;
