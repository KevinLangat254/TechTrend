import { products, getProduct, SHIPPING } from './products-data.js';

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const featuredContainer = $('featured-products');
const allProductsContainer = $('all-products');
const categoryFilter = $('category-filter');
const sortBy = $('sort-by');
const cartItemsContainer = $('cart-items');
const checkoutSummary = $('checkout-summary');

// ---------- Cart state: only { id, quantity } is stored ----------
function loadCart() {
  try {
    const raw = JSON.parse(localStorage.getItem('cart')) || [];
    // Also migrates the old format (full product objects) and drops anything invalid
    return raw
      .filter((i) => getProduct(Number(i.id)) && Number.isInteger(i.quantity) && i.quantity > 0)
      .map((i) => ({ id: Number(i.id), quantity: i.quantity }));
  } catch {
    return [];
  }
}
let cart = loadCart();

const money = (n) => `$${n.toFixed(2)}`;
const cartLines = () => cart.map((i) => ({ ...getProduct(i.id), quantity: i.quantity }));
const getSubtotal = () => cartLines().reduce((t, l) => t + l.price * l.quantity, 0);

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
  if (cartItemsContainer) displayCartItems();
  if (checkoutSummary) displayCheckoutSummary();
}

function updateCartCount() {
  const total = cart.reduce((t, i) => t + i.quantity, 0);
  document.querySelectorAll('#cart-count').forEach((el) => (el.textContent = total));
}

function addToCart(id) {
  const item = cart.find((i) => i.id === id);
  if (item) item.quantity += 1;
  else cart.push({ id, quantity: 1 });
  saveCart();
  showToast(`${getProduct(id).name} added to cart!`);
}

function changeQuantity(id, delta) {
  const item = cart.find((i) => i.id === id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity < 1) cart = cart.filter((i) => i.id !== id);
  saveCart();
}

function removeFromCart(id) {
  cart = cart.filter((i) => i.id !== id);
  saveCart();
}

// ---------- Rendering ----------
function productCardHTML(p) {
  return `
    <div class="product-card">
      <div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy"></div>
      <div class="product-info">
        <span class="product-category">${p.category}</span>
        <h3>${p.name}</h3>
        <p class="product-price">${money(p.price)}</p>
        <p>${p.description}</p>
        <button type="button" class="add-to-cart" data-id="${p.id}">Add to Cart</button>
      </div>
    </div>`;
}

function displayFeaturedProducts() {
  const picks = [...products].sort(() => 0.5 - Math.random()).slice(0, 4);
  featuredContainer.innerHTML = picks.map(productCardHTML).join('');
}

function displayAllProducts(list = products) {
  allProductsContainer.innerHTML = list.length
    ? list.map(productCardHTML).join('')
    : '<p class="empty-cart-message">No products found in this category.</p>';
}

function filterProducts() {
  let list = [...products];
  if (categoryFilter.value !== 'all') list = list.filter((p) => p.category === categoryFilter.value);

  switch (sortBy.value) {
    case 'price-asc': list.sort((a, b) => a.price - b.price); break;
    case 'price-desc': list.sort((a, b) => b.price - a.price); break;
    case 'name-asc': list.sort((a, b) => a.name.localeCompare(b.name)); break;
    default: list.sort((a, b) => a.id - b.id);
  }
  displayAllProducts(list);
}

function setupFilters() {
  categoryFilter.addEventListener('change', filterProducts);
  sortBy.addEventListener('change', filterProducts);

  // Support links like products.html?category=phones
  const cat = new URLSearchParams(location.search).get('category');
  if (cat && [...categoryFilter.options].some((o) => o.value === cat)) categoryFilter.value = cat;
  filterProducts();
}

