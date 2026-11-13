// Loading and validating cv_data.json.
// Public pages only ever read the published file. The admin draft in
// localStorage is shown only when the URL has ?preview, so visitors never
// see unpublished edits, and no GitHub token is involved here.

export const DATA_URL = 'cv_data.json';
export const DRAFT_KEY = 'cv_data_draft';          // { savedAt: ISO string, data: CvData }
export const DRAFT_ASSETS_KEY = 'cv_data_draft_assets'; // { [repoPath]: dataURL } for images not pushed yet

let draftAssets = {};

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isPreview() {
  return new URLSearchParams(location.search).has('preview');
}

export function readDraft() {
  const draft = readJson(DRAFT_KEY);
  return draft && draft.data && typeof draft.data === 'object' ? draft : null;
}

export function readDraftAssets() {
  const assets = readJson(DRAFT_ASSETS_KEY);
  return assets && typeof assets === 'object' ? assets : {};
}

/** Resolves an image path, using the not-yet-pushed copy while previewing a draft. */
export function assetUrl(path) {
  if (!path) return '';
  return draftAssets[path] || path;
}

export async function fetchPublished() {
  const res = await fetch(DATA_URL, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Không tải được ${DATA_URL} (HTTP ${res.status})`);
  return res.json();
}

/** Returns a list of human-readable problems; empty list means the data is usable. */
export function validateCvData(data) {
  const errors = [];
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const checkArray = (value, path) => {
    if (value !== undefined && !Array.isArray(value)) errors.push(`${path} phải là danh sách`);
  };
  if (!isObj(data)) return ['Dữ liệu gốc phải là một object JSON'];
  if (!isObj(data.profile)) return ['Thiếu mục "profile"'];
  const p = data.profile;
  if (!p.name || typeof p.name !== 'string') errors.push('Thiếu "profile.name"');
  for (const key of ['metrics', 'skills', 'certifications']) checkArray(p[key], `profile.${key}`);
  checkArray(data.experiences, 'experiences');
  checkArray(data.projects, 'projects');
  (data.experiences || []).forEach((e, i) => {
    if (!isObj(e) || !e.role) errors.push(`experiences[${i}] thiếu "role"`);
    else checkArray(e.duties, `experiences[${i}].duties`);
  });
  (data.projects || []).forEach((proj, i) => {
    if (!isObj(proj) || !proj.client) errors.push(`projects[${i}] thiếu "client"`);
    else checkArray(proj.tags, `projects[${i}].tags`);
  });
  return errors;
}

export async function loadCvData() {
  if (isPreview()) {
    const draft = readDraft();
    if (draft && validateCvData(draft.data).length === 0) {
      draftAssets = readDraftAssets();
      return { data: draft.data, source: 'draft', savedAt: draft.savedAt };
    }
  }
  const data = await fetchPublished();
  const errors = validateCvData(data);
  if (errors.length) throw new Error(`Dữ liệu không hợp lệ: ${errors.join('; ')}`);
  return { data, source: 'published' };
}

/** In preview mode, re-render whenever the admin tab saves a new draft. */
export function onDraftChange(callback) {
  if (!isPreview()) return;
  window.addEventListener('storage', (event) => {
    if (event.key !== DRAFT_KEY && event.key !== DRAFT_ASSETS_KEY) return;
    const draft = readDraft();
    if (!draft || validateCvData(draft.data).length) return;
    draftAssets = readDraftAssets();
    callback(draft.data, draft.savedAt);
  });
}

// ---- Formatting helpers shared by the renderers ----

export function phoneHref(phone = '') {
  const digits = phone.replace(/[^\d+]/g, '');
  return digits ? `tel:${digits}` : '';
}

export function linkedinUrl(value = '') {
  const v = value.trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  if (/linkedin\.com/i.test(v)) return `https://${v.replace(/^\/+/, '')}`;
  return `https://www.linkedin.com/in/${v.replace(/^\/+|\/+$/g, '')}/`;
}

export function linkedinHandle(value = '') {
  return value
    .replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//i, '')
    .replace(/^(www\.)?linkedin\.com\/in\//i, '')
    .replace(/\/+$/, '');
}

export function primaryCert(profile) {
  return (profile.certifications || [])[0] || null;
}
