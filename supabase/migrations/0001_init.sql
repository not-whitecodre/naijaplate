-- NaijaPlate schema, version one. Follows ../ai-summit/03-data-model.md.
-- Access model: every table has row level security ON and NO policies, so the
-- public (anon) key can read nothing. All reads and writes go through our server
-- route handlers with the service role key, which check ownership themselves.
-- Money: whole naira. Times: timestamptz (UTC), "today" computed in Africa/Lagos.

create extension if not exists pgcrypto;

-- Reference data -------------------------------------------------------------

create table areas (
  area_id text primary key,
  name text not null,
  centre_lat double precision,
  centre_lng double precision,
  created_at timestamptz not null default now()
);

create table area_links (
  area_id text not null references areas on delete cascade,
  other_area_id text not null references areas on delete cascade,
  approx_walk_minutes int not null check (approx_walk_minutes > 0),
  primary key (area_id, other_area_id),
  check (area_id <> other_area_id)
);

create table dishes (
  dish_id text primary key default ('d_' || substr(gen_random_uuid()::text, 1, 8)),
  name text not null,
  kind text not null check (kind in ('main', 'side', 'fruit', 'snack', 'drink')),
  groups text[] not null default '{}',
  flags text[] not null default '{}',
  avoid_tags text[] not null default '{}',
  possible_avoid_tags text[] not null default '{}',
  tags_source text not null default 'admin' check (tags_source in ('admin', 'agent')),
  notes text
);

create table home_recipes (
  recipe_id text primary key,
  name text not null,
  meal_slots text[] not null,
  groups text[] not null default '{}',
  flags text[] not null default '{}',
  avoid_tags text[] not null default '{}',
  ingredients text not null,
  est_cost_per_portion_ngn int not null check (est_cost_per_portion_ngn > 0),
  minutes int not null,
  steps text not null
);

-- People ----------------------------------------------------------------------

