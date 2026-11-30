-- Run ONCE in Supabase > SQL Editor. (Only needed for the online/Vercel version.)
create table if not exists records (
  coll text not null,
  id   text not null,
  data jsonb not null,
  primary key (coll, id)
);
-- Nobody can read it from a browser; only the app's server (service role key) can.
alter table records enable row level security;
