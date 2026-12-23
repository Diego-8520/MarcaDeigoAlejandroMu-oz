-- Las historias también son publicaciones: fecha, estado, redes y tareas propias.
alter table content_posts drop constraint if exists content_posts_type_check;
alter table content_posts add constraint content_posts_type_check
  check (type in ('video', 'carrusel', 'historia'));
