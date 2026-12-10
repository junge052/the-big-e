const facts = [
  {
    title: '62 million metric tonnes',
    detail: 'of e-waste was generated in 2022.',
    style: 'underlined',
    button: 'Omg!!',
    batches: { phone: 35 },
  },
  {
    title: 'That’s enough to fill 1.55 million trucks carrying 40 tonnes each,',
    detail: 'roughly enough to circle the equator bumper to bumper.',
    style: 'comparison',
    button: 'Crazy!',
    batches: { controller: 14 },
  },
  {
    title: 'Only 22.3%',
    detail: 'of that e-waste was documented as formally collected and recycled. That’s less than 1 in 4 tonnes.',
    button: 'Huh?',
    batches: { microwave: 8 },
  },
  {
    title: '82 million metric tonnes',
    detail: 'of e-waste could be generated worldwide in 2030, about a third more than in 2022.',
    button: 'Find a drop-off',
    batches: { phone: 10, controller: 12, microwave: 7 },
    avalanche: true,
  },
];

const scene = document.querySelector('.scene');
const canvas = document.querySelector('#waste');
const advance = document.querySelector('#advance');
const fact = document.querySelector('#fact');
const stat = document.querySelector('#stat');
const detail = document.querySelector('#detail');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let step = -1;

const deviceSizes = { phone: .78, controller: .68, microwave: .55 };

const sprites = {
  phone: [116, 240, .14, .82, -.31],
  controller: [276, 187, .825, .675, 0],
  microwave: [532, 300, .214, .30, 0],
};

