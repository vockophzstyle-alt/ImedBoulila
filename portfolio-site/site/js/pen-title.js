/* Accueil : « PORTFOLIO » tracé à la plume.
   Les contours viennent de la vraie police (Space Grotesk Bold, lue avec opentype.js).
   Chaque lettre se trace au néon à son tour ; ses points d’ancrage (carrés) et ses poignées
   apparaissent pendant le tracé, puis s’effacent. Si la police ne charge pas, le contour CSS reste. */

const OPENTYPE = "https://cdn.jsdelivr.net/npm/opentype.js@1.3.4/dist/opentype.module.min.js";
const FONT = "https://cdn.jsdelivr.net/npm/@fontsource/space-grotesk@5/files/space-grotesk-latin-700-normal.woff";
const SVGNS = "http://www.w3.org/2000/svg";
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const title = document.querySelector(".hero__outline");

const el = (name, attrs, parent) => {
  const n = document.createElementNS(SVGNS, name);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};

let font = null;
let played = false;

async function init() {
  if (!title) return;
  const [ot, buf] = await Promise.all([import(OPENTYPE), fetch(FONT).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })]);
  font = ot.parse(buf);
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  build(!played);
  played = true;
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => build(false), 200); });
}

function build(animate) {
  // le tracé va dans le h1 (pas dans le span, que les traductions réécrivent)
  const host = title.parentElement;
  const old = host.querySelector(".title-pen");
  if (old) old.remove();
  const cs = getComputedStyle(title);
  const fs = parseFloat(cs.fontSize);
  const scale = fs / font.unitsPerEm;
  const tracking = parseFloat(cs.letterSpacing) || 0; // -0.02em, déjà en px
  const text = title.textContent.trim();

  // position de la ligne de base dans le bloc du titre
  const probe = document.createElement("span");
  probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
  title.appendChild(probe);
  const baseline = probe.offsetTop; // relatif au h1 (son parent positionné)
  const left0 = title.offsetLeft;
  probe.remove();

  // une forme par lettre, placées comme le navigateur les place (avance + crénage + interlettrage)
  const glyphs = font.stringToGlyphs(text);
  let x = 0;
  const letters = glyphs.map((g, i) => {
    const path = g.getPath(x, 0, fs);
    const next = glyphs[i + 1];
    x += g.advanceWidth * scale + (next ? font.getKerningValue(g, next) * scale : 0) + tracking;
    return path;
  });
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  letters.forEach((p) => { const b = p.getBoundingBox(); x1 = Math.min(x1, b.x1); y1 = Math.min(y1, b.y1); x2 = Math.max(x2, b.x2); y2 = Math.max(y2, b.y2); });
  const pad = 12;
  const svg = el("svg", {
    class: "title-pen", "aria-hidden": "true", focusable: "false",
    viewBox: `${x1 - pad} ${y1 - pad} ${x2 - x1 + pad * 2} ${y2 - y1 + pad * 2}`,
    width: x2 - x1 + pad * 2, height: y2 - y1 + pad * 2
  });
  svg.style.left = (left0 + x1 - pad) + "px";
  svg.style.top = (baseline + y1 - pad) + "px";
  svg.style.setProperty("--c", "#2F86FF");

  const DRAW = 1.15, STEP = 0.2, START = 0.35;
  // taille des ancres proportionnelle au titre (plus fines sur téléphone)
  const A = Math.max(2.5, Math.min(6, fs * 0.04)), H = A * 0.38;
  letters.forEach((p, i) => {
    const delay = START + i * STEP;
    const glyph = el("path", { d: p.toPathData(2), class: "neon glyph", pathLength: 1 }, svg);
    if (animate && !reduce) glyph.style.animationDelay = delay + "s";
    else glyph.classList.add("is-done");

    if (!animate || reduce) return;
    // points d’ancrage et poignées de la lettre, visibles pendant son tracé
    const g = el("g", { class: "pen pen-glyph" }, svg);
    g.style.animationDelay = delay + "s";
    g.style.animationDuration = (DRAW + 0.9) + "s";
    let px = 0, py = 0;
    p.commands.forEach((c) => {
      if (c.type === "Q" || c.type === "C") {
        const cx = c.type === "Q" ? c.x1 : c.x2, cy = c.type === "Q" ? c.y1 : c.y2;
        el("line", { x1: cx, y1: cy, x2: c.x, y2: c.y }, g);
        el("circle", { cx, cy, r: H }, g);
      }
      if (c.type !== "Z") {
        el("rect", { x: c.x - A / 2, y: c.y - A / 2, width: A, height: A }, g);
        px = c.x; py = c.y;
      }
    });
  });

  host.appendChild(svg);
  title.classList.add("is-traced");
}

// le contour CSS attend le tracé ; s’il n’arrive pas (réseau, police), il s’affiche quand même
if (title) {
  title.classList.add("is-pending");
  const giveUp = setTimeout(() => title.classList.remove("is-pending"), 2500);
  init()
    .then(() => clearTimeout(giveUp))
    .catch((e) => { title.classList.remove("is-pending"); console.warn("Tracé du titre indisponible, contour CSS conservé", e); });
}
