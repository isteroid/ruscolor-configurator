import './style.css';
import content from './content.json';
import { renderContent } from './content.js';
import { mountCube } from './scene.js';
import { hasTexture } from './materials.js';
import { lookup, parseRal } from './ral.js';
import { getPrice, formatAmount } from './prices.js';

const ui = content.ui || {};
const app = document.querySelector('#app');
document.documentElement.lang = content.lang || 'ru';

const hero = (content.sections || []).find((section) => section.type === 'hero');
document.title = hero?.title || content.meta?.title || document.title;
setDescription(hero?.subtitle || content.meta?.description || '');

const hooks = renderContent(app, content);

for (const texture of content.textures || []) {
  if (!hasTexture(texture.id)) {
    console.warn(`No material for texture id "${texture.id}"`);
  }
}

const knownTextures = new Set(
  (content.textures || []).map((texture) => texture.id).filter((id) => hasTexture(id)),
);

const defaults = {
  ral: content.defaults?.ral || '9016',
  texture: knownTextures.has(content.defaults?.texture)
    ? content.defaults.texture
    : [...knownTextures][0] || 'glossy',
};

const state = readInitial();
let cube = null;

if (hooks.canvas) {
  try {
    cube = mountCube(hooks.canvas);
  } catch (error) {
    console.error(error);
    showWebglError();
  }
}

paintSwatches();
bind();
publish({ writeUrl: true, normalizeInput: true });

function readInitial() {
  const params = new URLSearchParams(location.search);
  let ral = defaults.ral;
  let texture = defaults.texture;
  const ralParam = params.get('ral');
  const textureParam = params.get('texture');
  if (ralParam) {
    const parsed = parseRal(ralParam);
    if (parsed.status === 'ok') ral = parsed.code;
  }
  if (textureParam && knownTextures.has(textureParam)) texture = textureParam;
  if (!knownTextures.has(texture)) texture = defaults.texture;
  const initial = lookup(ral) ? ral : defaults.ral;
  return { ral: lookup(initial) ? initial : ral, texture };
}

function textureLabel(id) {
  const row = (content.textures || []).find((item) => item.id === id);
  return row?.label || id;
}

function selectionText(quote, code) {
  const template = quote.approximate ? ui.selectionApproxTemplate : ui.selectionTemplate;
  const vars = {
    ral: code,
    texture: textureLabel(state.texture),
    price: formatAmount(quote.amount),
    unit: ui.priceUnit || '',
    note: ui.priceApproximate || '',
  };
  return String(template || '').replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
}

function fillSelection() {
  if (!hooks.form) return;
  const found = lookup(state.ral);
  if (!found) return;
  const quote = getPrice(found.code, state.texture);
  const text = selectionText(quote, found.code);
  for (const field of hooks.form.querySelectorAll('[data-prefill="selection"]')) {
    field.value = text;
  }
}

function writeUrl() {
  const params = new URLSearchParams(location.search);
  params.set('ral', state.ral);
  params.set('texture', state.texture);
  const next = `${location.pathname}?${params.toString()}${location.hash}`;
  const current = `${location.pathname}${location.search}${location.hash}`;
  if (next !== current) history.replaceState(null, '', next);
}

function syncTextures() {
  if (!hooks.textures) return;
  for (const button of hooks.textures.querySelectorAll('[data-texture]')) {
    button.setAttribute('aria-pressed', button.dataset.texture === state.texture ? 'true' : 'false');
  }
}

function syncSwatches() {
  if (!hooks.palette) return;
  for (const button of hooks.palette.querySelectorAll('[data-ral]')) {
    button.setAttribute('aria-pressed', button.dataset.ral === state.ral ? 'true' : 'false');
  }
}

function showPrice(quote) {
  if (!hooks.priceValue) return;
  if (quote.amount == null) {
    hooks.priceValue.textContent = ui.priceMissing || '';
    if (hooks.priceUnit) hooks.priceUnit.hidden = true;
    if (hooks.priceNote) hooks.priceNote.hidden = true;
    return;
  }
  hooks.priceValue.textContent = formatAmount(quote.amount);
  if (hooks.priceUnit) hooks.priceUnit.hidden = false;
  if (hooks.priceNote) hooks.priceNote.hidden = !quote.approximate;
}

