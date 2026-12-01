import { auth } from './firebase.js';
import { onAuthStateChanged, updateProfile, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-auth.js';
import { getFirestore, collection, query, where, getDocs } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-firestore.js';
import { displayNameOf, createAvatar } from './user-ui.js';
import { friendlyAuthError, showMessage } from './auth-errors.js';

const $ = (id) => document.getElementById(id);
const db = getFirestore(auth.app);

const METHODS = { 'google.com': 'Google', password: 'Email & password' };

function fill(user) {
  const avatarBox = $('profile-avatar');
  avatarBox.innerHTML = '';
  avatarBox.appendChild(createAvatar(user, 'avatar-lg'));

  $('profile-name').textContent = displayNameOf(user);
  $('profile-email').textContent = user.email || '';
  $('profile-email-field').value = user.email || '';
  $('display-name').value = user.displayName || '';

  const providerId = user.providerData[0]?.providerId;
  $('profile-method').textContent = METHODS[providerId] || providerId || 'Unknown';
  $('profile-since').textContent = user.metadata.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
    : '';
}

function renderSecurity(user) {
  const body = $('security-body');
  const usesPassword = user.providerData.some((p) => p.providerId === 'password');

  if (!usesPassword) {
    body.innerHTML = '<p class="muted">You sign in with Google, so your password is managed in your Google account.</p>';
    return;
  }
  body.innerHTML = `
    <p class="muted">We'll email you a link to set a new password.</p>
    <button type="button" class="btn btn-outline" id="reset-btn">Send password reset email</button>`;
  $('reset-btn').addEventListener('click', async () => {
    try {
      await sendPasswordResetEmail(auth, user.email);
      showMessage($('security-message'), `Reset link sent to ${user.email}.`, 'success');
    } catch (error) {
      showMessage($('security-message'), friendlyAuthError(error));
    }
  });
}

async function loadOrderCount(user) {
  try {
    const snap = await getDocs(query(collection(db, 'orders'), where('uid', '==', user.uid)));
    $('profile-orders').textContent = snap.docs.filter((d) => d.data().status === 'paid').length;
  } catch {
    $('profile-orders').textContent = '–';
  }
}

onAuthStateChanged(auth, (user) => {
  if (!user) return (location.href = 'index.html?next=profile.html');
  fill(user);
  renderSecurity(user);
  loadOrderCount(user);
});

$('profile-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('display-name').value.trim();
  const message = $('profile-message');
  const btn = $('save-btn');

  if (!name) return showMessage(message, 'Please enter a display name.');

  btn.disabled = true;
  try {
    await updateProfile(auth.currentUser, { displayName: name });
    fill(auth.currentUser);
    window.dispatchEvent(new Event('profile-updated')); // refresh the nav menu
    showMessage(message, 'Profile updated.', 'success');
  } catch (error) {
    showMessage(message, friendlyAuthError(error));
  }
  btn.disabled = false;
});
