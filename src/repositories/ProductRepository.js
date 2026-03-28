const { getDb, saveDb } = require('../database/init');

class ProductRepository {
  findAll() {
    const db = getDb();
    const results = db.exec('SELECT * FROM products ORDER BY id');
    return this._rowsToObjects(results);
  }

  findByCategory(category) {
    const db = getDb();
    const stmt = db.prepare('SELECT * FROM products WHERE category = ? ORDER BY id');
    stmt.bind([category]);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  findById(id) {
    const db = getDb();
    const stmt = db.prepare('SELECT * FROM products WHERE id = ?');
    stmt.bind([id]);
    let result = null;
    if (stmt.step()) {
      result = stmt.getAsObject();
    }
    stmt.free();
    return result;
  }

  updateStock(id, delta) {
    const db = getDb();
    const stmt = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
    stmt.run([delta, id]);
    stmt.free();
    saveDb();
  }

  _rowsToObjects(results) {
    if (!results || results.length === 0) return [];
    const { columns, values } = results[0];
    return values.map((row) => {
      const obj = {};
      columns.forEach((col, i) => { obj[col] = row[i]; });
      return obj;
    });
  }
}

module.exports = { ProductRepository };