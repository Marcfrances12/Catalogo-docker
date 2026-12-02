const argon2 = require('argon2');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const config = require('../config');
const { HttpError } = require('../errors');

function signToken(user) {
  return jwt.sign({ role: user.role }, config.jwt.secret, {
    subject: String(user.id),
    expiresIn: config.jwt.expiresIn,
  });
}

async function register({ email, password, nombre }) {
  const passwordHash = await argon2.hash(password);

  try {
    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash, nombre)
       VALUES ($1, $2, $3)
       RETURNING id, email, nombre, role`,
      [email, passwordHash, nombre]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') {
      throw new HttpError(409, 'Ya existe un usuario con ese email');
    }
    throw err;
  }
}

async function login(email, password) {
  const { rows } = await pool.query(
    'SELECT id, email, nombre, role, password_hash FROM users WHERE email = $1',
    [email]
  );
  const user = rows[0];

  const valida = user && (await argon2.verify(user.password_hash, password));
  if (!valida) {
    throw new HttpError(401, 'Email o contraseña incorrectos');
  }

  return { id: user.id, email: user.email, nombre: user.nombre, role: user.role };
}

async function getUserById(id) {
  const { rows } = await pool.query(
    'SELECT id, email, nombre, role FROM users WHERE id = $1',
    [id]
  );
  if (rows.length === 0) {
    throw new HttpError(404, 'Usuario no encontrado');
  }
  return rows[0];
}

async function getUsers() {
  const { rows } = await pool.query(
    'SELECT id, email, nombre, role, created_at FROM users ORDER BY id'
  );
  return rows;
}

async function createUserByAdmin({ email, password, nombre, role }) {
  const passwordHash = await argon2.hash(password);

  try {
    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash, nombre, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, nombre, role`,
      [email, passwordHash, nombre, role]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') {
      throw new HttpError(409, 'Ya existe un usuario con ese email');
    }
    throw err;
  }
}

async function updateUserRole(id, role) {
  const { rows } = await pool.query(
    'UPDATE users SET role = $2 WHERE id = $1 RETURNING id, email, nombre, role',
    [id, role]
  );
  if (rows.length === 0) {
    throw new HttpError(404, 'Usuario no encontrado');
  }
  return rows[0];
}

module.exports = {
  signToken,
  register,
  login,
  getUserById,
  getUsers,
  createUserByAdmin,
  updateUserRole,
};