function displayCartItems() {
  const checkoutBtn = document.querySelector('.checkout-btn');

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = '<p class="empty-cart-message">Your cart is empty</p>';
    $('subtotal').textContent = money(0);
    $('shipping').textContent = money(0);
    $('total').textContent = money(0);
    if (checkoutBtn) checkoutBtn.classList.add('disabled');
    return;
  }

  cartItemsContainer.innerHTML = cartLines().map((l) => `
    <div class="cart-item">
      <img src="${l.image}" alt="${l.name}" class="cart-item-image">
      <div class="cart-item-details">
        <h3>${l.name}</h3>
        <p class="cart-item-price">${money(l.price)}</p>
        <div class="cart-item-quantity">
          <button type="button" class="decrease-quantity" data-id="${l.id}" aria-label="Decrease quantity">-</button>
          <span>${l.quantity}</span>
          <button type="button" class="increase-quantity" data-id="${l.id}" aria-label="Increase quantity">+</button>
        </div>
      </div>
      <div class="cart-item-actions">
        <button type="button" class="remove-item" data-id="${l.id}" aria-label="Remove ${l.name}">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    </div>`).join('');

  const subtotal = getSubtotal();
  $('subtotal').textContent = money(subtotal);
  $('shipping').textContent = money(SHIPPING);
  $('total').textContent = money(subtotal + SHIPPING);
  if (checkoutBtn) checkoutBtn.classList.remove('disabled');
}

function displayCheckoutSummary() {
  if (cart.length === 0) {
    checkoutSummary.innerHTML = '<p class="empty-cart-message">Your cart is empty. <a href="products.html">Browse products</a></p>';
    return;
  }
  const subtotal = getSubtotal();
  checkoutSummary.innerHTML = `
    <ul class="summary-list">
      ${cartLines().map((l) => `<li><span>${l.name} × ${l.quantity}</span><span>${money(l.price * l.quantity)}</span></li>`).join('')}
    </ul>
    <div class="summary-details">
      <p>Subtotal: <span>${money(subtotal)}</span></p>
      <p>Shipping: <span>${money(SHIPPING)}</span></p>
      <p class="total">Total: <span>${money(subtotal + SHIPPING)}</span></p>
    </div>`;
}

// ---------- Toast ----------
function showToast(message) {
  const el = document.createElement('div');
  el.className = 'add-to-cart-notification';
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

// ---------- Footer (one place to maintain it) ----------
function renderFooter() {
  const footer = document.querySelector('footer');
  if (!footer || footer.children.length) return;
  footer.innerHTML = `
    <div class="container">
      <div class="footer-content">
        <div class="footer-section">
          <h3>About TechTrend</h3>
          <p>Your one-stop shop for all things tech. Quality products, competitive prices, and excellent service.</p>
        </div>
        <div class="footer-section">
          <h3>Quick Links</h3>
          <ul>
            <li><a href="Home.html">Home</a></li>
            <li><a href="products.html">Products</a></li>
            <li><a href="cart.html">Cart</a></li>
            <li><a href="index.html">Login</a></li>
          </ul>
        </div>
        <div class="footer-section">
          <h3>Contact Us</h3>
          <p>Email: support@techtrend.com</p>
          <p>Phone: (555) 123-4567</p>
        </div>
      </div>
      <div class="footer-bottom"><p>&copy; ${new Date().getFullYear()} TechTrend. All rights reserved.</p></div>
    </div>`;
}

// ---------- Init ----------
document.addEventListener('DOMContentLoaded', () => {
  // Mobile menu
  const menuBtn = document.querySelector('.mobile-menu-btn');
  const navMenu = document.querySelector('nav ul');
  if (menuBtn && navMenu) {
    menuBtn.addEventListener('click', () => {
      const open = navMenu.classList.toggle('show');
      menuBtn.setAttribute('aria-expanded', open);
    });
  }

  if (featuredContainer) displayFeaturedProducts();
  if (allProductsContainer) setupFilters();
  if (cartItemsContainer) displayCartItems();
  if (checkoutSummary) displayCheckoutSummary();

  // One delegated listener per area: no duplicate handlers after re-rendering
  document.body.addEventListener('click', (e) => {
    const add = e.target.closest('.add-to-cart');
    if (add) return addToCart(Number(add.dataset.id));

    if (!cartItemsContainer || !cartItemsContainer.contains(e.target)) return;
    const inc = e.target.closest('.increase-quantity');
    const dec = e.target.closest('.decrease-quantity');
    const rem = e.target.closest('.remove-item');
    if (inc) changeQuantity(Number(inc.dataset.id), 1);
    else if (dec) changeQuantity(Number(dec.dataset.id), -1);
    else if (rem) removeFromCart(Number(rem.dataset.id));
  });

  const newsletter = document.querySelector('.newsletter-form');
  if (newsletter) {
    newsletter.addEventListener('submit', (e) => {
      e.preventDefault();
      showToast(`Thanks for subscribing with ${newsletter.querySelector('input').value}!`);
      newsletter.reset();
    });
  }

  renderFooter();
  updateCartCount();
});
