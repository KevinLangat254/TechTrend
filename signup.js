import { auth } from './firebase.js';
import { createUserWithEmailAndPassword, updateProfile } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-auth.js';
import { friendlyAuthError, getNextPage, showMessage } from './auth-errors.js';

const form = document.getElementById('Signup');
const message = document.getElementById('form-message');
const submit = form.querySelector('.input-submit');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('email').value.trim();
  const username = document.getElementById('user').value.trim();
  const password = document.getElementById('pass').value;

  if (!email || !username || !password) return showMessage(message, 'Please fill in all fields.');
  if (password.length < 6) return showMessage(message, 'Password must be at least 6 characters.');

  submit.disabled = true;
  try {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(user, { displayName: username }); // keep the username we collected
    showMessage(message, 'Account created! Redirecting…', 'success');
    setTimeout(() => (window.location.href = getNextPage()), 800);
  } catch (error) {
    showMessage(message, friendlyAuthError(error));
    submit.disabled = false;
  }
});
