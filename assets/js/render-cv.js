// Entry point for cv.html: renders the A4 CV from cv_data.json.

import { h, icon, setChildren, $, safeUrl, avatarImage, initialsOf } from './dom.js';
import { loadCvData, onDraftChange, assetUrl, phoneHref, linkedinUrl, linkedinHandle } from './data.js';
import { openCertDialog, showPreviewBanner, loadErrorNotice, certTitle } from './ui.js';

function render(data) {
  const p = data.profile;
  const contact = p.contact || {};
  const edu = p.education || {};
  const certs = p.certifications || [];
  const experiences = data.experiences || [];
  const projects = data.projects || [];

  document.title = `CV · ${p.name}`;
  setChildren($('#cvAvatar'), avatarImage(assetUrl(p.avatar), p.name, p.initials || initialsOf(p.name), 'cv-avatar'));
  $('#cvName').textContent = p.name;
  $('#cvTitle').textContent = p.title || '';
  $('#cvSubtitle').textContent = p.subTitle || '';

  const contactRows = [
    contact.location && ['map-pin', h('span', {}, contact.location)],
    contact.phone && ['phone', h('a', { href: safeUrl(phoneHref(contact.phone)) }, contact.phone)],
    contact.email && ['mail', h('a', { href: safeUrl(`mailto:${contact.email}`) }, contact.email)],
    contact.linkedin && ['linkedin', h('a', { href: safeUrl(linkedinUrl(contact.linkedin)), target: '_blank', rel: 'noopener' }, `linkedin.com/in/${linkedinHandle(contact.linkedin)}`)],
  ].filter(Boolean);
  setChildren($('#cvContact'), contactRows.map(([name, node]) => h('li', {}, icon(name), node)));

  setChildren($('#cvEducation'),
    (edu.degree || edu.school) && h('div', { class: 'cv-edu' },
      h('strong', {}, edu.degree || ''), edu.school && h('span', {}, edu.school), edu.details && h('span', {}, edu.details)),
    edu.english && h('div', { class: 'cv-edu' }, h('strong', {}, edu.english)));

  $('#cvCertSection').hidden = certs.length === 0;
  setChildren($('#cvCerts'), certs.map((c) => h('div', { class: 'cv-cert' },
    h('strong', {}, certTitle(c)),
    c.organization && h('span', {}, c.organization),
    (c.code || c.date) && h('span', { class: 'mono' }, [c.code, c.date].filter(Boolean).join(' · ')),
    h('button', { type: 'button', class: 'cv-cert__btn', onClick: () => openCertDialog(c, [p.name, p.company].filter(Boolean).join(' · ')) },
      icon('eye'), 'Xem chứng chỉ'))));

  $('#cvSummary').textContent = p.summary || '';

  setChildren($('#cvExperience'), experiences.map((exp) => h('li', { class: `cv-job${exp.active ? ' is-current' : ''}` },
    h('div', { class: 'cv-job__head' },
      h('h3', { class: 'cv-job__role' }, exp.role),
      exp.period && h('span', { class: 'cv-job__period' }, exp.period)),
    exp.company && h('p', { class: 'cv-job__company' }, exp.company),
    (exp.duties || []).length > 0 && h('ul', { class: 'cv-job__duties' }, exp.duties.map((d) => h('li', {}, d))))));

  $('#cvProjCount').textContent = projects.length ? `${projects.length} dự án` : '';
  setChildren($('#cvProjects'), projects.map((proj, i) => h('li', { class: `cv-project${proj.featured ? ' is-featured' : ''}` },
    h('div', { class: 'cv-project__head' },
      h('h3', { class: 'cv-project__title' }, h('span', { class: 'cv-project__num' }, String(i + 1).padStart(2, '0')), proj.client),
      proj.domain && h('span', { class: 'cv-project__domain' }, proj.domain)),
    proj.description && h('p', { class: 'cv-project__desc' }, proj.description),
    (proj.tags || []).length > 0 && h('ul', { class: 'cv-project__tags' }, proj.tags.map((t) => h('li', {}, t))))));
}

async function main() {
  $('#printBtn').addEventListener('click', () => window.print());
  try {
    const result = await loadCvData();
    render(result.data);
    if (result.source === 'draft') showPreviewBanner(result.savedAt);
    onDraftChange((data) => render(data));
  } catch (error) {
    console.error(error);
    setChildren($('#loadStatus'), loadErrorNotice(error));
  }
}

main();
