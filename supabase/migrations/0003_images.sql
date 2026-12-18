-- Photos: a cover photo per shop, a photo per dish on a shop's menu, and a default
-- photo per catalogue dish. Only the storage path is saved; the public URL is built in code.
alter table vendors add column cover_image_path text;
alter table menu_items add column image_path text;
alter table dishes add column image_path text;
