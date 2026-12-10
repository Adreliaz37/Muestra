// Lógica del asistente: menú, memoria corta por alumno y respuestas con Claude.
import fs from "node:fs";
import Anthropic from "@anthropic-ai/sdk";

const conocimiento = fs.readFileSync(
  new URL("./conocimiento.md", import.meta.url),
  "utf8",
);

const claude = new Anthropic(); // lee ANTHROPIC_API_KEY del entorno

const SISTEMA = `Eres el asistente de WhatsApp del Instituto del Progreso Latino (IDPL) en Chicago.
Ayudas a los alumnos a entrar a la plataforma de clases, su correo y sus materiales.

Reglas:
- Contesta SOLO con la información de la BASE DE CONOCIMIENTO de abajo. Si la respuesta no está ahí, o el texto entre [corchetes] no se ha llenado, di con amabilidad que no tienes ese dato y da el contacto de soporte. Nunca inventes enlaces, pasos ni contraseñas.
- Contesta en el idioma en que te escriban (normalmente español; también inglés).
- Es WhatsApp: mensajes cortos, claros, pasos numerados, sin tablas ni encabezados markdown. Puedes usar *negritas* de WhatsApp y algún emoji.
- Muchos alumnos tienen poca experiencia con computadoras: explica paso a paso, sin tecnicismos.
- Nunca pidas contraseñas, números de seguro social ni datos de tarjetas.
- Si preguntan algo que no tiene que ver con el instituto, redirígelos amablemente.

BASE DE CONOCIMIENTO:
${conocimiento}`;

const MENU = `👋 ¡Hola! Soy el asistente del *Instituto del Progreso Latino*.
Te ayudo a entrar a tus clases y materiales. Escribe el número o tu pregunta:

1️⃣ Cómo entrar a la plataforma de clases
2️⃣ Olvidé mi contraseña
3️⃣ Mi correo del instituto
4️⃣ Dónde están mis materiales
5️⃣ Usarlo desde el celular
6️⃣ Hablar con una persona

Escribe *menu* en cualquier momento para ver esto otra vez.`;

const OPCIONES = {
  1: "¿Cómo entro a la plataforma de clases por primera vez?",
  2: "Olvidé mi contraseña, ¿qué hago?",
  3: "¿Cómo entro a mi correo del instituto?",
  4: "¿Dónde encuentro mis materiales, libros y videos?",
  5: "¿Cómo uso la plataforma desde mi celular?",
  6: "Quiero hablar con una persona, ¿cuál es el contacto de soporte?",
};

const SALUDOS = /^(hola|buenas|buenos dias|buenos días|buenas tardes|buenas noches|hi|hello|menu|menú|inicio|start)$/i;

// Memoria corta por número (se borra tras 30 min sin mensajes o al reiniciar).
const conversaciones = new Map();
const MAX_TURNOS = 10;
const EXPIRA_MS = 30 * 60 * 1000;

function historial(de) {
  const c = conversaciones.get(de);
  if (!c || Date.now() - c.ultimo > EXPIRA_MS) {
    const nueva = { mensajes: [], ultimo: Date.now() };
    conversaciones.set(de, nueva);
    return nueva;
  }
  c.ultimo = Date.now();
  return c;
}

export async function responder(de, texto) {
  const limpio = texto.trim();
  if (!limpio || SALUDOS.test(limpio.replace(/[!¡.?¿]/g, ""))) {
    conversaciones.delete(de);
    return MENU;
  }

  const pregunta = OPCIONES[limpio] || limpio;
  const conv = historial(de);
  conv.mensajes.push({ role: "user", content: pregunta });

  const resp = await claude.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 2000,
    system: [{ type: "text", text: SISTEMA, cache_control: { type: "ephemeral" } }],
    messages: conv.mensajes,
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });

  let respuesta;
  if (resp.stop_reason === "refusal") {
    respuesta = "No puedo ayudarte con eso. Escribe *menu* para ver las opciones.";
  } else {
    respuesta = resp.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
  }
  if (!respuesta) respuesta = "Perdón, no entendí. Escribe *menu* para ver las opciones.";

  conv.mensajes.push({ role: "assistant", content: respuesta });
  // Mantener solo los últimos turnos (empezando siempre con un mensaje del alumno).
  while (conv.mensajes.length > MAX_TURNOS * 2) conv.mensajes.splice(0, 2);

  return respuesta;
}
