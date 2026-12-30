(function () {
const NS = window.NS, $ = id => document.getElementById(id), E = NS.engine, A = NS.audio, KEY = 'nightshift.v1', LEN = 480;
const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
const C = Object.fromEntries(NS.CHANGES.map(c => [c.id, c])), camName = id => NS.CAMS.find(c => c[0] === id)[1];
const fresh = () => ({ v: 1, night: 1, docs: [], caught: {}, seen: {}, nights: {}, flags: {}, set: { bright: 1, mute: false, calm: false, noscare: false, cap: false }, mid: null });
let G = fresh(); try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { G = { ...G, ...s, set: { ...G.set, ...s.set } }; } } catch (e) {}
let S = null, mode = 'menu', sheet = null, msgT = 0, capT = 0, saveT = 0, noise = 0, shown = '', opened = 0, lastPick = {};
NS.speed = 1;
const save = () => { if (S) G.mid = S.over ? null : S; try { localStorage.setItem(KEY, JSON.stringify(G)); return true; } catch (e) { return false; } };
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

// ---------- night plan
function plan(n) {
  const tiers = n === 1 ? [1, 1, 2, 1, 1, 2, 1, 2] : [1, 2, 1, 2, 3, 1, 2, 2, 3, 1];
  if (n === 2 && Math.random() < .5) tiers[8] = 4;
  for (let i = tiers.length - 1; i > 2; i--) { const j = 2 + Math.random() * (i - 1) | 0; [tiers[i], tiers[j]] = [tiers[j], tiers[i]]; }
  // One long stretch where nothing happens at all.
  const q0 = rand(120, 330), q = n === 1 ? 85 : 70, first = n === 1 ? 42 : 28, span = 440 - first - q, gap = span / (tiers.length - 1);
  const p = tiers.map((t, i) => { let at = first + i * gap + (i ? rand(-.3, .3) * gap : 0); if (at > q0) at += q; return { t: at, tier: t }; });
  if (n === 2) p.push({ t: 272, id: 'o_person' });
  return p.sort((a, b) => a.t - b.t);
}
const newShift = n => ({ night: n, t: 0, cam: 'reception', on: [], trust: 5, streak: 0, hold: 0, busy: 0, plan: plan(n), used: [], reports: [], phone: 0, ringT: 0, breach: 0, learn: true, visited: {}, left: {}, amb: 25, wrong: 0, over: false });
const limit = () => S.night === 1 ? 3.5 : 3;
const weight = o => C[o.id].s === 1 ? .5 : o.step >= 2 ? 2 : 1;
const threat = () => S.on.reduce((a, o) => a + weight(o), 0);
const inRoom = r => S.on.filter(o => C[o.id].room === r);

function trySpawn(ev) {
  const ok = c => c.room !== S.cam && !S.used.includes(c.id) && inRoom(c.room).length < 2 && S.t - (S.left[c.room] ?? -9) > 1.5;
  let c;
  if (ev.id) { c = C[ev.id]; if (!ok(c)) return false; }
  else {
    let pool = NS.CHANGES.filter(c => c.tier === ev.tier && c.id !== 'o_person' && ok(c)); if (!pool.length) pool = S.t - ev.t > 12 ? NS.CHANGES.filter(c => c.tier < 3 && ok(c)) : []; if (!pool.length) return false;
    const w = pool.map(c => 1 / (1 + 4 * (G.seen[c.id] || 0))); let r = Math.random() * w.reduce((a, b) => a + b, 0); c = pool[0]; for (let i = 0; i < pool.length; i++) if ((r -= w[i]) <= 0) { c = pool[i]; break; }
  }
  S.used.push(c.id); S.on.push({ id: c.id, at: S.t, watched: 0, step: 0 }); G.seen[c.id] = (G.seen[c.id] || 0) + 1; return true;
}

// ---------- camera
const activeSet = r => new Set(inRoom(r).map(o => o.id));
function look(r, keep) {
  const st = S && S.on.find(o => o.id === 'c_person'); NS.step = st ? st.step : 0; const p = S && S.on.find(o => o.id === 'o_person'); NS.look = !!(p && p.watched > 5);
  E.show(r, S ? activeSet(r) : new Set(), keep); noise = 1; shown = r;
}
function go(r) {
  if (!S || sheet || S.busy > 0 || S.over || S.breached) return; A.click(); if (r === S.cam) { if (E.view.z > 1) unzoom(); return; }
  const was = S.cam; S.left[was] = S.t; const st = S.on.find(o => o.id === 'c_person'); if (was === 'corridor' && st && st.watched > 1.5 && st.step < (G.set.noscare ? 1 : 2)) { st.step++; st.watched = 0; }
  S.cam = r; S.visited[r] = 1; A.stat(); A.room(r); look(r); ui();
  if (r === 'corridor' && st && st.step === 2 && !st.stung) { st.stung = 1; if (!G.set.noscare) A.sting(); }
}
const unzoom = () => { E.view.z = 1; E.retake(); zoomUi(); };
const zoomUi = () => { const z = E.view.z; $('oZ').hidden = z < 1.02; $('oZ').textContent = z.toFixed(1) + 'x RESET'; };

// ---------- reporting
function openSheet(x, y) {
  if (!S || mode !== 'play' || S.learn || S.busy > 0 || S.over || S.breached) { if (S && S.learn && mode === 'play') say('Nothing to report before midnight', 1.6); return; }
  const f = E.toFrame(x, y); sheet = { x, y, f, kind: null }; const m = $('mark').style; m.display = 'block'; m.left = x * 100 + '%'; m.top = y * 100 + '%';
  const phone = S.cam === 'reception' && S.phone === 1 && near(E.boxOf([-.55, 1.1, -.72, .16]), f, 30);
  $('kinds').innerHTML = NS.KINDS.map(k => `<button class="key" data-k="${k[0]}">${k[1]}</button>`).join('') + '<button class="key dark" data-k="x">Cancel</button>' + (phone ? '<button class="key go" data-k="phone">Pick up the phone</button>' : '<button class="key go" data-k="file" disabled>File report</button>');
  $('keys').hidden = true; $('kinds').hidden = false; A.click();
}
function closeSheet() { sheet = null; $('mark').style.display = 'none'; $('kinds').hidden = true; $('keys').hidden = false; }
// How close a tap is to a box, allowing a finger's width.
function near(b, f, px) { const r = E.rect(), w = $('feed').clientWidth || 390, p = px / w * r[2], q = p * E.aspect; return f[0] > b[0] - p && f[0] < b[2] + p && f[1] > b[1] - q && f[1] < b[3] + q; }
const boxes = o => C[o.id].steps ? [C[o.id].steps[o.step]] : C[o.id].t;
function judge(f, kind, cam) {
  let half = null; const list = S.on.filter(o => C[o.id].room === cam);
  for (const o of list) { const c = C[o.id], here = c.any || boxes(o).some(b => near(E.boxOf(b), f, 24)); if (here && c.k.includes(kind)) return { hit: o }; if (here && !c.any) half = o; }
  return { half };
}
function file() {
  const { f, kind } = sheet; const j = judge(f, kind, S.cam); closeSheet(); S.busy = 2.3; S.pending = { id: j.hit ? j.hit.id : null, half: !!j.half, kind, cam: S.cam, t: S.t }; A.file(); say('Filing report', 2.3); ui();
}
function settle() {
  const p = S.pending; S.pending = null; if (!p) return; const o = p.id && S.on.find(o => o.id === p.id);
  if (o) {
    S.on = S.on.filter(q => q !== o); S.reports.push({ ...p, ok: 1 }); S.streak++; if (S.streak % 3 === 0 && S.trust < 5) S.trust++;
    const c = G.caught[o.id] || (G.caught[o.id] = { n: 0, night: S.night, t: p.t }); c.n++; if (o.id === 'o_person') G.flags.reportedHer = (G.flags.reportedHer || 0) + 1;
    A.good(); A.stat(); look(S.cam, true); say('Corrected', 1.5); if (S.breach && threat() < limit()) { S.breach = 0; A.hum(1); }
  } else {
    S.reports.push({ ...p, ok: 0 }); S.streak = 0; A.bad();
    if (p.half) { S.hold = 6; say('That isn’t how it changed. Line held.', 6); } else { S.wrong++; S.trust--; S.hold = 9; say('Nothing matches that report. Line held.', 9); if (S.trust <= 0) return lose('trust'); }
  }
  ui(); save();
}

// ---------- the phone
function answer() {
  closeSheet(); S.phone = 2; G.flags.answered = (G.flags.answered || 0) + 1; A.pick(); mode = 'call'; const L = NS.CALL[S.night]; let i = 0;
  const next = () => { if (mode !== 'call') return; if (i >= L.length) { mode = 'play'; $('msg').textContent = ''; msgT = 0; save(); return; } $('msg').textContent = L[i]; const quote = L[i][0] === '"'; const d = quote ? A.mumble(L[i], 176) : 0; i++; setTimeout(next, Math.max(3200, d * 1000 + 1200) / NS.speed); }; next();
}

// ---------- shift
function tick(dt) {
  if (!S || S.over || S.breached) return;
  if (S.hold > 0) S.hold = Math.max(0, S.hold - dt);
  if (S.busy > 0 && (S.busy -= dt) <= 0) { S.busy = 0; settle(); if (S.over || S.breached) return; }
  if (S.learn) return;
  S.t += dt; for (const o of inRoom(S.cam)) if (E.ready) o.watched += dt;
  while (S.plan.length && S.plan[0].t <= S.t) { if (trySpawn(S.plan[0])) S.plan.shift(); else { if (S.t - S.plan[0].t > 60) S.plan.shift(); else if (S.plan[1] && S.plan[1].t <= S.t) S.plan.push(S.plan.shift()), S.plan.sort((a, b) => a.t - b.t || 0); break; } }
  // She finishes and goes, if nobody says anything.
  const p = S.on.find(o => o.id === 'o_person'); if (p && S.cam !== 'office' && S.t - p.at > 75) { S.on = S.on.filter(o => o !== p); if (p.watched > 1.5) S.letBe = true; }
  if (S.phone === 0 && S.t >= 256) { S.phone = 1; S.ringT = 0; S.rings = 0; }
  if (S.phone === 1 && (S.ringT -= dt) <= 0) { if (S.rings++ >= 9) S.phone = 3; else { S.ringT = 3.1; A.ring(S.cam === 'reception'); } }
  E.ring = S.phone === 1;
  if ((S.amb -= dt) <= 0) { S.amb = rand(18, 46); if (S.phone !== 1 && Math.random() < .62) (p && Math.random() < .5 ? A.type : pick([A.steps, A.steps, A.doorFar, A.pipe]))(); }
  if (threat() >= limit()) { if (!S.breach) { S.breach = 32; A.hum(0); say('The hum has stopped', 3); } S.breach -= dt; if (S.breach <= 0) return lose('in'); }
  if (S.t >= LEN) return finish();
  if ((saveT += dt) > 2) { saveT = 0; save(); }
}
function lose(why) {
  closeSheet(); S.breached = why; S.over = true; G.mid = null; G.flags['lost_' + why] = (G.flags['lost_' + why] || 0) + 1; save(); A.hum(0);
  const n = S.night, end = () => { if (!S || !S.breached) return; mode = 'menu'; const d = NS.LOSE[why]; S = null; pane(`<h2>${d.title}</h2><p>${d.body}</p><div class="list"><button class="key go" data-a="night" data-n="${n}">Start night ${n} again</button><button class="key dark" data-a="menu">Main menu</button></div>`, true); };
  if (why === 'trust') return setTimeout(end, 1800);
  mode = 'end'; A.breach(); E.show('booth', new Set()); shown = 'booth'; A.room('booth'); noise = 1; $('oN').textContent = 'CAM 8 BOOTH'; $('msg').textContent = ''; setTimeout(() => { if (!G.set.noscare) A.sting(); }, 6600); setTimeout(() => { noise = 1; A.stat(.8); }, 8200); setTimeout(end, 8700);
}
function finish() {
  closeSheet(); S.over = true; const n = S.night, ok = S.reports.filter(r => r.ok), left = S.on.slice(), rec = { ok: ok.length, wrong: S.reports.length - ok.length, missed: left.length, trust: S.trust };
  G.nights[n] = rec; if (S.letBe) G.flags.letBe = (G.flags.letBe || 0) + 1; G.night = Math.max(G.night, n + 1);
  const rows = S.reports.map(r => `<tr><td>${time(r.t).replace(' AM', '')}</td><td>${camName(r.cam)}</td><td>${NS.KINDS.find(k => k[0] === r.kind)[1]}</td><td>${r.ok ? 'Corrected' : 'No match'}</td></tr>`).join('');
  const miss = {}; left.forEach(o => miss[camName(C[o.id].room)] = (miss[camName(C[o.id].room)] || 0) + 1);
  const html = `<div class="doc"><h3>Shift report, night ${n}</h3>${rows ? `<table>${rows}</table>` : 'No reports filed.'}\n${left.length ? 'Still open at 6:00: ' + Object.entries(miss).map(([k, v]) => `${v} in ${k}`).join(', ') + '.' : 'Nothing left open at 6:00.'}\nTrust: ${S.trust} of 5\n\n<small>All corrections made to reference photographs, 4th floor, taken 15 Nov 1991, 9:40 AM.</small></div>`;
  const docs = ['tape' + n]; if (S.letBe) docs.push('slip'); docs.forEach(d => G.docs.includes(d) || G.docs.push(d)); S = null; G.mid = null; mode = 'menu'; save(); A.stat(.6);
  pane(`<h2>6:00 AM</h2>${html}<button class="key go" style="width:100%" id="nx">Open the desk drawer</button>`, true); $('nx').onclick = () => read(docs, () => menu());
}
const time = t => { const m = Math.min(360, Math.floor(t / LEN * 360)), h = Math.floor(m / 60); return `${h || 12}:${String(m % 60).padStart(2, '0')} AM`; };

// ---------- screens
function pane(html, solid, id = '') { const o = $('ov'); o.className = 'show' + (solid ? ' solid' : '') + (id ? ' ' + id : ''); $('app').className = S ? '' : 'idle'; o.innerHTML = `<div class="pane" id="${id}">${html}</div>`; o.scrollTop = 0; }
const hide = () => { $('ov').className = ''; $('ov').innerHTML = ''; A.tape(false); };
function menu() {
  mode = 'menu'; E.ring = false; if (shown !== 'reception' || S) { const k = S; S = null; look('reception'); S = k; } E.clock = 3.2; A.hum(1);
  const n = Math.min(G.night, NS.BUILT), m = G.mid, done = G.night > NS.BUILT, tot = NS.CHANGES.length, got = Object.keys(G.caught).length;
  pane(`<h1>Night Shift</h1><p>${done ? 'You have worked both nights. Nights 3 to 7, endless and hard mode are still to come.' : 'Learn the rooms. Notice what changes. Best with headphones.'}</p><div class="list">
  ${m ? `<button class="key go" data-a="cont">Continue night ${m.night}, ${m.learn ? '11:52 PM' : time(m.t)}</button>` : ''}
  <div class="row">${Array.from({ length: Math.min(NS.BUILT, G.night) }, (_, i) => `<button class="key ${!m && i + 1 === n ? 'go' : ''}" data-a="night" data-n="${i + 1}">${G.nights[i + 1] ? 'Replay night' : 'Start night'} ${i + 1}</button>`).join('')}</div>
  <div class="row"><button class="key dark" data-a="log">Log ${got}/${tot}</button><button class="key dark" data-a="docs">Drawer</button><button class="key dark" data-a="set">Settings</button></div></div>`, false, 'menu');
}
function read(ids, then) {
  const id = ids[0]; if (!id) return then(); const d = NS.DOCS[id]; if (!G.docs.includes(id)) { G.docs.push(id); save(); } const tp = d.kind === 'tape', ps = d.body.split('\n\n');
  pane(`<div class="doc ${d.kind}">${tp ? '<div class="reel"><i></i><i></i></div>' : ''}<h3>${d.title}</h3>${tp ? ps.map(p => `<p>${esc(p)}</p>`).join('') : esc(d.body)}</div><button class="key" style="width:100%" id="nx">${tp ? 'Stop the tape' : 'Put it down'}</button>`, true);
  let live = true, tm; $('nx').onclick = () => { live = false; clearTimeout(tm); A.click(); A.tape(false); read(ids.slice(1), then); };
  if (tp) { A.start(); A.tape(true); const el = [...document.querySelectorAll('.doc p')]; let i = 0; const nx = () => { if (!live || i >= el.length || !el[i].isConnected) return; el[i].classList.add('on'); const t = A.mumble(ps[i]) || ps[i].length * .06; i++; tm = setTimeout(nx, t * 1000 + 900); }; tm = setTimeout(nx, 700); $('nx').previousElementSibling.onclick = () => el.forEach(e => e.classList.add('on')); }
}
function begin(n) { S = null; G.mid = null; A.start(); read(n === 1 ? ['handover', 'rules'] : ['memo2'], () => { S = newShift(n); save(); play(); }); }
function play() { hide(); $('app').className = ''; mode = 'play'; sheet = null; closeSheet(); S.visited[S.cam] = 1; A.room(S.cam); A.hum(S.breach ? 0 : 1); look(S.cam); ui(); if (S.busy > 0) say('Filing report', S.busy); else if (S.hold > 0) say('Line held', S.hold); }
function pause() { if (mode !== 'play' || !S || S.over) return; closeSheet(); mode = 'pause'; save(); A.pause(true); pane(`<h2>Paused</h2><div class="list"><button class="key go" data-a="resume">Back to the cameras</button><button class="key" data-a="rules">Booth rules</button><button class="key" data-a="set">Settings</button><button class="key dark" data-a="quit">Save and leave</button></div>`); }
function settings() {
  const s = G.set, back = mode; pane(`<h2>Settings</h2>
  <label class="set" for="sB">Brightness<input id="sB" type="range" min=".7" max="1.9" step=".05" value="${s.bright}"></label>
  ${[['mute', 'Mute all sound', ''], ['cap', 'Captions for sounds', 'Names each sound on screen'], ['calm', 'Reduce flashing', 'Softens static and flicker'], ['noscare', 'No jump scares', 'Nothing sudden, in sound or picture']].map(([k, a, b]) => `<label class="set" for="s_${k}"><span>${a}<small>${b}</small></span><input type="checkbox" id="s_${k}" ${s[k] ? 'checked' : ''}></label>`).join('')}
  <p></p><button class="key go" style="width:100%" id="nx">Done</button>`, true); 
  $('sB').oninput = e => { s.bright = +e.target.value; apply(); }; ['mute', 'cap', 'calm', 'noscare'].forEach(k => $('s_' + k).onchange = e => { s[k] = e.target.checked; apply(); });
  $('nx').onclick = () => { save(); A.click(); back === 'pause' ? (mode = 'play', pause()) : menu(); };
}
const apply = () => { const s = G.set; E.bright = s.bright; E.calm = s.calm; A.mute(s.mute); save(); };
function log() { pane(`<h2>Changes caught</h2><p>${Object.keys(G.caught).length} of ${NS.CHANGES.length}</p>${NS.CAMS.map(([r, nm]) => NS.CHANGES.filter(c => c.room === r).map(c => { const g = G.caught[c.id]; return g ? `<div class="log">${c.log}<small>${nm}, first caught night ${g.night} at ${time(g.t)}. Caught ${g.n === 1 ? 'once' : g.n + ' times'}.</small></div>` : `<div class="log no">Not caught yet<small>${nm}</small></div>`; }).join('')).join('')}<p></p><button class="key" style="width:100%" data-a="menu">Back</button>`, true); }
function drawer() { pane(`<h2>Desk drawer</h2>${G.docs.length ? `<div class="list">${G.docs.map(d => `<button class="key" data-a="doc" data-d="${d}">${NS.DOCS[d].title}</button>`).join('')}</div>` : '<p>Empty, except for a blue pen.</p>'}<p></p><button class="key dark" style="width:100%" data-a="menu">Back</button>`, true); }
$('ov').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; A.start(); A.click();
  if (a === 'cont') { S = G.mid; play(); } else if (a === 'night') { const n = +b.dataset.n; if (G.mid && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'This drops your saved shift. Tap again'; return; } begin(n); } else if (a === 'log') log(); else if (a === 'docs') drawer(); else if (a === 'doc') read([b.dataset.d], drawer); else if (a === 'set') settings(); else if (a === 'menu') menu(); else if (a === 'resume') { A.pause(false); hide(); mode = 'play'; ui(); } else if (a === 'rules') { read(['rules'], () => { mode = 'play'; pause(); }); } else if (a === 'quit') { save(); G.mid = S; A.pause(false); S = null; menu(); } };

