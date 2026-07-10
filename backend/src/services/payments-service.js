const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PAYMENTS_PORT || 3005;

let payments = [];

// Ruta principal para verificar que el servicio funciona
app.get("/api/pagos", (req, res) => {
  res.json({
    message: "Servicio de pagos funcionando correctamente",
    total_pagos: payments.length
  });
});

// Verificar pago simulado
app.post("/api/pagos/verificar", (req, res) => {
  const { orderId, amount, method, card } = req.body;

  if (!orderId) {
    return res.status(400).json({
      approved: false,
      message: "Falta el ID del pedido"
    });
  }

  if (!amount || amount <= 0) {
    return res.status(400).json({
      approved: false,
      message: "Monto inválido"
    });
  }

  if (!method) {
    return res.status(400).json({
      approved: false,
      message: "Debe seleccionar método de pago"
    });
  }

  // Pago en efectivo: se acepta como simulación
  if (method === "efectivo") {
    const payment = {
      id: payments.length + 1,
      orderId,
      amount,
      method: "efectivo",
      status: "VERIFICADO",
      transactionId: "CASH-" + Date.now(),
      created_at: new Date()
    };

    payments.push(payment);

    return res.json({
      approved: true,
      message: "Pago en efectivo verificado correctamente",
      payment
    });
  }

  // Pago con tarjeta: validación simulada
  if (method === "tarjeta") {
    if (!card) {
      return res.status(400).json({
        approved: false,
        message: "Faltan datos de la tarjeta"
      });
    }

    const number = String(card.number || "").replace(/\s/g, "");
    const name = String(card.name || "");
    const expiry = String(card.expiry || "");
    const cvv = String(card.cvv || "");

    const validCard =
      number.length === 16 &&
      name.length >= 3 &&
      expiry.includes("/") &&
      cvv.length === 3;

    if (!validCard) {
      return res.status(400).json({
        approved: false,
        message: "Tarjeta rechazada en la simulación"
      });
    }

    const payment = {
      id: payments.length + 1,
      orderId,
      amount,
      method: "tarjeta",
      status: "VERIFICADO",
      transactionId: "CARD-" + Date.now(),
      created_at: new Date()
    };

    payments.push(payment);

    return res.json({
      approved: true,
      message: "Pago con tarjeta verificado correctamente",
      payment
    });
  }

  return res.status(400).json({
    approved: false,
    message: "Método de pago no válido. Use tarjeta o efectivo"
  });
});

// Ver historial de pagos
app.get("/api/pagos/historial", (req, res) => {
  res.json(payments);
});

app.listen(PORT, () => {
  console.log("Payments service running on port " + PORT);
});