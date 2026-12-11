import { describe, expect, it } from "vitest";
import { classifyClick } from "./click-events";
import { leadStatusEvent, sendLeadStatusToGa4, type LeadForTracking } from "./measurement-protocol";
import { contactInsertRow, contactSchema } from "@/lib/validation/contact";

const origin = "https://diegoalejandromunoz.com";
const ctx = (href: string, location = "hero", text = "Texto") => ({ href, origin, location, text });

describe("classifyClick", () => {
  it("WhatsApp es generate_lead con lead_source whatsapp", () => {
    expect(classifyClick(ctx("https://wa.me/573215150904?text=hola", "footer", " Escríbeme \n por WhatsApp "))).toEqual({
      event: "generate_lead",
      lead_source: "whatsapp",
      cta_location: "footer",
      link_text: "Escríbeme por WhatsApp",
    });
  });

  it("mailto es generate_lead con lead_source email", () => {
    expect(classifyClick(ctx("mailto:yo@example.com"))?.lead_source).toBe("email");
  });

  it("Cotizar un servicio conocido es select_content de servicio", () => {
    expect(classifyClick(ctx("/contacto?motivo=servicio&servicio=aplicaciones-web"))).toMatchObject({
      event: "select_content",
      content_type: "servicio",
      item_id: "aplicaciones-web",
    });
  });

  it("servicio desconocido cae en cta_click", () => {
    expect(classifyClick(ctx("/contacto?servicio=otro-cualquiera"))).toMatchObject({ event: "cta_click", cta: "contacto" });
    expect(classifyClick(ctx("/contacto?motivo=empleo"))).toMatchObject({ event: "cta_click", cta: "contacto_empleo" });
  });

  it("un proyecto es select_content de proyecto", () => {
    expect(classifyClick(ctx("/proyectos/safe-maps"))).toMatchObject({
      event: "select_content",
      content_type: "proyecto",
      item_id: "safe-maps",
    });
    expect(classifyClick(ctx("/proyectos"))).toBeNull();
  });

  it("el CV es view_recruiter_profile y nunca generate_lead", () => {
    expect(classifyClick(ctx(`${origin}/cv`))).toMatchObject({ event: "view_recruiter_profile", target: "cv", audience_type: "recruiter" });
  });

  it("ignora enlaces externos y rutas sin intención", () => {
    expect(classifyClick(ctx("https://github.com/Diego-8520"))).toBeNull();
    expect(classifyClick(ctx("/sobre-mi"))).toBeNull();
  });
});

const lead = (overrides: Partial<LeadForTracking>): LeadForTracking => ({
  status: "calificado",
  gaClientId: "123.456",
  requestType: "servicio",
  leadSource: "formulario",
  serviceInterest: "aplicaciones-web",
  lossReason: null,
  dealValue: null,
  dealCurrency: null,
  ...overrides,
});

describe("leadStatusEvent", () => {
  it("mapea cada estado al evento recomendado de GA4", () => {
    expect(leadStatusEvent(lead({ status: "en-seguimiento" }))?.name).toBe("working_lead");
    expect(leadStatusEvent(lead({ status: "calificado" }))).toEqual({
      name: "qualify_lead",
      params: { lead_source: "formulario", service_interest: "aplicaciones-web" },
    });
    expect(leadStatusEvent(lead({ status: "descartado", lossReason: "presupuesto_bajo" }))?.params).toMatchObject({
      disqualified_lead_reason: "presupuesto_bajo",
    });
    expect(leadStatusEvent(lead({ status: "ganado", dealValue: 2500, dealCurrency: "USD" }))).toMatchObject({
      name: "close_convert_lead",
      params: { value: 2500, currency: "USD" },
    });
    expect(leadStatusEvent(lead({ status: "perdido", lossReason: "no_responde" }))?.params).toMatchObject({
      unconvert_lead_reason: "no_responde",
    });
    expect(leadStatusEvent(lead({ status: "nuevo" }))).toBeNull();
    expect(leadStatusEvent(lead({ status: "cerrado" }))).toBeNull();
  });

  it("no envía propuestas laborales ni leads sin client_id", async () => {
    expect(await sendLeadStatusToGa4(lead({ requestType: "empleo" }))).toEqual({ sent: false, reason: "propuesta laboral" });
    expect(await sendLeadStatusToGa4(lead({ gaClientId: null }))).toEqual({ sent: false, reason: "lead sin client_id de GA4" });
  });
});

describe("contactSchema (trazabilidad)", () => {
  const base = { name: "Sofía", email: "sofia@example.com", requestType: "servicio", message: "Necesito un sistema a la medida" };

  it("guarda la atribución válida y descarta la inválida sin bloquear el envío", () => {
    const parsed = contactSchema.parse({
      ...base,
      gaClientId: "GA1.1.123.456",
      utmSource: "  linkedin ",
      landingPage: "x".repeat(800),
      serviceInterest: "no-existe",
    });
    const row = contactInsertRow(parsed);
    expect(row.ga_client_id).toBeNull();
    expect(row.utm_source).toBe("linkedin");
    expect(row.landing_page).toHaveLength(500);
    expect(row.service_interest).toBeNull();
    expect(row).toMatchObject({ status: "nuevo", lead_source: "formulario", form_id: "contacto_principal" });
  });

  it("acepta un client_id con formato correcto", () => {
    const row = contactInsertRow(contactSchema.parse({ ...base, gaClientId: "1234567890.1700000000", serviceInterest: "aplicaciones-web" }));
    expect(row.ga_client_id).toBe("1234567890.1700000000");
    expect(row.service_interest).toBe("aplicaciones-web");
  });
});
