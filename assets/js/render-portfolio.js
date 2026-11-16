// Entry point for index.html: loads cv_data.json and renders every section.

import { h, icon, setChildren, $, safeUrl, avatarImage, initialsOf } from './dom.js';
import { loadCvData, onDraftChange, assetUrl, phoneHref, linkedinUrl, linkedinHandle, primaryCert } from './data.js';
import { initScrollSpy, openCertDialog, showPreviewBanner, loadErrorNotice, certTitle } from './ui.js';

const external = { target: '_blank', rel: 'noopener' };

function render(data) {
  const p = data.profile;
  const name = p.name;
  const cert = primaryCert(p);
  const holder = [name, p.company].filter(Boolean).join(' · ');

  document.title = `${name} · ${p.subTitle || p.title || 'Hồ sơ ứng viên'}`;
  $('#railName').textContent = name;
  // One sentence per line, so a two-sentence headline never breaks mid-phrase.
  setChildren($('#heroHeadline'), (p.headline || name).split(/(?<=[.!?])\s+/).map((line) => h('span', { class: 'intro__line' }, line)));
  $('#heroWho').textContent = [p.headline ? name : '', p.title, p.subTitle].filter(Boolean).join(' · ');
  $('#heroSummary').textContent = p.summary || '';
  $('#footerName').textContent = name;
  $('#footerYear').textContent = String(new Date().getFullYear());

  renderRailRecord(p);
  renderReadout(p.metrics || []);
  renderProjects(data.projects || []);
  renderProofSide(data.experiences || [], cert, holder);
  renderCapabilities(p.skills || []);
  renderExperience(data.experiences || [], cert, holder);
  renderCredentials(p, holder);
  renderContact(p.contact || {});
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

function renderReadout(metrics) {
  const dl = $('#readout');
  dl.hidden = metrics.length === 0;
  setChildren(dl, metrics.map((m) => h('div', {}, h('dt', {}, m.label), h('dd', {}, m.number))));
}

// ---------- Projects: strip of cells (tabs) + one record panel ----------

let currentProject = -1; // -1 until first render picks the first featured project

function renderProjects(projects) {
  const section = $('#projects');
  section.hidden = projects.length === 0;
  if (!projects.length) return;
  $('#projectsCount').textContent = `${projects.length} dự án`;
  if (currentProject < 0 || currentProject >= projects.length) currentProject = Math.max(0, projects.findIndex((p) => p.featured));

  const strip = $('#projectStrip');
  const panel = $('#projectRecord');
  const cells = projects.map((proj, i) => h('button', {
    type: 'button',
    role: 'tab',
    class: 'cell',
    id: `project-tab-${i}`,
    'aria-controls': 'projectRecord',
    'aria-selected': String(i === currentProject),
    tabindex: i === currentProject ? 0 : -1,
    onClick: () => select(i, false),
  },
    h('span', { class: 'cell__name' }, proj.client),
    projectFigure(proj) && h('span', { class: 'cell__figure' }, projectFigure(proj)),
    proj.domain && h('span', { class: 'cell__domain' }, proj.domain)));

  function select(i, focus) {
    currentProject = i;
    cells.forEach((c, j) => {
      c.setAttribute('aria-selected', String(j === i));
      c.tabIndex = j === i ? 0 : -1;
    });
    if (focus) cells[i].focus();
    cells[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    fillRecord(panel, projects[i], i);
    panel.classList.remove('is-swapping');
    void panel.offsetWidth; // restart the reveal
    panel.classList.add('is-swapping');
  }

  strip.onkeydown = (e) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (e.key in keys) select((currentProject + keys[e.key] + projects.length) % projects.length, true);
    else if (e.key === 'Home') select(0, true);
    else if (e.key === 'End') select(projects.length - 1, true);
    else return;
    e.preventDefault();
  };

  setChildren(strip, cells);
  fillRecord(panel, projects[currentProject], currentProject);
}

/** The two proof cells beside the project record: the current role and the certificate. */
function renderProofSide(experiences, cert, holder) {
  const current = experiences.find((e) => e.active) || experiences[0];
  const cells = [];
  if (current) {
    cells.push(h('div', { class: 'proof' },
      h('p', { class: 'label' }, current.active ? 'Đang đảm nhiệm' : 'Gần nhất'),
      h('p', { class: 'proof__title' }, current.role),
      h('p', { class: 'proof__meta' }, [current.company, current.period].filter(Boolean).join(' · '))));
  }
  if (cert) {
    const img = safeUrl(assetUrl(cert.image));
    cells.push(h('div', { class: 'proof proof--cert' },
      h('p', { class: 'label' }, 'Chứng chỉ cá nhân'),
      h('div', { class: 'proof__cert' },
        img && h('button', { type: 'button', class: 'cred__thumb proof__thumb', 'aria-label': `Phóng to ${certTitle(cert)}`, onClick: () => openCertDialog(cert, holder) },
          h('img', { src: img, alt: '', loading: 'lazy', width: 56, height: 80 })),
        h('div', {},
          h('p', { class: 'proof__title' }, certTitle(cert)),
          h('p', { class: 'proof__meta' }, [cert.organization, cert.code].filter(Boolean).join(' · '))))));
  }
  const side = $('#proofSide');
  side.hidden = cells.length === 0;
  setChildren(side, cells);
}

/** A measured value from the project's own tags (one starting with a digit), else its lead system (first tag that is not the domain). Never invented. */
function projectFigure(proj) {
  const domain = (proj.domain || '').trim().toLowerCase();
  const tags = (proj.tags || []).map((t) => t.trim()).filter((t) => t && t.toLowerCase() !== domain);
  return tags.find((t) => /^\d/.test(t)) || tags[0] || '';
}

function fillRecord(panel, proj, i) {
  const logo = safeUrl(assetUrl(proj.logo));
  panel.setAttribute('aria-labelledby', `project-tab-${i}`);
  setChildren(panel,
    logo && h('img', { class: 'record__logo', src: logo, alt: '', loading: 'lazy' }),
    h('h3', { class: 'record__client' }, proj.client),
    proj.domain && h('p', { class: 'label record__domain' }, proj.domain),
    proj.description && h('p', { class: 'record__desc' }, proj.description),
    (proj.tags || []).length > 0 && h('div', { class: 'record__side' },
      h('p', { class: 'label' }, 'Hệ thống và phạm vi'),
      h('ul', { class: 'record__tags' }, proj.tags.map((t) => h('li', { class: 'tag' }, t)))));
}

// ---------- Other sections ----------

function renderCapabilities(skills) {
  $('#capabilities').hidden = skills.length === 0;
  setChildren($('#capabilityList'), skills.map((s) => h('li', { class: `ledger__cell${s.highlight ? ' is-marked' : ''}` },
    h('h3', { class: 'ledger__title' }, s.title),
    h('p', { class: 'ledger__desc' }, s.desc))));
}

function renderExperience(experiences, cert, holder) {
  $('#experience').hidden = experiences.length === 0;
  setChildren($('#experienceList'), experiences.map((exp) => h('li', { class: `log__row${exp.active ? ' is-current' : ''}` },
    h('p', { class: 'code log__period' }, exp.period || ''),
    h('div', {},
      h('h3', { class: 'log__role' }, exp.role),
      exp.company && h('p', { class: 'log__company' }, exp.company),
      (exp.duties || []).length > 0 && h('ul', { class: 'log__duties' }, exp.duties.map((d) => h('li', {}, d))),
      exp.hasCert && cert && h('button', { type: 'button', class: 'btn btn--sm', onClick: () => openCertDialog(cert, holder) },
        icon('shield-check'), `Xem chứng chỉ cá nhân${cert.organization ? ` (${cert.organization.split(/\s+/)[0]})` : ''}`)))));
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
    const open = () => openCertDialog(c, holder);
    return h('article', { class: 'cred' },
      h('div', { class: 'cred__head' },
        img
          ? h('button', { type: 'button', class: 'cred__thumb', 'aria-label': `Phóng to ${certTitle(c)}`, onClick: open },
            h('img', { src: img, alt: '', loading: 'lazy', width: 88, height: 126 }))
          : h('span'),
        h('div', {}, h('h3', { class: 'cred__title' }, certTitle(c)), c.organization && h('p', { class: 'label cred__org' }, c.organization))),
      detailList([['Khóa đào tạo', c.course], ['Số chứng nhận', c.code], ['Thời gian', c.date]]),
      h('div', { class: 'cred__actions' },
        h('button', { type: 'button', class: 'btn btn--sm btn--primary', onClick: open }, icon('eye'), 'Xem chứng chỉ'),
        pdf && h('a', { class: 'btn btn--sm', href: pdf, ...external }, icon('external-link'), 'Mở PDF')));
  });
  if (edu.degree || edu.school) {
    cards.push(h('article', { class: 'cred' },
      h('div', {}, h('h3', { class: 'cred__title' }, edu.degree || 'Học vấn'), edu.school && h('p', { class: 'label cred__org' }, edu.school)),
      detailList([['Hệ đào tạo', edu.details], ['Ngoại ngữ', edu.english]])));
  }
  $('#credentials').hidden = cards.length === 0;
  setChildren($('#credentialList'), cards);
}

