-- =========================================================
-- session_id de GA4 en cada lead: los eventos que envía el servidor
-- (qualify_lead, close_convert_lead…) lo incluyen para que GA4 los una a la
-- sesión del envío del formulario y conserven su fuente / medio / campaña.
-- =========================================================

alter table contacts
  add column if not exists ga_session_id text;  -- de la cookie _ga_<ID>, segundos unix

-- Llega del navegador (texto no confiable): solo dígitos.
alter table contacts drop constraint if exists contacts_ga_session_id_check;
alter table contacts
  add constraint contacts_ga_session_id_check check (ga_session_id is null or ga_session_id ~ '^[0-9]{1,20}$');
