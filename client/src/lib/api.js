export class ApiError extends Error {
  constructor(code, status, fields) {
    super(code);
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

async function request(path, { method = 'GET', body, query } = {}) {
  let url = `/api${path}`;
  if (query) {
    const qs = new URLSearchParams(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    if (qs) url += `?${qs}`;
  }

  let res;
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('NETWORK', 0);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new ApiError(data?.code || 'SERVER_ERROR', res.status, data?.fields);
    // Lets AuthContext drop the session when a cookie expires mid-use.
    if (err.code === 'UNAUTHORIZED') window.dispatchEvent(new Event('mg:unauthorized'));
    throw err;
  }
  return data;
}

export const api = {
  auth: {
    me: () => request('/auth/me'),
    register: (body) => request('/auth/register', { method: 'POST', body }),
    login: (body) => request('/auth/login', { method: 'POST', body }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    preferences: (body) => request('/auth/preferences', { method: 'PATCH', body }),
  },
  entries: {
    list: (query) => request('/entries', { query }),
    create: (body) => request('/entries', { method: 'POST', body }),
    update: (id, body) => request(`/entries/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/entries/${id}`, { method: 'DELETE' }),
    addMargin: (id, text) => request(`/entries/${id}/margins`, { method: 'POST', body: { text } }),
    removeMargin: (id, marginId) => request(`/entries/${id}/margins/${marginId}`, { method: 'DELETE' }),
    todayReturn: (day) => request('/entries/return', { query: { day } }),
    anotherReturn: (day) => request('/entries/return/another', { method: 'POST', body: { day } }),
    stats: (tz) => request('/entries/stats', { query: { tz } }),
    exportAll: () => request('/entries/export'),
  },
};
