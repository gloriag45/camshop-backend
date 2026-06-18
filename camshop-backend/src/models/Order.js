const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: String,
    price: Number,
    qty: Number,
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true },
    serviceFee: { type: Number, required: true },
    total: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['mtn', 'airtel'], required: true },
    paymentPhone: { type: String, required: true },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'cancelled'],
      default: 'pending',
    },
    paymentReference: { type: String }, // our internal UUID sent to MoMo/Airtel
    providerTransactionId: { type: String }, // ID returned by MTN/Airtel
    deliveryStatus: {
      type: String,
      enum: ['awaiting_pickup', 'in_transit', 'delivered', 'disputed'],
      default: 'awaiting_pickup',
    },
    assignedDelivery: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    flagged: { type: Boolean, default: false },
    flagReason: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
