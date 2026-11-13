// Entry point for index.html: loads cv_data.json and renders every section.

import { h, icon, setChildren, $, safeUrl, avatarImage, initialsOf, SKILL_ICONS } from './dom.js';
import { loadCvData, onDraftChange, assetUrl, phoneHref, linkedinUrl, linkedinHandle, primaryCert } from './data.js';
import { initTheme, initScrollSpy, openCertDialog, showPreviewBanner, loadErrorNotice, certTitle } from './ui.js';

const external = { target: '_blank', rel: 'noopener' };

function render(data) {
  const p = data.profile;
  const name = p.name;
  const initials = p.initials || initialsOf(name);
  const cert = primaryCert(p);
  const openCert = () => openCertDialog(cert, [name, p.company].filter(Boolean).join(' · '));
  const roleLine = [p.title, p.subTitle].filter(Boolean).join(' · ');

  // Header, hero, footer
  $('#brandMark').textContent = initials;
  $('#brandName').textContent = name;
  $('#heroName').textContent = name;
  $('#heroRole').textContent = roleLine;
  $('#heroSummary').textContent = p.summary || '';
  setChildren($('#heroAvatar'), avatarImage(assetUrl(p.avatar), name, initials, 'avatar-sm'));
  $('#footerName').textContent = name;
  $('#footerYear').textContent = String(new Date().getFullYear());

  renderProfileCard(p, initials, cert, openCert);
  renderMetrics(p.metrics || []);
  renderCapabilities(p.skills || []);
  renderExperience(data.experiences || [], cert, openCert);
  renderProjects(data.projects || []);
  renderCredentials(p, cert, openCert);
  renderContact(p.contact || {});
}

function contactLinks(contact) {
  const links = [];
  if (contact.phone) links.push({ icon: 'phone', label: 'Điện thoại', value: contact.phone, href: phoneHref(contact.phone) });
  if (contact.email) links.push({ icon: 'mail', label: 'Email', value: contact.email, href: `mailto:${contact.email}` });
  if (contact.linkedin) links.push({ icon: 'linkedin', label: 'LinkedIn', value: linkedinHandle(contact.linkedin), href: linkedinUrl(contact.linkedin), external: true });
  return links;
}

function renderProfileCard(p, initials, cert, openCert) {
  const edu = p.education || {};
  const facts = [];
  if (cert) {
    facts.push(h('button', { type: 'button', class: 'fact fact--verified', onClick: openCert },
      icon('shield-check'),
      h('span', { class: 'fact__text' }, h('strong', {}, cert.name || certTitle(cert)), h('span', {}, `${cert.organization || ''} · Xem chứng chỉ`)),
      icon('eye')));
  }
  if (edu.degree) {
    facts.push(h('div', { class: 'fact' }, icon('graduation-cap'),
      h('span', { class: 'fact__text' }, h('strong', {}, edu.degree), edu.school && h('span', {}, edu.school))));
  }
  if (edu.english) {
    facts.push(h('div', { class: 'fact' }, icon('languages'),
      h('span', { class: 'fact__text' }, h('strong', {}, edu.english))));
  }

  setChildren($('#profileCard'),
    h('div', { class: 'profile-card__identity' },
      avatarImage(assetUrl(p.avatar), p.name, initials, 'avatar'),
      h('p', { class: 'profile-card__name' }, p.name),
      h('p', { class: 'profile-card__role' }, [p.title, p.company].filter(Boolean).join(' · '))),
    h('div', { class: 'facts' }, facts),
    h('div', { class: 'profile-card__links' },
      contactLinks(p.contact || {}).map((l) => h('a', {
        class: 'btn btn--icon', href: safeUrl(l.href), 'aria-label': `${l.label}: ${l.value}`, title: l.value,
        ...(l.external ? external : {}),
      }, icon(l.icon)))));
}

function renderMetrics(metrics) {
  const list = $('#metrics');
  list.closest('section').hidden = metrics.length === 0;
  setChildren(list, metrics.map((m) => h('li', { class: `metric${m.highlight ? ' metric--verified' : ''}` },
    h('span', { class: 'metric__value' }, m.number),
    h('span', { class: 'metric__label' }, m.label))));
}

function renderCapabilities(skills) {
  setChildren($('#capabilityList'), skills.map((s) => h('li', { class: `cap${s.highlight ? ' cap--verified' : ''}` },
    h('span', { class: 'cap__icon' }, icon(SKILL_ICONS.includes(s.icon) ? s.icon : 'layers')),
    h('h3', {}, s.title),
    h('p', {}, s.desc))));
}

