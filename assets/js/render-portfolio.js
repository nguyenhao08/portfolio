// Entry point for index.html: Editorial Portfolio + EN/VI i18n + Master-Detail Projects.

import { h, icon, setChildren, $, $$, safeUrl, initialsOf } from './dom.js';
import { loadCvData, onDraftChange, assetUrl, phoneHref, linkedinUrl, linkedinHandle, primaryCert } from './data.js';
import { openCertDialog, showPreviewBanner, loadErrorNotice, certTitle, EASE_OUT, reducedMotion } from './ui.js';
import { detectInitialLang, saveLang, loadMessages, applyDocumentMeta, localizeCvData } from './i18n.js';

const external = { target: '_blank', rel: 'noopener' };
const GITHUB_URL = 'https://github.com/nguyenhao08';

let currentLang = detectInitialLang();
let currentMessages = null;
let rawCvData = null;

let activeFilter = 'all';
let selectedProjectId = null;
let sidebarResizeObserver = null;
let hasCountedMetrics = false;
let metricsObserver = null;
let revealObserver = null;

// ---------------- Toast & Clipboard ----------------

function showToast(message) {
  const slot = $('#toastSlot');
  if (!slot) return;
  const el = h('div', { class: 'toast' }, message);
  setChildren(slot, el);
  setTimeout(() => { if (el.parentNode) el.remove(); }, 2600);
}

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

async function copyToClipboard(value) {
  const msg = currentMessages?.footer || {};
  let ok = true;
  try { await navigator.clipboard.writeText(value); } catch { ok = legacyCopy(value); }
  showToast(ok ? (msg.copiedToast || 'Đã sao chép') : (msg.copyFailedToast || 'Không sao chép được'));
}

// ---------------- Chrome, i18n & Navigation ----------------

function updateStaticCopy(msg) {
  if (!msg) return;
  $('#skipLink').textContent = msg.nav.skip;
  $('#siteNav').setAttribute('aria-label', msg.nav.mainLabel);
  $('#mobileMenu').setAttribute('aria-label', msg.nav.menuTitle);
  $('#menuToggle').setAttribute('aria-label', msg.nav.openMenu);
  $('#menuClose').setAttribute('aria-label', msg.nav.closeMenu);
  $$('[data-lang-group]').forEach((g) => g.setAttribute('aria-label', msg.nav.langLabel));

  const navMap = {
    overview: msg.nav.overview,
    projects: msg.nav.projects,
    capabilities: msg.nav.capabilities,
    experience: msg.nav.experience,
    credentials: msg.nav.credentials,
  };
  Object.entries(navMap).forEach(([key, text]) => {
    $$(`[data-nav="${key}"]`).forEach((a) => { a.textContent = text; });
  });
  $$('[data-i18n="nav.downloadCv"]').forEach((el) => { el.textContent = msg.nav.downloadCv; });
  $$('[data-i18n="nav.contact"]').forEach((el) => { el.textContent = msg.nav.contact; });
  $$('.lang-btn[data-lang]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === currentLang));
  });

  $('#heroEyebrow').textContent = msg.hero.eyebrow;
  $('#ctaContact').textContent = msg.hero.ctaContact;
  $('#heroCvLabel').textContent = msg.hero.ctaCv;
  $('#readout').setAttribute('aria-label', msg.hero.metricsLabel);

  $('#whatEyebrow').textContent = msg.whatIDo.eyebrow;
  $('#whatTitle').textContent = msg.whatIDo.title;

  $('#workEyebrow').textContent = msg.sections.work.eyebrow;
  $('#projectsTitle').textContent = msg.sections.work.title;
  $('#projectFilters').setAttribute('aria-label', msg.sections.work.filterLabel);
  $('#projectStrip').setAttribute('aria-label', msg.sections.work.listLabel);

  $('#capabilitiesEyebrow').textContent = msg.sections.capabilities.eyebrow;
  $('#capabilitiesTitle').textContent = msg.sections.capabilities.title;

  $('#experienceEyebrow').textContent = msg.sections.experience.eyebrow;
  $('#experienceTitle').textContent = msg.sections.experience.title;

  $('#credentialsEyebrow').textContent = msg.sections.credentials.eyebrow;
  $('#credentialsTitle').textContent = msg.sections.credentials.title;

  $('#footerTalkTitle').textContent = msg.footer.talkTitle;
  $('#footerTalkDesc').textContent = msg.footer.talkDesc;
  $('#ctaEmailLabel').textContent = msg.footer.sendEmail;
  $('#btnCopyEmailLabel').textContent = msg.footer.copyEmail;
  $('#footerCvLabel').textContent = msg.footer.downloadCv;
  $('#footerInfoTitle').textContent = msg.footer.infoTitle;
  $('#footerSocials').setAttribute('aria-label', msg.footer.socialsLabel);
  $('#footerWebCvLink').textContent = msg.footer.viewWebCv;
  $('#backToTopLabel').textContent = msg.footer.backToTop;
}

