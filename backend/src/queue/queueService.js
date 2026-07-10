const amqp = require("amqplib");

let connection = null;
let channel = null;

async function connectRabbitMQ() {
  if (channel) return channel;

  connection = await amqp.connect(process.env.RABBITMQ_URL);
  channel = await connection.createChannel();

  const queues = [
    "order.created",
    "order.status.updated",
    "order.ready",
    "notification.send"
  ];

  for (const queue of queues) {
    await channel.assertQueue(queue, { durable: true });
  }

  console.log("[RabbitMQ] Conectado y colas creadas");
  return channel;
}

async function publish(queueName, message) {
  const ch = await connectRabbitMQ();

  ch.sendToQueue(
    queueName,
    Buffer.from(JSON.stringify(message)),
    { persistent: true }
  );

  console.log(`[RabbitMQ] Evento publicado en ${queueName}`, message);
}

async function consume(queueName, callback) {
  const ch = await connectRabbitMQ();

  await ch.consume(queueName, async (msg) => {
    if (msg !== null) {
      const content = JSON.parse(msg.content.toString());

      try {
        await callback(content);
        ch.ack(msg);
      } catch (error) {
        console.error(`[RabbitMQ] Error procesando ${queueName}`, error);
        ch.nack(msg, false, true);
      }
    }
  });

  console.log(`[RabbitMQ] Consumiendo cola ${queueName}`);
}

module.exports = {
  connectRabbitMQ,
  publish,
  consume
};