const express = require('express');
const orderService = require('../services/order.service');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/mine', requireAuth, async (req, res) => {
  res.json({ orders: await orderService.getOrdersForUser(req.user.id) });
});

module.exports = router;
