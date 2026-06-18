const { v4: uuidv4 } = require('uuid');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const mtnMomo = require('../services/mtnMomo');
const airtelMoney = require('../services/airtelMoney');
const { notify } = require('../services/notificationService');

const SERVICE_FEE = Number(process.env.SERVICE_FEE_UGX || 2000);

/**
 * Creates the order, then immediately triggers a Request-to-Pay on the
 * chosen provider. The order is saved as 'pending' until the provider
 * confirms via callback (preferred) or our status-poll endpoint.
 */
async function checkout(req, res) {
  const { paymentMethod, paymentPhone } = req.body;
  if (!['mtn', 'airtel'].includes(paymentMethod)) {
    return res.status(400).json({ message: 'paymentMethod must be "mtn" or "airtel".' });
  }
  if (!paymentPhone) {
    return res.status(400).json({ message: 'paymentPhone is required to send the payment prompt.' });
  }

  const cart = await Cart.findOne({ buyer: req.user._id }).populate('items.product');
  if (!cart || cart.items.length === 0) {
    return res.status(400).json({ message: 'Your cart is empty.' });
  }

  const subtotal = cart.items.reduce((sum, i) => sum + i.product.price * i.qty, 0);
  const total = subtotal + SERVICE_FEE;
  const paymentReference = uuidv4();

  const order = await Order.create({
    buyer: req.user._id,
    items: cart.items.map((i) => ({
      product: i.product._id,
      name: i.product.name,
      price: i.product.price,
      qty: i.qty,
      seller: i.product.seller,
    })),
    subtotal,
    serviceFee: SERVICE_FEE,
    total,
    paymentMethod,
    paymentPhone,
    paymentReference,
    paymentStatus: 'pending',
  });

  try {
    if (paymentMethod === 'mtn') {
      const { referenceId } = await mtnMomo.requestToPay({
        amount: total,
        phone: paymentPhone,
        orderReference: paymentReference,
      });
      order.providerTransactionId = referenceId;
    } else {
      const { transactionId } = await airtelMoney.requestToPay({
        amount: total,
        phone: paymentPhone,
        orderReference: paymentReference,
      });
      order.providerTransactionId = transactionId;
    }
    await order.save();
  } catch (err) {
    order.paymentStatus = 'failed';
    await order.save();
    return res.status(502).json({
      message: 'Could not reach the mobile money provider. Please try again.',
      providerError: err.response?.data || err.message,
      order,
    });
  }

  res.status(201).json({
    message: 'Payment prompt sent. Approve it on your phone to complete the order.',
    order,
  });
}

/**
 * Client polls this after checkout (or you can wire MTN/Airtel callbacks
 * to hit dedicated webhook routes instead — see routes/paymentRoutes.js).
 */
async function checkPaymentStatus(req, res) {
  const order = await Order.findById(req.params.orderId);
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (String(order.buyer) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to view this order.' });
  }

  if (order.paymentStatus !== 'pending') {
    return res.json({ order });
  }

  try {
    let status;
    if (order.paymentMethod === 'mtn') {
      const result = await mtnMomo.checkStatus(order.providerTransactionId);
      status = result.status; // PENDING | SUCCESSFUL | FAILED
      if (status === 'SUCCESSFUL') order.paymentStatus = 'paid';
      if (status === 'FAILED') order.paymentStatus = 'failed';
    } else {
      const result = await airtelMoney.checkStatus(order.providerTransactionId);
      status = result?.data?.transaction?.status; // TS | TF | TIP
      if (status === 'TS') order.paymentStatus = 'paid';
      if (status === 'TF') order.paymentStatus = 'failed';
    }

    if (order.paymentStatus === 'paid') {
      await Cart.findOneAndUpdate({ buyer: order.buyer }, { items: [] });
      const uniqueSellers = [...new Set(order.items.map((i) => String(i.seller)))];
      await Promise.all(
        uniqueSellers.map((sellerId) =>
          notify(sellerId, 'order_paid', `Order #${order._id.toString().slice(-6)} was paid via ${order.paymentMethod.toUpperCase()} Mobile Money`, { relatedOrder: order._id })
        )
      );
    }

    await order.save();
  } catch (err) {
    // Leave as pending — provider may still be processing
  }

  res.json({ order });
}

async function myOrders(req, res) {
  const orders = await Order.find({ buyer: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
}

async function sellerOrders(req, res) {
  const orders = await Order.find({ 'items.seller': req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
}

module.exports = { checkout, checkPaymentStatus, myOrders, sellerOrders };
