#!/usr/bin/env node
'use strict';
/*
  Jednoduchý generátor viacjazyčného blogu – bez ďalších knižníc, stačí Node.js.

  Príkazy:
    node blog.js build                                   vygeneruje web do priečinka docs/
    node blog.js watch                                   to isté + znova pri každej zmene súborov
    node blog.js new <kategória> "Slovenský názov" ["English title"]
                                                         vytvorí nový článok (SK aj EN súbor)

  Kategórie: pozri site.config.json (recipes, diary, languages).
  Nový jazyk (napr. španielčina "es"): pridaj ho do "languages" v site.config.json
  a vytvor priečinok content/es/ – texty rozhrania pre sk, en aj es sú už pripravené nižšie.

  Recepty: do hlavičky článku môžeš pridať  prep: 10 min  /  cook: 20 min  /  servings: 4
  Časť od nadpisu "## Ingrediencie" (alebo "## Ingredients") sa zobrazí ako kartička receptu
  s odškrtávacími ingredienciami a krokmi.
*/
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const CONTENT = path.join(ROOT, 'content');
const ASSETS = path.join(ROOT, 'assets');
const OUT = path.join(ROOT, 'docs');

const UI = {
  sk: {
    home: 'Domov', topics: 'Témy', latest: 'Čerstvé z klávesnice', newest: 'Čerstvo z rúry 🔥',
    empty: 'Zatiaľ tu je ticho. Užívame si ho, kým sa dá.',
    back: '← Späť na úvod', more: 'Ak ťa to bavilo, toto ťa bude baviť tiež', catDir: 'kategoria', seeAll: 'Ukáž všetko',
    readThis: 'Prečítať tento článok po slovensky', readMore: 'Chcem čítať ďalej',
    search: 'Hľadať', searchSlug: 'hladat', searchPh: 'Halušky? Paella? Spánok? Skús to…', noResults: 'Nič. Ani omrvinka. 🤷‍♀️ Skús iné slovo.',
    jump: 'Dosť rečí, chcem recept!', recipe: 'Recept', prep: 'Príprava', cook: 'Varenie', servings: 'Porcie',
    print: 'Vytlačiť na chladničku', awake: 'Displej, nezaspávaj!',
    checkHint: 'Ťukaj a odškrtávaj – nech vieš, kde si skončila, aj keď ťa niekto (alebo niečo) vyruší.', reset: 'Začať odznova',
    share: 'Pošli to ďalej', copied: 'Odkaz skopírovaný ✓', toc: 'Čo ťa tu čaká', newer: 'Novší článok', older: 'Starší článok',
    toTop: 'Späť hore', hello: 'Ahoj, ¡hola, hello! 👋', menu: 'Témy', close: 'Zavrieť', language: 'Jazyk',
    like: 'Páčilo sa mi to', comments: 'Komentáre', noComments: 'Zatiaľ ticho. Napíš prvý komentár!',
    cName: 'Meno alebo prezývka', cBody: 'Tvoj komentár', cSend: 'Odoslať komentár', cSending: 'Posielam…',
    cSent: 'Ďakujem! 💛 Komentár sa zobrazí, keď ho schválim.', cError: 'Ups, niečo sa pokazilo. Skús to o chvíľu znova.',
    cLoadError: 'Komentáre sa teraz nepodarilo načítať.',
    minRead: (n) => `☕ ${n} min čítania`,
    count: (n) => (n === 1 ? '1 článok' : n >= 2 && n <= 4 ? `${n} články` : `${n} článkov`),
  },
  en: {
    home: 'Home', topics: 'Topics', latest: 'Fresh off the keyboard', newest: 'Hot out of the oven 🔥',
    empty: "It's quiet here for now. We're enjoying it while it lasts.",
    back: '← Back to home', more: "If you liked that, you'll like these", catDir: 'category', seeAll: 'Show me everything',
    readThis: 'Read this post in English', readMore: 'Keep reading',
    search: 'Search', searchSlug: 'search', searchPh: 'Dumplings? Paella? Sleep? Try it…', noResults: 'Nothing. Not a crumb. 🤷‍♀️ Try another word.',
    jump: 'Enough talk, show me the recipe!', recipe: 'Recipe', prep: 'Prep', cook: 'Cook', servings: 'Servings',
    print: 'Print it for the fridge', awake: 'Screen, stay awake!',
    checkHint: 'Tap to tick things off – so you know where you were when someone (or something) interrupts.', reset: 'Start over',
    share: 'Pass it on', copied: 'Link copied ✓', toc: "What's coming up", newer: 'Newer post', older: 'Older post',
    toTop: 'Back to top', hello: 'Ahoj, ¡hola, hello! 👋', menu: 'Topics', close: 'Close', language: 'Language',
    like: 'I loved this', comments: 'Comments', noComments: 'All quiet so far. Be the first to say something!',
    cName: 'Name or nickname', cBody: 'Your comment', cSend: 'Post comment', cSending: 'Sending…',
    cSent: 'Thank you! 💛 Your comment will appear once I approve it.', cError: 'Oops, something went wrong. Try again in a moment.',
    cLoadError: "Comments couldn't be loaded right now.",
    minRead: (n) => `☕ ${n} min read`,
    count: (n) => (n === 1 ? '1 post' : `${n} posts`),
  },
  es: {
    home: 'Inicio', topics: 'Temas', latest: 'Recién salido del teclado', newest: 'Recién salido del horno 🔥',
    empty: 'Por ahora aquí hay silencio. Lo disfrutamos mientras dure.',
    back: '← Volver al inicio', more: 'Si te gustó, esto también te gustará', catDir: 'categoria', seeAll: 'Enséñamelo todo',
    readThis: 'Leer esta entrada en español', readMore: 'Quiero seguir leyendo',
    search: 'Buscar', searchSlug: 'buscar', searchPh: '¿Halušky? ¿Paella? ¿Dormir? Prueba…', noResults: 'Nada. Ni una miga. 🤷‍♀️ Prueba con otra palabra.',
    jump: '¡Basta de cháchara, quiero la receta!', recipe: 'Receta', prep: 'Preparación', cook: 'Cocción', servings: 'Raciones',
    print: 'Imprimir para la nevera', awake: '¡Pantalla, no te duermas!',
    checkHint: 'Toca para tachar – así sabrás dónde ibas cuando alguien (o algo) te interrumpa.', reset: 'Empezar de nuevo',
    share: 'Pásalo', copied: 'Enlace copiado ✓', toc: 'Lo que te espera', newer: 'Entrada más reciente', older: 'Entrada anterior',
    toTop: 'Volver arriba', hello: 'Ahoj, ¡hola, hello! 👋', menu: 'Temas', close: 'Cerrar', language: 'Idioma',
    like: 'Me ha encantado', comments: 'Comentarios', noComments: 'De momento, silencio. ¡Rompe el hielo!',
    cName: 'Nombre o apodo', cBody: 'Tu comentario', cSend: 'Enviar comentario', cSending: 'Enviando…',
    cSent: '¡Gracias! 💛 Tu comentario aparecerá en cuanto lo apruebe.', cError: 'Uy, algo ha fallado. Inténtalo de nuevo en un momento.',
    cLoadError: 'Ahora mismo no se han podido cargar los comentarios.',
    minRead: (n) => `☕ ${n} min de lectura`,
    count: (n) => (n === 1 ? '1 entrada' : `${n} entradas`),
  },
};

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  pot: '<path d="M4 11h16v2a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7z"/><path d="M2 11h20"/><path d="M9 4.5c0 1-1 1.5-1 2.5M13 4.5c0 1-1 1.5-1 2.5M17 4.5c0 1-1 1.5-1 2.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  share: '<path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
};
const icon = (n) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;