function publish({ writeUrl: shouldWriteUrl, normalizeInput }) {
  const found = lookup(state.ral);
  if (!found) return;
  if (cube) {
    cube.setAppearance({
      hex: found.hex,
      textureId: state.texture,
      metallic: found.metallic,
    });
  }
  if (hooks.ralInput && normalizeInput) hooks.ralInput.value = found.code;
  if (hooks.ralName) {
    hooks.ralName.textContent = found.name || '';
    hooks.ralName.hidden = !found.name;
  }
  if (hooks.ralError) hooks.ralError.hidden = true;
  hooks.ralInput?.setAttribute('aria-invalid', 'false');
  syncTextures();
  syncSwatches();
  const quote = getPrice(found.code, state.texture);
  showPrice(quote);
  fillSelection();
  if (hooks.config) {
    hooks.config.dataset.currentRal = found.code;
    hooks.config.dataset.currentTexture = state.texture;
    hooks.config.dataset.amount = quote.amount ?? '';
    hooks.config.dataset.approximate = quote.approximate ? '1' : '0';
  }
  if (shouldWriteUrl) writeUrl();
}

function showUnknown() {
  if (hooks.ralName) hooks.ralName.hidden = true;
  if (hooks.ralError) hooks.ralError.hidden = false;
  hooks.ralInput?.setAttribute('aria-invalid', 'true');
  syncSwatches();
}

function showIncomplete() {
  if (hooks.ralName) hooks.ralName.hidden = true;
  if (hooks.ralError) hooks.ralError.hidden = true;
  hooks.ralInput?.setAttribute('aria-invalid', 'false');
  syncSwatches();
}

function paintSwatches() {
  if (!hooks.palette) return;
  const prefix = ui.ralPrefix || 'RAL';
  for (const button of hooks.palette.querySelectorAll('[data-ral]')) {
    const found = lookup(button.dataset.ral);
    if (!found) {
      button.hidden = true;
      button.disabled = true;
      continue;
    }
    button.style.backgroundColor = found.hex;
    const label = found.name ? `${prefix} ${found.code}, ${found.name}` : `${prefix} ${found.code}`;
    button.title = label;
    button.setAttribute('aria-label', label);
  }
}

function showWebglError() {
  if (!hooks.stage || !ui.webglError) return;
  const note = document.createElement('p');
  note.className = 'stage__error';
  note.textContent = ui.webglError;
  hooks.stage.append(note);
}

function setDescription(text) {
  if (!text) return;
  let tag = document.querySelector('meta[name="description"]');
  if (!tag) {
    tag = document.createElement('meta');
    tag.name = 'description';
    document.head.append(tag);
  }
  tag.content = text;
}

function bind() {
  if (!hooks.ralInput) return;

  hooks.ralInput.addEventListener('input', () => {
    const parsed = parseRal(hooks.ralInput.value);
    if (parsed.status === 'ok') {
      state.ral = parsed.code;
      if (/\D/.test(hooks.ralInput.value)) hooks.ralInput.value = parsed.code;
      publish({ writeUrl: true, normalizeInput: false });
      return;
    }
    if (parsed.status === 'unknown') showUnknown();
    else showIncomplete();
  });

  hooks.textures?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-texture]');
    if (!button || !knownTextures.has(button.dataset.texture)) return;
    state.texture = button.dataset.texture;
    publish({ writeUrl: true, normalizeInput: false });
  });

  hooks.palette?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-ral]');
    if (!button || button.disabled) return;
    const found = lookup(button.dataset.ral);
    if (!found) return;
    state.ral = found.code;
    publish({ writeUrl: true, normalizeInput: true });
  });

  hooks.reset?.addEventListener('click', () => cube?.resetView());

  let copyTimer = 0;
  hooks.copy?.addEventListener('click', async () => {
    const href = location.href;
    try {
      await navigator.clipboard.writeText(href);
    } catch {
      const area = document.createElement('textarea');
      area.value = href;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    if (!hooks.copy) return;
    hooks.copy.textContent = ui.copied || hooks.copy.textContent;
    clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      hooks.copy.textContent = ui.copyLink || '';
    }, 1600);
  });

  hooks.quote?.addEventListener('click', () => {
    fillSelection();
    hooks.dialog?.showModal();
    hooks.form?.querySelector('input, textarea')?.focus();
  });

  hooks.form?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (hooks.form) hooks.form.hidden = true;
    if (hooks.success) hooks.success.hidden = false;
  });

  const closeDialog = () => hooks.dialog?.close();
  hooks.formClose?.addEventListener('click', closeDialog);
  hooks.successClose?.addEventListener('click', closeDialog);
  hooks.dialog?.addEventListener('click', (event) => {
    if (event.target === hooks.dialog) hooks.dialog.close();
  });
  hooks.dialog?.addEventListener('close', () => {
    hooks.form?.reset();
    if (hooks.form) hooks.form.hidden = false;
    if (hooks.success) hooks.success.hidden = true;
    fillSelection();
  });
}
