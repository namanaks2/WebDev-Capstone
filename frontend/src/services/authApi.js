const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = (configuredApiBaseUrl || 'http://localhost:3000/api')
    .replace(/\/+$/, '');

function getErrorMessage(data, status) {
    return data?.message
        || data?.detail?.message
        || `The request failed with status ${status}.`;
}

async function request(path, { method = 'GET', body, allowUnauthorized = false } = {}) {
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
        throw new Error(
            'Unable to connect to the VoteSuraksha API. Check the backend and VITE_API_BASE_URL.'
        );
    }

    let data = null;
    try {
        data = await response.json();
    } catch {
        data = null;
    }

    if (allowUnauthorized && response.status === 401) {
        return null;
    }

    if (!response.ok) {
        throw new Error(getErrorMessage(data, response.status));
    }

    return data;
}

function requireUser(data) {
    if (!data?.user) {
        throw new Error('The authentication response did not include a user.');
    }

    return data.user;
}

export const authApi = {
    async register({ name, email, password }) {
        const data = await request('/auth/register', {
            method: 'POST',
            body: { name, email, password }
        });
        return requireUser(data);
    },

    async login({ email, password }) {
        const data = await request('/auth/login', {
            method: 'POST',
            body: { email, password }
        });
        return requireUser(data);
    },

    async logout() {
        await request('/auth/logout', { method: 'POST' });
    },

    async getCurrentUser() {
        const data = await request('/auth/me', { allowUnauthorized: true });
        return data ? requireUser(data) : null;
    }
};
