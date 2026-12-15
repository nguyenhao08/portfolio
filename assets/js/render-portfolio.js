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

// ---------- Projects: 2-column master-detail (scrollable sidebar + detail panel) ----------

let currentProject = -1;
let sidebarResizeObserver;

function extractProjectMetrics(tags = [], subtitle = '') {
  const domain = subtitle.trim().toLowerCase();
  return tags
    .map((t) => t.trim())
    .filter((t) => t && t.toLowerCase() !== domain && /^(?:\d|>)/.test(t));
}

function normalizeProjects(projects) {
  return (projects || []).map((proj, idx) => {
    const id = String(proj.id || idx + 1);
    const name = proj.name || proj.client || '';
    const subtitle = proj.subtitle || proj.domain || '';
    const summary = proj.summary || proj.description || '';
    const tags = Array.isArray(proj.tags) ? proj.tags : [];
    const metrics = Array.isArray(proj.metrics) && proj.metrics.length
      ? proj.metrics
      : extractProjectMetrics(tags, subtitle);
    return { id, name, logo: proj.logo || '', subtitle, summary, tags, metrics };
  });
}

function projectMonogram(name = '') {
  const paren = name.match(/\(([A-Z0-9]{2,4})\)/);
  if (paren) return paren[1];
  const words = name.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 'PR';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function projectLogoNode(proj, className) {
  const fallback = () => h('span', { class: `${className} is-monogram`, 'aria-hidden': 'true' }, projectMonogram(proj.name));
  const url = safeUrl(assetUrl(proj.logo));
  if (!url) return fallback();
  const img = h('img', { src: url, alt: `Logo ${proj.name}`, loading: 'lazy', decoding: 'async' });
  const box = h('span', { class: className }, img);
  img.addEventListener('error', () => {
    box.classList.add('is-monogram');
    setChildren(box, projectMonogram(proj.name));
  }, { once: true });
  return box;
}

function projectIndexFromHash(list) {
  const match = decodeURIComponent(location.hash || '').match(/^#projects\/(.+)$/);
  if (!match) return -1;
  const target = match[1].trim().toLowerCase();
  return list.findIndex((p) => p.id.toLowerCase() === target);
}

const desktopProjectsQuery = window.matchMedia('(min-width: 1024px)');

function updateSidebarFades(sidebar) {
  const isDesktop = desktopProjectsQuery.matches;
  sidebar.setAttribute('aria-orientation', isDesktop ? 'vertical' : 'horizontal');
  if (isDesktop) {
    sidebar.classList.remove('has-fade-right');
    sidebar.classList.toggle('has-fade-top', sidebar.scrollTop > 4);
    sidebar.classList.toggle('has-fade-bottom', sidebar.scrollTop + sidebar.clientHeight < sidebar.scrollHeight - 4);
  } else {
    sidebar.classList.remove('has-fade-top', 'has-fade-bottom');
    sidebar.classList.toggle('has-fade-right', sidebar.scrollLeft + sidebar.clientWidth < sidebar.scrollWidth - 4);
  }
}

function scrollTabIntoSidebar(sidebar, tab) {
  if (!sidebar || !tab) return;
  const behavior = reducedMotion() ? 'auto' : 'smooth';
  if (desktopProjectsQuery.matches) {
    const top = tab.offsetTop;
    const bottom = top + tab.offsetHeight;
    if (top < sidebar.scrollTop) {
      sidebar.scrollTo({ top, behavior });
    } else if (bottom > sidebar.scrollTop + sidebar.clientHeight) {
      sidebar.scrollTo({ top: bottom - sidebar.clientHeight, behavior });
    }
  } else {
    const left = tab.offsetLeft;
    const right = left + tab.offsetWidth;
    if (left < sidebar.scrollLeft) {
      sidebar.scrollTo({ left, behavior });
    } else if (right > sidebar.scrollLeft + sidebar.clientWidth) {
      sidebar.scrollTo({ left: right - sidebar.clientWidth, behavior });
    }
  }
}

function renderProjects(rawProjects) {
  const section = $('#projects');
  const projects = normalizeProjects(rawProjects);
  section.hidden = projects.length === 0;
  if (!projects.length) return;

  const hashIdx = projectIndexFromHash(projects);
  if (hashIdx >= 0) currentProject = hashIdx;
  else if (currentProject < 0 || currentProject >= projects.length) currentProject = 0;

  const sidebar = $('#projectStrip');
  const count = $('#projectsCount');
  const tabs = projects.map((proj, i) => h('button', {
    type: 'button',
    role: 'tab',
    class: 'proj-tab',
    id: `project-tab-${i}`,
    'aria-controls': 'projectRecord',
    'aria-selected': String(i === currentProject),
    'aria-label': [proj.name, proj.subtitle].filter(Boolean).join(', '),
    tabindex: i === currentProject ? 0 : -1,
    onClick: () => select(i, false),
  },
    projectLogoNode(proj, 'proj-logo-box'),
    h('span', { class: 'proj-tab__text' },
      h('span', { class: 'proj-tab__name' }, proj.name),
      proj.subtitle && h('span', { class: 'proj-tab__sub' }, proj.subtitle))));

  function select(i, focus, updateHash = true) {
    if (i < 0 || i >= projects.length) return;
    if (i === currentProject) { if (focus) tabs[i].focus(); return; }
    currentProject = i;
    tabs.forEach((tab, j) => {
      tab.setAttribute('aria-selected', String(j === i));
      tab.tabIndex = j === i ? 0 : -1;
    });
    if (focus) tabs[i].focus();
    scrollTabIntoSidebar(sidebar, tabs[i]);
    count.textContent = `${i + 1} / ${projects.length}`;
    if (updateHash && location.hash !== `#projects/${projects[i].id}`) {
      history.replaceState(null, '', `#projects/${projects[i].id}`);
    }
    swapRecord(projects[i], i);
  }

  sidebar.onkeydown = (e) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (e.key in keys) select((currentProject + keys[e.key] + projects.length) % projects.length, true);
    else if (e.key === 'Home') select(0, true);
    else if (e.key === 'End') select(projects.length - 1, true);
    else return;
    e.preventDefault();
  };

  setChildren(sidebar, tabs);
  sidebar.onscroll = () => updateSidebarFades(sidebar);
  sidebarResizeObserver?.disconnect();
  sidebarResizeObserver = new ResizeObserver(() => updateSidebarFades(sidebar));
  sidebarResizeObserver.observe(sidebar);

  window.onhashchange = () => {
    const idx = projectIndexFromHash(projects);
    if (idx >= 0) {
      select(idx, false, false);
      section.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  };

  count.textContent = `${currentProject + 1} / ${projects.length}`;
  fillRecord(projects[currentProject], currentProject);
  requestAnimationFrame(() => {
    updateSidebarFades(sidebar);
    if (hashIdx >= 0) scrollTabIntoSidebar(sidebar, tabs[currentProject]);
  });
}

function fillRecord(proj, i) {
  const panel = $('#projectRecord');
  panel.setAttribute('aria-labelledby', `project-tab-${i}`);
  setChildren($('#projectRecordInner'),
    h('div', { class: 'record__head' },
      projectLogoNode(proj, 'record__logo-frame'),
      h('div', { class: 'record__titles' },
        h('h3', { class: 'record__client' }, proj.name),
        proj.subtitle && h('p', { class: 'label record__domain' }, proj.subtitle))),
    proj.metrics.length > 0 && h('div', { class: 'record__metrics' },
      proj.metrics.map((m) => h('span', { class: 'record__metric' }, m))),
    proj.summary && h('p', { class: 'record__desc' }, proj.summary),
    proj.tags.length > 0 && h('div', { class: 'record__side' },
      h('p', { class: 'label' }, 'Hệ thống và phạm vi'),
      h('ul', { class: 'record__tags' }, proj.tags.map((t) => h('li', { class: 'tag' }, t)))));
}

/** Swap the detail content immediately with a short 150ms fade (disabled under reduced motion). */
function swapRecord(proj, i) {
  const inner = $('#projectRecordInner');
  inner.getAnimations().forEach((a) => a.cancel());
  fillRecord(proj, i);
  if (!reducedMotion()) {
    inner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: EASE_OUT });
  }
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
    if (location.hash.length > 1) {
      const targetId = decodeURIComponent(location.hash.slice(1)).split('/')[0];
      document.getElementById(targetId)?.scrollIntoView();
    }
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
