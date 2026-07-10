const { Pool } = require("pg");

function createPool(prefix) {
  return new Pool({
    host: process.env[`${prefix}_DB_HOST`],
    port: process.env[`${prefix}_DB_PORT`],
    database: process.env[`${prefix}_DB_NAME`],
    user: process.env[`${prefix}_DB_USER`],
    password: process.env[`${prefix}_DB_PASSWORD`],
  });
}

module.exports = { createPool };