function renderExperience(experiences, cert, openCert) {
  setChildren($('#experienceList'), experiences.map((exp) => h('li', { class: `job${exp.active ? ' is-current' : ''}` },
    h('div', { class: 'job__head' },
      h('h3', { class: 'job__role' }, exp.role),
      exp.period && h('span', { class: 'job__period' }, exp.period)),
    exp.company && h('p', { class: 'job__company' }, icon('building'), exp.company),
    (exp.duties || []).length > 0 && h('ul', { class: 'job__duties' }, exp.duties.map((d) => h('li', {}, d))),
    exp.hasCert && cert && h('button', { type: 'button', class: 'btn btn--verified btn--sm', onClick: openCert },
      icon('shield-check'), `Xem chứng chỉ ${cert.name || ''}`.trim()))));
}

function renderProjects(projects) {
  $('#projectsIntro').textContent = projects.length
    ? `${projects.length} dự án đã tham gia tư vấn và triển khai, từ F&B, thủy sản, FMCG đến phân phối quy mô lớn.`
    : '';
  setChildren($('#projectList'), projects.map((proj, i) => {
    const logo = safeUrl(assetUrl(proj.logo));
    return h('li', { class: `project${proj.featured ? ' is-featured' : ''}` },
      h('div', { class: 'project__meta' },
        h('span', { class: 'project__num' }, String(i + 1).padStart(2, '0')),
        proj.domain && h('span', { class: 'project__domain' }, proj.domain)),
      h('h3', { class: 'project__title' },
        logo && h('img', { class: 'project__logo', src: logo, alt: '', loading: 'lazy' }),
        proj.client),
      proj.description && h('p', { class: 'project__desc' }, proj.description),
      (proj.tags || []).length > 0 && h('ul', { class: 'project__tags', 'aria-label': 'Công nghệ, phạm vi' },
        proj.tags.map((t) => h('li', { class: 'chip' }, t))));
  }));
}

function detailList(rows) {
  const filled = rows.filter(([, v]) => v);
  return filled.length > 0 && h('dl', { class: 'cred__details' },
    filled.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
}

function renderCredentials(p, cert, openCert) {
  const edu = p.education || {};
  const cards = [];
  (p.certifications || []).forEach((c, i) => {
    const pdf = safeUrl(assetUrl(c.pdf));
    cards.push(h('article', { class: 'card cred cred--verified' },
      h('div', { class: 'cred__head' },
        h('span', { class: 'cred__icon' }, icon('shield-check')),
        h('div', {}, h('h3', {}, certTitle(c)), c.organization && h('p', {}, c.organization))),
      detailList([['Khóa đào tạo', c.course], ['Số chứng nhận', c.code], ['Thời gian', c.date]]),
      h('div', { class: 'cred__actions' },
        h('button', { type: 'button', class: 'btn btn--verified btn--sm', onClick: i === 0 ? openCert : () => openCertDialog(c, p.name) },
          icon('eye'), 'Xem chứng chỉ'),
        pdf && h('a', { class: 'btn btn--sm', href: pdf, ...external }, icon('external-link'), 'Mở PDF'))));
  });
  if (edu.degree || edu.school) {
    cards.push(h('article', { class: 'card cred' },
      h('div', { class: 'cred__head' },
        h('span', { class: 'cred__icon' }, icon('graduation-cap')),
        h('div', {}, h('h3', {}, edu.degree || 'Học vấn'), edu.school && h('p', {}, edu.school))),
      detailList([['Hệ đào tạo', edu.details], ['Ngoại ngữ', edu.english]])));
  }
  setChildren($('#credentialList'), cards);
}

function renderContact(contact) {
  const items = [];
  if (contact.location) {
    items.push(h('li', {}, h('div', { class: 'contact-item' },
      h('span', { class: 'contact-item__icon' }, icon('map-pin')),
      h('span', {}, h('span', { class: 'contact-item__label' }, 'Khu vực'), h('span', { class: 'contact-item__value' }, contact.location)))));
  }
  contactLinks(contact).forEach((l) => {
    items.push(h('li', {}, h('a', { class: 'contact-item', href: safeUrl(l.href), ...(l.external ? external : {}) },
      h('span', { class: 'contact-item__icon' }, icon(l.icon)),
      h('span', {}, h('span', { class: 'contact-item__label' }, l.label), h('span', { class: 'contact-item__value' }, l.value)))));
  });
  setChildren($('#contactList'), items);
  const cta = $('#ctaEmail');
  cta.hidden = !contact.email;
  if (contact.email) cta.href = `mailto:${contact.email}`;
}

async function main() {
  initTheme($('#themeToggle'));
  initScrollSpy($('#siteNav'));
  const status = $('#loadStatus');
  try {
    const result = await loadCvData();
    render(result.data);
    // Content is rendered after load, so the browser could not jump to #section yet.
    if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    if (result.source === 'draft') showPreviewBanner(result.savedAt);
    onDraftChange((data) => render(data));
  } catch (error) {
    console.error(error);
    setChildren(status, loadErrorNotice(error));
  }
}

main();
