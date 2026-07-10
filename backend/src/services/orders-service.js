require("dotenv").config();

const express = require("express");
const cors = require("cors");
const axios = require("axios");

const { createPool } = require("../db/db");
const { publish } = require("../queue/queueService");

const app = express();

app.use(cors());
app.use(express.json());

const db = createPool("ORDERS");

const PRODUCTS_URL = process.env.PRODUCTS_URL || "http://localhost:4002";
const PAYMENTS_URL = process.env.PAYMENTS_URL || "http://localhost:3005";
const REWARDS_URL = process.env.REWARDS_URL || "http://localhost:4006";

async function initOrdersTable() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      client_name VARCHAR(100),
      total NUMERIC(10,2),
      status VARCHAR(50) DEFAULT 'PENDIENTE',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS items JSONB DEFAULT '[]'::jsonb
  `);

  await db.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) DEFAULT 'efectivo'
  `);

  await db.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'PENDIENTE'
  `);

  await db.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS payment_transaction_id VARCHAR(100)
  `);

  await db.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS original_total NUMERIC(10,2) DEFAULT 0
  `);

  await db.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10,2) DEFAULT 0
  `);

  await db.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(100)
  `);

  console.log("[Orders] Tabla lista con pagos, stock y cupones");
}

async function calculateTotalFromItems(items) {
  const productsResponse = await axios.get(`${PRODUCTS_URL}/products`);
  const products = productsResponse.data;

  let total = 0;

  for (const item of items) {
    const product = products.find((p) => Number(p.id) === Number(item.productId));

    if (!product) {
      throw new Error(`Producto con ID ${item.productId} no encontrado`);
    }

    total = total + Number(product.price) * Number(item.quantity);
  }

  return Number(total.toFixed(2));
}

async function applyCouponIfExists(username, couponCode, total) {
  if (!couponCode) {
    return {
      hasCoupon: false,
      couponCode: null,
      originalTotal: total,
      discountAmount: 0,
      finalTotal: total,
      coupon: null
    };
  }

  const couponResponse = await axios.post(
    `${REWARDS_URL}/rewards/coupons/validate`,
    {
      username,
      code: couponCode,
      total
    }
  );

  return {
    hasCoupon: true,
    couponCode,
    originalTotal: couponResponse.data.originalTotal,
    discountAmount: couponResponse.data.discountAmount,
    finalTotal: couponResponse.data.finalTotal,
    coupon: couponResponse.data.coupon
  };
}

app.post("/orders", async (req, res) => {
  try {
    const {
      client_name,
      clientName,
      total,
      items,
      payment_method,
      paymentMethod,
      card,
      coupon_code,
      couponCode
    } = req.body;

    const finalClientName = client_name || clientName || "cliente";
    const finalPaymentMethod = payment_method || paymentMethod || "efectivo";
    const finalCouponCode = coupon_code || couponCode || null;

    let finalItems = [];
    let originalTotal = Number(total || 0);

    if (items && Array.isArray(items) && items.length > 0) {
      finalItems = items;

      await axios.post(`${PRODUCTS_URL}/products/check-stock`, {
        items: finalItems
      });

      originalTotal = await calculateTotalFromItems(finalItems);
    }

    if (!originalTotal || originalTotal <= 0) {
      return res.status(400).json({
        success: false,
        message: "El total del pedido debe ser mayor a cero"
      });
    }

    const couponResult = await applyCouponIfExists(
      finalClientName,
      finalCouponCode,
      originalTotal
    );

    const finalTotal = Number(couponResult.finalTotal.toFixed(2));
    let paymentData = null;

    if (finalTotal > 0) {
      const paymentResponse = await axios.post(`${PAYMENTS_URL}/api/pagos/verificar`, {
        orderId: "TEMP-" + Date.now(),
        amount: finalTotal,
        method: finalPaymentMethod,
        card
      });

      if (!paymentResponse.data.approved) {
        return res.status(400).json({
          success: false,
          message: "Pago rechazado",
          payment: paymentResponse.data
        });
      }

      paymentData = paymentResponse.data.payment;
    } else {
      paymentData = {
        transactionId: "COUPON-FREE-" + Date.now(),
        method: "cupon",
        status: "VERIFICADO"
      };
    }

    if (finalItems.length > 0) {
      await axios.put(`${PRODUCTS_URL}/products/discount-stock`, {
        items: finalItems
      });
    }

    if (couponResult.hasCoupon) {
      await axios.patch(`${REWARDS_URL}/rewards/coupons/use`, {
        username: finalClientName,
        code: finalCouponCode
      });
    }

    const result = await db.query(
      `INSERT INTO orders 
       (client_name, total, status, items, payment_method, payment_status, payment_transaction_id, original_total, discount_amount, coupon_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        finalClientName,
        finalTotal,
        "PENDIENTE",
        JSON.stringify(finalItems),
        finalTotal > 0 ? finalPaymentMethod : "cupon",
        "VERIFICADO",
        paymentData.transactionId,
        originalTotal,
        couponResult.discountAmount,
        finalCouponCode
      ]
    );

    const order = result.rows[0];

    await publish("order.created", order);

    await publish("payment.verified", {
      orderId: order.id,
      client_name: order.client_name,
      original_total: order.original_total,
      discount_amount: order.discount_amount,
      total: order.total,
      coupon_code: order.coupon_code,
      payment_method: order.payment_method,
      payment_status: order.payment_status,
      transactionId: order.payment_transaction_id
    });

    res.status(201).json({
      success: true,
      message: "Pedido creado, cupón aplicado, pago verificado y stock actualizado",
      order,
      coupon: couponResult.hasCoupon ? couponResult : null,
      payment: paymentData
    });
  } catch (error) {
    console.error("[Orders] Error creando pedido:", error.message);

    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error creando pedido",
      error: error.response?.data || error.message
    });
  }
});

app.get("/orders", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT * FROM orders ORDER BY id DESC"
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error obteniendo pedidos",
      error: error.message
    });
  }
});

app.get("/orders/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      "SELECT * FROM orders WHERE id=$1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Pedido no encontrado"
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error obteniendo pedido",
      error: error.message
    });
  }
});

app.patch("/orders/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    const result = await db.query(
      `UPDATE orders
       SET status=$1
       WHERE id=$2
       RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Pedido no encontrado"
      });
    }

    const order = result.rows[0];

    await publish("order.status.updated", order);

    if (status === "LISTO") {
      await publish("order.ready", {
        orderId: order.id,
        username: order.client_name || "cliente",
        status: "LISTO",
        message: `Tu pedido #${order.id} está listo para retirar.`
      });
    }

    res.json({
      success: true,
      message: "Estado del pedido actualizado",
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error actualizando estado del pedido",
      error: error.message
    });
  }
});

app.get("/health", (req, res) => {
  res.json({
    service: "orders",
    status: "OK",
    products_url: PRODUCTS_URL,
    payments_url: PAYMENTS_URL,
    rewards_url: REWARDS_URL
  });
});

const PORT = process.env.ORDERS_SERVICE_PORT || 4003;

app.listen(PORT, async () => {
  await initOrdersTable();
  console.log("[Orders] Puerto", PORT);
});