const pool = require('../db/pool');
const { HttpError } = require('../errors');
const catalogService = require('./catalog.service');

async function checkout(cartId) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const cartRes = await client.query('SELECT id FROM carts WHERE id = $1 FOR UPDATE', [cartId]);
    if (cartRes.rowCount === 0) {
      throw new HttpError(404, 'Carrito no encontrado');
    }

    const { rows: items } = await client.query(
      'SELECT article_id, quantity FROM cart_items WHERE cart_id = $1',
      [cartId]
    );
    if (items.length === 0) {
      throw new HttpError(400, 'El carrito está vacío');
    }

    const lineas = [];
    const sinStock = [];

    for (const item of items) {
      const article = await catalogService.getArticulo(item.article_id);

      if (item.quantity > article.disponible) {
        sinStock.push({
          articleId: article.articleId,
          solicitados: item.quantity,
          disponibles: article.disponible,
        });
        continue;
      }

      const unitPrice = Number(article.pvp);
      lineas.push({
        articleId: article.articleId,
        productRef: article.productRef,
        descripcion: article.descripcion,
        talla: article.talla,
        color: article.color,
        unitPrice,
        quantity: item.quantity,
        subtotal: Number((unitPrice * item.quantity).toFixed(2)),
      });
    }

    if (sinStock.length > 0) {
      throw new HttpError(409, 'Stock insuficiente', sinStock);
    }

    const total = Number(lineas.reduce((sum, l) => sum + l.subtotal, 0).toFixed(2));

    const orderRes = await client.query(
      'INSERT INTO orders (cart_id, total, status) VALUES ($1, $2, $3) RETURNING id, status, created_at',
      [cartId, total, 'preparando']
    );
    const order = orderRes.rows[0];

    for (const l of lineas) {
      await client.query(
        `INSERT INTO order_items
           (order_id, article_id, product_ref, descripcion, talla, color, unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [order.id, l.articleId, l.productRef, l.descripcion, l.talla, l.color, l.unitPrice, l.quantity]
      );
    }

    await client.query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);

    await client.query('COMMIT');

    return {
      orderId: order.id,
      status: order.status,
      createdAt: order.created_at,
      total,
      lineas,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getOrdersForAdmin() {
  const { rows } = await pool.query(
    `SELECT o.id, o.total, o.status, o.created_at,
            u.nombre AS cliente, u.email
     FROM orders o
     LEFT JOIN carts c ON c.id = o.cart_id
     LEFT JOIN users u ON u.id = c.user_id
     ORDER BY o.id DESC`
  );
  return rows;
}

async function updateOrderStatus(id, status) {
  const { rows } = await pool.query(
    'UPDATE orders SET status = $2 WHERE id = $1 RETURNING id, status',
    [id, status]
  );
  if (rows.length === 0) {
    throw new HttpError(404, 'Pedido no encontrado');
  }
  return rows[0];
}

async function getOrdersForUser(userId) {
  const { rows: orders } = await pool.query(
    `SELECT o.id, o.total, o.status, o.created_at
     FROM orders o
     JOIN carts c ON c.id = o.cart_id
     WHERE c.user_id = $1
     ORDER BY o.id DESC`,
    [userId]
  );

  if (orders.length === 0) return [];

  const { rows: items } = await pool.query(
    `SELECT order_id, article_id, descripcion, talla, color, unit_price, quantity
     FROM order_items
     WHERE order_id = ANY($1::int[])
     ORDER BY order_id, article_id`,
    [orders.map((o) => o.id)]
  );

  const lineasPorPedido = new Map();
  for (const item of items) {
    if (!lineasPorPedido.has(item.order_id)) lineasPorPedido.set(item.order_id, []);
    lineasPorPedido.get(item.order_id).push(item);
  }

  return orders.map((o) => ({
    ...o,
    lineas: lineasPorPedido.get(o.id) || [],
  }));
}

module.exports = { checkout, getOrdersForAdmin, getOrdersForUser, updateOrderStatus };
