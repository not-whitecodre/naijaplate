-- More of Ilorin, more foods to avoid.
-- Run once in the Supabase SQL editor. Safe to run twice.
--
-- Area centres are approximate points taken from OpenStreetMap (a market, a junction or a landmark in each area).
-- They are used to place a shop's map pin in an area and to work out which areas count as near each other.

insert into areas (area_id, name, centre_lat, centre_lng) values
  ('unity',        'Unity',        8.4805, 4.5597),
  ('post-office',  'Post Office',  8.4879, 4.5644),
  ('taiwo-road',   'Taiwo Road',   8.4801, 4.5390),
  ('maraba',       'Maraba',       8.4945, 4.5699),
  ('ipata',        'Ipata',        8.4993, 4.5616),
  ('okelele',      'Okelele',      8.5064, 4.5464),
  ('mandate',      'Mandate',      8.4722, 4.5554),
  ('gaa-akanbi',   'Gaa Akanbi',   8.4676, 4.5693),
  ('offa-garage',  'Offa Garage',  8.4605, 4.5760),
  ('pipeline',     'Pipeline',     8.4643, 4.5829),
  ('asa-dam-road', 'Asa-Dam Road', 8.4631, 4.5545),
  ('geri-alimi',   'Geri-Alimi',   8.4601, 4.5249),
  ('airport-road', 'Airport Road', 8.4478, 4.5086),
  ('basin',        'Basin',        8.5098, 4.5991),
  ('ganmo',        'Ganmo',        8.4190, 4.6074),
  ('unilorin',     'UNILORIN',     8.4813, 4.6665),
  ('kwara-poly',   'Kwara Poly',   8.5433, 4.6343)
on conflict (area_id) do update set name = excluded.name, centre_lat = excluded.centre_lat, centre_lng = excluded.centre_lng;

-- The eater's own words for foods they avoid (short words, checked against dish names and ingredients).
alter table eater_profiles add column if not exists avoid_other text[] not null default '{}';

-- Catalogue dishes that contain the new tags for certain.
update dishes set avoid_tags = array_append(avoid_tags, 'beans') where dish_id in ('d03', 'd04', 'd09', 'd10') and not ('beans' = any(avoid_tags));
update dishes set avoid_tags = array_append(avoid_tags, 'wheat') where dish_id = 'd08' and not ('wheat' = any(avoid_tags));
