require("dotenv").config();

const express = require("express");
const cors = require("cors");
const axios = require("axios");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("../swagger/swagger.json");
const { askGemini } = require("../ai/geminiService");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const USERS_URL = process.env.USERS_URL || "http://localhost:4001";
const PRODUCTS_URL = process.env.PRODUCTS_URL || "http://localhost:4002";
const ORDERS_URL = process.env.ORDERS_URL || "http://localhost:4003";
const NOTIFICATIONS_URL = process.env.NOTIFICATIONS_URL || "http://localhost:4004";
const PAYMENTS_URL = process.env.PAYMENTS_URL || "http://localhost:3005";
const REWARDS_URL = process.env.REWARDS_URL || "http://localhost:4006";
const AZURE_FUNCTION_URL = process.env.AZURE_FUNCTION_URL || "http://localhost:7071";

app.get("/health", (req, res) => {
  res.json({
    service: "api-gateway",
    status: "OK",
    services: {
      users: USERS_URL,
      products: PRODUCTS_URL,
      orders: ORDERS_URL,
      notifications: NOTIFICATIONS_URL,
      payments: PAYMENTS_URL,
      rewards: REWARDS_URL,
      azureFunction: AZURE_FUNCTION_URL
    }
  });
});

// =======================
// AUTH / USERS
// =======================

app.post("/api/auth/login", async (req, res) => {
  try {
    const response = await axios.post(`${USERS_URL}/login`, req.body);
    res.status(response.status).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error en login"
    });
  }
});

// =======================
// PRODUCTS
// =======================

app.get("/api/products", async (req, res) => {
  try {
    const response = await axios.get(`${PRODUCTS_URL}/products`);
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error obteniendo productos"
    });
  }
});

app.post("/api/products", async (req, res) => {
  try {
    const response = await axios.post(`${PRODUCTS_URL}/products`, req.body);
    res.status(201).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error creando producto"
    });
  }
});

app.put("/api/products/:id", async (req, res) => {
  try {
    const response = await axios.put(
      `${PRODUCTS_URL}/products/${req.params.id}`,
      req.body
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error actualizando producto"
    });
  }
});

app.patch("/api/products/:id/status", async (req, res) => {
  try {
    const response = await axios.patch(
      `${PRODUCTS_URL}/products/${req.params.id}/status`,
      req.body
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error cambiando estado del producto"
    });
  }
});

app.put("/api/products/:id/stock", async (req, res) => {
  try {
    const response = await axios.put(
      `${PRODUCTS_URL}/products/${req.params.id}/stock`,
      req.body
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error actualizando stock del producto"
    });
  }
});

app.post("/api/products/check-stock", async (req, res) => {
  try {
    const response = await axios.post(
      `${PRODUCTS_URL}/products/check-stock`,
      req.body
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error verificando stock",
      error: error.response?.data || null
    });
  }
});

app.put("/api/products/discount-stock", async (req, res) => {
  try {
    const response = await axios.put(
      `${PRODUCTS_URL}/products/discount-stock`,
      req.body
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error descontando stock",
      error: error.response?.data || null
    });
  }
});

// =======================
// ORDERS
// =======================

app.post("/api/orders", async (req, res) => {
  try {
    const response = await axios.post(`${ORDERS_URL}/orders`, req.body);
    res.status(201).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error creando pedido",
      error: error.response?.data || null
    });
  }
});

app.get("/api/orders", async (req, res) => {
  try {
    const response = await axios.get(`${ORDERS_URL}/orders`);
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error obteniendo pedidos"
    });
  }
});

app.get("/api/orders/:id", async (req, res) => {
  try {
    const response = await axios.get(`${ORDERS_URL}/orders/${req.params.id}`);
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error obteniendo pedido"
    });
  }
});

app.patch("/api/orders/:id/status", async (req, res) => {
  try {
    const response = await axios.patch(
      `${ORDERS_URL}/orders/${req.params.id}/status`,
      req.body
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error actualizando estado del pedido"
    });
  }
});

// =======================
// PAYMENTS
// =======================

app.get("/api/pagos", async (req, res) => {
  try {
    const response = await axios.get(`${PAYMENTS_URL}/api/pagos`);
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error conectando con servicio de pagos"
    });
  }
});

