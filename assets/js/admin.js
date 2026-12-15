// Admin editor for cv_data.json.
//
// Flow:
// 1. Start from the published cv_data.json (or a saved draft, with a notice).
// 2. Every edit auto-saves a draft to localStorage; public pages show it only at ?preview=1.
// 3. "Đăng lên GitHub" uploads pending images, then commits cv_data.json, after checking
//    that the file on GitHub has not changed since the edit started (no silent overwrite).
// The GitHub token lives only in sessionStorage for this tab.

import { h, icon, setChildren, $, $$ } from './dom.js';
import { DATA_URL, DRAFT_KEY, DRAFT_ASSETS_KEY, fetchPublished, validateCvData, readDraft, readDraftAssets } from './data.js';
import { GitHubRepo, utf8ToBase64 } from './github.js';

const CONFIG_KEY = 'cvAdminConfig'; // { owner, repo, branch, path } in localStorage, never the token
const TOKEN_KEY = 'cvAdminToken';   // sessionStorage only
const DEFAULT_CONFIG = { owner: 'nguyenhao08', repo: 'portfolio', branch: 'main', path: DATA_URL };
const AVATAR_PATH = 'assets/img/avatar.jpg';

const state = {
  data: null,        // object being edited
  baseText: '',      // canonical JSON of the version the current edits started from
  baseSha: null,     // GitHub blob sha of that version, when it was loaded from GitHub
  baseLabel: '',
  assets: {},        // { repoPath: dataURL } images chosen but not uploaded yet
  savedAt: null,
};

const canon = (obj) => JSON.stringify(obj, null, 2);
const clone = (obj) => JSON.parse(JSON.stringify(obj));

// ---------------- Small utilities ----------------

function toast(message, type = 'info') {
  const el = h('div', { class: `toast toast--${type}` }, message);
  $('#toasts').append(el);
  setTimeout(() => el.remove(), type === 'error' ? 9000 : 5000);
}

function storageGet(store, key) {
  try { return store.getItem(key); } catch { return null; }
}
function storageSet(store, key, value) {
  try { store.setItem(key, value); return true; } catch { return false; }
}
function storageRemove(store, key) {
  try { store.removeItem(key); } catch { /* ignore */ }
}

function getPath(obj, path) {
  return path.reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}
function setPath(obj, path, value) {
  let target = obj;
  path.slice(0, -1).forEach((key, i) => {
    if (target[key] == null) target[key] = typeof path[i + 1] === 'number' ? [] : {};
    target = target[key];
  });
  target[path[path.length - 1]] = value;
}

function slugify(text = '') {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
}

async function compressImage(file, maxSize, keepPng) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const png = keepPng && file.type === 'image/png';
  return { dataUrl: canvas.toDataURL(png ? 'image/png' : 'image/jpeg', 0.86), ext: png ? 'png' : 'jpg' };
}

// ---------------- Legacy migration (old admin stored token + drafts differently) ----------------

const LEGACY_ICONS = {
  'fa-solid fa-comments': 'message-square',
  'fa-solid fa-network-wired': 'network',
  'fa-solid fa-shield-halved': 'shield-check',
  'fa-solid fa-briefcase': 'briefcase',
};

function upgradeLegacyData(data, assets) {
  const p = data.profile || {};
  if (typeof p.avatar === 'string' && p.avatar.startsWith('data:')) {
    assets[AVATAR_PATH] = p.avatar;
    p.avatar = AVATAR_PATH;
  }
  if (p.avatar === 'assets/images/avatar.jpg') p.avatar = AVATAR_PATH;
  (p.skills || []).forEach((s) => { if (LEGACY_ICONS[s.icon]) s.icon = LEGACY_ICONS[s.icon]; });
  (p.certifications || []).forEach((c) => {
    if (/iso-27001-certificate\.(jpg|jpeg)$/i.test(c.image || '')) c.image = 'assets/img/iso-27001.webp';
    if (/iso-27001-certificate\.pdf$/i.test(c.pdf || '')) c.pdf = 'assets/img/iso-27001.pdf';
  });
  (data.projects || []).forEach((proj) => {
    if (typeof proj.logo === 'string' && proj.logo.startsWith('data:')) {
      const path = `assets/img/logos/${slugify(proj.client)}.jpg`;
      assets[path] = proj.logo;
      proj.logo = path;
    }
  });
  delete p.currentRole;
  delete p.pmRole;
  return data;
}

