const { ProductRepository } = require('../repositories/ProductRepository');

class ProductService {
  constructor() {
    this.productRepo = new ProductRepository();
  }

  getAll(category) {
    if (category) {
      return this.productRepo.findByCategory(category);
    }
    return this.productRepo.findAll();
  }

  getById(id) {
    const product = this.productRepo.findById(id);
    if (!product) {
      const err = new Error('Product not found');
      err.statusCode = 404;
      throw err;
    }
    return product;
  }

  checkStock(productId, quantity) {
    const product = this.getById(productId);
    if (product.stock < quantity) {
      const err = new Error(`Insufficient stock for ${product.name}`);
      err.statusCode = 400;
      throw err;
    }
    return product;
  }

  reduceStock(productId, quantity) {
    this.productRepo.updateStock(productId, -quantity);
  }
}

module.exports = { ProductService };