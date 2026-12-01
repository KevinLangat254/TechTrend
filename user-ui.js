// Small helpers shared by the nav menu and the profile page.
export function displayNameOf(user) {
  return user.displayName || (user.email ? user.email.split('@')[0] : 'Account');
}

export function initialsOf(user) {
  const parts = displayNameOf(user).trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] || '?').slice(0, 2);
  return letters.toUpperCase();
}

// Round avatar: Google profile photo if there is one, otherwise the user's initials
export function createAvatar(user, extraClass = '') {
  const el = document.createElement('span');
  el.className = `avatar ${extraClass}`.trim();
  el.textContent = initialsOf(user);

  if (user.photoURL) {
    const img = document.createElement('img');
    img.src = user.photoURL;
    img.alt = '';
    img.referrerPolicy = 'no-referrer'; // Google photos can fail to load without this
    img.onload = () => { el.textContent = ''; el.appendChild(img); };
    // on error we simply keep the initials
  }
  return el;
}
