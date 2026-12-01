const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = (configuredApiBaseUrl || 'http://localhost:3000/api')
    .replace(/\/+$/, '');

export async function askAssistant(message) {
    let response;
    try {
        response = await fetch(`${apiBaseUrl}/chat`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message })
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
