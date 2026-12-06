function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function appendCopy(parent, section, heading) {
  const head = element('div', 'section__head');
  if (section.kicker) head.append(element('p', 'kicker', section.kicker));
  if (section.title) head.append(element(heading, '', section.title));
  if (section.subtitle) head.append(element('p', 'subtitle', section.subtitle));
  if (section.lead) head.append(element('p', 'lead', section.lead));
  for (const paragraph of section.paragraphs || []) {
    head.append(element('p', '', paragraph));
  }
  if (head.childNodes.length) parent.append(head);
}

function appendItems(parent, section) {
  if (!section.items?.length) return;
  const list = element('ul', 'facts');
  for (const item of section.items) {
    const li = document.createElement('li');
    if (item.label) {
      li.append(element('strong', '', item.label));
      if (item.text) li.append(document.createTextNode(` — ${item.text}`));
    } else {
      li.textContent = item.text || '';
    }
    list.append(li);
  }
  parent.append(list);
}

function renderBlock(section, heading) {
  const el = document.createElement('section');
  el.className = heading === 'h1' ? 'section section--hero' : 'section section--block';
  if (section.id) {
    el.id = section.id;
    el.dataset.section = section.id;
  } else {
    el.dataset.section = section.type || 'text';
  }
  appendCopy(el, section, heading);
  appendItems(el, section);
  return el;
}

function fieldControl(field) {
  const type = field.type || 'text';
  const control = type === 'textarea'
    ? document.createElement('textarea')
    : document.createElement('input');
  if (type === 'textarea') control.rows = field.rows || 3;
  else control.type = type;
  control.name = field.name || '';
  if (field.placeholder) control.placeholder = field.placeholder;
  if (field.required) control.required = true;
  if (field.readOnly) control.readOnly = true;
  if (field.autocomplete) control.autocomplete = field.autocomplete;
  if (field.inputmode) control.inputMode = field.inputmode;
  if (field.prefill) control.dataset.prefill = field.prefill;
  return control;
}

