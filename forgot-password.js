import { auth } from './firebase.js';
import { sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-auth.js';
import { friendlyAuthError, showMessage } from './auth-errors.js';

const link = document.getElementById('forgot-password-link');
const modal = document.getElementById('forgot-password-modal');
const closeBtn = document.getElementById('close-forgot-modal');
const form = document.getElementById('forgot-password-form');
const message = document.getElementById('forgot-password-message');

if (link && modal && closeBtn && form) {
  const open = () => {
    modal.style.display = 'flex';
    message.textContent = '';
    form.reset();
    // Pre-fill with whatever they already typed on the login form
    document.getElementById('forgot-email').value = document.getElementById('email')?.value || '';
    document.getElementById('forgot-email').focus();
  };
  const close = () => (modal.style.display = 'none');

  link.addEventListener('click', (e) => { e.preventDefault(); open(); });
  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('forgot-email').value.trim();
    if (!email) return showMessage(message, 'Please enter your email address.');
    try {
      await sendPasswordResetEmail(auth, email);
      showMessage(message, 'If an account exists for that email, a reset link has been sent.', 'success');
    } catch (error) {
      showMessage(message, friendlyAuthError(error));
    }
  });
}
