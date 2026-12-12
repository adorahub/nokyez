# INNERNOKYES

Next.js demo storefront. Use Node.js 24 with PostgreSQL or local SQLite. Run these commands from the project directory.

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

Set DATABASE_URL as a private server environment variable. For Supabase use the transaction pooler URL with the database password URL-encoded. Keep preview deployments isolated from production. Redeploy and check /api/health for database postgresql and ready true.

On first connection the server creates a private innernokyes schema in a transaction and seeds the starter catalog once. The database role needs schema creation privileges. Keep this schema outside the public Data API. The app keeps its own accounts and sessions. Images uploaded through admin are stored in the media table and served publicly by URL. Use only public images. Back up the database. Existing SQLite records are not imported automatically.

Without DATABASE_URL the local demo uses .data/store.sqlite or STORE_DIR. An invalid configured URL fails the database check and never switches to SQLite.

Before taking real orders, integrate verified payments, email verification and recovery, abuse controls, and a privacy and data retention process. This is a demo.

## Payment preview

Checkout runs through delivery, billing, payment selection and review. Card, bank transfer and USSD screens use sample data. The confirmation dialog can simulate a decline, pending response or success. Only success submits a demo order. Retrying the same request uses the same attempt ID. The receipt can be printed or saved as a PDF from the browser.

For live integration, replace the simulation in app/checkout.js and the demo order action in app/api/shop/route.js. Use provider-hosted payment fields, calculate totals on the server, and verify payment status, amount, currency and order reference with the provider before recording a paid order. Keep the demo endpoint disabled for live checkout. Never treat a browser success screen as proof of payment.

## Vercel demo

Without DATABASE_URL, Vercel runs use /tmp/innernokyes-demo for temporary SQLite storage. Do not enter customer data. Each instance may have a different copy, and restarts can erase uploads, accounts, sessions, catalog changes and orders. Use a shared hosted database and durable media storage before launch.

## Homepage editor

In /admin open Homepage editor. Reorder and hide sections, change the moving headline and speed, upload a logo or campaign image, and manage model photos, product selections, pairs, footer links and benefits. Upload one file at a time under 4 MB and click Save homepage. Use transparent PNG or WebP cutouts for the carousel. Associate each model with a featured product. A custom banner cover on a product takes priority over its models. Removing a slide does not delete the original image file.

The Products tab controls individual catalog images, sizes and pricing. Homepage & fees controls the announcement, brand story and shipping charges. The two-item pairs use the current product prices. The newsletter form records demo signups in the configured database and sends no email.
