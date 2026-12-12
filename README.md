# INNERNOKYES

Next.js demo storefront. Use Node.js 24 and a single Node server with a writable persistent disk. Run these commands from the project directory.

    npm ci
    npm run setup-admin
    npm run dev

Open http://localhost:3000/admin with username **admin** and the generated ADMIN_PASSWORD from .env.local. Keep this file private. The setup command preserves an existing password. To rotate the password, change it to a strong random value of at least 12 characters and restart. Rotation invalidates admin sessions. Customer registration cannot grant admin permissions.

## Editing the store

- Products supports adding, editing and deleting items. Set price in whole naira, stock per product and comma-separated sizes. Deleting a product removes its slide and listing. Previous orders retain their original details.
- Each product can provide one carousel slide. Enable the homepage checkbox, set the headline and position, and optionally upload a separate cover. Smaller positions appear first. Disable the checkbox to remove the slide. If all are disabled, the carousel is hidden.
- Homepage & fees controls the announcement, story and delivery charges. Orders shows demo orders and lets you update fulfilment status. Cancelling does not restock automatically.
- /search filters the catalog. /account supports customer registration, login and order history. /checkout accepts sample information only. No payment or email provider is connected. Demo orders reduce stock and store the submitted addresses. Do not enter real payment details.

## Hosting and data

Set SITE_URL to your HTTPS origin before npm run build, then run npm start with the same environment. Set ADMIN_PASSWORD via the hosting secret manager. To enable indexing use the real public domain. Check /robots.txt and /sitemap.xml. Metadata and product routes read the current database.

SQLite stores accounts, sessions, orders, catalog and uploaded images in .data/store.sqlite. For deployment set STORE_DIR to a private persistent directory outside public and back it up. Never commit this directory. app/catalog.js seeds a new database once. Removed images may remain stored and accessible by URL. Use only public product images. Standard ephemeral serverless hosting needs external database and media storage first.

Before taking real orders, integrate verified payments, email verification and recovery, abuse controls, and a privacy and data retention process. This is a demo.

## Payment preview

Checkout runs through delivery, billing, payment selection and review. Card, bank transfer and USSD screens use sample data. The confirmation dialog can simulate a decline, pending response or success. Only success submits a demo order. Retrying the same request uses the same attempt ID. The receipt can be printed or saved as a PDF from the browser.

For live integration, replace the simulation in app/checkout.js and the demo order action in app/api/shop/route.js. Use provider-hosted payment fields, calculate totals on the server, and verify payment status, amount, currency and order reference with the provider before recording a paid order. Keep the demo endpoint disabled for live checkout. Never treat a browser success screen as proof of payment.

## Vercel demo

Vercel runs use /tmp/innernokyes-demo for temporary SQLite storage. Do not enter customer data. Each instance may have a different copy, and restarts can erase uploads, accounts, sessions, catalog changes and orders. Use a shared hosted database and durable media storage before launch.
