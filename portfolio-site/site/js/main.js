/* Animations : fil conducteur, apparitions, lune Éclipse, Hors Cadre */
(function () {
  "use strict";

  var SVGNS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var main = document.getElementById("main");

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t * t * (3 - 2 * t); }
  function el(name, attrs, parent) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  /* ---------------------------------------------------------
     Tracés vivants : une lueur (« comète ») avance le long du trait
     --------------------------------------------------------- */
  function addComet(path, color, live) {
    if (reduce) return null;
    var c = path.nextElementSibling;
    if (!c || !c.classList.contains("comet")) {
      c = el("path", { "class": "comet", pathLength: 1 });
      path.parentNode.insertBefore(c, path.nextSibling);
      c.style.setProperty("--delay", (-Math.random() * 5).toFixed(2) + "s");
    }
    c.setAttribute("d", path.getAttribute("d"));
    c.style.setProperty("--c", color);
    var len = path.getTotalLength ? path.getTotalLength() : 600;
    c.style.setProperty("--dur", clamp(len / 260, 3, 9).toFixed(1) + "s");
    if (live) c.classList.add("is-live");
    return c;
  }

  // Rectangle d’un élément dans le repère d’un autre (px)
  function boxIn(node, ref) {
    var r = node.getBoundingClientRect(), o = ref.getBoundingClientRect();
    return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, b: r.bottom - o.top, r: r.right - o.left };
  }
  // Boîte serrée du texte d’un élément (sans l’interligne)
  function textBoxIn(node, ref) {
    var range = document.createRange();
    range.selectNodeContents(node);
    var r = range.getBoundingClientRect(), o = ref.getBoundingClientRect();
    return { y: r.top - o.top, b: r.bottom - o.top, x: r.left - o.left, r: r.right - o.left };
  }

  /* ---------------------------------------------------------
     Accueil : les 8 tracés s’ouvrent en éventail SOUS « PORTFOLIO »
     et au-dessus du nom, sans jamais toucher le texte.
     --------------------------------------------------------- */
  var hero = document.querySelector(".hero");
  var heroLive = false;
  function buildHero() {
    if (!hero) return;
    var svg = hero.querySelector(".hero__fan");
    var W = hero.offsetWidth, H = hero.offsetHeight;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var title = textBoxIn(hero.querySelector(".hero__outline"), hero);
    var id = boxIn(hero.querySelector(".hero__id"), hero);
    var top = title.b + 28;
    var bottom = id.y - 28;
    if (bottom - top < 80) bottom = top + 80; // garde une bande lisible
    var gutter = parseFloat(getComputedStyle(hero).paddingLeft) || 60;
    var ax = gutter * 0.45, ay = top + (bottom - top) * 0.55;
    hero.querySelectorAll(".fan .neon").forEach(function (p, i) {
      p.style.setProperty("--k", i);
      var y = top + (bottom - top) * i / 7;
      p.setAttribute("d", "M" + ax + " " + ay + " C " + (ax + W * 0.3) + " " + ay + ", " + (W * 0.55) + " " + y + ", " + (W + 40) + " " + y);
      p._pts = [[ax, ay], [ax + W * 0.3, ay], [W * 0.55, y], [W + 40, y]]; // points de contrôle, pour le survol
      p._comet = addComet(p, p.style.getPropertyValue("--c"), heroLive);
    });
    hero.querySelector(".pen--white").setAttribute("transform", "translate(" + ax + " " + ay + ")");
  }
  if (hero && !reduce) setTimeout(function () {
    heroLive = true;
    hero.querySelectorAll(".comet").forEach(function (c) { c.classList.add("is-live"); });
  }, 2600);

  /* ---------------------------------------------------------
     Contact : les 8 tracés convergent dans la bande vide sous le titre
     --------------------------------------------------------- */
  var contactLive = false;
  function buildContact() {
    var ct = document.querySelector(".contact");
    if (!ct) return;
    var svg = ct.querySelector(".contact__lines");
    var W = ct.offsetWidth, H = ct.offsetHeight;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var band = boxIn(ct.querySelector(".contact__band"), ct);
    // marge de 34 px : même quand les courbes s’écartent au survol, elles restent loin du texte
    var top = band.y + 34, bottom = band.b - 34;
    var px = W * (W < 760 ? 0.82 : 0.74), py = (top + bottom) / 2;
    ct.querySelectorAll(".converge .neon").forEach(function (p, i) {
      var y = top + (bottom - top) * i / 7;
      p.setAttribute("d", "M-40 " + y + " C " + (W * 0.35) + " " + y + ", " + (px - W * 0.18) + " " + py + ", " + px + " " + py);
      p._pts = [[-40, y], [W * 0.35, y], [px - W * 0.18, py], [px, py]];
      p._comet = addComet(p, p.style.getPropertyValue("--c"), contactLive);
    });
    ct.querySelector(".pen--end").setAttribute("transform", "translate(" + px + " " + py + ")");
  }

  /* ---------------------------------------------------------
     Fil conducteur : une ligne néon relie les sections
     et prend la couleur du projet en cours.
     --------------------------------------------------------- */
  /* ---------------------------------------------------------
     Fonds en dégradé : chaque section connaît sa couleur et celles de ses voisines
     --------------------------------------------------------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll("main > section[data-color]"));
  sections.forEach(function (s, i) {
    var own = s.getAttribute("data-color");
    var prev = i > 0 ? sections[i - 1].getAttribute("data-color") : own;
    var next = i < sections.length - 1 ? sections[i + 1].getAttribute("data-color") : own;
    s.style.setProperty("--sc", own);
    s.style.setProperty("--cp", prev);
    s.style.setProperty("--cn", next);
  });

  var thread = document.querySelector(".thread");
  var segs = [];
  var head = null;

  function pageBox(node) {
    var r = node.getBoundingClientRect();
    var m = main.getBoundingClientRect();
    return { x: r.left - m.left, y: r.top - m.top, w: r.width, h: r.height };
  }

  function wavyPath(a, b, amp) {
    // De a à b, en ondulant dans la marge gauche
    var d = "M" + a.x + " " + a.y;
    var dy = b.y - a.y;
    var steps = Math.max(1, Math.round(dy / 700));
    var prev = a;
    for (var i = 1; i <= steps; i++) {
      var t = i / steps;
      var p = i === steps ? b : { x: b.x + (i % 2 ? amp : -amp), y: a.y + dy * t };
      var h = (p.y - prev.y) * 0.5;
      d += " C" + prev.x + " " + (prev.y + h) + " " + p.x + " " + (p.y - h) + " " + p.x + " " + p.y;
      prev = p;
    }
    return d;
  }

  function buildThread() {
    if (!thread) return;
    thread.innerHTML = "";
    segs = [];
    var W = main.offsetWidth;
    var H = main.offsetHeight;
    thread.setAttribute("viewBox", "0 0 " + W + " " + H);
    thread.style.height = H + "px";

    var gutter = parseFloat(getComputedStyle(document.querySelector(".project")).paddingLeft) || 60;
    var x = gutter * 0.45;
    var amp = gutter * 0.22;

    var anchor = pageBox(document.querySelector(".pen--white rect"));
    var start = { x: anchor.x + anchor.w / 2, y: anchor.y + anchor.h / 2 };

    var nodes = Array.prototype.map.call(document.querySelectorAll("[data-thread-node]"), function (n) {
      var b = pageBox(n);
      var sec = n.closest("[data-color]");
      // un nœud « libre » garde sa vraie position (le point où convergent les tracés du contact)
      var free = n.hasAttribute("data-thread-free");
      // un nœud « fondu » marque la fin du fil : il s’efface en arrivant
      var fade = n.hasAttribute("data-thread-fade");
      return { x: free ? b.x + b.w / 2 : x, y: fade ? b.y + b.h : b.y + b.h / 2, color: sec ? sec.getAttribute("data-color") : "#F2EFEA", tip: b.x, free: free, fade: fade };
    });

    var prevPt = start;
    var prevColor = "#2F86FF";
    nodes.forEach(function (n, i) {
      // premier segment : de l’ancre de l’accueil vers la marge
      var d;
      if (i === 0) {
        d = "M" + start.x + " " + start.y + " C" + start.x + " " + (start.y + (n.y - start.y) * 0.45) + " " + n.x + " " + (n.y - (n.y - start.y) * 0.45) + " " + n.x + " " + n.y;
      } else if (n.free) {
        // dernier segment : il descend dans la marge, puis rejoint les 8 tracés au point de convergence
        var turnY = n.y - 90;
        d = wavyPath(prevPt, { x: x, y: turnY }, amp) +
          " C" + x + " " + (turnY + 60) + " " + (x + (n.x - x) * 0.35) + " " + n.y + " " + n.x + " " + n.y;
      } else {
        d = wavyPath(prevPt, n, amp);
      }
      var p = el("path", { d: d, "class": "neon" }, thread);
      p.style.setProperty("--c", prevColor);
      var len = p.getTotalLength();
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = reduce ? 0 : len;
      var comet = addComet(p, prevColor, false);
      if (n.fade) {
        // masque en dégradé : le fil s’efface sur ses 320 derniers pixels
        var defs = el("defs", {}, thread);
        var grad = el("linearGradient", { id: "threadFadeGrad", gradientUnits: "userSpaceOnUse", x1: 0, y1: n.y - 320, x2: 0, y2: n.y }, defs);
        el("stop", { offset: 0, "stop-color": "#fff" }, grad);
        el("stop", { offset: 1, "stop-color": "#000" }, grad);
        var mask = el("mask", { id: "threadFadeMask", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: H }, defs);
        el("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#threadFadeGrad)" }, mask);
        p.setAttribute("mask", "url(#threadFadeMask)");
        if (comet) comet.setAttribute("mask", "url(#threadFadeMask)");
        thread._fadeMask = true;
      }
      segs.push({ path: p, len: len, y0: prevPt.y, y1: n.y, color: prevColor, comet: comet });

      // ancre carrée + poignées, posées sur la courbe
      if (i < nodes.length - 1) {
        var g = el("g", { "class": "pen", opacity: reduce ? 1 : 0 }, thread);
        el("line", { x1: n.x, y1: n.y - 34, x2: n.x, y2: n.y + 34 }, g);
        el("circle", { cx: n.x, cy: n.y - 34, r: 3 }, g);
        el("circle", { cx: n.x, cy: n.y + 34, r: 3 }, g);
        el("line", { x1: n.x + 8, y1: n.y, x2: n.tip - 10, y2: n.y, "class": "tick" }, g);
        el("rect", { x: n.x - 5, y: n.y - 5, width: 10, height: 10 }, g);
        g.style.transition = "opacity .5s";
        segs[segs.length - 1].anchor = g;
      } else if (!n.free && !n.fade) {
        el("rect", { x: n.x - 4, y: n.y - 4, width: 8, height: 8, fill: "#F2EFEA" }, thread);
      }
      prevPt = n;
      prevColor = n.color;
    });

    head = el("circle", { r: 4, "class": "head", opacity: 0 }, thread);
    if (thread._fadeMask) head.setAttribute("mask", "url(#threadFadeMask)");
    head.style.filter = "drop-shadow(0 0 6px #fff)";
    updateThread();
  }

  function updateThread() {
    if (!segs.length || reduce) return;
    var y = window.scrollY + window.innerHeight * 0.62 - (main.getBoundingClientRect().top + window.scrollY);
    var headPt = null, headColor = null;
    segs.forEach(function (s) {
      var f = clamp((y - s.y0) / (s.y1 - s.y0), 0, 1);
      s.path.style.strokeDashoffset = s.len * (1 - f);
      if (s.anchor) s.anchor.setAttribute("opacity", f >= 1 ? 1 : 0);
      if (s.comet) s.comet.classList.toggle("is-live", f >= 1);
      if (f > 0 && f < 1) { headPt = s.path.getPointAtLength(s.len * f); headColor = s.color; }
    });
    if (headPt) {
      head.setAttribute("cx", headPt.x);
      head.setAttribute("cy", headPt.y);
      head.setAttribute("opacity", 1);
      head.style.filter = "drop-shadow(0 0 6px " + headColor + ") drop-shadow(0 0 14px " + headColor + ")";
    } else {
      head.setAttribute("opacity", 0);
    }
  }

  /* ---------------------------------------------------------
     Apparitions au défilement
     --------------------------------------------------------- */
  var revealables = document.querySelectorAll(".reveal, .project__head");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    revealables.forEach(function (n) { io.observe(n); });
  } else {
    revealables.forEach(function (n) { n.classList.add("is-in"); });
  }

  /* ---------------------------------------------------------
     Éclipse : Penumbra → Umbra → Zenith
     --------------------------------------------------------- */
  var ecl = document.querySelector(".project--ecl");
  var track = document.querySelector(".moon-track");
  var phaseItems = document.querySelectorAll(".moon-phases li");
  var ACCENTS = [[200, 85, 58], [123, 42, 140], [46, 138, 73]]; // couleurs relevées sur les lunes
  var lastPhase = -1;

  /* Particules : chaque lune est échantillonnée pixel par pixel dans son PNG,
     chaque particule garde la couleur exacte de son pixel. */
  var moon = (function () {
    var canvas = document.querySelector(".moon-canvas");
    if (!canvas) return null;
    var ctx = canvas.getContext("2d");
    var glow = document.querySelector(".moon-glow");
    var gctx = glow ? glow.getContext("2d") : null;
    var mobile = window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
    var STEP = mobile ? 6 : 4;
    var M = { ready: false, pos: 0, running: false, mx: -1e4, my: -1e4 };
    var sets = [], N = 0, px, py, vx, vy, W = 0, H = 0, dpr = 1, dot = 3, img = null;

    function sample(im) {
      var c = document.createElement("canvas");
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      var g = c.getContext("2d");
      g.drawImage(im, 0, 0);
      var d = g.getImageData(0, 0, c.width, c.height).data, pts = [];
      for (var y = 0; y < c.height; y += STEP) {
        for (var x = 0; x < c.width; x += STEP) {
          var k = (y * c.width + x) * 4;
          if (d[k + 3] > 70) {
            // petit décalage aléatoire dans la cellule : pas de grille visible
            var jx = x + (Math.random() - 0.5) * STEP * 0.9, jy = y + (Math.random() - 0.5) * STEP * 0.9;
            // particule lumineuse : même teinte, éclaircie pour briller sur le fond sombre
            var r0 = d[k], g0 = d[k + 1], b0 = d[k + 2], mx = Math.max(r0, g0, b0, 1);
            var boost = Math.min(1.5, 205 / mx);
            pts.push([(jx - c.width / 2) / c.width, (jy - c.height / 2) / c.width,
              Math.min(255, r0 * boost), Math.min(255, g0 * boost), Math.min(255, b0 * boost)]);
          }
        }
      }
      // tri par angle : au changement de phase, chaque particule se déplace près de sa place
      pts.sort(function (a, b) { return Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]); });
      return pts;
    }

    function build() {
      N = Math.max.apply(null, sets.map(function (s) { return s.length; }));
      // on complète les jeux plus petits en dupliquant des points voisins
      sets = sets.map(function (s) {
        if (s.length === N) return s;
        var out = [];
        for (var i = 0; i < N; i++) out.push(s[Math.floor(i * s.length / N)]);
        return out;
      });
      px = new Float32Array(N); py = new Float32Array(N); vx = new Float32Array(N); vy = new Float32Array(N);
      resize();
      for (var i = 0; i < N; i++) {
        // départ éparpillé, puis chaque particule rejoint sa place
        var a = Math.random() * Math.PI * 2, r = (0.3 + Math.random() * 0.5) * W;
        px[i] = W / 2 + Math.cos(a) * r; py[i] = H / 2 + Math.sin(a) * r;
        if (reduce) { px[i] = W / 2 + sets[0][i][0] * W; py[i] = H / 2 + sets[0][i][1] * W; }
      }
      M.ready = true;
      draw();
      if (reduce) return;
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) {
          M.visible = es[0].isIntersecting;
          if (M.visible) start();
        }).observe(canvas);
      } else { M.visible = true; start(); }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var css = canvas.getBoundingClientRect().width || 400;
      W = H = Math.round(css * dpr);
      canvas.width = W; canvas.height = H;
      if (glow) { glow.width = glow.height = Math.round(W / 2); }
      img = ctx.createImageData(W, H);
      dot = Math.max(2, Math.round((STEP * W / 711) * 0.95));
    }

    function draw() {
      if (!M.ready) return;
      var data = img.data;
      data.fill(0);
      var ph = Math.min(1, Math.floor(M.pos)), t = ease(clamp(M.pos - ph, 0, 1));
      var A = sets[ph], B = sets[ph + 1];
      var R = W * 0.12, R2 = R * R, active = !reduce;
      for (var i = 0; i < N; i++) {
        var a = A[i], b = B[i];
        var tx = W / 2 + lerp(a[0], b[0], t) * W, ty = H / 2 + lerp(a[1], b[1], t) * W;
        if (active) {
          var dx = px[i] - M.mx, dy = py[i] - M.my, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01) {
            var dd = Math.sqrt(d2), f = (1 - dd / R) * 2.4 * dpr;
            vx[i] += dx / dd * f; vy[i] += dy / dd * f;
          }
          vx[i] = (vx[i] + (tx - px[i]) * 0.045) * 0.84;
          vy[i] = (vy[i] + (ty - py[i]) * 0.045) * 0.84;
          px[i] += vx[i]; py[i] += vy[i];
        } else { px[i] = tx; py[i] = ty; }
        var r = lerp(a[2], b[2], t), g = lerp(a[3], b[3], t), bl = lerp(a[4], b[4], t);
        var x0 = px[i] | 0, y0 = py[i] | 0;
        for (var yy = 0; yy < dot; yy++) {
          var y = y0 + yy; if (y < 0 || y >= H) continue;
          for (var xx = 0; xx < dot; xx++) {
            var x = x0 + xx; if (x < 0 || x >= W) continue;
            var k = (y * W + x) * 4;
            data[k] = r; data[k + 1] = g; data[k + 2] = bl; data[k + 3] = 255;
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      // halo : copie floutée (par le CSS) sous les particules, chacune brille dans sa couleur
      if (glow) { gctx.clearRect(0, 0, glow.width, glow.height); gctx.drawImage(canvas, 0, 0, glow.width, glow.height); }
    }

    function loop() {
      if (!M.visible) { M.running = false; return; }
      draw();
      requestAnimationFrame(loop);
    }
    function start() { if (!M.running && M.ready) { M.running = true; requestAnimationFrame(loop); } }

    // Survol (souris) ou toucher (téléphone) : les particules proches s’écartent
    function setPointer(e) {
      var r = canvas.getBoundingClientRect();
      M.mx = (e.clientX - r.left) * dpr; M.my = (e.clientY - r.top) * dpr;
    }
    canvas.addEventListener("pointermove", setPointer);
    canvas.addEventListener("pointerdown", setPointer);
    ["pointerleave", "pointercancel", "pointerup"].forEach(function (ev) {
      canvas.addEventListener(ev, function (e) { if (ev !== "pointerup" || e.pointerType !== "mouse") { M.mx = M.my = -1e4; } });
    });
    window.addEventListener("resize", function () { if (M.ready) { resize(); draw(); } });

    // Chargement des 3 lunes
    var names = ["penumbra", "umbra", "zenith"], loaded = 0, ims = [];
    var go = function () {
      names.forEach(function (n, i) {
        var im = new Image();
        im.decoding = "async";
        im.onload = function () { ims[i] = im; if (++loaded === 3) { sets = ims.map(sample); build(); } };
        im.src = "assets/3d/moon_" + n + ".png";
      });
    };
    // on attend que la section approche avant de charger les images
    if ("IntersectionObserver" in window) {
      var lio = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { lio.disconnect(); go(); }
      }, { rootMargin: "600px 0px" });
      lio.observe(canvas);
    } else go();

    M.redraw = function () { if (reduce) draw(); };
    return M;
  })();

  function setMoon(pos) {
    // pos : 0 = Penumbra, 1 = Umbra, 2 = Zenith (valeurs intermédiaires = transition)
    var i = Math.min(1, Math.floor(pos));
    var t = ease(clamp(pos - i, 0, 1));
    var a = ACCENTS[i], b = ACCENTS[i + 1];
    var c = a.map(function (v, k) { return Math.round(lerp(v, b[k], t)); });
    ecl.style.setProperty("--moon", "rgb(" + c.join(",") + ")");
    if (moon) { moon.pos = pos; if (moon.redraw) moon.redraw(); }
    var active = Math.round(pos);
    if (active !== lastPhase) {
      phaseItems.forEach(function (li, k) { li.classList.toggle("is-on", k === active); });
      lastPhase = active;
    }
  }
  var lit = moon;

  function updateMoon() {
    if (!track || reduce) return;
    var r = track.getBoundingClientRect();
    var p = clamp(-r.top / (r.height - window.innerHeight), 0, 1);
    // paliers : chaque phase reste visible un moment
    var pos;
    if (p < 0.2) pos = 0;
    else if (p < 0.42) pos = (p - 0.2) / 0.22;
    else if (p < 0.58) pos = 1;
    else if (p < 0.8) pos = 1 + (p - 0.58) / 0.22;
    else pos = 2;
    setMoon(pos);
  }

  if (lit) {
    setMoon(0);
    if (reduce) {
      // sans animation : on choisit la phase d’un clic
      phaseItems.forEach(function (li, k) {
        li.setAttribute("role", "button");
        li.setAttribute("tabindex", "0");
        li.style.cursor = "pointer";
        var go = function () { setMoon(k); };
        li.addEventListener("click", go);
        li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
      });
    }
  }

  /* ---------------------------------------------------------
     Hors Cadre : vidéo en boucle sans le son, bouton son
     --------------------------------------------------------- */
  var video = document.querySelector(".hc-video video");
  var soundBtn = document.querySelector(".sound");

  if (video) {
    if (reduce) {
      video.controls = true;
    } else if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }
          else video.pause();
        });
      }, { threshold: 0.35 }).observe(video);
    }
  }

  function soundLabel() {
    if (!soundBtn || !window.I18N) return;
    var on = soundBtn.getAttribute("aria-pressed") === "true";
    var key = on ? "ui.soundOff" : "ui.soundOn";
    soundBtn.setAttribute("data-i18n-aria", key);
    soundBtn.setAttribute("aria-label", window.I18N.t(key));
  }

  if (soundBtn && video) {
    soundBtn.addEventListener("click", function () {
      video.muted = !video.muted;
      soundBtn.setAttribute("aria-pressed", String(!video.muted));
      if (!video.muted) { var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }
      soundLabel();
    });
  }

  // Logo : au toucher, la pièce sort aussi du cadre
  var logo = document.querySelector(".hc-logo");
  if (logo) {
    logo.addEventListener("touchstart", function () { logo.classList.toggle("is-touched"); }, { passive: true });
  }

  function trackProgress(trackEl) {
    var r = trackEl.getBoundingClientRect();
    return clamp(-r.top / (r.height - window.innerHeight), 0, 1);
  }

  /* ---------------------------------------------------------
     01. Onze : la carte → la route 11 s’illumine → la carte s’efface →
     tracé réel (step1) → simplifié (step2) → doublé (step3) → logo final
     --------------------------------------------------------- */
  var onzeTrack = document.querySelector(".onze-track");
  var onze = null;
  if (onzeTrack) {
    onze = {
      panel: onzeTrack.querySelector(".onze-anim"),
      map: onzeTrack.querySelector(".onze-anim__map"),
      route: onzeTrack.querySelector(".onze-anim__route"),
      path: onzeTrack.querySelector(".onze-anim__route .neon"),
      s1: onzeTrack.querySelector('[data-step="1"]'),
      s2: onzeTrack.querySelector('[data-step="2"]'),
      s3: onzeTrack.querySelector('[data-step="3"]'),
      logo: onzeTrack.querySelector(".onze-anim__logo"),
      steps: onzeTrack.querySelectorAll(".steps li")
    };
  }

  // fondu entrant puis sortant d’une étape entre a et d (montée a→b, palier, descente c→d)
  function band(p, a, b, c, d) {
    if (p <= a || p >= d) return 0;
    if (p < b) return ease((p - a) / (b - a));
    if (p <= c) return 1;
    return 1 - ease((p - c) / (d - c));
  }

  function setOnze(p) {
    if (!onze) return;
    // 1. la carte, puis la route 11 s’illumine dessus
    var draw = ease(clamp((p - 0.03) / 0.22, 0, 1));
    onze.path.style.strokeDashoffset = 1 - draw;
    // 2. la carte et le tracé lumineux s’effacent
    var fade = ease(clamp((p - 0.28) / 0.08, 0, 1));
    onze.map.style.opacity = 1 - fade;
    onze.route.style.opacity = 1 - fade;
    // 3. les étapes se succèdent (chacune reste un moment à l’écran), avec un léger zoom
    var o1 = band(p, 0.34, 0.40, 0.48, 0.54);
    var o2 = band(p, 0.50, 0.56, 0.62, 0.68);
    var o3 = band(p, 0.64, 0.70, 0.76, 0.82);
    // 4. le symbole seul, au centre, puis le fond crème s’efface : il brille sur le fond sombre
    var o4 = ease(clamp((p - 0.78) / 0.08, 0, 1));
    var bg = ease(clamp((p - 0.86) / 0.08, 0, 1));
    [[onze.s1, o1], [onze.s2, o2], [onze.s3, o3]].forEach(function (s) {
      s[0].style.opacity = s[1];
      s[0].style.transform = "translate(-50%, -50%) scale(" + lerp(0.94, 1, s[1]) + ")";
    });
    onze.logo.style.opacity = o4;
    onze.logo.style.transform = "translate(-50%, -50%) scale(" + lerp(0.92, 1.12, o4 * 0.4 + bg * 0.6) + ")";
    onze.logo.style.filter = bg > 0 ? "drop-shadow(0 0 " + (14 * bg) + "px rgba(255,90,31," + (0.9 * bg) + ")) drop-shadow(0 0 " + (36 * bg) + "px rgba(255,90,31," + (0.5 * bg) + "))" : "none";
    onze.panel.style.backgroundColor = "rgba(244,243,238," + (1 - bg) + ")";
    onze.panel.style.boxShadow = bg > 0 ? "0 30px 80px rgba(0,0,0," + (0.45 * (1 - bg)) + ")" : "";
    var step = p < 0.49 ? 0 : (p < 0.63 ? 1 : 2);
    onze.steps.forEach(function (li, k) { li.classList.toggle("is-on", k === step); });
  }
  if (onze) setOnze(reduce ? 1 : 0);

  /* ---------------------------------------------------------
     05. Mise en bouche : une seule séquence pilotée par le défilement
     1. le livre fermé, vu de loin · 2. zoom sur la couverture ·
     3. les pages tournent une à une (p-01 → p-17) · 4. la 4e de couverture ·
     5. dézoom, le livre revient à sa place.
     Les flèches, le clavier et le glissement font défiler jusqu’à la page voulue.
     --------------------------------------------------------- */
  var book = document.querySelector(".book");
  var mebTrack = document.querySelector(".meb-track");
  var bookApi = null;
  if (book) {
    // feuilles : (couverture, p-01), (p-02, p-03) … (p-16, p-17), (intérieur de couverture, 4e de couverture)
    var PAGES = ["front"];
    for (var pg = 1; pg <= 17; pg++) PAGES.push("p-" + (pg < 10 ? "0" : "") + pg);
    PAGES.push(null, "back");
    var leaves = [];
    for (var li = 0; li < PAGES.length; li += 2) {
      var leaf = document.createElement("div");
      leaf.className = "leaf";
      [PAGES[li], PAGES[li + 1]].forEach(function (name, side) {
        var face = document.createElement("div");
        face.className = "leaf__face leaf__face--" + (side ? "back" : "front");
        if (name) {
          var im = document.createElement("img");
          im.src = "assets/book/" + name + ".jpg";
          im.alt = ""; im.loading = "lazy"; im.decoding = "async";
          im.width = 960; im.height = 1200;
          im.draggable = false;
          face.appendChild(im);
        }
        var shade = document.createElement("span");
        shade.className = "leaf__shade";
        face.appendChild(shade);
        leaf.appendChild(face);
      });
      book.appendChild(leaf);
      leaves.push(leaf);
    }
    var L = leaves.length; // 10 feuilles
    var cam = book.parentNode; // .book-cam
    var countEl = document.querySelector(".flip__count");
    var btns = document.querySelectorAll(".flip__btn");
    // répartition du défilement : zoom avant, pages, dézoom
    var Z_IN = 0.1, Z_OUT = 0.9;
    var flipF = 0; // nombre de feuilles tournées (décimal)

    var renderBook = function (p) {
      var zin = ease(clamp(p / Z_IN, 0, 1));
      var zout = ease(clamp((p - Z_OUT) / (1 - Z_OUT), 0, 1));
      flipF = clamp((p - Z_IN) / (Z_OUT - Z_IN), 0, 1) * L;
      leaves.forEach(function (lf, i) {
        var t = clamp(flipF - i, 0, 1);
        var te = ease(t);
        lf.style.transform = "rotateY(" + (-180 * te) + "deg)";
        // la feuille qui tourne passe au-dessus ; les autres gardent l’ordre du livre
        lf.style.zIndex = t > 0 && t < 1 ? L * 3 : (t >= 1 ? i + 1 : L * 2 - i);
        // ombre de la page qui se soulève
        var sh = Math.sin(Math.PI * te);
        lf.style.setProperty("--shade", (sh * 0.55).toFixed(3));
      });
      // caméra : vu de loin et incliné → de face et proche → de nouveau loin
      var near = zin * (1 - zout);
      var closedShift = flipF <= 0 ? -25 : (flipF >= L ? 25 : 0);
      var shiftX = flipF < 1 ? lerp(-25, 0, ease(clamp(flipF, 0, 1))) : (flipF > L - 1 ? lerp(0, 25, ease(clamp(flipF - (L - 1), 0, 1))) : 0);
      if (zout > 0) shiftX = lerp(closedShift, 0, zout);
      book.style.transform = "translateX(" + shiftX + "%)";
      cam.style.transform = "scale(" + lerp(0.55, 1, near) + ") rotateX(" + lerp(24, 0, near) + "deg)";
      var shown = Math.round(flipF);
      var left = shown * 2 - 1, right = shown * 2;
      // 19 pages réelles (la page vide de l’intérieur de couverture n’est pas comptée)
      var TOTAL = PAGES.length - 1;
      var label = shown === 0 ? "1" : (shown >= L ? String(TOTAL) : (right + 1 > TOTAL - 1 ? String(left + 1) : (left + 1) + "–" + (right + 1)));
      countEl.textContent = label + " / " + TOTAL;
      btns[0].disabled = shown <= 0;
      btns[1].disabled = shown >= L;
    };

    // aller à une page : on fait défiler la page jusqu’à la position correspondante
    var goToLeaf = function (n) {
      n = clamp(n, 0, L);
      if (reduce || !mebTrack) { renderBook(Z_IN + (Z_OUT - Z_IN) * n / L); return; }
      var p = Z_IN + (Z_OUT - Z_IN) * n / L;
      var top = mebTrack.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + p * (mebTrack.offsetHeight - window.innerHeight), behavior: "smooth" });
    };
    var turn = function (dir) { goToLeaf(Math.round(flipF) + dir); };
    btns.forEach(function (b) { b.addEventListener("click", function () { turn(+b.getAttribute("data-dir")); }); });
    book.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); turn(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); turn(-1); }
    });
    var downX = null, downY = null;
    book.addEventListener("pointerdown", function (e) { downX = e.clientX; downY = e.clientY; });
    book.addEventListener("pointerup", function (e) {
      if (downX === null) return;
      var dx = e.clientX - downX, dy = e.clientY - downY;
      downX = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { turn(dx < 0 ? 1 : -1); return; }
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
        var r = book.getBoundingClientRect();
        turn(e.clientX > r.left + r.width / 2 ? 1 : -1);
      }
    });
    bookApi = {
      update: function () { if (mebTrack && !reduce) renderBook(trackProgress(mebTrack)); }
    };
    renderBook(reduce ? Z_IN : 0);
  }

  /* ---------------------------------------------------------
     06. OLLO! : le cercle et le trait construisent les lettres
     --------------------------------------------------------- */
  var olloBox = document.querySelector(".ollo-build");
  // Les formes de base, mesurées sur la police elle-même : un cercle par O, un trait par fût,
  // un pied pour chaque L et le point du « ! ».
  function buildOllo() {
    if (!olloBox) return;
    var word = olloBox.querySelector(".ollo-build__word");
    var svg = olloBox.querySelector(".ollo-build__lines");
    var cs = getComputedStyle(word);
    var ctx = document.createElement("canvas").getContext("2d");
    ctx.font = cs.fontSize + " OLLO";
    var text = word.textContent;
    var wr = word.getBoundingClientRect(), br = olloBox.getBoundingClientRect();
    svg.setAttribute("viewBox", "0 0 " + br.width + " " + br.height);
    svg.innerHTML = "";
    svg.style.setProperty("--c", "#FF2E5B");
    var total = ctx.measureText(text).width;
    var x0 = wr.left - br.left + (wr.width - total) / 2;
    var mAll = ctx.measureText(text);
    var base = wr.top - br.top + (wr.height + mAll.actualBoundingBoxAscent - mAll.actualBoundingBoxDescent) / 2;
    // point de départ : un seul cercle et un seul trait, côte à côte au centre
    var A = { x: br.width * 0.44, y: br.height / 2 }, Bp = { x: br.width * 0.56, y: br.height / 2 };
    var parts = [];
    function part(kind, cx, cy, build) {
      var g = el("g", { "class": "ollo-part ollo-part--" + kind }, svg);
      build(g);
      parts.push({ g: g, kind: kind, cx: cx, cy: cy });
    }
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      var m = ctx.measureText(ch);
      var gx = x0 + ctx.measureText(text.slice(0, i)).width;
      var L = gx - m.actualBoundingBoxLeft, R = gx + m.actualBoundingBoxRight;
      var T = base - m.actualBoundingBoxAscent, B = base + m.actualBoundingBoxDescent;
      var cx = (L + R) / 2, cy = (T + B) / 2, h = B - T, sw = h * 0.085;
      if (ch === "o" || ch === "O") {
        var r = Math.min(R - L, h) / 2 * 0.9;
        part("circle", cx, cy, function (g) { el("circle", { cx: cx, cy: cy, r: r, "class": "neon", pathLength: 1 }, g); });
      } else if (ch === "L" || ch === "l") {
        var lx = ch === "L" ? L + sw / 2 : cx;
        part("line", lx, cy, function (g) { el("line", { x1: lx, y1: T, x2: lx, y2: B - (ch === "L" ? sw / 2 : 0), "class": "neon", pathLength: 1 }, g); });
        if (ch === "L") part("foot", (lx + R) / 2, B - sw / 2, function (g) { el("line", { x1: lx, y1: B - sw / 2, x2: R, y2: B - sw / 2, "class": "neon", pathLength: 1 }, g); });
      } else if (ch === "!") {
        part("line", cx, T + h * 0.34, function (g) { el("line", { x1: cx, y1: T, x2: cx, y2: T + h * 0.68, "class": "neon", pathLength: 1 }, g); });
        part("dot", cx, B - sw / 2, function (g) { el("rect", { x: cx - sw / 2, y: B - sw, width: sw, height: sw, "class": "pen-dot" }, g); });
      }
    }
    parts.forEach(function (p) {
      var neon = p.g.querySelector(".neon");
      if (reduce) return;
      if (p.kind === "circle" || p.kind === "line") {
        // tous les cercles sont empilés en A, tous les traits en B : on n’en voit qu’un de chaque
        var to = p.kind === "circle" ? A : Bp;
        p.g.style.transform = "translate(" + (to.x - p.cx) + "px," + (to.y - p.cy) + "px)";
        if (neon) { neon.style.strokeDasharray = 1; neon.style.strokeDashoffset = 1; }
      } else {
        if (neon) { neon.style.strokeDasharray = 1; neon.style.strokeDashoffset = 1; }
        p.g.style.opacity = 0;
      }
    });
    olloBox._parts = parts;
    if (reduce) olloBox.classList.add("is-built");
  }
  function playOllo() {
    if (!olloBox || !olloBox._parts || olloBox._played) return;
    olloBox._played = true;
    var parts = olloBox._parts;
    var moving = parts.filter(function (p) { return p.kind === "circle" || p.kind === "line"; });
    var extras = parts.filter(function (p) { return p.kind === "foot" || p.kind === "dot"; });
    // 1. le cercle et le trait se dessinent, seuls au centre
    setTimeout(function () {
      moving.forEach(function (p) { var n = p.g.querySelector(".neon"); if (n) n.style.strokeDashoffset = 0; });
    }, 150);
    // 2. ils se multiplient et vont se placer, un par un, aux endroits des lettres
    var t2 = 1300, step = 170, travel = 900;
    moving.forEach(function (p, i) {
      setTimeout(function () { p.g.style.transform = "translate(0px,0px)"; }, t2 + i * step);
    });
    // 3. les pieds des L et le point du « ! » s’ajoutent
    var t3 = t2 + moving.length * step + travel - 200;
    extras.forEach(function (p, i) {
      setTimeout(function () {
        p.g.style.opacity = 1;
        var n = p.g.querySelector(".neon"); if (n) n.style.strokeDashoffset = 0;
      }, t3 + i * 140);
    });
    // 4. la police OLLO! apparaît, puis respire en néon
    setTimeout(function () { olloBox.classList.add("is-built"); }, t3 + extras.length * 140 + 650);
  }
  if (olloBox) {
    var olloReady = (document.fonts && document.fonts.load) ? document.fonts.load("100px OLLO") : Promise.resolve();
    olloReady.then(function () {
      buildOllo();
      if (reduce || !("IntersectionObserver" in window)) { playOllo(); return; }
      var oio = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { playOllo(); oio.disconnect(); }
      }, { threshold: 0.5 });
      oio.observe(olloBox);
    });
    window.addEventListener("resize", function () {
      clearTimeout(olloBox._rt);
      olloBox._rt = setTimeout(function () {
        var played = olloBox._played;
        buildOllo();
        if (played) { olloBox._played = false; playOllo(); }
      }, 200);
    });
  }

  /* ---------------------------------------------------------
     07. L’Art du Café : le dépliant se déplie
     --------------------------------------------------------- */
  var foldTrack = document.querySelector(".fold-track");
  var foldL = document.querySelector(".fold__panel--l");
  var foldR = document.querySelector(".fold__panel--r");
  function setFold(p) {
    if (!foldL) return;
    // le volet gauche (posé dessus) s’ouvre d’abord, puis le volet droit
    var a = ease(clamp(p / 0.45, 0, 1));
    var b = ease(clamp((p - 0.4) / 0.45, 0, 1));
    foldL.style.transform = "rotateY(" + lerp(165, 0, a) + "deg) translateZ(" + lerp(2, 0, a) + "px)";
    foldR.style.transform = "rotateY(" + lerp(-172, 0, b) + "deg) translateZ(" + lerp(1, 0, b) + "px)";
    var fold = foldL.parentNode;
    fold.style.transform = "rotateX(" + lerp(18, 0, b) + "deg)";
  }
  if (foldL) setFold(reduce ? 1 : 0);

  /* ---------------------------------------------------------
     08. Charlotte Macarons : les pièces se posent une à une
     --------------------------------------------------------- */
  var stat = document.querySelector(".stationery");
  if (stat && !reduce && "IntersectionObserver" in window) {
    stat.classList.add("is-armed");
    var sio = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { stat.classList.add("is-in"); sio.disconnect(); }
    }, { threshold: 0.45 });
    sio.observe(stat);
  }

  /* ---------------------------------------------------------
     Profil : icônes des logiciels + six tracés néon
     --------------------------------------------------------- */
  var soft = document.querySelector(".soft");
  if (soft) {
    soft.querySelectorAll(".soft__item").forEach(function (it, i) {
      it.style.setProperty("--i", i);
      it.addEventListener("touchstart", function () {
        soft.querySelectorAll(".is-touched").forEach(function (o) { if (o !== it) o.classList.remove("is-touched"); });
        it.classList.toggle("is-touched");
      }, { passive: true });
    });
    if (!reduce && "IntersectionObserver" in window) {
      soft.classList.add("is-armed");
      var softIO = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { soft.classList.add("is-in"); softIO.disconnect(); }
      }, { threshold: 0.4 });
      softIO.observe(soft);
    }
  }

  var softLines = document.querySelector(".soft-lines");
  var softPaths = [];
  if (softLines) {
    var ts = [0.62, 0.38, 0.7, 0.3, 0.55, 0.45];
    softLines.querySelectorAll(".neon").forEach(function (p, i) {
      var L = p.getTotalLength();
      // longueur normalisée : le tracé reste complet même quand le survol le courbe (et l’allonge)
      p.setAttribute("pathLength", 1);
      p.style.strokeDasharray = 1;
      p.style.strokeDashoffset = reduce ? 0 : 1;
      // ancre carrée posée sur la courbe, avec ses poignées
      var pt = p.getPointAtLength(L * ts[i]);
      var a = p.getPointAtLength(Math.max(0, L * ts[i] - 40)), b = p.getPointAtLength(Math.min(L, L * ts[i] + 40));
      var g = el("g", { "class": "pen", opacity: reduce ? 1 : 0 }, softLines);
      el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y }, g);
      el("circle", { cx: a.x, cy: a.y, r: 3 }, g);
      el("circle", { cx: b.x, cy: b.y, r: 3 }, g);
      var sq = el("rect", { x: pt.x - 5, y: pt.y - 5, width: 10, height: 10 }, g);
      sq.style.fill = getComputedStyle(p).getPropertyValue("--c");
      g.style.transition = "opacity .5s";
      var cm = addComet(p, getComputedStyle(p).getPropertyValue("--c").trim(), false);
      p._comet = cm;
      p._pts = parseCS(p.getAttribute("d"));
      softPaths.push({ p: p, L: L, g: g, t: ts[i], comet: cm, bx: pt.x, by: pt.y });
    });
  }
  function updateSoftLines() {
    if (!softPaths.length || reduce) return;
    var r = softLines.getBoundingClientRect();
    // entièrement dessinés quand le haut des tracés atteint le milieu de l’écran
    var p = clamp((window.innerHeight - r.top) / (window.innerHeight * 0.5), 0, 1);
    softPaths.forEach(function (s, i) {
      var f = clamp(p * 1.3 - i * 0.05, 0, 1);
      if (p >= 1) f = 1;
      s.p.style.strokeDashoffset = 1 - f;
      s.g.setAttribute("opacity", f > s.t ? 1 : 0);
      if (s.comet) s.comet.classList.toggle("is-live", f >= 1);
    });
  }

  /* ---------------------------------------------------------
     Contact : les 8 tracés convergent vers l’ancre blanche
     --------------------------------------------------------- */
  var contact = document.querySelector(".contact");
  if (contact) {
    contact.querySelectorAll(".converge .neon").forEach(function (p, k) { p.style.setProperty("--k", k); });
    var contactOn = function () {
      contact.classList.add("is-in");
      setTimeout(function () {
        contactLive = true;
        contact.querySelectorAll(".comet").forEach(function (c) { c.classList.add("is-live"); });
      }, 2400);
    };
    if (reduce || !("IntersectionObserver" in window)) contactOn();
    else {
      var cio = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { contactOn(); cio.disconnect(); }
      }, { threshold: 0.35 });
      cio.observe(contact);
    }
  }

  /* ---------------------------------------------------------
     Survol : les tracés s’écartent doucement de la souris, le plus proche s’illumine
     (accueil, profil, contact). Le déplacement est plafonné pour ne jamais toucher le texte.
     --------------------------------------------------------- */
  // « M x y C a b, c d, e f S g h, i j » → liste de points (le S est converti en C)
  function parseCS(d) {
    var n = (d.match(/-?\d+(\.\d+)?/g) || []).map(Number);
    var p = [];
    for (var i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]);
    if (p.length === 6) { // M, C(3 points), S(2 points)
      var refl = [2 * p[3][0] - p[2][0], 2 * p[3][1] - p[2][1]];
      return [p[0], p[1], p[2], p[3], refl, p[4], p[5]];
    }
    return p;
  }
  function pointsToD(base, off) {
    var q = base.map(function (b, i) { return [b[0] + off[i][0], b[1] + off[i][1]]; });
    var d = "M" + q[0][0].toFixed(1) + " " + q[0][1].toFixed(1);
    for (var i = 1; i + 2 < q.length; i += 3) {
      d += " C" + q[i][0].toFixed(1) + " " + q[i][1].toFixed(1) + " " + q[i + 1][0].toFixed(1) + " " + q[i + 1][1].toFixed(1) + " " + q[i + 2][0].toFixed(1) + " " + q[i + 2][1].toFixed(1);
    }
    return d;
  }
  function bender(zone, svg, opts) {
    if (!zone || !svg || reduce) return;
    var st = { mx: -1e5, my: -1e5, on: false, running: false };
    function toSvg(e) {
      var m = svg.getScreenCTM();
      if (!m) return null;
      var pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(m.inverse());
    }
    function frame() {
      var moving = false, best = null, bestD = opts.glow * opts.glow;
      svg.querySelectorAll(opts.sel).forEach(function (path) {
        var base = path._pts;
        if (!base) return;
        if (!path._off || path._off.length !== base.length) path._off = base.map(function () { return [0, 0]; });
        // distance de la souris à la courbe elle-même (échantillonnée)
        if (st.on) {
          var L = path.getTotalLength();
          for (var k = 0; k <= 24; k++) {
            var sp = path.getPointAtLength(L * k / 24), ex = sp.x - st.mx, ey = sp.y - st.my, e2 = ex * ex + ey * ey;
            if (e2 < bestD) { bestD = e2; best = path; }
          }
        }
        for (var i = 0; i < base.length; i++) {
          var dx = base[i][0] - st.mx, dy = base[i][1] - st.my;
          if (i === 0 || i === base.length - 1) continue; // les extrémités ne bougent pas
          var tx = 0, ty = 0;
          if (st.on) {
            var d2 = dx * dx + dy * dy, dd = Math.sqrt(d2) || 1;
            var f = Math.exp(-d2 / (opts.R * opts.R)) * opts.push;
            tx = clamp(dx / dd * f, -opts.maxX, opts.maxX);
            ty = clamp(dy / dd * f, -opts.maxY, opts.maxY);
          }
          var o = path._off[i];
          o[0] += (tx - o[0]) * 0.12;
          o[1] += (ty - o[1]) * 0.12;
          if (Math.abs(tx - o[0]) > 0.2 || Math.abs(ty - o[1]) > 0.2) moving = true;
        }
        var d = pointsToD(base, path._off);
        path.setAttribute("d", d);
        if (path._comet) path._comet.setAttribute("d", d);
      });
      // seul le tracé le plus proche s’illumine
      svg.querySelectorAll(opts.sel).forEach(function (path) { path.classList.toggle("is-near", path === best); });
      if (opts.after) opts.after();
      if (moving || st.on) requestAnimationFrame(frame); else st.running = false;
    }
    function kick() { if (!st.running) { st.running = true; requestAnimationFrame(frame); } }
    zone.addEventListener("pointermove", function (e) {
      var p = toSvg(e);
      if (!p) return;
      st.mx = p.x; st.my = p.y; st.on = true; kick();
    });
    zone.addEventListener("pointerleave", function () { st.on = false; kick(); });
  }
  // accueil : les 8 tracés de l’éventail (plafond vertical : ils restent sous « PORTFOLIO »)
  bender(hero, hero && hero.querySelector(".hero__fan"), { sel: ".fan .neon", R: 260, push: 70, maxX: 90, maxY: 22, glow: 60 });
  // contact : les 8 tracés qui convergent (même plafond, ils restent dans la bande vide)
  bender(contact, contact && contact.querySelector(".contact__lines"), { sel: ".converge .neon", R: 240, push: 70, maxX: 90, maxY: 24, glow: 60 });
  // profil : les 6 tracés des logiciels ; leurs ancres suivent la courbe
  bender(document.querySelector(".profile"), softLines, {
    sel: ".neon", R: 260, push: 60, maxX: 80, maxY: 40, glow: 70,
    after: function () {
      softPaths.forEach(function (s) {
        var pt = s.p.getPointAtLength(s.p.getTotalLength() * s.t);
        s.g.setAttribute("transform", "translate(" + (pt.x - s.bx).toFixed(1) + " " + (pt.y - s.by).toFixed(1) + ")");
      });
    }
  });

  /* ---------------------------------------------------------
     Boucle de défilement
     --------------------------------------------------------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      updateThread();
      updateMoon();
      updateSoftLines();
      if (!reduce) {
        if (onzeTrack) setOnze(trackProgress(onzeTrack));
        if (foldTrack) setFold(trackProgress(foldTrack));
        if (bookApi) bookApi.update();
      }
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  var rt;
  function rebuild() { clearTimeout(rt); rt = setTimeout(function () { buildHero(); buildContact(); buildThread(); updateMoon(); }, 120); }
  window.addEventListener("resize", rebuild);
  window.addEventListener("load", rebuild);
  document.addEventListener("langchange", function () { soundLabel(); rebuild(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);

  buildHero();
  buildContact();
  buildThread();
  updateMoon();
})();
