// Entry point for index.html: loads cv_data.json and renders every section.

import { h, icon, setChildren, $, safeUrl, avatarImage, initialsOf } from './dom.js';
import { loadCvData, onDraftChange, assetUrl, phoneHref, linkedinUrl, linkedinHandle, primaryCert } from './data.js';
import { initScrollSpy, openCertDialog, showPreviewBanner, loadErrorNotice, certTitle, EASE_OUT, reducedMotion } from './ui.js';

const external = { target: '_blank', rel: 'noopener' };

function render(data) {
  const p = data.profile;
  const name = p.name;
  const cert = primaryCert(p);
  const holder = [name, p.company].filter(Boolean).join(' · ');

  document.title = `${name} · ${p.title || p.subTitle || 'Hồ sơ ứng viên'}`;
  $('#railName').textContent = name;
  $('#heroName').textContent = name;
  // One sentence per line, so the slogan never breaks mid-phrase.
  setChildren($('#heroSlogan'), (p.headline || '').split(/(?<=[.!?])\s+/).filter(Boolean)
    .map((line) => h('span', { class: 'intro__line' }, line)));
  $('#heroRole').textContent = p.title || p.subTitle || '';
  const since = tenureSince(data.experiences || [], p.company);
  $('#heroFacts').textContent = [
    p.company && (since ? `${p.company} từ ${since}` : p.company),
    p.contact?.location,
  ].filter(Boolean).join(' · ');
  $('#heroSummary').textContent = p.summary || '';
  $('#footerName').textContent = name;
  $('#footerYear').textContent = String(new Date().getFullYear());

  renderRailRecord(p);
  renderHeroProof(cert, holder);
  renderReadout(p.metrics || []);
  renderProjects(data.projects || []);
  renderCapabilities(p.skills || []);
  renderExperience(data.experiences || []);
  renderCredentials(p, holder);
  renderContact(p.contact || {});
}

/** Earliest "mm/yyyy" in the periods of roles at the current company, e.g. "02/2025". */
function tenureSince(experiences, company) {
  const atCompany = experiences.filter((e) => !company || (e.company || '').includes(company));
  const dates = atCompany.flatMap((e) => [...(e.period || '').matchAll(/(?:\d{1,2}\/)?(\d{1,2})\/(\d{4})/g)])
    .map((m) => ({ month: Number(m[1]), year: Number(m[2]) }))
    .filter((d) => d.month >= 1 && d.month <= 12);
  if (!dates.length) return '';
  dates.sort((a, b) => a.year - b.year || a.month - b.month);
  return `${String(dates[0].month).padStart(2, '0')}/${dates[0].year}`;
}

function renderRailRecord(p) {
  const rows = [
    ['Hiện tại', p.title],
    ['Công ty', p.company],
    ['Khu vực', p.contact?.location],
  ].filter(([, v]) => v);
  setChildren($('#railRecord'),
    avatarImage(assetUrl(p.avatar), p.name, p.initials || initialsOf(p.name), 'rail__photo'),
    rows.length > 0 && h('dl', { class: 'rail__rows' },
      rows.map(([k, v]) => h('div', {}, h('dt', { class: 'label' }, k), h('dd', {}, v)))));
}

/** One line of proof under the actions: the personal certificate, opening the scan. */
function renderHeroProof(cert, holder) {
  const slot = $('#heroProof');
  slot.hidden = !cert;
  if (!cert) return;
  const img = safeUrl(assetUrl(cert.image));
  const thumb = img && h('img', { class: 'proof__thumb', src: img, alt: '', width: 40, height: 57, decoding: 'async' });
  setChildren(slot, h('button', {
    type: 'button',
    class: 'proof',
    onClick: () => openCertDialog(cert, holder, thumb),
  },
    thumb,
    h('span', { class: 'proof__text' },
      h('span', { class: 'label' }, 'Chứng chỉ cá nhân'),
      h('span', { class: 'proof__title' }, certTitle(cert)),
      h('span', { class: 'proof__meta' }, [cert.organization, cert.code].filter(Boolean).join(' · '))),
    icon('eye', { className: 'proof__icon' })));
}