// ---------------- Hero & Metrics Count-Up ----------------

function tenureSince(experiences, company) {
  const atCompany = experiences.filter((e) => !company || (e.company || '').includes(company));
  const dates = atCompany.flatMap((e) => [...(e.period || '').matchAll(/(?:\d{1,2}\/)?(\d{1,2})\/(\d{4})/g)])
    .map((m) => ({ month: Number(m[1]), year: Number(m[2]) }))
    .filter((d) => d.month >= 1 && d.month <= 12);
  if (!dates.length) return '';
  dates.sort((a, b) => a.year - b.year || a.month - b.month);
  return `${String(dates[0].month).padStart(2, '0')}/${dates[0].year}`;
}

function renderPortrait(p) {
  const slot = $('#heroPortrait');
  const initials = p.initials || initialsOf(p.name);
  const fallback = () => h('span', { class: 'portrait-img is-initials', 'aria-hidden': 'true' }, initials);
  const url = safeUrl(assetUrl(p.avatar));
  if (!url) { setChildren(slot, fallback()); return; }
  const altText = currentLang === 'en' ? `Portrait of ${p.name}` : `Ảnh chân dung ${p.name}`;
  const img = h('img', {
    class: 'portrait-img',
    src: url,
    alt: altText,
    width: 420,
    height: 420,
    decoding: 'async',
  });
  img.addEventListener('error', () => img.replaceWith(fallback()), { once: true });
  setChildren(slot, img);
}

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
      h('span', { class: 'proof__label' }, currentMessages.hero.certLabel),
      h('span', { class: 'proof__title' }, certTitle(cert)),
      h('span', { class: 'proof__meta' }, [cert.organization, cert.code].filter(Boolean).join(' · '))),
    icon('eye', { className: 'proof__icon' })));
}

function parseCountableMetric(raw = '') {
  const trimmed = String(raw).trim();
  const slashMatch = trimmed.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (slashMatch) {
    return {
      type: 'pair',
      a: Number(slashMatch[1]),
      b: Number(slashMatch[2]),
      format: (t) => `${Math.round(slashMatch[1] * t)}/${Math.round(slashMatch[2] * t)}`,
    };
  }
  const singleMatch = trimmed.match(/^(>?)(\d+)([^\d]*)$/);
  if (singleMatch) {
    const target = Number(singleMatch[2]);
    const minDigits = singleMatch[2].startsWith('0') ? singleMatch[2].length : 0;
    return {
      type: 'single',
      format: (t) => {
        const val = Math.round(target * t);
        const numStr = minDigits ? String(val).padStart(minDigits, '0') : String(val);
        return `${singleMatch[1]}${numStr}${singleMatch[3]}`;
      },
    };
  }
  return null;
}

function renderReadout(metrics) {
  const dl = $('#readout');
  dl.hidden = metrics.length === 0;
  const items = metrics.map((m) => {
    const dd = h('dd', { dataset: { target: m.number } }, m.number);
    return { dd, node: h('div', {}, h('dt', {}, m.label), dd), parsed: parseCountableMetric(m.number) };
  });
  setChildren(dl, items.map((x) => x.node));

  metricsObserver?.disconnect();
  if (!metrics.length || hasCountedMetrics || reducedMotion() || !('IntersectionObserver' in window)) {
    hasCountedMetrics = true;
    return;
  }

  const animateMetrics = () => {
    if (hasCountedMetrics) return;
    hasCountedMetrics = true;
    const duration = 850;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      items.forEach(({ dd, parsed }) => {
        if (!parsed) return;
        dd.textContent = progress >= 1 ? dd.dataset.target : parsed.format(eased);
      });
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  metricsObserver = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      metricsObserver.disconnect();
      animateMetrics();
    }
  }, { threshold: 0.15 });
  metricsObserver.observe(dl);
}

function renderHero(p, experiences, cert, holder) {
  $('#railName').textContent = p.name.toUpperCase();
  $('#mobileBrand').textContent = p.name.toUpperCase();
  $('#heroName').textContent = p.name;

  const since = tenureSince(experiences, p.company);
  const companyFact = p.company && (since ? `${p.company} ${p.sincePrefix || 'từ'} ${since}` : p.company);
  $('#heroFacts').textContent = [companyFact, p.contact?.location].filter(Boolean).join(' · ');

  $('#heroPositioning').textContent = currentMessages.hero.positioning || p.summary || '';
  setChildren($('#heroBullets'), (currentMessages.hero.bullets || []).map((b) => h('li', {}, b)));

  renderPortrait(p);
  renderHeroProof(cert, holder);
  renderReadout(p.metrics || []);
}

// ---------------- What I Do ----------------

function renderWhatIDo(cards = []) {
  setChildren($('#whatGrid'), cards.map((c) => h('article', { class: 'what-card reveal' },
    icon(c.icon || 'layers', { className: 'what-card__icon' }),
    h('h3', { class: 'what-card__label' }, c.label),
    h('span', { class: 'what-card__dash', 'aria-hidden': 'true' }),
    h('ul', { class: 'what-card__list' }, (c.items || []).map((line) => h('li', {}, line))))));
}

