// UI behaviour shared by the public pages: certificate dialog, section
// scroll-spy, preview banner, and load-error message.

import { h, icon, setChildren, safeUrl } from './dom.js';
import { assetUrl } from './data.js';

// ---------------- Certificate dialog ----------------

let dialog;
let returnFocusTo = null;

function ensureDialog() {
  if (dialog) return dialog;
  dialog = h('dialog', { class: 'cert-dialog', 'aria-labelledby': 'certDialogTitle' });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    returnFocusTo?.focus?.();
    returnFocusTo = null;
  });
  document.body.append(dialog);
  return dialog;
}

export function certTitle(cert) {
  return cert.title || cert.name || 'Chứng chỉ';
}

/** Opens the certificate viewer. `holder` is the person's name shown in the metadata. */
export function openCertDialog(cert, holder = '') {
  if (!cert) return;
  const dlg = ensureDialog();
  returnFocusTo = document.activeElement;
  const pdf = safeUrl(assetUrl(cert.pdf));
  const img = safeUrl(assetUrl(cert.image));
  const closeBtn = h('button', { type: 'button', class: 'btn btn--icon', 'aria-label': 'Đóng', onClick: () => dlg.close() }, icon('x'));
  const meta = [
    ['Học viên', holder],
    ['Nội dung đào tạo', cert.course],
    ['Đơn vị cấp', cert.organization],
    ['Số chứng nhận', cert.code],
    ['Thời gian', cert.date],
  ].filter(([, v]) => v);

  setChildren(dlg, h('div', { class: 'cert-dialog__inner' },
    h('div', { class: 'cert-dialog__head' },
      h('div', {},
        h('h2', { class: 'cert-dialog__title', id: 'certDialogTitle' }, certTitle(cert)),
        cert.organization && h('p', { class: 'cert-dialog__sub label' }, cert.organization)),
      closeBtn),
    h('div', { class: 'cert-dialog__body' },
      img && h('img', { class: 'cert-dialog__img', src: img, alt: `${certTitle(cert)}, bản scan`, loading: 'lazy', decoding: 'async', width: 1000, height: 1429 }),
      h('div', { class: 'cert-dialog__side' },
        meta.length > 0 && h('dl', { class: 'cert-meta' },
          meta.map(([k, v]) => h('div', {}, h('dt', { class: 'label' }, k), h('dd', {}, v)))),
        pdf && h('div', { class: 'cert-dialog__actions' },
          h('a', { class: 'btn btn--sm', href: pdf, target: '_blank', rel: 'noopener' }, icon('external-link'), 'Mở PDF'),
          h('a', { class: 'btn btn--sm', href: pdf, download: '' }, icon('download'), 'Tải PDF'))))));

  dlg.showModal();
  closeBtn.focus();
}

// ---------------- Scroll-spy for in-page navigation ----------------

export function initScrollSpy(nav) {
  if (!nav || !('IntersectionObserver' in window)) return;
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const visible = new Set();
  const update = () => {
    const current = links.find((a) => visible.has(a.getAttribute('href').slice(1)));
    if (!current) return;
    links.forEach((a) => a.toggleAttribute('aria-current', a === current));
    if (nav.scrollWidth > nav.clientWidth) current.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
    update();
  }, { rootMargin: '-30% 0px -60% 0px' });
  links.forEach((a) => {
    const section = document.getElementById(a.getAttribute('href').slice(1));
    if (section) observer.observe(section);
  });
}

// ---------------- Status UI ----------------

export function showPreviewBanner(savedAt) {
  const when = savedAt ? new Date(savedAt).toLocaleString('vi-VN') : '';
  const url = new URL(location.href);
  url.searchParams.delete('preview');
  document.body.prepend(h('div', { class: 'preview-banner', role: 'status' },
    `Đang xem bản nháp chưa đăng${when ? ` (lưu lúc ${when})` : ''}. Khách truy cập không thấy bản này.`,
    h('a', { href: url.pathname + url.search + url.hash }, 'Xem bản đã đăng')));
}

export function loadErrorNotice(error) {
  return h('div', { class: 'notice notice--error', role: 'alert' },
    icon('alert'),
    h('div', {},
      h('strong', {}, 'Không tải được dữ liệu hồ sơ. '),
      'Vui lòng tải lại trang. ',
      h('span', { class: 'visually-hidden' }, String(error?.message || ''))));
}
