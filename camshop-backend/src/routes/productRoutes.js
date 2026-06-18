const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/productController');
const { protect, requireRole } = require('../middleware/auth');

router.get('/', ctrl.listProducts);
router.get('/mine', protect, requireRole('seller'), ctrl.myProducts);
router.get('/:id', ctrl.getProduct);
router.post('/', protect, requireRole('seller'), ctrl.createProduct);
router.patch('/:id', protect, requireRole('seller', 'admin'), ctrl.updateProduct);
router.delete('/:id', protect, requireRole('seller', 'admin'), ctrl.deleteProduct);

module.exports = router;
