// Half-hour booking slots from 11:00 to 22:30
export const TIME_SLOTS = Array.from({ length: 24 }, (_, i) => {
  const mins = 11 * 60 + i * 30;
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
});

export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

// "2026-12-06 19:00:00" -> "6 Dec 2026, 7:00 pm"
export function formatDateTime(value) {
  const d = new Date(String(value).replace(' ', 'T'));
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export const formatPrice = (n) => `₹${Number(n).toFixed(0)}`;
