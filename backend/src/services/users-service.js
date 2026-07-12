require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const { createPool } = require("../db/db");

const app = express();

app.use(cors());
app.use(express.json());

const db = createPool("USERS");

const SALT_ROUNDS = 10;

/*
  Usuarios de prueba para la demo académica:

  ADMIN:
  - Usuario: admin
  - Contraseña: admin123

  CLIENTES:
  - Usuario: cliente
  - Contraseña: cliente123

  - Usuario: A001
  - Contraseña: A001123

  - Usuario: A002
  - Contraseña: A002123

  - Usuario: A003
  - Contraseña: A003123

  - Usuario: A004
  - Contraseña: A004123

  - Usuario: A005
  - Contraseña: A005123

  Nota:
  Estas credenciales son solo para pruebas académicas.
  En la base de datos las contraseñas NO se guardan en texto plano.
  Se guardan encriptadas usando bcrypt.
*/

async function hashPassword(password) {
  return await bcrypt.hash(password, SALT_ROUNDS);
}

async function comparePassword(password, hashedPassword) {
  return await bcrypt.compare(password, hashedPassword);
}

async function createOrUpdateUser(username, password, role, name, email) {
  const existingUser = await db.query(
    "SELECT id FROM users WHERE username=$1",
    [username]
  );

  const hashedPassword = await hashPassword(password);

  if (existingUser.rows.length > 0) {
    await db.query(
      `UPDATE users
       SET password=$1, role=$2, name=$3, email=$4
       WHERE username=$5`,
      [hashedPassword, role, name, email, username]
    );

    console.log(`[Users Service] Usuario actualizado con contraseña segura: ${username}`);
    return;
  }

  await db.query(
    `INSERT INTO users (username, password, role, name, email)
     VALUES ($1, $2, $3, $4, $5)`,
    [username, hashedPassword, role, name, email]
  );

  console.log(`[Users Service] Usuario creado con contraseña segura: ${username}`);
}

async function migratePlainTextPasswords() {
  const users = await db.query(
    "SELECT id, username, password FROM users"
  );

  for (const user of users.rows) {
    const password = String(user.password || "");

    const alreadyEncrypted =
      password.startsWith("$2a$") ||
      password.startsWith("$2b$") ||
      password.startsWith("$2y$");

    if (!alreadyEncrypted) {
      const hashedPassword = await hashPassword(password);

      await db.query(
        "UPDATE users SET password=$1 WHERE id=$2",
        [hashedPassword, user.id]
      );

      console.log(`[Users Service] Contraseña antigua encriptada para ${user.username}`);
    }
  }
}

async function initUsersTable() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL,
      name VARCHAR(100),
      email VARCHAR(100),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    ALTER TABLE users
    ALTER COLUMN password TYPE VARCHAR(255)
  `);

  await migratePlainTextPasswords();

  await createOrUpdateUser(
    process.env.ADMIN_USERNAME || "admin",
    process.env.ADMIN_PASSWORD || "admin123",
    "ADMIN",
    "Administrador UDLAFood",
    "admin@udla.edu.ec"
  );

  await createOrUpdateUser(
    process.env.CLIENT_USERNAME || "cliente",
    process.env.CLIENT_PASSWORD || "cliente123",
    "CLIENTE",
    "Cliente UDLAFood",
    "cliente@udla.edu.ec"
  );

  await createOrUpdateUser(
    process.env.A001_USERNAME || "A001",
    process.env.A001_PASSWORD || "A001123",
    "CLIENTE",
    "Cliente A001",
    "a001@udla.edu.ec"
  );

  await createOrUpdateUser(
    process.env.A002_USERNAME || "A002",
    process.env.A002_PASSWORD || "A002123",
    "CLIENTE",
    "Cliente A002",
    "a002@udla.edu.ec"
  );

  await createOrUpdateUser(
    process.env.A003_USERNAME || "A003",
    process.env.A003_PASSWORD || "A003123",
    "CLIENTE",
    "Cliente A003",
    "a003@udla.edu.ec"
  );

  await createOrUpdateUser(
    process.env.A004_USERNAME || "A004",
    process.env.A004_PASSWORD || "A004123",
    "CLIENTE",
    "Cliente A004",
    "a004@udla.edu.ec"
  );

  await createOrUpdateUser(
    process.env.A005_USERNAME || "A005",
    process.env.A005_PASSWORD || "A005123",
    "CLIENTE",
    "Cliente A005",
    "a005@udla.edu.ec"
  );

  console.log("[Users Service] Tabla users lista con contraseñas encriptadas");
}

app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Debe ingresar usuario y contraseña"
      });
    }

    const result = await db.query(
      "SELECT id, username, password, role, name, email FROM users WHERE username=$1",
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Credenciales incorrectas"
      });
    }

    const user = result.rows[0];

    const validPassword = await comparePassword(password, user.password);

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: "Credenciales incorrectas"
      });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        email: user.email
      },
      token: "demo-token-auth"
    });
  } catch (error) {
    console.error("[Users Service] Error en login:", error.message);

    res.status(500).json({
      success: false,
      message: "Error en login",
      error: error.message
    });
  }
});

app.get("/users", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT id, username, role, name, email, created_at FROM users ORDER BY id ASC"
    );

    res.json(result.rows);
  } catch (error) {
    console.error("[Users Service] Error obteniendo usuarios:", error.message);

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
    status: "OK",
    security: "Passwords encrypted with bcrypt"
  });
});

const PORT = process.env.USERS_SERVICE_PORT || 4001;

app.listen(PORT, async () => {
  await initUsersTable();
  console.log(`[Users Service] Corriendo en puerto ${PORT}`);
});