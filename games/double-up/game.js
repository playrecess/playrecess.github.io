{
const $ = id => document.getElementById(id), board = $("board");
const COL = { 2: "#fff3e4", 4: "#ffe2b0", 8: "#ffc15c", 16: "#ff9a3d", 32: "#ff7043", 64: "#ee4433", 128: "#f27fb0", 256: "#d9539a", 512: "#5cc8c0", 1024: "#2b9fb5", 2048: "#ffd02e" };
let tiles, score, best = 0, won, over;
try { best = +localStorage.getItem("double-best") || 0; } catch {}
for (let i = 0; i < 16; i++) { const d = document.createElement("div"); d.className = "cell"; place(d, i % 4, i >> 2); board.append(d); }

function place(el, x, y) { el.style.setProperty("--x", x); el.style.setProperty("--y", y); }
function paint(t) {
  t.el.textContent = t.v; t.el.style.background = COL[t.v] || "#4a1530";
  t.el.style.color = [64, 1024, 256].includes(t.v) || t.v > 2048 ? "#fff" : "#4a1530";
  t.el.classList.toggle("long", t.v > 999);
}
function put(x, y, v) {
  const t = { x, y, v, el: document.createElement("div") };
  t.el.className = "t new"; place(t.el, x, y); paint(t); board.append(t.el); tiles.push(t);
}
function add() {
  const free = [];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (!at(x, y)) free.push([x, y]);
  const [x, y] = free[Math.random() * free.length | 0];
  put(x, y, Math.random() < .9 ? 2 : 4);
}
const at = (x, y) => tiles.find(t => t.x === x && t.y === y);
function show() { $("score").textContent = score; $("best").textContent = best; }
function say(msg, button) { $("say").textContent = msg; $("go").textContent = button; $("msg").hidden = false; }
function reset() {
  tiles?.forEach(t => t.el.remove()); tiles = []; score = 0; won = over = false; $("msg").hidden = true; add(); add(); show(); save();
}
// The board is saved after every move, so a reload carries on. A damaged save just starts a new game.
function save() {
  const b = Array(16).fill(0); tiles.forEach(t => b[t.y * 4 + t.x] = t.v);
  try { localStorage.setItem("double-board", JSON.stringify({ b, score, won })); } catch {}
}
function load() {
  let s; try { s = JSON.parse(localStorage.getItem("double-board")); } catch {}
  const tile = v => v === 0 || (Number.isInteger(v) && v >= 2 && v <= 131072 && Number.isInteger(Math.log2(v)));
  if (!s || !Array.isArray(s.b) || s.b.length !== 16 || !s.b.every(tile) || !s.b.some(v => v) || !Number.isSafeInteger(s.score) || s.score < 0) return reset();
  tiles = []; score = s.score; won = s.won === true; over = false; best = Math.max(best, score);
  s.b.forEach((v, i) => { if (v) put(i % 4, i >> 2, v); });
  show(); checkStuck();
}
function move(dx, dy) {
  if (!$("msg").hidden) return;
  let moved = false;
  for (let line = 0; line < 4; line++) {
    // tiles in this line, starting from the side we slide towards
    const row = tiles.filter(t => (dx ? t.y : t.x) === line).sort((a, b) => dx ? (b.x - a.x) * dx : (b.y - a.y) * dy);
    let slot = 0, prev = null;
    for (const t of row) {
      const join = prev && prev.v === t.v;
      const s = join ? slot - 1 : slot++, pos = dx + dy > 0 ? 3 - s : s;
      const nx = dx ? pos : line, ny = dx ? line : pos;
      if (nx !== t.x || ny !== t.y) moved = true;
      t.x = nx; t.y = ny; place(t.el, nx, ny);
      if (join) {
        tiles.splice(tiles.indexOf(prev), 1);
        const old = prev.el; setTimeout(() => old.remove(), 110);
        t.v *= 2; score += t.v; paint(t);
        t.el.classList.remove("new", "pop"); void t.el.offsetWidth; t.el.classList.add("pop");
        prev = null;
      } else prev = t;
    }
  }
  if (!moved) return;
  add();
  if (score > best) { best = score; try { localStorage.setItem("double-best", best); } catch {} }
  show();
  if (!won && tiles.some(t => t.v === 2048)) { won = true; say("You made 2048!", "Keep going"); }
  else checkStuck();
  save();
}
function checkStuck() {
  if (tiles.length < 16 || tiles.some(t => { const r = at(t.x + 1, t.y), d = at(t.x, t.y + 1); return (r && r.v === t.v) || (d && d.v === t.v); })) return;
  over = true; say("No moves left", "Try again");
}
const KEY = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
addEventListener("keydown", e => { if (KEY[e.code] && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); move(...KEY[e.code]); } });
let from;
addEventListener("pointerdown", e => { if (e.isPrimary && e.button === 0) from = [e.clientX, e.clientY]; }); // first finger or left button only
addEventListener("pointercancel", e => { if (e.isPrimary) from = null; });
addEventListener("pointerup", e => {
  if (!e.isPrimary || !from) return;
  const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return;
  Math.abs(dx) > Math.abs(dy) ? move(Math.sign(dx), 0) : move(0, Math.sign(dy));
});
$("again").onclick = () => { reset(); $("again").blur(); };
$("go").onclick = () => { if (over) reset(); else { $("msg").hidden = true; checkStuck(); } $("go").blur(); };
load();
}