function migrateLegacyStorage() {
  const raw = storageGet(localStorage, CONFIG_KEY);
  if (raw) {
    try {
      const cfg = JSON.parse(raw);
      if (cfg.token) {
        if (!storageGet(sessionStorage, TOKEN_KEY)) storageSet(sessionStorage, TOKEN_KEY, cfg.token);
        delete cfg.token;
        toast('Token GitHub cũ đã được gỡ khỏi bộ nhớ lâu dài của trình duyệt. Nên thu hồi token đó trên GitHub và tạo token mới.', 'error');
      }
      if (cfg.path && !cfg.path.endsWith('.json')) cfg.path = DATA_URL;
      storageSet(localStorage, CONFIG_KEY, JSON.stringify(cfg));
    } catch {
      storageRemove(localStorage, CONFIG_KEY);
    }
  }
  const legacyDraft = storageGet(localStorage, 'cv_data_live');
  if (legacyDraft && !storageGet(localStorage, DRAFT_KEY)) {
    try {
      const assets = readDraftAssets();
      const data = upgradeLegacyData(JSON.parse(legacyDraft), assets);
      storageSet(localStorage, DRAFT_KEY, JSON.stringify({ savedAt: new Date().toISOString(), data, legacy: true }));
      storageSet(localStorage, DRAFT_ASSETS_KEY, JSON.stringify(assets));
    } catch { /* unreadable legacy draft: drop it */ }
  }
  storageRemove(localStorage, 'cv_data_live');
  storageRemove(localStorage, 'cv_data_local_draft');
}

// ---------------- Config & connection status ----------------

function readConfig() {
  let saved = {};
  try { saved = JSON.parse(storageGet(localStorage, CONFIG_KEY) || '{}'); } catch { /* ignore */ }
  return { ...DEFAULT_CONFIG, ...saved, token: storageGet(sessionStorage, TOKEN_KEY) || '' };
}

function formConfig() {
  const form = $('#ghForm');
  const get = (name) => form.elements[name].value.trim();
  return { owner: get('owner'), repo: get('repo'), branch: get('branch') || 'main', path: get('path') || DATA_URL, token: get('token') };
}

function saveConfig({ token, ...cfg }) {
  storageSet(localStorage, CONFIG_KEY, JSON.stringify(cfg));
  if (token) storageSet(sessionStorage, TOKEN_KEY, token);
}

function setStatus(kind, text) {
  const pill = $('#ghStatus');
  pill.className = `status-pill${kind ? ` is-${kind}` : ''}`;
  pill.textContent = text;
}

// ---------------- Draft handling ----------------

function isDirty() {
  return canon(state.data) !== state.baseText || Object.keys(state.assets).length > 0;
}

function updateSaveState() {
  const el = $('#saveState');
  if (isDirty()) {
    const when = state.savedAt ? state.savedAt.toLocaleTimeString('vi-VN') : '';
    el.textContent = `Có thay đổi chưa đăng. Bản nháp tự lưu${when ? ` lúc ${when}` : ''}; dùng “Xem trước” để kiểm tra trước khi đăng.`;
  } else {
    el.textContent = `Không có thay đổi chưa đăng. Đang sửa từ ${state.baseLabel || 'dữ liệu hiện có'}.`;
  }
}

function saveDraft() {
  let ok = true;
  if (!isDirty()) {
    storageRemove(localStorage, DRAFT_KEY);
    storageRemove(localStorage, DRAFT_ASSETS_KEY);
  } else {
    ok = storageSet(localStorage, DRAFT_KEY, JSON.stringify({ savedAt: new Date().toISOString(), data: state.data }))
      && storageSet(localStorage, DRAFT_ASSETS_KEY, JSON.stringify(state.assets));
    state.savedAt = new Date();
  }
  if (!ok) toast('Không lưu được bản nháp (bộ nhớ trình duyệt có thể đã đầy).', 'error');
  updateSaveState();
}

