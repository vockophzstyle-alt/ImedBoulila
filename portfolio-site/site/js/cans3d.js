/* Scènes 3D (three.js) : les canettes Éclipse, le sous-verre seul, le symbole Hors Cadre.
   three.js n’est chargé que lorsqu’une scène approche de l’écran. */

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
let threePromise = null;
const loadThree = () => threePromise || (threePromise = Promise.all([
  import("three"),
  import("three/addons/environments/RoomEnvironment.js")
]));

const BUILDERS = { cans: buildCans, coaster: buildCoaster, hc: buildHC, onze: buildOnze, cafe: buildCafe, card: buildCard };

document.querySelectorAll("[data-scene]").forEach((stage) => {
  const build = BUILDERS[stage.dataset.scene];
  if (!build) return;
  const io = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    loadThree()
      .then(([THREE, env]) => setup(THREE, env.RoomEnvironment, stage, build))
      .catch((e) => { console.warn("3D indisponible", e); (stage.closest("figure") || stage).hidden = true; });
  }, { rootMargin: "500px 0px" });
  io.observe(stage);
});

/* ---------- Socle commun : rendu, lumière, glisser pour tourner, boucle ---------- */
async function setup(THREE, RoomEnvironment, stage, build) {
  const canvas = stage.querySelector("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // couleurs fidèles au design
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x1a1510, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.0);
  key.position.set(-12, 22, 18);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe7c0, 0.5);
  rim.position.set(14, 10, -16);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 500);
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (url, setupTex) => new Promise((res, rej) => loader.load(url, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    if (setupTex) setupTex(t);
    res(t);
  }, undefined, rej));

  const ctx = { THREE, scene, camera, renderer, stage, tex, view: { yaw: 0, pitch: 0.2, dist: 50, target: new THREE.Vector3() } };
  const api = await build(ctx); // { layout(), tick(dt, now) }

  // Glisser pour tourner (souris ou doigt) ; le défilement vertical reste libre sur téléphone
  let tYaw = ctx.view.yaw, tPitch = ctx.view.pitch, dragging = false, lx = 0, ly = 0;
  ctx.lastInteract = -1e9;
  stage.addEventListener("pointerdown", (e) => {
    dragging = true; lx = e.clientX; ly = e.clientY; ctx.lastInteract = performance.now();
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    tYaw += (e.clientX - lx) * 0.008;
    if (e.pointerType === "mouse") tPitch = Math.min(ctx.view.maxPitch ?? 0.75, Math.max(ctx.view.minPitch ?? -0.4, tPitch + (e.clientY - ly) * 0.005));
    lx = e.clientX; ly = e.clientY; ctx.lastInteract = performance.now();
  });
  const end = () => { dragging = false; };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
  ctx.isDragging = () => dragging;
  ctx.setPitchTarget = (p) => { tPitch = p; };
  ctx.getPitchTarget = () => tPitch;

  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    api.layout();
    camera.updateProjectionMatrix();
  }
  function render() {
    const v = ctx.view;
    v.yaw += (tYaw - v.yaw) * 0.12;
    v.pitch += (tPitch - v.pitch) * 0.12;
    camera.position.set(
      v.target.x + Math.sin(v.yaw) * Math.cos(v.pitch) * v.dist,
      v.target.y + Math.sin(v.pitch) * v.dist,
      v.target.z + Math.cos(v.yaw) * Math.cos(v.pitch) * v.dist);
    camera.lookAt(v.target);
    renderer.render(scene, camera);
  }

  let visible = false, running = false, last = performance.now();
  function loop(now) {
    if (!visible) { running = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    api.tick(dt, now);
    render();
    requestAnimationFrame(loop);
  }
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && api.onShow) api.onShow();
    if (visible && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
  }).observe(stage);
  window.addEventListener("resize", () => { layout(); render(); });
  layout();
  render();
}