// ---------------- Work / Projects Master-Detail + Case Study Dialog ----------------

let caseDialog = null;
let caseReturnFocus = null;

function ensureCaseDialog() {
  if (caseDialog) return caseDialog;
  caseDialog = h('dialog', { class: 'case-dialog', 'aria-labelledby': 'caseDialogTitle' });
  caseDialog.addEventListener('click', (e) => { if (e.target === caseDialog) caseDialog.close(); });
  caseDialog.addEventListener('close', () => {
    caseReturnFocus?.focus?.();
    caseReturnFocus = null;
  });
  document.body.append(caseDialog);
  return caseDialog;
}

function openCaseDialog(proj) {
  const workMsg = currentMessages.sections.work;
  const labels = workMsg.caseLabels || {};
  const cs = proj.caseStudy || {};
  const blocks = [
    ['context', cs.context],
    ['problem', cs.problem],
    ['solution', cs.solution],
    ['role', cs.role],
    ['result', cs.result],
  ].filter(([, val]) => Boolean(val && String(val).trim()));

  if (!blocks.length) return;
  const dlg = ensureCaseDialog();
  caseReturnFocus = document.activeElement;
  const closeBtn = h('button', {
    type: 'button',
    class: 'btn btn--icon btn--outline',
    'aria-label': workMsg.closeDetail || 'Đóng',
    onClick: () => dlg.close(),
  }, icon('x'));

  setChildren(dlg, h('div', { class: 'case-dialog__inner' },
    h('div', { class: 'case-dialog__head' },
      h('div', {},
        proj.subtitle && h('p', { class: 'eyebrow' }, proj.subtitle),
        h('h2', { class: 'case-dialog__title', id: 'caseDialogTitle' }, proj.name)),
      closeBtn),
    h('div', { class: 'case-dialog__body' },
      blocks.map(([key, val]) => h('div', { class: 'case-dialog__block' },
        h('p', { class: 'case-dialog__label' }, labels[key] || key),
        h('p', { class: 'case-dialog__text' }, val))),
      proj.tags.length > 0 && h('div', { class: 'case-dialog__block' },
        h('p', { class: 'case-dialog__label' }, workMsg.systemsLabel),
        h('ul', { class: 'case-dialog__tags' }, proj.tags.map((t) => h('li', { class: 'tag' }, t)))))));

  dlg.showModal();
  closeBtn.focus();
}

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
    return {
      id,
      name,
      logo: proj.logo || '',
      subtitle,
      summary,
      tags,
      metrics,
      categories: Array.isArray(proj.categories) ? proj.categories : [],
      caseStudy: proj.caseStudy || null,
    };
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
  const img = h('img', {
    src: url,
    alt: `Logo ${proj.name}`,
    width: 148,
    height: 148,
    loading: 'lazy',
    decoding: 'async',
  });
  const box = h('span', { class: className }, img);
  img.addEventListener('error', () => {
    box.classList.add('is-monogram');
    setChildren(box, projectMonogram(proj.name));
  }, { once: true });
  return box;
}

function projectIdFromHash() {
  const match = decodeURIComponent(location.hash || '').match(/^#projects\/(.+)$/);
  return match ? match[1].trim().toLowerCase() : null;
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
    if (top < sidebar.scrollTop) sidebar.scrollTo({ top, behavior });
    else if (bottom > sidebar.scrollTop + sidebar.clientHeight) sidebar.scrollTo({ top: bottom - sidebar.clientHeight, behavior });
  } else {
    const left = tab.offsetLeft;
    const right = left + tab.offsetWidth;
    if (left < sidebar.scrollLeft) sidebar.scrollTo({ left, behavior });
    else if (right > sidebar.scrollLeft + sidebar.clientWidth) sidebar.scrollTo({ left: right - sidebar.clientWidth, behavior });
  }
}

function projectMatchesFilter(proj, filterKey) {
  if (!filterKey || filterKey === 'all') return true;
  if (proj.categories.includes(filterKey)) return true;
  const hay = [proj.subtitle, ...proj.tags].join(' ').toLowerCase();
  return hay.includes(filterKey.toLowerCase());
}

