const express = require('express');
const { AuthService } = require('../services/AuthService');

const router = express.Router();
const authService = new AuthService();

router.post('/register', async (req, res, next) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      const err = new Error('Missing required fields');
      err.statusCode = 400;
      throw err;
    }
    const user = await authService.register(username, email, password);
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      const err = new Error('Missing required fields');
      err.statusCode = 400;
      throw err;
    }
    const result = await authService.login(email, password);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;