// Distance de caméra pour faire tenir une largeur et une hauteur données
function fitDistance(THREE, camera, halfW, halfH) {
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  return Math.max(halfW / Math.tan(hfov / 2), halfH / Math.tan(vfov / 2));
}

// Ombre douce au sol
function softShadow(THREE, size) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,.6)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

/* ---------- Éclipse : les 3 canettes ---------- */
async function buildCans({ THREE, scene, camera, tex, view }) {
  // on rogne les traits de coupe de l’étiquette
  const trim = (t) => { t.repeat.set(1 - 0.024, 1 - 0.03); t.offset.set(0.012, 0.015); };
  const labels = await Promise.all(["penumbra", "umbra", "zenith"].map((n) => tex(`assets/3d/label_${n}.jpg`, trim)));

  // Canette 473 ml : Ø 66 mm (1 unité = 1 cm). L’étiquette fait tout le tour et couvre
  // toute la paroi droite ; le métal ne reste visible qu’au fond et à l’épaule.
  const R = 3.3;
  // étiquette un peu plus haute pour couvrir la canette jusqu’au bord du couvercle
  const LABEL_H = (2 * Math.PI * R) / (2220 / 1434) * 1.07;
  const BOTTOM_H = 0.22, NECK_H = 0.3, TOP_R = 3.0;
  const metal = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 1, roughness: 0.3 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0xa9adb3, metalness: 1, roughness: 0.4 });

  function makeCan(map) {
    const can = new THREE.Group();
    // étiquette mate : le design reste lisible (peu de reflets)
    const labelMat = new THREE.MeshStandardMaterial({ map, metalness: 0, roughness: 0.62, envMapIntensity: 0.25 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, LABEL_H, 128, 1, true, Math.PI, Math.PI * 2), labelMat);
    body.position.y = BOTTOM_H + LABEL_H / 2;
    can.add(body);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.9, BOTTOM_H, 96, 1, true), metal);
    base.position.y = BOTTOM_H / 2;
    can.add(base);
    const baseCap = new THREE.Mesh(new THREE.CircleGeometry(R * 0.9, 64), lidMat);
    baseCap.rotation.x = Math.PI / 2;
    baseCap.position.y = 0.01;
    can.add(baseCap);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(TOP_R, R, NECK_H, 96, 1, true), metal);
    neck.position.y = BOTTOM_H + LABEL_H + NECK_H / 2;
    can.add(neck);
    const topY = BOTTOM_H + LABEL_H + NECK_H;
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(TOP_R, 0.13, 16, 96), metal);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = topY + 0.06;
    can.add(rimRing);
    const lid = new THREE.Mesh(new THREE.CircleGeometry(TOP_R - 0.06, 64), lidMat);
    lid.rotation.x = -Math.PI / 2;
    lid.position.y = topY - 0.04;
    can.add(lid);
    return can;
  }

  const slots = labels.map((map) => {
    const slot = new THREE.Group();
    slot.add(softShadow(THREE, 11));
    const can = makeCan(map);
    slot.add(can);
    scene.add(slot);
    return { slot, can };
  });
  // départ : la lune de chaque étiquette face au visiteur
  slots.forEach((s) => { s.can.rotation.y = 0; });

  view.target.set(0, 7.2, 0);
  view.pitch = 0.18;
  return {
    layout() {
      const narrow = camera.aspect < 1.1;
      const pos = narrow ? [[-4.6, -3.6], [4.6, -3.6], [0, 4.2]] : [[-9.5, 0], [0, 0], [9.5, 0]];
      slots.forEach((s, i) => s.slot.position.set(pos[i][0], 0, pos[i][1]));
      view.dist = fitDistance(THREE, camera, narrow ? 10 : 14.5, 9.5) * 1.05;
    },
    tick(dt) {
      if (reduce) return;
      // rotation lente, chaque canette à son rythme
      slots.forEach((s, i) => { s.can.rotation.y += dt * (0.22 + i * 0.03); });
    }
  };
}