// ---------- helpers ----------

function readConfig() {
  const raw = fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8').replace(/^﻿/, '');
  return JSON.parse(raw);
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function slugify(s) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function normalize(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ');
}

function ui(lang) { return UI[lang] || UI.en; }

function parseFrontMatter(src) {
  src = src.replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const m = src.match(/^---\n([\s\S]*?)\n---[ \t]*\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 1) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (/^(".*"|'.*')$/.test(val)) val = val.slice(1, -1);
    data[key] = val;
  }
  return { data, body: m[2] };
}

function imgSrc(src, rel) {
  if (/^(https?:|data:|\/)/i.test(src)) return src;
  return rel + '../' + src.replace(/^\.?\/+/, '');
}

// ---------- markdown (the common subset) ----------

function inline(text, rel) {
  let s = esc(text);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => `<img src="${imgSrc(src, rel)}" alt="${alt}" loading="lazy">`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) =>
    `<a href="${href}"${/^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`);
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>');
  return s;
}

/* opts: { ids: Set (unique heading ids), toc: [] (collects h2), interactive: bool (tickable list items) } */
function markdown(md, rel, opts = {}) {
  const ids = opts.ids || new Set();
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let para = [], list = null, quote = [];
  const item = (text) => opts.interactive
    ? `<li><label class="check"><input type="checkbox"><span>${inline(text, rel)}</span></label></li>`
    : `<li>${inline(text, rel)}</li>`;
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(' '), rel)}</p>`); para = []; } };
  const flushList = () => {
    if (list) { out.push(`<${list.type}>${list.items.map(item).join('')}</${list.type}>`); list = null; }
  };
  const flushQuote = () => { if (quote.length) { out.push(`<blockquote>${markdown(quote.join('\n'), rel, { ids })}</blockquote>`); quote = []; } };
  const flushAll = () => { flushPara(); flushList(); flushQuote(); };

  for (const raw of lines) {
    const line = raw.trimEnd();
    let m;
    if (/^>/.test(line)) { flushPara(); flushList(); quote.push(line.replace(/^>\s?/, '')); continue; }
    flushQuote();
    if (!line.trim()) { flushPara(); flushList(); continue; }
    if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
      flushAll();
      const lvl = Math.max(2, m[1].length);
      let id = slugify(m[2]) || 'sekcia';
      while (ids.has(id)) id += '-2';
      ids.add(id);
      if (lvl === 2 && opts.toc) opts.toc.push({ id, text: m[2] });
      out.push(`<h${lvl} id="${id}">${inline(m[2], rel)}</h${lvl}>`);
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) { flushAll(); out.push('<hr>'); continue; }
    if ((m = line.match(/^\s*[-*+]\s+(.*)$/))) {
      flushPara();
      if (!list || list.type !== 'ul') { flushList(); list = { type: 'ul', items: [] }; }
      list.items.push(m[1]);
      continue;
    }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) {
      flushPara();
      if (!list || list.type !== 'ol') { flushList(); list = { type: 'ol', items: [] }; }
      list.items.push(m[1]);
      continue;
    }
    if (list && /^\s{2,}\S/.test(raw)) { list.items[list.items.length - 1] += ' ' + line.trim(); continue; }
    flushList();
    para.push(line.trim());
  }
  flushAll();
  return out.join('\n');
}

// ---------- content ----------

function loadContent(config) {
  const site = {};
  for (const lang of Object.keys(config.languages)) {
    const dir = path.join(CONTENT, lang);
    const items = [];
    const reserved = new Set(['index', ui(lang).catDir, ui(lang).searchSlug]);
    if (fs.existsSync(dir)) {
      for (const file of fs.readdirSync(dir).filter((f) => /\.md$/i.test(f)).sort()) {
        const { data, body } = parseFrontMatter(fs.readFileSync(path.join(dir, file), 'utf8'));
        if (String(data.draft).toLowerCase() === 'true') continue;
        const key = file.replace(/\.md$/i, '');
        const dateMatch = key.match(/^(\d{4}-\d{2}-\d{2})/);
        const item = {
          key, lang, body, data,
          type: data.type === 'page' ? 'page' : 'post',
          title: data.title || key,
          date: data.date || (dateMatch ? dateMatch[1] : ''),
          category: data.category || '',
          summary: data.summary || '',
          image: data.image || '',
          minutes: Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200)),
        };
        item.slug = slugify(data.slug || item.title) || slugify(key) || 'post';
        while (reserved.has(item.slug)) item.slug += '-1';
        reserved.add(item.slug);
        if (item.type === 'post' && !config.categories[item.category]) {
          console.warn(`⚠  ${lang}/${file}: neznáma kategória "${item.category}" (povolené: ${Object.keys(config.categories).join(', ')})`);
        }
        items.push(item);
      }
    }
    items.sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key));
    site[lang] = {
      posts: items.filter((i) => i.type === 'post'),
      pages: items.filter((i) => i.type === 'page'),
      byKey: new Map(items.map((i) => [i.key, i])),
    };
  }
  return site;
}

// ---------- small building blocks ----------

function catInfo(config, lang, key) {
  const c = config.categories[key];
  if (!c) return null;
  const name = c[lang] || c.en || key;
  const desc = c.desc ? (c.desc[lang] || c.desc.en || '') : '';
  return { key, name, desc, emoji: c.emoji || '', slug: slugify(name) || key, idx: Object.keys(config.categories).indexOf(key) % 6 };
}

function catHref(ctx, key, rel) {
  const c = catInfo(ctx.config, ctx.lang, key);
  return `${rel}${ui(ctx.lang).catDir}/${c.slug}.html`;
}

function formatDate(date, locale) {
  if (!date) return '';
  const d = new Date(date + 'T12:00:00');
  if (isNaN(d)) return date;
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
}

function badge(ctx, key, rel) {
  const c = catInfo(ctx.config, ctx.lang, key);
  if (!c) return '';
  return `<a class="badge cat-${c.idx}" href="${catHref(ctx, key, rel)}">${c.emoji} ${esc(c.name)}</a>`;
}

function meta(ctx, post) {
  const parts = [formatDate(post.date, ctx.config.languages[ctx.lang].locale), ui(ctx.lang).minRead(post.minutes)].filter(Boolean);
  return parts.map(esc).join(' · ');
}

function cover(ctx, post, rel) {
  return post.image ? `<img src="${imgSrc(post.image, rel)}" alt="" loading="lazy">` : '';
}

function card(ctx, post, rel) {
  const href = `${rel}${post.slug}.html`;
  return `<article class="card${post.image ? ' has-img' : ''}">
  ${post.image ? `<a class="cover" href="${href}" tabindex="-1" aria-hidden="true">${cover(ctx, post, rel)}</a>` : ''}
  <div class="card-body">
    ${badge(ctx, post.category, rel)}
    <h3><a href="${href}">${esc(post.title)}</a></h3>
    ${post.summary ? `<p class="summary">${esc(post.summary)}</p>` : ''}
    <p class="meta">${meta(ctx, post)}</p>
  </div>
