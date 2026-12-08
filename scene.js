const TAU = Math.PI * 2;
const FOV = 43;
const HALF_FOV = Math.tan(FOV * Math.PI / 360);
const PALETTE = ['#2e956e', '#56c390', '#badb9a', '#ffcb71', '#ffe8b7', '#dd8d71', '#c2ddd1'];
const MOTION = matchMedia('(prefers-reduced-motion: reduce)');

function makeRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeParticles() {
  const random = makeRandom(1225);
  const groups = PALETTE.map(() => []);
  function add(index, x, y, z) {
    groups[index].push({
      home: [x, y, z],
      far: [(random() - .5) * 14, (random() - .5) * 6.1, (random() - .5) * 7],
    });
  }

  for (let i = 0; i < 3800; i++) {
    const height = random();
    const angle = random() * TAU;
    const radius = (1 - height) * (1.88 + .24 * Math.cos(height * 32)) * (.3 + .7 * Math.sqrt(random()));
    const light = random();
    const color = light < .57 ? 0 : light < .9 ? 1 : 2;
    add(color, Math.cos(angle) * radius, -2.26 + height * 4.57, Math.sin(angle) * radius);
  }

  for (let i = 0; i < 440; i++) {
    const fraction = i / 439;
    const angle = fraction * TAU * 4.25 + .65;
    const radius = 1.97 * (1 - fraction) + .1 + (random() - .5) * .15;
    const color = random() < .7 ? 3 : 4;
    add(color, Math.cos(angle) * radius, -2.11 + fraction * 4.27 + (random() - .5) * .12, Math.sin(angle) * radius);
  }

  for (let i = 0; i < 104; i++) {
    const height = random();
    const angle = random() * TAU;
    const radius = 1.9 * (1 - height) + .06;
    const color = [3, 4, 5][i % 3];
    add(color, Math.cos(angle) * radius, -2.15 + height * 4.35, Math.sin(angle) * radius);
  }

  for (let i = 0; i < 255; i++) {
    const angle = random() * TAU;
    const radius = 1.6 + random() * 1.25;
    add(i % 3 === 0 ? 3 : 6, Math.cos(angle) * radius, -2.44 + random() * .12, Math.sin(angle) * radius * .8);
  }
  return groups;
}

function starPath(context, center, radius) {
  context.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    const length = i % 2 ? radius * .43 : radius;
    context.lineTo(center + Math.cos(angle) * length, center + Math.sin(angle) * length);
  }
  context.closePath();
}

function makeSprite(isStar = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 1, 64, 64, 64);
  gradient.addColorStop(0, isStar ? '#ffe4a7' : '#fff');
  gradient.addColorStop(.19, isStar ? '#ffd78275' : '#fff9');
  gradient.addColorStop(.48, isStar ? '#ffbf522b' : '#fff1');
  gradient.addColorStop(1, '#fff0');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  if (isStar) {
    starPath(context, 64, 29);
    context.fillStyle = '#fff0c6';
    context.fill();
    starPath(context, 64, 16);
    context.fillStyle = '#fff9e8';
    context.fill();
  }
  return canvas;
}

function drawSky(context, width, height, time, flakes) {
  context.clearRect(0, 0, width, height);
  for (const [x, y, radius, opacity] of flakes) {
    context.globalAlpha = opacity;
    context.fillStyle = '#dfedce';
    context.beginPath();
    context.arc(x * width, ((y + time * radius * .006) % 1) * height, radius, 0, TAU);
    context.fill();
  }
  context.globalAlpha = 1;
}

