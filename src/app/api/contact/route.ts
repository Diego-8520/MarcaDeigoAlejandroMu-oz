import { NextResponse, after } from "next/server";
import { sendContactNotification } from "@/lib/email/contact-notification";
import { contactInsertRow, contactSchema } from "@/lib/validation/contact";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.from("contacts").insert(contactInsertRow(parsed.data));

  if (error) {
    return NextResponse.json({ error: "No se pudo guardar el contacto." }, { status: 500 });
  }

  const lead = parsed.data;
  after(() => sendContactNotification(lead));

  return NextResponse.json({ ok: true });
}
