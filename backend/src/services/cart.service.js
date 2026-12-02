const pool = require('../db/pool');
const { HttpError } = require('../errors');
const catalogService = require('./catalog.service');

async function assertCartExists(cartId, client = pool) {
  const { rowCount } = await client.query('SELECT 1 FROM carts WHERE id = $1', [cartId]);
  if (rowCount === 0) {
    throw new HttpError(404, 'Carrito no encontrado');
  }
}

function assertStock(article, quantity) {
  if (quantity > article.disponible) {
    throw new HttpError(
      409,
      `Stock insuficiente para ${article.articleId}: disponibles ${article.disponible}, solicitados ${quantity}`
    );
  }
}

async function createCart(userId) {
  const { rows } = await pool.query(
    'INSERT INTO carts (user_id) VALUES ($1) RETURNING id',
    [userId]
  );
  return rows[0].id;
}

async function getCart(cartId) {
  await assertCartExists(cartId);

  const { rows } = await pool.query(
    'SELECT article_id, quantity FROM cart_items WHERE cart_id = $1 ORDER BY article_id',
    [cartId]
  );

  const lineas = await Promise.all(
    rows.map(async (row) => {
      const article = await catalogService.getArticulo(row.article_id);
      const pvp = Number(article.pvp);
      return {
        articleId: article.articleId,
        productRef: article.productRef,
        descripcion: article.descripcion,
        talla: article.talla,
        color: article.color,
        imagenes: article.imagenes,
        quantity: row.quantity,
        disponible: article.disponible,
        pvp,
        subtotal: Number((pvp * row.quantity).toFixed(2)),
        stockOk: row.quantity <= article.disponible,
      };
    })
  );

  const total = Number(lineas.reduce((sum, l) => sum + l.subtotal, 0).toFixed(2));

  return { cartId, lineas, total };
}

async function addItem(cartId, articleId, quantity) {
  await assertCartExists(cartId);

  const article = await catalogService.getArticulo(articleId);

  const { rows } = await pool.query(
    'SELECT quantity FROM cart_items WHERE cart_id = $1 AND article_id = $2',
    [cartId, articleId]
  );
  const total = (rows[0]?.quantity || 0) + quantity;
  assertStock(article, total);

  await pool.query(
    `INSERT INTO cart_items (cart_id, article_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (cart_id, article_id)
     DO UPDATE SET quantity = EXCLUDED.quantity`,
    [cartId, articleId, total]
  );

  return getCart(cartId);
}

async function updateItem(cartId, articleId, quantity) {
  await assertCartExists(cartId);

  const article = await catalogService.getArticulo(articleId);
  assertStock(article, quantity);

  const { rowCount } = await pool.query(
    'UPDATE cart_items SET quantity = $3 WHERE cart_id = $1 AND article_id = $2',
    [cartId, articleId, quantity]
  );
  if (rowCount === 0) {
    throw new HttpError(404, 'El artículo no está en el carrito');
  }

  return getCart(cartId);
}

async function removeItem(cartId, articleId) {
  await assertCartExists(cartId);

  const { rowCount } = await pool.query(
    'DELETE FROM cart_items WHERE cart_id = $1 AND article_id = $2',
    [cartId, articleId]
  );
  if (rowCount === 0) {
    throw new HttpError(404, 'El artículo no está en el carrito');
  }

  return getCart(cartId);
}

async function getUserCart(userId) {
  const { rows } = await pool.query(
    `SELECT c.id
     FROM carts c
     WHERE c.user_id = $1
     ORDER BY
       EXISTS (SELECT 1 FROM cart_items ci WHERE ci.cart_id = c.id) DESC,
       c.created_at DESC
     LIMIT 1`,
    [userId]
  );

  return rows[0]?.id || createCart(userId);
}

module.exports = {
  createCart,
  getUserCart,
  getCart,
  addItem,
  updateItem,
  removeItem,
  assertCartExists,
};
