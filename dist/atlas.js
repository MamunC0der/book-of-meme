import { tubeTexture } from './tube-texture.js';

const TAU = Math.PI * 2;
const NEAR = .45;
const RADIUS = 6.2;
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const wrap = (n, span) => ((n + span / 2) % span + span) % span - span / 2;

function polygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.closePath();
}

function contains(points, x, y) {
  let positive = false;
  let negative = false;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const turn = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
    if (turn > 0) positive = true;
    if (turn < 0) negative = true;
  }
  return !(positive && negative);
}

function paintArt(ctx, image, points, aspect, cell) {
  const ww = cell ? tubeTexture.cellWidth : image.displayWidth || image.naturalWidth;
  const hh = cell ? tubeTexture.cellHeight : image.displayHeight || image.naturalHeight;
  if (!ww || !hh) return;
  const cropWidth = Math.min(ww, hh * aspect);
  const cropHeight = Math.min(hh, ww / aspect);
  const left = (cell?.x || 0) + (ww - cropWidth) / 2;
  const top = (cell?.y || 0) + (hh - cropHeight) / 2;
  const [a, b, c, d] = points;
  const triangles = [
    [[a, b, c], b.x - a.x, b.y - a.y, c.x - b.x, c.y - b.y],
    [[a, c, d], c.x - d.x, c.y - d.y, d.x - a.x, d.y - a.y],
  ];
  for (const [triangle, xx, xy, yx, yy] of triangles) {
    ctx.save();
    polygon(ctx, triangle);
    ctx.clip();
    ctx.transform(xx, xy, yx, yy, a.x, a.y);
    ctx.drawImage(image, left, top, cropWidth, cropHeight, 0, 0, 1, 1);
    ctx.restore();
  }
}

