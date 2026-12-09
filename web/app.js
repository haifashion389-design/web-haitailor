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

const consultTitle = document.querySelector('#consult-title');
const consultMessage = document.querySelector('#consult-message');
const consultCopy = document.querySelector('#consult-copy');
const consultStatus = document.querySelector('#consult-status');

function showConsultation(topic) {
  consultMessage.textContent = topic ? `Chào HAI Tailor, tôi muốn được tư vấn về ${topic}.` : '';
  consultMessage.hidden = !topic;
  consultCopy.hidden = !topic || !navigator.clipboard;
  consultStatus.textContent = '';
  consultTitle.focus({ preventScroll: true });
}

for (const link of document.querySelectorAll('a[href="#tu-van"]:not(#product-detail-consult)')) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const productName = link.closest('.product')?.querySelector('h3').textContent;
    showConsultation(productName || link.dataset.consultService);
  });
}

consultCopy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(consultMessage.textContent);
    consultStatus.textContent = 'Đã sao chép. Bạn có thể dán tin nhắn vào Zalo.';
  } catch {
    consultStatus.textContent = 'Bạn có thể bôi đen nội dung trên để sao chép.';
  }
});

const detail = document.querySelector('#product-detail');
const detailTitle = document.querySelector('#product-detail-title');
const detailPhoto = document.querySelector('#product-detail-photo');
const detailDescription = document.querySelector('#product-detail-description');
const detailPrice = document.querySelector('#product-detail-price');
const detailViewport = document.querySelector('#product-detail-viewport');
const detailZoom = document.querySelector('#product-detail-zoom');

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
  showConsultation(detailTitle.textContent);
  if (location.hash !== '#tu-van') history.pushState(null, '', '#tu-van');
  document.querySelector('#tu-van').scrollIntoView();
});
