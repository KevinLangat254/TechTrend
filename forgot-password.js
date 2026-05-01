import { auth } from './firebase.js';
import { sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-auth.js';

const forgotPasswordLink = document.getElementById('forgot-password-link');
const forgotPasswordModal = document.getElementById('forgot-password-modal');
const closeForgotModal = document.getElementById('close-forgot-modal');
const forgotPasswordForm = document.getElementById('forgot-password-form');
const forgotPasswordMessage = document.getElementById('forgot-password-message');

if (forgotPasswordLink && forgotPasswordModal && closeForgotModal && forgotPasswordForm) {
  forgotPasswordLink.addEventListener('click', (e) => {
    e.preventDefault();
    forgotPasswordModal.style.display = 'flex';
    forgotPasswordMessage.textContent = '';
    forgotPasswordForm.reset();
  });

  closeForgotModal.addEventListener('click', () => {
    forgotPasswordModal.style.display = 'none';
  });

  forgotPasswordForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('forgot-email').value;
    if (!email) {
      forgotPasswordMessage.textContent = 'Please enter your email address.';
      return;
    }
    sendPasswordResetEmail(auth, email)
      .then(() => {
        forgotPasswordMessage.style.color = 'green';
        forgotPasswordMessage.textContent = 'Password reset email sent! Check your inbox.';
      })
      .catch((error) => {
        forgotPasswordMessage.style.color = 'red';
        forgotPasswordMessage.textContent = error.message;
      });
  });

  // Optional: Close modal when clicking outside the modal content
  forgotPasswordModal.addEventListener('click', (e) => {
    if (e.target === forgotPasswordModal) {
      forgotPasswordModal.style.display = 'none';
    }
  });
} 