function renderProjects(rawProjects) {
  const section = $('#projects');
  const allProjects = normalizeProjects(rawProjects);
  section.hidden = allProjects.length === 0;
  if (!allProjects.length) return;

  const workMsg = currentMessages.sections.work;
  const hashId = projectIdFromHash();
  if (hashId) {
    const found = allProjects.find((p) => p.id.toLowerCase() === hashId);
    if (found) {
      selectedProjectId = found.id;
      if (!projectMatchesFilter(found, activeFilter)) activeFilter = 'all';
    }
  }

  const filtersSlot = $('#projectFilters');
  const sidebar = $('#projectStrip');
  const count = $('#projectsCount');

  function renderFilterChips() {
    setChildren(filtersSlot, (workMsg.filters || []).map((f) => h('button', {
      type: 'button',
      class: 'filter-chip',
      'aria-pressed': String(f.key === activeFilter),
      onClick: () => {
        if (activeFilter === f.key) return;
        activeFilter = f.key;
        renderFilterChips();
        renderFilteredList(false);
      },
    }, f.label)));
  }

  function renderFilteredList(fromHash) {
    const list = allProjects.filter((p) => projectMatchesFilter(p, activeFilter));
    if (!list.length) {
      setChildren(sidebar);
      count.textContent = '0 / 0';
      setChildren($('#projectRecordInner'), h('p', { class: 'record__empty' }, workMsg.emptyFilter || 'Không có dự án.'));
      return;
    }

    let currentIdx = list.findIndex((p) => p.id === selectedProjectId);
    if (currentIdx < 0) {
      currentIdx = 0;
      selectedProjectId = list[0].id;
    }

    const tabs = list.map((proj, i) => h('button', {
      type: 'button',
      role: 'tab',
      class: 'proj-tab',
      id: `project-tab-${i}`,
      'aria-controls': 'projectRecord',
      'aria-selected': String(i === currentIdx),
      'aria-label': [proj.name, proj.subtitle].filter(Boolean).join(', '),
      tabindex: i === currentIdx ? 0 : -1,
      onClick: () => select(i, false),
    },
      projectLogoNode(proj, 'proj-logo-box'),
      h('span', { class: 'proj-tab__text' },
        h('span', { class: 'proj-tab__name' }, proj.name),
        proj.subtitle && h('span', { class: 'proj-tab__sub' }, proj.subtitle))));

    function select(i, focus, updateHash = true) {
      if (i < 0 || i >= list.length) return;
      if (i === currentIdx && selectedProjectId === list[i].id) {
        if (focus) tabs[i].focus();
        return;
      }
      currentIdx = i;
      selectedProjectId = list[i].id;
      tabs.forEach((tab, j) => {
        tab.setAttribute('aria-selected', String(j === i));
        tab.tabIndex = j === i ? 0 : -1;
      });
      if (focus) tabs[i].focus();
      scrollTabIntoSidebar(sidebar, tabs[i]);
      count.textContent = `${i + 1} / ${list.length}`;
      if (updateHash && location.hash !== `#projects/${list[i].id}`) {
        history.replaceState(null, '', `#projects/${list[i].id}`);
      }
      swapRecord(list[i], i);
    }

    sidebar.onkeydown = (e) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (e.key in keys) select((currentIdx + keys[e.key] + list.length) % list.length, true);
      else if (e.key === 'Home') select(0, true);
      else if (e.key === 'End') select(list.length - 1, true);
      else return;
      e.preventDefault();
    };

    setChildren(sidebar, tabs);
    sidebar.onscroll = () => updateSidebarFades(sidebar);
    sidebarResizeObserver?.disconnect();
    sidebarResizeObserver = new ResizeObserver(() => updateSidebarFades(sidebar));
    sidebarResizeObserver.observe(sidebar);

    count.textContent = `${currentIdx + 1} / ${list.length}`;
    fillRecord(list[currentIdx], currentIdx);
    requestAnimationFrame(() => {
      updateSidebarFades(sidebar);
      if (fromHash) scrollTabIntoSidebar(sidebar, tabs[currentIdx]);
    });
  }

  window.onhashchange = () => {
    const id = projectIdFromHash();
    if (!id) return;
    const found = allProjects.find((p) => p.id.toLowerCase() === id);
    if (!found) return;
    selectedProjectId = found.id;
    if (!projectMatchesFilter(found, activeFilter)) activeFilter = 'all';
    renderFilterChips();
    renderFilteredList(true);
    section.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
  };

  renderFilterChips();
  renderFilteredList(Boolean(hashId));
}

function fillRecord(proj, i) {
  const workMsg = currentMessages.sections.work;
  const panel = $('#projectRecord');
  panel.setAttribute('aria-labelledby', `project-tab-${i}`);
  const spacedTags = proj.tags.length > 0 ? proj.tags.join(' · ').toUpperCase() : proj.subtitle.toUpperCase();
  const hasCase = proj.caseStudy && Object.values(proj.caseStudy).some((v) => v && String(v).trim());

  setChildren($('#projectRecordInner'),
    projectLogoNode(proj, 'record__logo-frame'),
    h('div', { class: 'record__body' },
      spacedTags && h('p', { class: 'record__spaced-tags' }, spacedTags),
      h('h3', { class: 'record__client' }, proj.name),
      proj.subtitle && h('p', { class: 'record__domain' }, proj.subtitle),
      proj.metrics.length > 0 && h('div', { class: 'record__metrics' },
        proj.metrics.map((m) => h('span', { class: 'record__metric' }, m))),
      proj.summary && h('p', { class: 'record__desc' }, proj.summary),
      proj.tags.length > 0 && h('div', { class: 'record__side' },
        h('p', { class: 'label' }, workMsg.systemsLabel),
        h('ul', { class: 'record__tags' }, proj.tags.map((t) => h('li', { class: 'tag' }, t)))),
      hasCase && h('button', {
        type: 'button',
        class: 'btn btn--accent record__cta',
        onClick: () => openCaseDialog(proj),
      }, workMsg.viewDetail)));
}

