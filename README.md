# SEEZ Super 4 Combo

Next.js storefront with a password-protected `/admin` panel. Orders, storefront settings, and encrypted Steadfast credentials are stored in a server-side JSON file; no Google Sheets or Apps Script webhook is used.

## Local development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, and `ADMIN_ENCRYPTION_KEY`.
3. Generate secure values:

   ```bash
   openssl rand -hex 32
   openssl rand -base64 32
   ```

   Use separate values for `ADMIN_SESSION_SECRET` and `ADMIN_ENCRYPTION_KEY`. The session secret must be at least 32 characters. The encryption key must be base64 for exactly 32 random bytes.
4. Run `npm run dev`. The store is at `http://localhost:3000`; the admin panel is at `http://localhost:3000/admin`.

## Server storage

By default, the app writes data to `data/store.json` under the project directory. Set `DATA_DIR` to a persistent writable directory outside the release/build directory (for example `/var/lib/seez-super-4-combo`) in production. The store uses a lock file and atomic file replacement for updates. The `data/` directory is ignored by Git because it contains customer personal information and encrypted credentials.

**Important:** this JSON file store requires a single Node.js server with persistent writable disk. Serverless platforms such as Vercel and Netlify do not provide durable shared local filesystems; their files may be read-only, isolated per instance, or cleared on redeploy. Do not use this storage mode on those platforms for live orders. Use a host with a persistent volume, back up `store.json`, and restrict access to the data directory.

Existing records previously held in Google Sheets are not imported automatically. New orders/settings use only the local JSON store.

## Admin and settings

Set these server-only environment variables:

- `ADMIN_PASSWORD`: unique strong admin password.
- `ADMIN_SESSION_SECRET`: at least 32 random characters; signs the 12-hour HTTP-only admin cookie.
- `ADMIN_ENCRYPTION_KEY`: base64-encoded 32-byte key used to encrypt Steadfast credentials using AES-256-GCM.
- `DATA_DIR` (optional): persistent writable storage directory; defaults to `<project>/data`.

Keep the encryption key stable and back it up securely. Replacing it makes saved courier credentials undecryptable. The admin panel stores/updates credentials only; creating courier parcels requires a separate Steadfast API workflow.

Never commit `.env.local` or `data/store.json`.

## Meta Pixel

Set the Meta Pixel ID in `/admin` to enable Pixel tracking; the setting is saved with the storefront settings in `data/store.json` (or the configured `DATA_DIR`). If the admin field is blank, the app falls back to the optional `NEXT_PUBLIC_META_PIXEL_ID` environment variable. With a numeric ID, the page sends a `PageView` event, then sends `Purchase` and `Lead` events only after an order is saved and its Order ID is returned. The order total and `BDT` currency are included.

## Checks

```bash
npm run lint
npm run build
```
