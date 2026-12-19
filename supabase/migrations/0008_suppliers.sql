-- Suppliers: sellers of ingredients (rice, tomatoes, pepper, oil) that vendors can find and send a short enquiry to.
-- No orders, payments or delivery. Run once in the Supabase SQL editor. Safe to run twice.

alter table users drop constraint if exists users_role_check;
alter table users add constraint users_role_check check (role in ('eater', 'vendor', 'supplier', 'admin'));

create table if not exists suppliers (
  supplier_id text primary key default ('s_' || substr(gen_random_uuid()::text, 1, 8)),
  owner_user_id text unique references users on delete cascade,
  business_name text not null,
  area_id text references areas,
  landmark_text text,
  description text,
  intake_complete boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists supplier_items (
  item_id text primary key default ('si_' || substr(gen_random_uuid()::text, 1, 8)),
  supplier_id text not null references suppliers on delete cascade,
  name text not null,
  unit text not null,
  price_ngn int not null check (price_ngn > 0),
  in_stock boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists supplier_enquiries (
  enquiry_id text primary key default ('q_' || substr(gen_random_uuid()::text, 1, 8)),
  supplier_id text not null references suppliers on delete cascade,
  vendor_id text not null references vendors on delete cascade,
  item_id text references supplier_items on delete set null,
  item_name text,                       -- what it said when the enquiry was sent
  note text not null,
  status text not null default 'sent' check (status in ('sent', 'seen', 'can_supply', 'cannot_supply')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists supplier_items_supplier on supplier_items (supplier_id);
create index if not exists supplier_enquiries_supplier on supplier_enquiries (supplier_id, created_at desc);
create index if not exists supplier_enquiries_vendor on supplier_enquiries (vendor_id, created_at desc);

-- Same access model as every other table: row level security on, no policies, server-only access.
alter table suppliers enable row level security;
alter table supplier_items enable row level security;
alter table supplier_enquiries enable row level security;

-- Three sample suppliers (made up, prices illustrative) so the vendor screens have something to show.
insert into users (user_id, role, email, display_name, is_demo) values
  ('u_sup1', 'supplier', null, 'Madam Risi', true),
  ('u_sup2', 'supplier', null, 'Tanke Fresh Produce', true),
  ('u_sup3', 'supplier', null, 'Fate Provisions', true)
on conflict (user_id) do nothing;

insert into suppliers (supplier_id, owner_user_id, business_name, area_id, landmark_text, description, intake_complete) values
  ('s_sample1', 'u_sup1', 'Oja-Oba Grains and Beans', 'oja-oba', 'Near the market gate', 'Rice, beans, garri and yam flour by the bag or the bucket. Open early every day except Sunday.', true),
  ('s_sample2', 'u_sup2', 'Tanke Fresh Produce', 'tanke', 'Beside the Tanke junction', 'Tomatoes, pepper, onions and vegetables from the farms around Ilorin, delivered fresh in the morning.', true),
  ('s_sample3', 'u_sup3', 'Fate Provisions', 'fate', 'Fate Road, opposite the filling station', 'Vegetable oil, palm oil, seasoning and tinned tomato by the carton.', true)
on conflict (supplier_id) do nothing;

insert into supplier_items (item_id, supplier_id, name, unit, price_ngn, in_stock) values
  ('si_s1a', 's_sample1', 'Local rice', '50 kg bag', 78000, true),
  ('si_s1b', 's_sample1', 'Brown beans', 'Paint bucket', 6500, true),
  ('si_s1c', 's_sample1', 'Garri (white)', 'Paint bucket', 3200, true),
  ('si_s1d', 's_sample1', 'Yam flour (elubo)', '10 kg bag', 9500, false),
  ('si_s2a', 's_sample2', 'Fresh tomatoes', 'Big basket', 28000, true),
  ('si_s2b', 's_sample2', 'Pepper (tatashe and rodo)', 'Medium basket', 15000, true),
  ('si_s2c', 's_sample2', 'Onions', '25 kg bag', 22000, true),
  ('si_s2d', 's_sample2', 'Ugu and efo leaves', 'Big bundle', 1500, true),
  ('si_s3a', 's_sample3', 'Vegetable oil', '25 litre jerrycan', 62000, true),
  ('si_s3b', 's_sample3', 'Palm oil', '4 litre gallon', 9000, true),
  ('si_s3c', 's_sample3', 'Seasoning cubes', 'Carton', 12500, true)
on conflict (item_id) do nothing;
