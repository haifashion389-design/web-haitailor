const services = new Map([
  ['may-do', 'May theo số đo'],
  ['may-nhanh', 'May đo lấy nhanh 24h'],
  ['may-san', 'Mua đồ may sẵn'],
  ['dong-phuc', 'Đồng phục công sở'],
]);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const pageSize = 50;
const columns = 'id, customer, phone, service, product, notes, created_at, email_sent';

export const consultationTable = `CREATE TABLE IF NOT EXISTS consultations (
  id TEXT PRIMARY KEY,
  customer TEXT NOT NULL,
  phone TEXT NOT NULL,
  service TEXT NOT NULL,
  product TEXT NOT NULL,
  notes TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  email_sent INTEGER NOT NULL DEFAULT 0
)`;

export function isConsultationRoute(path) {
  return path === '/api/consultations' || path === '/api/admin/consultations';
}

class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function json(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

async function readInput(request) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) {
    throw new InputError('Vui lòng gửi yêu cầu từ website HAI Tailor.', 403);
  }
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json' || !request.body) {
    throw new InputError('Dữ liệu yêu cầu không hợp lệ.');
  }
  let size = 0;
  let text = '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        throw new InputError('Nội dung yêu cầu quá dài.', 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    const input = JSON.parse(text + decoder.decode());
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error();
    return input;
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('Dữ liệu yêu cầu không hợp lệ.');
  } finally {
    reader.releaseLock();
  }
}

function readField(input, key, max) {
  const value = typeof input[key] === 'string' ? input[key].trim() : '';
  if (value.length > max || value.includes('\0')) throw new InputError('Nội dung yêu cầu không hợp lệ.');
  return value;
}

function readSubmission(input) {
  const id = readField(input, 'id', 36);
  const customer = readField(input, 'customer', 100);
  const phone = readField(input, 'phone', 25);
  const service = services.get(readField(input, 'service', 30));
  const product = readField(input, 'productLabel', 100);
  const notes = readField(input, 'notes', 1000);
  if (!uuid.test(id) || !customer || !service || !/^\+?[\d().\s-]+$/.test(phone) || !/^\d{8,15}$/.test(phone.replace(/\D/g, ''))) {
    throw new InputError('Vui lòng kiểm tra dịch vụ, họ tên và số điện thoại.');
  }
  return { id, customer, phone, service, product, notes };
}

function findConsultation(db, id) {
  return db.prepare(`SELECT ${columns} FROM consultations WHERE id = ?`).bind(id).first();
}

async function notify(db, record, sendEmail) {
  if (record.email_sent) return true;
  if (!sendEmail) return false;
  try {
    await sendEmail(record);
    await db.prepare('UPDATE consultations SET email_sent = 1 WHERE id = ?').bind(record.id).run();
    return true;
  } catch {
    return false;
  }
}

export async function consultations(request, { db, authorized, sendEmail }) {
  const url = new URL(request.url);
  const admin = url.pathname === '/api/admin/consultations';
  if (admin && !authorized) return json({ error: 'Vui lòng đăng nhập trang quản trị.' }, 403);
  if (request.method !== 'POST' && !(admin && request.method === 'GET')) {
    return json({ error: 'Phương thức không được hỗ trợ.' }, 405);
  }
  if (!db) return json({ error: 'Hệ thống tiếp nhận chưa sẵn sàng. Vui lòng thử lại sau.' }, 503);

  try {
    if (request.method === 'GET') {
      const page = Number(url.searchParams.get('page') ?? '0');
      if (!Number.isSafeInteger(page) || page < 0 || page > 1_000_000) throw new InputError('Trang không hợp lệ.');
      const { results } = await db.prepare(`SELECT ${columns} FROM consultations
        ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`).bind(pageSize + 1, page * pageSize).all();
      return json({ items: results.slice(0, pageSize), more: results.length > pageSize });
    }

    const input = await readInput(request);
    if (admin) {
      if (typeof input.id !== 'string' || !uuid.test(input.id)) throw new InputError('Mã yêu cầu không hợp lệ.');
      const record = await findConsultation(db, input.id);
      if (!record) return json({ error: 'Không tìm thấy yêu cầu.' }, 404);
      return json({ emailSent: await notify(db, record, sendEmail) });
    }

    const entry = readSubmission(input);
    const saved = await db.prepare(`INSERT INTO consultations
      (id, customer, phone, service, product, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`)
      .bind(entry.id, entry.customer, entry.phone, entry.service, entry.product, entry.notes, Date.now()).run();
    const record = await findConsultation(db, entry.id);
    if (!record || Object.keys(entry).some((key) => entry[key] !== record[key])) {
      return json({ error: 'Mã gửi đã được dùng cho một yêu cầu khác. Vui lòng thử lại.' }, 409);
    }
    await notify(db, record, sendEmail);
    return json({ received: true }, saved.meta.changes === 1 ? 201 : 200);
  } catch (error) {
    if (error instanceof InputError) return json({ error: error.message }, error.status);
    return json({ error: 'Chưa thể xử lý yêu cầu. Vui lòng thử lại.' }, 503);
  }
}
