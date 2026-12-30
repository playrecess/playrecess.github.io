{
const c = document.getElementById("c"), x = c.getContext("2d");
x.scale(2, 2);
const W = 480, H = 640, FH = 34, GROUND = 560;
let floors, scraps, mover, state = "start", cam = 0, best = 0, streak = 0, flash = 0, startedAt = 0, overAt = 0;
try { best = +localStorage.getItem("stack-best") || 0; } catch {}
const colour = (i, l) => `hsl(${(12 + i * 9) % 360} 85% ${l}%)`;
const score = () => floors.length - 1;
const top = () => floors[floors.length - 1];

function reset() {
  floors = [{ x: 130, w: 220 }]; scraps = []; streak = 0; cam = 0; spawn();
}
function spawn() {
  const w = top().w, left = floors.length % 2;
  mover = { x: left ? 0 : W - w, w, dir: left ? 1 : -1, speed: Math.min(560, 210 + floors.length * 8) };
}
function drop() {
  if (state !== "play") { if (state === "over" && performance.now() - overAt < 500) return; reset(); state = "play"; startedAt = performance.now(); return; }
  if (performance.now() - startedAt < 300) return; // second tap of a double tap
  const under = top(), i = floors.length;
  let l = Math.max(mover.x, under.x), r = Math.min(mover.x + mover.w, under.x + under.w);
  const perfect = Math.abs(mover.x - under.x) < 7;
  if (!perfect && r - l <= 0) {
    scraps.push({ x: mover.x, w: mover.w, i, y: 0, v: 0, dir: mover.dir });
    state = "over"; overAt = performance.now(); mover = null;
    return;
  }
  if (perfect) {          // perfect drop
    streak++; l = under.x; r = under.x + under.w; flash = .3;
    if (streak >= 3) { l = Math.max(20, l - 6); r = Math.min(W - 20, r + 6); }
  } else {
    streak = 0;
    const over = mover.x < under.x;
    scraps.push({ x: over ? mover.x : r, w: mover.w - (r - l), i, y: 0, v: 0, dir: over ? -1 : 1 });
  }
  floors.push({ x: l, w: r - l }); spawn();
  if (score() > best) { best = score(); try { localStorage.setItem("stack-best", best); } catch {} } // now, in case the player leaves mid-game
}
function floor(px, w, y, i) {
  x.fillStyle = colour(i, 58); x.fillRect(px, y, w, FH);
  x.fillStyle = colour(i, 72); x.fillRect(px, y, w, 5);
  x.fillStyle = colour(i, 44); x.fillRect(px + w * .8, y + 5, w * .2, FH - 5);
  x.fillStyle = "#fff3b8";
  for (let k = px + 9; k + 9 < px + w - 4; k += 20) x.fillRect(k, y + 13, 9, 12);
}
function text(s, y, size, col = "#fff") {
  x.fillStyle = col; x.font = `900 ${size}px "Arial Black",Arial,sans-serif`; x.textAlign = "center"; x.fillText(s, W / 2, y);
}
function draw() {
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1b2a6b"); g.addColorStop(1, "#ff8f6b");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "#ffe3a3"; x.beginPath(); x.arc(370, 150 + cam * .05, 44, 0, 7); x.fill();
  [["#b0607f", .15, 230], ["#6d3f78", .3, 150]].forEach(([col, p, h], n) => {
    x.fillStyle = col;
    for (let i = 0; i < 9; i++) { const t = h * (.5 + ((i * 37 + n * 23) % 50) / 80); x.fillRect(i * 58 - n * 20, H - t + cam * p, 50, t); }
  });
  x.fillStyle = "#2b1d4f"; x.fillRect(0, GROUND + FH + cam, W, H);
  const y = i => GROUND - i * FH + cam;
  floors.forEach((f, i) => { if (y(i) < H) floor(f.x, f.w, y(i), i); });
  scraps.forEach(s => floor(s.x, s.w, y(s.i) + s.y, s.i));
  if (mover && state === "play") floor(mover.x, mover.w, y(floors.length), floors.length);
  if (flash > 0 && state === "play") { const f = top(); x.strokeStyle = `rgba(255,255,255,${flash * 3})`; x.lineWidth = 5; x.strokeRect(f.x - 4, y(floors.length - 1) - 4, f.w + 8, FH + 8); }
  if (state === "start") { text("Skyline Stack", 200, 42); text("Tap, click or press Space", 245, 20); }
  else text(score(), 90, 62);
  if (state === "play" && streak > 1) text(`${streak} perfect in a row`, 122, 18, "#ffe37a");
  if (state === "over") { text("Tower down!", 220, 42); text(`Best: ${best}`, 262, 24, "#ffe37a"); text("Tap, click or press Space to retry", 300, 19); }
}
let last = 0;
function frame(t) {
  const dt = Math.min(.12, (t - last) / 1000); last = t;
  flash = Math.max(0, flash - dt);
  if (mover && state === "play") {
    mover.x += mover.dir * mover.speed * dt;
    if (mover.x < -mover.w * .6) mover.dir = 1;
    if (mover.x > W - mover.w * .4) mover.dir = -1;
  }
  scraps.forEach(s => { s.v += 1400 * dt; s.y += s.v * dt; s.x += s.dir * 60 * dt; });
  scraps = scraps.filter(s => s.y < H * 1.5);
  cam += (Math.max(0, (floors.length - 7) * FH) - cam) * Math.min(1, dt * 7);
  draw(); requestAnimationFrame(frame);
}
addEventListener("pointerdown", e => { if (e.isPrimary && e.button === 0) drop(); }); // ignore second fingers and right clicks
addEventListener("keydown", e => { if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); if (!e.repeat) drop(); } });
reset(); requestAnimationFrame(frame);
}
