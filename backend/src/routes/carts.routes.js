const express = require('express');
const { z } = require('zod');
const cartService = require('../services/cart.service');
const orderService = require('../services/order.service');
const { requireAuth } = require('../middleware/auth');
const { HttpError } = require('../errors');

const router = express.Router();

const uuidSchema = z.string().uuid();

const itemSchema = z.object({
  articleId: z.string().min(1),
  quantity: z.number().int().min(1).max(25),
});

const updateSchema = z.object({
  quantity: z.number().int().min(1).max(25),
});

function parseCartId(cartId) {
  const result = uuidSchema.safeParse(cartId);
  if (!result.success) {
    throw new HttpError(404, 'Carrito no encontrado');
  }
  return result.data;
}

router.post('/', requireAuth, async (req, res) => {
  const cartId = await cartService.createCart(req.user.id);
  res.status(201).json({ cartId });
});

router.get('/mine', requireAuth, async (req, res) => {
  res.json({ cartId: await cartService.getUserCart(req.user.id) });
});

router.get('/:cartId', async (req, res) => {
  res.json(await cartService.getCart(parseCartId(req.params.cartId)));
});

router.post('/:cartId/items', async (req, res) => {
  const { articleId, quantity } = itemSchema.parse(req.body);
  res.json(await cartService.addItem(parseCartId(req.params.cartId), articleId, quantity));
});

router.patch('/:cartId/items/:articleId', async (req, res) => {
  const { quantity } = updateSchema.parse(req.body);
  res.json(
    await cartService.updateItem(parseCartId(req.params.cartId), req.params.articleId, quantity)
  );
});

router.delete('/:cartId/items/:articleId', async (req, res) => {
  res.json(await cartService.removeItem(parseCartId(req.params.cartId), req.params.articleId));
});

router.post('/:cartId/checkout', async (req, res) => {
  const order = await orderService.checkout(parseCartId(req.params.cartId));
  res.status(201).json(order);
});

module.exports = router;
