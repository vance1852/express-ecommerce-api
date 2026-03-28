// Simple in-memory rate limiter.
// Limits each IP to 100 requests per minute.
// Throws 429 if limit exceeded.
const requestCounts = new Map();

function rateLimiter(req, res, next) {
  const ip = req.ip;
  const now = Date.now();
  const windowMs = 60 * 1000;
  const maxRequests = 100;

  if (!requestCounts.has(ip)) {
    requestCounts.set(ip, []);
  }

  const timestamps = requestCounts.get(ip).filter((t) => now - t < windowMs);
  timestamps.push(now);
  requestCounts.set(ip, timestamps);

  if (timestamps.length > maxRequests) {
    const err = new Error('Too many requests');
    err.statusCode = 429;
    return next(err);
  }

  next();
}

module.exports = rateLimiter;