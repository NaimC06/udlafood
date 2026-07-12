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
  Seguridad:
  - Las credenciales NO se escriben directamente en el código.
  - Los usuarios de prueba se cargan desde variables de entorno.
  - El archivo .env no debe subirse a GitHub.
  - Las contraseñas se guardan en la base de datos como hash bcrypt.
*/

async function hashPassword(password) {
  return await bcrypt.hash(password, SALT_ROUNDS);
}

async function comparePassword(password, hashedPassword) {
  return await bcrypt.compare(password, hashedPassword);
}

function getSeedUsersFromEnv() {
  if (!process.env.SEED_USERS_JSON) {
    console.log("[Users Service] No se encontraron usuarios semilla en variables de entorno");
    return [];
  }

  try {
    const users = JSON.parse(process.env.SEED_USERS_JSON);

    if (!Array.isArray(users)) {
      console.log("[Users Service] SEED_USERS_JSON debe ser un arreglo");
      return [];
    }

    return users;
  } catch (error) {
    console.error("[Users Service] Error leyendo SEED_USERS_JSON:", error.message);
    return [];
  }
}

async function createOrUpdateUser(username, password, role, name, email) {
  if (!username || !password || !role) {
    console.log("[Users Service] Usuario semilla incompleto, no se creó");
    return;
  }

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
      [hashedPassword, role, name || null, email || null, username]
    );

    console.log(`[Users Service] Usuario actualizado de forma segura: ${username}`);
    return;
  }

  await db.query(
    `INSERT INTO users (username, password, role, name, email)
     VALUES ($1, $2, $3, $4, $5)`,
    [username, hashedPassword, role, name || null, email || null]
  );

  console.log(`[Users Service] Usuario creado de forma segura: ${username}`);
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

  const seedUsers = getSeedUsersFromEnv();

  for (const user of seedUsers) {
    await createOrUpdateUser(
      user.username,
      user.password,
      user.role,
      user.name,
      user.email
    );
  }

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
    security: "Passwords encrypted with bcrypt and credentials loaded from environment variables"
  });
});

const PORT = process.env.USERS_SERVICE_PORT || 4001;

app.listen(PORT, async () => {
  await initUsersTable();
  console.log(`[Users Service] Corriendo en puerto ${PORT}`);
});