function renderReadout(metrics) {
  const dl = $('#readout');
  dl.hidden = metrics.length === 0;
  setChildren(dl, metrics.map((m) => h('div', {}, h('dt', {}, m.label), h('dd', {}, m.number))));
}

// ---------- Projects: strip of cells (tabs), a sliding cobalt marker, one record panel ----------

let currentProject = -1; // -1 until first render picks the first featured project
let markerObserver;

/** A measured value from the project's own tags (one starting with a digit), else its lead system (first tag that is not the domain). Never invented. */
function projectFigure(proj) {
  const domain = (proj.domain || '').trim().toLowerCase();
  const tags = (proj.tags || []).map((t) => t.trim()).filter((t) => t && t.toLowerCase() !== domain);
  return tags.find((t) => /^\d/.test(t)) || tags[0] || '';
}

function renderProjects(projects) {
  const section = $('#projects');
  section.hidden = projects.length === 0;
  if (!projects.length) return;
  if (currentProject < 0 || currentProject >= projects.length) currentProject = Math.max(0, projects.findIndex((p) => p.featured));

  const strip = $('#projectStrip');
  const marker = strip.querySelector('.strip__marker');
  const count = $('#projectsCount');
  const cells = projects.map((proj, i) => h('button', {
    type: 'button',
    role: 'tab',
    class: 'cell',
    id: `project-tab-${i}`,
    'aria-controls': 'projectRecord',
    'aria-selected': String(i === currentProject),
    'aria-label': [proj.client, proj.domain].filter(Boolean).join(', '),
    tabindex: i === currentProject ? 0 : -1,
    onClick: () => select(i, false),
  },
    h('span', { class: 'cell__name' }, proj.client),
    projectFigure(proj) && h('span', { class: 'cell__figure' }, projectFigure(proj)),
    proj.domain && h('span', { class: 'cell__domain' }, proj.domain)));

  function placeMarker(animate) {
    const cell = cells[currentProject];
    if (!cell) return;
    marker.style.width = `${cell.offsetWidth}px`;
    marker.style.height = `${cell.offsetHeight}px`;
    const to = `translate(${cell.offsetLeft}px, ${cell.offsetTop}px)`;
    if (animate && !reducedMotion() && marker.dataset.at) {
      marker.animate([{ transform: marker.dataset.at }, { transform: to }], { duration: 320, easing: EASE_OUT });
    }
    marker.style.transform = to;
    marker.dataset.at = to;
    strip.classList.add('has-marker');
  }

  function select(i, focus) {
    if (i === currentProject) { if (focus) cells[i].focus(); return; }
    currentProject = i;
    cells.forEach((c, j) => {
      c.setAttribute('aria-selected', String(j === i));
      c.tabIndex = j === i ? 0 : -1;
    });
    if (focus) cells[i].focus();
    cells[i].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
    placeMarker(true);
    count.textContent = `${i + 1} / ${projects.length}`;
    swapRecord(projects[i], i);
  }

  strip.onkeydown = (e) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (e.key in keys) select((currentProject + keys[e.key] + projects.length) % projects.length, true);
    else if (e.key === 'Home') select(0, true);
    else if (e.key === 'End') select(projects.length - 1, true);
    else return;
    e.preventDefault();
  };

  setChildren(strip, marker, cells);
  // Phone: the right-edge fade hints "more cells"; drop it once the strip is scrolled to the end.
  strip.onscroll = () => strip.classList.toggle('at-end', strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4);
  count.textContent = `${currentProject + 1} / ${projects.length}`;
  fillRecord(projects[currentProject], currentProject);
  requestAnimationFrame(() => placeMarker(false));
  markerObserver?.disconnect();
  markerObserver = new ResizeObserver(() => placeMarker(false));
  markerObserver.observe(strip);
}