function spriteImage(name) {
  const [width, height] = sprites[name];
  const art = document.createElement('canvas');
  art.width = width;
  art.height = height;
  const ctx = art.getContext('2d');
  const yellow = '#e5ff35';

  function shape(color, draw) {
    ctx.beginPath();
    draw();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = yellow;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function box(x, y, w, h, radius, color) {
    shape(color, () => ctx.roundRect(x, y, w, h, radius));
  }

  function circle(x, y, r, color) {
    shape(color, () => ctx.arc(x, y, r, 0, 2 * Math.PI));
  }

  const metal = ctx.createLinearGradient(0, 0, width, height / 2);
  metal.addColorStop(0, '#767676');
  metal.addColorStop(.5, '#b8b8b8');
  metal.addColorStop(1, '#777');
  const glass = ctx.createRadialGradient(width / 2, height / 3, 4, width / 2, height / 3, width / 2);
  glass.addColorStop(0, '#777c7c');
  glass.addColorStop(1, '#141414');

  if (name === 'phone') {
    box(2, 2, 112, 236, 21, metal);
    box(7, 7, 102, 69, 19, '#a3a3a3');
    for (const [x, y] of [[25, 26], [25, 55], [54, 41]]) {
      circle(x, y, 12, '#171717');
      circle(x, y, 6, '#555');
    }
    circle(91, 20, 5, '#fff');
    circle(91, 51, 4, '#403e3e');
  } else if (name === 'controller') {
    shape(glass, () => {
      ctx.moveTo(42, 20);
      ctx.bezierCurveTo(60, -3, 214, -3, 234, 20);
      ctx.bezierCurveTo(253, 54, 293, 171, 262, 182);
      ctx.bezierCurveTo(243, 197, 230, 168, 203, 143);
      ctx.quadraticCurveTo(196, 134, 183, 134);
      ctx.lineTo(93, 134);
      ctx.quadraticCurveTo(80, 134, 73, 143);
      ctx.bezierCurveTo(46, 168, 33, 197, 14, 182);
      ctx.bezierCurveTo(-17, 171, 23, 54, 42, 20);
      ctx.closePath();
    });
    for (const [x, y, r] of [[80, 53, 17], [107, 101, 19], [186, 101, 17], [138, 24, 9]]) {
      circle(x, y, r, glass);
    }
    for (const [x, y, color] of [[208, 41, '#92792b'], [225, 59, '#88443f'], [208, 77, '#49734a'], [190, 59, '#396899']]) {
      circle(x, y, 9, color);
    }
  } else {
    box(49, 271, 432, 27, 12, metal);
    box(2, 2, 528, 281, 6, metal);
    box(2, 37, 528, 215, 0, glass);
    box(65, 68, 285, 155, 0, '#5d6262');
    box(437, 37, 93, 215, 0, '#202020');
    box(449, 87, 69, 1, 0, yellow);
    box(449, 129, 69, 1, 0, yellow);
    ctx.fillStyle = yellow;
    ctx.font = '18px monospace';
    ctx.fillText('12:30', 457, 68);
  }
  return art.toDataURL();
}

const physics = window.Matter && createPhysics(window.Matter);

function createPhysics({ Engine, Render, Runner, Bodies, Body, Composite, Constraint, Query, Sleeping }) {
  const engine = Engine.create({ enableSleeping: false });
  const render = Render.create({
    canvas,
    engine,
    options: { background: 'transparent', wireframes: false, pixelRatio: Math.min(devicePixelRatio, 2) },
  });
  const runner = Runner.create();
  const bodies = [];
  const textures = Object.fromEntries(Object.keys(sprites).map(name => {
    const fallback = spriteImage(name);
    const image = new Image();
    const texture = { url: fallback, image: null };
    image.onload = () => {
      const [w, h, , , phoneTilt] = sprites[name];
      const strokeWidth = 3;
      const padding = strokeWidth + 1;

      const art = document.createElement('canvas');
      art.width = w * 2 + padding * 2;
      art.height = h * 2 + padding * 2;

      const ctx = art.getContext('2d');
      ctx.translate(art.width / 2, art.height / 2);

      if (name === 'phone') {
        // Straighten the PNG before Matter.js applies the body's tilt.
        ctx.rotate(-phoneTilt);
        const drawWidth = image.naturalWidth * 512 / image.naturalHeight;
        ctx.drawImage(image, -drawWidth / 2, -256, drawWidth, 512);
      } else {
        ctx.drawImage(image, -w, -h, w * 2, h * 2);
      }

      const outline = document.createElement('canvas');
      outline.width = art.width;
      outline.height = art.height;

      const paint = outline.getContext('2d');

      // Expand the sprite silhouette in eight directions.
      for (let direction = 0; direction < 8; direction++) {
        const angle = direction * Math.PI / 4;
        paint.drawImage(
          art,
          Math.cos(angle) * strokeWidth,
          Math.sin(angle) * strokeWidth
        );
      }

      paint.globalCompositeOperation = 'source-in';
      paint.fillStyle = '#e5ff35';
      paint.fillRect(0, 0, outline.width, outline.height);

      paint.globalCompositeOperation = 'source-over';
      paint.drawImage(art, 0, 0);

      texture.url = outline.toDataURL();
      texture.image = { naturalWidth: w * 2, naturalHeight: h * 2 };

      for (const body of bodies.filter(body => body.label === name)) {
        resizeSprite(body);
      }
    };
    image.src = 'assets/' + name + '.png';
    return [name, texture];
  }));
  let walls;
  let drag;
  let width = 0;
  let height = 0;
  const boundaryCategory = 0x0002;

  function scale() {
    return Math.min(width / 1512, height / 982);
  }

  function resizeSprite(body) {
    const [w, h] = sprites[body.label];
    const { url, image } = textures[body.label];
    const size = scale() * deviceSizes[body.label];
    Object.assign(body.render.sprite, {
      texture: url,
      xScale: size * w / (image?.naturalWidth || w),
      yScale: size * h / (image?.naturalHeight || h),
    });
  }

  function resize() {
    if (scene.hidden) return;
    const oldWidth = width;
    const oldHeight = height;
    const oldScale = scale();
    width = scene.clientWidth;
    height = scene.clientHeight;
    Render.setSize(render, width, height);
    if (walls) Composite.remove(engine.world, walls, true);
    walls = Composite.create();
    const fixed = {
      isStatic: true,
      collisionFilter: { category: boundaryCategory },
      render: { visible: false },
    };
    Composite.add(walls, [
      Bodies.rectangle(width / 2, height * .95 + 50, width + 200, 100, fixed),
      Bodies.rectangle(-50, height / 2, 100, height + 2400, fixed),
      Bodies.rectangle(width + 50, height / 2, 100, height + 2400, fixed),
    ]);
    Composite.add(engine.world, walls);
    for (const body of bodies) {
      const ratio = scale() / oldScale;
      const fixed = body.isStatic;
      if (fixed) Body.setStatic(body, false);
      Body.scale(body, ratio, ratio);
      Body.setPosition(body, { x: body.position.x * width / oldWidth, y: body.position.y * height / oldHeight });
      if (fixed) Body.setStatic(body, true);
      resizeSprite(body);
    }
  }

  function add(batches, avalanche = false) {
    const group = Composite.create({ label: 'Fact ' + (step + 1) + ' device batch' });
    const animated = !reducedMotion.matches;
    if (animated && avalanche) {
      for (const body of bodies) {
        if (body.isStatic || body.bounds.max.y < 0) continue;

        Sleeping.set(body, false);

        const direction = body.position.x < width / 2 ? -1 : 1;
        Body.setVelocity(body, {
          x: direction * (3 + Math.random() * 3),
          y: -7 - Math.random() * 4,
        });
        Body.setAngularVelocity(body, direction * 0.06);
      }
    }
    const columns = width < 600 ? 6 : 9;
    let index = 0;
    for (const [name, count] of Object.entries(batches)) {
      const [w, h, , , angle] = sprites[name];
      const size = scale() * deviceSizes[name];
      for (let i = 0; i < count; i++, index++) {
        const slot = animated ? index : bodies.length;
        const column = (slot * 5) % columns;
        const row = Math.floor(slot / columns);
        const offset = ((row % 3) - 1) * .18;
        const burst = animated && avalanche;
        const lane = (column + 0.5 + offset) / columns;

        const x = width * (burst ? 0.25 + 0.5 * lane : 0.1 + 0.8 * lane);
        const y = animated
          ? -h * size - row * (burst ? 64 : 132) * Math.max(scale(), 0.45)
          - (index % 5) * (burst ? 14 : 32)
          : height * 0.91 - row * Math.min(width / 17, height * 0.024);
        const body = Bodies.rectangle(x, y, w * size, h * size, {
          label: name,
          angle: angle + (index % 7 - 3) * 0.23,
          friction: 0.72,
          frictionAir: 0.025,
          restitution: 0.12,
          isStatic: !animated,
        });
        if (animated) Body.setAngularVelocity(body, (index % 5 - 2) * .013);
        if (burst) {
          Body.setVelocity(body, {
            x: (lane - 0.5) * 5,
            y: 3,
          });
        }
        resizeSprite(body);
        bodies.push(body);
        Composite.add(group, body);
      }
    }
    Composite.add(engine.world, group);
  }

  function stopDrag(at) {
    if (!drag) return;
    const { body, constraint, start } = drag;
    Composite.remove(engine.world, constraint);
    const moved = at && Math.hypot(at.x - start.x, at.y - start.y) > 24;
    const atEdge = at && (at.x < 16 || at.x > width - 16 || at.y < 16 || at.y > height - 16);
    if (moved && atEdge) {
      Composite.remove(engine.world, body, true);
      bodies.splice(bodies.indexOf(body), 1);
    } else {
      body.collisionFilter.mask |= boundaryCategory;
      if (reducedMotion.matches) Body.setStatic(body, true);
    }
    drag = null;
    scene.classList.remove('dragging');
  }

  function point(event) {
    const rect = scene.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function bodyAt(event) {
    return Query.point(bodies, point(event)).at(-1);
  }

  scene.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    const at = point(event);
    const body = bodyAt(event);
    if (!body) return;
    event.preventDefault();
    if (body.isStatic) Body.setStatic(body, false);
    if (body.isSleeping) Sleeping.set(body, false);
    body.collisionFilter.mask &= ~boundaryCategory;
    const constraint = Constraint.create({
      pointA: at,
      bodyB: body,
      pointB: { x: at.x - body.position.x, y: at.y - body.position.y },
      stiffness: .2,
      damping: .15,
      render: { visible: false },
    });
    drag = { id: event.pointerId, body, constraint, start: at };
    Composite.add(engine.world, constraint);
    scene.setPointerCapture(event.pointerId);
    scene.classList.add('dragging');
  });

  scene.addEventListener('pointermove', event => {
    const at = point(event);
    if (drag?.id === event.pointerId) drag.constraint.pointA = at;
    scene.classList.toggle('grabbable', Query.point(bodies, at).length > 0);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    scene.addEventListener(event, e => {
      if (drag?.id === e.pointerId) stopDrag(event === 'pointerup' ? point(e) : null);
    });
  }
  window.addEventListener('resize', resize);
  resize();
  Render.run(render);
  Runner.run(runner, engine);
  function dropAll() {
    stopDrag();
    Composite.remove(engine.world, walls, true);
    walls = null;

    if (reducedMotion.matches) {
      for (const body of bodies.splice(0)) {
        Composite.remove(engine.world, body, true);
      }
      return Promise.resolve();
    }

    for (const body of bodies) {
      if (body.isStatic) Body.setStatic(body, false);
      Sleeping.set(body, false);
      Body.setVelocity(body, { x: body.velocity.x, y: 8 });
    }

    return new Promise(resolve => {
      const deadline = performance.now() + 1800;

      function checkFall(now) {
        const allBelowScreen = bodies.every(body => body.bounds.min.y > height);

        if (!allBelowScreen && now < deadline) {
          requestAnimationFrame(checkFall);
          return;
        }

        for (const body of bodies.splice(0)) {
          Composite.remove(engine.world, body, true);
        }

        resolve();
      }

      requestAnimationFrame(checkFall);
    });
  }
  return { add, bodyAt, resize, dropAll };
}

async function nextFact() {
  if (step === facts.length - 1) {
    advance.disabled = true;
    await physics?.dropAll();
    location.hash = 'map';
    advance.disabled = false;
    return;
  }

  const entry = facts[++step];
  document.querySelector('#wordmark').hidden = true;
  fact.hidden = false;
  scene.classList.add('playing');
  stat.textContent = entry.title;
  stat.className = entry.style || '';
  detail.textContent = entry.detail;
  advance.textContent = entry.button;
  advance.classList.remove('start');
  scene.dataset.fact = String(step + 1);

  if (!reducedMotion.matches) {
    for (const animation of fact.getAnimations()) {
      animation.cancel();
    }

    fact.animate(
      [
        { opacity: 0, translate: '0 8px' },
        { opacity: 1, translate: '0 0' },
      ],
      {
        duration: 1000,
        easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      }
    );
  }
  physics?.add(entry.batches, entry.avalanche);
}

advance.addEventListener('click', event => {
  if (event.detail > 0 && physics?.bodyAt(event)) return;
  nextFact();
});

const citySites = [
  ['Bronx · Hunts Point', 'Farragut Street and the East River, near the Fulton Fish Market', [40.805, -73.874]],
  ['Brooklyn · Greenpoint', '459 North Henry Street, entrance off Kingsland Avenue', [40.728, -73.944]],
  ['Manhattan · Two Bridges', '74 Pike Slip, under the Manhattan Bridge', [40.710, -73.993]],
  ['Queens · College Point', '30th Avenue between 120th and 122nd Streets', [40.771, -73.847]],
  ['Staten Island · Fresh Kills', 'Southbound West Shore Expressway, Muldoon Avenue exit', [40.564, -74.191]],
];

function directions(name, address) {
  return 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent('DSNY Special Waste Drop-Off ' + name + ' ' + address + ', NYC');
}

for (const [name, address] of citySites) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.textContent = name;
  link.href = directions(name, address);
  item.append(link, ' · ' + address);
  document.querySelector('#locations').append(item);
}
let map;

function route() {
  const id = ['map', 'resources', 'why'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  for (const section of document.querySelectorAll('main > section')) section.hidden = section.id !== id;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (id === 'home') physics?.resize();
  if (id !== 'home') document.querySelector('#' + id + ' h1').focus({ preventScroll: true });
  if (id !== 'map' || !window.L) return;
  if (!map) {
    document.querySelector('#city-map').hidden = false;
    map = L.map('city-map', { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);
    for (const [name, address, coordinates] of citySites) {
      const link = document.createElement('a');
      link.href = directions(name, address);
      link.textContent = name + ' directions';

      L.marker(coordinates, {
        title: name,
        alt: name,
        icon: L.divIcon({
          className: 'dropoff-pin',
          iconSize: [20, 20],
          iconAnchor: [10, 10],
          popupAnchor: [0, -10],
        }),
      }).addTo(map).bindPopup(link);
    }

    map.fitBounds(citySites.map(site => site[2]), { padding: [22, 22] });
  } else {
    map.invalidateSize();
  }
}

window.addEventListener('hashchange', route);
route();