</article>`;
}

function grid(ctx, posts, rel) {
  if (!posts.length) return `<p class="empty">${esc(ui(ctx.lang).empty)}</p>`;
  return `<div class="grid">${posts.map((p) => card(ctx, p, rel)).join('\n')}</div>`;
}

function chips(ctx, rel, activeKey) {
  return `<div class="chips">${Object.keys(ctx.config.categories).map((k) => {
    const c = catInfo(ctx.config, ctx.lang, k);
    const on = k === activeKey;
    return `<a class="chip cat-${c.idx}${on ? ' active' : ''}" href="${catHref(ctx, k, rel)}"${on ? ' aria-current="page"' : ''}>${c.emoji} ${esc(c.name)}</a>`;
  }).join('')}</div>`;
}

function aboutPage(ctx) {
  return ctx.site[ctx.lang].pages.find((p) => p.data.nav !== 'false');
}

// ---------- layout ----------

function layout(ctx, { rel, title, description, body, active, switchHref, progress }) {
  const { config, lang, site } = ctx;
  const L = config.languages[lang];
  const t = ui(lang);
  const langs = Object.keys(config.languages);
  const hrefFor = (l) => (switchHref ? switchHref(l) : `${rel}../${l}/index.html`);
  const cats = Object.keys(config.categories);
  const counts = (k) => site[lang].posts.filter((p) => p.category === k).length;
  const about = aboutPage(ctx);

  const navLink = (href, label, on) => `<a href="${href}"${on ? ' class="active" aria-current="page"' : ''}>${label}</a>`;
  const nav = [
    navLink(`${rel}index.html`, esc(t.home), active === 'home'),
    ...cats.map((k) => { const c = catInfo(config, lang, k); return navLink(catHref(ctx, k, rel), esc(c.name), active === 'cat:' + k); }),
    ...site[lang].pages.filter((p) => p.data.nav !== 'false').map((p) => navLink(`${rel}${p.slug}.html`, esc(p.title), active === 'page:' + p.key)),
  ].join('');

  const switches = `<div class="lang-group" role="group" aria-label="${esc(t.language)}">${langs.map((l) => {
    const label = esc(config.languages[l].label || l.toUpperCase());
    return l === lang
      ? `<span class="lang-switch active" aria-current="true">${label}</span>`
      : `<a class="lang-switch" href="${hrefFor(l)}" hreflang="${l}" lang="${l}">${label}</a>`;
  }).join('')}</div>`;

  // mobile bottom tab bar (thumb zone)
  const firstCat = cats[0];
  const tab = (href, ic, label, on, extra = '') =>
    `<a class="tab${on ? ' active' : ''}" href="${href}"${on ? ' aria-current="page"' : ''}${extra}>${icon(ic)}<span>${esc(label)}</span></a>`;
  const tabs = [
    tab(`${rel}index.html`, 'home', t.home, active === 'home'),
    firstCat ? tab(catHref(ctx, firstCat, rel), 'pot', catInfo(config, lang, firstCat).name, active === 'cat:' + firstCat) : '',
    tab(`${rel}${t.searchSlug}.html`, 'search', t.search, active === 'search'),
    tab(`${rel}index.html#temy`, 'grid', t.menu, /^cat:/.test(active || '') && active !== 'cat:' + firstCat, ' data-open-sheet'),
    about ? tab(`${rel}${about.slug}.html`, 'user', about.title, active === 'page:' + about.key) : '',
  ].filter(Boolean);

  const sheet = `<dialog class="sheet" id="sheet" aria-labelledby="sheet-title">
  <div class="sheet-inner">
    <div class="sheet-grip" aria-hidden="true"></div>
    <div class="sheet-head">
      <h2 id="sheet-title">${esc(t.menu)}</h2>
      <button type="button" class="icon-btn" data-close-sheet aria-label="${esc(t.close)}">${icon('close')}</button>
    </div>
    <nav class="sheet-list">
      ${cats.map((k) => { const c = catInfo(config, lang, k); return `<a class="sheet-item cat-${c.idx}" href="${catHref(ctx, k, rel)}"><span class="sheet-emoji">${c.emoji}</span><span class="sheet-name">${esc(c.name)}</span><small>${esc(t.count(counts(k)))}</small></a>`; }).join('')}
      ${site[lang].pages.map((p) => `<a class="sheet-item" href="${rel}${p.slug}.html"><span class="sheet-emoji">💬</span><span class="sheet-name">${esc(p.title)}</span></a>`).join('')}
    </nav>
    <div class="sheet-lang">
      <span>${esc(t.language)}</span>
      ${langs.map((l) => (l === lang
        ? `<span class="lang-pill active" aria-current="true">${esc(config.languages[l].label || l)}</span>`
        : `<a class="lang-pill" href="${hrefFor(l)}" hreflang="${l}" lang="${l}">${esc(config.languages[l].label || l)}</a>`)).join('')}
    </div>
  </div>
</dialog>`;

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title ? `${title} · ${L.title}` : L.title)}</title>
<meta name="description" content="${esc(description || L.tagline)}">
<meta name="theme-color" content="#ffffff">
<meta name="color-scheme" content="light">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🌱</text></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;1,400;1,500&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${rel}../assets/style.css">
<script src="${rel}../assets/site.js" defer></script>
</head>
<body>
${progress ? '<div class="progress" data-progress aria-hidden="true"></div>' : ''}
<a class="skip" href="#main">${lang === 'sk' ? 'Preskočiť na obsah' : lang === 'es' ? 'Saltar al contenido' : 'Skip to content'}</a>
<header class="site-header">
  <div class="container header-top">
    <a class="brand" href="${rel}index.html">${esc(L.title)}</a>
    <nav class="nav" aria-label="${esc(t.topics)}">${nav}</nav>
    <a class="icon-btn header-search" href="${rel}${t.searchSlug}.html" aria-label="${esc(t.search)}">${icon('search')}</a>
    ${switches}
  </div>
