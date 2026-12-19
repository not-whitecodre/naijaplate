-- A vendor who picks "Other" can say what kind of place it is, in a word or two (for example "buka" or "amala spot").
-- Run once in the Supabase SQL editor. Safe to run twice.
alter table vendors add column if not exists vendor_type_other text;
