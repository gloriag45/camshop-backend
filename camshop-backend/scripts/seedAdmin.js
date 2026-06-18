require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');

async function seedAdmin() {
  await connectDB();

  const phone = process.argv[2] || '0700000000';
  const password = process.argv[3] || 'admin1234';

  const existing = await User.findOne({ phone });
  if (existing) {
    console.log(`User with phone ${phone} already exists (role: ${existing.role}).`);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({
    name: 'Camshop Admin',
    phone,
    passwordHash,
    role: 'admin',
    agreedToTerms: true,
  });

  console.log(`Admin account created. Phone: ${phone}  Password: ${password}`);
  process.exit(0);
}

seedAdmin();
