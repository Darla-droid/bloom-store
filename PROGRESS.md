# Bloom Store progress

## Completed

- [x] Foundation. One project, one dependency tree, Vite and Express via Concurrently, a relative API proxy, health endpoint, and built-in SQLite.
- [x] Accounts. Customer registration, locally configured admin creation, bcrypt password hashing, expiring JWT sessions, server-verified roles, profile editing, password changes, logout, and rate limiting.
- [x] Inventory. Admin metrics, product CRUD, stock management, catalogue search, category filtering, price sorting, and nine one-time seed products.
- [x] Storefront. Product details, private persistent carts and wishlists, quantity limits, move-to-cart, and live counters.
- [x] Orders. Simulated Cash on Delivery, transactional stock updates, replay-safe checkout, customer history, admin status updates, and eligible cancellation with stock restoration.
- [x] Offline UI. Local SVG artwork and favicon, responsive layout, loading and empty states, retry paths, and mutation feedback.

## Verification

| Check | Result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run build` | Passed |
| `npm test` | Four suites passed using an isolated temporary SQLite database |
| Startup and proxy | `npm run dev` brought up both servers. The storefront returned HTTP 200 and `/api/health` returned SQLite status through port 5173. |
| Browser smoke check | Seed catalogue, category filter, product details, and guest sign-in redirect verified. The narrow viewport rendered a two-column collection without horizontal overflow. |
| Development data | Confirmed nine seed products, zero users, and zero orders. |

The API suites cover role and user isolation, profile and password changes, session revocation, admin creation and duplicate rejection, catalogue CRUD, stock validation, cart and wishlist persistence, checkout rollback and retry, concurrent checkout for the last unit, cancellation, fulfillment, and product snapshot preservation after a database reopen. Account, admin, and checkout mutations were exercised through the API integration suite.

## Pending

- Admin credentials are intentionally blank in the local configuration. Create your admin using the setup steps in [README.md](README.md).

## Blockers

None. The initial sandboxed npm fetch could not resolve the registry. Installation completed with approved network access.
