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

  /* ----- Header colours: the logo and menu look at what is behind them and turn white over red or orange ----- */
  var head = document.querySelector(".site-head");
  if (head && document.elementsFromPoint) {
    var watch = head.querySelectorAll(".logo, .menu-btn, .nav > .btn"), headTick = false;
    var lum = function (r, g, b) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    var behind = function (x, y) {
      var els = document.elementsFromPoint(x, y);
      for (var i = 0; i < els.length; i++) {
        if (head.contains(els[i]) || els[i].classList.contains("intro-cover")) continue;
        if (els[i].classList.contains("site-foot")) {   // the top of the footer is still mostly off-white while it fades in
          var fr = els[i].getBoundingClientRect(), fade = fadeOf(els[i], "::before");
          if (y - fr.top < fade * 0.5) return [246, 244, 239];
        }
        if (els[i].classList.contains("hero-panel")) {  // and the bottom of the hero is fading out
          var hr = els[i].getBoundingClientRect(), hf = fadeOf(els[i], "::after");
          if (hr.bottom - y < hf * 0.5) return [246, 244, 239];
        }
        var col = bgOf(els[i]); if (col) return col;
      }
      return [246, 244, 239];
    };
    // Looking up colours is slow, so remember each element's answer (cleared on resize)
    var bgCache = new WeakMap(), fadeCache = {};
    var bgOf = function (el) {
      if (bgCache.has(el)) return bgCache.get(el);
      var m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g), col = (m && (m.length < 4 || parseFloat(m[3]) > 0.5)) ? [+m[0], +m[1], +m[2]] : null;
      if (el.tagName !== "DETAILS") bgCache.set(el, col);   // FAQ pills change colour when opened
      return col;
    };
    var fadeOf = function (el, pseudo) { if (!(pseudo in fadeCache)) fadeCache[pseudo] = parseFloat(getComputedStyle(el, pseudo).height) || 0; return fadeCache[pseudo]; };
    var headLast = 0, headTimer = null;
    var headCheck = function () {
      headTick = false; headLast = performance.now();
      watch.forEach(function (el) {
        var r = el.getBoundingClientRect(); if (!r.width) return;
        var c = behind(r.left + Math.min(r.width / 2, 60), r.top + r.height / 2), L = lum(c[0], c[1], c[2]);
        var sat = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
        el.classList.toggle("is-white", sat > 60 && L < 0.6);     // over a strong brand colour, not the pale page
      });
      var lg = head.querySelector(".logo"); head.classList.toggle("over-dark", !!lg && lg.classList.contains("is-white"));
    };
    // While scrolling, check at most about 8 times a second, plus once when the scroll settles
    window.addEventListener("scroll", function () {
      if (headTick) return;
      var wait = 120 - (performance.now() - headLast);
      if (wait <= 0) { headTick = true; requestAnimationFrame(headCheck); }
      else { clearTimeout(headTimer); headTimer = setTimeout(headCheck, wait + 20); }
    }, { passive: true });
    window.addEventListener("resize", function () { bgCache = new WeakMap(); fadeCache = {}; headCheck(); }); headCheck(); setTimeout(headCheck, 2400);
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
      var s = ((off % unitLen) + unitLen) % unitLen - unitLen, k = 0;
      while (s < L) {
        var w = widths[k], mid = s + w / 2;
        if (mid > 0 && mid < L && unit[k] !== " ") {
          var q = at(mid), nx = -q[3], ny = q[2];               // "down" for the letter is to the right of the direction of travel
          ctx.save(); ctx.translate(q[0] + nx * DY, q[1] + ny * DY); ctx.rotate(Math.atan2(q[3], q[2])); ctx.fillText(unit[k], 0, 0); ctx.restore();
        }
        s += w; k = (k + 1) % unit.length;
      }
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
