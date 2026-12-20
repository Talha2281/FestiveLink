import { createApp } from '../server/app.ts';
import { createD1Db, type D1Like } from '../server/db-adapter.ts';

// Cloudflare Pages Function: handles /api/* and /uploads/* (see public/_routes.json).
// Bindings/secrets (set in the Cloudflare dashboard): DB (D1), SESSION_SECRET, OWNER_ADMIN_EMAIL, ADMIN_PASSCODE.
interface Env {
  DB: D1Like;
  SESSION_SECRET?: string;
  OWNER_ADMIN_EMAIL?: string;
  ADMIN_PASSCODE?: string;
}

let cached: ReturnType<typeof createApp>['app'] | null = null;

export const onRequest = async (context: { request: Request; env: Env }): Promise<Response> => {
  const { env, request } = context;
  if (!env.DB) {
    return Response.json(
      { error: 'Database not configured. Bind a D1 database named DB in Pages > Settings > Bindings.' },
      { status: 503 }
    );
  }
  cached ??= createApp({
    db: createD1Db(env.DB),
    auth: {
      sessionSecret: env.SESSION_SECRET,
      ownerEmail: env.OWNER_ADMIN_EMAIL,
      adminPasscode: env.ADMIN_PASSCODE,
      strict: true,
    },
  }).app;
  return cached.fetch(request);
};
