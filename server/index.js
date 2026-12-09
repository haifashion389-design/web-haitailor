const categories = [
  { id: 'vest-nam', label: 'Veston nam', image: '/assets/vest-nam.webp' },
  { id: 'vest-nu', label: 'Veston nữ', image: '/assets/vest-nu.webp' },
  { id: 'so-mi', label: 'Sơ mi', image: '/assets/so-mi.webp' },
  { id: 'quan-tay', label: 'Quần tây', image: '/assets/quan-tay.webp' },
  { id: 'dong-phuc', label: 'Đồng phục công sở', image: '/assets/dong-phuc.webp' },
];

const starterProducts = [
  { id: 'vest-nu', name: 'Veston nữ', description: 'Dáng ôm nhẹ, dễ phối đồ.', imageAlt: 'Veston nữ dáng ôm nhẹ, màu nâu camel' },
  { id: 'so-mi', name: 'Sơ mi', description: 'Cổ Đức, tùy chọn tay dài hoặc tay ngắn.', imageAlt: 'Sơ mi trắng cổ Đức gấp gọn trên nền nâu' },
  {
    id: 'so-mi-trang-pc-usa-6131-1',
    category: 'so-mi',
    name: 'Sơ mi trắng PC USA 6131/1',
    description: 'Sơ mi trắng tay dài. Vải 65% polyester, 35% cotton, khổ 145–147 cm.',
    image: '/assets/so-mi-trang-pc-usa-6131-1.png',
    imageAlt: 'Sơ mi trắng tay dài PC USA 6131/1 với ảnh cận cổ áo, cổ tay và mẫu vải',
  },
  {
    id: 'so-mi-pc-usa-6130-2',
    category: 'so-mi',
    name: 'Sơ mi tím nhạt PC USA 6130/2',
    description: 'Sơ mi tay dài màu tím nhạt. Vải 65% polyester, 35% cotton, khổ 145–147 cm.',
    image: '/assets/so-mi-pc-usa-6130-2.jpg',
    imageAlt: 'Sơ mi tím nhạt PC USA 6130/2 với ảnh cận cổ áo, cổ tay và mẫu vải',
  },
  {
    id: 'so-mi-pc-usa-6107-1',
    category: 'so-mi',
    name: 'Sơ mi sọc xanh PC USA 6107/1',
    description: 'Sơ mi tay dài nền trắng sọc dọc xanh. Vải 65% polyester, 35% cotton, khổ 145–147 cm.',
    image: '/assets/so-mi-pc-usa-6107-1.jpg',
    imageAlt: 'Sơ mi sọc xanh PC USA 6107/1 với ảnh cận cổ áo, cổ tay và mẫu vải',
  },
  {
    id: 'so-mi-gracell-105-6',
    category: 'so-mi',
    name: 'Sơ mi xanh xám Gracell 105-6',
    description: 'Sơ mi tay dài màu xanh xám. Vải 45% polyester, 12% linen, 30% cotton, 11% bamboo, 2% spandex, khổ 145–147 cm.',
    image: '/assets/so-mi-gracell-105-6.jpg',
    imageAlt: 'Sơ mi xanh xám Gracell 105-6 với ảnh cận cổ áo, cổ tay và mẫu vải',
  },
  {
    id: 'so-mi-bms-9503-1',
    category: 'so-mi',
    name: 'Sơ mi caro xanh BMS 9503-1',
    description: 'Sơ mi tay dài nền sáng kẻ caro xanh. Vải 46% bamboo, 50% microfiber, 4% spandex, khổ 57–58 inch.',
    image: '/assets/so-mi-bms-9503-1.jpg',
    imageAlt: 'Sơ mi caro xanh BMS 9503-1 với ảnh cận cổ áo, cổ tay và mẫu vải',
  },
  {
    id: 'so-mi-c150-3',
    category: 'so-mi',
    name: 'Sơ mi trắng cotton C150-3',
    description: 'Sơ mi trắng tay dài, vải dệt nổi 100% cotton, khổ 57–58 inch.',
    image: '/assets/so-mi-c150-3.jpg',
    imageAlt: 'Sơ mi trắng cotton C150-3 với ảnh cận cổ áo, cổ tay và bề mặt vải',
  },
  { id: 'quan-tay', name: 'Quần tây', description: 'Ống đứng, ly trước gọn gàng.', imageAlt: 'Quần tây xám than có ly trước, ống đứng' },
  { id: 'dong-phuc', name: 'Đồng phục công sở', description: 'Veston và sơ mi cho đội ngũ.', imageAlt: 'Đồng phục công sở nam nữ gồm veston xanh navy và sơ mi trắng' },
].map((product) => ({
  ...product,
  category: product.category ?? product.id,
  price: null,
  visible: 1,
  image_key: null,
  revision: 0,
  created_at: 0,
}));

