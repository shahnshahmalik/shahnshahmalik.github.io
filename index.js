// OLED demo: a list of elements, drawn as real 1-bit pixels on a 128 x 64 canvas.
{
  const W = 128, H = 64, KEY = "oled-demo";
  const canvas = document.getElementById("oled");
  const ctx = canvas.getContext("2d");
  const json = document.getElementById("json");
  const field = document.getElementById("value");
  const fieldLabel = document.getElementById("value-label");
  const hint = document.getElementById("hint");
  const undoBtn = document.getElementById("undo");
  const deleteBtn = document.getElementById("delete");

  const START = [
    { id: "site", type: "text", x: 2, y: 1, content: "shahnshah", fontSize: 10 },
    { id: "clock", type: "text", x: 95, y: 1, varKey: "time", fontSize: 10 },
    { id: "hello", type: "text", x: 3, y: 17, content: "Hello", fontSize: 24 },
    { id: "sun", type: "circle", x: 110, y: 32, radius: 9, fill: true },
    { id: "bar", type: "progressbar", x: 4, y: 51, width: 119, height: 8, percentage: 72 },
  ];
  const copy = (v) => JSON.parse(JSON.stringify(v));
  let els = copy(START), selected = null, history = [], drag = null, editing = null;

  // Drawing
  const ORANGE = [255, 138, 36], WHITE = [241, 244, 246], PICK = [255, 138, 36];
  const buf = new Uint8Array(W * H);
  const dot = (x, y, v = 1) => { if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = v; };
  const box = (x, y, w, h, fill, v) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
      if (fill || !i || !j || i === w - 1 || j === h - 1) dot(x + i, y + j, v);
  };
  const now = () => new Date().toTimeString().slice(0, 5);
  const words = (e) => (e.varKey === "time" ? now() : e.content);

  function text(e) {
    const font = OLED_FONT[e.fontSize], digits = Math.ceil(font.w / 4);
    [...words(e)].forEach((ch, n) => {
      const code = ch === "°" ? 95 : ch.charCodeAt(0) - 32;
      const glyph = font.g[code] || font.g[31]; // unknown characters show as "?"
      for (let y = 0; y < font.h; y++) {
        const row = parseInt(glyph.substr(y * digits, digits), 16);
        for (let x = 0; x < font.w; x++)
          if (row >> (digits * 4 - 1 - x) & 1) dot(e.x + n * font.w + x, e.y + y);
      }
    });
  }

  function circle(e) {
    const r = e.radius;
    const inside = (x, y) => x * x + y * y <= r * r + r * 0.6;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++)
      if (inside(x, y) && (e.fill || !(inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1))))
        dot(e.x + x, e.y + y);
  }

  function bounds(e) {
    if (e.type === "text") {
      const f = OLED_FONT[e.fontSize];
      return [e.x, e.y, Math.max(1, words(e).length) * f.w, f.h];
    }
    if (e.type === "circle") return [e.x - e.radius, e.y - e.radius, e.radius * 2 + 1, e.radius * 2 + 1];
    return [e.x, e.y, e.width, e.height];
  }

  function draw() {
    buf.fill(0);
    for (const e of els) {
      if (e.type === "text") text(e);
      else if (e.type === "circle") circle(e);
      else {
        box(e.x, e.y, e.width, e.height, e.fill);
        if (e.type === "progressbar") box(e.x, e.y, Math.round(e.width * e.percentage / 100), e.height, true);
      }
    }
    const pick = els.find((e) => e.id === selected);
    if (pick) {
      const [x, y, w, h] = bounds(pick);
      for (let i = -2; i < w + 2; i++) if (i & 2) { dot(x + i, y - 2, 2); dot(x + i, y + h + 1, 2); }
      for (let i = -2; i < h + 2; i++) if (i & 2) { dot(x - 2, y + i, 2); dot(x + w + 1, y + i, 2); }
    }
    const img = ctx.createImageData(W, H);
    buf.forEach((v, i) => {
      const c = v === 2 ? PICK : v ? (i < W * 16 ? ORANGE : WHITE) : [0, 0, 0];
      img.data.set([...c, 255], i * 4);
    });
    ctx.putImageData(img, 0, 0);
  }

  // Page state around the canvas
  function showJson() {
    json.textContent = "";
    json.append('{\n  "elements": [\n');
    els.forEach((e, i) => {
      const line = JSON.stringify(e, null, 1).replace(/\n\s*/g, " ");
      let node = line;
      if (e.id === selected) { node = document.createElement("mark"); node.textContent = line; }
      json.append("    ", node, i < els.length - 1 ? ",\n" : "\n");
    });
    json.append("  ]\n}");
  }

  function refresh() {
    draw();
    showJson();
    const e = els.find((x) => x.id === selected);
    const isBar = e?.type === "progressbar", isText = e?.type === "text" && !e.varKey;
    fieldLabel.textContent = isBar ? "Fill %" : "Text";
    field.disabled = !(isBar || isText);
    field.inputMode = isBar ? "numeric" : "text";
    if (document.activeElement !== field) field.value = isBar ? e.percentage : e?.type === "text" ? words(e) : "";
    deleteBtn.disabled = !e;
    undoBtn.disabled = !history.length;
  }

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(els)); } catch {} };
  const remember = () => { history.push(copy(els)); if (history.length > 50) history.shift(); };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const move = (e, x, y) => { e.x = clamp(x, 0, W - 4); e.y = clamp(y, 0, H - 4); };
  const say = (s) => { hint.textContent = s; };
  const NAMES = { text: "text", circle: "circle", rectangle: "box", progressbar: "bar" };
  const label = (e) => (e.type === "text" ? `“${words(e)}”` : `the ${NAMES[e.type]}`);

  function select(id) {
    selected = id;
    editing = null;
    const e = els.find((x) => x.id === id);
    if (e) say(`Selected ${label(e)} at ${e.x}, ${e.y}. Arrow keys move it one pixel.`);
    refresh();
  }

  // Dragging
  const at = (ev) => {
    const r = canvas.getBoundingClientRect();
    return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H];
  };
  const hit = ([px, py]) => [...els].reverse().find((e) => {
    const [x, y, w, h] = bounds(e);
    return px >= x - 2 && px <= x + w + 2 && py >= y - 2 && py <= y + h + 2;
  });

  // Touching an item drags it; touching empty screen still scrolls the page.
  canvas.addEventListener("touchstart", (ev) => {
    if (ev.touches.length === 1 && hit(at(ev.touches[0]))) ev.preventDefault();
  }, { passive: false });

  canvas.addEventListener("pointerdown", (ev) => {
    const p = at(ev), e = hit(p);
    field.blur();
    select(e ? e.id : null);
    if (!e) return;
    drag = { e, dx: p[0] - e.x, dy: p[1] - e.y, moved: false };
    canvas.setPointerCapture(ev.pointerId);
    canvas.classList.add("held");
  });
  canvas.addEventListener("pointermove", (ev) => {
    if (!drag) return;
    const [x, y] = at(ev);
    const nx = Math.round(x - drag.dx), ny = Math.round(y - drag.dy);
    if (nx === drag.e.x && ny === drag.e.y) return;
    if (!drag.moved) { remember(); drag.moved = true; }
    move(drag.e, nx, ny);
    refresh();
  });
  const drop = () => {
    if (!drag) return;
    if (drag.moved) { save(); say(`Moved ${label(drag.e)} to ${drag.e.x}, ${drag.e.y}.`); }
    drag = null;
    canvas.classList.remove("held");
  };
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);

  // Keyboard: N / P pick an item, arrows move it, Delete removes it
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  canvas.addEventListener("keydown", (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const key = ev.key.toLowerCase(), e = els.find((x) => x.id === selected);
    if ((key === "n" || key === "p") && els.length) {
      const i = els.indexOf(e), step = key === "n" ? 1 : -1;
      select(els[e ? (i + step + els.length) % els.length : 0].id);
    } else if (e && ARROWS[ev.key]) {
      const [dx, dy] = ARROWS[ev.key];
      remember();
      move(e, e.x + dx, e.y + dy);
      save();
      select(e.id);
    } else if (e && (ev.key === "Delete" || ev.key === "Backspace")) remove();
    else return;
    ev.preventDefault();
  });

  // Buttons and the value field
  const NEW = {
    text: { type: "text", x: 40, y: 26, content: "New", fontSize: 14 },
    progressbar: { type: "progressbar", x: 24, y: 40, width: 80, height: 8, percentage: 50 },
    circle: { type: "circle", x: 64, y: 38, radius: 10 },
    rectangle: { type: "rectangle", x: 49, y: 28, width: 30, height: 20 },
  };
  document.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
    if (els.length >= 16) return say("That’s 16 items, which is plenty for 128 × 64 pixels. Delete one first.");
    remember();
    let n = 1;
    while (els.some((e) => e.id === b.dataset.add + n)) n++;
    els.push({ id: b.dataset.add + n, ...copy(NEW[b.dataset.add]) });
    save();
    select(b.dataset.add + n);
  }));

  function remove() {
    remember();
    els = els.filter((e) => e.id !== selected);
    save();
    select(null);
    say("Deleted. Undo brings it back.");
  }
  deleteBtn.addEventListener("click", remove);
  undoBtn.addEventListener("click", () => {
    els = history.pop();
    save();
    select(null);
    say("Undone.");
  });
  document.getElementById("reset").addEventListener("click", () => {
    remember();
    els = copy(START);
    save();
    select(null);
    say("Back to the starting screen.");
  });
  field.addEventListener("input", () => {
    const e = els.find((x) => x.id === selected);
    if (!e) return;
    if (editing !== e.id) { remember(); editing = e.id; } // one undo step per edit
    if (e.type === "progressbar") e.percentage = clamp(parseInt(field.value, 10) || 0, 0, 100);
    else e.content = field.value;
    save();
    refresh();
  });
  field.addEventListener("blur", () => { editing = null; refresh(); });

  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) els = saved;
  } catch {}
  refresh();
  let shown = now();
  setInterval(() => { if (now() !== shown) { shown = now(); draw(); } }, 1000);
}

// Contact
{
  const button = document.getElementById("copy");
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("shahenshah.malik@hotmail.com");
      button.textContent = "Copied";
    } catch {
      button.textContent = "Couldn’t copy, select it above";
    }
    setTimeout(() => { button.textContent = "Copy address"; }, 2500);
  });
}
