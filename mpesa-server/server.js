import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import admin from 'firebase-admin';
import { products, SHIPPING } from '../products-data.js'; // same catalog the shop uses

// ---------- Config ----------
const env = (name) => {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} in .env`);
  return v;
};
const KEY = env('MPESA_CONSUMER_KEY');
const SECRET = env('MPESA_CONSUMER_SECRET');
const SHORTCODE = env('MPESA_SHORTCODE');
const PASSKEY = env('MPESA_PASSKEY');
const BASE = process.env.MPESA_BASE_URL || 'https://sandbox.safaricom.co.ke';
const PUBLIC_URL = env('PUBLIC_URL').replace(/\/$/, '');
const CALLBACK_SECRET = env('CALLBACK_SECRET');
const KES_PER_USD = Number(process.env.KES_PER_USD || 130);
const ORIGINS = (process.env.FRONTEND_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);

admin.initializeApp(); // reads GOOGLE_APPLICATION_CREDENTIALS
const db = admin.firestore();
const PRICES = new Map(products.map((p) => [p.id, p.price]));

const app = express();
app.use(express.json());
app.use(cors({ origin: ORIGINS }));

// ---------- Helpers ----------
// Daraja expects YYYYMMDDHHmmss in Nairobi time (UTC+3)
const timestamp = () => new Date(Date.now() + 3 * 3600e3).toISOString().replace(/\D/g, '').slice(0, 14);
const password = (ts) => Buffer.from(SHORTCODE + PASSKEY + ts).toString('base64');

function normalizePhone(input) {
  const d = String(input || '').replace(/\D/g, '');
  if (/^0[17]\d{8}$/.test(d)) return '254' + d.slice(1);
  if (/^254[17]\d{8}$/.test(d)) return d;
  if (/^[17]\d{8}$/.test(d)) return '254' + d;
  return null;
}

let cachedToken = { value: null, expires: 0 };
async function getToken() {
  if (cachedToken.value && Date.now() < cachedToken.expires) return cachedToken.value;
  const basic = Buffer.from(`${KEY}:${SECRET}`).toString('base64');
  const res = await fetch(`${BASE}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${basic}` }
  });
  if (!res.ok) throw new Error(`Daraja auth failed (${res.status}). Check your consumer key/secret.`);
  const data = await res.json();
  cachedToken = { value: data.access_token, expires: Date.now() + (Number(data.expires_in) - 60) * 1000 };
  return cachedToken.value;
}

// Verifies the Firebase login token sent by the browser
async function requireUser(req, res, next) {
  const header = req.headers.authorization || '';
  const idToken = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!idToken) return res.status(401).json({ error: 'Please log in first.' });
  try {
    req.user = await admin.auth().verifyIdToken(idToken);
    next();
  } catch {
    res.status(401).json({ error: 'Your session expired. Please log in again.' });
  }
}

// ---------- 1. Start payment ----------
app.post('/mpesa/stkpush', requireUser, async (req, res) => {
  try {
    const { items, phone } = req.body || {};
    const msisdn = normalizePhone(phone);
    if (!msisdn) return res.status(400).json({ error: 'Enter a valid Safaricom number, e.g. 0712345678.' });
    if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: 'Your cart is empty.' });

    // The server decides the price. Anything price-related from the browser is ignored.
    let subtotal = 0;
    const cleanItems = [];
    for (const { id, quantity } of items) {
      if (!PRICES.has(id) || !Number.isInteger(quantity) || quantity < 1 || quantity > 20)
        return res.status(400).json({ error: 'Invalid item in cart.' });
      subtotal += PRICES.get(id) * quantity;
      cleanItems.push({ id, quantity });
    }
    const amountUsd = Math.round((subtotal + SHIPPING) * 100) / 100;
    const amount = Math.max(1, Math.ceil(amountUsd * KES_PER_USD)); // STK needs whole KES

    const ts = timestamp();
    const token = await getToken();
    const darajaRes = await fetch(`${BASE}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: SHORTCODE,
        Password: password(ts),
        Timestamp: ts,
        TransactionType: 'CustomerPayBillOnline',
        Amount: amount,
        PartyA: msisdn,
        PartyB: SHORTCODE,
        PhoneNumber: msisdn,
        CallBackURL: `${PUBLIC_URL}/mpesa/callback/${CALLBACK_SECRET}`,
        AccountReference: 'TechTrend',
        TransactionDesc: 'TechTrend order'
      })
    });
    const data = await darajaRes.json();
    if (data.ResponseCode !== '0') {
      console.error('STK push rejected:', data);
      return res.status(502).json({ error: data.errorMessage || data.ResponseDescription || 'M-Pesa rejected the request.' });
    }

    // Order id = CheckoutRequestID, so the callback can find it directly
    await db.collection('orders').doc(data.CheckoutRequestID).set({
      uid: req.user.uid,
      items: cleanItems,
      amountUsd,
      amount, // KES
      phone: msisdn,
      status: 'pending',
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({ checkoutRequestId: data.CheckoutRequestID, amount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not start the payment. Please try again.' });
  }
});

// ---------- 2. Safaricom calls this with the result ----------
app.post('/mpesa/callback/:secret', async (req, res) => {
  // Always answer 200 quickly; Safaricom only needs an acknowledgement
  res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  if (req.params.secret !== CALLBACK_SECRET) return console.warn('Callback with wrong secret ignored');

  const cb = req.body?.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) return;
  console.log('M-Pesa callback:', JSON.stringify(cb));
  await settleOrder(cb.CheckoutRequestID, cb.ResultCode, cb.ResultDesc, cb.CallbackMetadata);
});

