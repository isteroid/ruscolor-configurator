import table from '../data/prices.json';

export function getPrice(ral, textureId) {
  const row = table.items?.[ral];
  if (row && typeof row[textureId] === 'number') {
    return { amount: row[textureId], approximate: false };
  }
  const fallback = table.fallback?.byTexture?.[textureId];
  if (typeof fallback === 'number') {
    return { amount: fallback, approximate: true };
  }
  return { amount: null, approximate: false };
}

export function formatAmount(amount) {
  if (typeof amount !== 'number') return '';
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(amount);
}