/* ---------- Éclipse : le sous-verre seul, recto et verso ---------- */
async function buildCoaster({ THREE, scene, camera, tex, view }) {
  // le disque suit le tracé de découpe (cercle de 385 px de rayon, centré) :
  // on recadre juste à l’intérieur (380 px) pour que ce trait violet ne se voie pas
  const m = (492 - 380) / 984;
  const trim = (t) => { t.repeat.set(1 - 2 * m, 1 - 2 * m); t.offset.set(m, m); };
  const [recto, verso] = await Promise.all([tex("assets/3d/coaster_recto.jpg", trim), tex("assets/3d/coaster_verso.jpg", trim)]);
  // la face du dessus est lue tête en bas une fois le disque debout : on la tourne de 180°
  verso.repeat.set(-(1 - 2 * m), -(1 - 2 * m));
  verso.offset.set(1 - m, 1 - m);

  const RAD = 5;
  const side = new THREE.MeshStandardMaterial({ color: 0xf1e8c2, roughness: 0.95 });
  const faceA = new THREE.MeshStandardMaterial({ map: verso, roughness: 0.8, envMapIntensity: 0.3 });
  const faceB = new THREE.MeshStandardMaterial({ map: recto, roughness: 0.8, envMapIntensity: 0.3 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(RAD, RAD, 0.28, 128), [side, faceA, faceB]);
  // le disque se tient debout, face au visiteur
  const holder = new THREE.Group();
  // debout face au visiteur, puis tourné sur son axe pour que le texte soit droit
  disc.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
  holder.add(disc);
  scene.add(holder);

  view.target.set(0, 0, 0);
  view.pitch = 0;
  view.minPitch = -0.5; view.maxPitch = 0.5;
  return {
    layout() { view.dist = fitDistance(THREE, camera, 6, 6) * 1.1; },
    tick(dt, now) {
      if (reduce) return;
      // il tourne lentement sur lui-même : verso, tranche, recto…
      holder.rotation.y += dt * 0.55;
      holder.position.y = Math.sin(now / 900) * 0.15;
    }
  };
}

/* ---------- Hors Cadre : le symbole en 3D ----------
   Géométrie relevée au pixel dans assets/img/hc_l02.png (repère de l’image, y vers le bas). */
async function buildHC({ THREE, scene, camera, view, stage }) {
  const S = 1 / 40; // 40 px = 1 unité
  const CX = 276, CY = 241; // centre du symbole complet (pièce comprise)
  const P = (x, y) => new THREE.Vector2((x - CX) * S, -(y - CY) * S);
  const shapeFrom = (pts) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y))); s.closePath(); return s; };
  const rect = (x0, y0, x1, y1) => [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)];

  // cadre blanc : carré de 371 × 369 px, épaisseur 63 px
  const white = shapeFrom(rect(0, 0, 371, 369));
  white.holes.push(shapeFrom(rect(63, 62, 307, 305).reverse()));
  // cadre orange : ouvert à droite entre y = 197 et y = 269
  const orange = shapeFrom([
    P(63, 49), P(434, 49), P(434, 197), P(370, 197), P(370, 110), P(127, 110),
    P(127, 368), P(370, 368), P(370, 269), P(434, 269), P(434, 434), P(63, 434)
  ]);
  // la petite pièce qui sort du cadre
  const piece = shapeFrom(rect(489, 197, 553, 269));

  const DEPTH = 0.9;
  const extrude = (shape) => new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3 });
  const matW = new THREE.MeshStandardMaterial({ color: 0xF4EFE6, roughness: 0.45, metalness: 0 });
  const matO = new THREE.MeshStandardMaterial({ color: 0xD25D27, roughness: 0.4, metalness: 0 });
  const mW = new THREE.Mesh(extrude(white), matW);
  const mO = new THREE.Mesh(extrude(orange), matO);
  // la pièce est centrée sur elle-même pour apparaître et pivoter sur place
  const pieceGeo = extrude(piece);
  const pc = P(521, 233);
  pieceGeo.translate(-pc.x, -pc.y, 0);
  const mP = new THREE.Mesh(pieceGeo, matO.clone());
  mP.position.set(pc.x, pc.y, 0);
  // le cadre orange est posé devant le blanc, comme dans le logo
  mW.position.z = -DEPTH * 1.2;
  mO.position.z = 0;
  const logo = new THREE.Group();
  logo.add(mW, mO, mP);
  scene.add(logo);
  const glow = new THREE.PointLight(0xff6a2b, 0, 12);
  glow.position.set(0, 0, 3);
  scene.add(glow);

  // Intro : la pièce apparaît, puis les cadres se construisent
  let t0 = null;
  const pieceHome = mP.position.clone();
  let hover = false;
  stage.addEventListener("pointerenter", () => { hover = true; });
  stage.addEventListener("pointerleave", () => { hover = false; });

  view.target.set(0, 0, 0);
  view.pitch = 0.08;
  view.yaw = -0.35;
  return {
    onShow() { if (t0 === null) t0 = performance.now(); },
    layout() { view.dist = fitDistance(THREE, camera, 8.6, 6.6) * 1.05; },
    tick(dt, now) {
      const t = reduce ? 99 : (now - (t0 ?? now)) / 1000;
      const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
      // 1. la pièce orange, seule
      const a = ease(t / 0.6);
      mP.scale.setScalar(Math.max(0.001, a));
      // 2. le cadre orange se trace (il s’épaissit depuis le plan)
      const b = ease((t - 0.6) / 0.8);
      mO.scale.set(1, 1, Math.max(0.001, b));
      matO.opacity = b; matO.transparent = b < 1;
      // 3. le cadre blanc
      const c = ease((t - 1.2) / 0.8);
      mW.scale.set(1, 1, Math.max(0.001, c));
      matW.opacity = c; matW.transparent = c < 1;
      if (reduce) return;
      // ensuite : léger flottement, et la pièce sort du cadre (plus loin au survol)
      const idle = Math.max(0, t - 2);
      logo.rotation.y = Math.sin(idle * 0.5) * 0.18;
      logo.rotation.x = Math.sin(idle * 0.37) * 0.06;
      logo.position.y = Math.sin(idle * 0.8) * 0.12;
      const out = hover ? 1 : (Math.sin(idle * 1.1 - 1.5) + 1) / 2;
      mP.position.x = pieceHome.x + out * 1.1;
      mP.position.z = pieceHome.z + out * 1.4;
      mP.rotation.z = 0; // la pièce sort bien droite, sans s’incliner
      glow.intensity = out * 6;
    }
  };
}