function renderContact(contact) {
  const rows = [];
  if (contact.email) rows.push(['Email', h('a', { href: safeUrl(`mailto:${contact.email}`) }, contact.email)]);
  if (contact.phone) rows.push(['Điện thoại', h('a', { href: safeUrl(phoneHref(contact.phone)) }, contact.phone)]);
  if (contact.linkedin) rows.push(['LinkedIn', h('a', { href: safeUrl(linkedinUrl(contact.linkedin)), ...external }, `linkedin.com/in/${linkedinHandle(contact.linkedin)}`)]);
  if (contact.location) rows.push(['Khu vực', contact.location]);
  setChildren($('#contactList'), rows.map(([k, v]) => h('div', {}, h('dt', { class: 'label' }, k), h('dd', {}, v))));
  const email = $('#ctaEmail');
  email.hidden = !contact.email;
  if (contact.email) email.href = `mailto:${contact.email}`;
}

async function main() {
  initScrollSpy($('#siteNav'));
  try {
    const result = await loadCvData();
    render(result.data);
    // Content renders after load, so the browser could not jump to #section yet.
    if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    if (result.source === 'draft') showPreviewBanner(result.savedAt);
    onDraftChange((data) => render(data));
  } catch (error) {
    console.error(error);
    setChildren($('#loadStatus'), loadErrorNotice(error));
  }
}

main();
