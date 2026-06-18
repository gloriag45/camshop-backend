# Camshop Backend (Node.js + Express + MongoDB)

REST API + real-time chat for the Camshop campus marketplace, with **live MTN Mobile Money and Airtel Money Collections integration**.

## 1. Setup

```bash
cd camshop-backend
npm install
cp .env.example .env
```

Fill in `.env`:
- `MONGO_URI` — local MongoDB (`mongodb://127.0.0.1:27017/camshop`) or a MongoDB Atlas connection string
- `JWT_SECRET` — any long random string
- MTN and Airtel credentials — see section 3 below

Create your first admin account:
```bash
node scripts/seedAdmin.js 0700000000 admin1234
```

Run the server:
```bash
npm run dev    # with nodemon
# or
npm start
```

Server starts on `http://localhost:5000`. Health check: `GET /health`.

## 2. Connect the React Native frontend

In the Camshop frontend, replace mock data calls with real requests to this API, e.g.:

```js
const API_URL = 'http://YOUR_COMPUTER_IP:5000/api'; // use your machine's LAN IP, not localhost, when testing on a phone

await fetch(`${API_URL}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ phone, password }),
});
```

Store the returned `token` (e.g. in `expo-secure-store`) and send it as `Authorization: Bearer <token>` on every subsequent request.

For chat, connect with `socket.io-client`:
```js
import { io } from 'socket.io-client';
const socket = io(API_URL_WITHOUT_API_PREFIX, { auth: { token } });
socket.emit('thread:join', threadId);
socket.on('message:new', (msg) => { /* update UI */ });
```

## 3. Getting real MTN MoMo & Airtel Money credentials

**MTN Mobile Money (Collections API)**
1. Create an account at https://momodeveloper.mtn.com
2. Subscribe to the **Collections** product — you'll get a `Primary Key` (this is `MOMO_SUBSCRIPTION_KEY`)
3. Generate an **API User** and **API Key** against the Sandbox using their "Create API User" / "Create API Key" endpoints (documented on the same portal) — these become `MOMO_API_USER` and `MOMO_API_KEY`
4. Use `MOMO_BASE_URL=https://sandbox.momodeveloper.mtn.com` and `MOMO_TARGET_ENVIRONMENT=sandbox` while testing
5. Once MTN approves your business for production (you'll need a registered company and apply via the portal), switch to the production base URL and your live keys

**Airtel Money**
1. Create an account at https://developers.airtel.africa
2. Create an app under the **Collections** use case to get your `client_id` and `client_secret`
3. Test against `AIRTEL_BASE_URL=https://openapiuat.airtel.africa` (UAT/sandbox)
4. Apply for production access through the same portal once testing is complete, then switch the base URL to the production one Airtel provides

**Webhooks (important for real payments)**
Both providers call your server back when a payment is approved/declined. That means `MOMO_CALLBACK_HOST` must be a **publicly reachable** domain — during development, use a tunnel like `ngrok http 5000` and put the ngrok URL (without `https://`) in `.env`. Without a public callback, fall back to polling `GET /api/orders/:orderId/status`, which the frontend's checkout flow can call every few seconds until `paymentStatus` becomes `paid`.

## 4. API reference (high level)

**Auth**
- `POST /api/auth/signup` — `{ name, phone, password, role, sellerContact?, agreedToTerms }`
- `POST /api/auth/login` — `{ phone, password }`
- `GET /api/auth/me` — current user (auth required)

**Products**
- `GET /api/products?category=&search=`
- `GET /api/products/:id`
- `POST /api/products` (seller) — `{ name, description, price, category, image, stock }`
- `GET /api/products/mine` (seller)
- `PATCH /api/products/:id` / `DELETE /api/products/:id` (seller/admin)

**Uploads**
- `POST /api/uploads` (seller) — multipart `image` field → `{ url }` to use as a product's `image`

**Cart** (buyer)
- `GET /api/cart`
- `POST /api/cart/items` — `{ productId, qty }` (also notifies the seller)
- `PATCH /api/cart/items/:productId` — `{ qty }`
- `DELETE /api/cart`

**Orders & payments**
- `POST /api/orders/checkout` — `{ paymentMethod: "mtn"|"airtel", paymentPhone }` → triggers a Request-to-Pay prompt on the buyer's phone
- `GET /api/orders/:orderId/status` — polls the provider and updates `paymentStatus`
- `GET /api/orders/mine` (buyer), `GET /api/orders/seller` (seller)
- `POST /api/payments/mtn/callback`, `POST /api/payments/airtel/callback` — webhook endpoints for the providers themselves

**Chat**
- `GET /api/chat/threads`
- `POST /api/chat/threads` — `{ otherUserId, orderId? }`
- `GET /api/chat/threads/:threadId/messages`
- `POST /api/chat/threads/:threadId/messages` — `{ text }` (or use sockets for real-time)

**Admin**
- `GET /api/admin/stats` — transaction counts, fees collected, active sellers/buyers
- `GET /api/admin/activity` — recent orders feed
- `GET /api/admin/users?role=`
- `PATCH /api/admin/users/:userId/active` — `{ isActive }`
- `PATCH /api/admin/orders/:orderId/flag` — `{ reason }`

**Notifications**
- `GET /api/notifications`
- `PATCH /api/notifications/:id/read`

## 5. Notes on the UGX 2,000 service fee

`SERVICE_FEE_UGX` in `.env` controls the flat fee added to every order total. It's stored on the `Order` document (`serviceFee`) so admin reporting (`GET /api/admin/stats`) can sum exactly how much Camshop has collected, separate from the seller's share.

## 6. What's not included yet

- Payout/disbursement to sellers (MTN/Airtel **Disbursements** API, separate product from Collections) — currently the full payment lands with your business MoMo/Airtel account, and you'd transfer the seller's share manually or build the disbursement flow next
- Production webhook signature verification (MTN/Airtel docs specify how to validate authenticity — add this before going live)
- Push notifications to the phone (currently in-app/socket only — add Expo push tokens + `expo-server-sdk` if you want phone notifications)
