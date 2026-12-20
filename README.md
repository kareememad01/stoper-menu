# STOPER Menu — منيو مطعم وكافيه بـ QR

**STOPER — by Kareem Emad**

Sellable Arabic RTL QR restaurant/cafe menu with an admin page, live Firestore sync and WhatsApp ordering. Guests scan the table QR, browse categories/items with photos and offers, build a cart, and send a formatted Arabic order to the business WhatsApp number. No customer sign-in; orders are **WhatsApp-only** (not stored on the site).

## Links

- Public menu: https://kareememad01.github.io/stoper-menu/
- Admin: https://kareememad01.github.io/stoper-menu/admin.html
- Privacy: https://kareememad01.github.io/stoper-menu/privacy.html
- Firebase project: `stoper-menu` (Spark/free plan)

## For the owner (Kareem)

1. Open the admin link and sign in with Google as the authorized admin account.
2. If the database is empty, press «استيراد البيانات التجريبية للتحرير» to copy the sample menu in for editing.
3. In **الإعدادات** set the real restaurant name, logo, cover image, **real WhatsApp number** (international format, e.g. `2010xxxxxxxx` — the shipped number is a clearly-marked placeholder), delivery fee, minimum order, working hours and open/closed state.
4. In **الأصناف / الأقسام** add, edit or delete items and categories. Photos: upload from your device (auto-compressed) **or** paste an image URL / public Google Drive share link — no code needed.
5. In **رمز QR للطاولات** download or print the QR code for the tables.
6. Every admin change appears on the public menu live, without refreshing.

Sample restaurant name, items, prices and photos are editable placeholders, not a real business.

## Tech / security

- Static HTML/CSS/JS (no build step) — GitHub Pages (and Cloudflare Pages if connected to this repo).
- Firebase Auth (Google) for the admin; Firestore for `menuItems`, `categories`, `settings`.
- Firestore rules (`firestore.rules`): public read of menu data; **all writes admin-only** (verified admin email). Everything else is denied.
- The Firebase web config in `assets/config.js` is a public client identifier, not a secret; access is controlled by the rules above.
- Cart is kept only in the guest's browser (`localStorage`) until the WhatsApp message is sent.
