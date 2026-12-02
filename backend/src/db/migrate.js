const fs = require('fs');
const path = require('path');
const pool = require('./pool');

async function migrate() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('Base de datos lista');
}

migrate()
  .catch((err) => {
    console.error('Error al crear las tablas:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
