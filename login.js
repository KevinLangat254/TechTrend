import { auth } from './firebase.js';
import {
  signInWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-auth.js';
import { friendlyAuthError, getNextPage, showMessage } from './auth-errors.js';

const form = document.getElementById('Login');
const message = document.getElementById('form-message');
const submit = form.querySelector('.input-submit');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('pass').value;
  const remember = document.getElementById('remember').checked;

  if (!email || !password) return showMessage(message, 'Please enter both email and password.');

  submit.disabled = true;
  try {
    // "Remember me": persist across browser restarts, otherwise only for this tab session
    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
    await signInWithEmailAndPassword(auth, email, password);
    showMessage(message, 'Login successful! Redirecting…', 'success');
    window.location.href = getNextPage();
  } catch (error) {
    showMessage(message, friendlyAuthError(error));
    submit.disabled = false;
  }
});
