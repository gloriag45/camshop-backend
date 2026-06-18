const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/threads', ctrl.getMyThreads);
router.post('/threads', ctrl.startOrGetThread);
router.get('/threads/:threadId/messages', ctrl.getMessages);
router.post('/threads/:threadId/messages', ctrl.sendMessage);

module.exports = router;
