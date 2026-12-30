// Every room is rebuilt from scratch for the changes that are active in it.
(function () {
const NS = window.NS, T = THREE;
const UB = new T.BoxGeometry(1, 1, 1), UP = new T.PlaneGeometry(1, 1), US = new T.SphereGeometry(1, 20, 14);
const gc = {}, mc = {}, tc = {};
const cyl = (a, b, h, n = 20) => gc['c' + [a, b, h, n]] || (gc['c' + [a, b, h, n]] = new T.CylinderGeometry(a, b, h, n));
const cap = (r, l) => gc['p' + [r, l]] || (gc['p' + [r, l]] = new T.CapsuleGeometry(r, l, 5, 12));
const mat = (c, r = .85, o = {}) => { const k = c + '|' + r + JSON.stringify(o); return mc[k] || (mc[k] = new T.MeshStandardMaterial({ color: c, roughness: r, ...o })); };
const glow = (c, i) => mc['g' + c + i] || (mc['g' + c + i] = new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) }));
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (key, w, h, f) => { if (tc[key]) return tc[key]; const t = new T.CanvasTexture(canvas(w, h, f)); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return tc[key] = t; };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const speck = (c, w, h, base, amt, n, s = 1) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = rnd() > .5 ? 255 : 0; c.fillStyle = `rgba(${v},${v},${v},${rnd() * amt})`; c.fillRect(rnd() * w, rnd() * h, s + rnd() * s, s + rnd() * s); } };
const SURF = {
  carpet: [1.2, (c, w, h) => { speck(c, w, h, '#5b6468', .22, 9000, 1.5); c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1.5; c.strokeRect(0, 0, w, h); }, .97, .13],
  lino: [1.2, (c, w, h) => { speck(c, w, h, '#8f8d80', .1, 5000, 1); c.fillStyle = 'rgba(0,0,0,.10)'; c.fillRect(0, 0, w / 2, h / 2); c.fillRect(w / 2, h / 2, w / 2, h / 2); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.strokeRect(0, 0, w / 2, h / 2); c.strokeRect(w / 2, h / 2, w / 2, h / 2); }, .55, .25],
  paint: [3, (c, w, h) => { speck(c, w, h, '#b7b3a2', .05, 6000, 2); for (let i = 0; i < 14; i++) { const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 70, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(60,50,30,.05)'); g.addColorStop(1, 'rgba(60,50,30,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } }, .93, .45],
  ceil: [.6, (c, w, h) => { speck(c, w, h, '#c3c1b4', .28, 1600, 1.5); c.strokeStyle = '#77756a'; c.lineWidth = 7; c.strokeRect(0, 0, w, h); }, .95, .5],
};
const surf = (kind, w, h) => { const k = 's' + [kind, w, h]; if (mc[k]) return mc[k]; const [m, f, r, avg] = SURF[kind]; const base = tex('S' + kind, 256, 256, f), t = base.clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / m, h / m); t.needsUpdate = true; const x = new T.MeshStandardMaterial({ map: t, roughness: r }); x.userData.k = avg; return mc[k] = x; };
const picture = (key, w, h, f, rough = .7) => { const k = 'pic' + key; return mc[k] || (mc[k] = Object.assign(new T.MeshStandardMaterial({ map: tex(key, w, h, f), roughness: rough }), { userData: { k: .3 } })); };

let g; // current room
const add = (m, x, y, z, p) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (p || g.root).add(m); return m; };
const box = (w, h, d, m, x, y, z, p) => { const o = new T.Mesh(UB, m); o.scale.set(w, h, d); return add(o, x, y + h / 2, z, p); };
const tube = (a, b, h, m, x, y, z, p, n) => add(new T.Mesh(cyl(a, b, h, n), m), x, y + h / 2, z, p);
const ball = (rx, ry, rz, m, x, y, z, p) => { const o = add(new T.Mesh(US, m), x, y, z, p); o.scale.set(rx, ry, rz); return o; };
const plane = (w, h, m, x, y, z, rx = 0, ry = 0, p) => { const o = new T.Mesh(UP, m); o.scale.set(w, h, 1); o.rotation.set(rx, ry, 0, 'YXZ'); o.receiveShadow = true; o.position.set(x, y, z); (p || g.root).add(o); return o; };
const grp = (x, y, z, ry = 0, p) => { const o = new T.Group(); o.position.set(x, y, z); o.rotation.y = ry; (p || g.root).add(o); return o; };
const PI = Math.PI;

function shell(w, d, h, o = {}) {
  g.floor = plane(w, d, surf(o.floor || 'carpet', w, d), 0, 0, 0, -PI / 2);
  plane(w, d, surf('ceil', w, d), 0, h, 0, PI / 2);
  plane(w, h, surf('paint', w, h), 0, h / 2, -d / 2);
  plane(w, h, surf('paint', w, h), 0, h / 2, d / 2, 0, PI);
  if (!o.noLeft) plane(d, h, surf('paint', d, h), -w / 2, h / 2, 0, 0, PI / 2);
  plane(d, h, surf('paint', d, h), w / 2, h / 2, 0, 0, -PI / 2);
  const sk = mat(0x3a3b39, .6);
  box(w, .1, .025, sk, 0, 0, -d / 2 + .0125); if (!o.noLeft) box(.025, .1, d, sk, -w / 2 + .0125, 0, 0); box(.025, .1, d, sk, w / 2 - .0125, 0, 0);
}
const FL = 0xe4f0e2;
function panel(x, z, h, I, on = true, w = 1.2, d = .6) {
  box(w + .06, .02, d + .06, mat(0x8d8c84, .5), x, h - .02, z).castShadow = false;
  const p = box(w, .02, d, on ? glow(0xeaf6e6, 2.6) : mat(0xa9aaa2, .5), x, h - .03, z); p.castShadow = false;
  if (on) g.lights.push({ p: [x, h - .06, z], n: [0, -1, 0], w, d, I, c: FL });
}
const lamp = (p, n, w, d, I, c) => g.lights.push({ p, n, w, d, I, c });

