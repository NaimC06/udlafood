require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { createPool } = require("../db/db");

const app = express();

app.use(cors());
app.use(express.json());

const db = createPool("USERS");

async function initUsersTable() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      password VARCHAR(100) NOT NULL,
      role VARCHAR(20) NOT NULL,
      name VARCHAR(100),
      email VARCHAR(100),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    INSERT INTO users (username, password, role, name, email)
    VALUES 
    ('admin', 'admin', 'ADMIN', 'Administrador UDLAFood', 'admin@udla.edu.ec'),
    ('cliente', 'cliente', 'CLIENTE', 'Cliente UDLAFood', 'cliente@udla.edu.ec'),
    ('A001', 'A001', 'CLIENTE', 'Cliente A001', 'a001@udla.edu.ec'),
    ('A002', 'A002', 'CLIENTE', 'Cliente A002', 'a002@udla.edu.ec'),
    ('A003', 'A003', 'CLIENTE', 'Cliente A003', 'a003@udla.edu.ec'),
    ('A004', 'A004', 'CLIENTE', 'Cliente A004', 'a004@udla.edu.ec'),
    ('A005', 'A005', 'CLIENTE', 'Cliente A005', 'a005@udla.edu.ec')
    ON CONFLICT (username) DO NOTHING
  `);

  console.log("[Users Service] Tabla users lista con usuarios extra");
}

app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const result = await db.query(
      "SELECT id, username, role, name, email FROM users WHERE username=$1 AND password=$2",
      [username, password]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Credenciales incorrectas"
      });
    }

    res.json({
      success: true,
      user: result.rows[0],
      token: "fake-jwt-token"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error en login",
      error: error.message
    });
  }
});

// Ruta para ver usuarios, útil para evidencia del profe
app.get("/users", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT id, username, role, name, email, created_at FROM users ORDER BY id ASC"
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error obteniendo usuarios",
      error: error.message
    });
  }
});

app.get("/health", (req, res) => {
  res.json({
    service: "users-service",
    status: "OK"
  });
});

const PORT = process.env.USERS_SERVICE_PORT || 4001;

app.listen(PORT, async () => {
  await initUsersTable();
  console.log(`[Users Service] Corriendo en puerto ${PORT}`);
});