let saveTimer;
function changed() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveDraft, 300);
}

function setBase(data, sha, label) {
  state.baseText = canon(data);
  state.baseSha = sha;
  state.baseLabel = label;
  state.data = clone(data);
}

function showDraftNotice(draft) {
  const when = draft.savedAt ? new Date(draft.savedAt).toLocaleString('vi-VN') : '';
  const message = draft.legacy
    ? 'Đang mở bản nháp còn lại từ phiên bản Admin cũ. Nếu không chắc nó mới hơn bản đang đăng, nên bỏ bản này.'
    : `Đang tiếp tục bản nháp chưa đăng${when ? ` (lưu lúc ${when})` : ''}.`;
  setChildren($('#draftNotice'), h('div', { class: 'draft-notice' },
    h('span', {}, message),
    h('div', { class: 'actions-row' },
      h('a', { class: 'btn btn--sm', href: './?preview=1', target: '_blank', rel: 'noopener' }, icon('eye'), 'Xem trước'),
      state.baseText && h('button', { type: 'button', class: 'btn btn--sm', onClick: discardDraft }, 'Bỏ bản nháp, dùng bản đang đăng'))));
}

function discardDraft() {
  if (!state.baseText || !confirm('Bỏ toàn bộ thay đổi chưa đăng?')) return;
  state.data = JSON.parse(state.baseText);
  state.assets = {};
  saveDraft();
  renderAll();
  setChildren($('#draftNotice'));
  toast('Đã bỏ bản nháp.');
}

// ---------------- Form building blocks ----------------

function textField(label, path, opts = {}) {
  const { multiline = false, rows = 3, mono = false, hint, kind, placeholder, wide = false, type = 'text', onChange } = opts;
  const value = getPath(state.data, path);
  const display = kind === 'lines' ? (value || []).join('\n')
    : kind === 'csv' ? (value || []).join(', ')
    : (value ?? '');
  const cls = `input${mono ? ' mono' : ''}`;
  const input = multiline ? h('textarea', { class: cls, rows }) : h('input', { class: cls, type, placeholder });
  input.value = display;
  input.addEventListener('input', () => {
    let v = input.value;
    if (kind === 'lines') v = v.split('\n').map((s) => s.trim()).filter(Boolean);
    else if (kind === 'csv') v = v.split(',').map((s) => s.trim()).filter(Boolean);
    setPath(state.data, path, v);
    onChange?.(v);
    changed();
  });
  return h('label', { class: `field${wide ? ' field--wide' : ''}` },
    h('span', { class: 'field__label' }, label), input, hint && h('span', { class: 'field__hint' }, hint));
}

function checkField(label, path) {
  const input = h('input', { type: 'checkbox' });
  input.checked = Boolean(getPath(state.data, path));
  input.addEventListener('change', () => { setPath(state.data, path, input.checked); changed(); });
  return h('label', { class: 'check' }, input, label);
}

const SEASON_OPTIONS = [
  { value: 'noel', label: 'Noel: Tuần lộc chạy & tuyết rơi' },
  { value: 'tet', label: 'Tết Nguyên Đán: Hoa mai, hoa đào & đèn lồng' },
  { value: 'autumn', label: 'Mùa thu: Hoa anh đào rơi' },
  { value: 'summer', label: 'Mùa hè: Sóng biển & ánh nắng' },
  { value: 'none', label: 'Tắt hiệu ứng (Footer xanh tối giản)' },
];

function selectField(label, path, options, opts = {}) {
  const { defaultValue = '', hint, wide = false, onChange } = opts;
  const current = getPath(state.data, path) || defaultValue;
  const select = h('select', { class: 'input' },
    options.map((opt) => h('option', { value: opt.value, selected: opt.value === current }, opt.label)));
  select.value = current;
  select.addEventListener('change', () => {
    setPath(state.data, path, select.value);
    onChange?.(select.value);
    changed();
  });
  return h('label', { class: `field${wide ? ' field--wide' : ''}` },
    h('span', { class: 'field__label' }, label), select, hint && h('span', { class: 'field__hint' }, hint));
}


