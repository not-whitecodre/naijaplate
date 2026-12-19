-- A profile photo for a person's own account (shown only to them, in the sidebar and on the account page).
-- Run once in the Supabase SQL editor. Safe to run twice.
alter table users add column if not exists avatar_path text;