function chair(x, z, ry, tip, c = 0x2f3a44, p) {
  const o = grp(x, 0, z, ry, p), f = mat(c, .95), k = mat(0x18191a, .5);
  const b = tip ? grp(0, .26, 0, 0, o) : o; if (tip) { b.rotation.z = PI / 2; b.position.set(.45, .27, 0); }
  box(.5, .09, .48, f, 0, .43, 0, b); const bk = box(.46, .52, .07, f, 0, .58, .25, b); bk.rotation.x = .1;
  box(.06, .25, .04, k, 0, .42, .24, b); tube(.03, .03, .32, k, 0, .11, 0, b, 10);
  for (let i = 0; i < 5; i++) { const a = grp(0, .06, 0, i * PI * .4, b); box(.05, .04, .3, k, 0, 0, .15, a); ball(.035, .035, .035, k, 0, -.02, .3, a); }
  return o;
}
function seat(x, z, ry, c) { const o = grp(x, 0, z, ry), f = mat(c, .9), k = mat(0x8a8c8a, .35, { metalness: .6 }); box(.52, .08, .5, f, 0, .4, 0, o); const b = box(.52, .48, .07, f, 0, .5, -.25, o); b.rotation.x = -.14; for (const i of [-1, 1]) for (const j of [-1, 1]) tube(.016, .016, .4, k, i * .22, 0, j * .2, o, 8); return o; }
function crt(x, y, z, ry, on, p) { const o = grp(x, y, z, ry, p), c = mat(0xaaa58f, .7); box(.24, .05, .24, c, 0, 0, 0, o); box(.44, .38, .1, c, 0, .05, .14, o); box(.36, .32, .32, c, 0, .07, -.05, o); const s = plane(.35, .28, on ? glow(0x63ff9a, 1.5) : mat(0x101513, .15), 0, .25, .193, 0, 0, o); s.castShadow = false; box(.44, .03, .16, mat(0x9b967f, .8), 0, 0, .36, o); return o; }
function desk(x, z, ry, o = {}, p) {
  const d = grp(x, 0, z, ry, p), w = mat(0x9a8f78, .6), s = mat(0x6f7370, .7);
  box(1.5, .04, .75, w, 0, .71, 0, d); box(.04, .71, .7, s, -.72, 0, 0, d); box(.4, .6, .65, s, .5, .1, 0, d); box(1.4, .4, .03, s, 0, .28, -.33, d);
  if (!o.bare) { crt(-.1, .75, -.12, 0, o.on, d); if (o.paper) { box(.22, .06, .3, mat(0xd2cfc0, .95), .5, .75, .05, d); box(.22, .02, .3, mat(0xc9b98a, .95), .52, .81, .04, d).rotation.y = .2; } }
  return d;
}
function plant(x, z) { const o = grp(x, 0, z, .4); tube(.2, .15, .36, mat(0x6b4b3a, .8), 0, 0, 0, o); tube(.18, .18, .02, mat(0x1c1712, 1), 0, .35, 0, o); const lf = mat(0x35512f, .7, { side: T.DoubleSide }); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .1 + (i % 5) * .05, h = .55 + (i * 7 % 11) * .075; const l = ball(.055, .27, .012, lf, Math.cos(a) * r, h, Math.sin(a) * r, o); l.rotation.set(Math.sin(a) * .7, -a, -Math.cos(a) * .7); } tube(.02, .03, .6, mat(0x4a3b28, 1), 0, .3, 0, o, 8); return o; }
function door(x, z, ry, open, p) {
  const o = grp(x, 0, z, ry, p), fr = mat(0x55594f, .6), lf = mat(0x7d6a50, .55);
  box(.07, 2.12, .1, fr, -.49, 0, 0, o); box(.07, 2.12, .1, fr, .49, 0, 0, o); box(1.05, .07, .1, fr, 0, 2.06, 0, o);
  if (open) plane(.92, 2.06, new T.MeshBasicMaterial({ color: 0 }), 0, 1.03, .012, 0, 0, o);
  const h = grp(-.455, 0, .02, open ? -open : 0, o); box(.91, 2.05, .045, lf, .455, .005, 0, h); box(.2, .5, .05, mat(0x14181a, .2), .62, 1.2, .001, h); tube(.02, .02, .13, mat(0xb8b6a8, .3, { metalness: .7 }), .83, 1, .05, h, 8).rotation.z = PI / 2;
  return o;
}
// People. "she" is ordinary. "tall" is not.
const body = (o, m, pts, sz) => { const l = add(new T.Mesh(gc['L' + pts] || (gc['L' + pts] = new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), 20)), m), 0, 0, 0, o); l.scale.z = sz; return l; };
function she(x, y, z, ry, stand, p) {
  const o = grp(x, y, z, ry, p), bl = mat(0xe6dcc6, .95), hr = mat(0x1d140e, .8), sk = mat(0xa87c62, .7), kt = mat(0x33353f, .95);
  const b = stand ? .92 : .5;
  const t = body(o, bl, [[.15, b], [.135, b + .15], [.165, b + .35], [.185, b + .46], [.13, b + .53], [.05, b + .56]], .68); if (!stand) { t.rotation.x = -.1; t.position.z = .06; } tube(.05, .055, .12, sk, 0, b + .5, 0, o, 10);
  const h = grp(0, b + .7, -.02, 0, o); ball(.09, .118, .105, sk, 0, 0, -.01, h); ball(.112, .13, .118, hr, 0, .02, .022, h); ball(.095, .17, .06, hr, 0, -.1, .06, h);
  for (const s of [-1, 1]) {
    const a = add(new T.Mesh(cap(.045, .24), bl), s * .215, b + .33, stand ? 0 : -.04, o); a.rotation.set(stand ? 0 : .35, 0, s * .1);
    const f = add(new T.Mesh(cap(.036, .24), stand ? bl : sk), s * (stand ? .24 : .17), b + (stand ? .06 : .24), stand ? -.02 : -.24, o); f.rotation.x = stand ? .05 : 1.45;
    if (stand) { const l = add(new T.Mesh(cap(.075, .68), kt), s * .09, .48, 0, o); l.scale.z = .9; }
  }
  if (!stand) ball(.2, .12, .22, kt, 0, b + .02, -.08, o); else ball(.18, .16, .13, kt, 0, .92, 0, o);
  o.userData.head = h; return o;
}
let sheetG;
function tall(x, z, ry, p) { // a pressed dust sheet, standing up
  if (!sheetG) {
    const pr = [[.36, .015], [.33, .35], [.29, .8], [.25, 1.2], [.235, 1.5], [.245, 1.7], [.2, 1.8], [.115, 1.88], [.105, 1.96], [.125, 2.06], [.118, 2.16], [.075, 2.24], [.002, 2.265]], n = 96;
    sheetG = new T.LatheGeometry(pr.map(q => new T.Vector2(...q)), n); const a = sheetG.attributes.position;
    for (let i = 0; i < a.count; i++) { const X = a.getX(i), y = a.getY(i), Z = a.getZ(i), t = Math.atan2(Z, X), w = Math.max(0, 1 - y / 1.75), f = 1 + w * (.17 * Math.sin(t * 7 + y) + .08 * Math.sin(t * 13 + 1.3)) + (y > 1.6 ? 0 : .02 * Math.sin(t * 4)); a.setXYZ(i, X * f, y + (y < .1 ? .035 * Math.sin(t * 7) : 0), Z * f * (y > 1.62 && y < 1.86 ? .62 : .78)); }
    sheetG.computeVertexNormals();
  }
  const o = grp(x, 0, z, ry, p), m = picture('linen', 512, 512, (c, w, h) => { speck(c, w, h, '#d2ccba', .06, 7000, 1.5); for (let i = 1; i < 8; i++) { c.fillStyle = 'rgba(30,25,15,.34)'; c.fillRect(0, i * 64, w, 3); c.fillRect(i * 64, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, i * 64 + 3, w, 3); c.fillRect(i * 64 + 3, 0, 3, h); } }, .95); m.side = T.DoubleSide;
  add(new T.Mesh(sheetG, m), 0, 0, 0, o); return o;
}