/* ---------- Onze : le symbole final en 3D ----------
   Géométrie relevée au pixel dans assets/3d/onze_symbol.png (347 × 345 px) :
   deux voies de 65 px d’épaisseur, virages concentriques autour du point (161, 189).
   Voie extérieure : rayons 178 et 113 px. Voie intérieure : rayons 76 et 11 px. */
async function buildOnze({ THREE, scene, camera, view, stage }) {
  const S = 1 / 40, CX = 174.5, CY = 173;
  const X = (x) => (x - CX) * S, Y = (y) => -(y - CY) * S;
  const cx = X(161), cy = Y(189);

  function lane(yTop, yBot, rOut, rIn, xL, xR) {
    // yTop/yBot : bord haut et bas de la partie horizontale ; xL/xR : bords de la partie verticale
    const s = new THREE.Shape();
    s.moveTo(X(10), Y(yTop));
    // on va exactement au point de départ de l’arc (même calcul que three.js) :
    // sinon un micro-segment se crée et le biseau fait une petite marche
    s.lineTo(cx + rOut * S * Math.cos(Math.PI / 2), cy + rOut * S * Math.sin(Math.PI / 2));
    s.absarc(cx, cy, rOut * S, Math.PI / 2, 0, true);   // virage extérieur
    s.lineTo(X(xR), Y(335));
    s.lineTo(X(xL), Y(335));
    s.lineTo(cx + rIn * S * Math.cos(0), cy + rIn * S * Math.sin(0));
    s.absarc(cx, cy, rIn * S, 0, Math.PI / 2, false);   // virage intérieur
    s.lineTo(X(10), Y(yBot));
    s.closePath();
    return s;
  }
  const outer = lane(11, 76, 178, 113, 274, 339);
  const inner = lane(113, 178, 76, 11, 172, 237);

  const geo = new THREE.ExtrudeGeometry([outer, inner], {
    depth: 1.2, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 4, curveSegments: 48
  });
  geo.translate(0, 0, -0.6);
  const mat = new THREE.MeshStandardMaterial({ color: 0xF2501E, roughness: 0.38, metalness: 0.05 });
  const symbol = new THREE.Mesh(geo, mat);
  scene.add(symbol);
  const glow = new THREE.PointLight(0xff6a2b, 4, 14);
  glow.position.set(0, 0, 4);
  scene.add(glow);

  view.target.set(0, 0, 0);
  view.pitch = 0.05;
  view.yaw = -0.3;
  return {
    layout() { view.dist = fitDistance(THREE, camera, 5.2, 5.2) * 1.08; },
    tick(dt, now) {
      if (reduce) return;
      // léger mouvement de flottement
      symbol.rotation.y = Math.sin(now / 1800) * 0.28;
      symbol.rotation.x = Math.sin(now / 2600) * 0.08;
    }
  };
}

