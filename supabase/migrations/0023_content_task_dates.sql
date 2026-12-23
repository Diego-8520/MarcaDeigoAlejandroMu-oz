-- Fechas de las tareas del calendario. Ambas opcionales.
-- due_on: día en que se debería cumplir. done_on: día en que se dio por cumplida.
-- Las tareas ya hechas quedan sin fecha: no se sabe cuándo se cumplieron.
alter table content_tasks
  add column if not exists due_on date,
  add column if not exists done_on date;

-- Que la API vea las columnas nuevas de inmediato.
notify pgrst, 'reload schema';