// ---------- interface
const say = (t, s) => { $('msg').textContent = t; msgT = s; };
A.cap = t => { if (G.set.cap && S && mode === 'play') { $('capt').textContent = t; capT = 3; } };
function ui() {
  if (!S) return; $('nn').textContent = 'Night ' + S.night; $('trust').innerHTML = 'Trust ' + [1, 2, 3, 4, 5].map(i => `<i class="${i > S.trust ? 'off' : ''}"></i>`).join('');
  const all = NS.CAMS.every(c => S.visited[c[0]]);
  $('keys').innerHTML = NS.CAMS.map((c, i) => `<button class="key cam ${c[0] === S.cam ? 'on' : ''}" data-c="${c[0]}"><span>${i + 1}</span>${c[1]}</button>`).join('') + (S.learn ? `<button class="key go" id="start" ${all ? '' : 'disabled'}>${all ? 'Start the shift' : 'Look at every camera first'}</button><div id="hint">Take your time. Nothing changes before midnight, and this is how the rooms should look.</div>` : S.night === 1 && S.t < 60 ? '<div id="hint">See something wrong? Tap it. Pinch to zoom in.</div>' : '');
  $('oN').textContent = `CAM ${NS.CAMS.findIndex(c => c[0] === S.cam) + 1} ${camName(S.cam).toUpperCase()}`; zoomUi();
}
$('keys').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'start') { S.learn = false; A.click(); say('12:00 AM', 2); ui(); save(); } else go(b.dataset.c); };
$('kinds').onclick = e => { const b = e.target.closest('button'); if (!b || !sheet) return; const k = b.dataset.k; if (k === 'x') { A.click(); closeSheet(); } else if (k === 'phone') answer(); else if (k === 'file') { if (sheet.kind) file(); } else { A.click(); sheet.kind = k; document.querySelectorAll('#kinds .key').forEach(q => q.classList.toggle('on', q === b)); const f = document.querySelector('#kinds [data-k=file]'); if (f) f.disabled = false; } };
$('bP').onclick = pause; $('oZ').onclick = e => { e.stopPropagation(); unzoom(); };
addEventListener('keydown', e => { if (e.repeat || !S || mode !== 'play') return; if (sheet) { if (e.key === 'Escape') closeSheet(); else if (e.key === 'Enter' && sheet.kind && document.activeElement?.dataset?.k !== 'x') { e.preventDefault(); file(); } return; } const i = +e.key; if (i >= 1 && i <= NS.CAMS.length) go(NS.CAMS[i - 1][0]); if (e.key === 'Escape') pause(); });