function swapRecord(proj, i) {
  const inner = $('#projectRecordInner');
  inner.getAnimations().forEach((a) => a.cancel());
  fillRecord(proj, i);
  if (!reducedMotion()) {
    inner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: EASE_OUT });
  }
}

// ---------------- Capabilities, Experience, Credentials ----------------

function renderCapabilities(skills = []) {
  $('#capabilities').hidden = skills.length === 0;
  setChildren($('#capabilityList'), skills.map((s) => h('li', { class: 'cap-card reveal' },
    h('div', { class: 'cap-card__head' },
      s.icon && icon(s.icon, { className: 'cap-card__icon' }),
      h('h3', { class: 'cap-card__title' }, s.title)),
    h('p', { class: 'cap-card__desc' }, s.desc))));
}

function renderExperience(experiences = []) {
  $('#experience').hidden = experiences.length === 0;
  setChildren($('#experienceList'), experiences.map((exp) => h('li', { class: `timeline__item reveal${exp.active ? ' is-current' : ''}` },
    h('p', { class: 'timeline__period' }, exp.period || ''),
    h('h3', { class: 'timeline__role' }, exp.role),
    exp.company && h('p', { class: 'timeline__company' }, exp.company),
    (exp.duties || []).length > 0 && h('ul', { class: 'timeline__duties' }, exp.duties.map((d) => h('li', {}, d))))));
}

function detailList(rows) {
  const filled = rows.filter(([, v]) => v);
  return filled.length > 0 && h('dl', { class: 'cred__details' },
    filled.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
}

function renderCredentials(p, holder) {
  const credMsg = currentMessages.sections.credentials;
  const edu = p.education || {};
  const cards = (p.certifications || []).map((c) => {
    const pdf = safeUrl(assetUrl(c.pdf));
    const img = safeUrl(assetUrl(c.image));
    const thumb = img && h('img', {
      src: img,
      alt: `${certTitle(c)}`,
      loading: 'lazy',
      decoding: 'async',
      width: 88,
      height: 126,
    });
    const open = () => openCertDialog(c, holder, thumb);
    return h('article', { class: 'cred reveal' },
      h('div', { class: 'cred__head' },
        thumb
          ? h('button', { type: 'button', class: 'cred__thumb', 'aria-label': `${credMsg.zoomCert} ${certTitle(c)}`, onClick: open }, thumb)
          : h('span'),
        h('div', {}, h('h3', { class: 'cred__title' }, certTitle(c)), c.organization && h('p', { class: 'cred__org' }, c.organization))),
      detailList([[credMsg.course, c.course], [credMsg.code, c.code], [credMsg.date, c.date]]),
      pdf && h('div', { class: 'cred__actions' },
        h('a', { class: 'btn btn--sm btn--outline', href: pdf, ...external }, icon('external-link'), credMsg.openPdf)));
  });

  if (edu.degree || edu.school) {
    cards.push(h('article', { class: 'cred reveal' },
      h('div', {}, h('h3', { class: 'cred__title' }, edu.degree || ''), edu.school && h('p', { class: 'cred__org' }, edu.school)),
      detailList([[credMsg.degreeDetails, edu.details], [credMsg.english, edu.english]])));
  }

  $('#credentials').hidden = cards.length === 0;
  setChildren($('#credentialList'), cards);
}

// ---------------- Lighter Blue Footer + Seasonal Scenes ----------------

const SVG_NS = 'http://www.w3.org/2000/svg';
const VALID_SEASONS = new Set(['noel', 'tet', 'autumn', 'summer', 'none']);
let renderedSeason = null;

function svgEl(tag, attrs = {}, children = []) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v != null) el.setAttribute(k, String(v));
  }
  children.forEach((child) => { if (child) el.append(child); });
  return el;
}

function resolveSeason(data) {
  const fromQuery = new URLSearchParams(location.search).get('season')?.trim().toLowerCase();
  if (fromQuery && VALID_SEASONS.has(fromQuery)) return fromQuery;
  const fromData = String(data?.appearance?.season || 'noel').trim().toLowerCase();
  return VALID_SEASONS.has(fromData) ? fromData : 'noel';
}

