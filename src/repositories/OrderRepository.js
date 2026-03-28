const { getDb, saveDb } = require('../database/init');

class OrderRepository {
  create(userId, totalAmount) {
    const db = getDb();
    const stmt = db.prepare('INSERT INTO orders (user_id, total_amount) VALUES (?, ?)');
    stmt.run([userId, totalAmount]);
    stmt.free();
    const id = db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
    saveDb();
    return { id, userId, totalAmount, status: 'pending' };
  }

  addItem(orderId, productId, quantity, unitPrice) {
    const db = getDb();
    const stmt = db.prepare('INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)');
    stmt.run([orderId, productId, quantity, unitPrice]);
    stmt.free();
    saveDb();
  }

  findById(id) {
    const db = getDb();
    const stmt = db.prepare('SELECT * FROM orders WHERE id = ?');
    stmt.bind([id]);
    let result = null;
    if (stmt.step()) {
      result = stmt.getAsObject();
    }
    stmt.free();
    return result;
  }

  findByUserId(userId) {
    const db = getDb();
    const stmt = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC');
    stmt.bind([userId]);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  getItems(orderId) {
    const db = getDb();
    const stmt = db.prepare(`
      SELECT oi.*, p.name as product_name
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `);
    stmt.bind([orderId]);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }
}

module.exports = { OrderRepository };