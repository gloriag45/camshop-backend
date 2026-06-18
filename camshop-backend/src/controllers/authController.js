const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken } = require('../utils/token');

async function signup(req, res) {
  const { name, phone, email, password, role, sellerContact, agreedToTerms } = req.body;

  if (!name || !phone || !password) {
    return res.status(400).json({ message: 'Name, phone, and password are required.' });
  }
  if (!agreedToTerms) {
    return res.status(400).json({ message: 'You must agree to the Terms & Conditions to create an account.' });
  }

  const existing = await User.findOne({ phone });
  if (existing) {
    return res.status(409).json({ message: 'An account with this phone number already exists.' });
  }

  if (role === 'seller' && !sellerContact) {
    return res.status(400).json({ message: 'Sellers must provide a contact number for buyer notifications.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    phone,
    email,
    passwordHash,
    role: ['buyer', 'seller', 'delivery'].includes(role) ? role : 'buyer',
    sellerContact,
    agreedToTerms: true,
  });

  const token = signToken(user);
  res.status(201).json({ token, user: sanitize(user) });
}

async function login(req, res) {
  const { phone, password } = req.body;
  const user = await User.findOne({ phone });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid phone number or password.' });
  }
  if (!user.isActive) {
    return res.status(403).json({ message: 'This account has been deactivated. Contact support.' });
  }
  const token = signToken(user);
  res.json({ token, user: sanitize(user) });
}

async function me(req, res) {
  res.json({ user: sanitize(req.user) });
}

function sanitize(user) {
  const obj = user.toObject ? user.toObject() : user;
  delete obj.passwordHash;
  return obj;
}

module.exports = { signup, login, me };
