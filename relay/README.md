# Kirim Doa & Private Vault Sync Backend Setup (Free Cloudflare Worker + KV — 2 Minutes Once)

This single tiny Cloudflare Worker powers both **Kirim Doa** and **Private Encrypted Vault Sync** (syncing between Safari and Home Screen PWA, or across devices) for **everyone** using the app — with zero logins and zero per-user setup.

## Why Cloudflare Workers + KV?
- **Free forever** (100,000 reads/day, 1,000 writes/day, no credit card needed, never pauses on inactivity).
- **Strictly private:**
  - **Kirim Doa:** Anyone with a friend's share link can **only submit (`POST`)** a dua. Only the pilgrim's phone holds the private token needed to read (`GET`) its own inbox.
  - **Vault Sync:** All duas, salam requests, solat sunat, and souvenirs are **end-to-end encrypted (`AES-GCM-256`)** on the phone using your private Sync Code before uploading. Cloudflare KV only sees opaque encrypted bytes.
- **No environment variables needed:** Just 1 KV namespace binding (`KIRIM_KV`).

---

## 4-Step Setup (Browser Dashboard — No CLI Needed)

1. **Create a free Cloudflare account** (or sign in) at <https://dash.cloudflare.com>.
2. **Create a KV namespace:**
   - Left sidebar → **Storage & Databases** → **Workers KV** → **Create**
   - Name it: `KIRIM_KV` → **Create**.
3. **Create the Worker:**
   - Left sidebar → **Compute (Workers)** → **Workers & Pages** → **Create** → **Start with Hello World!**
   - Name it something like `umrah-kirim-doa` → **Deploy**.
   - Click **Edit code**, replace everything with the contents of [`relay/worker.js`](./worker.js), and click **Deploy**.
4. **Bind `KIRIM_KV` to the Worker:**
   - Go to your Worker's **Settings** → **Bindings** → **Add** → **KV namespace**.
   - Variable name: `KIRIM_KV` (exact spelling)
   - KV namespace: select `KIRIM_KV` → **Save / Deploy**.

Copy your Worker URL (e.g. `https://umrah-kirim-doa.<your-subdomain>.workers.dev`) and paste it into:
- `DEFAULT_KIRIM_API_URL` in [`src/lib/kirimConfig.ts`](../src/lib/kirimConfig.ts)

Push to `main` — GitHub Pages rebuilds automatically, and **Kirim Doa** will work out of the box for you, your mother, and anyone who opens your app!
