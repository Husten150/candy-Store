# Candy Store — Multi-vendor marketplace

Next.js App Router + TypeScript + PostgreSQL + Prisma + Auth.js + Paystack (NGN).

## Included in this foundation
- Premium responsive storefront, category browsing, product detail pages
- PostgreSQL/Prisma data model for users, vendors, products, carts, addresses, orders, payments and reviews
- Auth.js credentials sign-in, optional Google sign-in, registration with bcrypt password hashing
- Role-aware server-side access helpers (`CUSTOMER`, `VENDOR`, `ADMIN`)
- Vendor application flow and admin vendor-approval API
- Product listing and vendor product-creation API (approved vendors only)
- Authenticated cart API and customer cart view
- Saved delivery address API and checkout page
- Transactional checkout with stock decrement, immutable order-item price snapshots, vendor commission split and idempotency key
- Paystack transaction initialization and HMAC-SHA512 webhook verification
- Admin overview API and dashboard summary

## Requirements
- Node.js 20+
- PostgreSQL 14+
- Paystack account for payments (start with test keys)

## Setup
1. Copy `.env.example` to `.env` and set `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, and Paystack keys.
2. Install dependencies: `npm install`
3. Generate Prisma client: `npm run db:generate`
4. Create/apply schema: `npm run db:migrate`
5. Seed categories: `npm run db:seed`
6. Start locally: `npm run dev`

To seed an administrator, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in the environment before running the seed command. Use a unique, strong password and remove these seed variables afterwards.

## Paystack setup
Configure your Paystack webhook URL as:
`https://YOUR_DOMAIN/api/payments/paystack/webhook`

The webhook verifies `x-paystack-signature` using HMAC SHA-512 and checks the expected amount/currency before marking an order paid. Never mark an order paid from the browser redirect alone. Keep secret keys server-side only.

## Important production completion checklist
This repository is a deployable engineering foundation, not a fully audited production launch. Before accepting real customers or payments:
- Complete address edit/delete/default-address management; validate delivery zones, shipping costs, taxes and serviceability.
- Complete vendor product-management UI, image upload to managed object storage, inventory adjustment, order fulfilment and payout reconciliation.
- Add admin UI for vendor review, product moderation, order disputes/refunds, commission configuration and audit logs.
- Add rate limiting (especially registration, credentials login, cart, checkout and payment initialization), bot protection, email verification, password reset and MFA for administrators.
- Add CSRF/origin protections for custom mutation routes as appropriate, secure headers/CSP, request size limits, structured logs, monitoring, backups and restore drills.
- Add payment reconciliation jobs, refund handling, webhook event deduplication/event ledger and robust handling of payment/stock race conditions.
- Confirm Paystack subaccount/split-payment or scheduled payout design. The current commission fields calculate internal ledger amounts only; they do not transfer vendor funds.
- Add automated unit/integration/e2e tests, accessibility review, load testing, security review and legal/privacy/consumer policies.
- Use managed PostgreSQL with SSL, secrets manager, separate staging/production environments and database migrations in deployment.
- Confirm current supported framework/dependency versions and update packages before production deployment.

## Security notes
- Admin/vendor permissions are enforced on the server, not by UI visibility.
- Do not promote users to ADMIN by editing client data. Bootstrap the first admin through the one-time seed process and remove seed credentials.
- Prices and stock are always read from the database at checkout; never trust client totals.
- Payment webhook signature and amount are verified server-side.
- Do not commit `.env` or payment credentials.
