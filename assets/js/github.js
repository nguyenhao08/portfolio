// Minimal GitHub Contents API client used by the admin page only.
// The token is passed in per instance and never stored by this module.

export class GitHubError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function base64ToUtf8(b64) {
  const binary = atob(b64.replace(/\s/g, ''));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function friendlyMessage(status, apiMessage) {
  if (status === 401) return 'Token không hợp lệ hoặc đã hết hạn.';
  if (status === 403) return 'Token không có quyền ghi vào repo này (cần quyền Contents: Read and write).';
  if (status === 404) return 'Không tìm thấy repo, nhánh hoặc file. Kiểm tra lại owner/repo/branch và quyền của token.';
  if (status === 409) return 'Xung đột: file vừa bị thay đổi ở nơi khác. Tải lại từ GitHub rồi thử lại.';
  if (status === 422) return `GitHub từ chối yêu cầu: ${apiMessage || 'dữ liệu không hợp lệ'}.`;
  return apiMessage || `Lỗi GitHub (HTTP ${status}).`;
}

export class GitHubRepo {
  constructor({ owner, repo, branch, token }) {
    this.owner = owner;
    this.repo = repo;
    this.branch = branch || 'main';
    this.token = token;
  }

  url(path) {
    const encoded = path.split('/').map(encodeURIComponent).join('/');
    return `https://api.github.com/repos/${encodeURIComponent(this.owner)}/${encodeURIComponent(this.repo)}/contents/${encoded}`;
  }

  async request(path, init = {}) {
    const res = await fetch(init.method === 'PUT' ? this.url(path) : `${this.url(path)}?ref=${encodeURIComponent(this.branch)}`, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${this.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    if (res.ok) return res.json();
    let apiMessage = '';
    try { apiMessage = (await res.json()).message; } catch { /* no body */ }
    throw new GitHubError(res.status, friendlyMessage(res.status, apiMessage));
  }

  /** Returns { sha, base64 } or null when the file does not exist yet. */
  async getFile(path) {
    try {
      const file = await this.request(path);
      if (Array.isArray(file)) throw new GitHubError(422, `"${path}" là thư mục, không phải file.`);
      return { sha: file.sha, base64: file.content || '' };
    } catch (error) {
      if (error instanceof GitHubError && error.status === 404) {
        // 404 can also mean "no access"; distinguish by checking the repo itself.
        await this.checkRepoAccess();
        return null;
      }
      throw error;
    }
  }

  async getTextFile(path) {
    const file = await this.getFile(path);
    return file ? { sha: file.sha, text: base64ToUtf8(file.base64) } : null;
  }

  async checkRepoAccess() {
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(this.owner)}/${encodeURIComponent(this.repo)}`, {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${this.token}` },
    });
    if (!res.ok) throw new GitHubError(res.status, friendlyMessage(res.status));
  }

  /** Creates or updates a file. `sha` must be the current blob sha when updating. Returns the new sha. */
  async putFile(path, base64Content, message, sha) {
    const body = { message, content: base64Content, branch: this.branch };
    if (sha) body.sha = sha;
    const result = await this.request(path, { method: 'PUT', body: JSON.stringify(body) });
    return result.content.sha;
  }
}
