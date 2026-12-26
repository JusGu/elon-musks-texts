const centralTime = { timeZone: 'America/Chicago' };
const dateFormat = new Intl.DateTimeFormat('en-US', { ...centralTime, dateStyle: 'medium' });
const timeFormat = new Intl.DateTimeFormat('en-US', { ...centralTime, timeStyle: 'short' });

export function parseArchiveDate(value) {
    const match = typeof value === 'string' &&
        value.trim().match(/^(\d{4}-\d{2}-\d{2})\s*(\d{2}:\d{2}:\d{2})\)?\s+\((CST|CDT)\)(?:\s|$)/);
    if (!match) return null;

    const [, day, time, zone] = match;
    const wallTime = new Date(`${day}T${time}Z`);
    if (!Number.isFinite(wallTime.getTime()) || !wallTime.toISOString().startsWith(`${day}T${time}`)) return null;

    const offset = zone === 'CST' ? '-06:00' : '-05:00';
    return { day, timestamp: Date.parse(`${day}T${time}${offset}`) };
}

export function formatArchiveDate(timestamp) {
    return `${dateFormat.format(timestamp)} at ${timeFormat.format(timestamp)}`;
}
