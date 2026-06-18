const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/cartController');
const { protect, requireRole } = require('../middleware/auth');

router.use(protect, requireRole('buyer'));

router.get('/', ctrl.getCart);
router.post('/items', ctrl.addToCart);
router.patch('/items/:productId', ctrl.updateCartItem);
router.delete('/', ctrl.clearCart);

module.exports = router;