// Reflections: floor or window sees a second camera.
function mirror(mesh, p, n, o) {
  const base = mesh.material, m = base.clone(); m.userData = { k: base.userData.k };
  if (o.color !== undefined) m.color.set(o.color);
  m.onBeforeCompile = s => { s.uniforms.uR = { value: NS.engine.mirrorTex }; s.uniforms.uS = { value: new T.Vector2(NS.engine.W, NS.engine.H) }; s.uniforms.uF = { value: new T.Vector2(o.f0, o.s) };
    s.fragmentShader = 'uniform sampler2D uR;uniform vec2 uS,uF;\n' + s.fragmentShader.replace('#include <dithering_fragment>', 'vec2 rv=vec2(1.-gl_FragCoord.x/uS.x,gl_FragCoord.y/uS.y);float fr=uF.x+(1.-uF.x)*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),5.);gl_FragColor.rgb+=min(texture2D(uR,rv).rgb,vec3(4.))*fr*uF.y;'); };
  m.customProgramCacheKey = () => 'mir'; mesh.material = m;
  g.mirror = { p, n, rough: o.rough || 0, hide: [mesh, ...(o.hide || [])], only: [] };
}
function clock(x, y, z, r, back) {
  tube(r + .03, r + .03, .05, mat(0x1b1c1c, .5), x, y, z).rotation.x = PI / 2; g.root.children[g.root.children.length - 1].position.y = y;
  plane(r * 2, r * 2, picture('face', 256, 256, (c, w) => { c.fillStyle = '#e9e6da'; c.fillRect(0, 0, w, w); c.translate(128, 128); c.fillStyle = '#111'; for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * PI / 6); c.fillRect(i % 3 ? -4 : -8, -112, i % 3 ? 8 : 16, i % 3 ? 20 : 32); c.restore(); } c.globalCompositeOperation = 'destination-in'; c.beginPath(); c.arc(0, 0, 127, 0, 7); c.fill(); }), x, y, z + .034);
  const f = g.root.children[g.root.children.length - 1].material; f.transparent = true;
  const hand = (l, w, c) => { const o = new T.Group(), m = new T.Mesh(UP, new T.MeshBasicMaterial({ color: c, depthTest: false })); m.scale.set(w, l, 1); m.position.y = l * .4; o.add(m); o.position.set(x, y, z + .05); g.dyn.add(o); return o; };
  const hh = hand(r * .62, r * .15, 0x050505), mm = hand(r * .95, r * .1, 0x050505), ss = hand(r * 1.05, r * .055, 0x8a0f08);
  g.ticks.push((E, t) => { const s = back ? -1 : 1, q = E.clock * s; hh.rotation.z = -q / 12 * 2 * PI; mm.rotation.z = -q * 2 * PI; ss.rotation.z = -s * Math.floor(t) / 60 * 2 * PI; });
}
function blob(key, w, h, f, W, H, x, y, z, rx, ry, op) { const k = 'b' + key; const m = mc[k] || (mc[k] = new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: op, alphaMap: tex(key, w, h, f), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); const o = plane(W, H, m, x, y, z, rx, ry); o.receiveShadow = false; return o; }

