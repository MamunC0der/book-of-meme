import { chapters, entries } from './entries.js';
import { mountAtlas } from './atlas.js';
import { bindTokenize } from './elysium.js';

const select = (selector) => document.querySelector(selector);
const lookup = new Map(entries.map((entry, index) => [entry.id, index]));
const getEntry = (id) => entries[lookup.get(id)];

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function artPath(entry, animate = false) {
  if (animate && entry.animated) return 'assets/' + entry.animated;
  if (!entry.art) return undefined;
  return 'assets/' + (entry.art.endsWith('.webp') ? entry.art : entry.art + '.webp');
}

function imageFor(entry, { lazy = false, animate = false } = {}) {
  const path = artPath(entry, animate);
  if (!path) {
    const placeholder = element('span', 'art art-fallback', entry.ticker);
    placeholder.setAttribute('aria-hidden', 'true');
    return placeholder;
  }
  const image = element('img', 'art');
  image.alt = '';
  image.draggable = false;
  if (lazy) image.loading = 'lazy';
  image.src = path;
  return image;
}

function entryButton(entry, className, label) {
  const button = element('button', className, label);
  button.type = 'button';
  button.dataset.entry = entry.id;
  return button;
}

const search = select('#search');
const chain = select('#chain');
const year = select('#year');
const allChains = entries.flatMap(entry => [entry.chain, ...(entry.alsoOn || [])]);
for (const name of [...new Set(allChains)].sort()) chain.add(new Option(name, name));
for (const value of [...new Set(entries.map(entry => entry.year))].sort((a,b) => b-a)) year.add(new Option(value, value));
const cards = entries.map((entry) => {
  const article = element('article');
  const button = entryButton(entry, 'card');
  const copy = element('span', 'card-text');
  const meta = element('span', 'card-meta');
  meta.append(
    element('span', 'card-ticker', entry.ticker),
    element('span', '', String(entry.year)),
    element('span', '', entry.chain),
  );
  copy.append(meta, element('span', 'card-title', entry.name), element('span', 'card-lede', entry.lede));
  button.append(imageFor(entry, { lazy: true }), copy);
  article.append(button);
  return article;
});

function renderIndex() {
  const query = search.value.toLowerCase().trim();
  const matching = entries.flatMap((entry, index) => {
    const keywords = [entry.name, entry.ticker, entry.chain, ...(entry.alsoOn || []), entry.date, entry.lede, entry.kind, entry.address || '', ...entry.body.flat()];
    if (entry.id === 'wojak') keywords.push('wojack');
    const searched = query.split(/\s+/).every((word) => keywords.join(' ').toLowerCase().includes(word));
    const network = !chain.value || chain.value === entry.chain || entry.alsoOn?.includes(chain.value);
    return searched && network && (!year.value || Number(year.value) === entry.year) ? [cards[index]] : [];
  });
  select('#entries').replaceChildren(...matching);
  select('#result-count').textContent = matching.length
    ? matching.length + (matching.length === 1 ? ' entry' : ' entries')
    : 'No entries match this search.';
}

search.addEventListener('input', renderIndex);
chain.addEventListener('change', renderIndex);
year.addEventListener('change', renderIndex);
renderIndex();

select('#events').replaceChildren(...chapters.map(([years, name, summary, ids]) => {
  const row = element('li');
  const content = element('div');
  const links = element('div', 'timeline-links');
  links.append(...ids.map(getEntry).filter(Boolean).map((entry) => entryButton(entry, '', entry.name)));
  content.append(element('h3', '', name), element('p', '', summary), links);
  row.append(element('time', '', years), content);
  return row;
}));

const tokenize = bindTokenize({ artFor: (entry) => artPath(entry), current: () => entries[current] });
const dialog = select('#reader');
const close = select('#close-entry');
const prev = select('#prev');
const next = select('#next');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const gsap = window.gsap;
let current = 0;
let opener;
let returnHash = '';

function showEntry(id, source) {
  if (!lookup.has(id)) return;
  current = lookup.get(id);
  const entry = entries[current];
  if (!dialog.open) {
    opener = source;
    returnHash = location.hash.startsWith('#entry-') ? '#index' : location.hash;
  }
  const meta = select('#entry-meta');
  meta.replaceChildren(
    element('span', 'card-ticker', entry.ticker),
    element('span', '', [entry.chain, ...(entry.alsoOn || [])].join(' and ')),
    element('span', '', entry.date),
  );
  select('#entry-art').replaceChildren(imageFor(entry, { animate: !motion.matches }));
  select('#entry-title').textContent = entry.name;
  select('#entry-lede').textContent = entry.lede;
  select('#entry-body').replaceChildren(...entry.body.flatMap(([title, text]) => [
    element('h3', '', title), element('p', '', text),
  ]));
  if (entry.address) select('#entry-body').append(element('code', 'entry-address', entry.address));
  select('#entry-sources').replaceChildren(...entry.sources.map(([title, url]) => {
    const item = element('li');
    const link = element('a', '', title);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    item.append(link);
    return item;
  }));
  prev.disabled = current === 0;
  next.disabled = current === entries.length - 1;
  if (!dialog.open) {
    dialog.showModal();
    if (!motion.matches) gsap?.fromTo(dialog, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .23, clearProps: 'opacity,transform' });
  }
  tokenize.reset();
  dialog.scrollTop = 0;
  close.focus({ preventScroll: true });
  history.replaceState(null, '', '#entry-' + id);
}

mountAtlas({ entries, openEntry: showEntry, motion, gsap });
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-entry]');
  if (button) showEntry(button.dataset.entry, button);
});
prev.addEventListener('click', () => showEntry(entries[current - 1].id));
next.addEventListener('click', () => showEntry(entries[current + 1].id));
close.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  if (location.hash.startsWith('#entry-')) history.replaceState(null, '', returnHash || location.pathname + location.search);
  if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
});

function followHash() {
  if (location.hash.startsWith('#entry-')) showEntry(location.hash.slice(7));
  else if (dialog.open) dialog.close();
}
window.addEventListener('hashchange', followHash);
select('.tube-help').addEventListener('click', event => {
  if (event.target.closest('a')) select('.tube-info').open = false;
});
followHash();
