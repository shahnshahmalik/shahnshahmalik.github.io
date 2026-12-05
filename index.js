(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var root = document.documentElement;

  /* ------------------------------------------------------------------
     Boot sequence (once per session, skippable, never for reduced motion)
     ------------------------------------------------------------------ */
  (function boot() {
    var el = document.querySelector("[data-boot]");
    if (!el) return;
    var seen = false;
    try { seen = sessionStorage.getItem("hud-boot") === "1"; } catch (e) { seen = true; }
    if (seen || reduce.matches) return;
    try { sessionStorage.setItem("hud-boot", "1"); } catch (e) { /* ignore */ }

    var log = el.querySelector("[data-boot-log]");
    var bar = el.querySelector("[data-boot-bar]");
    var lines = [
      ["> init neural_link --user=guest", ""],
      ["  mounting angular.core ............ ", "ok"],
      ["  hydrating rxjs.streams ........... ", "ok"],
      ["  linking fabric.canvas ............ ", "ok"],
      ["  calibrating dashboards ........... ", "ok"],
      ["  loading 8y of production ......... ", "ok"],
      ["> standard = quality", "hot"],
      ["> welcome.", ""]
    ];
    var i = 0;
    var finished = false;
    document.body.classList.add("is-booting");
    el.classList.add("is-running");

    function finish() {
      if (finished) return;
      finished = true;
      bar.style.width = "100%";
      el.classList.add("is-done");
      document.body.classList.remove("is-booting");
      window.removeEventListener("keydown", finish);
      el.removeEventListener("pointerdown", finish);
      window.setTimeout(function () { el.remove(); }, 600);
    }

    function step() {
      if (finished) return;
      if (i >= lines.length) { window.setTimeout(finish, 260); return; }
      var line = lines[i];
      var row = document.createElement("span");
      row.textContent = line[0];
      log.appendChild(row);
      if (line[1] === "ok") {
        var ok = document.createElement("span");
        ok.className = "ok";
        ok.textContent = "[ OK ]";
        log.appendChild(ok);
      } else if (line[1] === "hot") {
        row.className = "hot";
      }
      log.appendChild(document.createTextNode("\n"));
      i += 1;
      bar.style.width = Math.round((i / lines.length) * 100) + "%";
      window.setTimeout(step, 120 + Math.random() * 90);
    }

    window.addEventListener("keydown", finish);
    el.addEventListener("pointerdown", finish);
    window.setTimeout(step, 150);
    window.setTimeout(finish, 4000);
  })();

  /* ------------------------------------------------------------------
     Point-cloud field: one cloud that morphs shape per sector
     ------------------------------------------------------------------ */
  var setFieldShape = function () {};
  (function field() {
    var canvas = document.querySelector("[data-field]");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0, DPR = 1;
    var small = window.innerWidth < 720;
    var N = small ? 620 : 1150;
    var pts = [];
    var shapes = {};
    var current = "sphere";
    var rotY = 0, rotX = -0.25;
    var mx = 0, my = 0, tmx = 0, tmy = 0;
    var running = true;
    var scrollV = 0, lastY = window.scrollY;

    function sphere(n) {
      var out = [];
      var g = Math.PI * (3 - Math.sqrt(5));
      for (var k = 0; k < n; k++) {
        var y = 1 - (k / (n - 1)) * 2;
        var r = Math.sqrt(1 - y * y);
        var t = g * k;
        out.push([Math.cos(t) * r, y, Math.sin(t) * r]);
      }
      return out;
    }
    function lattice(n) {
      var out = [];
      var side = Math.ceil(Math.cbrt(n));
      for (var k = 0; k < n; k++) {
        var x = k % side, y = Math.floor(k / side) % side, z = Math.floor(k / (side * side));
        out.push([(x / (side - 1) - 0.5) * 1.5, (y / (side - 1) - 0.5) * 1.5, (z / (side - 1) - 0.5) * 1.5]);
      }
      return out;
    }
    function helix(n) {
      var out = [];
      for (var k = 0; k < n; k++) {
        var strand = k % 3;
        var t = (k / n) * Math.PI * 9;
        var y = (k / n) * 2.6 - 1.3;
        if (strand === 2) {
          var u = Math.random();
          out.push([Math.cos(t) * (u * 2 - 1) * 0.55, y, Math.sin(t) * (u * 2 - 1) * 0.55]);
        } else {
          var ph = strand ? Math.PI : 0;
          out.push([Math.cos(t + ph) * 0.55, y, Math.sin(t + ph) * 0.55]);
        }
      }
      return out;
    }
    function torus(n) {
      var out = [];
      for (var k = 0; k < n; k++) {
        var a = (k / n) * Math.PI * 2 * 37;
        var b = (k / n) * Math.PI * 2;
        var R = 0.85, r = 0.32;
        out.push([(R + r * Math.cos(a)) * Math.cos(b), r * Math.sin(a), (R + r * Math.cos(a)) * Math.sin(b)]);
      }
      return out;
    }
    function galaxy(n) {
      var out = [];
      for (var k = 0; k < n; k++) {
        var arm = k % 3;
        var d = Math.pow(Math.random(), 0.6) * 1.35;
        var a = d * 3.2 + (arm * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.45;
        out.push([Math.cos(a) * d, (Math.random() - 0.5) * 0.12 * (1.4 - d), Math.sin(a) * d]);
      }
      return out;
    }

    shapes.sphere = sphere(N);
    shapes.lattice = lattice(N);
    shapes.helix = helix(N);
    shapes.torus = torus(N);
    shapes.galaxy = galaxy(N);

    for (var k = 0; k < N; k++) {
      var s = shapes.sphere[k];
      pts.push({ x: s[0] * 3, y: s[1] * 3, z: s[2] * 3, j: Math.random() });
    }

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      var wide = W > 980;
      var cx = wide ? W * (current === "sphere" ? 0.72 : 0.78) : W * 0.5;
      var cy = H * (wide ? 0.5 : 0.42);
      var scale = Math.min(W, H) * (wide ? 0.34 : 0.36);
      var target = shapes[current];
      var cY = Math.cos(rotY + mx * 0.6), sY = Math.sin(rotY + mx * 0.6);
      var ax = rotX + my * 0.4;
      var cX = Math.cos(ax), sX = Math.sin(ax);
      var warp = Math.min(scrollV * 0.002, 0.35);
      ctx.globalCompositeOperation = "lighter";
      for (var n = 0; n < pts.length; n++) {
        var p = pts[n];
        var t = target[n];
        var ease = 0.04 + p.j * 0.04;
        p.x += (t[0] - p.x) * ease;
        p.y += (t[1] - p.y) * ease;
        p.z += (t[2] - p.z) * ease;
        var x = p.x * cY - p.z * sY;
        var z = p.x * sY + p.z * cY;
        var y = p.y * cX - z * sX;
        z = p.y * sX + z * cX;
        var depth = 3.2;
        var f = depth / (depth + z);
        var px = cx + x * scale * f;
        var py = cy + y * scale * f * (1 + warp);
        var d = (z + 1.4) / 2.8;
        if (d < 0) d = 0; else if (d > 1) d = 1;
        var size = (wide ? 1.8 : 1.4) * f;
        var alpha = (0.18 + (1 - d) * 0.62) * (wide ? 1 : 0.6);
        if (p.j > 0.985) {
          ctx.fillStyle = "rgba(232,255,58," + alpha + ")";
          size *= 1.8;
        } else if (d > 0.5) {
          ctx.fillStyle = "rgba(255,43,214," + alpha * 0.85 + ")";
        } else {
          ctx.fillStyle = "rgba(0,240,255," + alpha + ")";
        }
        ctx.fillRect(px, py, size, size);
      }
      ctx.globalCompositeOperation = "source-over";
    }

    function loop() {
      if (!running) return;
      rotY += 0.0026 + scrollV * 0.00004;
      mx += (tmx - mx) * 0.05;
      my += (tmy - my) * 0.05;
      scrollV *= 0.9;
      draw();
      window.requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener("resize", resize);

    setFieldShape = function (name) {
      if (!shapes[name] || name === current) return;
      current = name;
      if (reduce.matches) {
        pts.forEach(function (p, idx) {
          var t = shapes[name][idx];
          p.x = t[0]; p.y = t[1]; p.z = t[2];
        });
        draw();
      }
    };

    if (reduce.matches) {
      pts.forEach(function (p, idx) {
        var t = shapes.sphere[idx];
        p.x = t[0]; p.y = t[1]; p.z = t[2];
      });
      draw();
      window.addEventListener("resize", draw);
      return;
    }

    window.addEventListener("pointermove", function (e) {
      tmx = (e.clientX / W - 0.5) * 2;
      tmy = (e.clientY / H - 0.5) * 2;
    }, { passive: true });
    window.addEventListener("scroll", function () {
      scrollV += Math.abs(window.scrollY - lastY);
      lastY = window.scrollY;
    }, { passive: true });
    document.addEventListener("visibilitychange", function () {
      var was = running;
      running = !document.hidden;
      if (running && !was) window.requestAnimationFrame(loop);
    });
    window.requestAnimationFrame(loop);
  })();

  /* ------------------------------------------------------------------
     Tabs (skills + journey)
     ------------------------------------------------------------------ */
  function bindTabs(host) {
    var tabs = Array.prototype.slice.call(host.querySelectorAll('[role="tab"]'));
    var vertical = host.getAttribute("data-orientation") === "vertical";
    if (!tabs.length) return;

    function activate(tab, focus) {
      tabs.forEach(function (item) {
        var on = item === tab;
        item.setAttribute("aria-selected", on ? "true" : "false");
        item.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(item.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () { activate(tab, false); });
      tab.addEventListener("keydown", function (event) {
        var key = event.key;
        var next = null;
        var fwd = vertical ? "ArrowDown" : "ArrowRight";
        var back = vertical ? "ArrowUp" : "ArrowLeft";
        if (window.innerWidth <= 980 && vertical) { fwd = "ArrowRight"; back = "ArrowLeft"; }
        if (key === fwd || (vertical && key === "ArrowDown")) next = tabs[(index + 1) % tabs.length];
        if (key === back || (vertical && key === "ArrowUp")) next = tabs[(index - 1 + tabs.length) % tabs.length];
        if (key === "Home") next = tabs[0];
        if (key === "End") next = tabs[tabs.length - 1];
        if (!next) return;
        event.preventDefault();
        activate(next, true);
        if (next.scrollIntoView && window.innerWidth <= 980) {
          next.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
      });
    });

    var current = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0] || tabs[0];
    activate(current, false);
  }
  document.querySelectorAll("[data-tabs]").forEach(bindTabs);

  /* ------------------------------------------------------------------
     Timeline scrubber
     ------------------------------------------------------------------ */
  var SPAN = 104;
  var CHAPTERS = [
    { name: "Estater", start: 0, end: 27 },
    { name: "Prospecta", start: 32, end: 55 },
    { name: "Appcarry", start: 27, end: 80 },
    { name: "Current client", start: 55, end: 104 }
  ];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function dateFromIndex(index) {
    var abs = 2018 * 12 + 1 + index;
    return { year: Math.floor(abs / 12), month: abs % 12 };
  }

  var register = document.querySelector("[data-register]");
  var trackHost = register && register.querySelector("[data-track]");
  var scrub = register && register.querySelector("[data-scrub]");
  var scrubLabel = register && register.querySelector("[data-scrub-label]");

  function hideScrub() {
    scrub.hidden = true;
    register.classList.remove("is-scrubbing");
  }

  if (trackHost && scrub) {
    trackHost.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      var track = trackHost.querySelector(".lane-track");
      if (!track) return;
      var tr = track.getBoundingClientRect();
      var hr = trackHost.getBoundingClientRect();
      if (event.clientX < tr.left || event.clientX > tr.right) { hideScrub(); return; }
      var ratio = Math.min(1, Math.max(0, (event.clientX - tr.left) / tr.width));
      var month = Math.round(ratio * SPAN);
      var when = dateFromIndex(month);
      var active = CHAPTERS.filter(function (c) { return month >= c.start && month <= c.end; })
        .map(function (c) { return c.name; });
      scrub.style.setProperty("--x", (tr.left - hr.left + ratio * tr.width) + "px");
      scrubLabel.textContent = MONTHS[when.month] + " " + when.year + " · " + (active.join(" · ") || "—");
      scrub.classList.toggle("is-left", ratio < 0.18);
      scrub.classList.toggle("is-right", ratio > 0.72);
      scrub.hidden = false;
      register.classList.add("is-scrubbing");
    });
    trackHost.addEventListener("pointerleave", hideScrub);
  }

  /* ------------------------------------------------------------------
     Reveal, bar draw, text scramble
     ------------------------------------------------------------------ */
  var GLYPHS = "!<>-_\\/[]{}—=+*^?#01ABCDEFX";
  function scramble(el) {
    var final = el.getAttribute("data-final") || el.textContent;
    el.setAttribute("data-final", final);
    var frame = 0;
    var total = 22;
    function tick() {
      var out = "";
      for (var c = 0; c < final.length; c++) {
        var ch = final[c];
        if (ch === " " || c < (frame / total) * final.length) out += ch;
        else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      el.textContent = out;
      frame += 1;
      if (frame <= total) window.setTimeout(tick, 28);
      else el.textContent = final;
    }
    tick();
  }

  if (!reduce.matches && "IntersectionObserver" in window) {
    var revealTargets = document.querySelectorAll(".sec-head, .modules, .register, .versus, .card, .loves article, .closing, .terminal, .readout");
    revealTargets.forEach(function (el) { el.classList.add("reveal"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add("is-in");
        var k = el.querySelector("[data-scramble]");
        if (k) scramble(k);
        io.unobserve(el);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    revealTargets.forEach(function (el) { io.observe(el); });

    var lanes = document.querySelector(".lanes");
    if (lanes) {
      lanes.classList.add("will-draw");
      var lo = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          lanes.classList.add("is-in");
          lo.disconnect();
        });
      }, { threshold: 0.35 });
      lo.observe(lanes);
    }
  }

  /* ------------------------------------------------------------------
     Card tilt + spotlight, reticle cursor (fine pointers only)
     ------------------------------------------------------------------ */
  if (finePointer.matches && !reduce.matches) {
    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", ((x - 0.5) * 10).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - y) * 8).toFixed(2) + "deg");
        card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });

    var reticle = document.querySelector("[data-reticle]");
    if (reticle) {
      var rx = 0, ry = 0, tx = 0, ty = 0, moving = false;
      var follow = function () {
        rx += (tx - rx) * 0.25;
        ry += (ty - ry) * 0.25;
        reticle.style.transform = "translate(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px)";
        if (Math.abs(tx - rx) > 0.2 || Math.abs(ty - ry) > 0.2) window.requestAnimationFrame(follow);
        else moving = false;
      };
      window.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        tx = e.clientX; ty = e.clientY;
        reticle.classList.add("is-on");
        reticle.classList.toggle("is-hot", !!e.target.closest("a, button, [role=tab]"));
        if (!moving) { moving = true; window.requestAnimationFrame(follow); }
      }, { passive: true });
      document.addEventListener("pointerleave", function () { reticle.classList.remove("is-on"); });
    }
  }

  /* ------------------------------------------------------------------
     Navigation (mobile overlay) + scroll spy + HUD readouts
     ------------------------------------------------------------------ */
  var topbar = document.querySelector(".topbar");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("nav");
  var desktop = window.matchMedia("(min-width: 981px)");

  function closeNav(returnFocus) {
    topbar.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("nav-open");
    if (returnFocus) toggle.focus();
  }
  function openNav() {
    topbar.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("nav-open");
    var first = nav.querySelector("a");
    if (first) first.focus();
  }
  if (topbar && toggle && nav) {
    toggle.addEventListener("click", function () {
      if (topbar.classList.contains("is-open")) closeNav(false);
      else openNav();
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) closeNav(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && topbar.classList.contains("is-open")) closeNav(true);
    });
    desktop.addEventListener("change", function () { if (desktop.matches) closeNav(false); });
  }

  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var sections = navLinks.map(function (l) { return document.querySelector(l.getAttribute("href")); }).filter(Boolean);
  var sectorOut = document.querySelector("[data-sector]");
  var progress = document.querySelector("[data-progress]");
  var SHAPES = { practice: "lattice", journey: "helix", standard: "torus", contact: "galaxy" };

  function spy() {
    var mark = window.scrollY + window.innerHeight * 0.4;
    var current = null;
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top + window.scrollY <= mark) current = s;
    });
    navLinks.forEach(function (link) {
      var on = current && link.getAttribute("href") === "#" + current.id;
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    if (sectorOut) sectorOut.textContent = current ? current.getAttribute("data-sector-id") : "00";
    setFieldShape(current ? SHAPES[current.id] : "sphere");
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.setProperty("--p", max > 0 ? (window.scrollY / max).toFixed(4) : 0);
    }
  }
  spy();
  window.addEventListener("scroll", spy, { passive: true });
  window.addEventListener("resize", spy);

  var clock = document.querySelector("[data-clock]");
  if (clock) {
    var fmt;
    try {
      fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    } catch (e) { fmt = null; }
    var tickClock = function () {
      clock.textContent = fmt ? fmt.format(new Date()) : new Date().toTimeString().slice(0, 8);
    };
    tickClock();
    window.setInterval(tickClock, 1000);
  }

  /* ------------------------------------------------------------------
     Copy email
     ------------------------------------------------------------------ */
  var copyButton = document.querySelector("[data-copy]");
  var copyStatus = document.querySelector(".copy-status");
  if (copyButton && copyStatus) {
    var label = copyButton.querySelector("span") || copyButton;
    copyButton.addEventListener("click", function () {
      var value = copyButton.getAttribute("data-copy");
      function done(ok) {
        copyStatus.textContent = ok ? "> address copied to clipboard." : "> copy failed — use the address above.";
        label.textContent = ok ? "Copied" : "Copy address";
        window.setTimeout(function () { label.textContent = "Copy address"; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  }
})();
