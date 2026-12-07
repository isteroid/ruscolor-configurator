# RusColor — конфигуратор порошковых красок

Static MVP: a 10 cm cube with rounded edges, RAL Classic colours, five powder textures, and a price per kilogram. GitHub Pages: https://isteroid.github.io/ruscolor-configurator/

Prices in `data/prices.json` are **placeholder example values**, not a real quote. Replace that file before using the numbers with customers. The shape is described below so a production list can drop in without code changes.

```bash
npm install
npm run dev
npm run build
npm run preview
```

Vite `base` is `/ruscolor-configurator/`.

## How to edit content

All visible copy, section order, and UI settings live in `src/content.json`. The page walks `sections` from top to bottom. Changing text, hiding a block, or moving it is a JSON edit. Cube geometry, materials, price lookup, and layout code stay as they are.

Top-level fields:

- `lang` — page language.
- `meta.title` — browser tab if the hero section is removed.
- `meta.description` — meta description if the hero has no subtitle.
- `defaults.ral`, `defaults.texture` — used when the URL has no value or an unknown one.
- `textures` — `{ "id", "label" }` in toggle order. `id` must match a material: `glossy`, `matte`, `shagreen`, `matte_shagreen`, `muar`.
- `palette` — RAL codes shown as swatches, in that order.
- `ui` — labels, the RAL error, price captions, buttons, form copy, and the two selection templates.
- `sections` — page order. Delete an object to hide that block. Reorder the array to move it.

While a `hero` section exists, its `title` is the on-page header and the browser tab. The header string is `RusColor — порошковые краски`.

Section fields, all optional: `id` (anchor), `kicker`, `title`, `subtitle`, `lead`, `paragraphs` (strings), `items` (`{ "label", "text" }`, joined with an em dash).

Section `type`:

- `hero` — page header. `title` is an `h1`.
- `configurator` — cube and controls. Labels come from `ui`, `textures`, and `palette`. `title`, `lead`, and `paragraphs` render above the tool; `items` render below it. Keep a single configurator section.
- any other type (`text`, `about`, `contacts`, a new name) — a text block. A new block does not need a new component.

`ui.form.fields` is the quote form, in order. A field is `{ "name", "label", "type", "required", "placeholder", "readOnly", "prefill", "autocomplete", "rows" }`. `type` is `text`, `email`, `tel`, or `textarea`. `prefill: "selection"` fills the control from `ui.selectionTemplate`, or from `ui.selectionApproxTemplate` when the price is a fallback. Tokens: `{ral}`, `{texture}`, `{price}`, `{unit}`, `{note}`.

The form does not call a server. Submit only shows `ui.form.success`.

### Prices

`data/prices.json`:

- `items` — object keyed by RAL code. Each value maps a texture id to rubles per kg.
- `fallback.byTexture` — used when that RAL is missing, or when a listed RAL has no number for the texture. The UI then shows `ui.priceApproximate` («ориентировочная цена»).
- `textures` — texture ids the file covers.
- keys starting with `_` are ignored.

### URL

`?ral=9016&texture=shagreen` is read on load. A valid change updates the query with `history.replaceState`. An unknown code typed into the field shows `ui.ralError` and leaves the cube on the last valid colour. Drag the cube to rotate; wheel zoom is off so the page still scrolls.

### Modules

- `src/main.js` — reads the config, renders sections, wires the URL, price, and scene.
- `src/content.js` — turns `sections` into DOM. No Three.js.
- `src/scene.js` — cube, orbit (mouse and touch), lighting, room environment.
- `src/materials.js` — five finishes and one generated normal map.
- `src/ral.js` and `src/ral-classic.json` — RAL Classic code to hex and Russian name.
- `src/prices.js` and `data/prices.json` — ₽/kg lookup.

`src/ral-classic.json` is the RAL Classic register, 216 codes. Hex values are sRGB approximations of physical chips, not spectrophotometer readings. A third array entry `1` marks metallic colours (9006, 9007, 9022, 9023).

### Pages

`.github/workflows/pages.yml` builds `dist` and deploys with `actions/configure-pages`, `actions/upload-pages-artifact`, and `actions/deploy-pages` on every push to `main`. `configure-pages` is called with `enablement: true`, so the first successful run turns Pages on for GitHub Actions (`build_type: workflow`) if it is not already on.
