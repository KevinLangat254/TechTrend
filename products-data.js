// Single source of truth for the catalog.
// Later this can be replaced by a Firestore query without touching the rest of the app.
export const SHIPPING = 5.99;

export const products = [
  { id: 1, name: "MacBook Pro 14", price: 1999, category: "laptops", image: "images/MacBook.jpg", description: "Powerful laptop with M2 Pro chip" },
  { id: 2, name: "iPhone 14 Pro", price: 999, category: "phones", image: "images/iPhone-14-Pro-Max-Purple.jpg", description: "Latest iPhone with Dynamic Island" },
  { id: 3, name: "Samsung Galaxy S23", price: 799, category: "phones", image: "images/Samsung.jpg", description: "Android flagship with great camera" },
  { id: 4, name: "Dell XPS 15", price: 1499, category: "laptops", image: "images/Dell.png", description: "Beautiful display with powerful specs" },
  { id: 5, name: "AirPods Pro", price: 249, category: "accessories", image: "images/Airpods.jpeg", description: "Noise cancelling wireless earbuds" },
  { id: 6, name: "Apple Watch Series 8", price: 399, category: "accessories", image: "images/Apple_watch.jpeg", description: "Track your health and fitness" },
  { id: 7, name: "iPad Pro", price: 799, category: "tablets", image: "images/ipad-pro.jpeg", description: "Powerful tablet with M2 chip" },
  { id: 8, name: "Sony WH-1000XM5", price: 399, category: "accessories", image: "images/sony-wh-1000xm5.jpg", description: "Industry leading noise cancellation" }
];

export const getProduct = (id) => products.find((p) => p.id === id);
