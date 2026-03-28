const { getDb, saveDb } = require('../database/init');

class UserRepository {
  findByEmail(email) {
    const db = getDb();
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    stmt.bind([email]);
    let result = null;
    if (stmt.step()) {
      result = stmt.getAsObject();
    }
    stmt.free();
    return result;
  }

  findById(id) {
    const db = getDb();
    const stmt = db.prepare('SELECT id, username, email, role, created_at FROM users WHERE id = ?');
    stmt.bind([id]);
    let result = null;
    if (stmt.step()) {
      result = stmt.getAsObject();
    }
    stmt.free();
    return result;
  }

  create({ username, email, passwordHash }) {
    const db = getDb();
    const stmt = db.prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)');
    stmt.run([username, email, passwordHash]);
    stmt.free();
    const id = db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
    saveDb();
    return { id, username, email };
  }
}

module.exports = { UserRepository };