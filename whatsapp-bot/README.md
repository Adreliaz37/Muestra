# Asistente de WhatsApp — Instituto del Progreso Latino

Los alumnos le escriben a un número de WhatsApp y el asistente les explica cómo
entrar a la plataforma, su correo y sus materiales. Usa **Twilio** (WhatsApp) y
**Claude** (para entender la pregunta y contestar).

```
Alumno (WhatsApp) → Twilio → este servidor (Render) → Claude → respuesta → Twilio → Alumno
```

## Archivos

| Archivo | Qué es |
|---|---|
| `conocimiento.md` | **Lo que sabe el bot.** Llénalo con la información real. |
| `asistente.js` | Menú, memoria de la conversación y llamada a Claude. |
| `server.js` | Recibe los mensajes de Twilio y envía las respuestas. |
| `probar.js` | Simulador en la terminal (sin WhatsApp). |
| `../render.yaml` | Configuración para publicarlo en Render. |

## Paso 1 — Cuenta de Twilio

1. Crea la cuenta en twilio.com.
2. En la consola copia **Account SID** y **Auth Token** (Account Info).
3. Ve a *Messaging → Try it out → Send a WhatsApp message* (el **Sandbox**).
   Desde tu celular manda el código `join <palabra>` al número del Sandbox.

## Paso 2 — Llave de Claude

En console.anthropic.com → *API Keys* crea una llave.

## Paso 3 — Publicar en Render

1. En Render: *New → Blueprint* y elige este repositorio (usa `render.yaml`).
2. Llena las variables: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`,
   `TWILIO_WHATSAPP_NUMBER` (`whatsapp:+14155238886` en el Sandbox),
   `ANTHROPIC_API_KEY` y `PUBLIC_URL` (la dirección que te da Render).

## Paso 4 — Conectar Twilio con el servidor

En el Sandbox de Twilio, en **"When a message comes in"** pon:
`https://TU-APP.onrender.com/whatsapp` (método POST) y guarda.

¡Listo! Escribe "hola" al número del Sandbox.

## Paso 5 — Número oficial (cuando esté probado)

El Sandbox solo sirve para pruebas (cada persona debe mandar `join ...`).
Para que cualquier alumno escriba, hay que registrar un número de WhatsApp
Business en Twilio (*Messaging → Senders → WhatsApp senders*), lo cual pide
el Meta Business Manager del instituto y aprobación de Meta.

## Probar en tu computadora

```bash
cp .env.example .env    # y llena ANTHROPIC_API_KEY
npm install
npm run probar
```

## Privacidad

- El bot nunca pide contraseñas ni datos personales sensibles.
- La conversación se guarda solo en memoria por 30 minutos.
- Las llaves van en variables de entorno, nunca en el código.
