# RAFWEAR: Wear Your Identity. (v2, new theme)

## Run it (Windows, from the project folder)
1. Start MySQL (XAMPP Control Panel > MySQL > Start).
2. Database (first time only), then the migration (every time you upgrade to this version):
       cmd /c "C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql"
       cmd /c "C:\xampp\mysql\bin\mysql.exe -u root rafwear < database\seed.sql"
       cmd /c "C:\xampp\mysql\bin\mysql.exe -u root rafwear < database\migrations\001_theme_features.sql"
   (Already have data? Skip schema.sql, run the other two. seed.sql only touches the 8 demo products and 4 categories.)
3. Backend (terminal 1):   cd backend  ->  npm install  ->  npm run dev
   (needs backend\.env: copy .env.example, set DB_PASSWORD, JWT_SECRET. Keep your existing .env.)
4. Frontend (terminal 2):  cd frontend ->  npm install  ->  npm run dev   (new fonts need `npm install`)
5. Open http://localhost:5173   Admin: http://localhost:5173/admin/login

Admin account: fill ADMIN_NAME / ADMIN_PHONE / ADMIN_PASSWORD (10+ chars) in backend\.env, run `npm run create-admin`, then delete ADMIN_PASSWORD from .env.

## What changed in v2
- Theme: clay #ece8e1 page, white surfaces, #d9d4ca borders, black header/footer/buttons, 2px radius, no shadows. Syncopate headings, DM Sans body, Hind Siliguri for Bangla. Tokens live in `frontend/src/index.css` (@theme).
- Storefront: black header (logo, search, cart), hero with black fade, filter sidebar (category / size / color chips, max-price slider, reset), cart drawer, product cards with -X% badge, floating WhatsApp + Messenger, footer with contact + "Track your order".
- Admin: black sidebar; Dashboard (KPIs, 7-day revenue, status bars, top 5, low stock); Products (search, inline stock, visibility toggle, delete); Orders (status chips, immediate status change, printable invoice); Customers; Coupons; Settings (contact, delivery, gateway keys, change password).
- Contact details: ONE config file `frontend/src/config/contact.js` (defaults). Admin > Settings overrides them (stored in the database).

## Things to know (honest list)
- Coupons: you can create/toggle/delete them, but they are NOT applied at checkout yet (TODO in backend/src/routes/orders.js).
- Online payment (SSLCommerz) is still not implemented. Saving the Store ID/password in Settings stores them encrypted but does not turn payments on. Checkout stays Cash on Delivery.
- Product stock is per size/color. The product list shows total stock; the inline stock box is editable only for products with a single size/color row. Otherwise use Edit.
- "Delete" archives the product (hidden from the store, old orders keep their details).
- Order tracking in the footer needs only the order number and returns the status only (no name/phone/address). Order numbers are not secret, so keep it that way.
- If a Settings contact field is emptied, the default from contact.js is shown again.
- Bangla looked garbled in the database? Re-run seed.sql (it now sets utf8mb4 and repairs the demo rows).
- Admin pages are in English only.
