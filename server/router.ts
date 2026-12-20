import { Hono } from 'hono';
import type { SessionPayload } from './auth.ts';

// A tiny Express-style layer on top of Hono so route handlers read as (req, res, next).
// Works unchanged on Cloudflare Workers/Pages Functions and Node.
const MAX_BODY_BYTES = 8 * 1024 * 1024;

export interface Req {
  params: Record<string, string>;
  body: unknown;
  headers: Record<string, string | undefined>;
  ip: string;
  path: string;
  method: string;
  adminUser?: SessionPayload;
}

export interface Res {
  status(code: number): Res;
  json(data: unknown): void;
  setHeader(name: string, value: string): void;
}

export type Handler = (req: Req, res: Res, next: () => void) => void | Promise<void>;

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

export function createRouter() {
  const hono = new Hono();

  const register =
    (method: Method) =>
    (path: string, ...handlers: Handler[]) => {
      hono.on(method.toUpperCase(), path, async (c) => {
        let body: unknown = {};
        if (method !== 'get' && method !== 'delete') {
          const text = await c.req.text();
          if (text.length > MAX_BODY_BYTES) return c.json({ error: 'Payload too large' }, 413);
          if (text) {
            try {
              body = JSON.parse(text);
            } catch {
              return c.json({ error: 'Invalid JSON body' }, 400);
            }
          }
        }

        const headers = c.req.header();
        const ip =
          headers['cf-connecting-ip'] ||
          (headers['x-forwarded-for'] || '').split(',')[0].trim() ||
          'unknown';
        const req: Req = {
          params: c.req.param() as Record<string, string>,
          body,
          headers,
          ip,
          path: new URL(c.req.url).pathname,
          method: c.req.method,
        };

        let statusCode = 200;
        let payload: unknown;
        let sent = false;
        const extraHeaders: Record<string, string> = {};
        const res: Res = {
          status(code) {
            statusCode = code;
            return res;
          },
          json(data) {
            payload = data;
            sent = true;
          },
          setHeader(name, value) {
            extraHeaders[name] = value;
          },
        };

        try {
          for (const handler of handlers) {
            let advanced = false;
            await handler(req, res, () => {
              advanced = true;
            });
            if (!advanced) break;
          }
        } catch (err) {
          console.error('[FestiveLink] Unhandled route error:', err);
          return c.json({ error: 'Internal server error' }, 500);
        }

        if (!sent) return c.json({ error: 'Internal server error' }, 500);
        for (const [k, v] of Object.entries(extraHeaders)) c.header(k, v);
        return c.json(payload as never, statusCode as never);
      });
    };

  return {
    hono,
    get: register('get'),
    post: register('post'),
    put: register('put'),
    patch: register('patch'),
    delete: register('delete'),
  };
}