</header>
<main id="main" class="container">
${body}
</main>
<footer class="site-footer">
  <div class="container footer-inner">
    <span class="footer-food" aria-hidden="true"><img src="${rel}../assets/halusky.svg" alt=""><img src="${rel}../assets/paella.svg" alt=""></span>
    <span>© ${new Date().getFullYear()} ${esc(config.author)} · ${esc(L.tagline)}</span>
  </div>
</footer>
<button type="button" class="to-top" data-top aria-label="${esc(t.toTop)}">${icon('up')}</button>
<nav class="tabbar" aria-label="${esc(t.menu)}" style="--tabs:${tabs.length}">${tabs.join('')}</nav>
${sheet}
</body>
</html>
`;
}

// ---------- pages ----------

function renderHome(ctx) {
  const { config, lang, site } = ctx;
  const L = config.languages[lang];
  const t = ui(lang);
  const posts = site[lang].posts;
  const [featured, ...rest] = posts;
  const about = aboutPage(ctx);
  const parts = [];

  parts.push(`<section class="intro">
  <img class="deco deco-paella" src="../assets/paella.svg" alt="" aria-hidden="true">
  <img class="deco deco-halusky" src="../assets/halusky.svg" alt="" aria-hidden="true">
  <h1 class="sr-only">${esc(L.title)}</h1>
  <p class="intro-line">${esc(L.tagline)}</p>
