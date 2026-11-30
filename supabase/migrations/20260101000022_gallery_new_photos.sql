-- 0022: add the December 2026 studio photos to the gallery.
-- The files ship with the website (web/img/<key>.jpg), so each row only needs a title and its default_key.
-- New photos go first; the older seven move after them. Safe to run more than once.

update gallery_images set sort_order = sort_order + 100
where default_key in ('florals','dark','lace','emerald','blue','fruit','star') and sort_order < 100;

insert into gallery_images (title, default_key, sort_order)
select t.title, t.k, t.n from (values
  ('Mauve chrome','mauve',1), ('Seashell & pearls','seashell',2), ('Berry chrome','berry',3),
  ('Wine marble & leaf','wine',4), ('Gold flake glitter','goldflake',5), ('Candy cane art','candy',6),
  ('Cobalt chrome','cobalt',7), ('Classic French','french',8), ('Soft ombre','ombre',9),
  ('Milky glazed','milky',10), ('Tiny hearts','hearts',11), ('Holiday mix','holiday',12)
) as t(title, k, n)
where not exists (select 1 from gallery_images g where g.default_key = t.k);
