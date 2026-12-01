const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = (configuredApiBaseUrl || 'http://localhost:3000/api')
    .replace(/\/+$/, '');

export class RollApiError extends Error {
    constructor(message, status, payload) {
        super(message);
        this.name = 'RollApiError';
        this.status = status;
        this.payload = payload;
    }
}

function errorMessage(payload, status) {
    const validationErrors = payload?.detail?.validation_errors
        ?.flatMap(item => (item.errors || []).map(message => `${item.file}: ${message}`))
        .join(' ');

    return validationErrors
        || payload?.detail?.message
        || payload?.message
        || `The request failed with status ${status}.`;
}

async function request(path, options = {}) {
    let response;
    try {
        response = await fetch(`${apiBaseUrl}${path}`, {
            ...options,
            credentials: 'include',
            headers: {
                Accept: 'application/json',
                ...options.headers
            }
        });
    } catch {
        throw new RollApiError(
            'Unable to connect to the VoteSuraksha API. Check the backend and VITE_API_BASE_URL.',
            null,
            null
        );
    }

    let payload = null;
    try {
        payload = await response.json();
    } catch {
        payload = null;
    }

    if (!response.ok) {
        throw new RollApiError(errorMessage(payload, response.status), response.status, payload);
    }

    return payload;
}

export const rollApi = {
    async compare(previousFile, currentFile) {
        const body = new FormData();
        body.append('previous_file', previousFile);
        body.append('current_file', currentFile);

        return request('/rolls/compare', {
            method: 'POST',
            body
        });
    },

    async listSessions({ page = 1, limit = 20 } = {}) {
        const query = new URLSearchParams({
            page: String(page),
            limit: String(limit)
        });
        return request(`/rolls/sessions?${query}`);
    },

    async getSession(sessionId) {
        return request(`/rolls/sessions/${encodeURIComponent(sessionId)}`);
    },

    async runAiReview(sessionId) {
        return request(`/rolls/sessions/${encodeURIComponent(sessionId)}/ai-review`, {
            method: 'POST'
        });
    },

    async getAiReview(sessionId) {
        return request(`/rolls/sessions/${encodeURIComponent(sessionId)}/ai-review`);
    }
};
