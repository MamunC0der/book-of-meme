const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const globePoint = (angle, height, radius = 1) => {
  const r = radius * (1 + height * height * .16);
  return [Math.sin(angle) * r, height, Math.cos(angle) * r];
};

export function mountAtlas({ entries, entryButton, imageFor, motion, gsap }) {
  const wall = document.querySelector('#wall');
  const stage = document.querySelector('#stage');
  const canvas = document.querySelector('#guides');
  const zoomLevel = document.querySelector('#zoom-level');
  const ctx = canvas.getContext('2d');
  const home = { yaw: -.16, pitch: -.1, zoom: 1 };
  const view = { ...home };
  const pointers = new Map();
  const featured = [
    [0, 'doge'], [2, 'nyan'], [4, 'coinye'], [6, 'rare-pepe'], [8, 'pepe-cash'], [9, 'shib'],
    [10, 'floki'], [12, 'bonk'], [14, 'pepe'], [16, 'wojak'], [18, 'wif'], [20, 'bome'],
  ];
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const cards = [];
  const bands = 14;
  const columns = 21;
  let frame = 0;
  let animation;
  let gesture;
  let dragClickUntil = 0;
  let width, height, unit, tileSize, guideColor, edgeColor;

  // A staggered cylindrical atlas. Foreground records sit on a second, inset spiral.
  for (let row = 0; row < bands; row++) {
    for (let col = 0; col < columns; col++) {
      const seed = (row * 37 + col * 17) % 29;
      const angle = TAU * (col + (row % 2) * .47) / columns + seed * .003;
      const y = (row - (bands - 1) / 2) * .255 + (seed - 14) * .0035;
      const entry = entries[(row * 5 + col * 7) % entries.length];
      const node = document.createElement('div');
      node.className = 'print';
      node.setAttribute('aria-hidden', 'true');
      node.dataset.entry = entry.id;
      node.append(imageFor(entry));
      cards.push({
        node, point: globePoint(angle, y, .98 + seed * .004),
        size: .33 + seed * .013, tilt: seed - 14, ambient: true,
      });
    }
  }

  for (const [step, id] of featured) {
    const entry = byId.get(id);
    const node = entryButton(entry, 'print');
    node.setAttribute('aria-label', 'Read about ' + entry.name);
    const label = document.createElement('span');
    label.textContent = entry.ticker;
    node.append(imageFor(entry), label);
    const angle = step * .51 - .75;
    const level = Math.sin(step * 1.41) * .84;
    const point = globePoint(angle, level, 1.19);
    cards.push({
      node, point, size: .98,
      tilt: Math.cos(step) * 7, ambient: false,
    });
    node.addEventListener('focus', () => {
      const projection = project(point);
      if (projection.z < .25 || projection.x < 48 || projection.x > width - 48
        || projection.y < 80 || projection.y > height - 80) {
        move({ yaw: -angle, pitch: -level * .36, zoom: 1 });
      }
    });
  }
  stage.replaceChildren(...cards.map(card => card.node));

  const rails = [-1.82, -.96, .02, 1.02, 1.82].map(y =>
    Array.from({ length: 97 }, (_, step) => globePoint(step * TAU / 96, y, 1.04)),
  );
  const connections = cards.filter(card => !card.ambient).map((card, index, records) =>
    [card.point, records[(index + 4) % records.length].point],
  );

  function project(point) {
    const [x, y, z] = point;
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw);
    const cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    const orbitX = x * cy + z * sy;
    const orbitZ = z * cy - x * sy;
    const orbitY = y * cp - orbitZ * sp;
    const depth = y * sp + orbitZ * cp;
    const lens = 3.6 / (3.6 - depth);
    return {
      x: width / 2 + orbitX * lens * unit * view.zoom,
      y: height * .5 + orbitY * lens * unit * view.zoom,
      z: depth, lens,
    };
  }

  function line(points, color, opacity) {
    ctx.strokeStyle = color;
    let previous = project(points[0]);
    for (const point of points.slice(1)) {
      const next = project(point);
      ctx.globalAlpha = opacity * clamp((next.z + previous.z + 2.2) / 4.5, .08, .9);
      ctx.beginPath();
      ctx.moveTo(previous.x, previous.y);
      ctx.lineTo(next.x, next.y);
      ctx.stroke();
      previous = next;
    }
  }

  function render() {
    frame = 0;
    if (ctx) {
      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 1;
      rails.forEach(points => line(points, guideColor, .46));
      connections.forEach(points => line(points, edgeColor, .28));
    }
    for (const card of cards) {
      const { node, size, tilt, ambient } = card;
      const { x, y, z, lens } = project(card.point);
      const scale = lens * view.zoom * size;
      const side = tileSize * scale;
      const onScreen = x + side > 0 && x - side < width && y + side > 0 && y - side < height;
      const alpha = ambient ? clamp((z + .94) / 2.75, .05, .54) : clamp((z + 1.63) / 2.72, .24, .99);
      node.style.visibility = onScreen || document.activeElement === node ? 'visible' : 'hidden';
      if (!onScreen && document.activeElement !== node) continue;
      node.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1)
        + 'px,0) translate(-50%,-50%) scale(' + scale.toFixed(3) + ') rotate(' + tilt.toFixed(1) + 'deg)';
      node.style.zIndex = String(Math.round((z + 2.8) * 90));
      node.style.opacity = alpha.toFixed(2);
      if (ambient) node.style.pointerEvents = z > .25 ? 'auto' : 'none';
    }
    const value = Math.round(view.zoom * 100) + '%';
    if (zoomLevel.textContent !== value) zoomLevel.textContent = value;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function resize() {
    width = wall.clientWidth;
    height = wall.clientHeight;
    unit = Math.min(width * .44, height * .245);
    tileSize = clamp(unit * .43, 46, 118);
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    const colors = getComputedStyle(wall);
    guideColor = colors.getPropertyValue('--tile-edge').trim();
    edgeColor = colors.getPropertyValue('--lime').trim();
    stage.style.setProperty('--tile-size', tileSize + 'px');
    schedule();
  }

  function move(target, duration = .34) {
    animation?.kill();
    const next = { ...target };
    if (next.pitch !== undefined) next.pitch = clamp(next.pitch, -1.27, 1.27);
    if (next.zoom !== undefined) next.zoom = clamp(next.zoom, .58, 3.6);
    if (next.yaw !== undefined && duration > 0) {
      next.yaw = view.yaw + Math.atan2(Math.sin(next.yaw - view.yaw), Math.cos(next.yaw - view.yaw));
    }
    if (gsap && !motion.matches && duration) {
      animation = gsap.to(view, { ...next, duration, ease: 'power3.out', onUpdate: schedule });
    } else {
      Object.assign(view, next);
      schedule();
    }
  }

  function distance() {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  wall.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    animation?.kill();
    const point = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, point);
    if (pointers.size === 1) {
      gesture = { start: point, dragged: false, dx: 0, dy: 0, time: 0 };
      dragClickUntil = 0;
    } else {
      gesture.pinch = distance();
      gesture.dragged = true;
    }
  });

  wall.addEventListener('pointermove', event => {
    const old = pointers.get(event.pointerId);
    if (!old) return;
    const point = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, point);
    if (!gesture.dragged && Math.hypot(point.x - gesture.start.x, point.y - gesture.start.y) < 6) return;
    gesture.dragged = true;
    wall.dataset.dragging = '';
    if (!wall.hasPointerCapture(event.pointerId)) wall.setPointerCapture(event.pointerId);
    if (pointers.size === 2) {
      const gap = distance();
      if (gesture.pinch > 0) move({ zoom: view.zoom * gap / gesture.pinch }, 0);
      gesture.pinch = gap;
      gesture.dx = gesture.dy = 0;
      return;
    }
    gesture.dx = (point.x - old.x) * .007;
    gesture.dy = (point.y - old.y) * .006;
    gesture.time = performance.now();
    move({ yaw: view.yaw + gesture.dx, pitch: view.pitch + gesture.dy }, 0);
  });

  function finish(event) {
    if (!pointers.delete(event.pointerId) || pointers.size) return;
    delete wall.dataset.dragging;
    if (gesture.dragged) {
      dragClickUntil = performance.now() + 300;
      if (!motion.matches && event.type === 'pointerup' && performance.now() - gesture.time < 85) {
        move({ yaw: view.yaw + gesture.dx * 4, pitch: view.pitch + gesture.dy * 4 }, .55);
      }
    }
    gesture = undefined;
  }
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);

  let wheelTarget = 0;
  let wheelTime = 0;
  wall.addEventListener('wheel', event => {
    if (!event.deltaY) return;
    event.preventDefault();
    const now = performance.now();
    if (now - wheelTime > 160) wheelTarget = view.zoom;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    wheelTarget = clamp(wheelTarget * Math.exp(-clamp(delta, -150, 150) * .003), .58, 3.6);
    wheelTime = now;
    move({ zoom: wheelTarget });
  }, { passive: false });

  wall.addEventListener('keydown', event => {
    if (event.target !== wall) return;
    const moves = { ArrowLeft: [-.24, 0], ArrowRight: [.24, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2] };
    const delta = moves[event.key];
    if (delta) move({ yaw: view.yaw + delta[0], pitch: view.pitch + delta[1] });
    else if (event.key === '+' || event.key === '=') move({ zoom: view.zoom * 1.28 });
    else if (event.key === '-') move({ zoom: view.zoom / 1.28 });
    else if (event.key === 'Home') move(home);
    else return;
    event.preventDefault();
  });

  document.querySelectorAll('[data-wall]').forEach(button => button.addEventListener('click', () => {
    if (button.dataset.wall === 'reset') move(home);
    else move({ zoom: view.zoom * (button.dataset.wall === 'in' ? 1.28 : 1 / 1.28) });
  }));

  new ResizeObserver(resize).observe(wall);
  resize();
  return {
    isDragClick: (event, button) => stage.contains(button) && event.detail > 0 && performance.now() < dragClickUntil,
  };
}
