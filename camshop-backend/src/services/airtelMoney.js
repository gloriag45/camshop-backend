const axios = require('axios');

/**
 * Airtel Money — Collections API
 * Docs: https://developers.airtel.africa (create an app under "Collections")
 *
 * Flow:
 * 1. OAuth client-credentials token — POST /auth/oauth2/token
 * 2. Collect/Request payment — POST /merchant/v1/payments/
 *    Airtel sends a USSD/app prompt to the payer to approve.
 * 3. Check transaction status — GET /standard/v1/payments/{transactionId}
 */

const {
  AIRTEL_BASE_URL,
  AIRTEL_CLIENT_ID,
  AIRTEL_CLIENT_SECRET,
  AIRTEL_COUNTRY,
  AIRTEL_CURRENCY,
} = process.env;

async function getAccessToken() {
  const { data } = await axios.post(`${AIRTEL_BASE_URL}/auth/oauth2/token`, {
    client_id: AIRTEL_CLIENT_ID,
    client_secret: AIRTEL_CLIENT_SECRET,
    grant_type: 'client_credentials',
  });
  return data.access_token;
}

async function requestToPay({ amount, phone, orderReference }) {
  const token = await getAccessToken();
  const transactionId = orderReference; // Airtel uses your own ID as the transaction reference

  await axios.post(
    `${AIRTEL_BASE_URL}/merchant/v1/payments/`,
    {
      reference: `Camshop order ${orderReference}`,
      subscriber: {
        country: AIRTEL_COUNTRY,
        currency: AIRTEL_CURRENCY,
        msisdn: normalizeAirtelMsisdn(phone),
      },
      transaction: {
        amount,
        country: AIRTEL_COUNTRY,
        currency: AIRTEL_CURRENCY,
        id: transactionId,
      },
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Country': AIRTEL_COUNTRY,
        'X-Currency': AIRTEL_CURRENCY,
        'Content-Type': 'application/json',
        Accept: '*/*',
      },
    }
  );

  return { transactionId };
}

async function checkStatus(transactionId) {
  const token = await getAccessToken();
  const { data } = await axios.get(
    `${AIRTEL_BASE_URL}/standard/v1/payments/${transactionId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Country': AIRTEL_COUNTRY,
        'X-Currency': AIRTEL_CURRENCY,
      },
    }
  );
  // data.data.transaction.status is one of: TS (success), TF (failed), TIP (pending)
  return data;
}

// Airtel expects the local 9-digit subscriber number without country code or leading 0
function normalizeAirtelMsisdn(phone) {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('256')) return digits.slice(3);
  if (digits.startsWith('0')) return digits.slice(1);
  return digits;
}

module.exports = { requestToPay, checkStatus, normalizeAirtelMsisdn };
