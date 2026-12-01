const MESSAGES = {
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/invalid-email': 'That email address is not valid.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/user-not-found': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/email-already-in-use': 'An account with this email already exists. Try logging in.',
  'auth/weak-password': 'Password is too weak. Use at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Please wait a bit and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.',
  'auth/account-exists-with-different-credential': 'An account with this email already exists using a different sign-in method. Log in with your email and password instead.',
  'auth/unauthorized-domain': 'This site address is not authorised for Google sign-in yet. Add it under Firebase Authentication > Settings > Authorized domains.',
  'auth/operation-not-allowed': 'Google sign-in is not enabled in the Firebase console yet.',
  'auth/network-request-failed': 'Network error. Check your connection and try again.'
};

export const friendlyAuthError = (error) =>
  MESSAGES[error?.code] || 'Something went wrong. Please try again.';

// Only allow redirects to local pages like "checkout.html" (prevents open redirects)
export function getNextPage(fallback = 'Home.html') {
  const next = new URLSearchParams(location.search).get('next');
  return next && /^[\w-]+\.html$/.test(next) ? next : fallback;
}

export function showMessage(el, text, type = 'error') {
  el.textContent = text;
  el.className = `form-message ${type}`;
}
