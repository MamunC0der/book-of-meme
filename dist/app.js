import { chapters, entries } from './entries.js';

const select = (selector) => document.querySelector(selector);
const lookup = new Map(entries.map((entry, index) => [entry.id, index]));
const getEntry = (id) => entries[lookup.get(id)];

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function imageFor(entry, lazy = false) {
  const image = element('img', 'art');
  image.alt = '';
  image.draggable = false;
  image.width = 380;
  image.height = 337;
  if (lazy) image.loading = 'lazy';
  image.src = 'assets/' + entry.art + '.webp';
  return image;
}

function entryButton(entry, className, label) {
  const button = element('button', className, label);
  button.type = 'button';
  button.dataset.entry = entry.id;
  return button;
}

const stage = select('#stage');
const exhibition = ['rare-pepe', 'pepe', 'nyan', 'doge', 'wojak', 'wif', 'shib', 'bonk', 'bome'];
const angles = [-3, 1, 4, 2, -3, -2, -4, 3, 2];
const depths = [8, 22, -4, 19, 34, 12, -3, 16, 6];

stage.replaceChildren(...exhibition.map((id, index) => {
  const entry = getEntry(id);
  const button = entryButton(entry, 'print');
  button.setAttribute('aria-label', 'Read about ' + entry.name);
  button.style.setProperty('--tilt', angles[index] + 'deg');
  button.style.setProperty('--depth', depths[index] + 'px');
  button.append(imageFor(entry), element('span', '', entry.ticker));
  return button;
}));

const search = select('#search');
const chain = select('#chain');
const cards = entries.map((entry) => {
  const article = element('article');
  const button = entryButton(entry, 'card');
  const copy = element('span', 'card-text');
  copy.append(
    element('span', 'card-meta', entry.ticker + ' / ' + entry.date.match(/\d{4}$/)[0] + ' / ' + entry.chain),
    element('span', 'card-title', entry.name),
    element('span', 'card-lede', entry.lede),
  );
  button.append(imageFor(entry, true), copy);
  article.append(button);
  return article;
});

function renderIndex() {
  const query = search.value.toLowerCase().trim();
  const matching = entries.flatMap((entry, index) => {
    const keywords = [entry.name, entry.ticker, entry.chain, ...(entry.alsoOn || []), entry.date, entry.lede, ...entry.body.flat()];
    if (entry.id === 'wojak') keywords.push('wojack');
    const searched = query.split(/\s+/).every((word) => keywords.join(' ').toLowerCase().includes(word));
    const network = !chain.value || chain.value === entry.chain || entry.alsoOn?.includes(chain.value);
    return searched && network ? [cards[index]] : [];
  });
  select('#entries').replaceChildren(...matching);
  select('#result-count').textContent = matching.length
    ? matching.length + (matching.length === 1 ? ' entry' : ' entries')
    : 'No entries match this search.';
}

search.addEventListener('input', renderIndex);
chain.addEventListener('change', renderIndex);
renderIndex();

select('#events').replaceChildren(...chapters.map(([years, name, summary, ids]) => {
  const row = element('li');
  const content = element('div');
  const links = element('div', 'timeline-links');
  links.append(...ids.map((id) => entryButton(getEntry(id), '', getEntry(id).name)));
  content.append(element('h3', '', name), element('p', '', summary), links);
  row.append(element('time', '', years), content);
  return row;
}));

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
  select('#entry-meta').textContent = [entry.ticker, [entry.chain, ...(entry.alsoOn || [])].join(' and '), entry.date].join(' / ');
  select('#entry-art').replaceChildren(imageFor(entry));
  select('#entry-title').textContent = entry.name;
  select('#entry-lede').textContent = entry.lede;
  select('#entry-body').replaceChildren(...entry.body.flatMap(([title, text]) => [
    element('h3', '', title), element('p', '', text),
  ]));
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
  dialog.scrollTop = 0;
  close.focus({ preventScroll: true });
  history.replaceState(null, '', '#entry-' + id);
}

let suppressClick = false;
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-entry]');
  if (button && !(stage.contains(button) && suppressClick && event.detail > 0)) showEntry(button.dataset.entry, button);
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
followHash();

const wall = select('#wall');
const home = { x: 0, y: 0, scale: 1, rotationX: 10, rotationY: -17, rotation: -6 };
const view = { ...home };
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
const pointers = new Map();
let pinchDistance = 0;
let dragging = false;
let start;
let clickTimer;
let ease;

