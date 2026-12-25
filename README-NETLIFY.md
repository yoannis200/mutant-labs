# Mutant Labs — Netlify-ready export

This branch prepares the exported Astro frontend for static Netlify hosting.

## Netlify setup

1. In Netlify, choose **Add new site → Import an existing project → GitHub**.
2. Select `yoannis200/mutant-labs` and choose the `netlify-repair` branch.
3. Netlify should read `netlify.toml`. Build command: `npm run build`; publish directory: `dist`.
4. Deploy. Netlify will provide a free `*.netlify.app` address.
5. Under **Domain management → Add a domain**, enter the domain you purchased and follow the DNS instructions from your registrar.

## Important limits of the Kleap export

The supplied ZIP did not contain these files:

- `kleap-astro-compat.mjs`
- `kleap-patch-compiler.mjs`
- `src/components/KleapCart.tsx`
- `src/lib/kleap-db-server.ts`

This branch removes the missing build-time hooks and the Cloudflare-only adapter, adds a Netlify configuration, and replaces the missing cart module with a basic browser-local cart so the frontend can compile independently.

This does **not** recreate Kleap's hosted database, authentication, payment processing, or order-submission backend. The original browser database client in `src/lib/kleap-db.ts` expects two build-time public environment variables:

- `PUBLIC_NEON_AUTH_URL`
- `PUBLIC_NEON_DATA_API_URL`

If Kleap still exposes these values in the project's database/integration settings, add them in Netlify under **Project configuration → Environment variables**, then trigger a fresh deploy. Do not use a private Postgres connection string or database password as either value. If Kleap does not expose these public API URLs, ask Kleap support how to use the project's existing Neon database outside Kleap hosting; the source export alone cannot recover them.

Customer account and owner management features also depend on the original auth/database service. The contact form still posts to Kleap's form endpoint. Do not accept real orders until the database, auth and order-processing flow are restored and tested.

The local cart is for demonstration only. It does not create, store, or transmit orders.
