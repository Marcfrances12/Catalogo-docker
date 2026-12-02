const config = require('../config');
const { HttpError } = require('../errors');

const cache = new Map();

async function estelaGet(route) {
  const cached = cache.get(route);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }

  const url =
    `${config.estela.baseUrl}?r=${route}` +
    `&cli=${encodeURIComponent(config.estela.cli)}` +
    `&apikey=${encodeURIComponent(config.estela.apikey)}`;

  let res;
  try {
    res = await fetch(url);
  } catch (err) {
    throw new HttpError(502, 'No se pudo conectar con la API de ES-TELA');
  }

  if (!res.ok) {
    throw new HttpError(502, `La API de ES-TELA respondió con estado ${res.status}`);
  }

  let data;
  try {
    data = await res.json();
  } catch (err) {
    throw new HttpError(502, 'La API de ES-TELA devolvió una respuesta no válida');
  }

  if (config.cacheTtlMs > 0) {
    cache.set(route, { data, expires: Date.now() + config.cacheTtlMs });
  }

  return data;
}

module.exports = { estelaGet };