</section>`);

  if (featured) {
    const href = `${featured.slug}.html`;
    parts.push(`<article class="feature${featured.image ? ' has-img' : ''}">
  ${featured.image ? `<a class="feature-cover" href="${href}" tabindex="-1" aria-hidden="true">${cover(ctx, featured, '')}</a>` : ''}
  <div class="feature-body">
    <p class="kicker">${esc(t.newest)}</p>
    <h2><a href="${href}">${esc(featured.title)}</a></h2>
    ${featured.summary ? `<p class="summary">${esc(featured.summary)}</p>` : ''}
    <p class="meta">${badge(ctx, featured.category, '')} <span>${meta(ctx, featured)}</span></p>
    <a class="more-link" href="${href}">${esc(t.readMore)} <span aria-hidden="true">→</span></a>
  </div>
</article>`);
  }

  parts.push(`<section id="temy" aria-labelledby="temy-h">
  <h2 class="section-title" id="temy-h">${esc(t.topics)}</h2>
  <div class="topics">${Object.keys(config.categories).map((k) => {
    const c = catInfo(config, lang, k);
    const n = posts.filter((p) => p.category === k).length;
    return `<a class="topic cat-${c.idx}" href="${catHref(ctx, k, '')}">
    <span class="topic-emoji">${c.emoji}</span>
    <span class="topic-name">${esc(c.name)}</span>
    <span class="topic-count">${esc(t.count(n))}</span>
  </a>`;
  }).join('\n')}</div>
</section>`);

  if (rest.length) {
    parts.push(`<section>
  <h2 class="section-title">${esc(t.latest)}</h2>
  ${grid(ctx, rest.slice(0, 6), '')}
</section>`);
  }

  // magazine-style rows per topic – appear once a topic has at least 2 posts
  for (const k of Object.keys(config.categories)) {
    const inCat = posts.filter((p) => p.category === k);
    if (inCat.length < 2) continue;
    const c = catInfo(config, lang, k);
    parts.push(`<section class="cat-section">
  <div class="section-head">
    <h2 class="section-title">${c.emoji} ${esc(c.name)}</h2>
    <a class="see-all" href="${catHref(ctx, k, '')}">${esc(t.seeAll)} →</a>
  </div>
  <div class="rail">${inCat.slice(0, 4).map((p) => card(ctx, p, '')).join('\n')}</div>
</section>`);
  }

  if (about) {
    parts.push(`<section class="about-card">
  ${about.image ? `<div class="avatar"><img src="${imgSrc(about.image, '')}" alt=""></div>` : ''}
  <div>
    <h2>${esc(t.hello)}</h2>
    ${about.summary ? `<p>${esc(about.summary)}</p>` : ''}
    <a class="more-link" href="${about.slug}.html">${esc(about.title)} <span aria-hidden="true">→</span></a>
  </div>
</section>`);
  }

  if (!posts.length) parts.push(`<p class="empty">${esc(t.empty)}</p>`);
  return layout(ctx, { rel: '', body: parts.join('\n'), active: 'home' });
}

function renderCategory(ctx, key) {
  const { lang, site } = ctx;
  const c = catInfo(ctx.config, lang, key);
  const posts = site[lang].posts.filter((p) => p.category === key);
  const body = `<section class="cat-hero cat-${c.idx}">
  <div>
    <p class="kicker">${c.emoji} ${esc(ui(lang).topics)}</p>
    <h1>${esc(c.name)}</h1>
    ${c.desc ? `<p class="cat-desc">${esc(c.desc)}</p>` : ''}
    <p class="cat-count">${esc(ui(lang).count(posts.length))}</p>
  </div>
