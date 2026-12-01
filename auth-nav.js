// Loaded on every shop page: login/user menu in the nav, and the checkout guard.
import { auth } from './firebase.js';
import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-auth.js';
import { displayNameOf, createAvatar } from './user-ui.js';

let currentUser = null;

// The <li> that holds the Login link; we swap its contents depending on auth state
const authItem = document.querySelector('nav a[href="index.html"]')?.closest('li');
document.getElementById('orders-nav')?.remove(); // leftover from the previous version

function renderLoggedOut() {
  authItem.className = '';
  authItem.innerHTML = '<a href="index.html">Login</a>';
}

function renderUserMenu(user) {
  authItem.className = 'user-menu';
  authItem.innerHTML = '';

  // Button: avatar + first name + caret
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'user-menu-btn';
  btn.setAttribute('aria-haspopup', 'true');
  btn.setAttribute('aria-expanded', 'false');
  const nameEl = document.createElement('span');
  nameEl.className = 'user-name';
  nameEl.textContent = displayNameOf(user).split(' ')[0];
  const caret = document.createElement('i');
  caret.className = 'fas fa-chevron-down caret';
  btn.append(createAvatar(user), nameEl, caret);

  // Dropdown
  const dd = document.createElement('div');
  dd.className = 'user-dropdown';

  const head = document.createElement('div');
  head.className = 'user-dropdown-head';
  const full = document.createElement('strong');
  full.textContent = displayNameOf(user);
  const mail = document.createElement('small');
  mail.textContent = user.email || '';
  head.append(full, mail);

  const profile = document.createElement('a');
  profile.href = 'profile.html';
  profile.innerHTML = '<i class="fas fa-user"></i> My Profile';

  const orders = document.createElement('a');
  orders.href = 'orders.html';
  orders.innerHTML = '<i class="fas fa-box"></i> My Orders';

  const logout = document.createElement('button');
  logout.type = 'button';
  logout.className = 'logout-btn';
  logout.innerHTML = '<i class="fas fa-right-from-bracket"></i> Logout';
  logout.addEventListener('click', async () => {
    await signOut(auth);
    location.href = 'Home.html';
  });

  dd.append(head, profile, orders, logout);
  authItem.append(btn, dd);

  btn.addEventListener('click', () => {
    const open = dd.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });
}

function closeMenu() {
  authItem?.querySelector('.user-dropdown')?.classList.remove('open');
  authItem?.querySelector('.user-menu-btn')?.setAttribute('aria-expanded', 'false');
}
document.addEventListener('click', (e) => { if (authItem && !authItem.contains(e.target)) closeMenu(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

function render(user) {
  currentUser = user;
  if (!authItem) return;
  user ? renderUserMenu(user) : renderLoggedOut();
}

onAuthStateChanged(auth, render);
// profile.js fires this after the user edits their name, so the nav updates without a reload
window.addEventListener('profile-updated', () => render(auth.currentUser));

// Anonymous users are sent to login first, then returned to checkout
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.checkout-btn');
  if (!btn) return;
  if (btn.classList.contains('disabled')) return e.preventDefault();
  if (!currentUser) {
    e.preventDefault();
    location.href = 'index.html?next=checkout.html';
  }
});