function constrain() {
  view.scale = clamp(view.scale, .65, 2.5);
  view.rotationX = clamp(view.rotationX, -36, 36);
  view.rotationY = clamp(view.rotationY, -46, 46);
  const panX = wall.clientWidth * (.36 + (view.scale - 1) * .33);
  const panY = wall.clientHeight * (.34 + (view.scale - 1) * .29);
  view.x = clamp(view.x, -panX, panX);
  view.y = clamp(view.y, -panY, panY);
}

function draw(animate = false) {
  constrain();
  if (gsap) {
    const transform = { ...view, xPercent: -50, yPercent: -50 };
    if (animate && !motion.matches) {
      ease?.kill();
      ease = gsap.to(stage, { ...transform, ease: 'power3.out', duration: .38 });
    } else {
      ease?.kill();
      gsap.set(stage, transform);
    }
  } else {
    stage.style.transform = 'translate(-50%, -50%) translate(' + view.x + 'px, ' + view.y + 'px) scale(' + view.scale + ') rotateZ(' + view.rotation + 'deg) rotateX(' + view.rotationX + 'deg) rotateY(' + view.rotationY + 'deg)';
  }
}

function zoom(factor, animate = true) {
  view.scale *= factor;
  draw(animate);
}

function distance() {
  const [first, second] = pointers.values();
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function beginDrag(event) {
  if (event.button !== 0 || pointers.size >= 2) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 1) {
    start = { x: event.clientX, y: event.clientY };
    clearTimeout(clickTimer);
    suppressClick = false;
  } else {
    pinchDistance = distance();
    dragging = true;
    suppressClick = true;
  }
}

function moveDrag(event) {
  const before = pointers.get(event.pointerId);
  if (!before) return;
  const point = { x: event.clientX, y: event.clientY };
  pointers.set(event.pointerId, point);
  if (!dragging && Math.hypot(point.x - start.x, point.y - start.y) < 7) return;
  dragging = true;
  suppressClick = true;
  wall.dataset.dragging = '';
  if (!wall.hasPointerCapture(event.pointerId)) wall.setPointerCapture(event.pointerId);
  if (pointers.size === 2) {
    const updated = distance();
    if (pinchDistance > 0) zoom(updated / pinchDistance, false);
    pinchDistance = updated;
    return;
  }
  const dx = point.x - before.x;
  const dy = point.y - before.y;
  view.x += dx * .77;
  view.y += dy * .77;
  if (!motion.matches) {
    view.rotationY += dx * .13;
    view.rotationX -= dy * .11;
  }
  draw();
}

function endDrag(event) {
  if (!pointers.delete(event.pointerId) || pointers.size) return;
  delete wall.dataset.dragging;
  dragging = false;
  clickTimer = setTimeout(() => { suppressClick = false; }, 350);
}

wall.addEventListener('pointerdown', beginDrag);
wall.addEventListener('pointermove', moveDrag);
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
wall.addEventListener('wheel', (event) => {
  if (!event.deltaY) return;
  const zoomingIn = event.deltaY < 0;
  if ((zoomingIn && view.scale >= 2.5) || (!zoomingIn && view.scale <= .65)) return;
  event.preventDefault();
  const magnitude = clamp(Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : 1), 8, 100);
  zoom(Math.exp(magnitude * (zoomingIn ? .003 : -.003)));
}, { passive: false });
wall.addEventListener('keydown', (event) => {
  if (event.target !== wall) return;
  const moves = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] };
  const move = moves[event.key];
  if (move) {
    view.x += move[0];
    view.y += move[1];
    draw(true);
  } else if (event.key === '+' || event.key === '=') zoom(1.22);
  else if (event.key === '-') zoom(1 / 1.22);
  else if (event.key === 'Home') { Object.assign(view, home); draw(true); }
  else return;
  event.preventDefault();
});
document.querySelectorAll('[data-wall]').forEach((button) => button.addEventListener('click', () => {
  if (button.dataset.wall === 'reset') {
    Object.assign(view, home);
    draw(true);
  } else zoom(button.dataset.wall === 'in' ? 1.22 : 1 / 1.22);
}));
window.addEventListener('resize', () => draw());
draw();