const starterById = new Map(starterProducts.map((product) => [product.id, product]));
// Older databases may still contain these removed catalog entries.
const removedProductIds = new Set(['vest-nam', '7453650d-0946-493c-ae46-220ad4215f96']);
const categoryById = new Map(categories.map((category) => [category.id, category]));
const priceFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const imageLimit = 1_000_000;

class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function response(body, contentType, status = 200, headers = {}) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      ...headers,
    },
  });
}

function json(data, status = 200) {
  return response(JSON.stringify(data), 'application/json; charset=utf-8', status);
}

function assetResponse(asset) {
  const body = asset.binary ? Uint8Array.from(atob(asset.content), (char) => char.charCodeAt(0)) : asset.content;
  return response(body, asset.mime, 200, { 'Cache-Control': 'private, max-age=300' });
}

function isAdmin(request, env) {
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  const owner = env.CATALOG_ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(owner && email === owner && request.headers.get('oai-authenticated-user-id'));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function defaultImageUrl(product) {
  return starterById.get(product.id)?.image ?? categoryById.get(product.category).image;
}

function imageUrl(product) {
  return product.image_key
    ? `/mau-anh/${product.id}?v=${product.revision}`
    : defaultImageUrl(product);
}

async function allProducts(db) {
  const { results } = await db.prepare('SELECT * FROM catalog ORDER BY created_at, id').all();
  const products = new Map(starterById);
  for (const row of results) {
    if (!removedProductIds.has(row.id)) products.set(row.id, row);
  }
  return [...products.values()];
}

async function getProduct(db, id) {
  return await db.prepare('SELECT * FROM catalog WHERE id = ?').bind(id).first() ?? starterById.get(id);
}

function renderCard(product) {
  const label = escapeHtml(product.name);
  const price = product.price === null ? 'Liên hệ báo giá' : priceFormatter.format(product.price);
  const imageAlt = escapeHtml(product.imageAlt ?? product.name);
  const image = imageUrl(product);
  const fitImage = image === starterById.get(product.id)?.image ? ' class="product-photo-contain"' : '';
  const shortcut = product.category === 'dong-phuc' ? ' data-service="dong-phuc"' : '';
  return `<article class="product" data-category="${product.category}">
    <button class="product-open" type="button" aria-haspopup="dialog" aria-label="Xem chi tiết mẫu ${label}">
      <img src="${image}" alt="${imageAlt}" width="500" height="500" loading="lazy"${fitImage}>
    </button>
    <div class="product-info"><h3>${label}</h3>${product.description ? `<p>${escapeHtml(product.description)}</p>` : ''}
      <p class="product-price">${price}</p>
      <a href="#tu-van" class="product-cta" data-product="${product.id}"${shortcut}>Tư vấn mẫu này<span class="sr-only"> ${label}</span></a>
    </div>
  </article>`;
}

function renderOption(product) {
  const previousName = starterById.get(product.id)?.name;
  const legacy = previousName ? ` data-legacy-name="${escapeHtml(previousName)}"` : '';
  return `<option value="${product.id}"${legacy}>${escapeHtml(product.name)}</option>`;
}

async function storefront(request, env) {
  const products = (await allProducts(env.DB)).filter((product) => product.visible);
  const cards = products.length ? products.map(renderCard).join('\n') : '<p class="catalog-empty">Hiện chưa có mẫu hiển thị. Bạn vẫn có thể chọn dịch vụ để tư vấn.</p>';
  const page = assets['/index.html'].content
    .replace('<!-- catalog-cards -->', () => cards)
    .replace('<!-- catalog-options -->', () => products.map(renderOption).join('\n'))
    .replace('<!-- catalog-admin-link -->', isAdmin(request, env) ? '<a class="footer-admin" href="/admin">Quản trị mẫu và giá</a>' : '');
  return response(page, 'text/html; charset=utf-8');
}

function adminFields(product) {
  return {
    id: product.id,
    category: product.category,
    name: product.name,
    description: product.description,
    price: product.price,
    visible: Boolean(product.visible),
    imageUrl: imageUrl(product),
    revision: product.revision,
  };
}

async function saveProduct(request, env) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) {
    throw new RequestError('Vui lòng lưu mẫu từ trang quản trị.', 403);
  }
  if (!request.headers.get('Content-Type')?.startsWith('multipart/form-data;')) {
    throw new RequestError('Dữ liệu mẫu không hợp lệ.');
  }
  if (Number(request.headers.get('Content-Length')) > imageLimit + 20_000) {
    throw new RequestError('Ảnh vượt quá dung lượng cho phép.', 413);
  }

  let data;
  try {
    data = await request.formData();
  } catch {
    throw new RequestError('Không đọc được thông tin mẫu.');
  }

  const string = (key) => typeof data.get(key) === 'string' ? data.get(key).trim() : '';
  const id = string('id');
  const revisionText = string('revision');
  const revision = Number(revisionText);
  const name = string('name');
  const description = string('description');
  const category = string('category');
  const priceText = string('price');
  const price = priceText ? Number(priceText) : null;
  const visibleText = string('visible');
  const visible = visibleText === '1' ? 1 : 0;
  const photo = data.get('photo');
  const resetPhoto = string('resetPhoto') === '1';

  if (removedProductIds.has(id) || (!starterById.has(id) && !uuidPattern.test(id)) || !/^\d{1,9}$/.test(revisionText)) {
    throw new RequestError('Mẫu cần sửa không hợp lệ.');
  }
  if (!name || name.length > 80 || description.length > 320 || !categoryById.has(category)) {
    throw new RequestError('Vui lòng nhập tên, mô tả và nhóm mẫu hợp lệ.');
  }
  if (priceText && !/^\d{1,9}$/.test(priceText)) {
    throw new RequestError('Giá phải là số nguyên từ 0 đến 999.999.999 đ.');
  }
  if (visibleText !== '1' && visibleText !== '0') {
    throw new RequestError('Vui lòng chọn trạng thái hiển thị.');
  }

  const previous = await getProduct(env.DB, id);
  if (revision !== (previous?.revision ?? 0)) {
    throw new RequestError('Mẫu đã thay đổi. Hãy tải lại trang rồi sửa tiếp.', 409);
  }

  let uploaded = null;
  let imageKey = resetPhoto ? null : previous?.image_key ?? null;
  if (photo && typeof photo !== 'string' && photo.size) {
    if (photo.type !== 'image/jpeg' || photo.size > imageLimit) {
      throw new RequestError('Vui lòng chọn ảnh JPEG dưới 1 MB.');
    }
    const header = new Uint8Array(await photo.slice(0, 3).arrayBuffer());
    if (header[0] !== 255 || header[1] !== 216 || header[2] !== 255) {
      throw new RequestError('Tệp ảnh không phải JPEG hợp lệ.');
    }
    uploaded = `catalog/${crypto.randomUUID()}.jpg`;
    await env.BUCKET.put(uploaded, photo.stream(), { httpMetadata: { contentType: 'image/jpeg' } });
    imageKey = uploaded;
  }

  const product = {
    id, category, name, description, price, visible, image_key: imageKey,
    revision: revision + 1,
    created_at: previous?.created_at ?? Date.now(),
  };

  try {
    const result = await env.DB.prepare(`INSERT INTO catalog
      (id, category, name, description, price, visible, image_key, revision, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET category = excluded.category, name = excluded.name,
        description = excluded.description, price = excluded.price, visible = excluded.visible,
        image_key = excluded.image_key, revision = excluded.revision
      WHERE catalog.revision = ?`).bind(
      product.id, product.category, product.name, product.description, product.price, product.visible,
      product.image_key, product.revision, product.created_at, revision,
    ).run();
    if (result.meta.changes !== 1) {
      throw new RequestError('Mẫu đã thay đổi. Hãy tải lại trang rồi sửa tiếp.', 409);
    }
  } catch (error) {
    if (uploaded && error instanceof RequestError) await discardImage(env.BUCKET, uploaded);
    throw error;
  }

  if (previous?.image_key && previous.image_key !== imageKey) await discardImage(env.BUCKET, previous.image_key);
  return json({ product: adminFields(product) }, previous ? 200 : 201);
}

