import table from './ral-classic.json';

export function lookup(code) {
  const row = table[code];
  if (!row) return null;
  return {
    code,
    hex: row[0],
    name: row[1] || '',
    metallic: row[2] === 1,
  };
}

export function parseRal(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length < 4) return { status: 'incomplete', code: digits };
  const code = digits.slice(0, 4);
  const found = lookup(code);
  if (!found) return { status: 'unknown', code };
  return { status: 'ok', ...found };
}
