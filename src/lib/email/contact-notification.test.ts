import { afterEach, describe, expect, it, vi } from "vitest";
import { contactSchema } from "@/lib/validation/contact";
import { buildContactEmail, sendContactNotification } from "./contact-notification";

const lead = contactSchema.parse({
  name: "Ana <b>Pérez</b>\r\nBcc: x@y.com",
  email: "ana@example.com",
  company: "ACME",
  requestType: "servicio",
  message: "Hola, necesito <script>alert(1)</script> una página.",
  serviceInterest: "aplicaciones-web",
  utmSource: "linkedin",
  utmMedium: "social",
});

describe("buildContactEmail", () => {
  it("arma asunto en una línea y escapa HTML", () => {
    const email = buildContactEmail(lead);
    expect(email.subject).not.toMatch(/[\r\n]/);
    expect(email.subject).toContain("Solicitud de servicio");
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.html).toContain("Sistemas a la medida");
    expect(email.text).toContain("Origen (UTM): linkedin / social");
  });

  it("omite campos vacíos", () => {
    const email = buildContactEmail(contactSchema.parse({ ...lead, company: undefined, utmSource: undefined, utmMedium: undefined }));
    expect(email.text).not.toContain("Empresa");
    expect(email.text).not.toContain("Origen");
  });
});

describe("sendContactNotification", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("no envía sin RESEND_API_KEY", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    expect(await sendContactNotification(lead)).toEqual({ sent: false, reason: "falta RESEND_API_KEY" });
  });

  it("envía a contacto@ con reply_to del visitante", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await sendContactNotification(lead)).toEqual({ sent: true });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.to).toEqual(["contacto@diegoalejandromunoz.com"]);
    expect(body.reply_to).toBe("ana@example.com");
  });

  it("no lanza si Resend falla", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("dominio no verificado", { status: 403 })));
    const result = await sendContactNotification(lead);
    expect(result.sent).toBe(false);
  });
});

describe("exceedsNotifyLimit", () => {
  it("permite hasta el límite y corta al superarlo", async () => {
    const { exceedsNotifyLimit, MAX_PER_EMAIL, MAX_GLOBAL } = await import("./notify-new-contact");
    expect(exceedsNotifyLimit({ sameEmail: MAX_PER_EMAIL, total: MAX_GLOBAL })).toBeNull();
    expect(exceedsNotifyLimit({ sameEmail: MAX_PER_EMAIL + 1, total: 1 })).toMatch(/mismo correo/);
    expect(exceedsNotifyLimit({ sameEmail: 1, total: MAX_GLOBAL + 1 })).toMatch(/en 1 h/);
  });
});
