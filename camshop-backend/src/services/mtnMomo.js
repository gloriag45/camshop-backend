const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

/**
 * MTN Mobile Money — Collections API
 * Docs: https://momodeveloper.mtn.com (subscribe to the "Collections" product)
 *
 * Flow used here:
 * 1. Get an OAuth access token using the API user/key generated in the MTN
 *    developer portal (Basic auth) — POST /collection/token/
 * 2. Request payment ("Request to Pay") — POST /collection/v1_0/requesttopay
 *    MTN sends a USSD prompt to the payer's phone to approve.
 * 3. Poll (or receive a callback at MOMO_CALLBACK_HOST) for the status —
 *    GET /collection/v1_0/requesttopay/{referenceId}
 */

const {
  MOMO_BASE_URL,
  MOMO_SUBSCRIPTION_KEY,
  MOMO_API_USER,
  MOMO_API_KEY,
  MOMO_TARGET_ENVIRONMENT,
  MOMO_CALLBACK_HOST,
} = process.env;

async function getAccessToken() {
  const credentials = Buffer.from(`${MOMO_API_USER}:${MOMO_API_KEY}`).toString('base64');
  const { data } = await axios.post(
    `${MOMO_BASE_URL}/collection/token/`,
    {},
    {
      headers: {
        Authorization: `Basic ${credentials}`,
        'Ocp-Apim-Subscription-Key': MOMO_SUBSCRIPTION_KEY,
      },
    }
  );
  return data.access_token;
}

/**
 * Initiates a Request-to-Pay. Returns our internal referenceId — use this
 * to poll/check status afterwards (MTN does not return their own ID synchronously).
 */
async function requestToPay({ amount, phone, orderReference, payerMessage }) {
  const referenceId = uuidv4();
  const token = await getAccessToken();

  await axios.post(
    `${MOMO_BASE_URL}/collection/v1_0/requesttopay`,
    {
      amount: String(amount),
      currency: 'UGX',
      externalId: orderReference,
      payer: {
        partyIdType: 'MSISDN',
        partyId: normalizeUgandaMsisdn(phone),
      },
      payerMessage: payerMessage || `Camshop order ${orderReference}`,
      payeeNote: `Camshop payment for order ${orderReference}`,
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Reference-Id': referenceId,
        'X-Target-Environment': MOMO_TARGET_ENVIRONMENT,
        'Ocp-Apim-Subscription-Key': MOMO_SUBSCRIPTION_KEY,
        'X-Callback-Url': `https://${MOMO_CALLBACK_HOST}/api/payments/mtn/callback`,
        'Content-Type': 'application/json',
      },
    }
  );

  return { referenceId };
}

async function checkStatus(referenceId) {
  const token = await getAccessToken();
  const { data } = await axios.get(
    `${MOMO_BASE_URL}/collection/v1_0/requesttopay/${referenceId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Target-Environment': MOMO_TARGET_ENVIRONMENT,
        'Ocp-Apim-Subscription-Key': MOMO_SUBSCRIPTION_KEY,
      },
    }
  );
  // data.status is one of: PENDING, SUCCESSFUL, FAILED
  return data;
}

// MTN expects local format without the leading 0, prefixed with 256 (Uganda)
function normalizeUgandaMsisdn(phone) {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('256')) return digits;
  if (digits.startsWith('0')) return `256${digits.slice(1)}`;
  return `256${digits}`;
}

module.exports = { requestToPay, checkStatus, normalizeUgandaMsisdn };
