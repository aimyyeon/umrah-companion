# Optional Free Zero-Knowledge Kirim Doa Relay (Cloudflare Workers)

By default, **My Duas → Kirim Doa** works **immediately with zero setup**: friends encrypt their dua with your public key and send you back a locked link via WhatsApp/Telegram.

If you want friends to simply tap **Submit** and have their private duas **automatically appear** in your app (when you tap **Sync Inbox**) without sending anything back on WhatsApp, you can deploy this free write-only relay in 2 minutes:

1. Create a free account at [dash.cloudflare.com](https://dash.cloudflare.com/) → **Workers & Pages → Create Worker**.
2. Paste the contents of [`worker.js`](./worker.js) and click **Deploy**.
3. Create a KV Namespace (e.g. `KIRIM_KV`) under **Storage & Databases → KV** and bind it to your Worker with variable name **`KIRIM_KV`**.
4. In your Umrah Companion app, open **My Duas → Kirim Doa → Auto-Sync Inbox**, copy your **Secret Read Token**, and add it to the Cloudflare Worker under **Settings → Variables and Secrets** as secret **`READ_TOKEN`**.
5. Paste your Worker URL (e.g. `https://kirim-doa.<your-subdomain>.workers.dev`) into **Relay Worker URL** inside the app, then share your updated Kirim Doa link with friends.

### Privacy Guarantees
- Friends only get a write-only `POST` link — **nobody can ever read or list other people's submissions**.
- Every submission is encrypted in the friend's browser (`ECDH P-256 + AES-256-GCM`) with **your device's Public Key** before hitting the network, so even Cloudflare KV only ever stores unreadable ciphertext.
- Entries automatically expire after 30 days and are deleted immediately once synced to your phone's offline IndexedDB.