/* ---------- L’Art du Café : le dépliant 3 volets en 3D ----------
   Intérieur (cafe_fi) : philosophie | origines | savoir-faire.
   Extérieur (cafe_fe) : lexique | contact | couverture.
   Le dos du volet gauche est la couverture, le dos du volet droit est le lexique.
   Le volet droit se replie d’abord, puis le gauche par-dessus : fermé, on voit la couverture. */
async function buildCafe({ THREE, scene, camera, view, tex }) {
  const [inside, outside] = await Promise.all([tex("assets/img/cafe_fi.jpg"), tex("assets/img/cafe_fe.jpg")]);
  const third = (t, k) => { const c = t.clone(); c.repeat.set(1 / 3, 1); c.offset.set(k / 3, 0); c.needsUpdate = true; return c; };

  const W = 4, H = 7.2, T = 0.03; // un volet : 666 × 1200 px
  const edge = new THREE.MeshStandardMaterial({ color: 0xe9e1d3, roughness: 0.9 });
  const face = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.55, envMapIntensity: 0.35 });
  // BoxGeometry : faces +x, −x, +y, −y, +z (intérieur), −z (extérieur)
  const panel = (inK, outK) => new THREE.Mesh(new THREE.BoxGeometry(W, H, T),
    [edge, edge, edge, edge, face(third(inside, inK)), face(third(outside, outK))]);

  const brochure = new THREE.Group();
  scene.add(brochure);
  const center = panel(1, 1);
  brochure.add(center);
  // volet gauche : charnière sur son bord droit
  const hingeL = new THREE.Group();
  hingeL.position.set(-W / 2, 0, 0);
  const left = panel(0, 2);
  left.position.x = -W / 2;
  hingeL.add(left);
  brochure.add(hingeL);
  // volet droit : charnière sur son bord gauche
  const hingeR = new THREE.Group();
  hingeR.position.set(W / 2, 0, 0);
  const right = panel(2, 0);
  right.position.x = W / 2;
  hingeR.add(right);
  brochure.add(hingeR);

  const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  // cycle : fermé → s’ouvre (gauche puis droit) → ouvert → se referme (droit puis gauche)
  const CYCLE = 11;
  function setFold(open) {
    // open : 0 = fermé, 1 = à plat ; le gauche s’ouvre sur la 1re moitié, le droit sur la 2e
    const a = ease(open * 2), b = ease(open * 2 - 1);
    // fermé, chaque volet se pose à plat (180°) sur sa propre couche : le droit sur le centre,
    // le gauche par-dessus. Plus aucun volet ne traverse l’autre.
    hingeL.rotation.y = Math.PI * (1 - a);
    hingeR.rotation.y = -Math.PI * (1 - b);
    hingeR.position.z = 0.045 * (1 - b);
    hingeL.position.z = 0.09 * (1 - a);
    // le dépliant se recentre selon ce qui est ouvert
    brochure.position.x = (W / 2) * a * (1 - b);
  }

  view.target.set(0, 0, 0);
  view.pitch = 0.12;
  view.yaw = 0;
  view.minPitch = -0.6; view.maxPitch = 0.6;
  setFold(reduce ? 1 : 0);
  return {
    layout() { view.dist = fitDistance(THREE, camera, W * 1.6, H * 0.62) * 1.05; },
    tick(dt, now) {
      if (reduce) return;
      const t = (now / 1000) % CYCLE;
      let open;
      if (t < 1.5) open = 0;                       // fermé : la couverture
      else if (t < 4) open = (t - 1.5) / 2.5;      // s’ouvre
      else if (t < 8) open = 1;                    // ouvert : l’intérieur
      else if (t < 10.5) open = 1 - (t - 8) / 2.5; // se referme
      else open = 0;
      setFold(open);
      brochure.rotation.y = Math.sin(now / 2400) * 0.12;
    }
  };
}