// ---------- tap, drag, pinch
const fd = $('feed'), P = new Map(); let g0 = null, moved = false;
const pos = e => { const r = fd.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
fd.addEventListener('pointerdown', e => { if (e.target.id === 'oZ') return; try { fd.setPointerCapture(e.pointerId); } catch (x) {} P.set(e.pointerId, pos(e)); if (P.size === 1) moved = false; start(); });
function start() { const p = [...P.values()]; g0 = { p, v: { ...E.view }, r: E.rect() }; if (p.length > 1) moved = true; }
fd.addEventListener('pointermove', e => { if (!P.has(e.pointerId) || !g0) return; P.set(e.pointerId, pos(e)); const p = [...P.values()], w = fd.clientWidth; if (sheet || mode !== 'play') return;
  if (p.length === 1) { const dx = p[0][0] - g0.p[0][0], dy = p[0][1] - g0.p[0][1]; if (!moved && Math.hypot(dx, dy) * w > 10) moved = true; if (moved && E.view.z > 1) { E.view.cx = g0.v.cx - dx / g0.v.z; E.view.cy = g0.v.cy + dy / g0.v.z; E.rect(); } }
  else if (g0.p.length > 1) { const d = q => Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]), c = q => [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], a = c(g0.p), b = c(p), z = Math.min(4, Math.max(1, g0.v.z * d(p) / Math.max(.02, d(g0.p)))); const fx = g0.r[0] + a[0] * g0.r[2], fy = g0.r[1] + (1 - a[1]) * g0.r[3]; E.view.z = z; E.view.cx = fx - (b[0] - .5) / z; E.view.cy = fy - (.5 - b[1]) / z; E.rect(); zoomUi(); } });