function buildReindeerNode() {
  const deer = (dx) => svgEl('g', { transform: `translate(${dx}, 0)` }, [
    // Body & neck & head
    svgEl('path', {
      fill: 'currentColor',
      d: 'M12,52 C22,48 36,48 44,50 L50,33 C52,29 56,28 59,30 L66,33 C68,34 67,37 64,37 L57,37 L53,51 C54,56 50,60 44,61 L56,74 L52,76 L39,62 L24,62 L13,75 L9,73 L19,60 C13,59 9,55 12,52 Z',
    }),
    // Tail & front/back legs in gallop stride
    svgEl('path', {
      fill: 'currentColor',
      d: 'M8,50 L13,52 L10,56 Z M16,60 L4,68 L7,71 L20,62 Z M44,58 L62,67 L60,70 L41,61 Z',
    }),
    // Antlers
    svgEl('path', {
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      d: 'M54,30 L50,16 M50,22 L44,18 M50,19 L55,15 M56,30 L61,17 M59,23 L65,20',
    }),
  ]);

  const sleigh = svgEl('g', {}, [
    // Runners
    svgEl('path', {
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2.5',
      'stroke-linecap': 'round',
      d: 'M6,78 L72,78 C80,78 84,72 82,66',
    }),
    svgEl('path', {
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      d: 'M22,68 L22,78 M56,68 L56,78',
    }),
    // Sleigh body
    svgEl('path', {
      fill: 'currentColor',
      d: 'M10,50 L26,50 L32,58 L58,58 C64,58 70,50 74,48 C77,54 73,68 62,68 L20,68 C13,68 10,60 10,50 Z',
    }),
    // Santa silhouette & gift sack
    svgEl('circle', { cx: '26', cy: '44', r: '7', fill: 'currentColor' }),
    svgEl('path', {
      fill: 'currentColor',
      d: 'M36,58 C36,46 42,40 48,40 C53,40 56,45 56,58 Z',
    }),
    svgEl('circle', { cx: '48', cy: '34', r: '5', fill: 'currentColor' }),
    svgEl('path', { fill: 'currentColor', d: 'M43,31 L48,22 L54,31 Z' }),
  ]);

  const reins = svgEl('path', {
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.4',
    opacity: '0.75',
    d: 'M55,46 Q80,54 118,52 M152,52 Q172,54 196,52',
  });

  const svg = svgEl('svg', {
    class: 'scene-reindeer-svg',
    viewBox: '0 0 265 86',
    'aria-hidden': 'true',
  }, [sleigh, reins, deer(94), deer(172)]);

  return h('div', { class: 'scene-reindeer-wrap' }, svg);
}

function buildNoelScene() {
  const nodes = [];
  nodes.push(svgEl('svg', {
    class: 'scene-snow-hill',
    viewBox: '0 0 1200 100',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  }, [
    svgEl('path', {
      fill: '#FFFFFF',
      d: 'M0,68 Q260,24 540,58 T1020,40 T1200,64 L1200,100 L0,100 Z',
    }),
  ]));
  nodes.push(buildReindeerNode());

  for (let i = 0; i < 24; i += 1) {
    const left = ((i * 37 + 11) % 96) + 2;
    const size = 4 + (i % 5);
    const dur = 8 + (i % 6) * 1.4;
    const delay = -((i * 1.3) % 12);
    const drift = (i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 8);
    const op = (0.28 + (i % 4) * 0.1).toFixed(2);
    nodes.push(h('span', {
      class: 'scene-flake',
      style: `--left:${left}%;--size:${size}px;--dur:${dur}s;--delay:${delay}s;--drift:${drift}px;--op:${op}`,
    }));
  }
  return nodes;
}

function buildTetScene() {
  const nodes = [];
  const lantern = (sideClass) => svgEl('svg', {
    class: `scene-lantern ${sideClass}`,
    viewBox: '0 0 60 112',
    'aria-hidden': 'true',
  }, [
    svgEl('line', { x1: '30', y1: '0', x2: '30', y2: '20', stroke: '#fde68a', 'stroke-width': '2' }),
    svgEl('rect', { x: '20', y: '20', width: '20', height: '6', rx: '1', fill: '#fde68a' }),
    svgEl('ellipse', { cx: '30', cy: '50', rx: '22', ry: '26', fill: '#fca5a5' }),
    svgEl('ellipse', { cx: '30', cy: '50', rx: '12', ry: '26', fill: 'none', stroke: '#fde68a', 'stroke-width': '1.2' }),
    svgEl('rect', { x: '20', y: '74', width: '20', height: '6', rx: '1', fill: '#fde68a' }),
    svgEl('path', { d: 'M26,80 L24,104 M30,80 L30,108 M34,80 L36,104', stroke: '#fde68a', 'stroke-width': '1.8' }),
  ]);

  nodes.push(lantern('scene-lantern--left'), lantern('scene-lantern--right'));

  for (let i = 0; i < 20; i += 1) {
    const left = ((i * 41 + 7) % 94) + 3;
    const size = 12 + (i % 4) * 3;
    const dur = 9 + (i % 5) * 1.5;
    const delay = -((i * 1.6) % 14);
    const drift = (i % 2 === 0 ? 1 : -1) * (20 + (i % 3) * 12);
    const op = (0.38 + (i % 3) * 0.1).toFixed(2);
    const petalColor = i % 2 === 0 ? '#fde68a' : '#fbcfe8';

    const flower = svgEl('svg', {
      class: 'scene-blossom',
      viewBox: '0 0 24 24',
      style: `--left:${left}%;--size:${size}px;--dur:${dur}s;--delay:${delay}s;--drift:${drift}px;--op:${op}`,
      'aria-hidden': 'true',
    }, [
      svgEl('circle', { cx: '12', cy: '6', r: '3.6', fill: petalColor }),
      svgEl('circle', { cx: '17.7', cy: '10.1', r: '3.6', fill: petalColor }),
      svgEl('circle', { cx: '15.5', cy: '16.8', r: '3.6', fill: petalColor }),
      svgEl('circle', { cx: '8.5', cy: '16.8', r: '3.6', fill: petalColor }),
      svgEl('circle', { cx: '6.3', cy: '10.1', r: '3.6', fill: petalColor }),
      svgEl('circle', { cx: '12', cy: '12', r: '2.2', fill: '#FFFFFF' }),
    ]);
    nodes.push(flower);
  }
  return nodes;
}

