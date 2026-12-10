const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'sawari_karachi_sindh_secret_key_2026', {
    expiresIn: '30d',
  });
};

exports.registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, role, cnic, drivingLicense, city } = req.body;
    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'User already exists with this email' });

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: role || 'client',
      cnic,
      drivingLicense,
      city: city || 'Karachi',
      isVerifiedOwner: role === 'admin',
    });

    await AuditLog.create({
      actor: user._id,
      actorName: user.name,
      action: 'USER_REGISTERED',
      targetType: 'User',
      targetId: user._id.toString(),
      details: `Registered as ${user.role} in ${user.city}`,
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      city: user.city,
      isVerifiedOwner: user.isVerifiedOwner,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.loginUser = async (req, res) => {
  try {
    const { email, password, expectedRole } = req.body;
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      if (user.isSuspended) {
        return res.status(403).json({ message: 'Your account is suspended. Contact Sawari Admin.' });
      }
      if (expectedRole && user.role !== expectedRole) {
        return res.status(403).json({
          message: `This login portal is strictly for ${expectedRole.toUpperCase()} accounts. Your role is ${user.role.toUpperCase()}.`,
        });
      }
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        city: user.city,
        isVerifiedOwner: user.isVerifiedOwner,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMe = async (req, res) => {
  res.json(req.user);
};