function createWebGL(THREE, stage, groups, glow, starSprite) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, .1, 90);
  const tree = new THREE.Group();
  const glowTexture = new THREE.CanvasTexture(glow);
  const starTexture = new THREE.CanvasTexture(starSprite);
  starTexture.colorSpace = THREE.SRGBColorSpace;
  scene.add(tree);

  const positions = groups.map((points, index) => {
    const buffer = new THREE.BufferAttribute(new Float32Array(points.length * 3), 3);
    buffer.setUsage(THREE.DynamicDrawUsage);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', buffer);
    const highlights = index > 2 && index < 6;
    const material = new THREE.PointsMaterial({
      color: PALETTE[index], map: glowTexture, size: highlights ? .141 : .112,
      transparent: true, opacity: highlights ? .93 : .67, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Points(geometry, material);
    mesh.frustumCulled = false;
    tree.add(mesh);
    return buffer;
  });

  const star = new THREE.Sprite(new THREE.SpriteMaterial({
    map: starTexture, transparent: true, depthWrite: false,
  }));
  star.position.y = 2.59;
  star.scale.set(.94, .94, 1);
  scene.add(star);
  renderer.domElement.className = 'webgl';
  stage.append(renderer.domElement);

  return {
    canvas: renderer.domElement,
    resize(width, height, pixelRatio, distance) {
      camera.aspect = width / height;
      camera.position.z = distance;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
    },
    draw(angle, spread) {
      groups.forEach((points, index) => {
        const buffer = positions[index];
        points.forEach(({home, far}, i) => {
          buffer.setXYZ(i, home[0] + (far[0] - home[0]) * spread,
            home[1] + (far[1] - home[1]) * spread, home[2] + (far[2] - home[2]) * spread);
        });
        buffer.needsUpdate = true;
      });
      tree.rotation.y = angle;
      star.material.opacity = Math.max(0, 1 - spread * 2.4);
      renderer.render(scene, camera);
    },
    dispose() {
      renderer.domElement.remove();
      for (const mesh of tree.children) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      glowTexture.dispose();
      starTexture.dispose();
      star.material.dispose();
      renderer.dispose();
    },
  };
}

export function startScene(stage, canvas) {
  const context = canvas.getContext('2d');
  if (!context) return { rotate() {}, scatter() {}, burst() {} };

  const groups = makeParticles();
  const random = makeRandom(2026);
  const flakes = Array.from({length: 95}, () => [random(), random(), .4 + random() * 1.2, .16 + random() * .58]);
  const glow = makeSprite();
  const starSprite = makeSprite(true);
  let webgl;
  let width = 1;
  let height = 1;
  let distance = 10;
  let pixelRatio = 1;
  let rotation = .28;
  let spread = MOTION.matches ? 0 : .25;
  let scattered = false;
  let burstUntil = 0;
  let snowTime = 0;
  let previous = performance.now();
  let dirty = true;

  function resize() {
    width = Math.max(1, stage.clientWidth);
    height = Math.max(1, stage.clientHeight);
    pixelRatio = Math.min(devicePixelRatio || 1, 1.75);
    distance = Math.max(3.05, 2.82 / (width / height)) / HALF_FOV;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    webgl?.resize(width, height, pixelRatio, distance);
    dirty = true;
  }

  function drawTree() {
    const sine = Math.sin(rotation);
    const cosine = Math.cos(rotation);
    groups.forEach((points, index) => {
      context.fillStyle = PALETTE[index];
      const isLight = index >= 3 && index <= 5;
      context.globalAlpha = isLight ? .77 : .52;
      context.beginPath();
      for (let i = 0; i < points.length; i += isLight ? 1 : 2) {
        const {home, far} = points[i];
        const x = home[0] + (far[0] - home[0]) * spread;
        const y = home[1] + (far[1] - home[1]) * spread;
        const z = home[2] + (far[2] - home[2]) * spread;
        const scale = height / (2 * HALF_FOV * (distance - (cosine * z - sine * x)));
        const pointX = width / 2 + (cosine * x + sine * z) * scale;
        const pointY = height / 2 - y * scale;
        const radius = Math.max(.55, scale * (isLight ? .024 : .015));
        context.moveTo(pointX + radius, pointY);
        context.arc(pointX, pointY, radius, 0, TAU);
      }
      context.fill();
    });
    const scale = height / (2 * HALF_FOV * distance);
    const size = .94 * scale;
    context.globalAlpha = Math.max(0, 1 - spread * 2.4);
    context.drawImage(starSprite, (width - size) / 2, height / 2 - 2.59 * scale - size / 2, size, size);
    context.globalAlpha = 1;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(.05, (now - previous) / 1000);
    previous = now;
    const target = scattered || now < burstUntil ? 1 : 0;
    if (MOTION.matches && !dirty && spread === target) return;
    dirty = false;
    if (MOTION.matches) {
      spread = target;
    } else {
      spread += (target - spread) * (1 - Math.exp(-elapsed * 4));
      snowTime += elapsed;
      rotation += elapsed * .16;
    }
    drawSky(context, width, height, snowTime, flakes);
    if (webgl) webgl.draw(rotation, spread);
    else drawTree();
  }

  new ResizeObserver(resize).observe(stage);
  resize();
  frame(previous);
  stage.dataset.renderer = 'canvas';
  import('./vendor/three.module.min.js').then(THREE => {
    webgl = createWebGL(THREE, stage, groups, glow, starSprite);
    webgl.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      webgl.dispose();
      webgl = undefined;
      stage.dataset.renderer = 'canvas';
      dirty = true;
    }, {once: true});
    stage.dataset.renderer = 'webgl';
    resize();
  }).catch(() => {
    webgl?.dispose();
    webgl = undefined;
    stage.dataset.renderer = 'canvas';
    dirty = true;
  });

  return {
    rotate(delta) { rotation += delta; dirty = true; },
    scatter(value) { scattered = value; burstUntil = 0; dirty = true; },
    burst() {
      if (!MOTION.matches) burstUntil = performance.now() + 4200;
    },
  };
}
