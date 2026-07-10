require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { createPool } = require("../db/db");

const app = express();
app.use(cors());
app.use(express.json());

const db = createPool("NOTIFICATIONS");

async function initNotificationsTable() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50),
      order_id INT,
      message TEXT NOT NULL,
      read BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log("[Notifications Service] Tabla notifications lista");
}

app.post("/notifications", async (req, res) => {
  const { username, orderId, message } = req.body;

  const result = await db.query(
    `
    INSERT INTO notifications (username, order_id, message)
    VALUES ($1, $2, $3)
    RETURNING *
    `,
    [username, orderId, message]
  );

  res.status(201).json(result.rows[0]);
});

app.get("/notifications/:username", async (req, res) => {
  const { username } = req.params;

  const result = await db.query(
    "SELECT * FROM notifications WHERE username=$1 ORDER BY id DESC",
    [username]
  );

  res.json(result.rows);
});

app.get("/health", (req, res) => {
  res.json({ service: "notifications-service", status: "OK" });
});

const PORT = process.env.NOTIFICATIONS_SERVICE_PORT || 4004;

app.listen(PORT, async () => {
  await initNotificationsTable();
  console.log(`[Notifications Service] Corriendo en puerto ${PORT}`);
});