</section>
${chips(ctx, '../', key)}
${grid(ctx, posts, '../')}`;
  return layout(ctx, { rel: '../', title: c.name, body, active: 'cat:' + key });
}

function translationHref(ctx, item, rel) {
  return (l) => {
    const other = ctx.site[l] && ctx.site[l].byKey.get(item.key);
    return other ? `${rel}../${l}/${other.slug}.html` : `${rel}../${l}/index.html`;
  };
}

function translationLinks(ctx, item) {
  return Object.keys(ctx.config.languages).filter((l) => l !== ctx.lang).map((l) => {
    const other = ctx.site[l].byKey.get(item.key);
    return other ? `<a class="other-lang" href="../${l}/${other.slug}.html" lang="${l}">🌍 ${esc(ui(l).readThis)}</a>` : '';
  }).join('');
}

function recipeCard(ctx, post, html) {
  const t = ui(ctx.lang);
  const facts = [['prep', t.prep, '⏱️'], ['cook', t.cook, '🔥'], ['servings', t.servings, '🍽️']]
    .filter(([k]) => post.data[k])
    .map(([k, label, em]) => `<li><span>${em} ${esc(label)}</span><strong>${esc(post.data[k])}</strong></li>`).join('');
  return `<section class="recipe-card" id="recipe" data-recipe>
  <div class="recipe-head">
    <p class="kicker">🍲 ${esc(t.recipe)}</p>
    <p class="recipe-title">${esc(post.title)}</p>
    ${facts ? `<ul class="facts">${facts}</ul>` : ''}
    <div class="recipe-actions">
      <button type="button" class="btn" data-print>${icon('print')} ${esc(t.print)}</button>
      <button type="button" class="btn" data-wakelock aria-pressed="false" hidden>${icon('sun')} ${esc(t.awake)}</button>
    </div>
    <p class="hint">${esc(t.checkHint)}</p>
  </div>
  <div class="recipe-body prose">
${html}
  </div>
  <div class="recipe-foot"><button type="button" class="link-btn" data-reset>${esc(t.reset)}</button></div>
</section>`;
}

function renderBody(ctx, item) {
  const lines = item.body.replace(/\r\n/g, '\n').split('\n');
  const isRecipe = item.category === 'recipes';
  const at = isRecipe ? lines.findIndex((l) => /^#{1,4}\s+.*ingredien/i.test(l)) : -1;
  const ids = new Set(['recipe', 'main', 'sheet', 'temy']);
  const toc = [];
  const introMd = at >= 0 ? lines.slice(0, at).join('\n') : item.body;
  const intro = markdown(introMd, '', { ids, toc });
  const recipe = at >= 0 ? recipeCard(ctx, item, markdown(lines.slice(at).join('\n'), '', { ids, interactive: true })) : '';
  return { intro, recipe, toc };
}

function commentsSection(ctx, post) {
  const c = ctx.config.comments || {};
  if (!c.supabaseUrl || !c.supabaseKey) return '';
  const t = ui(ctx.lang);
  const i18n = JSON.stringify({ sending: t.cSending, sent: t.cSent, error: t.cError, loadError: t.cLoadError, empty: t.noComments });
  return `<section class="comments" id="comments" data-comments data-key="${esc(post.key)}" data-lang="${ctx.lang}"
    data-url="${esc(c.supabaseUrl)}" data-apikey="${esc(c.supabaseKey)}" data-i18n="${esc(i18n)}">
    <button type="button" class="like-btn" data-like aria-pressed="false">
      <svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.7 4.5 7.1 4.5c2 0 3.5 1.1 4.9 2.9 1.4-1.8 2.9-2.9 4.9-2.9 3.4 0 5.6 3.3 4.4 6.6-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>
      <span>${esc(t.like)}</span><span class="like-count" data-like-count></span>
    </button>
    <h2 class="section-title">${esc(t.comments)} <span class="comment-total" data-comment-total></span></h2>
    <ol class="comment-list" data-comment-list></ol>
    <form class="comment-form" data-comment-form>
      <label>${esc(t.cName)}<input name="name" maxlength="40" required autocomplete="nickname"></label>
      <label>${esc(t.cBody)}<textarea name="body" maxlength="2000" rows="4" required></textarea></label>
      <label class="hp" aria-hidden="true">Web<input name="website" tabindex="-1" autocomplete="off"></label>
      <button type="submit" class="btn btn-primary">${esc(t.cSend)}</button>
      <p class="comment-status" data-comment-status role="status"></p>
    </form>
  </section>`;
}

function renderPost(ctx, post) {
  const t = ui(ctx.lang);
  const posts = ctx.site[ctx.lang].posts;
  const i = posts.indexOf(post);
  const newer = posts[i - 1], older = posts[i + 1];
  const related = posts.filter((p) => p.category === post.category && p !== post).slice(0, 3);
  const { intro, recipe, toc } = renderBody(ctx, post);

  const tocHtml = !recipe && toc.length >= 3
    ? `<details class="toc"><summary>${esc(t.toc)}</summary><ol>${toc.map((h) => `<li><a href="#${h.id}">${inline(h.text, '')}</a></li>`).join('')}</ol></details>`
    : '';

  const body = `<article class="post">
  <header class="post-header">
    ${badge(ctx, post.category, '')}
    <h1>${esc(post.title)}</h1>
    ${post.summary ? `<p class="lead">${esc(post.summary)}</p>` : ''}
    <p class="meta">${meta(ctx, post)}</p>
    <div class="post-actions">
      ${recipe ? `<a class="btn btn-primary" href="#recipe">${icon('down')} ${esc(t.jump)}</a>` : ''}      <button type="button" class="btn" data-share data-copied="${esc(t.copied)}">${icon('share')} <span>${esc(t.share)}</span></button>
    </div>
  </header>
  ${post.image ? `<img class="post-image" src="${imgSrc(post.image, '')}" alt="">` : ''}
  ${tocHtml}
  <div class="prose">