function renderConfigurator(section, content) {
  const ui = content.ui || {};
  const formCopy = ui.form || {};
  const el = document.createElement('section');
  el.className = 'section section--configurator';
  if (section.id) {
    el.id = section.id;
    el.dataset.section = section.id;
  } else {
    el.dataset.section = 'configurator';
  }
  appendCopy(el, section, 'h2');

  const config = element('div', 'config');
  config.dataset.hook = 'config';

  const stage = element('div', 'stage');
  const canvas = document.createElement('canvas');
  canvas.dataset.hook = 'canvas';
  if (ui.cubeLabel) canvas.setAttribute('aria-label', ui.cubeLabel);
  const reset = element('button', 'reset', ui.resetView || '');
  reset.type = 'button';
  reset.dataset.hook = 'reset';
  stage.append(canvas, reset);

  const panel = element('div', 'panel');
  const textures = element('div', 'textures');
  textures.dataset.hook = 'textures';
  textures.setAttribute('role', 'group');
  if (ui.textureGroupLabel) textures.setAttribute('aria-label', ui.textureGroupLabel);
  for (const texture of content.textures || []) {
    const button = element('button', '', texture.label || texture.id || '');
    button.type = 'button';
    button.dataset.texture = texture.id || '';
    button.setAttribute('aria-pressed', 'false');
    textures.append(button);
  }

  const ralField = element('label', 'field field--ral');
  ralField.append(element('span', '', ui.ralLabel || ''));
  const ralInput = document.createElement('input');
  ralInput.type = 'text';
  ralInput.inputMode = 'numeric';
  ralInput.autocomplete = 'off';
  ralInput.spellcheck = false;
  ralInput.placeholder = ui.ralPlaceholder || '';
  ralInput.setAttribute('aria-invalid', 'false');
  ralInput.dataset.hook = 'ral-input';
  const hint = element('span', 'hint', ui.ralHint || '');
  hint.id = 'ral-hint';
  const ralError = element('span', 'ral-error', ui.ralError || '');
  ralError.id = 'ral-error';
  ralError.hidden = true;
  ralError.setAttribute('role', 'alert');
  ralInput.setAttribute('aria-describedby', 'ral-hint ral-error');
  const ralName = element('span', 'ral-name', '');
  ralName.hidden = true;
  ralName.dataset.hook = 'ral-name';
  ralField.append(ralInput, hint, ralError, ralName);

  const palette = element('div', 'swatches');
  palette.dataset.hook = 'palette';
  palette.setAttribute('role', 'group');
  if (ui.paletteLabel) palette.setAttribute('aria-label', ui.paletteLabel);
  for (const code of content.palette || []) {
    const swatch = document.createElement('button');
    swatch.type = 'button';
    swatch.dataset.ral = String(code);
    swatch.setAttribute('aria-pressed', 'false');
    palette.append(swatch);
  }

  const price = element('p', 'price');
  price.setAttribute('aria-live', 'polite');
  const priceValue = element('span', 'price__value', '');
  priceValue.dataset.hook = 'price-value';
  const priceUnit = element('span', 'price__unit', ui.priceUnit || '');
  const priceRow = element('span', 'price__row');
  priceRow.append(priceValue, priceUnit);
  const priceNote = element('span', 'price__note', ui.priceApproximate || '');
  priceNote.hidden = true;
  priceNote.dataset.hook = 'price-note';
  price.append(element('span', 'price__caption', ui.priceCaption || ''), priceRow, priceNote);

  const actions = element('div', 'actions');
  const copy = element('button', 'btn btn--ghost', ui.copyLink || '');
  copy.type = 'button';
  copy.dataset.hook = 'copy';
  const quote = element('button', 'btn btn--primary', ui.requestQuote || '');
  quote.type = 'button';
  quote.dataset.hook = 'quote';
  actions.append(copy, quote);

  panel.append(textures, ralField, palette, price, actions);
  config.append(stage, panel);
  el.append(config);
  appendItems(el, section);

  const dialog = document.createElement('dialog');
  dialog.dataset.hook = 'dialog';
  const form = element('form', 'dialog__body');
  form.dataset.hook = 'form';
  const title = element('h2', '', formCopy.title || '');
  title.id = 'quote-title';
  dialog.setAttribute('aria-labelledby', 'quote-title');
  if (formCopy.intro) form.append(title, element('p', 'lead', formCopy.intro));
  else form.append(title);
  const fields = element('div', 'fields');
  for (const field of formCopy.fields || []) {
    const label = element('label', 'field');
    label.append(element('span', '', field.label || ''));
    label.append(fieldControl(field));
    fields.append(label);
  }
  const formActions = element('div', 'dialog__actions');
  const submit = element('button', 'btn btn--primary', formCopy.submit || '');
  submit.type = 'submit';
  const formClose = element('button', 'btn btn--ghost', formCopy.close || '');
  formClose.type = 'button';
  formClose.dataset.hook = 'form-close';
  formActions.append(submit, formClose);
  form.append(fields, formActions);

  const success = element('div', 'dialog__body');
  success.hidden = true;
  success.dataset.hook = 'success';
  success.append(element('p', 'success', formCopy.success || ''));
  const successClose = element('button', 'btn btn--primary', formCopy.close || '');
  successClose.type = 'button';
  successClose.dataset.hook = 'success-close';
  success.append(successClose);
  dialog.append(form, success);
  el.append(dialog);

  return el;
}

export function renderContent(root, content) {
  root.replaceChildren();
  const main = document.createElement('main');
  root.append(main);
  let configurator = null;
  for (const section of content.sections || []) {
    if (section.type === 'configurator') {
      const node = renderConfigurator(section, content);
      main.append(node);
      if (!configurator) configurator = node;
      continue;
    }
    const heading = section.type === 'hero' ? 'h1' : 'h2';
    main.append(renderBlock(section, heading));
  }
  if (!configurator) return {};
  const q = (hook) => configurator.querySelector(`[data-hook="${hook}"]`);
  return {
    config: q('config'),
    canvas: q('canvas'),
    stage: configurator.querySelector('.stage'),
    reset: q('reset'),
    textures: q('textures'),
    ralInput: q('ral-input'),
    ralError: configurator.querySelector('.ral-error'),
    ralName: q('ral-name'),
    palette: q('palette'),
    priceValue: q('price-value'),
    priceUnit: configurator.querySelector('.price__unit'),
    priceNote: q('price-note'),
    copy: q('copy'),
    quote: q('quote'),
    dialog: q('dialog'),
    form: q('form'),
    success: q('success'),
    formClose: q('form-close'),
    successClose: q('success-close'),
  };
}
