# TechTrend M-Pesa server (sandbox)

## 1. Daraja
1. Sign up at https://developer.safaricom.co.ke and create an app with **M-Pesa Express (STK Push)** enabled.
2. Copy the app's Consumer Key and Secret.
3. Copy the sandbox shortcode (174379) and passkey from the portal's test credentials page.

## 2. Firebase service account (free, works on the Spark plan)
Firebase console -> Project settings -> Service accounts -> Generate new private key.
Save the file as `mpesa-server/serviceAccountKey.json` (it is git-ignored; never commit or share it).

## 3. Run
```bash
cd mpesa-server
npm install
cp .env.example .env     # then fill it in
ngrok http 3000          # copy the https URL into PUBLIC_URL in .env
npm start
```
Serve the shop with Live Server and add its origin (e.g. http://127.0.0.1:5500) to FRONTEND_ORIGINS.
Restart the server whenever you change `.env` (the ngrok URL changes every time on the free plan).

## 4. Firestore
Firebase console -> Firestore Database -> create it (production mode), then paste `firestore.rules`
from the project root into the Rules tab and publish.
