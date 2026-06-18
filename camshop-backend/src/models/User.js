const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['buyer', 'seller', 'delivery', 'admin'], default: 'buyer' },
    sellerContact: { type: String }, // contact shown to buyers / used for cart notifications
    agreedToTerms: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    isApproved: { type: Boolean, default: true }, // admins can require approval for sellers
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