async function discardImage(bucket, key) {
  try {
    await bucket.delete(key);
  } catch {
    console.warn('Unable to remove unused catalog image.');
  }
}

async function catalogImage(request, env, id) {
  if (removedProductIds.has(id) || (!starterById.has(id) && !uuidPattern.test(id))) {
    return json({ error: 'Không tìm thấy ảnh.' }, 404);
  }
  const product = await getProduct(env.DB, id);
  if (!product || (!product.visible && !isAdmin(request, env))) return json({ error: 'Không tìm thấy ảnh.' }, 404);
  if (product.image_key) {
    const photo = await env.BUCKET.get(product.image_key);
    if (photo) return response(photo.body, 'image/jpeg');
  }
  return assetResponse(assets[defaultImageUrl(product)]);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const canEdit = isAdmin(request, env);

    try {
      if (pathname === '/admin' || pathname === '/admin/' || pathname === '/admin.html') {
        if (!canEdit) return response('Chỉ tài khoản chủ website được mở trang quản trị HAI Tailor.', 'text/plain; charset=utf-8', 403);
        if (request.method === 'GET') {
          return response(assets['/admin.html'].content, 'text/html; charset=utf-8', 200, {
            'Content-Security-Policy': "default-src 'self'; img-src 'self' blob:; object-src 'none'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'",
          });
        }
      }

      if (pathname === '/api/admin/catalog') {
        if (!canEdit) return json({ error: 'Chỉ tài khoản chủ website được quản trị danh mục.' }, 403);
        if (request.method === 'GET') {
          return json({ products: (await allProducts(env.DB)).map(adminFields), categories });
        }
        if (request.method === 'POST') return await saveProduct(request, env);
        return json({ error: 'Phương thức không hỗ trợ.' }, 405);
      }

      if (request.method === 'GET' || request.method === 'HEAD') {
        if (pathname === '/' || pathname === '/index.html') return await storefront(request, env);
        if (pathname.startsWith('/mau-anh/')) return await catalogImage(request, env, pathname.slice(9));
        const asset = Object.hasOwn(assets, pathname) ? assets[pathname] : null;
        if (asset && !asset.mime.startsWith('text/html') && (canEdit || !pathname.startsWith('/admin.'))) {
          return assetResponse(asset);
        }
      }

      return response('Không tìm thấy trang.', 'text/plain; charset=utf-8', 404);
    } catch (error) {
      if (error instanceof RequestError) return json({ error: error.message }, error.status);
      console.error('Catalog request failed.', error instanceof Error ? error.message : 'unknown failure');
      return json({ error: 'Hiện chưa thể tải hoặc lưu mẫu. Vui lòng thử lại.' }, 503);
    }
  },
};
