// Bilingual (VI / EN) loader and content overlay for index.html.
// TODO: When separate language PDFs exist, update CV_PDF_URLS below to
// 'assets/cv/vo-nguyen-hao-cv-vi.pdf' and 'assets/cv/vo-nguyen-hao-cv-en.pdf'.

export const LANG_STORAGE_KEY = 'portfolio_lang';

export const CV_PDF_URLS = {
  vi: 'assets/cv/vo-nguyen-hao-cv.pdf',
  en: 'assets/cv/vo-nguyen-hao-cv.pdf',
};

const messageCache = new Map();

function storageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function saveLang(lang) {
  try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch { /* ignore */ }
}

export function normalizeLang(value) {
  return /^en$/i.test(String(value || '').trim()) ? 'en' : (/^vi$/i.test(String(value || '').trim()) ? 'vi' : null);
}

/** Priority: ?lang=en|vi -> localStorage -> navigator.language (vi* => vi, else en). */
export function detectInitialLang() {
  const fromQuery = normalizeLang(new URLSearchParams(location.search).get('lang'));
  if (fromQuery) return fromQuery;

  const fromStorage = normalizeLang(storageGet(LANG_STORAGE_KEY));
  if (fromStorage) return fromStorage;

  const navLang = (navigator.languages && navigator.languages[0]) || navigator.language || 'vi';
  return /^vi/i.test(navLang) ? 'vi' : 'en';
}

export async function loadMessages(lang) {
  const safeLang = normalizeLang(lang) || 'vi';
  if (messageCache.has(safeLang)) return messageCache.get(safeLang);
  try {
    const res = await fetch(`assets/i18n/${safeLang}.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    messageCache.set(safeLang, data);
    return data;
  } catch (err) {
    if (safeLang !== 'vi') return loadMessages('vi');
    throw err;
  }
}

export function applyDocumentMeta(lang, messages) {
  document.documentElement.lang = lang;
  if (messages?.meta?.title) document.title = messages.meta.title;
  const desc = document.querySelector('meta[name="description"]');
  if (desc && messages?.meta?.description) desc.setAttribute('content', messages.meta.description);

  const pdfHref = messages?.meta?.cvPdf || CV_PDF_URLS[lang] || CV_PDF_URLS.vi;
  document.querySelectorAll('[data-cv-pdf]').forEach((link) => link.setAttribute('href', pdfHref));
}

/**
 * Produces a localized view of cv_data.json without mutating the source object.
 * Vietnamese mode preserves cv_data.json verbatim (including admin ?preview=1 drafts).
 */
export function localizeCvData(rawData, lang, messages) {
  if (!rawData) return rawData;
  const extras = messages?.projectExtras || {};
  const overlay = lang === 'en' ? messages?.content : null;
  const rawProfile = rawData.profile || {};
  const ovProfile = overlay?.profile || {};

  const profile = {
    ...rawProfile,
    title: ovProfile.title || rawProfile.title,
    subTitle: ovProfile.subTitle || rawProfile.subTitle,
    sincePrefix: ovProfile.sincePrefix || 'từ',
    contact: {
      ...(rawProfile.contact || {}),
      location: ovProfile.location || rawProfile.contact?.location,
    },
    education: {
      ...(rawProfile.education || {}),
      ...(ovProfile.education || {}),
    },
    certifications: (rawProfile.certifications || []).map((cert, idx) => ({
      ...cert,
      ...(ovProfile.certifications?.[idx] || {}),
    })),
    metrics: (rawProfile.metrics || []).map((m, idx) => ({
      ...m,
      label: ovProfile.metrics?.[idx]?.label || m.label,
    })),
    skills: (rawProfile.skills || []).map((s, idx) => ({
      ...s,
      title: ovProfile.skills?.[idx]?.title || s.title,
      desc: ovProfile.skills?.[idx]?.desc || s.desc,
    })),
  };

  const experiences = (rawData.experiences || []).map((exp) => {
    const ov = overlay?.experiences?.[exp.id];
    return ov ? { ...exp, ...ov } : { ...exp };
  });

  const projects = (rawData.projects || []).map((proj, idx) => {
    const id = String(proj.id || idx + 1);
    const ov = overlay?.projects?.[id] || {};
    const extra = extras[id] || {};
    return {
      ...proj,
      ...ov,
      categories: extra.categories || [],
      caseStudy: extra.caseStudy || null,
    };
  });

  const appearance = {
    season: 'noel',
    ...(rawData.appearance || {}),
  };

  return { appearance, profile, experiences, projects };
}
