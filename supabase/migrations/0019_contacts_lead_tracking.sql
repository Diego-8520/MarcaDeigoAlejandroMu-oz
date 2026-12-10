-- =========================================================
-- Trazabilidad de leads (Fase 3): origen de marketing de cada contacto y
-- datos del ciclo comercial para enviarlos a GA4 vía Measurement Protocol.
-- =========================================================

alter table contacts
  add column if not exists lead_source text,          -- formulario, whatsapp…
  add column if not exists form_id text,              -- contacto_principal
  add column if not exists service_interest text,     -- slug de servicio
  add column if not exists ga_client_id text,         -- client_id de la cookie _ga
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_content text,
  add column if not exists utm_term text,
  add column if not exists landing_page text,
  add column if not exists referrer text,
  add column if not exists loss_reason text,          -- motivo de descarte o pérdida
  add column if not exists deal_value numeric(14, 2), -- valor del proyecto ganado
  add column if not exists deal_currency text,        -- COP o USD
  add column if not exists status_changed_at timestamptz;

alter table contacts drop constraint if exists contacts_deal_currency_check;
alter table contacts
  add constraint contacts_deal_currency_check check (deal_currency is null or deal_currency in ('COP', 'USD'));

alter table contacts drop constraint if exists contacts_deal_value_check;
alter table contacts
  add constraint contacts_deal_value_check check (deal_value is null or deal_value >= 0);

-- Estados del ciclo de vida. "cerrado" se conserva por compatibilidad con
-- filas antiguas (no se sabía si era ganado o perdido).
alter table contacts drop constraint if exists contacts_status_check;
alter table contacts
  add constraint contacts_status_check check (
    status in ('nuevo', 'en-seguimiento', 'calificado', 'descartado', 'ganado', 'perdido', 'cerrado')
  );

-- Límites de tamaño para lo que llega del navegador (texto no confiable).
alter table contacts drop constraint if exists contacts_tracking_length_check;
alter table contacts
  add constraint contacts_tracking_length_check check (
    coalesce(length(ga_client_id), 0) <= 50
    and coalesce(length(utm_source), 0) <= 200
    and coalesce(length(utm_medium), 0) <= 200
    and coalesce(length(utm_campaign), 0) <= 200
    and coalesce(length(utm_content), 0) <= 200
    and coalesce(length(utm_term), 0) <= 200
    and coalesce(length(landing_page), 0) <= 500
    and coalesce(length(referrer), 0) <= 500
  );

-- El visitante anónimo solo puede crear leads nuevos: nunca fijar estado,
-- motivo de pérdida ni valor de cierre (eso lo hace el admin con service_role).
drop policy if exists "public insert contacts" on contacts;
create policy "public insert contacts" on contacts
  for insert with check (
    status = 'nuevo'
    and notes is null
    and loss_reason is null
    and deal_value is null
    and deal_currency is null
    and status_changed_at is null
  );

create index if not exists contacts_status_created_idx on contacts (status, created_at desc);
