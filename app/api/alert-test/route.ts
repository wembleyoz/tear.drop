// TEMPORARY: sends one test alert, to check that the mail server accepts this host. Removed right
// after the test, together with TEARDROP_ALERT_TEST_TOKEN.

import { timingSafeEqual } from "node:crypto";
import { sendAlert } from "@/lib/alert";

export async function POST(request: Request) {
  const token = process.env.TEARDROP_ALERT_TEST_TOKEN ?? "";
  const given = request.headers.get("x-teardrop-test") ?? "";
  if (!token || given.length !== token.length || !timingSafeEqual(Buffer.from(given), Buffer.from(token))) {
    return new Response(null, { status: 404 });
  }
  try {
    const sent = await sendAlert({
      subject: "Teardrop: próbne powiadomienie",
      text: "To jest próbny mail. Tak będą przychodzić powiadomienia, gdy rozmowa ze Świadkiem nie może się zacząć.",
    });
    return Response.json({ sent });
  } catch (error) {
    const { name, code } = error as { name?: string; code?: unknown };
    return Response.json({ sent: false, error: `${name ?? "error"} ${typeof code === "string" ? code : ""}`.trim() }, { status: 502 });
  }
}
