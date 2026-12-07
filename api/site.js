import { createHash, timingSafeEqual } from 'node:crypto';
import worker from '../dist/server/index.js';
import { getStorage } from '../server/vercel-storage.js';
import { consultations, isConsultationRoute } from '../server/consultations.js';
import { getConsultationEmail } from '../server/consultation-email.js';

const internalOwner = 'admin@hai-tailor.invalid';
const digest = (text) => createHash('sha256').update(text).digest();
const adminPage = new Set(['/admin', '/admin/', '/admin.html']);

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/api/site') {
      const originalPath = url.searchParams.get('__site_path');
      if (!originalPath?.startsWith('/')) return new Response(null, { status: 404 });
      url.pathname = originalPath;
      url.searchParams.delete('__site_path');
    }

    const password = process.env.CATALOG_ADMIN_PASSWORD;
    const adminEnabled = Boolean(process.env.DATABASE_URL && password);
    const authorization = request.headers.get('Authorization') ?? '';
    const canEdit = adminEnabled && timingSafeEqual(
      digest(authorization),
      digest(`Basic ${Buffer.from(`admin:${password}`).toString('base64')}`),
    );

    if (adminEnabled && !canEdit && adminPage.has(url.pathname)) {
      return new Response('Vui lòng đăng nhập để quản trị danh mục HAI Tailor.', {
        status: 401,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
          'WWW-Authenticate': 'Basic realm="HAI Tailor"',
        },
      });
    }

    const headers = new Headers(request.headers);
    headers.delete('oai-authenticated-user-email');
    headers.delete('oai-authenticated-user-id');
    if (canEdit) {
      headers.set('oai-authenticated-user-email', internalOwner);
      headers.set('oai-authenticated-user-id', 'vercel-admin');
    }

    try {
      const storage = await getStorage();
      const normalizedRequest = new Request(url, {
        method: request.method,
        headers,
        body: request.body,
        duplex: 'half',
      });
      if (isConsultationRoute(url.pathname)) {
        return await consultations(normalizedRequest, {
          db: adminEnabled ? storage.DB : undefined,
          authorized: canEdit,
          sendEmail: getConsultationEmail(process.env),
        });
      }
      return await worker.fetch(normalizedRequest, { ...storage, CATALOG_ADMIN_EMAIL: internalOwner });
    } catch {
      return Response.json({ error: 'Hiện chưa thể tải danh mục. Vui lòng thử lại.' }, {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
  },
};
