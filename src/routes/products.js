const express = require('express');
const { ProductService } = require('../services/ProductService');

const router = express.Router();
const productService = new ProductService();

router.get('/', (req, res, next) => {
  try {
    const { category } = req.query;
    const products = productService.getAll(category);
    res.json(products);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', (req, res, next) => {
  try {
    const product = productService.getById(Number(req.params.id));
    res.json(product);
  } catch (err) {
    next(err);
  }
});

module.exports = router;