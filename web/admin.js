const endpoint = '/api/admin/catalog';
const priceFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const form = document.querySelector('#product-form');
const fields = form.elements;
const addButton = document.querySelector('#add-product');
const editorTitle = document.querySelector('#editor-title');
const inventory = document.querySelector('#inventory-list');
const preview = document.querySelector('#photo-preview');
const resetButton = document.querySelector('#reset-photo');
const saveStatus = document.querySelector('#save-status');
const loadStatus = document.querySelector('#load-status');
const products = new Map();
const categories = new Map();

let current;
let newProduct = false;
let saving = false;
let resetPhoto = false;
let photoUrl;

function showStatus(message, isError = false) {
  saveStatus.toggleAttribute('data-error', isError);
  saveStatus.textContent = message;
}

function renderInventory() {
  const items = [];
  for (const product of products.values()) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'inventory-item';
    button.dataset.product = product.id;
    button.setAttribute('aria-pressed', String(current?.id === product.id));

    const image = document.createElement('img');
    image.src = product.imageUrl;
    image.alt = '';
    image.width = image.height = 56;
    image.loading = 'lazy';

    const info = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = product.name;
    const category = document.createElement('span');
    category.className = 'muted';
    category.textContent = categories.get(product.category).label;
    info.append(name);
    if (category.textContent !== product.name) info.append(category);

    const price = document.createElement('span');
    price.className = 'inventory-price';
    price.textContent = product.price === null ? 'Chưa đặt giá' : priceFormatter.format(product.price);
    if (!product.visible) {
      const hidden = document.createElement('span');
      hidden.className = 'inventory-hidden';
      hidden.textContent = 'Đang ẩn';
      price.append(hidden);
    }
    button.append(image, info, price);
    item.append(button);
    items.push(item);
  }
  inventory.replaceChildren(...items);
  document.querySelector('#inventory-count').textContent = `${products.size} mẫu`;
}

function updatePhoto() {
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  const file = fields.photo.files[0];
  photoUrl = file ? URL.createObjectURL(file) : undefined;
  const savedPhoto = !resetPhoto && current.imageUrl?.startsWith('/mau-anh/') ? current.imageUrl : undefined;
  preview.src = photoUrl ?? savedPhoto ?? categories.get(fields.category.value).image;
  resetButton.hidden = !file && !savedPhoto;
}

function edit(product, focus = false) {
  current = product ?? {
    id: crypto.randomUUID(),
    revision: 0,
    name: '',
    category: categories.keys().next().value,
    price: null,
    description: '',
    visible: true,
  };
  newProduct = !product;
  resetPhoto = false;
  fields.name.value = current.name;
  fields.category.value = current.category;
  fields.price.value = current.price ?? '';
  fields.description.value = current.description;
  fields.visible.checked = current.visible;
  fields.photo.value = '';
  editorTitle.textContent = newProduct ? 'Thêm mẫu mới' : 'Chỉnh sửa mẫu';
  updatePhoto();
  renderInventory();
  showStatus('');
  if (focus) {
    editorTitle.focus({ preventScroll: true });
    editorTitle.scrollIntoView({ block: 'start' });
  }
}

async function preparePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15_000_000) {
    throw new Error('Vui lòng chọn ảnh JPG, PNG hoặc WebP dưới 15 MB.');
  }
  const image = new Image();
  image.src = photoUrl;
  try {
    await image.decode();
  } catch {
    throw new Error('Không đọc được ảnh. Hãy chọn tệp khác.');
  }
  const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d', { alpha: false });
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const jpeg = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.84));
  if (!jpeg || jpeg.size > 1_000_000) throw new Error('Ảnh sau khi nén vẫn quá lớn. Hãy chọn ảnh nhỏ hơn.');
  return jpeg;
}

addButton.addEventListener('click', () => {
  if (!saving) edit(undefined, true);
});

inventory.addEventListener('click', (event) => {
  const id = event.target.closest('[data-product]')?.dataset.product;
  if (id && !saving) edit(products.get(id), true);
});

fields.photo.addEventListener('change', updatePhoto);
fields.category.addEventListener('change', updatePhoto);
resetButton.addEventListener('click', () => {
  resetPhoto = true;
  fields.photo.value = '';
  updatePhoto();
});

form.addEventListener('input', () => showStatus(''));
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (saving) return;

  const data = new FormData(form);
  const file = fields.photo.files[0];
  data.delete('photo');
  data.set('id', current.id);
  data.set('revision', String(current.revision));
  data.set('visible', fields.visible.checked ? '1' : '0');
  data.set('resetPhoto', resetPhoto ? '1' : '0');

  saving = true;
  for (const field of fields) field.disabled = true;
  addButton.disabled = true;
  showStatus('Đang lưu…');
  try {
    if (file) data.set('photo', await preparePhoto(file), 'mau.jpg');
    const response = await fetch(endpoint, { method: 'POST', body: data });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    products.set(result.product.id, result.product);
    edit(result.product);
    showStatus(result.product.visible ? 'Đã lưu và hiển thị trên website.' : 'Đã lưu mẫu ở trạng thái ẩn.');
  } catch (error) {
    showStatus(error instanceof TypeError ? 'Chưa thể kết nối. Hãy thử lưu lại.' : error.message || 'Chưa thể lưu mẫu.', true);
  } finally {
    saving = false;
    for (const field of fields) field.disabled = false;
    addButton.disabled = false;
  }
});

async function loadCatalog() {
  try {
    const response = await fetch(endpoint);
    if (!response.ok) throw new Error('Không tải được danh sách mẫu.');
    const catalog = await response.json();
    for (const category of catalog.categories) {
      categories.set(category.id, category);
      fields.category.add(new Option(category.label, category.id));
    }
    for (const product of catalog.products) products.set(product.id, product);
    edit(products.values().next().value);
    document.querySelector('#admin-layout').hidden = false;
    addButton.disabled = false;
    loadStatus.hidden = true;
  } catch (error) {
    loadStatus.textContent = 'Chưa tải được danh sách mẫu. Vui lòng tải lại trang.';
  }
}

loadCatalog();
