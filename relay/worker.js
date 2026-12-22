/**
 * Optional Zero-Knowledge Write-Only Kirim Doa Relay (Cloudflare Worker + KV).
 *
 * Security model:
 *  - Friends ONLY call `POST /inbox/:boxId` with an E2E-encrypted `KD1...` token.
 *    They CANNOT read, list, or delete any submission.
 *  - Even if someone inspects Cloudflare KV, all values are authenticated
 *    ECDH P-256 + AES-256-GCM ciphertext readable ONLY by the pilgrim's phone.
 *  - Reading (`GET`) and clearing (`DELETE`) require `Authorization: Bearer <READ_TOKEN>`
 *    matching the Worker's `READ_TOKEN` secret (never placed in the friend share link).
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });
}

function isAuthorized(request, env) {
  const secret = env.READ_TOKEN;
  if (!secret) return false;
  const auth = request.headers.get('Authorization') || '';
  return auth === `Bearer ${secret}`;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] !== 'inbox' || !parts[1]) {
      return json({ error: 'Not found' }, 404);
    }

    const boxId = parts[1].replace(/[^A-Za-z0-9_-]/g, '');
    if (!boxId) return json({ error: 'Invalid inbox id' }, 400);

    // 1. Public WRITE-ONLY submission from friends (stores ciphertext only)
    if (request.method === 'POST' && parts.length === 2) {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid JSON' }, 400);
      }
      const token = typeof body?.token === 'string' ? body.token.trim() : '';
      if (!token.startsWith('KD1.') || token.length > 16000) {
        return json({ error: 'Invalid encrypted token' }, 400);
      }

      const itemId = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
      const key = `${boxId}:${itemId}`;
      // Auto-expire after 30 days
      await env.KIRIM_KV.put(key, token, { expirationTtl: 60 * 60 * 24 * 30 });
      return json({ ok: true }, 201);
    }

    // 2. Private READ for the pilgrim ONLY
    if (request.method === 'GET' && parts.length === 2) {
      if (!isAuthorized(request, env)) return json({ error: 'Unauthorized' }, 401);

      const list = await env.KIRIM_KV.list({ prefix: `${boxId}:` });
      const items = [];
      for (const entry of list.keys) {
        const token = await env.KIRIM_KV.get(entry.name);
        if (token) {
          items.push({ id: entry.name.slice(boxId.length + 1), token });
        }
      }
      return json({ items });
    }

    // 3. Private DELETE after pilgrim saves offline to IndexedDB
    if (request.method === 'DELETE' && parts.length === 3) {
      if (!isAuthorized(request, env)) return json({ error: 'Unauthorized' }, 401);
      const itemId = parts[2].replace(/[^A-Za-z0-9_-]/g, '');
      await env.KIRIM_KV.delete(`${boxId}:${itemId}`);
      return json({ ok: true });
    }

    return json({ error: 'Method not allowed' }, 405);
  },
};
