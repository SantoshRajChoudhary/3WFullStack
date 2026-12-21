const jwt = require('jsonwebtoken');
const demoStore = require('./demoStore');

/**
 * Generates a signed JWT for the given user ID.
 */
function generateToken(userId) {
  const secret =
    process.env.JWT_SECRET ||
    (demoStore.isDemoMode() ? '3w-social-demo-jwt-secret' : '');

  if (!secret) {
    throw new Error('JWT_SECRET is missing in environment variables.');
  }

  return jwt.sign({ id: userId }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

module.exports = generateToken;
