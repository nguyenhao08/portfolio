// Entry point for cv.html: renders the A4 CV from cv_data.json.

import { h, icon, setChildren, $, safeUrl, avatarImage, initialsOf } from './dom.js';
import { loadCvData, onDraftChange, assetUrl, phoneHref, linkedinUrl, linkedinHandle } from './data.js';
import { openCertDialog, showPreviewBanner, loadErrorNotice, certTitle } from './ui.js';

/** The public portfolio address, from the page's canonical link, so the printed CV points back to it. */
function portfolioUrl() {
  const canonical = document.querySelector('link[rel="canonical"]')?.href || '';
  return canonical.replace(/cv\.html$/, '');
}

function render(data) {
  const p = data.profile;
  const contact = p.contact || {};
  const edu = p.education || {};
  const certs = p.certifications || [];
  const skills = p.skills || [];
  const metrics = p.metrics || [];
  const experiences = data.experiences || [];
  const projects = data.projects || [];
  const holder = [p.name, p.company].filter(Boolean).join(' · ');

  document.title = `CV · ${p.name}`;
  setChildren($('#cvAvatar'), avatarImage(assetUrl(p.avatar), p.name, p.initials || initialsOf(p.name), 'cv-photo'));
  $('#cvName').textContent = p.name;
  $('#cvRole').textContent = [p.title, p.subTitle, p.company].filter(Boolean).join(' · ');

  const contactItems = [
    contact.email && ['mail', h('a', { href: safeUrl(`mailto:${contact.email}`) }, contact.email)],
    contact.phone && ['phone', h('a', { href: safeUrl(phoneHref(contact.phone)) }, contact.phone)],
    contact.linkedin && ['linkedin', h('a', { href: safeUrl(linkedinUrl(contact.linkedin)), target: '_blank', rel: 'noopener' }, `linkedin.com/in/${linkedinHandle(contact.linkedin)}`)],
    contact.location && ['map-pin', h('span', {}, contact.location)],
    portfolioUrl() && ['external-link', h('a', { href: portfolioUrl() }, portfolioUrl().replace(/^https?:\/\//, '').replace(/\/$/, ''))],
  ].filter(Boolean);
  setChildren($('#cvContact'), contactItems.map(([name, node]) => h('li', {}, icon(name), node)));

  const readout = $('#cvReadout');
  readout.hidden = metrics.length === 0;
  setChildren(readout, metrics.map((m) => h('div', {}, h('dt', {}, m.label), h('dd', {}, m.number))));

  $('#cvSummary').textContent = p.summary || '';

  setChildren($('#cvExperience'), experiences.map((exp) => h('li', { class: `cv-job${exp.active ? ' is-current' : ''}` },
    h('p', { class: 'cv-job__period' }, exp.period || ''),
    h('div', {},
      h('h3', { class: 'cv-job__role' }, exp.role),
      exp.company && h('p', { class: 'cv-job__company' }, exp.company),
      (exp.duties || []).length > 0 && h('ul', { class: 'cv-job__duties' }, exp.duties.map((d) => h('li', {}, d)))))));

  $('#cvProjCount').textContent = projects.length ? `${projects.length} dự án` : '';
  setChildren($('#cvProjects'), projects.map((proj) => h('li', { class: 'cv-project' },
    h('div', {},
      h('h3', { class: 'cv-project__client' }, proj.client),
      proj.domain && h('p', { class: 'cv-project__domain' }, proj.domain)),
    h('div', {},
      proj.description && h('p', { class: 'cv-project__desc' }, proj.description),
      (proj.tags || []).length > 0 && h('ul', { class: 'cv-project__tags' }, proj.tags.map((t) => h('li', {}, t)))))));

  $('#cvSkillSection').hidden = skills.length === 0;
  setChildren($('#cvSkills'), skills.map((s) => h('li', {}, h('strong', {}, s.title), s.desc && h('span', {}, s.desc))));

  setChildren($('#cvEducation'),
    (edu.degree || edu.school) && h('div', { class: 'cv-entry' },
      h('strong', {}, edu.degree || ''), edu.school && h('span', {}, edu.school), edu.details && h('span', {}, edu.details)),
    edu.english && h('div', { class: 'cv-entry' }, h('strong', {}, edu.english)));

  $('#cvCertSection').hidden = certs.length === 0;
  setChildren($('#cvCerts'), certs.map((c) => h('div', { class: 'cv-entry' },
    h('strong', {}, certTitle(c)),
    c.organization && h('span', {}, c.organization),
    (c.code || c.date) && h('span', { class: 'code' }, [c.code, c.date].filter(Boolean).join(' · ')),
    h('button', { type: 'button', class: 'btn btn--sm cv-cert__btn', onClick: () => openCertDialog(c, holder) }, icon('eye'), 'Xem chứng chỉ'))));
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
