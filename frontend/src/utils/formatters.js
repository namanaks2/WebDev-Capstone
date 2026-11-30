export function formatCount(value) {
    return Number.isFinite(value)
        ? value.toLocaleString('en-IN')
        : '—';
}

export function formatPercent(value) {
    return Number.isFinite(value)
        ? `${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}%`
        : '—';
}

export function formatDateTime(value) {
    if (!value) {
        return 'Date unavailable';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return 'Date unavailable';
    }

    return date.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short'
    });
}

export function humanize(value) {
    return typeof value === 'string'
        ? value.replaceAll('_', ' ').replace(/\b\w/g, character => character.toUpperCase())
        : 'Not provided';
}