const up = e => { if (!P.has(e.pointerId)) return; const p = P.get(e.pointerId); P.delete(e.pointerId); if (P.size) return start(); if (e.type === 'pointerup' && !moved) { if (sheet) { const k = sheet.kind; closeSheet(); if (k === null) openSheet(p[0], p[1]); } else openSheet(p[0], p[1]); } else if (moved && (E.view.z > 1 || g0.v.z > 1)) { E.retake(); zoomUi(); } g0 = null; };
fd.addEventListener('pointerup', up); fd.addEventListener('pointercancel', up);
let wh; fd.addEventListener('wheel', e => { e.preventDefault(); if (mode !== 'play' || sheet) return; const p = pos(e), r = E.rect(), fx = r[0] + p[0] * r[2], fy = r[1] + (1 - p[1]) * r[3], z = Math.min(4, Math.max(1, E.view.z * Math.exp(-e.deltaY * .002))); E.view.z = z; E.view.cx = fx - (p[0] - .5) / z; E.view.cy = fy - (.5 - p[1]) / z; zoomUi(); clearTimeout(wh); wh = setTimeout(() => E.retake(), 160); }, { passive: false });
for (const t of ['gesturestart', 'touchmove']) document.addEventListener(t, e => { if (!e.target.closest?.('#ov,#desk')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (S && mode === 'play' && !S.over) pause(); else save(); A.pause(true); } else if (mode !== 'pause') A.pause(false); });
addEventListener('pagehide', () => { if (!S) { const m = G.mid; if (m) { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} } } else save(); });

