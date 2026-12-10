// Prueba el asistente en la terminal, sin Twilio ni WhatsApp.
// Uso: npm run probar   (necesita ANTHROPIC_API_KEY en .env)
import "dotenv/config";
import readline from "node:readline/promises";
import { responder } from "./asistente.js";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
console.log("Simulador de WhatsApp — escribe 'salir' para terminar.\n");
console.log(await responder("prueba", "hola"), "\n");
while (true) {
  const texto = await rl.question("Tú: ");
  if (texto.trim().toLowerCase() === "salir") break;
  console.log("\nBot:", await responder("prueba", texto), "\n");
}
rl.close();
