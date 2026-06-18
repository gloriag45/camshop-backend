const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/adminController');
const { protect, requireRole } = require('../middleware/auth');

router.use(protect, requireRole('admin'));

router.get('/stats', ctrl.getStats);
router.get('/activity', ctrl.getActivity);
router.get('/users', ctrl.listUsers);
router.patch('/users/:userId/active', ctrl.setUserActive);
router.patch('/orders/:orderId/flag', ctrl.flagOrder);

module.exports = router;
