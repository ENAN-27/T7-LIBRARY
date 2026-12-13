import { HomepageError, parseHomepageMutation } from './homepageInput.ts';
import type { createHomepageStore } from './homepageStore.ts';

const send = (body: unknown, status = 200, extraHeaders: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extraHeaders } });

export function createHomepageHandler(store: ReturnType<typeof createHomepageStore>, authorizeAdmin: (request: Request) => Promise<void>) {
  return async (request: Request) => {
    try {
      if (request.method === 'GET') {
        const admin = new URL(request.url).searchParams.get('admin') === '1';
        if (admin) await authorizeAdmin(request);
        return send({ data: await store.read(admin) });
      }
      if (request.method !== 'POST') return send({ error: 'Method not allowed.' }, 405, { Allow: 'GET, POST' });
      await authorizeAdmin(request);
      const raw = await request.text();
      if (raw.length > 32_000) throw new HomepageError(413, 'Content is too long.');
      let body: unknown;
      try { body = JSON.parse(raw); } catch { throw new HomepageError(400, 'Invalid request body.'); }
      await store.mutate(parseHomepageMutation(body));
      return send({ data: await store.read(true) });
    } catch (error) {
      if (error instanceof HomepageError) return send({ error: error.message }, error.status);
      console.error('Homepage content API unexpected error:', error instanceof Error ? error.name : 'Unknown error');
      return send({ error: 'Homepage content is temporarily unavailable.' }, 500);
    }
  };
}
