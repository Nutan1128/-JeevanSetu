const jwt = require('jsonwebtoken');

/**
 * Generate a signed JWT containing only the user's MongoDB ID.
 * Fails safely if JWT_SECRET is missing from environment variables.
 */
const generateToken = (userId) => {
  const secret = process.env.JWT_SECRET;

  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET is not configured in environment variables.');
  }

  return jwt.sign({ id: userId }, secret, {
    expiresIn: '7d',
  });
};

module.exports = generateToken;
