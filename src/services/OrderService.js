const { OrderRepository } = require('../repositories/OrderRepository');
const { ProductService } = require('./ProductService');

class OrderService {
  constructor() {
    this.orderRepo = new OrderRepository();
    this.productService = new ProductService();
  }

  createOrder(userId, items) {
    if (!items || items.length === 0) {
      const err = new Error('Order must contain at least one item');
      err.statusCode = 400;
      throw err;
    }

    // Validate stock for all items first
    let totalAmount = 0;
    const validatedItems = items.map((item) => {
      const product = this.productService.checkStock(item.productId, item.quantity);
      const lineTotal = product.price * item.quantity;
      totalAmount += lineTotal;
      return { productId: product.id, quantity: item.quantity, unitPrice: product.price };
    });

    // Create order record
    const order = this.orderRepo.create(userId, totalAmount);

    // Create order items and reduce stock
    validatedItems.forEach((item) => {
      this.orderRepo.addItem(order.id, item.productId, item.quantity, item.unitPrice);
      this.productService.reduceStock(item.productId, item.quantity);
    });

    return this.getOrderDetail(order.id);
  }

  getOrderDetail(orderId) {
    const order = this.orderRepo.findById(orderId);
    if (!order) {
      const err = new Error('Order not found');
      err.statusCode = 404;
      throw err;
    }
    const items = this.orderRepo.getItems(orderId);
    return { ...order, items };
  }

  getUserOrders(userId) {
    return this.orderRepo.findByUserId(userId);
  }
}

module.exports = { OrderService };