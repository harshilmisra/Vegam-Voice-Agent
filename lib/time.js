// All scheduling runs on Indian Standard Time regardless of server region.
const IST_MS = 330 * 60 * 1000;
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const istNow = () => new Date(Date.now() + IST_MS); // read with getUTC* methods

export const todayISO = () => istNow().toISOString().slice(0, 10);

export const minutesNowIST = () => {
  const d = istNow();
  return d.getUTCHours() * 60 + d.getUTCMinutes();
};

export const isValidISO = (s) =>
  /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

export function addDaysISO(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const weekday = (iso) => WD[new Date(`${iso}T00:00:00Z`).getUTCDay()];

export function prettyDate(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${WD[d.getUTCDay()].slice(0, 3)}, ${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

// Accepts "HH:MM" or a window like "09:00-12:00" (uses the start time).
export function toMin(hhmm) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function to12h(hhmm) {
  const m = toMin(hhmm);
  if (m == null) return String(hhmm);
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

export function nowISTString() {
  const d = istNow();
  const hm = `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  return `${prettyDate(d.toISOString().slice(0, 10))}, ${to12h(hm)} IST`;
}