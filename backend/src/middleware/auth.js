const jwt = require('jsonwebtoken');
const config = require('../config');
const { HttpError } = require('../errors');

function requireAuth(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');

  if (tipo !== 'Bearer' || !token) {
    return next(new HttpError(401, 'Token no proporcionado'));
  }

  try {
    const payload = jwt.verify(token, config.jwt.secret);
    req.user = { id: Number(payload.sub), role: payload.role };
    next();
  } catch (err) {
    next(new HttpError(401, 'Token no válido o caducado'));
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new HttpError(403, 'No tienes permiso para esta acción'));
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
