// Asistente de WhatsApp para alumnos del Instituto del Progreso Latino.
// Flujo: Alumno escribe en WhatsApp -> Twilio llama a POST /whatsapp ->
// respondemos 200 de inmediato -> Claude genera la respuesta -> la enviamos
// con la API de Twilio.
import "dotenv/config";
import express from "express";
import twilio from "twilio";
import { responder } from "./asistente.js";

const {
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_WHATSAPP_NUMBER,
  PUBLIC_URL,
  VALIDAR_FIRMA_TWILIO = "true",
  PORT = 3000,
} = process.env;

const twilioClient =
  TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN
    ? twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
    : null;

const app = express();
app.use(express.urlencoded({ extended: false }));

app.get("/", (_req, res) => res.send("Asistente IDPL funcionando ✅"));

// Verifica que la petición viene realmente de Twilio.
function firmaValida(req) {
  if (VALIDAR_FIRMA_TWILIO === "false") return true;
  if (!TWILIO_AUTH_TOKEN || !PUBLIC_URL) return false;
  const firma = req.header("X-Twilio-Signature") || "";
  return twilio.validateRequest(
    TWILIO_AUTH_TOKEN,
    firma,
    `${PUBLIC_URL}${req.originalUrl}`,
    req.body,
  );
}

// WhatsApp acepta hasta 1600 caracteres por mensaje en Twilio.
function partirMensaje(texto, max = 1500) {
  const partes = [];
  let resto = texto.trim();
  while (resto.length > max) {
    let corte = resto.lastIndexOf("\n", max);
    if (corte < max * 0.5) corte = resto.lastIndexOf(" ", max);
    if (corte <= 0) corte = max;
    partes.push(resto.slice(0, corte).trim());
    resto = resto.slice(corte).trim();
  }
  if (resto) partes.push(resto);
  return partes;
}

async function enviar(para, texto) {
  for (const parte of partirMensaje(texto)) {
    await twilioClient.messages.create({
      from: TWILIO_WHATSAPP_NUMBER,
      to: para,
      body: parte,
    });
  }
}

app.post("/whatsapp", async (req, res) => {
  if (!firmaValida(req)) {
    console.warn("Firma de Twilio inválida; petición rechazada");
    return res.status(403).send("Forbidden");
  }

  const de = req.body.From; // p. ej. "whatsapp:+17735551234"
  const texto = (req.body.Body || "").trim();
  const numMedia = Number(req.body.NumMedia || 0);

  // Respondemos a Twilio enseguida (tiene límite de 15 s) y contestamos aparte.
  res.type("text/xml").send("<Response></Response>");

  try {
    const respuesta =
      !texto && numMedia > 0
        ? "Por ahora solo puedo leer mensajes de texto 🙏 Escríbeme tu pregunta."
        : await responder(de, texto);
    await enviar(de, respuesta);
  } catch (err) {
    console.error("Error contestando a", de, err);
    try {
      await enviar(
        de,
        "Perdón, tuve un problema técnico. Intenta de nuevo en unos minutos.",
      );
    } catch {}
  }
});

app.listen(PORT, () => console.log(`Asistente IDPL escuchando en puerto ${PORT}`));