/* ---------- Onze : la carte d’affaires en 3D, recto et verso ----------
   En attendant les fichiers à plat, les deux faces sont redressées à partir de la
   photo assets/img/om_cartes.jpg (coins relevés au pixel). Aucune face n’est redessinée. */
function loadImage(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
// découpe un quadrilatère de la photo (TL, TR, BL) et le remet à plat dans un canvas W × H
function flatten(im, TL, TR, BL, W, H, inset) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const ux = (TR[0] - TL[0]), uy = (TR[1] - TL[1]), vx = (BL[0] - TL[0]), vy = (BL[1] - TL[1]);
  // on rentre légèrement dans la carte pour ne pas prendre le bord de la table
  const ox = TL[0] + (ux + vx) * inset, oy = TL[1] + (uy + vy) * inset, k = 1 - 2 * inset;
  const m = new DOMMatrix([ux * k / W, uy * k / W, vx * k / H, vy * k / H, ox, oy]); // dest → photo
  g.imageSmoothingQuality = "high";
  g.setTransform(m.inverse());
  g.drawImage(im, 0, 0);
  return c;
}

async function buildCard({ THREE, scene, camera, view, renderer }) {
  const im = await loadImage("assets/img/om_cartes.jpg");
  const W = 1300, H = 806; // proportions relevées sur la photo (1,61)
  const recto = flatten(im, [298, 254], [949, 254], [297, 659], W, H, 0.012);
  const verso = flatten(im, [1180, 118], [1754, 410], [1000, 472], W, H, 0.014);
  const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  const edge = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.9 });
  const face = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, envMapIntensity: 0.3 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(8.9, 8.9 * H / W, 0.05),
    [edge, edge, edge, edge, face(tex(recto)), face(tex(verso))]);
  scene.add(card);

  view.target.set(0, 0, 0);
  view.pitch = 0.1;
  view.minPitch = -0.6; view.maxPitch = 0.6;
  return {
    layout() { view.dist = fitDistance(THREE, camera, 5.4, 3.8) * 1.1; },
    tick(dt, now) {
      if (reduce) return;
      // la carte tourne lentement et montre son recto puis son verso
      card.rotation.y += dt * 0.5;
      card.rotation.x = Math.sin(now / 1900) * 0.08;
      card.position.y = Math.sin(now / 1300) * 0.08;
    }
  };
}