create table users (
  user_id text primary key default ('u_' || substr(gen_random_uuid()::text, 1, 8)),
  role text not null check (role in ('eater', 'vendor', 'admin')),
  email text unique,
  display_name text not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table eater_profiles (
  user_id text primary key references users on delete cascade,
  area_id text not null references areas,
  landmark_text text,            -- personal: never sent to a model
  lat double precision,          -- personal: never sent to a model
  lng double precision,
  location_source text not null default 'area_only' check (location_source in ('area_only', 'landmark', 'gps')),
  daily_budget_ngn int not null check (daily_budget_ngn > 0),
  meal_slots text[] not null,
  home_cooking text not null check (home_cooking in ('never', 'sometimes', 'often')),
  home_cook_slots text[] not null default '{}',
  avoid_tags text[] not null default '{}',
  activity_level text not null default 'moderate' check (activity_level in ('light', 'moderate', 'heavy')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table vendors (
  vendor_id text primary key default ('v_' || substr(gen_random_uuid()::text, 1, 8)),
  owner_user_id text references users on delete set null,
  business_name text not null,
  area_id text references areas,  -- null only while intake is in progress
  landmark_text text,
  lat double precision,
  lng double precision,
  location_precision text not null default 'area_only' check (location_precision in ('area_only', 'landmark', 'gps')),
  location_source text not null default 'vendor_typed' check (location_source in ('vendor_typed', 'agent_proposed_vendor_confirmed', 'gps')),
  vendor_type text not null default 'canteen',
  open_days text[] not null default '{Mon,Tue,Wed,Thu,Fri,Sat}',
  open_from time,
  open_to time,
  phone text,
  notes text,
  intake_complete boolean not null default true,
  created_at timestamptz not null default now()
);

create table menu_items (
  menu_item_id text primary key default ('m_' || substr(gen_random_uuid()::text, 1, 8)),
  vendor_id text not null references vendors on delete cascade,
  dish_id text not null references dishes,
  display_name text not null,
  portion text,
  default_price_ngn int not null check (default_price_ngn > 0),
  meal_slots text[] not null,
  available_by_default boolean not null default true,
  price_confirmed_at timestamptz not null default now(),
  extra_avoid_tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Changes often -------------------------------------------------------------

create table board_entries (
  board_entry_id text primary key default gen_random_uuid()::text,
  menu_item_id text not null references menu_items on delete cascade,
  board_date date not null,
  available_today boolean not null,
  price_today_ngn int check (price_today_ngn > 0),
  set_at timestamptz not null default now(),
  set_via text not null check (set_via in ('agent_question', 'today_list', 'price_confirm')),
  unique (menu_item_id, board_date)
);

create table vendor_nudges (
  nudge_id text primary key default gen_random_uuid()::text,
  vendor_id text not null references vendors on delete cascade,
  menu_item_id text references menu_items on delete cascade,
  kind text not null check (kind in ('still_available', 'prices_still_correct', 'allergen_question', 'area_question')),
  question_text text not null,
  options text[] not null,
  status text not null default 'open' check (status in ('open', 'answered', 'expired')),
  answer text,
  nudge_date date not null,
  created_at timestamptz not null default now(),
  answered_at timestamptz
);

-- Agent output ----------------------------------------------------------------

create table agent_runs (
  run_id text primary key default gen_random_uuid()::text,
  agent_kind text not null check (agent_kind in ('vendor_intake', 'eater_meal')),
  user_id text references users on delete set null,
  trigger text not null,
  mode text not null check (mode in ('agent_loop', 'single_shot', 'replayed')),
  model_name text,
  steps jsonb not null default '[]',
  revisions_used int not null default 0,
  outcome text not null check (outcome in ('ok', 'partial', 'offline', 'failed')),
  error text,
  tokens_used int,
  replay_of_run_id text references agent_runs,
  can_replay boolean not null default false,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table meal_plans (
  plan_id text primary key default gen_random_uuid()::text,
  user_id text not null references users on delete cascade,
  plan_date date not null,
  status text not null default 'current' check (status in ('current', 'replaced')),
  total_cost_ngn int not null,
  budget_ngn int not null,
  groups_covered text[] not null default '{}',
  balance_report_text text,
  summary_text text,
  missing_text text,
  stretch_text text,
  facts_check_result jsonb,
  generated_by text not null,
  run_id text references agent_runs,
  created_at timestamptz not null default now()
);
-- At most one current plan per eater per day.
create unique index meal_plans_one_current on meal_plans (user_id, plan_date) where status = 'current';

create table planned_meals (
  planned_meal_id text primary key default gen_random_uuid()::text,
  plan_id text not null references meal_plans on delete cascade,
  slot text not null check (slot in ('breakfast', 'lunch', 'dinner', 'snack')),
  source text not null check (source in ('vendor', 'home')),
  vendor_id text references vendors,
  recipe_id text references home_recipes,
  cost_ngn int not null,
  price_state text not null default 'fresh' check (price_state in ('fresh', 'stale')),
  reason_text text,
  change_note text,
  confirm_with_vendor boolean not null default false,
  position int not null default 0
);

create table planned_items (
  planned_item_id text primary key default gen_random_uuid()::text,
  planned_meal_id text not null references planned_meals on delete cascade,
  menu_item_id text references menu_items on delete set null,
  recipe_id text references home_recipes,
  display_name text not null,   -- copied at planning time
  price_ngn int not null,       -- copied from the database, never from model text
  groups text[] not null default '{}'
);

create table chat_messages (
  message_id text primary key default gen_random_uuid()::text,
  user_id text not null references users on delete cascade,
  sender text not null check (sender in ('eater', 'agent')),
  text text not null,
  plan_id text references meal_plans on delete set null,
  created_at timestamptz not null default now()
);

-- Lock every table: no anon or authenticated access, server only. ------------
do $$
declare t text;
begin
  foreach t in array array['areas','area_links','dishes','home_recipes','users','eater_profiles','vendors',
    'menu_items','board_entries','vendor_nudges','agent_runs','meal_plans','planned_meals','planned_items','chat_messages']
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
