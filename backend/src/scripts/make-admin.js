const pool = require('../db/pool');

async function main() {
  const email = process.argv[2];
  if (!email) {
    throw new Error('Uso: npm run make-admin -- correo@ejemplo.com');
  }

  const { rows } = await pool.query(
    "UPDATE users SET role = 'admin' WHERE email = $1 RETURNING email",
    [email.trim().toLowerCase()]
  );
  if (rows.length === 0) {
    throw new Error(`No existe ningún usuario con el email ${email}`);
  }

  console.log(`${rows[0].email} ahora es admin`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