function buildAutumnScene() {
  const nodes = [];
  const tones = ['#ffe4ec', '#fbcfe8', '#ffffff'];
  for (let i = 0; i < 24; i += 1) {
    const left = ((i * 29 + 5) % 94) + 3;
    const size = 13 + (i % 4) * 3;
    const dur = 9.5 + (i % 6) * 1.4;
    const delay = -((i * 1.4) % 13);
    const drift = (i % 2 === 0 ? 1 : -1) * (24 + (i % 4) * 10);
    const op = (0.35 + (i % 4) * 0.08).toFixed(2);
    const petal = svgEl('svg', {
      class: 'scene-sakura',
      viewBox: '0 0 24 24',
      style: `--left:${left}%;--size:${size}px;--dur:${dur}s;--delay:${delay}s;--drift:${drift}px;--op:${op}`,
      'aria-hidden': 'true',
    }, [
      svgEl('path', {
        fill: tones[i % tones.length],
        d: 'M12,2 C15,5 20,9 18,16 C16,20 13,21 12,18 C11,21 8,20 6,16 C4,9 9,5 12,2 Z',
      }),
    ]);
    nodes.push(petal);
  }
  return nodes;
}

function buildSummerScene() {
  const nodes = [];
  const waves = [
    { cls: 'scene-wave scene-wave--1', h: 108, op: 0.11, dur: 22, d: 'M0,48 Q150,16 300,48 T600,48 T900,48 T1200,48 L1200,100 L0,100 Z' },
    { cls: 'scene-wave scene-wave--2', h: 86, op: 0.14, dur: 16, d: 'M0,54 Q150,26 300,54 T600,54 T900,54 T1200,54 L1200,100 L0,100 Z' },
    { cls: 'scene-wave scene-wave--3', h: 64, op: 0.18, dur: 12, d: 'M0,62 Q150,38 300,62 T600,62 T900,62 T1200,62 L1200,100 L0,100 Z' },
  ];
  waves.forEach((w) => {
    nodes.push(svgEl('svg', {
      class: w.cls,
      viewBox: '0 0 1200 100',
      preserveAspectRatio: 'none',
      style: `--h:${w.h}px;--op:${w.op};--dur:${w.dur}s`,
      'aria-hidden': 'true',
    }, [svgEl('path', { fill: '#FFFFFF', d: w.d })]));
  });

  for (let i = 0; i < 12; i += 1) {
    const left = ((i * 53 + 9) % 92) + 4;
    const size = 6 + (i % 4) * 3;
    const dur = 7 + (i % 5) * 1.5;
    const delay = -((i * 1.2) % 9);
    const drift = (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 6);
    const op = (0.24 + (i % 3) * 0.08).toFixed(2);
    nodes.push(h('span', {
      class: 'scene-bubble',
      style: `--left:${left}%;--size:${size}px;--dur:${dur}s;--delay:${delay}s;--drift:${drift}px;--op:${op}`,
    }));
  }
  return nodes;
}

function renderFooterSeason(season) {
  const footer = $('#contact');
  const scene = $('#footerScene');
  if (!footer || !scene) return;
  footer.dataset.season = season;
  if (renderedSeason === season) return;
  renderedSeason = season;

  const builders = {
    noel: buildNoelScene,
    tet: buildTetScene,
    autumn: buildAutumnScene,
    summer: buildSummerScene,
    none: () => [],
  };
  const items = (builders[season] || builders.noel)();
  setChildren(scene, items);
}

