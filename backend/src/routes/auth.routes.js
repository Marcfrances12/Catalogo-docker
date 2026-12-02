const express = require('express');
const { z } = require('zod');
const authService = require('../services/auth.service');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72),
  nombre: z.string().trim().min(1).max(100),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

router.post('/register', async (req, res) => {
  const data = registerSchema.parse(req.body);
  const user = await authService.register(data);
  res.status(201).json({ user, token: authService.signToken(user) });
});

router.post('/login', async (req, res) => {
  const data = loginSchema.parse(req.body);
  const user = await authService.login(data.email, data.password);
  res.json({ user, token: authService.signToken(user) });
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: await authService.getUserById(req.user.id) });
});

router.get('/users', requireAuth, requireRole('admin'), async (req, res) => {
  res.json({ users: await authService.getUsers() });
});

module.exports = router;