${intro}
  </div>
  ${recipe}
  <footer class="post-footer">
    ${translationLinks(ctx, post)}
    <a href="index.html">${esc(t.back)}</a>
  </footer>
  ${commentsSection(ctx, post)}
  ${newer || older ? `<nav class="prevnext">
    ${newer ? `<a class="pn" href="${newer.slug}.html"><small>← ${esc(t.newer)}</small><strong>${esc(newer.title)}</strong></a>` : '<span></span>'}
    ${older ? `<a class="pn pn-older" href="${older.slug}.html"><small>${esc(t.older)} →</small><strong>${esc(older.title)}</strong></a>` : ''}
  </nav>` : ''}
</article>
${related.length ? `<section class="related"><h2 class="section-title">${esc(t.more)}</h2>${grid(ctx, related, '')}</section>` : ''}`;
  return layout(ctx, { rel: '', title: post.title, description: post.summary, body, switchHref: translationHref(ctx, post, ''), progress: true });
}

function renderPage(ctx, page) {
  const { intro } = renderBody(ctx, page);
  const body = `<article class="post">
  <header class="post-header"><h1>${esc(page.title)}</h1>${page.summary ? `<p class="lead">${esc(page.summary)}</p>` : ''}</header>
  ${page.image ? `<img class="post-image" src="${imgSrc(page.image, '')}" alt="">` : ''}
  <div class="prose">
${intro}
  </div>
  <footer class="post-footer">${translationLinks(ctx, page)}</footer>
</article>`;
  return layout(ctx, { rel: '', title: page.title, description: page.summary, body, active: 'page:' + page.key, switchHref: translationHref(ctx, page, '') });
}

function renderSearch(ctx) {
  const t = ui(ctx.lang);
  const locale = ctx.config.languages[ctx.lang].locale;
  const index = ctx.site[ctx.lang].posts.map((p) => {
    const c = catInfo(ctx.config, ctx.lang, p.category);
    return {
      t: p.title, u: `${p.slug}.html`, e: c ? c.emoji : '🌱', c: c ? c.name : '', d: formatDate(p.date, locale),
      x: normalize([p.title, p.summary, c ? c.name : '', p.body.replace(/[#>*`_\[\]()!]/g, ' ')].join(' ')),
    };
  });
  const json = JSON.stringify(index).replace(/</g, '\\u003c');
  const body = `<section class="search-page">
  <h1>${esc(t.search)}</h1>
  <form class="search-form" role="search" action="${t.searchSlug}.html">
    ${icon('search')}
    <input type="search" id="q" name="q" placeholder="${esc(t.searchPh)}" autocomplete="off" enterkeyhint="search" aria-label="${esc(t.search)}">
  </form>
  ${chips(ctx, '', null)}
  <div id="results" class="results" aria-live="polite"></div>
</section>
<script>window.SEARCH_INDEX = ${json}; window.SEARCH_EMPTY = ${JSON.stringify(t.noResults)};</script>`;
  return layout(ctx, { rel: '', title: t.search, body, active: 'search' });
}

function renderRoot(config) {
  const langs = Object.keys(config.languages);
  const links = langs.map((l) => `<a href="${l}/index.html">${esc(config.languages[l].title)} (${esc(config.languages[l].label || l)})</a>`).join(' · ');
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(config.languages[langs[0]].title)}</title>
<noscript><meta http-equiv="refresh" content="0; url=${langs[0]}/index.html"></noscript>
<script>
  (function () {
    var langs = ${JSON.stringify(langs)}, pick = langs[0];
    try {
      var prefs = navigator.languages || [navigator.language || ''];
      for (var i = 0; i < prefs.length; i++) {
        var p = String(prefs[i]).slice(0, 2).toLowerCase();
        if (p === 'cs') p = 'sk';
        if (p === 'ca' || p === 'gl' || p === 'eu') p = 'es';
        if (langs.indexOf(p) !== -1) { pick = p; break; }
      }
    } catch (e) {}
    location.replace(pick + '/index.html');
  })();
