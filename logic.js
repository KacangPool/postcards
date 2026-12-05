// Pure date/status logic, shared by the app and logic.test.js. Dates are 'YYYY-MM-DD' strings.
export const LOST_AFTER_DAYS = 60;

export const today = () => new Date().toLocaleDateString('en-CA'); // en-CA formats as YYYY-MM-DD in local time

export function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
}

// 'arrived' | 'draft' (written, not sent) | 'lost' | 'onway'
export function statusOf(card, now = today()) {
  if (card.received_on) return 'arrived';
  if (!card.sent_on) return 'draft';
  return daysBetween(card.sent_on, now) > LOST_AFTER_DAYS ? 'lost' : 'onway';
}

export function transitDays(card) {
  return card.sent_on && card.received_on ? daysBetween(card.sent_on, card.received_on) : null;
}

export function stats(cards) {
  const days = cards.map(transitDays).filter((d) => d !== null);
  if (!days.length) return null;
  return {
    count: days.length,
    avg: Math.round(days.reduce((a, b) => a + b, 0) / days.length),
    min: Math.min(...days),
    max: Math.max(...days),
  };
}