app.post("/api/pagos/verificar", async (req, res) => {
  try {
    const response = await axios.post(
      `${PAYMENTS_URL}/api/pagos/verificar`,
      req.body
    );
    res.status(response.status).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      approved: false,
      message: error.response?.data?.message || "Error verificando pago",
      error: error.response?.data || null
    });
  }
});

app.get("/api/pagos/historial", async (req, res) => {
  try {
    const response = await axios.get(`${PAYMENTS_URL}/api/pagos/historial`);
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error obteniendo historial de pagos"
    });
  }
});

// =======================
// REWARDS / RULETA
// =======================

app.get("/api/rewards/:username", async (req, res) => {
  try {
    const response = await axios.get(
      `${REWARDS_URL}/rewards/${req.params.username}`
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error obteniendo estado de ruleta",
      error: error.response?.data || null
    });
  }
});

app.post("/api/rewards/spin", async (req, res) => {
  try {
    const response = await axios.post(
      `${REWARDS_URL}/rewards/spin`,
      req.body
    );
    res.status(response.status).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error girando la ruleta",
      error: error.response?.data || null
    });
  }
});

app.get("/api/rewards/coupons/:username", async (req, res) => {
  try {
    const response = await axios.get(
      `${REWARDS_URL}/rewards/coupons/${req.params.username}`
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error obteniendo cupones",
      error: error.response?.data || null
    });
  }
});

app.post("/api/rewards/coupons/validate", async (req, res) => {
  try {
    const response = await axios.post(
      `${REWARDS_URL}/rewards/coupons/validate`,
      req.body
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      valid: false,
      message: error.response?.data?.message || "Error validando cupón",
      error: error.response?.data || null
    });
  }
});

app.patch("/api/rewards/coupons/use", async (req, res) => {
  try {
    const response = await axios.patch(
      `${REWARDS_URL}/rewards/coupons/use`,
      req.body
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error usando cupón",
      error: error.response?.data || null
    });
  }
});

app.get("/api/rewards/admin/spins", async (req, res) => {
  try {
    const response = await axios.get(`${REWARDS_URL}/rewards/admin/spins`);
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: "Error obteniendo giros de ruleta"
    });
  }
});

app.get("/api/rewards/admin/coupons", async (req, res) => {
  try {
    const response = await axios.get(`${REWARDS_URL}/rewards/admin/coupons`);
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: "Error obteniendo cupones admin"
    });
  }
});

// =======================
// AZURE FUNCTIONS / SERVERLESS
// =======================

app.get("/api/azure/promo", async (req, res) => {
  try {
    const { username, total } = req.query;

    const response = await axios.get(
      `${AZURE_FUNCTION_URL}/api/promoFunction`,
      {
        params: {
          username: username || "cliente",
          total: total || 0
        }
      }
    );

    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: "Error conectando con Azure Function",
      error: error.response?.data || null
    });
  }
});

app.post("/api/azure/promo", async (req, res) => {
  try {
    const response = await axios.post(
      `${AZURE_FUNCTION_URL}/api/promoFunction`,
      req.body
    );

    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: "Error conectando con Azure Function",
      error: error.response?.data || null
    });
  }
});

// =======================
// NOTIFICATIONS
// =======================

app.get("/api/notifications/:username", async (req, res) => {
  try {
    const response = await axios.get(
      `${NOTIFICATIONS_URL}/notifications/${req.params.username}`
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Error obteniendo notificaciones"
    });
  }
});

// =======================
// AI - CLIENTE
// =======================

