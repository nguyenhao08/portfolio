// UI behaviour shared by the public pages: certificate dialog, section
// scroll-spy, preview banner, load-error message, and motion helpers.

import { h, icon, setChildren, safeUrl } from './dom.js';
import { assetUrl } from './data.js';

// ---------------- Motion ----------------

/** Confident arrival: fast start, long settle. Used for every authored transition. */
export const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';

const reduceQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
/** Live check, so a change in the OS setting applies without reload. */
export function reducedMotion() {
  return Boolean(reduceQuery?.matches);
}

// ---------------- Certificate dialog ----------------

let dialog;
let returnFocusTo = null;
let closing = false;

function closeDialog() {
  if (!dialog?.open || closing) return;
  if (reducedMotion()) { dialog.close(); return; }
  closing = true;
  const fade = dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-in' });
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    closing = false;
    fade.cancel();
    dialog.close();
  };
  fade.onfinish = finish;
  // Safety net: a throttled timeline (background tab) must never leave the dialog stuck open.
  setTimeout(finish, 260);
}

function ensureDialog() {
  if (dialog) return dialog;
  dialog = h('dialog', { class: 'cert-dialog', 'aria-labelledby': 'certDialogTitle' });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) closeDialog(); });
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); closeDialog(); });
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

/**
 * Carries the thumbnail the visitor pressed into the dialog's full scan
 * ("this is that document, enlarged"). A fixed clone flies from the thumb's
 * box to the scan's box while the scan itself waits invisible underneath.
 */
function flyFromThumb(origin, target) {
  if (!origin || !target || reducedMotion()) return;
  const from = origin.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width || !to.width) return;
  const clone = h('img', { class: 'cert-dialog__flight', src: origin.currentSrc || origin.src, alt: '' });
  Object.assign(clone.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` });
  dialog.append(clone);
  target.style.opacity = '0';
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const flight = clone.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})` },
    { transform: 'none' },
  ], { duration: 460, easing: EASE_OUT });
  const land = () => { target.style.opacity = ''; clone.remove(); };
  flight.onfinish = land;
  flight.oncancel = land;
}

/** Opens the certificate viewer. `origin` is the thumbnail <img> that was pressed, if any. */
export function openCertDialog(cert, holder = '', origin = null) {
  if (!cert) return;
  const dlg = ensureDialog();
  returnFocusTo = document.activeElement;
  const pdf = safeUrl(assetUrl(cert.pdf));
  const img = safeUrl(assetUrl(cert.image));
  const closeBtn = h('button', { type: 'button', class: 'btn btn--icon', 'aria-label': 'Đóng', onClick: closeDialog }, icon('x'));
  const meta = [
    ['Học viên', holder],
    ['Nội dung đào tạo', cert.course],
    ['Đơn vị cấp', cert.organization],
    ['Số chứng nhận', cert.code],
    ['Thời gian', cert.date],
  ].filter(([, v]) => v);
  const scan = img && h('img', { class: 'cert-dialog__img', src: img, alt: `${certTitle(cert)}, bản scan`, decoding: 'async', width: 1000, height: 1429 });

  setChildren(dlg, h('div', { class: 'cert-dialog__inner' },
    h('div', { class: 'cert-dialog__head' },
      h('div', {},
        h('h2', { class: 'cert-dialog__title', id: 'certDialogTitle' }, certTitle(cert)),
        cert.organization && h('p', { class: 'cert-dialog__sub label' }, cert.organization)),
      closeBtn),
    h('div', { class: 'cert-dialog__body' },
      scan,
      h('div', { class: 'cert-dialog__side' },
        meta.length > 0 && h('dl', { class: 'cert-meta' },
          meta.map(([k, v]) => h('div', {}, h('dt', { class: 'label' }, k), h('dd', {}, v)))),
        pdf && h('div', { class: 'cert-dialog__actions' },
          h('a', { class: 'btn btn--sm', href: pdf, target: '_blank', rel: 'noopener' }, icon('external-link'), 'Mở PDF'),
          h('a', { class: 'btn btn--sm', href: pdf, download: '' }, icon('download'), 'Tải PDF'))))));

  dlg.showModal();
  closeBtn.focus();
  if (!reducedMotion()) dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'linear' });
  else dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'linear' });
  flyFromThumb(origin, scan);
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

/** Error notice; when `retry` is given it gets a "Thử lại" button that runs it. */
export function loadErrorNotice(error, retry) {
  return h('div', { class: 'notice notice--error', role: 'alert' },
    icon('alert'),
    h('div', {},
      h('strong', {}, 'Không tải được dữ liệu hồ sơ. '),
      'Kiểm tra kết nối rồi thử lại.',
      h('span', { class: 'visually-hidden' }, String(error?.message || ''))),
    retry && h('button', { type: 'button', class: 'btn btn--sm', onClick: retry }, icon('refresh'), 'Thử lại'));
}