function imageField({ label, path, defaultPath, maxSize, keepPng = false, logo = false }) {
  const preview = h('img', { class: `image-field__preview${logo ? ' image-field__preview--logo' : ''}`, alt: '', width: 88, height: 88 });
  const pending = h('span', { class: 'pending-tag' });
  const refresh = () => {
    const p = getPath(state.data, path) || '';
    const src = state.assets[p] || p;
    preview.hidden = !src;
    if (src) preview.src = src;
    pending.textContent = state.assets[p] ? 'Ảnh mới, sẽ tải lên khi đăng' : '';
  };
  const pathField = textField('Đường dẫn trong repo', path, { mono: true, placeholder: defaultPath(), onChange: refresh });
  const pathInput = pathField.querySelector('input');
  const fileInput = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    try {
      const { dataUrl, ext } = await compressImage(file, maxSize, keepPng);
      let target = getPath(state.data, path) || defaultPath();
      if (target.startsWith('data:') || /^https?:/i.test(target)) target = defaultPath();
      target = target.replace(/\.(jpe?g|png|webp)$/i, '') + `.${ext}`;
      setPath(state.data, path, target);
      pathInput.value = target;
      state.assets[target] = dataUrl;
      saveDraft();
      refresh();
      toast('Đã chọn ảnh. Ảnh sẽ được tải lên khi bấm “Đăng lên GitHub”.');
    } catch (error) {
      toast(`Không đọc được ảnh: ${error.message}`, 'error');
    }
  });
  refresh();
  return h('div', { class: 'field field--wide' },
    h('span', { class: 'field__label' }, label),
    h('div', { class: 'image-field' }, preview,
      h('div', { class: 'image-field__controls' }, pathField,
        h('div', { class: 'actions-row' },
          h('button', { type: 'button', class: 'btn btn--sm', onClick: () => fileInput.click() }, icon('image'), 'Chọn ảnh từ máy'),
          pending),
        fileInput)));
}

/** Editable list with add / move / delete. `renderItem(path, item, refreshTitle)` returns the body. */
function listEditor({ path, describe, newItem, renderItem, addLabel }) {
  const list = h('div', { class: 'items' });
  const items = () => {
    let arr = getPath(state.data, path);
    if (!Array.isArray(arr)) { arr = []; setPath(state.data, path, arr); }
    return arr;
  };

  function draw(focusIndex, focusSelector = 'input, textarea, select') {
    const arr = items();
    setChildren(list, arr.map((item, i) => {
      const title = h('span', { class: 'item__title' }, describe(item, i));
      const refreshTitle = () => { title.textContent = describe(item, i); };
      const name = () => describe(item, i);
      return h('div', { class: 'item', dataset: { index: i } },
        h('div', { class: 'item__head' }, title,
          h('div', { class: 'item__tools' },
            h('button', { type: 'button', class: 'btn', 'aria-label': `Đưa “${name()}” lên trên`, disabled: i === 0, dataset: { act: 'up' }, onClick: () => move(i, -1) }, icon('arrow-up')),
            h('button', { type: 'button', class: 'btn', 'aria-label': `Đưa “${name()}” xuống dưới`, disabled: i === arr.length - 1, dataset: { act: 'down' }, onClick: () => move(i, 1) }, icon('arrow-down')),
            h('button', { type: 'button', class: 'btn btn--danger', 'aria-label': `Xoá “${name()}”`, onClick: () => remove(i) }, icon('trash')))),
        h('div', { class: 'item__body' }, renderItem([...path, i], item, refreshTitle)));
    }));
    if (focusIndex != null) {
      const item = list.querySelector(`[data-index="${focusIndex}"]`);
      const target = item?.querySelector(`${focusSelector}:not([disabled])`) || item?.querySelector('input, textarea, select');
      target?.focus();
    }
  }

  function move(i, delta) {
    const arr = items();
    const j = i + delta;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    changed();
    draw(j, `[data-act="${delta < 0 ? 'up' : 'down'}"]`);
  }

  function remove(i) {
    const arr = items();
    if (!confirm(`Xoá “${describe(arr[i], i)}”?`)) return;
    arr.splice(i, 1);
    changed();
    draw();
    addButton.focus();
  }

  const addButton = h('button', {
    type: 'button', class: 'btn btn--sm add-btn',
    onClick: () => { items().push(newItem()); changed(); draw(items().length - 1); },
  }, icon('plus'), addLabel);

  draw();
  return [list, addButton];
}

