const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let body;
  try {
    body = await res.json();
  } catch {
    body = {};
  }

  if (!res.ok) {
    const firstDetail = body.details?.[0]?.message;
    const message = firstDetail
      ? `${body.message}: ${firstDetail}`
      : body.message || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return body.data;
}

export const roomieApi = {
  listGroups: () => request('/groups'),
  createGroup: (payload) =>
    request('/groups', { method: 'POST', body: JSON.stringify(payload) }),
  getGroup: (groupId) => request(`/groups/${groupId}`),
  addMember: (groupId, name) =>
    request(`/groups/${groupId}/members`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  listExpenses: (groupId, { category = '', search = '' } = {}) => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (search.trim()) params.set('search', search.trim());
    const qs = params.toString();
    return request(`/groups/${groupId}/expenses${qs ? `?${qs}` : ''}`);
  },
  createExpense: (groupId, payload) =>
    request(`/groups/${groupId}/expenses`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteExpense: (groupId, expenseId) =>
    request(`/groups/${groupId}/expenses/${expenseId}`, { method: 'DELETE' }),

  getBalances: (groupId) => request(`/groups/${groupId}/balances`),
  listSettlements: (groupId) => request(`/groups/${groupId}/settlements`),
  createSettlement: (groupId, payload) =>
    request(`/groups/${groupId}/settlements`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