// Shared by the callback and the status check. Safe to run twice (only touches "pending" orders).
async function settleOrder(id, resultCode, resultDesc, metadata) {
  const ref = db.collection('orders').doc(id);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().status !== 'pending') return;

    if (Number(resultCode) !== 0) {
      return tx.update(ref, { status: 'failed', reason: resultDesc || 'Payment not completed' });
    }
    const meta = Object.fromEntries((metadata?.Item || []).map((i) => [i.Name, i.Value]));
    // Never mark paid if the amount doesn't match what we asked for
    if (meta.Amount !== undefined && Number(meta.Amount) !== snap.data().amount) {
      return tx.update(ref, { status: 'failed', reason: 'Amount mismatch', paidAmount: Number(meta.Amount) });
    }
    tx.update(ref, {
      status: 'paid',
      receipt: meta.MpesaReceiptNumber || null,
      paidAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });
}

// ---------- 3. Fallback: ask Safaricom directly if the callback never arrived ----------
app.post('/mpesa/status', requireUser, async (req, res) => {
  try {
    const id = String(req.body?.checkoutRequestId || '');
    const snap = await db.collection('orders').doc(id).get();
    if (!snap.exists || snap.data().uid !== req.user.uid) return res.status(404).json({ error: 'Order not found.' });
    if (snap.data().status !== 'pending') return res.json({ status: snap.data().status });

    const ts = timestamp();
    const token = await getToken();
    const q = await fetch(`${BASE}/mpesa/stkpushquery/v1/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: SHORTCODE,
        Password: password(ts),
        Timestamp: ts,
        CheckoutRequestID: id
      })
    }).then((r) => r.json());

    // ResultCode is only present once the customer has acted (or it timed out)
    const code = q.ResultCode === undefined ? undefined : String(q.ResultCode);
    if (code !== undefined && code !== '4999') await settleOrder(id, code, q.ResultDesc, null);
    const fresh = await db.collection('orders').doc(id).get();
    res.json({ status: fresh.data().status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not check the payment status.' });
  }
});

app.get('/health', (_req, res) => res.json({ ok: true }));
app.listen(process.env.PORT || 3000, () => console.log(`M-Pesa server on :${process.env.PORT || 3000}`));