function group(title, note, ...children) {
  return h('section', { class: 'group' },
    h('div', { class: 'group__head' }, h('h2', {}, title), note && h('p', {}, note)),
    children);
}

// ---------------- Panels ----------------

function renderProfile() {
  setChildren($('#panel-profile'),
    group('Thông tin chính', 'Hiển thị ở đầu portfolio và CV',
      h('div', { class: 'grid-2' },
        textField('Họ và tên', ['profile', 'name']),
        textField('Chữ viết tắt', ['profile', 'initials'], { hint: 'Hiện khi không có ảnh. Để trống sẽ tự lấy từ họ tên.' }),
        textField('Khẩu hiệu', ['profile', 'headline'], { wide: true, hint: 'Dòng ngay dưới tên ở đầu trang portfolio. Mỗi câu kết thúc bằng dấu chấm nằm trên một dòng riêng.' }),
        textField('Chức danh chính', ['profile', 'title']),
        textField('Chức danh phụ', ['profile', 'subTitle']),
        textField('Công ty', ['profile', 'company']),
        textField('Tóm tắt giới thiệu', ['profile', 'summary'], { multiline: true, rows: 5, wide: true }),
        imageField({ label: 'Ảnh đại diện', path: ['profile', 'avatar'], defaultPath: () => AVATAR_PATH, maxSize: 480 }))),
    group('Liên hệ', null,
      h('div', { class: 'grid-2' },
        textField('Khu vực', ['profile', 'contact', 'location']),
        textField('Số điện thoại', ['profile', 'contact', 'phone'], { type: 'tel' }),
        textField('Email', ['profile', 'contact', 'email'], { type: 'email' }),
        textField('LinkedIn', ['profile', 'contact', 'linkedin'], { placeholder: 'https://linkedin.com/in/…' }))),
    group('Hiệu ứng theo mùa (Footer)', 'Chọn không khí hiển thị ở cuối trang Portfolio. Tự lưu vào bản nháp và đăng cùng cv_data.json.',
      h('div', { class: 'grid-2' },
        selectField('Chủ đề mùa ở Footer', ['appearance', 'season'], SEASON_OPTIONS, {
          defaultValue: 'noel',
          wide: true,
          hint: 'Thay đổi có thể kiểm tra ngay bằng nút Xem trước bên dưới và sẽ áp dụng công khai khi bấm “Đăng lên GitHub”.',
        }),
        h('div', { class: 'field--wide actions-row' },
          h('a', { class: 'btn btn--sm', href: './?preview=1#contact', target: '_blank', rel: 'noopener' }, icon('eye'), 'Xem trước Footer ngay')))));
}

function renderExperience() {
  setChildren($('#panel-experience'),
    group('Kinh nghiệm làm việc', 'Thứ tự ở đây là thứ tự hiển thị',
      listEditor({
        path: ['experiences'],
        describe: (e, i) => e.role || `Vị trí ${i + 1}`,
        addLabel: 'Thêm vị trí',
        newItem: () => ({ id: `exp-${Date.now()}`, role: '', company: '', period: '', active: false, duties: [] }),
        renderItem: (path, _item, refreshTitle) => h('div', { class: 'grid-2' },
          textField('Chức danh', [...path, 'role'], { onChange: refreshTitle }),
          textField('Công ty / đơn vị', [...path, 'company']),
          textField('Thời gian', [...path, 'period'], { hint: 'VD: 02/2025 - 06/2026' }),
          h('div', { class: 'field' }, checkField('Vị trí hiện tại', [...path, 'active'])),
          textField('Nhiệm vụ & kết quả', [...path, 'duties'], { kind: 'lines', multiline: true, rows: 5, wide: true, hint: 'Mỗi dòng một gạch đầu dòng.' })),
      })));
}

