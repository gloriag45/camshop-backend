const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');

async function getStats(req, res) {
  const [totalOrders, paidOrders, totalSellers, totalBuyers, totalProducts] = await Promise.all([
    Order.countDocuments(),
    Order.find({ paymentStatus: 'paid' }),
    User.countDocuments({ role: 'seller' }),
    User.countDocuments({ role: 'buyer' }),
    Product.countDocuments({ isActive: true }),
  ]);

  const feesCollected = paidOrders.reduce((sum, o) => sum + o.serviceFee, 0);
  const grossVolume = paidOrders.reduce((sum, o) => sum + o.total, 0);

  res.json({
    stats: {
      totalOrders,
      paidOrders: paidOrders.length,
      totalSellers,
      totalBuyers,
      totalProducts,
      feesCollectedUGX: feesCollected,
      grossVolumeUGX: grossVolume,
    },
  });
}

async function getActivity(req, res) {
  const recentOrders = await Order.find().sort({ createdAt: -1 }).limit(20).populate('buyer', 'name');
  res.json({ activity: recentOrders });
}

async function listUsers(req, res) {
  const { role } = req.query;
  const filter = role ? { role } : {};
  const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 });
  res.json({ users });
}

async function setUserActive(req, res) {
  const { isActive } = req.body;
  const user = await User.findByIdAndUpdate(req.params.userId, { isActive }, { new: true }).select('-passwordHash');
  if (!user) return res.status(404).json({ message: 'User not found.' });
  res.json({ user });
}

async function flagOrder(req, res) {
  const { reason } = req.body;
  const order = await Order.findByIdAndUpdate(
    req.params.orderId,
    { flagged: true, flagReason: reason, deliveryStatus: 'disputed' },
    { new: true }
  );
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  res.json({ order });
}

module.exports = { getStats, getActivity, listUsers, setUserActive, flagOrder };