// ---------- loop
let last = 0, acc = 0, avg = 16, flick = 0, dim = 1;
function frame(now) {
  requestAnimationFrame(frame); const raw = now - last; last = now; const dt = Math.min(.1, raw / 1000); avg += (Math.min(raw, 100) - avg) * .06;
  if (mode === 'play' || mode === 'call') { let k = dt * NS.speed; while (k > 0 && S) { tick(Math.min(k, .1)); k -= .1; } }
  if (msgT > 0 && mode === 'play' && (msgT -= dt) <= 0) $('msg').textContent = ''; if (capT > 0 && (capT -= dt) <= 0) $('capt').textContent = '';
  if (document.hidden) return; if (mode === 'menu' && $('ov').classList.contains('solid')) return;
  E.step(E.n < E.MIN ? (avg < 20 ? 4 : avg < 34 ? 2 : 1) : avg < 20 ? 2 : 1);
  if ((acc += dt) < 1 / 31) return; const d = acc; acc = 0;
  noise = Math.max(0, noise - d * 3.2); const hold = S && (S.hold > 0 || S.busy > 0), low = S && S.breach > 0;
  E.noise = Math.max(noise * noise, hold ? .3 : 0, low ? .1 : .0);
  if (!G.set.calm) { if (flick > 0) flick -= d; else if (Math.random() < d / 38) flick = rand(.08, .3); } const want = (low ? .5 : 1) * (mode === 'end' ? 1.1 : 1); dim += (want - dim) * Math.min(1, d * 2); E.dim = dim * (flick > 0 ? .72 : 1);
  if (S && !S.over) { const t = S.learn ? 0 : S.t; E.clock = S.learn ? 11.8667 : t / LEN * 6; const ss = String(Math.floor(t * 45 % 60)).padStart(2, '0'); $('oT').textContent = S.learn ? 'SAT 07 NOV 1998'.replace(/.*/, S.night === 1 ? 'SAT 07 NOV 1998' : NS.DATES[S.night - 1]) + '  11:52 PM' : `${NS.DATES[S.night]}  ${time(t).replace(' AM', ':' + ss)}`; }
  else if (!S) { $('oT').textContent = ''; $('oN').textContent = ''; }
  E.draw(d);
}
NS.game = { get S() { return S; }, get G() { return G; }, get mode() { return mode; }, go, look, judge, trySpawn, boxes, C, save };
$('c').addEventListener('webglcontextrestored', () => look(shown || 'reception'));
try { E.init($('c')); apply(); $('load').remove(); menu(); requestAnimationFrame(t => { last = t; frame(t); }); }
catch (e) { $('load').textContent = 'This browser could not start the 3D cameras. Update it, or try another browser.'; console.error(e); }
})();
