/**
 * Umrah Companion — Multi-User Private Kirim Doa Worker (Cloudflare Workers + KV)
 *
 * One single free Cloudflare Worker serves unlimited pilgrims (you, your mother,
 * family members, friends) — each phone automatically gets its own completely
 * isolated private inbox with zero logins and zero per-user setup!
 *
 * How privacy is enforced:
 *  - Every phone silently creates a random `ownerSecret` (never shared).
 *  - Its public share-link ID is `boxId = base64url(SHA-256("kirim-doa-v2:" + ownerSecret)).slice(0, 16)`.
 *  - POST /inbox/:boxId      -> PUBLIC write-only (friends submit name + dua; CANNOT read anything).
 *  - GET  /inbox/:boxId      -> OWNER-ONLY (requires `Authorization: Bearer <ownerSecret>` matching boxId).
 *  - POST /inbox/:boxId/ack  -> OWNER-ONLY (deletes delivered items once safely saved offline on the phone).
 *
 * Required Cloudflare Worker binding:
 *  - KV Namespace binding named: KIRIM_KV
 *  - No environment variables or secrets required!
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

const BOX_ID_RE = /^[A-Za-z0-9_-]{12,64}$/;
const MAX_PENDING_PER_INBOX = 500;
const ITEM_TTL_SECONDS = 60 * 60 * 24 * 90; // 90 days

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function deriveBoxId(ownerSecret) {
  const input = new TextEncoder().encode(`kirim-doa-v2:${ownerSecret}`);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
  return bytesToBase64Url(hash).slice(0, 16);
}

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyOwner(request, boxId) {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return false;
  const secret = auth.slice(7).trim();
  if (secret.length < 16 || secret.length > 256) return false;
  const expectedBoxId = await deriveBoxId(secret);
  return constantTimeEqual(expectedBoxId, boxId);
}

function makeItemId() {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    if (url.pathname === '/health' || url.pathname === '/') {
      return json({ ok: true, service: 'umrah-kirim-doa', version: 2 });
    }

    const match = url.pathname.match(/^\/inbox\/([A-Za-z0-9_-]{12,64})(\/ack)?$/);
    if (!match) {
      return json({ error: 'Not found' }, 404);
    }

    const boxId = match[1];
    const isAck = Boolean(match[2]);

    if (!BOX_ID_RE.test(boxId)) {
      return json({ error: 'Invalid inbox ID' }, 400);
    }

    if (!env || !env.KIRIM_KV) {
      return json({ error: 'Storage binding KIRIM_KV is not configured' }, 500);
    }

    const prefix = `item:${boxId}:`;

    // 1. PUBLIC WRITE-ONLY: Friend submits a dua (cannot read anyone else's dua)
    if (request.method === 'POST' && !isAck) {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid JSON body' }, 400);
      }

      const name = typeof body?.name === 'string' ? body.name.trim() : '';
      const dua = typeof body?.dua === 'string' ? body.dua.trim() : '';
      const includeSalam = body?.includeSalam === true;
      const salamNote =
        typeof body?.salamNote === 'string' ? body.salamNote.trim().slice(0, 400) : '';

      if (!name || name.length > 100) {
        return json({ error: 'Please enter a valid name (1–100 characters).' }, 400);
      }
      if (!dua || dua.length > 2500) {
        return json({ error: 'Please enter a valid dua (1–2500 characters).' }, 400);
      }

      // Soft cap per inbox to prevent abuse
      const existing = await env.KIRIM_KV.list({ prefix, limit: MAX_PENDING_PER_INBOX });
      if (existing.keys.length >= MAX_PENDING_PER_INBOX) {
        return json({ error: 'This inbox is temporarily full. Please try again later.' }, 429);
      }

      const createdAt = Date.now();
      const id = makeItemId();
      const key = `${prefix}${String(createdAt).padStart(15, '0')}_${id}`;

      const record = {
        id,
        key,
        name,
        dua,
        includeSalam,
        ...(salamNote ? { salamNote } : {}),
        createdAt,
      };

      await env.KIRIM_KV.put(key, JSON.stringify(record), {
        expirationTtl: ITEM_TTL_SECONDS,
      });

      return json({ ok: true, id }, 201);
    }

    // 2. OWNER-ONLY: Pilgrim's phone fetches waiting duas
    if (request.method === 'GET' && !isAck) {
      const authorized = await verifyOwner(request, boxId);
      if (!authorized) {
        return json({ error: 'Forbidden' }, 403);
      }

      const listed = await env.KIRIM_KV.list({ prefix, limit: MAX_PENDING_PER_INBOX });
      const rawItems = await Promise.all(
        listed.keys.map((entry) => env.KIRIM_KV.get(entry.name, 'json')),
      );

      const items = rawItems
        .filter((item) => item && typeof item.id === 'string' && typeof item.dua === 'string')
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

      return json({ ok: true, items });
    }

    // 3. OWNER-ONLY: Pilgrim's phone acknowledges items safely saved to IndexedDB
    if (request.method === 'POST' && isAck) {
      const authorized = await verifyOwner(request, boxId);
      if (!authorized) {
        return json({ error: 'Forbidden' }, 403);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid JSON body' }, 400);
      }

      const keys = Array.isArray(body?.keys)
        ? body.keys.filter((k) => typeof k === 'string' && k.startsWith(prefix))
        : [];

      await Promise.all(keys.map((k) => env.KIRIM_KV.delete(k)));
      return json({ ok: true, deleted: keys.length });
    }

    return json({ error: 'Method not allowed' }, 405);
  },
};
