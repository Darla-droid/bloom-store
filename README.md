# Bloom Store

Bloom Store is a local React, Express, and SQLite shop for four college practicals. It includes account authentication, profiles, product and inventory management, and customer shopping with simulated Cash on Delivery.

## Start on Windows

Open the `bloom-store` folder in VS Code. From the project root in PowerShell, run:

```powershell
npm run dev
```

Open [Bloom Store](http://localhost:5173). Concurrently starts Vite on 5173 and Express on 5000. Vite proxies relative `/api` requests to Express. Check [API health](http://localhost:5173/api/health) if the UI cannot reach the API. If either port is busy, stop the process using it before starting Bloom Store again. Press Ctrl+C in the terminal to stop both servers.

Dependencies are installed in this workspace. For a fresh copy, run `npm ci` once before starting. Use Node.js 22.13 or later with built-in `node:sqlite`. The project was verified with Node.js 26.8.2. The shop, images, fonts, API, and database work locally after installation.

## Create an admin

1. Open the ignored `.env` file in the project root. If it is missing, copy `.env.example` to `.env`.
2. Fill in `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` with your local values. Use a unique email and a strong password of at least 8 characters and no more than 72 UTF-8 bytes. Quote values containing spaces or `#`.
3. Run `npm run admin:setup` from the project root. This configures the one local admin, resets that account’s password, and removes admin access from any previous administrator while preserving their account.
4. Clear the three `ADMIN_*` values from `.env` after setup. Choose **Admin** on the login page. The server verifies the role and opens the dashboard. The admin navigation links to **Products** and **Customer Orders**. Shoppers choose **Customer** and can review their own orders under **My Orders**.

Public registration always creates a customer. With `JWT_SECRET` blank, the API generates a random signing secret in the ignored `data/jwt-secret` file and reuses it across restarts. A manually configured secret requires at least 32 characters. A successful logout or password change revokes the existing sessions for that account. Session tokens expire after seven days.

Checkout records the recipient, phone, street address, optional landmark, city, state, country, and postal code. **Locate on map** uses browser location permission to add an optional delivery pin. Opening the pin sends its coordinates to OpenStreetMap and requires an internet connection. Manual checkout works offline.

Choose **Download invoice** on an order confirmation or order detail page to save a PDF. Its product names and prices come from the saved order. Customers can download their own invoices, and admins can download invoices from **Customer Orders**.

## SQLite and backups

The database is at `data/bloomstore.db`. Startup creates it and seeds nine sample products once. Product and order prices are stored as integer paise. Checkout uses a single transaction and the same checkout reference can safely be retried. Cancelling a Pending or Confirmed order restores stock once for products that still exist. Order line items retain their original names, prices, and quantities after inventory edits or deletion.

For a backup, stop Bloom Store with Ctrl+C and make sure any admin setup command has finished. Then run from the project root:

```powershell
$bloomBackup = Join-Path $env:USERPROFILE ('BloomStore-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.db')
Copy-Item -LiteralPath '.\data\bloomstore.db' -Destination $bloomBackup
```

Keep the backup somewhere private because it contains account and delivery information. To restore, stop Bloom Store, keep a separate copy of the current database, and replace `data/bloomstore.db` with the backup. The signing secret is separate from the database. Restoring to a machine with a different secret requires users to sign in again. Back up `public/products` separately if you add your own images.

## Project structure

```text
bloom-store/
  backend/
    accounts/     Local admin account creation
    database/     SQLite connection, schema, and sample data
    middleware/   JWT, roles, and authentication rate limiting
    routes/       Accounts, products, carts, wishlists, and orders
    scripts/      Local admin setup
    app.js        Express app and centralized error handling
    server.js     Local API startup
  data/           Created locally for SQLite and the signing secret
  public/         Offline SVG illustrations and favicon
  src/
    components/   Shared layout, forms, and feedback
    context/      Session, cart, and wishlist state
    pages/        Storefront, accounts, checkout, and admin screens
    services/     Relative API client and currency formatting
  test/           API integration tests with temporary SQLite
  .env.example
  package.json
  package-lock.json
  vite.config.js
  PROGRESS.md
```

## Checks

- `npm run lint` checks JavaScript and React.
- `npm run build` builds the storefront into `dist`.
- `npm test` verifies the API against an isolated temporary database.
- [PROGRESS.md](PROGRESS.md) records the verification results.

## Add a future practical

Add a React page under `src/pages` and register its route in `src/App.jsx`. Add backend endpoints under `backend/routes`, mount them under `/api` in `backend/app.js`, and reuse the auth middleware for customer and admin access. Use the existing SQLite connection, prepared statements, and transactions. For changes to existing tables, add a versioned migration that preserves current data. Use the integration suite as a starting point for testing the new feature.

## Demo scope

Cash on Delivery is simulated. Product images use local paths. To add an image, place a PNG, JPEG, WebP, or SVG in `public/products` and enter its `/products/filename.ext` path in the product editor. Low stock is defined as five units or fewer. The app is configured for localhost use.
