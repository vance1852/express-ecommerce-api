const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { UserRepository } = require('../repositories/UserRepository');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key';

class AuthService {
  constructor() {
    this.userRepo = new UserRepository();
  }

  async register(username, email, password) {
    const existing = this.userRepo.findByEmail(email);
    if (existing) {
      const err = new Error('Email already registered');
      err.statusCode = 409;
      throw err;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.userRepo.create({ username, email, passwordHash });
    return { id: user.id, username: user.username, email: user.email };
  }

  async login(email, password) {
    const user = this.userRepo.findByEmail(email);
    if (!user) {
      const err = new Error('Invalid credentials');
      err.statusCode = 401;
      throw err;
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      const err = new Error('Invalid credentials');
      err.statusCode = 401;
      throw err;
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return { token, user: { id: user.id, username: user.username, role: user.role } };
  }
}

module.exports = { AuthService };