function renderProjects() {
  setChildren($('#panel-projects'),
    group('Dự án tiêu biểu', 'Hiển thị trên portfolio và CV',
      listEditor({
        path: ['projects'],
        describe: (p, i) => p.client || `Dự án ${i + 1}`,
        addLabel: 'Thêm dự án',
        newItem: () => ({ id: String(Date.now()), client: '', domain: '', logo: '', featured: false, description: '', tags: [] }),
        renderItem: (path, item, refreshTitle) => h('div', { class: 'grid-2' },
          textField('Khách hàng / dự án', [...path, 'client'], { onChange: refreshTitle }),
          textField('Lĩnh vực', [...path, 'domain']),
          textField('Mô tả', [...path, 'description'], { multiline: true, rows: 3, wide: true }),
          textField('Thẻ công nghệ / phạm vi', [...path, 'tags'], { kind: 'csv', wide: true, hint: 'Phân tách bằng dấu phẩy.' }),
          h('div', { class: 'field field--wide' }, checkField('Mở sẵn dự án này khi vào trang (dự án nổi bật đầu tiên)', [...path, 'featured'])),
          imageField({
            label: 'Logo (tuỳ chọn)', path: [...path, 'logo'], maxSize: 240, keepPng: true, logo: true,
            defaultPath: () => `assets/img/logos/${slugify(item.client)}.png`,
          })),
      })));
}

function renderCredentials() {
  setChildren($('#panel-credentials'),
    group('Học vấn', null,
      h('div', { class: 'grid-2' },
        textField('Bằng cấp', ['profile', 'education', 'degree']),
        textField('Trường', ['profile', 'education', 'school']),
        textField('Hệ đào tạo', ['profile', 'education', 'details']),
        textField('Ngoại ngữ', ['profile', 'education', 'english']))),
    group('Chứng chỉ', 'Chứng chỉ đầu tiên hiện ở đầu trang portfolio',
      listEditor({
        path: ['profile', 'certifications'],
        describe: (c, i) => c.title || c.name || `Chứng chỉ ${i + 1}`,
        addLabel: 'Thêm chứng chỉ',
        newItem: () => ({ title: '', name: '', organization: '', course: '', code: '', date: '', image: '', pdf: '' }),
        renderItem: (path, _item, refreshTitle) => h('div', { class: 'grid-2' },
          textField('Tên hiển thị', [...path, 'title'], { onChange: refreshTitle, hint: 'Ghi đúng như trên giấy chứng nhận, VD: Hoàn thành khóa Nhận thức & Đánh giá viên nội bộ ISO/IEC 27001:2022' }),
          textField('Tên ngắn', [...path, 'name'], { hint: 'VD: ISO/IEC 27001:2022' }),
          textField('Đơn vị cấp', [...path, 'organization']),
          textField('Khóa đào tạo', [...path, 'course']),
          textField('Số chứng nhận', [...path, 'code'], { mono: true }),
          textField('Thời gian', [...path, 'date']),
          textField('Ảnh scan (đường dẫn)', [...path, 'image'], { mono: true }),
          textField('File PDF (đường dẫn)', [...path, 'pdf'], { mono: true })),
      })));
}

function renderHighlights() {
  setChildren($('#panel-highlights'),
    group('Số liệu nổi bật', 'Nên giữ 4 số liệu có thật và kiểm chứng được',
      listEditor({
        path: ['profile', 'metrics'],
        describe: (m, i) => [m.number, m.label].filter(Boolean).join(' · ') || `Số liệu ${i + 1}`,
        addLabel: 'Thêm số liệu',
        newItem: () => ({ number: '', label: '' }),
        renderItem: (path, _item, refreshTitle) => h('div', { class: 'grid-2' },
          textField('Số', [...path, 'number'], { onChange: refreshTitle }),
          textField('Mô tả', [...path, 'label'], { onChange: refreshTitle })),
      })),
    group('Năng lực chuyên môn', null,
      listEditor({
        path: ['profile', 'skills'],
        describe: (s, i) => s.title || `Năng lực ${i + 1}`,
        addLabel: 'Thêm năng lực',
        newItem: () => ({ title: '', desc: '' }),
        renderItem: (path, _item, refreshTitle) => h('div', { class: 'grid-2' },
          textField('Tiêu đề', [...path, 'title'], { onChange: refreshTitle }),
          textField('Nội dung', [...path, 'desc'], { multiline: true, rows: 3, wide: true })),
      })));
}

