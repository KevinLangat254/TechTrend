// "Continue with Google" for both the login and signup pages.
// Firebase handles the OpenID Connect flow: popup -> Google account chooser -> signed-in user.
import { auth } from './firebase.js';
import { GoogleAuthProvider, signInWithPopup } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-auth.js';
import { friendlyAuthError, getNextPage, showMessage } from './auth-errors.js';

const button = document.getElementById('google-btn');
const message = document.getElementById('form-message');

// Errors that just mean "the user changed their mind" - no need to show a red message
const SILENT = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

if (button) {
  button.addEventListener('click', async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' }); // always let them choose the account

    button.disabled = true;
    try {
      await signInWithPopup(auth, provider);
      showMessage(message, 'Signed in with Google! Redirecting…', 'success');
      window.location.href = getNextPage();
    } catch (error) {
      if (!SILENT.includes(error.code)) {
        console.error('Google sign-in error:', error.code);
        showMessage(message, friendlyAuthError(error));
      }
      button.disabled = false;
    }
  });
}