function renderFooter(p) {
  const contact = p.contact || {};
  const fMsg = currentMessages.footer;
  const rows = [];

  if (contact.email) {
    rows.push([fMsg.emailLabel, h('a', { href: safeUrl(`mailto:${contact.email}`) }, contact.email)]);
  }
  if (contact.phone) {
    rows.push([fMsg.phoneLabel, h('a', { href: safeUrl(phoneHref(contact.phone)) }, contact.phone)]);
  }
  if (contact.location) {
    rows.push([fMsg.locationLabel, contact.location]);
  }

  setChildren($('#contactList'), rows.map(([label, val]) => h('div', { class: 'footer-info__row' },
    h('dt', {}, label),
    h('dd', {}, val))));

  const socials = [];
  if (contact.linkedin) {
    socials.push(h('a', { class: 'footer-social', href: safeUrl(linkedinUrl(contact.linkedin)), ...external },
      icon('linkedin'),
      h('span', {}, `linkedin.com/in/${linkedinHandle(contact.linkedin)}`)));
  }
  socials.push(h('a', { class: 'footer-social', href: GITHUB_URL, ...external },
    icon('github'),
    h('span', {}, 'github.com/nguyenhao08')));
  setChildren($('#footerSocials'), socials);

  const ctaEmail = $('#ctaEmail');
  ctaEmail.hidden = !contact.email;
  if (contact.email) ctaEmail.href = `mailto:${contact.email}`;

  const copyBtn = $('#btnCopyEmail');
  copyBtn.hidden = !contact.email;
  copyBtn.onclick = () => copyToClipboard(contact.email || '');

  $('#footerName').textContent = p.name;
  $('#footerYear').textContent = String(new Date().getFullYear());
}

// ---------------- Scroll Reveal, Progress Bar, Scroll-Spy & Mobile Menu ----------------

function initScrollReveal() {
  revealObserver?.disconnect();
  const nodes = $$('.reveal');
  if (reducedMotion() || !('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('is-visible'));
    return;
  }
  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-visible');
      revealObserver.unobserve(e.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
  nodes.forEach((n) => revealObserver.observe(n));
}

function initScrollProgress() {
  const bar = $('#scrollProgress');
  if (!bar) return;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.transform = `scaleX(${ratio})`;
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}

function initHeaderScrollSpy() {
  if (!('IntersectionObserver' in window)) return;
  const links = $$('#siteNav a[href^="#"], #mobileNav a[href^="#"]');
  const visible = new Set();
  const update = () => {
    const activeHref = links.find((a) => visible.has(a.getAttribute('href').slice(1)))?.getAttribute('href');
    if (!activeHref) return;
    links.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === activeHref));
  };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
    update();
  }, { rootMargin: '-25% 0px -65% 0px' });

  ['top', 'projects', 'capabilities', 'experience', 'credentials'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
}

function initMobileMenu() {
  const menu = $('#mobileMenu');
  const openBtn = $('#menuToggle');
  const closeBtn = $('#menuClose');
  if (!menu || !openBtn || !closeBtn) return;

  const focusables = () => [...menu.querySelectorAll('a[href], button:not([disabled])')].filter((el) => !el.hidden);

  const open = () => {
    menu.hidden = false;
    document.body.style.overflow = 'hidden';
    openBtn.setAttribute('aria-expanded', 'true');
    closeBtn.focus();
  };

  const close = (restoreFocus = true) => {
    if (menu.hidden) return;
    menu.hidden = true;
    document.body.style.overflow = '';
    openBtn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) openBtn.focus();
  };

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close(true));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a[href]')) close(false);
  });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
    if (e.key !== 'Tab') return;
    const list = focusables();
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
}

// ---------------- Main Render & Lifecycle ----------------

function renderAll(data) {
  const localized = localizeCvData(data, currentLang, currentMessages);
  const p = localized.profile;
  const cert = primaryCert(p);
  const holder = [p.name, p.company].filter(Boolean).join(' · ');

  applyDocumentMeta(currentLang, currentMessages);
  updateStaticCopy(currentMessages);

  renderHero(p, localized.experiences, cert, holder);
  renderWhatIDo(currentMessages.whatIDo.cards);
  renderProjects(localized.projects);
  renderCapabilities(p.skills);
  renderExperience(localized.experiences);
  renderCredentials(p, holder);
  renderFooter(p);
  renderFooterSeason(resolveSeason(localized));
  initScrollReveal();
}

async function switchLang(nextLang) {
  if (!nextLang || nextLang === currentLang) return;
  currentLang = nextLang;
  saveLang(currentLang);
  currentMessages = await loadMessages(currentLang);
  if (rawCvData) renderAll(rawCvData);
}

function initInteractions() {
  $$('.lang-btn[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => switchLang(btn.dataset.lang));
  });
  $('#backToTop')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  });
}

async function load() {
  try {
    const [result, messages] = await Promise.all([loadCvData(), loadMessages(currentLang)]);
    rawCvData = result.data;
    currentMessages = messages;
    setChildren($('#loadStatus'));
    renderAll(rawCvData);
    if (location.hash.length > 1) {
      const targetId = decodeURIComponent(location.hash.slice(1)).split('/')[0];
      document.getElementById(targetId)?.scrollIntoView();
    }
    if (result.source === 'draft') showPreviewBanner(result.savedAt);
    onDraftChange((draftData) => {
      rawCvData = draftData;
      renderAll(rawCvData);
    });
  } catch (error) {
    console.error(error);
    setChildren($('#loadStatus'), loadErrorNotice(error, load));
  }
}

initInteractions();
initMobileMenu();
initScrollProgress();
initHeaderScrollSpy();
load();
