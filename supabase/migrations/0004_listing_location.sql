-- Fuller dish listings, and how to find a shop once it has a pin.
alter table menu_items add column if not exists description text;
alter table menu_items add column if not exists ingredients text[] not null default '{}';
alter table vendors add column if not exists directions text;

-- Approximate centres of the six areas (from OpenStreetMap), used to pick a shop's area from its pin.
update areas set centre_lat = 8.4849, centre_lng = 4.5939 where area_id = 'tanke';
update areas set centre_lat = 8.4960, centre_lng = 4.5880 where area_id = 'fate';
update areas set centre_lat = 8.4781, centre_lng = 4.5674 where area_id = 'gra';
update areas set centre_lat = 8.5098, centre_lng = 4.5872 where area_id = 'sango';
update areas set centre_lat = 8.4788, centre_lng = 4.5194 where area_id = 'adewole';
update areas set centre_lat = 8.4960, centre_lng = 4.5460 where area_id = 'oja-oba';
