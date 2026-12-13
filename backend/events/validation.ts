import { HttpError } from '../http.js';

function invalid(field: string): never {
  throw new HttpError(400, 'INVALID_INPUT', 'Invalid ' + field + '.');
}

export function fields(input: unknown, allowed: string[]): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => !allowed.includes(key))) invalid('fields');
  return input as Record<string, unknown>;
}

function text(input: unknown, field: string, max: number) {
  if (typeof input !== 'string' || !input.trim() || input.trim().length > max) invalid(field);
  return input.trim();
}

export function quantity(input: unknown, field: string, minimum = 1): number {
  if (typeof input !== 'number' || !Number.isInteger(input) || input < minimum || input > 2147483647) invalid(field);
  return input;
}

function price(input: unknown) {
  if (typeof input !== 'string' || !/^\d{1,10}(\.\d{1,2})?$/.test(input)) invalid('price');
  return input;
}

function timestamp(input: unknown) {
  if (typeof input !== 'string' || !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(input)) invalid('timestamp');
  const date = new Date(input);
  const localDay = new Date(input.slice(0, 10) + 'T00:00:00Z');
  if (!Number.isFinite(localDay.getTime()) || localDay.toISOString().slice(0, 10) !== input.slice(0, 10) ||
      !Number.isFinite(date.getTime()) || date.getUTCFullYear() < 1000 || date.getUTCFullYear() > 9999) invalid('timestamp');
  return date;
}

export function metadata(body: unknown, creating: boolean) {
  const allowed = ['code', 'name', 'venue', 'category', 'startsAt', 'ticketPrice','description','highlights'];
  const data = fields(body, creating ? [...allowed, 'seatsAvailable'] : allowed);
  const code = text(data.code, 'code', 64).toUpperCase();
  if (code.length > 64) invalid('code');
  function optional(key: string) { const value=data[key]; if(value === undefined)return null; if(typeof value !== 'string' || value.length>4000)invalid(key);return value.trim(); }
  return { description:optional('description'), highlights:optional('highlights'), code, name: text(data.name, 'name', 200), venue: text(data.venue, 'venue', 200),
    category: text(data.category, 'category', 80), startsAt: timestamp(data.startsAt), ticketPrice: price(data.ticketPrice) };
}

export function searchFilter(query: unknown) {
  const data = fields(query, ['name','venue','category','dateFrom','dateTo','minPrice','maxPrice']);
  const conditions = ['deleted_at IS NULL', 'starts_at > UTC_TIMESTAMP(3)'];
  const values: (string | Date)[] = [];
  for (const key of ['name', 'venue', 'category'] as const) {
    if (data[key] === undefined) continue;
    conditions.push(key === 'category' ? 'category = ?' : 'LOCATE(?, ' + key + ') > 0');
    values.push(text(data[key], key, key === 'category' ? 80 : 200));
  }
  const from = data.dateFrom === undefined ? undefined : timestamp(data.dateFrom);
  const to = data.dateTo === undefined ? undefined : timestamp(data.dateTo);
  const min = data.minPrice === undefined ? undefined : price(data.minPrice);
  const max = data.maxPrice === undefined ? undefined : price(data.maxPrice);
  if ((from && to && from > to) || (min && max && Number(min) > Number(max))) invalid('range');
  for (const [condition, value] of [['starts_at >= ?', from], ['starts_at <= ?', to],
    ['ticket_price >= ?', min], ['ticket_price <= ?', max]] as const) {
    if (value !== undefined) { conditions.push(condition); values.push(value); }
  }
  return { where: conditions.join(' AND '), values };
}
