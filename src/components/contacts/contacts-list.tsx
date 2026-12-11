"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateContactNotes, updateContactStatus } from "@/actions/contacts";
import {
  CONTACT_STATUSES,
  CONTACT_STATUS_LABELS,
  LOSS_REASON_SUGGESTIONS,
  STATUSES_WITH_REASON,
  STATUS_WITH_VALUE,
  type ContactStatus,
} from "@/lib/data/contacts-queries";
import type { Contact } from "@/lib/data/contacts-queries";

type PendingChange = { id: string; status: ContactStatus };

function originSummary(contact: Contact) {
  const parts = [
    contact.leadSource,
    contact.utmSource && `${contact.utmSource}${contact.utmMedium ? ` / ${contact.utmMedium}` : ""}`,
    contact.utmCampaign && `campaña: ${contact.utmCampaign}`,
    !contact.utmSource && contact.referrer && `ref: ${contact.referrer}`,
    contact.landingPage && `entrada: ${contact.landingPage}`,
    contact.serviceInterest && `servicio: ${contact.serviceInterest}`,
  ].filter(Boolean);
  return parts.join(" · ");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function ContactsList({
  initialContacts,
}: {
  initialContacts: Contact[];
}) {
  const router = useRouter();
  const [contacts, setContacts] = useState(initialContacts);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  // Estados que piden datos extra (motivo o valor) se confirman en un panel.
  const [pending, setPending] = useState<PendingChange | null>(null);

  function changeStatus(
    id: string,
    status: string,
    details?: { reason?: string; value?: number; currency?: string },
  ) {
    startTransition(async () => {
      const result = await updateContactStatus(id, status, details);
      setMessage(result.message);
      if (result.status === "success") {
        setPending(null);
        setContacts((current) =>
          current.map((contact) =>
            contact.id === id ? { ...contact, status } : contact,
          ),
        );
      }
      router.refresh();
    });
  }

  function selectStatus(id: string, status: string) {
    const typed = status as ContactStatus;
    if (STATUSES_WITH_REASON.includes(typed) || typed === STATUS_WITH_VALUE) {
      setPending({ id, status: typed });
      return;
    }
    setPending(null);
    changeStatus(id, status);
  }

  function saveNotes(id: string, notes: string) {
    startTransition(async () => {
      const result = await updateContactNotes(id, notes);
      setMessage(result.message);
      if (result.status === "success")
        setContacts((current) =>
          current.map((contact) =>
            contact.id === id
              ? { ...contact, notes: notes.trim() || null }
              : contact,
          ),
        );
    });
  }

  if (contacts.length === 0)
    return (
      <p className="mt-8 font-body text-sm text-ink-muted">
        No hay contactos para este filtro.
      </p>
    );
  return (
    <div className="mt-8 space-y-5">
      {contacts.map((contact) => (
        <article key={contact.id} className="border border-line p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                {contact.name}
              </h2>
              <a
                href={`mailto:${contact.email}`}
                className="mt-1 block font-mono text-xs text-signal hover:underline"
              >
                {contact.email}
              </a>
              {contact.company && (
                <p className="mt-1 font-mono text-xs text-ink-muted">
                  {contact.company}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="font-mono text-[11px] text-ink-muted">
                {formatDate(contact.createdAt)}
              </p>
              <select
                aria-label={`Estado de ${contact.name}`}
                value={pending?.id === contact.id ? pending.status : contact.status}
                onChange={(event) =>
                  selectStatus(contact.id, event.target.value)
                }
                disabled={isPending}
                className="mt-2 border border-line bg-transparent px-2 py-1 font-mono text-xs text-ink outline-none focus:border-signal"
              >
                {CONTACT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {CONTACT_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {pending?.id === contact.id && (
            <StatusDetailsForm
              contact={contact}
              status={pending.status}
              disabled={isPending}
              onCancel={() => setPending(null)}
              onConfirm={(details) => changeStatus(contact.id, pending.status, details)}
            />
          )}
          <p className="mt-4 font-mono text-xs text-signal">
            {contact.requestType}
          </p>
          {originSummary(contact) && (
            <p className="mt-1 break-all font-mono text-[11px] text-ink-muted">
              origen: {originSummary(contact)}
              {!contact.gaClientId && " · sin client_id de GA4"}
            </p>
          )}
          {contact.lossReason && (
            <p className="mt-1 font-mono text-[11px] text-ink-muted">
              motivo: {contact.lossReason}
            </p>
          )}
          {contact.dealValue !== null && (
            <p className="mt-1 font-mono text-[11px] text-ink-muted">
              valor: {contact.dealValue.toLocaleString("es-CO")} {contact.dealCurrency}
            </p>
          )}
          <details className="mt-4 border-t border-line pt-4">
            <summary className="cursor-pointer font-mono text-xs text-ink-muted">
              ver mensaje
            </summary>
            <p className="mt-3 whitespace-pre-line font-body text-sm leading-relaxed text-ink-muted">
              {contact.message}
            </p>
          </details>
          <div className="mt-4 border-t border-line pt-4">
            <label
              htmlFor={`notes-${contact.id}`}
              className="font-mono text-xs text-ink-muted"
            >
              notas internas
            </label>
            <textarea
              id={`notes-${contact.id}`}
              defaultValue={contact.notes ?? ""}
              rows={3}
              className="mt-1.5 w-full border border-line bg-transparent px-3 py-2 font-body text-sm text-ink outline-none focus:border-signal"
            />
            <button
              type="button"
              onClick={(event) => {
                const textarea = event.currentTarget.previousElementSibling;
                if (textarea instanceof HTMLTextAreaElement)
                  saveNotes(contact.id, textarea.value);
              }}
              disabled={isPending}
              className="mt-2 border border-line px-3 py-1.5 font-mono text-xs text-ink hover:border-signal hover:text-signal disabled:opacity-40"
            >
              guardar nota
            </button>
          </div>
        </article>
      ))}
      {message && <p className="font-mono text-xs text-ink-muted">{message}</p>}
    </div>
  );
}

function StatusDetailsForm({
  contact,
  status,
  disabled,
  onCancel,
  onConfirm,
}: {
  contact: Contact;
  status: ContactStatus;
  disabled: boolean;
  onCancel: () => void;
  onConfirm: (details: { reason?: string; value?: number; currency?: string }) => void;
}) {
  const needsValue = status === STATUS_WITH_VALUE;
  const [reason, setReason] = useState(contact.lossReason ?? "");
  const [value, setValue] = useState(contact.dealValue?.toString() ?? "");
  const [currency, setCurrency] = useState(contact.dealCurrency ?? "COP");
  const listId = `reasons-${contact.id}`;
  const field =
    "mt-1.5 w-full border border-line bg-transparent px-3 py-2 font-body text-sm text-ink outline-none focus:border-signal";

  return (
    <form
      className="mt-4 border border-signal/40 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onConfirm(needsValue ? { value: Number(value), currency } : { reason });
      }}
    >
      <p className="font-mono text-xs text-ink">
        {needsValue
          ? "Valor del proyecto cerrado (se envía a GA4 como close_convert_lead)"
          : "Motivo real (alimenta el informe de pérdidas de GA4)"}
      </p>
      {needsValue ? (
        <div className="mt-2 flex flex-wrap gap-3">
          <label className="flex-1 font-mono text-[11px] text-ink-muted">
            valor
            <input
              type="number"
              min={0}
              step="any"
              required
              value={value}
              onChange={(event) => setValue(event.target.value)}
              className={field}
            />
          </label>
          <label className="font-mono text-[11px] text-ink-muted">
            moneda
            <select
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              className={field}
            >
              <option value="COP">COP</option>
              <option value="USD">USD</option>
            </select>
          </label>
        </div>
      ) : (
        <label className="mt-2 block font-mono text-[11px] text-ink-muted">
          motivo
          <input
            list={listId}
            required
            maxLength={200}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="presupuesto_bajo"
            className={field}
          />
          <datalist id={listId}>
            {LOSS_REASON_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </label>
      )}
      <div className="mt-3 flex gap-2">
        <button
          type="submit"
          disabled={disabled}
          className="border border-signal px-3 py-1.5 font-mono text-xs text-signal hover:bg-signal hover:text-signal-ink disabled:opacity-40"
        >
          confirmar
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="border border-line px-3 py-1.5 font-mono text-xs text-ink-muted hover:text-ink"
        >
          cancelar
        </button>
      </div>
    </form>
  );
}
