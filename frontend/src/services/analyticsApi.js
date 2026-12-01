const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = (configuredApiBaseUrl || 'http://localhost:3000/api')
    .replace(/\/+$/, '');

export async function getAnalytics() {
    let response;
    try {
        response = await fetch(`${apiBaseUrl}/analytics`, {
            credentials: 'include',
            headers: { Accept: 'application/json' }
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
