const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'sawari_karachi_sindh_secret_key_2026');
      req.user = await User.findById(decoded.id).select('-password');
      if (!req.user) return res.status(401).json({ message: 'User not found' });
      if (req.user.isSuspended) return res.status(403).json({ message: 'Account suspended by Sawari Admin' });
      return next();
    } catch (error) {
      return res.status(401).json({ message: 'Not authorized, invalid token' });
    }
  }
  return res.status(401).json({ message: 'Not authorized, no token provided' });
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access Denied: This portal requires (${roles.join(' or ')}) role.`,
      });
    }
    next();
  };
};

module.exports = { protect, authorizeRoles };
