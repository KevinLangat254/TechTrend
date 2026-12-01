import { auth } from './firebase.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-auth.js';
import { getFirestore, doc, onSnapshot } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-firestore.js';
import { showMessage } from './auth-errors.js';
import { getProduct } from './products-data.js';

// Where mpesa-server is running. Change this when you deploy it somewhere.
const API_URL = 'http://localhost:3000';

const db = getFirestore(auth.app); // reuse the app that firebase.js already created
const form = document.getElementById('pay-form');
const payBtn = document.getElementById('pay-btn');
const status = document.getElementById('status');

let currentUser = null;
onAuthStateChanged(auth, (user) => {
  if (!user) location.href = 'index.html?next=checkout.html';
  currentUser = user;
});

async function api(path, body) {
  const token = await currentUser.getIdToken();
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

function showConfirmation(order) {
  const lines = (order.items || [])
    .map((i) => {
      const p = getProduct(i.id);
      return p ? `<li><span>${p.name} × ${i.quantity}</span></li>` : '';
    })
    .join('');

  document.querySelector('.checkout-page').innerHTML = `
    <div class="order-confirmation">
      <i class="fas fa-circle-check confirm-icon"></i>
      <h2>Payment successful</h2>
      <p>Thank you for your order! A payment of <strong>KES ${Number(order.amount).toLocaleString()}</strong> was received.</p>
      <p class="receipt">M-Pesa receipt: <strong>${order.receipt || 'pending'}</strong></p>
      <ul class="summary-list">${lines}</ul>
      <div class="confirm-actions">
        <a href="orders.html" class="btn">View my orders</a>
        <a href="products.html" class="btn btn-outline">Continue shopping</a>
      </div>
    </div>`;
}

function watchOrder(orderId) {
  let finished = false;
  let pollTimer;
  const started = Date.now();

  const finish = (order) => {
    if (finished) return;
    finished = true;
    unsubscribe();
    clearInterval(pollTimer);

    if (order.status === 'paid') {
      localStorage.removeItem('cart');
      document.querySelectorAll('#cart-count').forEach((el) => (el.textContent = '0'));
      showConfirmation(order);
    } else {
      showMessage(status, `Payment failed: ${order.reason || 'not completed'}. You can try again.`);
      payBtn.disabled = false;
    }
  };

  // Live updates written by the server when Safaricom calls back
  const unsubscribe = onSnapshot(doc(db, 'orders', orderId), (snap) => {
    const order = snap.data();
    if (order && order.status !== 'pending') finish(order);
  });

  // Fallback: if no callback arrives (ngrok down, etc.), ask the server to query Safaricom
  pollTimer = setInterval(async () => {
    if (Date.now() - started > 120000) {
      finished = true;
      unsubscribe();
      clearInterval(pollTimer);
      showMessage(status, 'No confirmation received. If you were charged, contact support with your M-Pesa message.');
      payBtn.disabled = false;
      return;
    }
    if (Date.now() - started < 15000) return;
    try { await api('/mpesa/status', { checkoutRequestId: orderId }); } catch { /* try again next tick */ }
  }, 6000);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const cart = (JSON.parse(localStorage.getItem('cart')) || []).map(({ id, quantity }) => ({ id, quantity }));
  const phone = document.getElementById('phone').value.trim();

  if (!cart.length) return showMessage(status, 'Your cart is empty.');
  if (!phone) return showMessage(status, 'Please enter your M-Pesa phone number.');

  payBtn.disabled = true;
  showMessage(status, 'Sending payment request…', 'success');
  try {
    const { checkoutRequestId, amount } = await api('/mpesa/stkpush', { items: cart, phone });
    document.getElementById('kes-note').textContent = `Amount charged: KES ${amount.toLocaleString()}`;
    showMessage(status, 'Check your phone and enter your M-Pesa PIN…', 'success');
    watchOrder(checkoutRequestId);
  } catch (err) {
    showMessage(status, err.message);
    payBtn.disabled = false;
  }
});