function renderAll() {
  renderProfile();
  renderExperience();
  renderProjects();
  renderCredentials();
  renderHighlights();
  updateSaveState();
}

// ---------------- Tabs ----------------

function initTabs() {
  const tabs = $$('#tabs [role="tab"]');
  const select = (tab, focus = false) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (tab.id === 'tab-json') $('#jsonText').value = canon(state.data);
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in map)) return;
      e.preventDefault();
      select(tabs[(map[e.key] + tabs.length) % tabs.length], true);
    });
  });
}

function initJsonTab() {
  $('#jsonApply').addEventListener('click', () => {
    let parsed;
    try {
      parsed = JSON.parse($('#jsonText').value);
    } catch (error) {
      toast(`JSON sai cú pháp: ${error.message}`, 'error');
      return;
    }
    const errors = validateCvData(parsed);
    if (errors.length) {
      toast(`Dữ liệu chưa hợp lệ: ${errors.join('; ')}`, 'error');
      return;
    }
    state.data = parsed;
    renderAll();
    changed();
    toast('Đã áp dụng JSON vào các form.', 'success');
  });
  $('#jsonReset').addEventListener('click', () => { $('#jsonText').value = canon(state.data); });
}

// ---------------- GitHub actions ----------------

function repoFrom(cfg) {
  return new GitHubRepo({ owner: cfg.owner, repo: cfg.repo, branch: cfg.branch, token: cfg.token });
}

function canonText(text) {
  try { return canon(JSON.parse(text)); } catch { return text; }
}

async function connect(event) {
  event.preventDefault();
  const cfg = formConfig();
  if (!cfg.token) { toast('Cần nhập token GitHub.', 'error'); return; }
  saveConfig(cfg);
  setStatus('busy', 'Đang kết nối…');
  try {
    const file = await repoFrom(cfg).getTextFile(cfg.path);
    if (!file) {
      state.baseSha = null;
      setStatus('ok', `Đã kết nối · chưa có ${cfg.path}`);
      toast(`Chưa có ${cfg.path} trên nhánh ${cfg.branch}; lần đăng đầu sẽ tạo file mới.`);
      return;
    }
    const remote = JSON.parse(file.text);
    const errors = validateCvData(remote);
    if (errors.length) throw new Error(`File trên GitHub không hợp lệ: ${errors.join('; ')}`);
    const sameAsEditor = canon(remote) === canon(state.data);
    if (isDirty() && !sameAsEditor && !confirm('Bạn đang có thay đổi chưa đăng. Tải bản trên GitHub sẽ thay thế các thay đổi đó. Tiếp tục?')) {
      setStatus('ok', `Đã kết nối · ${cfg.owner}/${cfg.repo}`);
      return;
    }
    setBase(remote, file.sha, `GitHub (${cfg.owner}/${cfg.repo}@${cfg.branch})`);
    if (!sameAsEditor) state.assets = {};
    saveDraft();
    renderAll();
    setChildren($('#draftNotice'));
    setStatus('ok', `Đã kết nối · ${cfg.owner}/${cfg.repo}`);
    toast('Đã tải dữ liệu mới nhất từ GitHub.', 'success');
  } catch (error) {
    setStatus('error', 'Lỗi kết nối');
    toast(error.message, 'error');
  }
}

