const express = require('express');
const { OrderService } = require('../services/OrderService');

const router = express.Router();
const orderService = new OrderService();

// Create a new order
// Request body: { items: [{ productId, quantity }] }
router.post('/', (req, res, next) => {
  try {
    const userId = req.user.id;
    const { items } = req.body;
    const order = orderService.createOrder(userId, items);
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});

// Get current user's orders
router.get('/', (req, res, next) => {
  try {
    const userId = req.user.id;
    const orders = orderService.getUserOrders(userId);
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// Get order detail
router.get('/:id', (req, res, next) => {
  try {
    const order = orderService.getOrderDetail(Number(req.params.id));
    res.json(order);
  } catch (err) {
    next(err);
  }
});

module.exports = router;