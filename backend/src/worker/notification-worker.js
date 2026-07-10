require("dotenv").config();

const axios = require("axios");
const { consume } = require("../queue/queueService");

const NOTIFICATIONS_URL = "http://localhost:4004";

async function startWorker() {
  console.log("[Notification Worker] Iniciando worker tipo Lambda...");

  await consume("order.ready", async (event) => {
    console.log("[Notification Worker] Evento order.ready recibido:", event);

    await axios.post(`${NOTIFICATIONS_URL}/notifications`, {
      username: event.username || "cliente",
      orderId: event.id || event.orderId,
      message: event.message || `Tu pedido #${event.id || event.orderId} está listo para retirar.`
    });

    console.log("[Notification Worker] Notificación creada correctamente");
  });
}

startWorker();