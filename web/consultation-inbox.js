const list = document.querySelector('#consultation-list');
const status = document.querySelector('#consultation-status');
const refresh = document.querySelector('#refresh-consultations');
const previous = document.querySelector('#previous-consultations');
const next = document.querySelector('#next-consultations');
const endpoint = '/api/admin/consultations';
const dateFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short',
});
let currentPage = 0;

function rowFor(item) {
  const row = document.createElement('li');
  const name = document.createElement('h3');
  const details = document.createElement('p');
  const notes = document.createElement('p');
  const notification = document.createElement('p');
  name.textContent = item.customer;
  details.textContent = [item.phone, item.service, item.product, dateFormat.format(Number(item.created_at))]
    .filter(Boolean).join(' · ');
  notes.textContent = item.notes;
  notes.className = 'consultation-notes';
  notes.hidden = !item.notes;
  notification.className = 'field-note';
  notification.textContent = item.email_sent ? 'Đã chuyển email' : 'Chưa chuyển email';
  row.append(name, details, notes, notification);
  if (!item.email_sent) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'button button-outline';
    retry.textContent = 'Gửi lại email';
    retry.addEventListener('click', async () => {
      retry.disabled = true;
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id }),
        });
        if (!response.ok || !(await response.json()).emailSent) throw new Error();
        notification.textContent = 'Đã chuyển email';
        retry.hidden = true;
      } catch {
        notification.textContent = 'Chưa gửi được email. Bạn có thể thử lại.';
      } finally {
        retry.disabled = false;
      }
    });
    row.append(retry);
  }
  return row;
}

async function load(page) {
  refresh.disabled = previous.disabled = next.disabled = true;
  try {
    const response = await fetch(`${endpoint}?page=${page}`);
    if (!response.ok) throw new Error();
    const { items, more } = await response.json();
    list.replaceChildren(...items.map(rowFor));
    currentPage = page;
    previous.hidden = page === 0;
    next.hidden = !more;
    status.textContent = items.length ? '' : 'Chưa có yêu cầu tư vấn.';
  } catch {
    status.textContent = 'Chưa tải được yêu cầu. Vui lòng thử lại.';
  } finally {
    refresh.disabled = previous.disabled = next.disabled = false;
  }
}

refresh.addEventListener('click', () => load(currentPage));
previous.addEventListener('click', () => load(currentPage - 1));
next.addEventListener('click', () => load(currentPage + 1));
load(0);