function fillRecord(proj, i) {
  const panel = $('#projectRecord');
  const logo = safeUrl(assetUrl(proj.logo));
  panel.setAttribute('aria-labelledby', `project-tab-${i}`);
  setChildren($('#projectRecordInner'),
    h('div', { class: 'record__main' },
      logo && h('img', { class: 'record__logo', src: logo, alt: '', loading: 'lazy' }),
      h('h3', { class: 'record__client' }, proj.client),
      proj.domain && h('p', { class: 'label record__domain' }, proj.domain),
      proj.description && h('p', { class: 'record__desc' }, proj.description)),
    (proj.tags || []).length > 0 && h('div', { class: 'record__side' },
      h('p', { class: 'label' }, 'Hệ thống và phạm vi'),
      h('ul', { class: 'record__tags' }, proj.tags.map((t) => h('li', { class: 'tag' }, t)))));
}

/** Swap the record content; the panel eases to its new height so the page below does not jump. */
function swapRecord(proj, i) {
  const panel = $('#projectRecord');
  const inner = $('#projectRecordInner');
  panel.getAnimations().forEach((a) => a.cancel());
  inner.getAnimations().forEach((a) => a.cancel());
  const from = panel.offsetHeight;
  fillRecord(proj, i);
  if (reducedMotion()) {
    inner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'linear' });
    return;
  }
  const to = panel.offsetHeight;
  if (from !== to) panel.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 300, easing: EASE_OUT });
  inner.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
    { duration: 260, delay: 60, easing: EASE_OUT, fill: 'backwards' });
}

// ---------- Other sections ----------

function renderCapabilities(skills) {
  $('#capabilities').hidden = skills.length === 0;
  setChildren($('#capabilityList'), skills.map((s) => h('li', { class: 'ledger__cell' },
    h('h3', { class: 'ledger__title' }, s.title),
    h('p', { class: 'ledger__desc' }, s.desc))));
}

function renderExperience(experiences) {
  $('#experience').hidden = experiences.length === 0;
  setChildren($('#experienceList'), experiences.map((exp) => h('li', { class: `log__row${exp.active ? ' is-current' : ''}` },
    h('p', { class: 'code log__period' }, exp.period || ''),
    h('div', {},
      h('h3', { class: 'log__role' }, exp.role),
      exp.company && h('p', { class: 'log__company' }, exp.company),
      (exp.duties || []).length > 0 && h('ul', { class: 'log__duties' }, exp.duties.map((d) => h('li', {}, d)))))));
}

function detailList(rows) {
  const filled = rows.filter(([, v]) => v);
  return filled.length > 0 && h('dl', { class: 'cred__details' },
    filled.map(([k, v]) => h('div', {}, h('dt', { class: 'label' }, k), h('dd', {}, v))));
}

function renderCredentials(p, holder) {
  const edu = p.education || {};
  const cards = (p.certifications || []).map((c) => {
    const pdf = safeUrl(assetUrl(c.pdf));
    const img = safeUrl(assetUrl(c.image));
    const thumb = img && h('img', { src: img, alt: '', loading: 'lazy', width: 88, height: 126 });
    const open = () => openCertDialog(c, holder, thumb);
    return h('article', { class: 'cred' },
      h('div', { class: 'cred__head' },
        thumb
          ? h('button', { type: 'button', class: 'cred__thumb', 'aria-label': `Phóng to ${certTitle(c)}`, onClick: open }, thumb)
          : h('span'),
        h('div', {}, h('h3', { class: 'cred__title' }, certTitle(c)), c.organization && h('p', { class: 'label cred__org' }, c.organization))),
      detailList([['Khóa đào tạo', c.course], ['Số chứng nhận', c.code], ['Thời gian', c.date]]),
      pdf && h('div', { class: 'cred__actions' },
        h('a', { class: 'btn btn--sm', href: pdf, ...external }, icon('external-link'), 'Mở bản PDF')));
  });
  if (edu.degree || edu.school) {
    cards.push(h('article', { class: 'cred' },
      h('div', {}, h('h3', { class: 'cred__title' }, edu.degree || 'Học vấn'), edu.school && h('p', { class: 'label cred__org' }, edu.school)),
      detailList([['Hệ đào tạo', edu.details], ['Ngoại ngữ', edu.english]])));
  }
  $('#credentials').hidden = cards.length === 0;
  setChildren($('#credentialList'), cards);
}