</script>
</head>
<body><p>${links}</p></body>
</html>
`;
}

// ---------- build ----------

function writeFile(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
}

function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name), b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else if (entry.name !== '.gitkeep') fs.copyFileSync(a, b);
  }
}

function build() {
  const config = readConfig();
  const site = loadContent(config);
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  copyDir(ASSETS, path.join(OUT, 'assets'));
  copyDir(path.join(CONTENT, 'images'), path.join(OUT, 'images'));
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  writeFile(path.join(OUT, 'index.html'), renderRoot(config));

  const summary = [];
  for (const lang of Object.keys(config.languages)) {
    const ctx = { config, site, lang };
    const dir = path.join(OUT, lang);
    writeFile(path.join(dir, 'index.html'), renderHome(ctx));
    writeFile(path.join(dir, `${ui(lang).searchSlug}.html`), renderSearch(ctx));
    for (const key of Object.keys(config.categories)) {
      const c = catInfo(config, lang, key);
      writeFile(path.join(dir, ui(lang).catDir, `${c.slug}.html`), renderCategory(ctx, key));
    }
    for (const post of site[lang].posts) writeFile(path.join(dir, `${post.slug}.html`), renderPost(ctx, post));
    for (const page of site[lang].pages) writeFile(path.join(dir, `${page.slug}.html`), renderPage(ctx, page));
    summary.push(`${lang}: ${UI.sk.count(site[lang].posts.length)} + ${site[lang].pages.length}× stránka`);
  }
  console.log(`✅ Hotovo (${summary.join(' | ')}) → otvor docs/index.html`);
}

function watch() {
  build();
  let timer = null;
  const rebuild = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { build(); } catch (e) { console.error('❌ Chyba:', e.message); }
    }, 200);
  };
  for (const p of [CONTENT, ASSETS, path.join(ROOT, 'site.config.json')]) {
    if (!fs.existsSync(p)) continue;
    try { fs.watch(p, { recursive: fs.statSync(p).isDirectory() }, rebuild); }
    catch (e) { fs.watch(p, rebuild); }
  }
  console.log('👀 Sledujem zmeny… (ukonči cez Ctrl+C)');
}

// ---------- new post ----------

function newPost(args) {
  const config = readConfig();
  const [category, skTitle, enTitle, esTitle] = args;
  if (!category || !skTitle || !config.categories[category]) {
    console.log(`Použitie: node blog.js new <kategória> "Slovenský názov" ["English title"] ["Título en español"]
Kategórie: ${Object.keys(config.categories).join(', ')}`);
    process.exit(1);
  }
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const file = `${date}-${slugify(skTitle)}.md`;
  const isRecipe = category === 'recipes';

  const make = (lang, title, draft) => {
    const target = path.join(CONTENT, lang, file);
    if (fs.existsSync(target)) { console.log(`⚠  ${path.relative(ROOT, target)} už existuje – preskakujem.`); return; }
    const bodies = {
      sk: isRecipe ? 'Pár viet o recepte…\n\n## Ingrediencie\n\n- \n\n## Postup\n\n1. \n' : 'Sem napíš svoj článok…\n',
      en: isRecipe ? 'A few words about the recipe…\n\n## Ingredients\n\n- \n\n## Method\n\n1. \n' : 'Write your post here…\n',
      es: isRecipe ? 'Unas palabras sobre la receta…\n\n## Ingredientes\n\n- \n\n## Preparación\n\n1. \n' : 'Escribe aquí tu entrada…\n',
    };
    const body = bodies[lang] || bodies.en;
    const fm = ['---', `title: ${title}`, `date: ${date}`, `category: ${category}`, 'summary: ',
      `slug: ${slugify(title)}`, 'image: '];
    if (isRecipe) fm.push('prep: ', 'cook: ', 'servings: ');
    if (draft) fm.push('draft: true');
    fm.push('---', '');
    writeFile(target, fm.join('\n') + body);
    console.log(`📝 ${path.relative(ROOT, target)}${draft ? '  (koncept – zverejní sa, keď zmažeš riadok "draft: true")' : ''}`);
  };
  make('sk', skTitle, false);
  if (config.languages.en) make('en', enTitle || 'English title', true);
  if (config.languages.es) make('es', esTitle || 'Título en español', true);
}

// ---------- publish (GitHub Pages) ----------

function publish(args) {
  const { execFileSync } = require('child_process');
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, stdio: 'inherit' });
  build();
  git('add', '-A');
  let changed = true;
  try { execFileSync('git', ['diff', '--cached', '--quiet'], { cwd: ROOT }); changed = false; } catch (e) { /* exit 1 = sú zmeny */ }
  if (changed) {
    const msg = args.join(' ') || `Aktualizácia blogu ${new Date().toLocaleDateString('sk-SK')}`;
    git('commit', '-m', msg);
  } else {
    console.log('ℹ️  Žiadne nové zmeny – skúsim len odoslať, čo ešte nebolo odoslané.');
  }
  git('push');
  console.log('🚀 Zverejnené! Web sa na internete aktualizuje do 1–2 minút.');
}

// ---------- cli ----------

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'build' || !cmd) build();
else if (cmd === 'watch') watch();
else if (cmd === 'new') newPost(rest);
else if (cmd === 'publish') publish(rest);
else { console.log('Príkazy: build | watch | new | publish'); process.exit(1); }
