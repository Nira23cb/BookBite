const { HttpError } = require('../middleware/errors');

const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isPhone = (v) => typeof v === 'string' && /^[0-9+\-\s]{7,15}$/.test(v);
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isTime = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

function requireText(value, label, max = 255) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw new HttpError(400, `${label} is required.`);
  if (text.length > max) throw new HttpError(400, `${label} must be ${max} characters or fewer.`);
  return text;
}

function requireInt(value, label, min = 1, max = 1000) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `${label} must be a whole number between ${min} and ${max}.`);
  }
  return n;
}

function parseSlot(date, time) {
  if (!isDate(date)) throw new HttpError(400, 'Choose a valid date.');
  if (!isTime(time)) throw new HttpError(400, 'Choose a valid time.');
  return `${date} ${time}:00`;
}

module.exports = { isEmail, isPhone, isDate, isTime, requireText, requireInt, parseSlot };
