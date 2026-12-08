const filters = document.querySelector('.filters');
const filterButtons = [...filters.querySelectorAll('button')];
const products = [...document.querySelectorAll('.product')];
const filterStatus = document.querySelector('#filter-status');

const availableCategories = new Set(products.map((product) => product.dataset.category));
for (const filter of filterButtons) {
  filter.hidden = filter.dataset.filter !== 'all' && !availableCategories.has(filter.dataset.filter);
}
filters.hidden = availableCategories.size < 2;
filters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-filter]');
  if (!button) return;

  for (const filter of filterButtons) {
    filter.setAttribute('aria-pressed', String(filter === button));
  }

  let visibleCount = 0;
  for (const product of products) {
    product.hidden = button.dataset.filter !== 'all' && product.dataset.category !== button.dataset.filter;
    if (!product.hidden) visibleCount += 1;
  }

  filterStatus.textContent = `Đang hiển thị ${visibleCount} mẫu.`;
});

const form = document.querySelector('#consult-form');
const fields = [...form.querySelectorAll('input, select, textarea')];
const phone = form.elements.namedItem('phone');
const customer = form.elements.namedItem('customer');
const service = form.elements.namedItem('service');
const productField = form.elements.namedItem('product');
const consultTitle = document.querySelector('#consult-title');
const submitButton = form.querySelector('button[type="submit"]');
const deleteButton = document.querySelector('#delete-request');
const status = document.querySelector('#form-status');
const draftKey = 'hai-tailor-consultation-v1';
let previousOption;
let pendingSubmission;

function restoreProduct(draft) {
  if (typeof draft.product !== 'string' || !draft.product) return;
  const match = [...productField.options].find((option) =>
    option.value === draft.product || option.dataset.legacyName === draft.product,
  );
  if (match) {
    productField.value = match.value;
    return;
  }

  const name = draft.productLabel || draft.product;
  previousOption = new Option(name, draft.product);
  productField.add(previousOption);
  productField.value = previousOption.value;
}

try {
  const draft = JSON.parse(localStorage.getItem(draftKey));
  if (draft && typeof draft === 'object') {
    pendingSubmission = draft.submission;
    for (const field of fields) {
      if (field !== productField && typeof draft[field.name] === 'string') field.value = draft[field.name];
    }
    restoreProduct(draft);
    deleteButton.hidden = false;
    status.textContent = 'Đã mở bản nháp lưu trên trình duyệt này.';
  }
} catch {
  status.textContent = 'Chưa thể mở bản nháp trên trình duyệt này.';
}

submitButton.disabled = false;

document.querySelectorAll('a[data-product], a[data-switch-service]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    if (link.dataset.product) productField.value = link.dataset.product;
    if (link.dataset.service) service.value = link.dataset.service;
    status.textContent = '';
    consultTitle.focus({ preventScroll: true });
  });
});

const detail = document.querySelector('#product-detail');
const detailTitle = document.querySelector('#product-detail-title');
const detailPhoto = document.querySelector('#product-detail-photo');
const detailDescription = document.querySelector('#product-detail-description');
const detailPrice = document.querySelector('#product-detail-price');
const detailViewport = document.querySelector('#product-detail-viewport');
const detailZoom = document.querySelector('#product-detail-zoom');
let detailProduct;

function setDetailZoom(zoomed) {
  detailViewport.classList.toggle('is-zoomed', zoomed);
  detailViewport.tabIndex = zoomed ? 0 : -1;
  detailZoom.setAttribute('aria-pressed', String(zoomed));
  detailZoom.textContent = zoomed ? 'Thu nhỏ ảnh' : 'Phóng to ảnh';
  detailViewport.scrollLeft = zoomed ? (detailViewport.scrollWidth - detailViewport.clientWidth) / 2 : 0;
  detailViewport.scrollTop = zoomed ? (detailViewport.scrollHeight - detailViewport.clientHeight) / 2 : 0;
}

