# Nokyez

Next.js App Router storefront. Use Node 22 or 24, run `npm ci` and `npm run dev`, then open http://localhost:3000.

## Production

Set SITE_URL to your public HTTPS origin before running `npm run build` and `npm start`. On Vercel the production project URL is the fallback. Rebuild when changing domains. Without HTTPS or on Vercel preview deployments the site requests no indexing.

Check /robots.txt and /sitemap.xml on the live domain and submit the sitemap in Google Search Console.

Edit app/catalog.js to replace the sample catalog. Images live in public. Keep product IDs stable for saved bags and wishlists. The cart uses browser storage. There is no checkout, inventory service or payment processing. Product structured data omits offers because prices are samples.