/** Fallback for browsers or embedded views that block the async Clipboard API. */
function legacyCopy(value) {
  const area = h('textarea', { readonly: true, 'aria-hidden': 'true', style: 'position:fixed;opacity:0;pointer-events:none' });
  area.value = value;
  document.body.append(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  area.remove();
  return ok;
}

/** Copies a value and confirms in place; the button returns to its label after a moment. */
function copyButton(value, what) {
  const label = h('span', {}, 'Chép');
  const glyph = h('span', { class: 'copy__glyph' }, icon('copy'));
  const btn = h('button', { type: 'button', class: 'btn btn--sm copy', 'aria-label': `Chép ${what}` }, glyph, label);
  let timer;
  btn.addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(value); } catch { ok = legacyCopy(value); }
    clearTimeout(timer);
    btn.classList.toggle('is-done', ok);
    label.textContent = ok ? 'Đã chép' : 'Không chép được';
    setChildren(glyph, icon(ok ? 'check' : 'alert'));
    $('#copyStatus').textContent = ok ? `Đã chép ${what}` : `Không chép được ${what}`;
    timer = setTimeout(() => { btn.classList.remove('is-done'); label.textContent = 'Chép'; setChildren(glyph, icon('copy')); }, 1800);
  });
  return btn;
}

function renderContact(contact) {
  const rows = [];
  if (contact.email) rows.push(['Email', h('a', { href: safeUrl(`mailto:${contact.email}`) }, contact.email), copyButton(contact.email, 'email')]);
  if (contact.phone) rows.push(['Điện thoại', h('a', { href: safeUrl(phoneHref(contact.phone)) }, contact.phone), copyButton(contact.phone.replace(/\s+/g, ''), 'số điện thoại')]);
  if (contact.linkedin) rows.push(['LinkedIn', h('a', { href: safeUrl(linkedinUrl(contact.linkedin)), ...external }, `linkedin.com/in/${linkedinHandle(contact.linkedin)}`)]);
  if (contact.location) rows.push(['Khu vực', contact.location]);
  setChildren($('#contactList'), rows.map(([k, v, action]) => h('div', {},
    h('dt', { class: 'label' }, k),
    h('dd', {}, h('span', { class: 'contacts__value' }, v), action))));
  const email = $('#ctaEmail');
  email.hidden = !contact.email;
  if (contact.email) email.href = `mailto:${contact.email}`;
}

// ---------- Phone top bar: out of the way while reading down, back on the way up ----------

function initAutoHideBar() {
  const bar = $('.rail');
  const phone = window.matchMedia('(max-width: 959px)');
  let lastY = window.scrollY;
  // A class toggle per scroll event is cheap; no rAF needed (and rAF can be deferred in background tabs).
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (Math.abs(y - lastY) < 4 && y > 160) return;
    bar.classList.toggle('is-hidden', phone.matches && y > 160 && y > lastY && !bar.contains(document.activeElement));
    lastY = y;
  }, { passive: true });
  bar.addEventListener('focusin', () => bar.classList.remove('is-hidden'));
}

async function load() {
  try {
    const result = await loadCvData();
    setChildren($('#loadStatus'));
    render(result.data);
    // Content renders after load, so the browser could not jump to #section yet.
    if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    if (result.source === 'draft') showPreviewBanner(result.savedAt);
    onDraftChange((data) => render(data));
  } catch (error) {
    console.error(error);
    setChildren($('#loadStatus'), loadErrorNotice(error, load));
  }
}

initScrollSpy($('#siteNav'));
initAutoHideBar();
load();