for (const card of products) {
  const open = card.querySelector('.product-open');
  const image = open.querySelector('img');
  open.addEventListener('click', () => {
    detailProduct = card.querySelector('.product-cta');
    detailTitle.textContent = card.querySelector('h3').textContent;
    detailDescription.textContent = card.querySelector('.product-info > p:not(.product-price)')?.textContent ?? '';
    detailDescription.hidden = !detailDescription.textContent;
    detailPrice.textContent = card.querySelector('.product-price').textContent;
    detailPhoto.alt = image.alt;
    detailPhoto.src = image.currentSrc || image.src;
    setDetailZoom(false);
    detail.showModal();
    detail.scrollTop = 0;
  });
}

document.querySelector('#product-detail-close').addEventListener('click', () => detail.close());
detailZoom.addEventListener('click', () => setDetailZoom(!detailViewport.classList.contains('is-zoomed')));
document.querySelector('#product-detail-consult').addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  detail.close();
  productField.value = detailProduct.dataset.product;
  if (detailProduct.dataset.service) service.value = detailProduct.dataset.service;
  status.textContent = '';
  if (location.hash !== '#tu-van') history.pushState(null, '', '#tu-van');
  consultTitle.focus({ preventScroll: true });
  document.querySelector('#tu-van').scrollIntoView();
});

form.addEventListener('input', (event) => {
  if (event.target === customer || event.target === phone) event.target.setCustomValidity('');
  status.textContent = '';
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const draft = Object.fromEntries(fields.map((field) => [field.name, field.value.trim()]));
  if (draft.product) draft.productLabel = productField.selectedOptions[0].text;
  const digitCount = draft.phone.replace(/\D/g, '').length;
  const validPhone = /^\+?[\d().\s-]+$/.test(draft.phone) && digitCount >= 8 && digitCount <= 15;

  customer.setCustomValidity(draft.customer ? '' : 'Vui lòng nhập họ và tên.');
  phone.setCustomValidity(validPhone ? '' : 'Vui lòng nhập số điện thoại hợp lệ.');
  if (!form.reportValidity()) return;

  const payload = JSON.stringify(draft);
  if (pendingSubmission?.payload !== payload) {
    pendingSubmission = { id: crypto.randomUUID(), payload };
  }
  try {
    localStorage.setItem(draftKey, JSON.stringify({ ...draft, submission: pendingSubmission }));
    deleteButton.hidden = false;
  } catch {
    // The current form remains usable when local storage is unavailable.
  }

  submitButton.disabled = true;
  deleteButton.disabled = true;
  for (const field of fields) field.disabled = true;
  status.textContent = 'Đang gửi yêu cầu…';
  try {
    const response = await fetch('/api/consultations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...draft, id: pendingSubmission.id }),
    });
    const result = await response.json();
    if (!response.ok || !result.received) {
      if (response.status === 409) pendingSubmission = undefined;
      status.textContent = result.error || 'Chưa gửi được yêu cầu. Vui lòng thử lại.';
      return;
    }
    form.reset();
    previousOption?.remove();
    pendingSubmission = undefined;
    deleteButton.hidden = true;
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // The server has received the request even if local storage is unavailable.
    }
    status.textContent = 'HAI Tailor đã nhận yêu cầu. Cửa hàng sẽ liên hệ qua số điện thoại bạn đã nhập.';
  } catch {
    status.textContent = 'Chưa xác nhận được yêu cầu. Vui lòng bấm gửi lại.';
  } finally {
    submitButton.disabled = false;
    deleteButton.disabled = false;
    for (const field of fields) field.disabled = false;
  }
});

deleteButton.addEventListener('click', () => {
  try {
    localStorage.removeItem(draftKey);
    pendingSubmission = undefined;
    form.reset();
    previousOption?.remove();
    for (const field of fields) field.setCustomValidity('');
    deleteButton.hidden = true;
    service.focus({ preventScroll: true });
    status.textContent = 'Đã xóa bản nháp khỏi trình duyệt này.';
  } catch {
    status.textContent = 'Trình duyệt chưa cho phép xóa bản nháp.';
  }
});
