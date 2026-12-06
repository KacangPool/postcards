-- Recipes (v2). Run once in Supabase: SQL Editor -> New query -> paste all -> Run.
-- components holds the dish's parts as JSON:
--   [{ "name": "Chili sauce", "tool": "Blender", "method": "Kisar",
--      "prep": [{ "item": "3 shallots", "cut": "Hiris" }],
--      "steps": [{ "action": "blend", "ingredients": ["10 dried chilies", "3 shallots"] }] }]
-- tool, method and prep are optional and need no change to the table (it's JSON).

create table recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  category text not null check (category in ('main', 'dessert', 'drinks', 'appetizer')),
  photo_path text,
  notes text,
  components jsonb not null default '[]',
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on recipes to authenticated;
alter table recipes enable row level security;
create policy "own recipes" on recipes for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
