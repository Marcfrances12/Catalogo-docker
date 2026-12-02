const express = require('express');
const catalogService = require('../services/catalog.service');

const router = express.Router();

router.get('/familias', async (req, res) => {
  res.json(await catalogService.getFamilias());
});

router.get('/subfamilias/:ref/productos', async (req, res) => {
  res.json(await catalogService.getProductosEnSubfamilia(req.params.ref));
});

router.get('/productos/:ref', async (req, res) => {
  res.json(await catalogService.getProducto(req.params.ref));
});

router.get('/articulos/:id', async (req, res) => {
  res.json(await catalogService.getArticulo(req.params.id));
});

module.exports = router;
