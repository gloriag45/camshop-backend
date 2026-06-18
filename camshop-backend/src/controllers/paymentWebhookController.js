const Order = require('../models/Order');
const Cart = require('../models/Cart');
const { notify } = require('../services/notificationService');

// MTN calls this URL (set via X-Callback-Url) once the payer approves/declines
async function mtnCallback(req, res) {
  const { referenceId, status } = mapMtnPayload(req.body);
  const order = await Order.findOne({ providerTransactionId: referenceId });
  if (!order) return res.sendStatus(200); // acknowledge even if unmatched, per MTN's expectations

  if (status === 'SUCCESSFUL') await markPaid(order);
  if (status === 'FAILED') {
    order.paymentStatus = 'failed';
    await order.save();
  }
  res.sendStatus(200);
}

// Airtel posts transaction status updates to your registered callback URL
async function airtelCallback(req, res) {
  const { transactionId, status } = mapAirtelPayload(req.body);
  const order = await Order.findOne({ providerTransactionId: transactionId });
  if (!order) return res.sendStatus(200);

  if (status === 'TS') await markPaid(order);
  if (status === 'TF') {
    order.paymentStatus = 'failed';
    await order.save();
  }
  res.sendStatus(200);
}

async function markPaid(order) {
  order.paymentStatus = 'paid';
  await order.save();
  await Cart.findOneAndUpdate({ buyer: order.buyer }, { items: [] });
  const uniqueSellers = [...new Set(order.items.map((i) => String(i.seller)))];
  await Promise.all(
    uniqueSellers.map((sellerId) =>
      notify(sellerId, 'order_paid', `Order #${order._id.toString().slice(-6)} was paid via ${order.paymentMethod.toUpperCase()} Mobile Money`, { relatedOrder: order._id })
    )
  );
}

function mapMtnPayload(body) {
  // MTN's callback body shape: { financialTransactionId, externalId, status, referenceId, ... }
  return { referenceId: body.referenceId || body.externalId, status: body.status };
}

function mapAirtelPayload(body) {
  // Airtel's callback body shape: { transaction: { id, status_code, ... } }
  return { transactionId: body?.transaction?.id, status: body?.transaction?.status_code };
}

module.exports = { mtnCallback, airtelCallback };
