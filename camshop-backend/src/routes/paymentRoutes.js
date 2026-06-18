const express = require('express');
const router = express.Router();
const { mtnCallback, airtelCallback } = require('../controllers/paymentWebhookController');

// These are public endpoints called directly by MTN/Airtel's servers.
// In production, validate the request signature/IP allowlist per each
// provider's documentation before trusting the payload.
router.post('/mtn/callback', mtnCallback);
router.post('/airtel/callback', airtelCallback);

module.exports = router;
