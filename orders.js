import { auth } from './firebase.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-auth.js';
import { getFirestore, collection, query, where, getDocs } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-firestore.js';
import { getProduct } from './products-data.js';

const db = getFirestore(auth.app);
const list = document.getElementById('orders-list');

const LABELS = { paid: 'Paid', pending: 'Pending', failed: 'Failed' };

onAuthStateChanged(auth, async (user) => {
  if (!user) return (location.href = 'index.html?next=orders.html');

  try {
    // Filter by uid only (no orderBy) so no Firestore index is needed; sort here instead
    const snap = await getDocs(query(collection(db, 'orders'), where('uid', '==', user.uid)));
    const orders = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

    if (!orders.length) {
      list.innerHTML = '<p class="empty-cart-message">No orders yet. <a href="products.html">Start shopping</a></p>';
      return;
    }

    list.innerHTML = orders.map((o) => {
      const date = o.createdAt?.seconds ? new Date(o.createdAt.seconds * 1000).toLocaleString() : '';
      const items = (o.items || [])
        .map((i) => `${getProduct(i.id)?.name || 'Item'} × ${i.quantity}`)
        .join(', ');
      return `
        <div class="order-card">
          <div class="order-top">
            <span class="badge ${o.status}">${LABELS[o.status] || o.status}</span>
            <span class="order-date">${date}</span>
          </div>
          <p class="order-items">${items}</p>
          <p>Total: <strong>KES ${Number(o.amount).toLocaleString()}</strong>
             ${o.receipt ? ` · Receipt: <strong>${o.receipt}</strong>` : ''}</p>
          ${o.status === 'failed' && o.reason ? `<p class="order-reason">${o.reason}</p>` : ''}
        </div>`;
    }).join('');
  } catch (err) {
    console.error(err);
    list.innerHTML = '<p class="form-message error">Could not load your orders. Check your Firestore rules and try again.</p>';
  }
});
