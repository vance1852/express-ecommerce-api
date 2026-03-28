const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

let db;
let dbReady;

function getDbPromise() {
  if (!dbReady) {
    dbReady = initSqlJs().then((SQL) => {
      const dbPath = path.join(__dirname, '../../data.db');
      if (fs.existsSync(dbPath)) {
        const buffer = fs.readFileSync(dbPath);
        db = new SQL.Database(buffer);
      } else {
        db = new SQL.Database();
      }
      return db;
    });
  }
  return dbReady;
}

function getDb() {
  if (!db) throw new Error('Database not initialized. Call initDatabase() first.');
  return db;
}

function saveDb() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(path.join(__dirname, '../../data.db'), buffer);
}

async function initDatabase() {
  await getDbPromise();

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'customer',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      category TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      total_amount REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  // Seed some products if empty
  const count = db.exec('SELECT COUNT(*) as c FROM products');
  if (count.length === 0 || count[0].values[0][0] === 0) {
    const products = [
      ['Wireless Mouse', 'Ergonomic wireless mouse', 29.99, 50, 'electronics'],
      ['Mechanical Keyboard', 'RGB mechanical keyboard', 79.99, 30, 'electronics'],
      ['USB-C Hub', '7-in-1 USB-C hub', 39.99, 40, 'electronics'],
      ['Notebook', 'A5 lined notebook', 5.99, 100, 'stationery'],
      ['Pen Set', 'Premium pen set', 12.99, 80, 'stationery'],
    ];
    const stmt = db.prepare('INSERT INTO products (name, description, price, stock, category) VALUES (?, ?, ?, ?, ?)');
    products.forEach((p) => { stmt.run(p); });
    stmt.free();
  }

  saveDb();
  console.log('Database initialized');
}

module.exports = { getDb, initDatabase, saveDb };