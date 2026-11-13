// Small DOM helpers. Content from cv_data.json is always inserted as text
// (never through innerHTML), so data cannot inject markup or scripts.

const SVG_NS = 'http://www.w3.org/2000/svg';
const SPRITE = 'assets/icons.svg';

/** Icon names available in assets/icons.svg that make sense for capability cards. */
export const SKILL_ICONS = [
  'message-square', 'network', 'shield-check', 'briefcase', 'layers',
  'users', 'chart', 'award', 'target', 'building', 'code', 'file-text',
];

function appendChildren(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false || child === '') continue;
    el.append(child instanceof Node ? child : String(child));
  }
}

/**
 * h('a', { class: 'btn', href: '#x', onClick: fn }, 'Text', icon('x'))
 * - `class`, `text`, `dataset` are special; `on<Event>` adds a listener.
 * - `true` sets a boolean attribute, `null`/`undefined`/`false` skips it.
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'text') el.textContent = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) el.setAttribute(key, '');
    else el.setAttribute(key, String(value));
  }
  appendChildren(el, children);
  return el;
}

export function icon(name, { label, className = '' } = {}) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', `icon ${className}`.trim());
  svg.setAttribute('focusable', 'false');
  if (label) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
  } else {
    svg.setAttribute('aria-hidden', 'true');
  }
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `${SPRITE}#${name}`);
  svg.append(use);
  return svg;
}

export function setChildren(el, ...children) {
  el.replaceChildren();
  appendChildren(el, children);
}

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Returns the URL if it is relative or uses an allowed scheme, otherwise ''. */
export function safeUrl(url, schemes = ['http:', 'https:', 'mailto:', 'tel:', 'data:']) {
  if (!url) return '';
  const value = String(url).trim();
  try {
    const parsed = new URL(value, document.baseURI);
    if (parsed.origin === location.origin) return value;
    if (!schemes.includes(parsed.protocol)) return '';
    if (parsed.protocol === 'data:' && !/^data:image\//i.test(value)) return '';
    return value;
  } catch {
    return '';
  }
}

export function initialsOf(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/** <img> that swaps itself for an initials badge if the file fails to load. */
export function avatarImage(src, name, initials, className) {
  const fallback = () => h('span', { class: `${className} is-initials`, 'aria-hidden': 'true' }, initials || initialsOf(name));
  const url = safeUrl(src);
  if (!url) return fallback();
  const img = h('img', { class: className, src: url, alt: name ? `Ảnh đại diện ${name}` : '', width: 240, height: 240, decoding: 'async' });
  img.addEventListener('error', () => img.replaceWith(fallback()), { once: true });
  return img;
}
