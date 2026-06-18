const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/orderController');
const { protect, requireRole } = require('../middleware/auth');

router.post('/checkout', protect, requireRole('buyer'), ctrl.checkout);
router.get('/:orderId/status', protect, ctrl.checkPaymentStatus);
router.get('/mine', protect, requireRole('buyer'), ctrl.myOrders);
router.get('/seller', protect, requireRole('seller'), ctrl.sellerOrders);

module.exports = router;