async function publish() {
  const errors = validateCvData(state.data);
  if (errors.length) { toast(`Dữ liệu chưa hợp lệ: ${errors.join('; ')}`, 'error'); return; }
  const cfg = formConfig();
  if (!cfg.token) {
    $('#ghPanel').open = true;
    $('#ghForm').elements.token.focus();
    toast('Cần nhập token GitHub để đăng.', 'error');
    return;
  }
  if (!isDirty() && !confirm('Không có thay đổi so với bản gốc. Vẫn đăng lại?')) return;
  saveConfig(cfg);

  const button = $('#publish');
  button.disabled = true;
  setStatus('busy', 'Đang đăng…');
  try {
    const repo = repoFrom(cfg);
    const latest = await repo.getTextFile(cfg.path);
    const changedRemotely = state.baseSha
      ? latest?.sha !== state.baseSha
      : Boolean(latest) && canonText(latest.text) !== state.baseText;
    if (changedRemotely && !confirm(`${cfg.path} trên GitHub đã thay đổi kể từ lúc bạn bắt đầu sửa (có thể do sửa ở máy khác). Đăng bây giờ sẽ ghi đè các thay đổi đó. Vẫn đăng?`)) {
      setStatus('ok', 'Đã huỷ đăng');
      return;
    }

    const json = canon(state.data);
    for (const [path, dataUrl] of Object.entries(state.assets)) {
      if (json.includes(JSON.stringify(path))) {
        const existing = await repo.getFile(path);
        await repo.putFile(path, dataUrl.split(',')[1], `chore(assets): cập nhật ${path} qua Admin`, existing?.sha);
      }
      delete state.assets[path];
    }

    const message = $('#commitMsg').value.trim() || `content: cập nhật ${cfg.path} qua Admin (${new Date().toLocaleString('vi-VN')})`;
    const sha = await repo.putFile(cfg.path, utf8ToBase64(`${json}\n`), message, latest?.sha);
    setBase(state.data, sha, `GitHub (${cfg.owner}/${cfg.repo}@${cfg.branch})`);
    saveDraft();
    setChildren($('#draftNotice'));
    $('#commitMsg').value = '';
    setStatus('ok', `Đã đăng lúc ${new Date().toLocaleTimeString('vi-VN')}`);
    toast('Đã đăng lên GitHub. Trang công khai cập nhật sau khoảng 1 phút.', 'success');
  } catch (error) {
    saveDraft();
    setStatus('error', 'Đăng thất bại');
    toast(`Đăng thất bại: ${error.message}`, 'error');
  } finally {
    button.disabled = false;
  }
}

function exportJson() {
  const blob = new Blob([`${canon(state.data)}\n`], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: 'cv_data.json' });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---------------- Init ----------------

async function init() {
  initTabs();
  initJsonTab();
  migrateLegacyStorage();

  const cfg = readConfig();
  const form = $('#ghForm');
  for (const key of ['owner', 'repo', 'branch', 'path', 'token']) form.elements[key].value = cfg[key] || '';
  setStatus('', cfg.token ? 'Có token trong tab này, chưa kết nối' : 'Chưa kết nối');
  if (!cfg.token) $('#ghPanel').open = true;

  form.addEventListener('submit', connect);
  $('#forgetToken').addEventListener('click', () => {
    storageRemove(sessionStorage, TOKEN_KEY);
    form.elements.token.value = '';
    setStatus('', 'Chưa kết nối');
    toast('Đã xoá token khỏi tab này.');
  });
  $('#publish').addEventListener('click', publish);
  $('#exportJson').addEventListener('click', exportJson);

  let published = null;
  try {
    published = await fetchPublished();
    setBase(published, null, 'bản đang đăng trên trang');
  } catch (error) {
    toast(`Không tải được ${DATA_URL}: ${error.message}`, 'error');
  }

  const draft = readDraft();
  state.assets = readDraftAssets();
  if (draft && (!published || canon(draft.data) !== state.baseText || Object.keys(state.assets).length)) {
    state.data = clone(draft.data);
    state.savedAt = draft.savedAt ? new Date(draft.savedAt) : null;
    showDraftNotice(draft);
  } else {
    state.assets = {};
    storageRemove(localStorage, DRAFT_KEY);
    storageRemove(localStorage, DRAFT_ASSETS_KEY);
  }

  if (!state.data) {
    state.data = { profile: { name: '' }, experiences: [], projects: [] };
  }
  renderAll();
}

init();
