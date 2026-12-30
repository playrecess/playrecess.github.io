{
const c = document.getElementById("c"), x = c.getContext("2d");
x.scale(2, 2);
const W = 720, H = 560, R = 8, PY = 520, PW = 112, COLS = 10, BW = 64, BH = 24;
const COL = ["#ff5b3d", "#ff9f2e", "#ffd02e", "#45c98a", "#3fb6e8", "#f27fb0"];
let bricks, balls, drops, bits, px = W / 2, lives, score, level, state = "start", best = 0, overAt = 0;
const keys = {};
try { best = +localStorage.getItem("brick-best") || 0; } catch {}

const speed = () => Math.min(560, 340 + level * 25);
const newBall = () => ({ x: px, y: PY - R, vx: 0, vy: 0, stuck: true });
function build() {
  bricks = []; drops = []; bits = [];
  const rows = Math.min(8, 3 + level);
  for (let r = 0; r < rows; r++) for (let k = 0; k < COLS; k++) {
    if (level % 3 === 2 && (r + k) % 4 === 0) continue;       // gaps
    if (level % 3 === 0 && Math.abs(k - 4.5) < r * .5 - .5) continue; // valley
    bricks.push({ x: 40 + k * BW, y: 64 + r * BH, col: COL[r % 6], hits: r === 0 && level > 1 ? 2 : 1 });
  }
  balls = [newBall()];
}
function start() { lives = 3; score = 0; level = 1; build(); state = "play"; }
function launch() {
  if (state === "over" && performance.now() - overAt < 600) return; // so a late tap does not skip the score
  if (state !== "play") return start();
  balls.filter(b => b.stuck).forEach(b => { const a = (Math.random() - .5) * .8; b.stuck = false; b.vx = Math.sin(a) * speed(); b.vy = -Math.cos(a) * speed(); });
}
function hit(b) {
  for (const k of bricks) {
    const nx = Math.max(k.x, Math.min(b.x, k.x + BW)), ny = Math.max(k.y, Math.min(b.y, k.y + BH));
    const dx = b.x - nx, dy = b.y - ny;
    if (dx * dx + dy * dy >= R * R) continue;
    if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.abs(b.vx) * Math.sign(dx); else b.vy = Math.abs(b.vy) * (Math.sign(dy) || -Math.sign(b.vy));
    if (--k.hits === 0) {
      bricks.splice(bricks.indexOf(k), 1); score += 10 * level;
      if (score > best) { best = score; try { localStorage.setItem("brick-best", best); } catch {} } // now, in case the player leaves mid-game
      for (let i = 0; i < 7; i++) bits.push({ x: k.x + BW / 2, y: k.y + BH / 2, vx: (Math.random() - .5) * 300, vy: (Math.random() - .7) * 260, t: .6, col: k.col });
      if (Math.random() < .1) drops.push({ x: k.x + BW / 2, y: k.y });
    }
    return;
  }
}
function step(dt) {
  if (keys.ArrowLeft || keys.KeyA) px -= 620 * dt;
  if (keys.ArrowRight || keys.KeyD) px += 620 * dt;
  px = Math.max(PW / 2, Math.min(W - PW / 2, px));
  for (const b of balls) {
    if (b.stuck) { b.x = px; continue; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); }
    if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); }
    if (b.y < R + 40) { b.y = R + 40; b.vy = Math.abs(b.vy); }
    if (b.vy > 0 && b.y > PY - R && b.y < PY + 14 && Math.abs(b.x - px) < PW / 2 + R) {
      const a = (b.x - px) / (PW / 2) * 1.05;
      b.vx = Math.sin(a) * speed(); b.vy = -Math.cos(a) * speed(); b.y = PY - R;
    }
    hit(b);
  }
  balls = balls.filter(b => b.y < H + 20);
  for (const d of drops) {
    d.y += 150 * dt;
    if (d.y > PY - 8 && d.y < PY + 16 && Math.abs(d.x - px) < PW / 2 + 10) { d.y = 9999; balls.push({ x: px, y: PY - R, vx: speed() * .5, vy: -speed() * .866 }); }
  }
  drops = drops.filter(d => d.y < H + 20);
  if (!bricks.length) { level++; build(); }
  else if (!balls.length) {
    if (--lives > 0) { balls = [newBall()]; drops = []; }
    else { state = "over"; overAt = performance.now(); }
  }
}
function text(s, px, y, size, align = "center", col = "#fff") {
  x.fillStyle = col; x.font = `900 ${size}px "Arial Black",Arial,sans-serif`; x.textAlign = align; x.fillText(s, px, y);
}
const ball = (bx, by, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(bx, by, r, 0, 7); x.fill(); x.fillStyle = "#fff9"; x.beginPath(); x.arc(bx - r * .3, by - r * .3, r * .3, 0, 7); x.fill(); };
function draw() {
  x.fillStyle = "#0f5257"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#12636a"; for (let i = 0; i < 6; i++) x.fillRect(i * 120, 40, 60, H);
  x.fillStyle = "#082b2f"; x.fillRect(0, 0, W, 40);
  bricks.forEach(k => {
    x.fillStyle = k.hits > 1 ? "#dfe8ea" : k.col; x.fillRect(k.x + 2, k.y + 2, BW - 4, BH - 4);
    x.fillStyle = "#fff5"; x.fillRect(k.x + 2, k.y + 2, BW - 4, 4);
    x.fillStyle = "#0003"; x.fillRect(k.x + 2, k.y + BH - 6, BW - 4, 4);
  });
  bits.forEach(b => { x.globalAlpha = Math.max(0, b.t / .6); x.fillStyle = b.col; x.fillRect(b.x, b.y, 8, 8); }); x.globalAlpha = 1;
  drops.forEach(d => ball(d.x, d.y, 11, "#ffd02e"));
  x.fillStyle = "#ff5b3d"; x.fillRect(px - PW / 2 + 8, PY, PW - 16, 16); x.beginPath(); x.arc(px - PW / 2 + 8, PY + 8, 8, 0, 7); x.arc(px + PW / 2 - 8, PY + 8, 8, 0, 7); x.fill();
  x.fillStyle = "#fff"; x.fillRect(px - 26, PY, 52, 16);
  balls.forEach(b => ball(b.x, b.y, R, "#fff4d6"));
  text(`Score ${score || 0}`, 16, 30, 26, "left"); text(`Level ${level || 1}`, W / 2, 30, 26); text(`Lives ${lives}`, W - 16, 30, 26, "right");
  if (state === "play" && balls.some(b => b.stuck)) text("Tap, click or press Space to launch", W / 2, 430, 28);
  if (state !== "play") {
    x.fillStyle = "#082b2fd9"; x.fillRect(0, 190, W, 170);
    text(state === "over" ? "Game over" : "Brick Bash", W / 2, 255, 46);
    text(state === "over" ? `Score ${score}   Best ${best}` : "Clear every brick", W / 2, 294, 26, "center", "#ffd02e");
    text("Tap, click or press Space to play", W / 2, 334, 28);
  }
}
let last = 0;
function frame(t) {
  const dt = Math.min(.12, (t - last) / 1000); last = t;
  const n = Math.max(6, Math.ceil(dt / .0055)); // small steps so fast balls can't skip bricks
  for (let i = 0; i < n && state === "play"; i++) step(dt / n);
  bits.forEach(b => { b.t -= dt; b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }); bits = bits.filter(b => b.t > 0);
  draw(); requestAnimationFrame(frame);
}
function aim(e) { if (!e.isPrimary) return; const r = c.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H); px = (e.clientX - r.left - (r.width - W * s) / 2) / s; }
addEventListener("pointermove", aim);
document.documentElement.addEventListener("pointerleave", aim);
addEventListener("pointerdown", e => { aim(e); if (e.isPrimary && e.button === 0) launch(); });
addEventListener("keydown", e => {
  if (/^(Space|Arrow)/.test(e.code)) e.preventDefault();
  if (e.metaKey || e.ctrlKey) return;
  keys[e.code] = true; if ((e.code === "Space" || e.code === "Enter") && !e.repeat) launch();
});
addEventListener("keyup", e => keys[e.code] = false);
addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
lives = 3; score = 0; level = 1; build(); requestAnimationFrame(frame);
}
