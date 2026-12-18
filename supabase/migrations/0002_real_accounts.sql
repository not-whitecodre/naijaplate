-- Real accounts: link a NaijaPlate user to a Supabase Auth (Google) user,
-- and let a new user exist before choosing eater or vendor.
alter table users alter column role drop not null;
alter table users add column auth_user_id uuid unique references auth.users (id) on delete cascade;