export function mountAtlas({ entries, openEntry, motion, gsap }) {
  const wall = document.querySelector('#wall');
  const canvas = document.querySelector('#tube');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const home = { yaw: .08, pitch: -.075, travel: 0, zoom: 1 };
  const view = { ...home };
  const pointers = new Map();
  const columns = 17;
  const rowDepth = 1.54;
  const rows = Math.ceil(entries.length / columns);
  const length = rows * rowDepth;
  const cards = [];
  const texture = new Image();
  texture.onload = schedule;
  texture.src = 'assets/tube.webp';
  let width, height, scale, colors;
  let frame = 0;
  let gesture, tween, hoverPosition, wheelTarget;
  let wheelTime = 0;
  let onScreen = [];
  let activeLoop;

  for (const [slot, entry] of entries.entries()) {
    const row = Math.floor(slot / columns);
    const column = slot % columns;
    const variation = (slot * 19) % 41 / 41;
    const angle = TAU * (column + row * .42 + (variation - .5) * .70) / columns;
    const radius = RADIUS - variation * .23;
    const tileWidth = .91 + variation * .56;
    const tileHeight = .56 + (1 - variation) * .34;
    const level = (row - (rows - 1) / 2) * rowDepth + (variation - .5) * 1.15;
    const side = [Math.cos(angle), -Math.sin(angle)];
    const cell = entry.art && {
      x: slot % tubeTexture.columns * tubeTexture.cellWidth,
      y: Math.floor(slot / tubeTexture.columns) * tubeTexture.cellHeight,
    };
    cards.push({ entry, cell, radius, angle, side, tileWidth, tileHeight, level });
  }

  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }

  function cameraPoint(x, y, z, camera) {
    const dx = x * camera.cy - z * camera.sy;
    const front = x * camera.sy + z * camera.cy + camera.offset;
    return { x: dx, y: y * camera.cp - front * camera.sp, z: y * camera.sp + front * camera.cp };
  }

  function screen(point, focal) {
    return { x: width / 2 + focal * point.x / point.z, y: height / 2 - focal * point.y / point.z, z: point.z };
  }

  function segment(a, b, focal) {
    if (a.z < NEAR && b.z < NEAR) return;
    if (a.z < NEAR || b.z < NEAR) {
      const t = (NEAR - a.z) / (b.z - a.z);
      const clipped = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: NEAR };
      if (a.z < NEAR) a = clipped;
      else b = clipped;
    }
    const from = screen(a, focal), to = screen(b, focal);
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
  }

  function drawTube(camera, focal) {
    const spacing = length / 3;
    const radialSteps = 48;
    const phase = wrap(view.travel, spacing);
    ctx.strokeStyle = colors.rail;
    ctx.lineWidth = 1;
    for (let band = -7; band <= 7; band++) {
      const level = band * spacing - phase;
      ctx.globalAlpha = .42 / (1 + Math.abs(level) * .17);
      ctx.beginPath();
      let previous = cameraPoint(0, level, RADIUS, camera);
      for (let i = 1; i <= radialSteps; i++) {
        const angle = i * TAU / radialSteps;
        const next = cameraPoint(Math.sin(angle) * RADIUS, level, Math.cos(angle) * RADIUS, camera);
        segment(previous, next, focal);
        previous = next;
      }
      ctx.stroke();
    }

    ctx.strokeStyle = colors.thread;
    ctx.globalAlpha = .09;
    ctx.beginPath();
    for (let i = 0; i < 18; i++) {
      const theta = i * TAU / 18;
      const x = Math.sin(theta) * RADIUS, z = Math.cos(theta) * RADIUS;
      segment(cameraPoint(x, -36, z, camera), cameraPoint(x, 36, z, camera), focal);
    }
    ctx.stroke();
  }

  function visibleCard(card, camera, focal) {
    const { radius, angle, side, tileWidth, tileHeight, level } = card;
    const x = Math.sin(angle) * radius, z = Math.cos(angle) * radius;
    const y = wrap(level - view.travel, length);
    const hx = side[0] * tileWidth / 2, hz = side[1] * tileWidth / 2;
    const hy = tileHeight / 2;
    const shape = [
      [x - hx, y + hy, z - hz], [x + hx, y + hy, z + hz],
      [x + hx, y - hy, z + hz], [x - hx, y - hy, z - hz],
    ].map(p => cameraPoint(...p, camera));
    if (shape.some(p => p.z < NEAR)) return null;
    const points = shape.map(p => screen(p, focal));
    if (points.every(p => p.x < 0) || points.every(p => p.x > width)
      || points.every(p => p.y < 0) || points.every(p => p.y > height)) return null;
    const depth = shape.reduce((sum, point) => sum + point.z, 0) / 4;
    const center = screen(cameraPoint(x, y, z, camera), focal);
    return { card, points, center, depth };
  }

  function at(position) {
    return position && onScreen.findLast(tile => contains(tile.points, position.x, position.y));
  }

  function render() {
    frame = 0;
    if (!width || !height) return;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, width, height);
    const camera = {
      sy: Math.sin(view.yaw), cy: Math.cos(view.yaw),
      sp: Math.sin(view.pitch), cp: Math.cos(view.pitch),
      offset: 2.15 / Math.sqrt(view.zoom),
    };
    const focal = Math.max(height * .56, width * .33) * view.zoom;
    drawTube(camera, focal);

    onScreen = cards.map(card => visibleCard(card, camera, focal)).filter(Boolean).sort((a,b) => b.depth - a.depth);
    const latest = new Map();
    ctx.strokeStyle = colors.thread;
    ctx.lineWidth = 1;
    ctx.globalAlpha = .13;
    ctx.beginPath();
    for (const tile of onScreen) {
      const chain = tile.card.entry.chain;
      const a = latest.get(chain);
      const b = tile.center;
      if (a) {
        const gap = Math.hypot(a.x - b.x, a.y - b.y);
        if (gap > 60 && gap < Math.max(width, height) * .42) {
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
      }
      latest.set(chain, b);
    }
    ctx.stroke();
    const current = texture.naturalWidth ? at(hoverPosition) : undefined;
    wall.classList.toggle('over-record', Boolean(current));
    let animatedTile;
    for (const tile of texture.naturalWidth ? onScreen : []) {
      const { card, points, depth, center } = tile;
      const active = tile === current;
      const distanceToCenter = Math.hypot((center.x - width / 2) / width, (center.y - height / 2) / height);
      ctx.globalAlpha = active ? 1 : clamp(.72 - depth * .036 - distanceToCenter * .18, .12, .87);
      polygon(ctx, points);
      ctx.fillStyle = colors.tile;
      ctx.fill();
      let source = texture;
      let cell = card.cell;
      if (active && card.entry.animated && !motion.matches) {
        animatedTile = card;
        if (activeLoop?.card === card && activeLoop.image) {
          source = activeLoop.image;
          cell = undefined;
        }
      }
      if (cell || source !== texture) {
        paintArt(ctx, source, points, card.tileWidth / card.tileHeight, cell);
      }
      polygon(ctx, points);
      ctx.strokeStyle = active ? colors.focus : colors.edge;
      ctx.lineWidth = active ? 1.6 : .7;
      ctx.stroke();
    }
    updateLoop(animatedTile);
  }

  function closeLoop() {
    if (!activeLoop) return;
    clearTimeout(activeLoop.timer);
    activeLoop.image?.close();
    activeLoop.decoder?.close();
    activeLoop = undefined;
  }

  function updateLoop(card) {
    if (activeLoop?.card === card) return;
    closeLoop();
    if (!card || !window.ImageDecoder) return;
    const state = { card };
    activeLoop = state;
    fetch('assets/' + card.entry.animated).then(response => response.arrayBuffer()).then(async bytes => {
      if (activeLoop !== state) return;
      state.decoder = new ImageDecoder({ data: bytes, type: 'image/gif' });
      await state.decoder.tracks.ready;
      const frames = state.decoder.tracks.selectedTrack.frameCount;
      if (frames < 2) return;
      async function next(index) {
        if (activeLoop !== state) return;
        try {
          const { image } = await state.decoder.decode({ frameIndex: index });
          if (activeLoop !== state) { image.close(); return; }
          state.image?.close();
          state.image = image;
          schedule();
          state.timer = setTimeout(() => next((index + 1) % frames), clamp((image.duration || 100000) / 1000, 54, 1000));
        } catch { if (activeLoop === state) closeLoop(); }
      }
      next(0);
    }).catch(() => { if (activeLoop === state) closeLoop(); });
  }

  function resize() {
    width = wall.clientWidth;
    height = wall.clientHeight;
    scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const css = getComputedStyle(wall);
    const color = key => css.getPropertyValue(key).trim();
    colors = { background: color('--space'), rail: color('--tube-ring'), thread: color('--tube-thread'), edge: color('--tile-edge'), focus: color('--lime'), tile: color('--tube-tile') };
    schedule();
  }

  function move(target, duration = .38) {
    tween?.kill();
    const to = { ...target };
    if (to.zoom !== undefined) to.zoom = clamp(to.zoom, .46, 4.8);
    if (gsap && duration && !motion.matches) {
      tween = gsap.to(view, { ...to, duration, ease: 'power3.out', onUpdate: schedule });
    } else { Object.assign(view, to); schedule(); }
  }

  function local(event) {
    const rect = wall.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function separation() {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function activate(tile) {
    if (tile) openEntry(tile.card.entry.id, wall);
  }

  wall.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    tween?.kill();
    const point = local(event);
    wall.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, point);
    if (pointers.size === 1) gesture = { start: point, dragged: false };
    else { gesture.pinch = separation(); gesture.dragged = true; }
  });

  wall.addEventListener('pointermove', event => {
    const point = local(event);
    const old = pointers.get(event.pointerId);
    if (!old) {
      if (event.pointerType === 'mouse') { hoverPosition = point; schedule(); }
      return;
    }
    pointers.set(event.pointerId, point);
    if (!gesture.dragged && Math.hypot(point.x - gesture.start.x, point.y - gesture.start.y) < 5) return;
    gesture.dragged = true;
    hoverPosition = undefined;
    wall.dataset.dragging = '';
    if (pointers.size === 2) {
      const gap = separation();
      if (gesture.pinch > 0) move({ zoom: view.zoom * gap / gesture.pinch }, 0);
      gesture.pinch = gap;
      gesture.vector = undefined;
      return;
    }
    const dx = point.x - old.x, dy = point.y - old.y;
    const vector = { yaw: -dx * .0065, pitch: dy * .0052, travel: dy * .031 };
    gesture.vector = vector;
    gesture.updated = performance.now();
    move({ yaw: view.yaw + vector.yaw, pitch: view.pitch + vector.pitch, travel: view.travel + vector.travel }, 0);
  });

  function finish(event) {
    if (!pointers.delete(event.pointerId) || pointers.size) return;
    delete wall.dataset.dragging;
    if (event.type === 'pointerup' && !gesture.dragged) activate(at(local(event)));
    else if (!motion.matches && event.type === 'pointerup' && gesture.vector && performance.now() - gesture.updated < 80) {
      const cap = 5;
      move({ yaw: view.yaw + clamp(gesture.vector.yaw * cap, -.7, .7),
        pitch: view.pitch + clamp(gesture.vector.pitch * cap, -.5, .5),
        travel: view.travel + clamp(gesture.vector.travel * cap, -3, 3) }, .52);
    }
    gesture = undefined;
  }

  wall.addEventListener('pointerup', finish);
  wall.addEventListener('pointercancel', finish);
  wall.addEventListener('lostpointercapture', finish);
  wall.addEventListener('pointerleave', () => { hoverPosition = undefined; schedule(); });
  wall.addEventListener('wheel', event => {
    if (!event.deltaY) return;
    event.preventDefault();
    const time = performance.now();
    if (time - wheelTime > 160) wheelTarget = view.zoom;
    const delta = clamp(event.deltaY * (event.deltaMode === 1 ? 16 : 1), -180, 180);
    wheelTarget = clamp(wheelTarget * Math.exp(-delta * .0022), .46, 4.8);
    wheelTime = time;
    move({ zoom: wheelTarget });
  }, { passive: false });

  function reset() {
    move({ ...home, yaw: view.yaw + wrap(home.yaw - view.yaw, TAU), pitch: view.pitch + wrap(home.pitch - view.pitch, TAU),
      travel: view.travel + wrap(home.travel - view.travel, length) });
  }

  wall.addEventListener('keydown', event => {
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'ArrowRight') move({ yaw: view.yaw + (key === 'ArrowLeft' ? -.26 : .26) });
    else if (key === 'ArrowUp' || key === 'ArrowDown') {
      const dir = key === 'ArrowUp' ? -1 : 1;
      move({ pitch: view.pitch + dir * .18, travel: view.travel + dir * .65 });
    } else if (key === '+' || key === '=') move({ zoom: view.zoom * 1.25 });
    else if (key === '-') move({ zoom: view.zoom * .8 });
    else if (key === 'Home') reset();
    else if (key === 'Enter' || key === ' ') {
      const nearest = onScreen.reduce((best, tile) => {
        const d = Math.hypot(tile.center.x - width / 2, tile.center.y - height / 2);
        return !best || d < best.distance ? { tile, distance: d } : best;
      }, null);
      activate(nearest?.tile);
    } else return;
    event.preventDefault();
  });

  document.querySelectorAll('[data-wall]').forEach(button => button.addEventListener('click', () => {
    if (button.dataset.wall === 'reset') reset();
    else move({ zoom: view.zoom * (button.dataset.wall === 'in' ? 1.25 : .8) });
  }));
  motion.addEventListener('change', () => { if (motion.matches) closeLoop(); schedule(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) closeLoop(); else schedule(); });
  new ResizeObserver(resize).observe(wall);
  resize();
}
