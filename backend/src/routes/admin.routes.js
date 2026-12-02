const express = require('express');
const { z } = require('zod');
const authService = require('../services/auth.service');
const orderService = require('../services/order.service');
const { requireAuth, requireRole } = require('../middleware/auth');
const { HttpError } = require('../errors');

const router = express.Router();

const roleSchema = z.enum(['user', 'admin']);
const statusSchema = z.enum([
  'confirmado',
  'preparando',
  'enviado',
  'entregado',
  'cancelado',
]);
const idSchema = z.coerce.number().int().positive();

const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72),
  nombre: z.string().trim().min(1).max(100),
  role: roleSchema,
});

// Solo usuarios con rol admin pueden llegar a cualquiera de estas rutas.
router.use(requireAuth, requireRole('admin'));

router.get('/users', async (req, res) => {
  res.json({ users: await authService.getUsers() });
});

router.post('/users', async (req, res) => {
  const data = createUserSchema.parse(req.body);
  res.status(201).json({ user: await authService.createUserByAdmin(data) });
});

router.patch('/users/:id/role', async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const { role } = z.object({ role: roleSchema }).parse(req.body);

  if (role !== 'admin' && id === req.user.id) {
    throw new HttpError(400, 'No puedes quitarte tu propio rol de admin');
  }

  res.json({ user: await authService.updateUserRole(id, role) });
});

router.get('/orders', async (req, res) => {
  res.json({ orders: await orderService.getOrdersForAdmin() });
});

router.patch('/orders/:id/status', async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const { status } = z.object({ status: statusSchema }).parse(req.body);
  res.json({ order: await orderService.updateOrderStatus(id, status) });
});

module.exports = router;