app.post("/api/ai/recommend-dessert", async (req, res) => {
  try {
    const { message } = req.body;

    const productsResponse = await axios.get(`${PRODUCTS_URL}/products`);
    const products = productsResponse.data;

    const availableProducts = products.filter(
      (p) => p.available && Number(p.stock) > 0
    );

    const productList = availableProducts
      .map(
        (p) =>
          `Producto: ${p.name}. Descripción: ${p.description}. Precio: $${p.price}. Stock: ${p.stock}.`
      )
      .join("\n");

    const fallbackText =
      "Te recomiendo el Brownie de chocolate si quieres algo intenso y dulce. También puedes elegir el Cheesecake de frutos rojos si prefieres algo más fresco.";

    const prompt = `
Actúa como asistente de ventas de UDLAFood.

El cliente escribió:
"${message}"

Catálogo disponible:
${productList}

Reglas:
- Recomienda máximo 2 postres.
- No repitas siempre el mismo producto.
- Relaciona la recomendación con el gusto del cliente.
- Si pide chocolate, recomienda Brownie o Torta de chocolate.
- Si pide algo fresco, recomienda Cheesecake o Mousse de maracuyá.
- Si pide algo económico, recomienda Galleta con chispas.
- Si pide algo clásico, recomienda Tres leches o Flan.
- No recomiendes productos sin stock.
- Responde en español, corto y natural.
`;

    const recommendation = await askGemini(prompt, fallbackText);

    res.json({
      success: true,
      recommendation
    });
  } catch (error) {
    console.error("[AI Recommend] Error:", error);
    res.status(500).json({
      success: false,
      message: "Error generando recomendación"
    });
  }
});

// =======================
// AI - ADMIN
// =======================

app.post("/api/ai/admin-summary", async (req, res) => {
  try {
    const ordersResponse = await axios.get(`${ORDERS_URL}/orders`);
    const productsResponse = await axios.get(`${PRODUCTS_URL}/products`);

    const orders = ordersResponse.data;
    const products = productsResponse.data;

    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) => o.status === "PENDIENTE").length;
    const preparingOrders = orders.filter((o) => o.status === "EN_PREPARACION").length;
    const readyOrders = orders.filter((o) => o.status === "LISTO").length;
    const deliveredOrders = orders.filter((o) => o.status === "ENTREGADO").length;

    const totalSales = orders.reduce((sum, order) => {
      return sum + Number(order.total || 0);
    }, 0);

    const lowStockProducts = products.filter((p) => Number(p.stock) <= 5);
    const unavailableProducts = products.filter((p) => !p.available);

    const fallbackText = `
Resumen administrativo UDLAFood:
- Total de pedidos registrados: ${totalOrders}.
- Pedidos pendientes: ${pendingOrders}.
- En preparación: ${preparingOrders}.
- Listos: ${readyOrders}.
- Entregados: ${deliveredOrders}.
- Venta total aproximada: $${totalSales.toFixed(2)}.
- Productos con bajo stock: ${
      lowStockProducts.length > 0
        ? lowStockProducts.map((p) => `${p.name} (${p.stock})`).join(", ")
        : "ninguno"
    }.
- Productos no disponibles: ${
      unavailableProducts.length > 0
        ? unavailableProducts.map((p) => p.name).join(", ")
        : "ninguno"
    }.
Recomendación: revisar los productos con menor stock y priorizar los pedidos en estado PENDIENTE o EN_PREPARACION.
`;

    const prompt = `
Actúa como analista administrativo de UDLAFood.

Datos calculados:
Total de pedidos: ${totalOrders}
Pendientes: ${pendingOrders}
En preparación: ${preparingOrders}
Listos: ${readyOrders}
Entregados: ${deliveredOrders}
Venta total aproximada: $${totalSales.toFixed(2)}
Productos con bajo stock: ${JSON.stringify(lowStockProducts)}
Productos no disponibles: ${JSON.stringify(unavailableProducts)}
Productos completos: ${JSON.stringify(products)}
Pedidos completos: ${JSON.stringify(orders)}

Genera un resumen administrativo claro en español.
Incluye:
1. Conteo de pedidos por estado.
2. Venta total aproximada.
3. Inventario y bajo stock.
4. Recomendación operativa.
No recomiendes postres como si fueras asistente de cliente.
`;

    const summary = await askGemini(prompt, fallbackText);

    res.json({
      success: true,
      summary
    });
  } catch (error) {
    console.error("[AI Admin Summary] Error:", error);
    res.status(500).json({
      success: false,
      message: "Error generando resumen administrativo"
    });
  }
});

const PORT = process.env.PORT_GATEWAY || 3000;

app.listen(PORT, () => {
  console.log(`[API Gateway] Corriendo en http://localhost:${PORT}`);
  console.log(`[Swagger] Disponible en http://localhost:${PORT}/api-docs`);
  console.log(`[Payments] Conectado a ${PAYMENTS_URL}`);
  console.log(`[Rewards] Conectado a ${REWARDS_URL}`);
  console.log(`[Azure Function] Conectado a ${AZURE_FUNCTION_URL}`);
});