const ROOMS = {
  reception(on) {
    shell(6.4, 5.4, 2.7, { floor: 'lino' });
    panel(-1.3, -1.2, 2.7, 5.2); panel(1.7, -1.2, 2.7, 4.2); panel(-1.3, 1.4, 2.7, 0, false); panel(1.7, 1.4, 2.7, 0, false);
    const wd = mat(0x6d5238, .5), tp = mat(0x2a2b2b, .35);
    box(2.5, 1.0, .1, wd, -1.0, 0, -.65); box(.1, 1.0, 1.0, wd, .2, 0, -1.1); box(2.62, .05, .42, tp, -1.0, 1.0, -.72); box(.42, .05, 1.1, tp, .13, 1.0, -1.1); box(2.4, .04, .6, mat(0x9a8f78, .6), -1.1, .72, -1.05);
    for (let i = 0; i < 4; i++) box(.015, .9, .012, mat(0x3a2a1c, .6), -1.9 + i * .6, .05, -.595);
    chair(-1.1, -1.75, 0, false, 0x35332f); crt(-1.75, .76, -1.15, PI, false);
    // phone on the counter
    const ph = mat(0xbdb9a8, .5); box(.26, .06, .24, ph, -.55, 1.05, -.72); const hs = box(.07, .05, .27, mat(0xa9a593, .5), -.63, 1.11, -.72); hs.rotation.y = .05; box(.1, .015, .12, mat(0x2b2b2b, .5), -.49, 1.11, -.7);
    const led = new T.Mesh(US, new T.MeshBasicMaterial({ color: 0xff2a14, depthTest: false })); led.scale.setScalar(.045); led.position.set(-.47, 1.16, -.63); g.dyn.add(led); g.ticks.push((E, t) => { led.visible = E.ring && (t * 1.6 % 1) < .55; });
    const mir = on.has('r_sign');
    const sg = plane(2.9, .52, picture('sign' + mir, 1024, 184, (c, w, h) => { c.fillStyle = '#26333a'; c.fillRect(0, 0, w, h); if (mir) { c.translate(w, 0); c.scale(-1, 1); } c.fillStyle = '#efe9d6'; c.font = '700 116px Arial, Helvetica, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('OSTRANDER MUTUAL', w / 2, h / 2 + 6, w - 60); }), -1.15, 1.98, -2.64); box(2.96, .58, .04, mat(0x15191b, .6), -1.15, 1.69, -2.67);
    clock(.98, 2.02, -2.67, .33, on.has('r_clock'));
    const c = 0x6f4a3c; if (!on.has('r_chair')) seat(1.35, -2.25, 0, c); seat(.72, -2.25, 0, c); seat(1.98, -2.25, 0, c);
    if (on.has('r_plant')) plant(1.35, -.2); else plant(-2.8, -2.25);
    // glass street doors, left wall
    const gx = -3.2, fr = mat(0xa3a7a4, .45), gl = mat(0x0b1016, .12);
    box(.08, 2.3, .07, fr, gx + .03, 0, -.75); box(.08, 2.3, .07, fr, gx + .03, 0, 1.15); box(.08, .08, 1.97, fr, gx + .03, 2.25, .2);
    const leaf = (z, dir, a) => { const o = grp(gx + .05, 0, z, a); box(.05, 2.2, .07, fr, 0, .02, dir * .04, o); box(.05, 2.2, .07, fr, 0, .02, dir * .87, o); box(.05, .16, .9, fr, 0, .02, dir * .45, o); box(.05, .08, .9, fr, 0, 2.14, dir * .45, o); box(.012, 2, .8, gl, 0, .16, dir * .45, o); box(.05, .04, .5, fr, .06, 1.02, dir * .5, o); };
    plane(1.9, 2.25, new T.MeshBasicMaterial({ color: 0x010203 }), gx + .012, 1.13, .2, 0, PI / 2);
    leaf(-.7, 1, 0); leaf(1.1, -1, on.has('r_door') ? -.95 : 0);
    box(1.6, .015, 1.5, mat(0x2b2623, 1), -2.3, 0, .2);
    mirror(g.floor, [0, 0, 0], [0, 1, 0], { f0: .05, s: .8, rough: .035 });
    g.cam = { p: [2.95, 2.5, 2.4], at: [-.6, .95, -1.35], fov: 60 };
  },
  office(on) {
    shell(8, 7.6, 2.7);
    panel(-1.9, -1.9, 2.7, 6); panel(1.8, .6, 2.7, 6); panel(-1.9, .6, 2.7, 0, false); panel(1.8, -1.9, 2.7, 0, false); panel(0, 2.6, 2.7, 1.2);
    // windows, back wall
    for (const x of [-2.6, -.7]) { box(1.6, 1.2, .05, mat(0x6d6f69, .6), x, .95, -3.78); plane(1.5, 1.1, mat(0x070b12, .15), x, 1.55, -3.745); for (let i = 0; i < 13; i++) box(1.5, .035, .035, mat(0xa7a595, .7), x, 1.03 + i * .083, -3.72).rotation.x = .7; }
    const dk = [[-2.2, -2.1], [.2, -2.1], [-2.2, -.1], [.2, -.1], [-2.2, 1.9], [.2, 1.9]];
    dk.forEach(([x, z], i) => { desk(x, z, 0, { on: i === 3 && on.has('o_screen'), paper: i % 2 });
      if (i === 1 && on.has('o_person')) { chair(x + .34, z + .74, -.25, false); const p = she(x + .34, 0, z + .66, -.12); if (NS.look) p.userData.head.rotation.y = 2.5; }
      else if (i === 3 && on.has('o_chair')) chair(x + 1.05, z + 1.0, .5, true); else chair(x + (i % 3) * .05 - .1, z + .75, (i * 1.7 % 1 - .5) * .35); });
    if (on.has('o_screen')) lamp([.1, 1.0, .15], [0, 0, 1], .35, .28, .9, 0x63ff9a);
    if (on.has('o_desk')) { desk(2.5, -.1, 0, { paper: 1 }); chair(2.4, .65, 0); }
    const mt = mat(0x757b76, .5, { metalness: .2 }); for (const x of [2.9, 3.45]) { box(.5, 1.32, .6, mt, x, 0, -3.45); for (let i = 0; i < 4; i++) { box(.45, .29, .015, mat(0x858b85, .5), x, .04 + i * .32, -3.145); box(.12, .02, .03, mat(0x222222, .4), x, .22 + i * .32, -3.13); } }
    box(.4, .3, .32, mat(0xa98f62, .9), 3.1, 1.32, -3.4);
    if (!on.has('o_cooler')) { const x = 1.6, z = -3.45; box(.36, .95, .36, mat(0xc9c8bd, .5), x, 0, z); box(.2, .14, .03, mat(0x333536, .4), x, .66, z + .18); tube(.05, .13, .08, mat(0x6f9fc0, .15), x, .95, z); tube(.15, .15, .36, mat(0x7fb0cf, .12), x, 1.03, z); }
    tube(.025, .025, 1.7, mat(0x3a2a1c, .5), 3.6, 0, -1.6, null, 8); tube(.2, .22, .03, mat(0x3a2a1c, .5), 3.6, 0, -1.6); 
    g.cam = on.has('o_cam') ? { p: [3.55, 1.75, 3.5], at: [-1.7, 1.0, -1.2], fov: 56, roll: .2 } : { p: [3.75, 2.5, 3.5], at: [-.2, .6, -1.5], fov: 60 };
  },
  corridor(on) {
    const long = on.has('c_long'), L = long ? 21 : 13, zb = 6.5, ze = zb - L, h = 2.5, w = 2.3;
    const root = g.root, r2 = g.root = grp(0, 0, zb - L / 2, 0, root); shell(w, L, h, { floor: 'lino' }); g.floor = r2.children[0]; g.root = root;
    const zs = [4.2, .4, -3.4]; if (long) zs.push(-7.2, -11);
    zs.forEach((z, i) => { const out = i === 1 && on.has('c_light'); panel(0, z, h, i === 0 ? 3.4 : 3.8, !out, .5, 1.2); });
    const ds = [2.6, -1.4, -4.9]; if (long) ds.push(-8.6, -12.2);
    ds.forEach((z, i) => { door(-w / 2 + .03, z, PI / 2, i === 1 && on.has('c_door') ? .8 : 0).scale.x = i === 1 ? -1 : 1; door(w / 2 - .03, z - .6, -PI / 2, 0); });
    door(0, ze + .03, 0, 0); box(.5, .2, .06, mat(0x222222, .5), 0, 2.2, ze + .04); plane(.46, .16, picture('exit', 256, 90, (c, W, H) => { c.fillStyle = '#7d1410'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '700 74px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EXIT', W / 2, H / 2 + 5); }), 0, 2.3, ze + .075); lamp([0, 2.28, ze + .12], [0, -.3, .95], .4, .1, .5, 0xff3a28);
    if (!on.has('c_ext')) { const x = w / 2 - .12, z = 3.75; tube(.075, .075, .42, mat(0xa81712, .35), x, .72, z); ball(.075, .05, .075, mat(0xa81712, .35), x, 1.14, z); tube(.02, .02, .08, mat(0x1a1a1a, .4), x, 1.17, z, null, 8); box(.03, .03, .14, mat(0x1a1a1a, .4), x, 1.24, z + .02); }
    plane(.24, .16, picture('fire', 128, 86, (c, W, H) => { c.fillStyle = '#a3201a'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '700 44px Arial'; c.textAlign = 'center'; c.fillText('FIRE', W / 2, 58); }), w / 2 - .01, 1.6, 3.75, 0, -PI / 2);
    const pic = (z, k, hue) => { box(.03, .5, .7, mat(0x2a211a, .5), -w / 2 + .02, 1.35, z); plane(.6, .4, picture('land' + k, 128, 86, (c, W, H) => { const a = c.createLinearGradient(0, 0, 0, H); a.addColorStop(0, `hsl(${hue} 22% 66%)`); a.addColorStop(.55, `hsl(${hue + 20} 22% 78%)`); a.addColorStop(.56, `hsl(${hue + 60} 20% 34%)`); a.addColorStop(1, `hsl(${hue + 60} 20% 22%)`); c.fillStyle = a; c.fillRect(0, 0, W, H); }), -w / 2 + .04, 1.6, z, 0, PI / 2); };
    pic(.7, 1, 200); pic(-3.1, 2, 30);
    if (on.has('c_shadow')) blob('sil', 256, 512, (c, W, H) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.shadowColor = '#fff'; c.shadowBlur = 14; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(128, 62, 30, 38, 0, 0, 7); c.fill(); c.fillRect(114, 90, 28, 36); for (const q of [-1, 1]) { const P = a => a.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](128 + q * x, y)); c.beginPath(); P([[0, 112], [30, 116], [66, 134], [84, 300], [66, 304], [50, 190], [44, 290], [40, 505], [14, 505], [4, 320], [0, 320]]); c.closePath(); c.fill(); } }, 1.15, 3.1, -.12, .006, 1.9, -PI / 2, PI, .8);
    if (on.has('c_person')) { const s = NS.step || 0; tall([.1, .15, .1][s], [-3.9, -1.2, 2.6][s], 0); }
    mirror(g.floor, [0, 0, 0], [0, 1, 0], { f0: .06, s: .85, rough: .03 });
    g.cam = { p: [.55, 2.32, 6.2], at: [-.05, 1.0, 0], fov: 56 };
  },
  breakroom(on) {
    const w = 4.8, d = 4.8, h = 2.6; shell(w, d, h, { floor: 'lino', noLeft: true });
    panel(-.6, -.5, h, 6); panel(1.2, 1.5, h, 0, false);
    // left wall with a dark window
    const x = -w / 2, wl = (len, hh, y, z) => plane(len, hh, surf('paint', len, hh), x, y, z, 0, PI / 2), z0 = -1.55, z1 = 1.05, y0 = .8, y1 = 2.15;
    wl(d, y0, y0 / 2, 0); wl(d, h - y1, (h + y1) / 2, 0); wl(z0 + d / 2, y1 - y0, (y0 + y1) / 2, (z0 - d / 2) / 2); wl(d / 2 - z1, y1 - y0, (y0 + y1) / 2, (z1 + d / 2) / 2);
    const fr = mat(0x8c8c80, .5), hide = []; const cz = (z0 + z1) / 2, lw = z1 - z0;
    hide.push(box(.1, .06, lw + .1, fr, x + .02, y0 - .05, cz), box(.06, .06, lw, fr, x + .01, y1 - .02, cz), box(.06, y1 - y0, .06, fr, x + .01, y0, z0), box(.06, y1 - y0, .06, fr, x + .01, y0, z1));
    const gl = plane(lw, y1 - y0, mat(0x04060a, .3), x + .005, (y0 + y1) / 2, cz, 0, PI / 2);
    // counter, back wall
    const cb = mat(0x8b8a7b, .7), tp = mat(0x3c3f3d, .4); box(2.3, .86, .58, cb, -1.0, 0, -2.1); box(2.36, .05, .64, tp, -1.0, .86, -2.08); for (let i = 0; i < 4; i++) { box(.53, .7, .015, mat(0x9b9a8a, .6), -1.86 + i * .57, .1, -1.803); box(.12, .02, .03, mat(0x333333, .4), -1.86 + i * .57, .72, -1.79); }
    box(.5, .3, .36, mat(0xc4c2b4, .5), -1.75, .91, -2.15); plane(.3, .2, mat(0x0a0c0c, .15), -1.8, 1.07, -1.965); box(.2, .32, .22, mat(0x1d1e1f, .4), -1.15, .91, -2.15); tube(.07, .06, .14, mat(0x3a1f12, .1), -1.15, .93, -1.98);
    [0x9c3b2e, 0x2f5f7a, 0xc9b24a, 0xd6d3c6].forEach((c, i) => tube(.042, .038, .1, mat(c, .4), -.65 + i * .17, .91, -2.0));
    // fridge
    const F = on.has('b_fridge'), fx = .72, fz = -2.05; const fm = mat(0xc6c5ba, .4);
    if (F) { box(.7, 1.72, .04, fm, fx, 0, fz - .3); box(.04, 1.72, .62, fm, fx - .33, 0, fz); box(.04, 1.72, .62, fm, fx + .33, 0, fz); box(.7, .05, .62, fm, fx, 1.67, fz); box(.7, .1, .62, fm, fx, 0, fz); plane(.62, 1.55, glow(0xfff2cf, 1.3), fx, .88, fz - .27); for (const y of [.5, .9, 1.3]) box(.62, .02, .5, mat(0xdddddd, .3), fx, y, fz); box(.12, .22, .12, mat(0xb8452f, .6), fx - .12, .92, fz + .05); box(.2, .1, .2, mat(0xd9d2b0, .8), fx + .14, .52, fz + .05); const dr = grp(fx + .35, 0, fz + .33, -1.75); box(.7, 1.68, .06, fm, -.35, .04, 0, dr); lamp([fx, 1.0, fz + .1], [0, -.15, 1], .5, 1.2, 2.2, 0xffe9bd); }
    else { box(.7, 1.72, .66, fm, fx, 0, fz); box(.7, .012, .67, mat(0x55564f, .6), fx, 1.2, fz); box(.03, .3, .04, mat(0x777770, .3), fx - .28, 1.28, fz + .35); box(.03, .4, .04, mat(0x777770, .3), fx - .28, .7, fz + .35); }
    // vending machine
    const vx = 1.75, vz = -1.98; box(.95, 1.85, .8, mat(0x23303c, .5), vx, 0, vz); plane(.62, 1.3, picture('vend', 256, 512, (c, W, H) => { c.fillStyle = '#cfe0da'; c.fillRect(0, 0, W, H); for (let r = 0; r < 6; r++) { c.fillStyle = '#39423f'; c.fillRect(0, r * 85 + 74, W, 9); for (let i = 0; i < 6; i++) { c.fillStyle = `hsl(${(r * 67 + i * 41) % 360} 45% ${38 + (i * r) % 4 * 7}%)`; c.fillRect(12 + i * 40, r * 85 + 24, 30, 50); } } }), vx - .1, 1.05, vz + .403).material = mc.vendGlow || (mc.vendGlow = new T.MeshBasicMaterial({ map: tc.vend, color: new T.Color(.95, .95, .95) })); lamp([vx - .1, 1.05, vz + .45], [0, 0, 1], .6, 1.2, .8, 0xd8f0e6);
    // team photo
    const seven = on.has('b_photo'); box(1.62, 1.0, .04, mat(0x2a211a, .5), -1.1, 1.3, -2.38);
    plane(1.5, .88, picture('team' + seven, 768, 450, (c, W, H) => {
      const a = c.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#aab2ac'); a.addColorStop(1, '#7c7f72'); c.fillStyle = a; c.fillRect(0, 0, W, H);
      const man = (x, sh, hr, sk, tieC, long) => { c.fillStyle = sh; c.beginPath(); c.moveTo(x - 62, 400); c.lineTo(x - 58, 235); c.quadraticCurveTo(x - 50, 200, x, 196); c.quadraticCurveTo(x + 50, 200, x + 58, 235); c.lineTo(x + 62, 400); c.fill(); if (long) { c.fillStyle = hr; c.beginPath(); c.ellipse(x, 150, 47, 70, 0, 0, 7); c.fill(); } c.fillStyle = sk; c.fillRect(x - 13, 170, 26, 34); c.beginPath(); c.ellipse(x, 140, 32, 42, 0, 0, 7); c.fill(); c.fillStyle = hr; c.beginPath(); c.ellipse(x, 112, 36, 25, 0, PI, 0); c.fill(); c.fillStyle = '#2a201c'; c.fillRect(x - 16, 136, 8, 5); c.fillRect(x + 8, 136, 8, 5); c.fillRect(x - 9, 160, 18, 3); if (tieC) { c.fillStyle = tieC; c.fillRect(x - 6, 204, 12, 90); } };
      man(95, '#e2e2da', '#3a2a1e', '#c9a088', '#7a2620'); man(238, '#3f5870', '#17120e', '#8a6249', null); if (seven) man(384, '#efe2c4', '#1d140e', '#c08d70', null, 1); man(530, '#dcdcd2', '#8b8a84', '#d0a890', '#2b4460'); man(673, '#6a4a55', '#5a2f1a', '#d3ab92', null, 1);
      c.fillStyle = '#e6e0cc'; c.fillRect(0, 400, W, 50); c.fillStyle = '#2b2b26'; c.font = '700 30px Arial'; c.textAlign = 'center'; c.fillText('FOURTH FLOOR NIGHT TEAM, 1991', W / 2, 436); }), -1.1, 1.8, -2.355);
    // table
    const tx = -.35, tz = .15; tube(.62, .62, .04, mat(0xb1ab98, .45), tx, .71, tz, null, 32); tube(.05, .05, .7, mat(0x777a78, .3, { metalness: .6 }), tx, .01, tz); tube(.3, .33, .03, mat(0x55585a, .4), tx, 0, tz);
    const cc = 0x9b5a34; seat(tx - .95, tz, PI / 2, cc); if (!on.has('b_chair')) seat(tx + .95, tz + .05, -PI / 2, cc); seat(tx, tz - .92, 0, cc); seat(tx + .1, tz + .95, PI, cc);
    if (on.has('b_cake')) { tube(.25, .25, .015, mat(0xd8d8d0, .3), tx, .75, tz); tube(.2, .2, .13, mat(0xe9dfd2, .7), tx, .765, tz, null, 28); tube(.205, .205, .03, mat(0xb03a48, .6), tx, .8, tz, null, 28); for (let i = 0; i < 6; i++) { const a = i * PI / 3, cx = tx + Math.cos(a) * .13, cy = tz + Math.sin(a) * .13; tube(.009, .009, .09, mat(0x6fa0c8, .6), cx, .895, cy, null, 6); ball(.013, .026, .013, glow(0xffc46a, 5), cx, 1.01, cy); } lamp([tx, 1.06, tz], [0, 1, 0], .2, .2, .5, 0xffb060); }
    mirror(gl, [x + .005, 0, 0], [1, 0, 0], { f0: .34, s: 1, hide });
    if (on.has('b_reflect')) { const p = she(-1.35, 0, -.62, PI / 2 + .25, true); p.visible = false; p.userData.ghost = 1; g.mirror.only.push(p); }
    g.cam = { p: [2.15, 2.4, 2.15], at: [-.85, .98, -1.0], fov: 60 };
  },
  booth(on) {
    shell(3, 3.4, 2.4); const dk = mat(0x4a4d4b, .7);
    box(2.4, .05, .7, dk, 0, .74, -1.25); box(.05, .74, .7, dk, -1.15, 0, -1.25); box(.05, .74, .7, dk, 1.15, 0, -1.25);
    for (let i = 0; i < 4; i++) { const x = -.78 + i * .52; box(.48, .42, .4, mat(0x2a2c2b, .6), x, .8, -1.4); plane(.4, .32, glow(0x9fb8ac, .55), x, 1.01, -1.195); lamp([x, 1.01, -1.15], [0, 0, 1], .4, .3, .55, 0xa9c8ba); }
    chair(0, -.45, 0); const p = she(0, 0, -.5, 0); p.scale.set(1.12, 1.08, 1.12); p.traverse(o => { if (o.material) o.material = mat(0x20262c, .95); }); p.userData.head.traverse(o => { if (o.material) o.material = mat(0x2a2019, .9); });
    door(-1.47, .55, PI / 2, 1.1); tall(-.72, -.02, 2.0); 
    g.cam = { p: [1.25, 2.2, 1.5], at: [-.45, .95, -.5], fov: 68 }; g.gain = 1.6;
  },
};
NS.buildRoom = (id, on) => {
  seed = 7; g = { scene: new T.Scene(), dyn: new T.Scene(), ticks: [], lights: [], root: null, mirror: null };
  g.scene.add(g.root = new T.Group(), new T.HemisphereLight(0xc4d4cc, 0x6a6a60, .22));
  ROOMS[id](on || new Set()); const r = g; r.scene.updateMatrixWorld(true); r.solid = [];
  const ghosts = new Set(); if (r.mirror) r.mirror.only.forEach(o => o.traverse(c => ghosts.add(c)));
  r.root.traverse(o => { if (o.isMesh && !ghosts.has(o)) r.solid.push(o); });
  r.tick = (E, t) => r.ticks.forEach(f => f(E, t)); if (!r.ticks.length) r.dyn = null; return r;
};
NS.CAMS = [['reception', 'Reception'], ['office', 'Open office'], ['corridor', 'Corridor'], ['breakroom', 'Break room']];
NS.KINDS = [['moved', 'Moved'], ['missing', 'Missing'], ['added', 'Something added'], ['door', 'Open door'], ['light', 'Light or shadow'], ['altered', 'Sign, photo or clock'], ['camera', 'Camera fault'], ['shape', 'Room size'], ['reflect', 'Reflection'], ['person', 'A person']];
// s: 1 or 2, which of two hands did it. t: tap boxes [x, y, z, half, halfHeight].
NS.CHANGES = [
  { id: 'r_plant', room: 'reception', tier: 1, s: 1, k: ['moved'], t: [[-2.8, .7, -2.25, .35, .7], [1.35, .7, -.2, .35, .7]], log: 'The plant left its corner and stood out on the floor.' },
  { id: 'r_chair', room: 'reception', tier: 1, s: 2, k: ['missing'], t: [[1.35, .5, -2.25, .3, .5]], log: 'Three waiting chairs, then two.' },
  { id: 'r_door', room: 'reception', tier: 2, s: 1, k: ['door', 'moved'], t: [[-2.85, 1.1, .75, .45, 1.1], [-3.15, 1.1, .2, .4, 1.1]], log: 'A street door stood open. Nobody had come through it.' },
  { id: 'r_sign', room: 'reception', tier: 2, s: 2, k: ['altered'], t: [[-1.15, 1.98, -2.64, 1.2, .3]], log: 'The company name faced the wrong way.' },
  { id: 'r_clock', room: 'reception', tier: 2, s: 2, k: ['altered'], t: [[.98, 2.02, -2.6, .36]], log: 'The reception clock ran backwards.' },
  { id: 'o_chair', room: 'office', tier: 1, s: 1, k: ['moved'], t: [[1.3, .4, .9, .6, .4], [.1, .5, .65, .35, .5]], log: 'A desk chair on its side, as if someone got up fast.' },
  { id: 'o_screen', room: 'office', tier: 2, s: 1, k: ['light', 'altered'], t: [[.1, 1, 0, .35], [.1, .8, .7, .5]], log: 'One terminal came on by itself.' },
  { id: 'o_cooler', room: 'office', tier: 1, s: 2, k: ['missing'], t: [[1.6, .7, -3.45, .25, .7]], log: 'The water cooler was gone, and so was the mark on the carpet.' },
  { id: 'o_desk', room: 'office', tier: 1, s: 2, k: ['added'], t: [[2.5, .6, .15, .8, .6]], log: 'One desk too many, lined up perfectly.' },
  { id: 'o_cam', room: 'office', tier: 3, s: 2, k: ['camera'], any: 1, log: 'The office camera had been hung lower, and crooked.' },
  { id: 'o_person', room: 'office', tier: 4, s: 1, k: ['person', 'added'], t: [[.54, .9, -1.45, .45, .7]], log: 'A woman working at the far desk.' },
  { id: 'c_door', room: 'corridor', tier: 2, s: 1, k: ['door', 'moved'], t: [[-.9, 1.05, -1.4, .5, 1.05]], log: 'A corridor door open on a dark room.' },
  { id: 'c_ext', room: 'corridor', tier: 1, s: 2, k: ['missing'], t: [[1.03, 1, 3.75, .15, .35]], log: 'The fire extinguisher was gone from under its sign.' },
  { id: 'c_shadow', room: 'corridor', tier: 2, s: 1, k: ['light', 'person'], t: [[-.12, .02, 1.3, .6, .05], [-.12, .02, 2.6, .6, .05]], log: 'A shadow on the floor with nobody to throw it.' },
  { id: 'c_light', room: 'corridor', tier: 2, s: 1, k: ['light', 'missing'], t: [[0, 2.45, .4, .5, .15], [0, .3, .4, 1.1, .4]], log: 'The middle corridor light went out.' },
  { id: 'c_long', room: 'corridor', tier: 3, s: 2, k: ['shape'], any: 1, log: 'The corridor had more doors than it should.' },
  { id: 'c_person', room: 'corridor', tier: 4, s: 2, k: ['person', 'added'], t: [[.1, 1.1, -3.9, .3, 1.15]], steps: [[.1, 1.1, -3.9, .3, 1.15], [.15, 1.1, -1.2, .3, 1.15], [.1, 1.1, 2.6, .3, 1.15]], log: 'Something tall in the corridor, under a clean, pressed dust sheet.' },
  { id: 'b_cake', room: 'breakroom', tier: 1, s: 1, k: ['added'], t: [[-.35, .9, .15, .28]], log: 'A birthday cake on the table. The candles were lit.' },
  { id: 'b_chair', room: 'breakroom', tier: 1, s: 2, k: ['missing'], t: [[.6, .5, .2, .3, .5]], log: 'Three chairs at a table for four.' },
  { id: 'b_photo', room: 'breakroom', tier: 2, s: 1, k: ['altered', 'person', 'added'], t: [[-1.1, 1.8, -2.35, .75, .5]], log: 'Five people in the team photo. There are usually four.' },
  { id: 'b_fridge', room: 'breakroom', tier: 2, s: 1, k: ['door', 'light', 'moved'], t: [[.75, .9, -1.8, .5, .9]], log: 'The fridge door hung open.' },
  { id: 'b_reflect', room: 'breakroom', tier: 3, s: 1, k: ['reflect', 'person'], t: [[-2.4, 1.47, -.25, .9, .7]], log: 'Someone stood in the window glass and not in the room.' },
];
})();
