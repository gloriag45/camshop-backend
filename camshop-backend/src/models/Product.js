const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      enum: ['Food', 'Stationery', 'Electronics', 'Fashion', 'Services'],
      required: true,
    },
    image: { type: String, required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sellerName: { type: String, required: true },
    sellerContact: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    stock: { type: Number, default: 1 },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', category: 1 });

module.exports = mongoose.model('Product', productSchema);
