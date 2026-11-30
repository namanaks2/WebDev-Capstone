const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = (configuredApiBaseUrl || 'http://localhost:3000/api')
    .replace(/\/+$/, '');

async function request(path, { method = 'GET', body } = {}) {
    let response;
    try {
        response = await fetch(`${apiBaseUrl}${path}`, {
            method,
            credentials: 'include',
            headers: body === undefined
                ? { Accept: 'application/json' }
                : {
                    Accept: 'application/json',
                    'Content-Type': 'application/json'
                },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
    } catch {
        throw new Error('Unable to connect to the VoteSuraksha API.');
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
        const error = new Error(
            payload?.message || `The request failed with status ${response.status}.`
        );
        error.status = response.status;
        throw error;
    }
    return payload;
}

export const adminApi = {
    listUsers({ page = 1, limit = 100 } = {}) {
        const query = new URLSearchParams({ page: String(page), limit: String(limit) });
        return request(`/admin/users?${query}`);
    },
    createUser(user) {
        return request('/admin/users', { method: 'POST', body: user });
    },
    updateUser(userId, updates) {
        return request(`/admin/users/${encodeURIComponent(userId)}`, {
            method: 'PATCH',
            body: updates
        });
    }
};
