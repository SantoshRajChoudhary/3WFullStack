const jwt = require('jsonwebtoken');
const User = require('../models/User');
const demoStore = require('../utils/demoStore');

async function findAuthenticatedUser(id) {
  if (demoStore.isDemoMode()) {
    return demoStore.findUserById(id);
  }
  return User.findById(id);
}

/**
 * Requires a valid Bearer JWT and attaches the user document (without password) to req.user.
 */
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token missing.',
      });
    }

    const secret =
      process.env.JWT_SECRET ||
      (demoStore.isDemoMode() ? '3w-social-demo-jwt-secret' : '');
    const decoded = jwt.verify(token, secret);
    const user = await findAuthenticatedUser(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists.',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token. Please log in again.',
    });
  }
}

/**
 * Attaches req.user if a valid Bearer JWT is provided, otherwise continues anonymously.
 */
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.slice(7).trim();
    if (!token) return next();

    const secret =
      process.env.JWT_SECRET ||
      (demoStore.isDemoMode() ? '3w-social-demo-jwt-secret' : '');
    const decoded = jwt.verify(token, secret);
    const user = await findAuthenticatedUser(decoded.id);
    if (user) {
      req.user = user;
    }
    return next();
  } catch (error) {
    return next();
  }
}

module.exports = {
  protect,
  optionalAuth,
};
