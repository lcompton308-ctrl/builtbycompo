/* Built by Compo: small behaviours. No tracking, no cookies.
   Nothing is saved in the browser. */
(function () {
  var root = document.documentElement;
  root.classList.remove("no-js"); root.classList.add("js");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----- While a finger is scrolling the page, the heavy animations hold still so scrolling stays smooth ----- */
  var scrollTimer = null;
  window.addEventListener("scroll", function () {
    window.BBC_SCROLLING = true; clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () { window.BBC_SCROLLING = false; }, 160);
  }, { passive: true });

  /* ----- Pause / play all movement ----- */
  var paused = reduce;
  var motionBtn = document.querySelector(".motion-link");
  function setPaused(p) {
    paused = p; root.classList.toggle("paused", p); window.BBC_PAUSED = p;
    if (motionBtn) { motionBtn.setAttribute("aria-pressed", String(p)); motionBtn.textContent = p ? "Play animations" : "Pause animations"; }
  }
  setPaused(paused);
  if (motionBtn) motionBtn.addEventListener("click", function () {
    setPaused(!paused);
  });

  /* ----- Header colours: a white copy of the logo and menu sits over the orange one and is cut to the exact
     shape of whatever red or orange area is behind it, so the colour change slides through the letters as you
     scroll (no lag, no half-way colours). Worked out from positions only, every frame while scrolling. ----- */
  var head = document.querySelector(".site-head");
  if (head && window.CSS && CSS.supports && CSS.supports("clip-path", "polygon(0 0, 1px 0, 1px 1px)")) {
    var watch = [].slice.call(head.querySelectorAll(".logo, .menu-btn, .nav > .btn"));
    var layer = document.createElement("div"); layer.className = "head-alt"; layer.setAttribute("aria-hidden", "true"); head.appendChild(layer);
    var copy = function (el, white) {
      var tw = el.cloneNode(true); tw.removeAttribute("id"); tw.removeAttribute("aria-controls"); tw.removeAttribute("aria-label");
      tw.setAttribute("tabindex", "-1"); tw.classList.add("twin", white ? "is-white" : "twin-o"); layer.appendChild(tw);
      // each copy is cut to its own part, so taps on that part land on the copy: pass them on
      if (tw.tagName === "BUTTON") tw.addEventListener("click", function (e) { e.preventDefault(); el.click(); });
      return tw;
    };
    var NS = "http://www.w3.org/2000/svg", defs = document.createElementNS(NS, "svg");
    defs.setAttribute("aria-hidden", "true"); defs.setAttribute("width", "0"); defs.setAttribute("height", "0");
    defs.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; document.body.appendChild(defs);
    var pairs = watch.map(function (el, i) {
      el.classList.remove("is-white");
      var cp = document.createElementNS(NS, "clipPath"); cp.id = "head-cut-" + i; cp.setAttribute("clipPathUnits", "userSpaceOnUse"); defs.appendChild(cp);
      var to = copy(el, false); to.style.clipPath = "url(#" + cp.id + ")";
      return { el: el, tw: copy(el, true), to: to, cp: cp };   // white copy for the colour, orange copy for white things on it
    });
    head.classList.add("has-twins");
    var lumH = function (r, g, b) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    var strong = function (cs) {
      var m = cs.backgroundColor.match(/[\d.]+/g); if (!m || (m.length > 3 && parseFloat(m[3]) < 0.5)) return false;
      var r = +m[0], g = +m[1], b = +m[2], sat = Math.max(r, g, b) - Math.min(r, g, b);
      return sat > 60 && lumH(r, g, b) < 0.6;
    };
    // The red and orange areas: found once (and again on resize), measured every frame
    var areas = [], arcs = [], boxes = [], svgs = [], texts = [];
    var light = function (c) { var m = c.match(/[\d.]+/g); return !!m && (m.length < 4 || parseFloat(m[3]) > 0.5) && lumH(+m[0], +m[1], +m[2]) > 0.6; };
    // White letters and white boxes sitting on a coloured area: the logo turns orange over them, in their exact shapes
    var lightBits = function (area) {
      area.querySelectorAll("*").forEach(function (d) {
        var tag = d.tagName.toLowerCase();
        if (d.closest("svg") && tag !== "text") return;
        var cs = getComputedStyle(d);
        if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.3) return;
        if (tag === "text") {
          if (!light(cs.fill)) return;
          if (!d.id) d.id = "hx" + (svgs.length + 1);
          ["font-family", "font-size", "font-weight", "letter-spacing"].forEach(function (p) { d.setAttribute(p, cs.getPropertyValue(p)); });
          svgs.push(d); return;
        }
        if (d.offsetWidth > 16 && light(cs.backgroundColor)) boxes.push(d);
        if (!light(cs.color)) return;
        var nodes = [].filter.call(d.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
        if (nodes.length) texts.push({ el: d, nodes: nodes, fs: parseFloat(cs.fontSize) || 16 });
      });
    };
    var scan = function () {
      areas = []; arcs = []; boxes = []; svgs = []; texts = [];
      document.querySelectorAll("main *, footer, footer *").forEach(function (el) {
        if (head.contains(el) || el.closest(".site-head, .intro-cover")) return;
        var cs = getComputedStyle(el); if (cs.position === "fixed" || !strong(cs)) return;
        if (el.offsetWidth < 40 || el.offsetHeight < 30) return;
        var fadeTop = 0, fadeBot = 0;
        if (el.classList.contains("site-foot")) fadeTop = (parseFloat(getComputedStyle(el, "::before").height) || 0) * 0.7;
        if (el.classList.contains("hero-panel")) { var af = getComputedStyle(el, "::after"); if (af.content !== "none") fadeBot = (parseFloat(af.height) || 0) * 0.7; }
        areas.push({ el: el, fadeTop: fadeTop, fadeBot: fadeBot });
      });
      areas.forEach(function (a) { if (!areas.some(function (o) { return o !== a && o.el.contains(a.el); })) lightBits(a.el); });
      document.querySelectorAll(".arc").forEach(function (arc) {
        var path = arc.querySelector("path"); if (!path || !path.getTotalLength) return;
        var L = path.getTotalLength(), pts = [];
        for (var i = 0; i <= 160; i++) { var p = path.getPointAtLength(L * i / 160); pts.push([p.x, p.y]); }
        arcs.push({ el: arc, path: path, pts: pts, half: (parseFloat(path.getAttribute("stroke-width")) || 150) / 2 });
      });
    };
    // Where an orange band crosses the line x: its top and bottom on screen
    var bandAt = function (a, m, x) {
      var prev = null;
      for (var i = 0; i < a.pts.length; i++) {
        var sx = m.a * a.pts[i][0] + m.c * a.pts[i][1] + m.e, sy = m.b * a.pts[i][0] + m.d * a.pts[i][1] + m.f;
        if (prev && (prev[0] - x) * (sx - x) <= 0 && sx !== prev[0]) {
          var u = (x - prev[0]) / (sx - prev[0]), cy = prev[1] + (sy - prev[1]) * u, slope = (sy - prev[1]) / (sx - prev[0]);
          var h = a.half * Math.hypot(m.a, m.b) * Math.sqrt(1 + slope * slope);
          return [cy - h, cy + h];
        }
        prev = [sx, sy];
      }
      return null;
    };
    var polyOf = function (pts) { return pts.map(function (p) { return p[0].toFixed(1) + "px " + p[1].toFixed(1) + "px"; }).join(","); };
    var cw = function (q) {   // all shapes run clockwise, so overlapping ones add up instead of cancelling
      var s = 0; for (var i = 0; i < q.length; i++) { var a = q[i], b = q[(i + 1) % q.length]; s += (b[0] - a[0]) * (b[1] + a[1]); }
      return s > 0 ? q.slice().reverse() : q;
    };
    var hit = function (q, r) {
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      q.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      return x1 > r.left && x0 < r.right && y1 > r.top && y0 < r.bottom;
    };
    var join = function (polys, r) {   // several shapes as one clip: each joined to the first by a hairline there and back
      var loc = function (p) { return [p[0] - r.left, p[1] - r.top]; }, o = loc(polys[0][0]), out = [];
      polys.forEach(function (q) { var p = cw(q).map(loc); out = out.concat(p, [p[0], o]); });
      return "polygon(" + polyOf(out) + ")";
    };
    var running = false, lastMove = 0, headCheck = function () {
      var hr = head.getBoundingClientRect(), menu = document.documentElement.classList.contains("menu-open");
      var rects = areas.map(function (a) { var r = a.el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top + a.fadeTop, b: r.bottom - a.fadeBot }; });
      var arcM = arcs.map(function (a) { var r = a.el.getBoundingClientRect(); return r.bottom < 0 || r.top > hr.bottom ? null : { m: a.path.getScreenCTM(), box: r }; });
      pairs.forEach(function (pr) {
        var r = pr.el.getBoundingClientRect(), tw = pr.tw, polys = [];
        if (!menu && r.width && r.bottom > 0 && r.top < hr.bottom + 20) {
          rects.forEach(function (q) {
            var l = Math.max(q.l, r.left), rr = Math.min(q.r, r.right), t = Math.max(q.t, r.top), b = Math.min(q.b, r.bottom);
            if (rr > l && b > t) polys.push([[l, t], [rr, t], [rr, b], [l, b]]);
          });
          arcs.forEach(function (a, i) {
            var am = arcM[i]; if (!am) return;
            var L = bandAt(a, am.m, r.left), R = bandAt(a, am.m, r.right); if (!L || !R) return;
            var lo = Math.max(r.top, am.box.top), hi = Math.min(r.bottom, am.box.bottom);
            var c = function (v) { return Math.min(hi, Math.max(lo, v)); };
            var q = [[r.left, c(L[0])], [r.right, c(R[0])], [r.right, c(R[1])], [r.left, c(L[1])]];
            if (q[3][1] - q[0][1] > 0.5 || q[2][1] - q[1][1] > 0.5) polys.push(q);
          });
        }
        if (!polys.length) { tw.style.visibility = "hidden"; pr.to.style.visibility = "hidden"; pr.el.style.clipPath = ""; return; }
        // the white copy sits exactly over the original
        tw.style.visibility = "visible"; tw.style.width = r.width + "px"; tw.style.height = r.height + "px";
        tw.style.transform = "translate(" + (r.left - hr.left).toFixed(1) + "px," + (r.top - hr.top).toFixed(1) + "px)";
        var loc = function (p) { return [p[0] - r.left, p[1] - r.top]; };
        var o = loc(polys[0][0]), cut = [], hole = [[0, 0], [r.width, 0], [r.width, r.height], [0, r.height], [0, 0]];
        polys.forEach(function (q) {
          var p = q.map(loc); cut = cut.concat(p, [p[0], o]);              // white: the areas, joined by hairline seams
          hole = hole.concat([p[0], p[3], p[2], p[1], p[0], [0, 0]]);       // original: everything but the areas
        });
        tw.style.clipPath = "polygon(" + polyOf(cut) + ")";
        pr.el.style.clipPath = "polygon(" + polyOf(hole) + ")";
        // white letters, white boxes and the ribbon's letters on top of the colour: orange again, in their own shapes
        var svg = "", near = function (q) { return q.bottom > r.top && q.top < r.bottom && q.right > r.left && q.left < r.right; };
        var num = function (v) { return (+v).toFixed(1); };
        boxes.forEach(function (d) {
          var q = d.getBoundingClientRect(); if (!near(q)) return;
          var rad = parseFloat(getComputedStyle(d).borderTopLeftRadius) || 0;
          svg += '<rect x="' + num(q.left - r.left) + '" y="' + num(q.top - r.top) + '" width="' + num(q.width) + '" height="' + num(q.height) + '" rx="' + num(Math.min(rad, q.height / 2)) + '"/>';
        });
        texts.forEach(function (g) {
          if (!near(g.el.getBoundingClientRect())) return;
          var rg = document.createRange();
          g.nodes.forEach(function (n) {
            for (var i = 0; i < n.textContent.length; i++) {
              if (/\s/.test(n.textContent[i])) continue;
              rg.setStart(n, i); rg.setEnd(n, i + 1);
              var q = rg.getClientRects()[0]; if (!q || !near(q)) continue;
              var pad = Math.max(0, (q.height - g.fs * 0.95) / 2);
              svg += '<rect x="' + num(q.left - r.left) + '" y="' + num(q.top + pad - r.top) + '" width="' + num(q.width) + '" height="' + num(q.height - pad * 2) + '"/>';
            }
          });
        });
        svgs.forEach(function (d) {
          var q = d.getBoundingClientRect(); if (!near(q)) return;
          var m = d.getScreenCTM(); if (!m) return;
          svg += '<use href="#' + d.id + '" transform="matrix(' + [m.a, m.b, m.c, m.d, m.e - r.left, m.f - r.top].map(function (v) { return v.toFixed(4); }).join(" ") + ')"/>';
        });
        arcs.forEach(function (a, i) {
          if (!arcM[i] || !a.el._glyphs || !a.el.classList.contains("cv-on")) return;
          var f = a.el._fit, bx = arcM[i].box.left + f[1], by = arcM[i].box.top + f[2], k = f[0], xs = [], ys = [], rs = [], str = "";
          a.el._glyphs.forEach(function (g) {
            var c = Math.cos(g[2]), s = Math.sin(g[2]);
            var lx = bx + (g[0] - g[3] / 2 * c) * k, ly = by + (g[1] - g[3] / 2 * s) * k;           // left end of the letter's baseline
            if (Math.abs(lx - r.left - r.width / 2) > r.width / 2 + f[3] * k || Math.abs(ly - r.top - r.height / 2) > r.height / 2 + f[3] * k) return;
            xs.push(num(lx - r.left)); ys.push(num(ly - r.top)); rs.push(num(g[2] * 180 / Math.PI)); str += g[4];
          });
          if (str) svg += '<text x="' + xs.join(" ") + '" y="' + ys.join(" ") + '" rotate="' + rs.join(" ") + '" font-family=\'' + f[4].replace(/'/g, '"') + '\' font-weight="800" font-size="' + num(f[3] * k) + '">' + str.replace(/&/g, "&amp;").replace(/</g, "&lt;") + '</text>';
        });
        var to = pr.to;
        if (!svg) { to.style.visibility = "hidden"; return; }
        to.style.visibility = "visible"; to.style.width = tw.style.width; to.style.height = tw.style.height; to.style.transform = tw.style.transform;
        if (pr.last !== svg) { pr.cp.innerHTML = svg; pr.last = svg; }
      });
      if (running && performance.now() - lastMove < 400) requestAnimationFrame(headCheck); else running = false;
    };
    var kick = function () { lastMove = performance.now(); if (!running) { running = true; requestAnimationFrame(headCheck); } };
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", function () { scan(); kick(); });
    document.addEventListener("toggle", function () { scan(); kick(); }, true);
    scan(); headCheck(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { scan(); kick(); });
    setTimeout(function () { scan(); kick(); }, 2400); setTimeout(function () { scan(); kick(); }, 4500);
    window.BBC_HEAD_CHECK = kick;
    if (window.MutationObserver) new MutationObserver(kick).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });   // menu opening or closing
  }

  /* ----- Mobile menu ----- */
  var menuBtn = document.querySelector(".menu-btn"), nav = document.getElementById("nav");
  if (menuBtn && nav) {
    var closeMenu = function () { nav.classList.remove("open"); root.classList.remove("menu-open"); menuBtn.setAttribute("aria-expanded", "false"); menuBtn.setAttribute("aria-label", "Open menu"); };
    menuBtn.addEventListener("click", function () {
      var open = !nav.classList.contains("open");
      if (!open) return closeMenu();
      nav.classList.add("open"); root.classList.add("menu-open"); menuBtn.setAttribute("aria-expanded", "true"); menuBtn.setAttribute("aria-label", "Close menu");
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { closeMenu(); menuBtn.focus(); } });
  }

  /* ----- Headings: wrap each word so they can rise in one after another ----- */
  if (!reduce) document.querySelectorAll("main h2.reveal").forEach(function (h) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 1) return walk(c);
        if (c.nodeType !== 3 || !c.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
          var o = document.createElement("span"), i = document.createElement("span");
          o.className = "wd"; i.textContent = part; i.style.setProperty("--w", n++); o.appendChild(i); frag.appendChild(o);
        });
        node.replaceChild(frag, c);
      });
    })(h);
    h.classList.add("split");
  });
  /* ----- Tick lists: number each line so they can arrive in turn ----- */
  document.querySelectorAll(".ticks").forEach(function (ul) { Array.prototype.forEach.call(ul.children, function (li, i) { li.style.setProperty("--i", i); }); });

  /* ----- Reveal on scroll ----- */
  var items = document.querySelectorAll(".reveal, .wipe, .pop");
  if (!("IntersectionObserver" in window) || reduce) { items.forEach(function (el) { el.classList.add("in"); }); }
  else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("in"); en.target.querySelectorAll(":scope > .wipe").forEach(function (w) { w.classList.add("in"); });
        io.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (el) { io.observe(el.classList.contains("wipe") ? el.parentElement : el); });
  }

  /* ----- Prices count up the first time they come into view ----- */
  var amts = document.querySelectorAll(".price .amt");
  if (amts.length && !reduce && "IntersectionObserver" in window) {
    var countIO = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return; countIO.unobserve(e.target);
        var node = Array.prototype.find.call(e.target.childNodes, function (n) { return n.nodeType === 3 && /\d/.test(n.textContent); }); if (!node) return;
        var m = node.textContent.match(/([\d,]+)/); if (!m) return;
        var end = parseInt(m[1].replace(/,/g, ""), 10), before = node.textContent.slice(0, m.index), after = node.textContent.slice(m.index + m[1].length), t0 = performance.now();
        (function tick(now) {
          var k = Math.min(1, (now - t0) / 900), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
          node.textContent = before + v.toLocaleString("en-GB") + after;
          if (k < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.6 });
    amts.forEach(function (a) { countIO.observe(a); });
  }

  /* ----- Ribbons drift a little further as you scroll ----- */
  var shifts = document.querySelectorAll(".ribbon-shift");
  if (shifts.length && !reduce) {
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking || paused) return; ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        shifts.forEach(function (el) { el.style.setProperty("--shift", (y * parseFloat(el.dataset.speed || "-0.25")).toFixed(1) + "px"); });
        ticking = false;
      });
    }, { passive: true });
  }

  /* ----- Hero sentence: the two changing words take turns rolling to the next one ----- */
  var swaps = Array.prototype.slice.call(document.querySelectorAll(".swap"));
  if (swaps.length && !reduce) {
    swaps.forEach(function (sw) { sw._words = sw.dataset.words.split("|"); sw._i = 0; sw.style.width = sw.firstElementChild.offsetWidth + "px"; });
    var turn = 0;
    var roll = function () {
      if (paused || document.hidden || window.BBC_SCROLLING || window.scrollY > window.innerHeight) return;
      var sw = swaps[turn % swaps.length]; turn++;
      var old = sw.firstElementChild; sw._i = (sw._i + 1) % sw._words.length;
      var nw = document.createElement("span"); nw.className = "swap-w pre"; nw.textContent = sw._words[sw._i];
      nw.style.position = "absolute"; nw.style.left = "0"; sw.style.position = "relative"; sw.appendChild(nw);
      var w = nw.offsetWidth; old.classList.add("out"); sw.style.width = w + "px";
      requestAnimationFrame(function () { requestAnimationFrame(function () { nw.classList.remove("pre"); }); });
      setTimeout(function () { if (old.parentNode) sw.removeChild(old); nw.style.position = ""; nw.style.left = ""; }, 520);
    };
    var fixW = function () { swaps.forEach(function (sw) { sw.style.width = "auto"; sw.style.width = sw.firstElementChild.offsetWidth + "px"; }); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fixW);
    window.addEventListener("resize", fixW);
    setTimeout(function () { setInterval(roll, 2100); }, 2600);
  }

  /* ----- Curved ribbon: the words are drawn onto a canvas laid over the band, letter by letter along its curve -----
     iPhones can't move SVG text along a path smoothly (it froze, then jumped), and turning the whole line of words
     was too heavy for them. Drawing about 40 letters a frame onto a canvas is light for every phone, so it stays
     smooth everywhere. The SVG words stay underneath as the fallback and are hidden once the canvas is drawing. */
  document.querySelectorAll(".arc").forEach(function (arc) {
    var svg = arc.querySelector("svg"), pathEl = arc.querySelector("path[id]"), tp = arc.querySelector("textPath");
    if (!svg || !pathEl || !tp) return;
    var cv = document.createElement("canvas"), ctx = cv.getContext && cv.getContext("2d");
    if (!ctx) return;
    cv.setAttribute("aria-hidden", "true"); cv.className = "arc-cv"; arc.appendChild(cv);
    var dir = parseFloat(tp.dataset.dir || "-1"), unit = tp.textContent.slice(0, parseInt(tp.dataset.unit, 10)).toUpperCase();
    var family = getComputedStyle(tp.parentNode).fontFamily, SIZE = 84, DY = 27;
    // the curve, sampled once: points and running length
    var L = pathEl.getTotalLength(), N = 500, pts = [];
    for (var i = 0; i <= N; i++) { var p = pathEl.getPointAtLength(L * i / N); pts.push([p.x, p.y]); }
    function at(s) {                                   // point and direction at distance s along the curve
      var f = Math.max(0, Math.min(N - 1e-6, s / L * N)), i = Math.floor(f), u = f - i, a = pts[i], b = pts[i + 1];
      var dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
      return [a[0] + dx * u, a[1] + dy * u, dx / m, dy / m];
    }
    var widths = [], unitLen = 0, ready = false, off = 0, last = 0, vis = true, W = 0, H = 0, dpr = 1, sc = 1, ox = 0, oy = 0;
    function measure() {
      ctx.font = "800 " + SIZE + "px " + family; widths = []; unitLen = 0;
      for (var i = 0; i < unit.length; i++) { var w = ctx.measureText(unit[i]).width; widths.push(w); unitLen += w; }
      ready = unitLen > 0;
    }
    function size() {
      var r = arc.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      sc = Math.max(W / 1600, H / 400); ox = (W - 1600 * sc) / 2; oy = (H - 400 * sc) / 2;   // the same "slice" fit as the SVG
      draw();
    }
    function draw() {
      if (!ready || !W) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(sc * dpr, 0, 0, sc * dpr, ox * dpr, oy * dpr);
      ctx.font = "800 " + SIZE + "px " + family; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      var s = ((off % unitLen) + unitLen) % unitLen - unitLen, k = 0, gl = [];
      while (s < L) {
        var w = widths[k], mid = s + w / 2;
        if (mid > 0 && mid < L && unit[k] !== " ") {
          var q = at(mid), nx = -q[3], ny = q[2];               // "down" for the letter is to the right of the direction of travel
          var gx = q[0] + nx * DY, gy = q[1] + ny * DY, ga = Math.atan2(q[3], q[2]);
          ctx.save(); ctx.translate(gx, gy); ctx.rotate(ga); ctx.fillText(unit[k], 0, 0); ctx.restore();
          gl.push([gx, gy, ga, w, unit[k]]);
        }
        s += w; k = (k + 1) % unit.length;
      }
      arc._glyphs = gl; arc._fit = [sc, ox, oy, SIZE, family];     // the header reads these to turn orange over the white letters
    }
    function go() { measure(); if (!ready) return; arc.classList.add("cv-on"); size(); }
    go();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    window.addEventListener("resize", size);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { vis = en[0].isIntersecting; }).observe(arc);
    if (reduce) return;
    function step(t) {
      requestAnimationFrame(step);
      var dt = Math.min(100, t - (last || t)); last = t;
      if (paused || !vis || !ready) return;
      off += dir * dt * 0.11; draw();                    // the same speed as before: 110 units a second
    }
    requestAnimationFrame(step);
  });

  /* ----- Big statement: words turn from pale orange to charcoal as you scroll ----- */
  document.querySelectorAll("[data-fill]").forEach(function (el) {
    var words = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) return;
      var frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
        var s = document.createElement("span"); s.className = "w"; s.textContent = part; frag.appendChild(s); words.push(s);
      });
      el.replaceChild(frag, n);
    });
    var shown = 0, fillTick = false;
    function fill() {
      fillTick = false;
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -200 || r.top > vh + 200) return;                       // nowhere near the screen
      var p = (vh * 0.85 - r.top) / (r.height + vh * 0.35), n = Math.round(Math.max(0, Math.min(1, p)) * words.length);
      if (n === shown) return;
      for (var i = Math.min(n, shown); i < Math.max(n, shown); i++) words[i].classList.toggle("on", i < n);   // only the words that changed
      shown = n;
    }
    if (reduce) { words.forEach(function (w) { w.classList.add("on"); }); return; }
    var askFill = function () { if (!fillTick) { fillTick = true; requestAnimationFrame(fill); } };
    window.addEventListener("scroll", askFill, { passive: true }); window.addEventListener("resize", askFill); fill();
  });

  /* ----- Work slider: drifts sideways, can be swiped or dragged ----- */
  document.querySelectorAll(".slider").forEach(function (sl) {
    var track = sl.querySelector(".slider-track"); if (!track) return;
    var originals = Array.prototype.slice.call(track.children);
    originals.forEach(function (c) {              // a second copy so the row can loop
      var k = c.cloneNode(true); k.setAttribute("aria-hidden", "true"); k.setAttribute("tabindex", "-1");
      k.querySelectorAll("a").forEach(function (a) { a.setAttribute("tabindex", "-1"); });
      track.appendChild(k);
    });
    var hold = false, down = false, startX = 0, startL = 0, moved = 0, pos = 0, acc = 0;
    function half() { return (track.scrollWidth - parseFloat(getComputedStyle(track).paddingLeft) - parseFloat(getComputedStyle(track).paddingRight) + parseFloat(getComputedStyle(track).columnGap || 0)) / 2; }
    function wrap() { var h = half(); if (h > 0) { if (sl.scrollLeft >= h) sl.scrollLeft -= h; else if (sl.scrollLeft <= 0 && down) sl.scrollLeft += h; } }
    sl.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hold = true; });
    sl.addEventListener("pointerleave", function () { hold = false; down = false; sl.classList.remove("drag"); });
    sl.addEventListener("focusin", function () { hold = true; });
    sl.addEventListener("focusout", function () { hold = false; });
    sl.addEventListener("touchstart", function () { hold = true; }, { passive: true });
    sl.addEventListener("touchend", function () { setTimeout(function () { hold = false; pos = sl.scrollLeft; }, 2500); }, { passive: true });
    sl.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") return; down = true; moved = 0; startX = e.clientX; startL = sl.scrollLeft; sl.classList.add("drag"); });
    window.addEventListener("pointerup", function () { down = false; sl.classList.remove("drag"); pos = sl.scrollLeft; });
    sl.addEventListener("pointermove", function (e) { if (!down) return; var dx = e.clientX - startX; moved = Math.max(moved, Math.abs(dx)); sl.scrollLeft = startL - dx; wrap(); });
    sl.addEventListener("click", function (e) { if (moved > 8) { e.preventDefault(); e.stopPropagation(); } }, true);
    sl.addEventListener("dragstart", function (e) { e.preventDefault(); });
    var visible = true;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(sl);
    var last = 0;
    function step(t) {
      var dt = Math.min(50, t - (last || t)); last = t;
      if (!paused && !hold && !down && visible && !window.BBC_SCROLLING && !(Date.now() < (window.BBC_CARD_HOLD || 0))) { acc += dt * 0.045; var whole = Math.floor(acc); if (whole > 0) { sl.scrollLeft += whole; acc -= whole; wrap(); } }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

  /* ----- Portfolio cards with a client logo: the logo shrinks to a badge and the site scrolls (phones: when in view; mouse: on hover) ----- */
  (function () {
    var cards = Array.prototype.slice.call(document.querySelectorAll(".card-work.live"));
    if (!cards.length) return;
    function dist(c) { var img = c.querySelector(".shot img"); var d = img.getBoundingClientRect().height - c.getBoundingClientRect().height; c.style.setProperty("--dist", (-Math.max(0, d)) + "px"); }
    cards.forEach(function (c) {
      var img = c.querySelector(".shot img");
      if (img.complete) dist(c); else img.addEventListener("load", function () { dist(c); });
      window.addEventListener("resize", function () { dist(c); });
    });
    var mouse = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (mouse) cards.forEach(function (c) {
      c.addEventListener("mouseenter", function () { dist(c); c.classList.add("play"); });
      c.addEventListener("mouseleave", function () { c.classList.remove("play"); });
    });
    else if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (en) { en.forEach(function (e) {
        var on = e.intersectionRatio >= 0.65, was = e.target.classList.contains("play");
        if (on && !was) { dist(e.target); window.BBC_CARD_HOLD = Date.now() + 14000; }   // the row stops drifting long enough to see the page scroll down
        e.target.classList.toggle("play", on);
      }); }, { threshold: [0, 0.65, 1] });
      cards.forEach(function (c) { io.observe(c); });
    }
  })();

  /* ----- Footer name drops in and bounces each time the footer comes into view ----- */
  (function () {
    var fl = document.querySelector(".foot-logo");
    if (!fl || !("IntersectionObserver" in window) || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    fl.classList.add("wait");
    new IntersectionObserver(function (en) {
      var e = en[0];
      if (e.intersectionRatio >= 0.5) { if (!fl.classList.contains("go")) { fl.classList.remove("wait"); fl.classList.add("go"); } }
      else if (!e.isIntersecting) { fl.classList.remove("go"); fl.classList.add("wait"); }
    }, { threshold: [0, 0.5] }).observe(fl);
  })();

  /* ----- Testimonial card deck ----- */
  document.querySelectorAll(".deck-wrap").forEach(function (w) {
    var cards = Array.prototype.slice.call(w.querySelectorAll(".deck > li")), btn = w.querySelector(".deck-next"), count = w.querySelector(".deck-count");
    if (cards.length < 2 || !btn) { if (btn) btn.hidden = true; return; }
    var top = 0, busy = false;
    function layout() {
      cards.forEach(function (c, i) {
        var p = (i - top + cards.length) % cards.length;
        c.dataset.pos = p > 2 ? "2" : String(p);
        c.setAttribute("aria-hidden", String(p !== 0));
      });
      if (count) count.textContent = (top + 1) + " / " + cards.length;
    }
    layout();
    btn.addEventListener("click", function () {
      if (busy) return; busy = true;
      var out = cards[top]; out.dataset.pos = "out";
      setTimeout(function () { top = (top + 1) % cards.length; layout(); busy = false; }, reduce ? 0 : 380);
    });
  });

  /* ----- Contact: builds an email or WhatsApp message, then opens the visitor's own app ----- */
  var form = document.getElementById("project-form");
  if (form) {
    var out = document.getElementById("form-out"), go = document.getElementById("form-go");
    function how() { var r = form.querySelector('input[name="how"]:checked'); return r ? r.value : "email"; }
    function label() { go.firstChild.textContent = how() === "whatsapp" ? "Open WhatsApp " : "Open my email app "; }
    form.querySelectorAll('input[name="how"]').forEach(function (r) { r.addEventListener("change", label); });
    label();
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = form.first.value.trim(), l = form.last.value.trim(), b = form.business.value.trim();
      if (!f || !l) { out.textContent = "Please add your first and last name."; out.className = "err"; (f ? form.last : form.first).focus(); return; }
      var msg = "Hi Compo,\n\nI'm " + f + " " + l + (b ? " from " + b : "") + ". I'd like to talk about a website.\n\n";
      var url = how() === "whatsapp"
        ? "https://wa.me/" + form.dataset.wa + "?text=" + encodeURIComponent(msg)
        : "mailto:" + form.dataset.email + "?subject=" + encodeURIComponent("Website enquiry" + (b ? ": " + b : "")) + "&body=" + encodeURIComponent(msg);
      out.className = "small";
      out.textContent = how() === "whatsapp" ? "Opening WhatsApp with your message ready to send. Nothing has been sent yet." : "Opening your email app with your message ready to send. Nothing has been sent yet.";
      if (how() === "whatsapp") window.open(url, "_blank", "noopener") || (location.href = url); else location.href = url;
    });
  }

  /* ----- Copy email button ----- */
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.dataset.copy, done = function () { var o = b.textContent; b.textContent = "Copied"; setTimeout(function () { b.textContent = o; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () {});
    });
  });
})();
