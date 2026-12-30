// All sound is synthesised here. Nothing is sampled.
(function () {
const NS = window.NS; let X, out, rev, humG, roomG, roomF, noiseB, roomNodes = [], muted = false, started = false;
const A = NS.audio = { cap: null };
const say = t => A.cap && A.cap(t);
A.start = () => {
  if (started) { if (X && X.state !== 'running') X.resume().catch(() => {}); return; } started = true;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  try { X = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  out = X.createGain(); out.gain.value = muted ? 0 : .9; const lim = X.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; out.connect(lim); lim.connect(X.destination);
  noiseB = X.createBuffer(1, X.sampleRate * 3, X.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = X.createBuffer(2, X.sampleRate * 2.6, X.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let l = 0; for (let i = 0; i < q.length; i++) { const t = i / q.length; l += ((Math.random() * 2 - 1) - l) * (.5 - .4 * t); q[i] = l * Math.pow(1 - t, 3.2); } }
  rev = X.createConvolver(); rev.buffer = ir; const rg = X.createGain(); rg.gain.value = .9; rev.connect(rg); rg.connect(out);
  humG = X.createGain(); humG.gain.value = 0; humG.connect(out);
  [[60, .16], [120, .085], [180, .022], [240, .018], [59.6, .06]].forEach(([f, g], i) => { const o = X.createOscillator(), q = X.createGain(), p = X.createStereoPanner(); o.frequency.value = f; o.type = i === 1 ? 'triangle' : 'sine'; q.gain.value = g; p.pan.value = [0, -.4, .5, -.7, .3][i]; o.connect(q); q.connect(p); p.connect(humG); o.start(); });
  const n = loop(), f = X.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240; const g = X.createGain(); g.gain.value = .07; n.connect(f); f.connect(g); g.connect(humG);
  roomG = X.createGain(); roomG.gain.value = 0; roomG.connect(out);
  A.hum(1); if (A.room_) A.room(A.room_);
};
const loop = () => { const n = X.createBufferSource(); n.buffer = noiseB; n.loop = true; n.start(0, Math.random() * 2); return n; };
A.mute = m => { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : .9, X.currentTime, .03); };
A.pause = p => { if (X) (p ? X.suspend() : X.resume()).catch(() => {}); };
A.hum = v => { if (humG) humG.gain.setTargetAtTime(v * .5, X.currentTime, v ? 1.5 : .25); };
A.room = id => {
  A.room_ = id; if (!X) return; roomNodes.forEach(n => { try { n.stop(); } catch (e) {} }); roomNodes = [];
  const t = X.currentTime; roomG.gain.cancelScheduledValues(t); roomG.gain.setValueAtTime(0, t); roomG.gain.linearRampToValueAtTime(.5, t + .8);
  const air = (f, q, g) => { const n = loop(), b = X.createBiquadFilter(), k = X.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; k.gain.value = g; n.connect(b); b.connect(k); k.connect(roomG); roomNodes.push(n); };
  const tone = (f, g, type = 'sine') => { const o = X.createOscillator(), k = X.createGain(); o.type = type; o.frequency.value = f; k.gain.value = g; o.connect(k); k.connect(roomG); o.start(); roomNodes.push(o); };
  if (id === 'reception') { air(520, .7, .05); tone(98, .03); }
  if (id === 'office') { air(300, .5, .11); tone(15600 / 4, .0012); tone(119, .05, 'triangle'); }
  if (id === 'corridor') { air(170, 1.2, .2); air(900, 3, .02); tone(121.5, .05, 'sawtooth'); }
  if (id === 'breakroom') { tone(50, .16, 'triangle'); tone(100.7, .07); air(240, 1, .1); }
  if (id === 'booth') { air(110, 1, .3); }
};
function hit({ f = 200, q = 1, g = .3, a = .002, d = .1, at = 0, pan = 0, wet = 0, type = 'bandpass', dry = 1 }) {
  if (!X || X.state !== 'running') return; const t = X.currentTime + at, n = X.createBufferSource(), b = X.createBiquadFilter(), k = X.createGain(), p = X.createStereoPanner(), w = X.createGain(), y = X.createGain();
  n.buffer = noiseB; b.type = type; b.frequency.value = f; b.Q.value = q; p.pan.value = pan; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + a); k.gain.exponentialRampToValueAtTime(.0001, t + a + d);
  n.connect(b); b.connect(k); k.connect(p); y.gain.value = dry; p.connect(y); y.connect(out); if (wet) { w.gain.value = wet; p.connect(w); w.connect(rev); } n.start(t, Math.random() * 2); n.stop(t + a + d + .05);
}
function tone({ f = 440, to, g = .1, a = .01, d = .3, at = 0, pan = 0, wet = 0, type = 'sine', am, dry = 1 }) {
  if (!X || X.state !== 'running') return; const t = X.currentTime + at, o = X.createOscillator(), k = X.createGain(), p = X.createStereoPanner(), y = X.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + a); k.gain.setValueAtTime(g, t + Math.max(a, d * .7)); k.gain.linearRampToValueAtTime(0, t + d); p.pan.value = pan; let s = o;
  if (am) { const m = X.createGain(), l = X.createOscillator(), lg = X.createGain(); m.gain.value = .5; l.frequency.value = am; l.type = 'square'; lg.gain.value = .5; l.connect(lg); lg.connect(m.gain); o.connect(m); s = m; l.start(t); l.stop(t + d); }
  s.connect(k); k.connect(p); y.gain.value = dry; p.connect(y); y.connect(out); if (wet) { const w = X.createGain(); w.gain.value = wet; p.connect(w); w.connect(rev); } o.start(t); o.stop(t + d + .05);
}
A.click = () => { hit({ f: 2400, q: 2, g: .25, d: .025 }); hit({ f: 700, q: 2, g: .2, d: .04, at: .03 }); };
A.stat = (d = .28) => { hit({ f: 3200, q: .4, g: .13, d }); };
A.file = () => { for (let i = 0; i < 16; i++) hit({ f: 1500 + (i * 7 % 5) * 260, q: 6, g: .22, d: .03, at: .15 + i * .1 + (i % 4 === 3 ? .04 : 0) }); hit({ f: 420, q: 1, g: .25, d: .18, at: 1.85 }); };
A.good = () => { hit({ f: 130, q: 1.5, g: .7, d: .14 }); tone({ f: 660, g: .035, d: .16, at: .1 }); };
A.bad = () => { tone({ f: 196, g: .08, d: .5, type: 'square' }); tone({ f: 185, g: .08, d: .5, type: 'square' }); };
A.steps = () => { say('Footsteps, somewhere'); const n = 6 + Math.random() * 7 | 0, dir = Math.random() > .5 ? 1 : -1, sp = .56 + Math.random() * .22; for (let i = 0; i < n; i++) { const u = i / (n - 1), g = .1 + .26 * Math.sin(u * 3.14), pan = dir * (u * 1.6 - .8), at = i * sp + Math.random() * .04; hit({ f: 95, q: 1.3, g, d: .12, at, pan, wet: 1.2, type: 'lowpass', dry: .5 }); hit({ f: 1500, q: 1.5, g: g * .1, d: .05, at: at + .02, pan, wet: 1.4, dry: .3 }); } };
A.doorFar = () => { say('A door, far off'); const pan = Math.random() * 1.6 - .8; tone({ f: 310, to: 205, g: .018, a: .3, d: 1.5, pan, wet: 1.5, type: 'sawtooth', dry: .1 }); hit({ f: 120, q: .8, g: .55, d: .3, at: 1.6, pan, wet: 1.6, type: 'lowpass', dry: .3 }); };
A.pipe = () => { say('A knock in the wall'); const pan = Math.random() * 1.6 - .8, n = 2 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) tone({ f: 176, g: .1, a: .002, d: .3, at: i * .42, pan, wet: 1.4, dry: .15, type: 'triangle' }); };
A.type = () => { say('Typing'); for (let i = 0; i < 26; i++) hit({ f: 2600 + Math.random() * 900, q: 4, g: .05, d: .02, at: i * .13 + Math.random() * .09, pan: .5, wet: .9, dry: .4 }); };
A.ring = near => { say(near ? 'The reception phone is ringing' : 'A phone ringing in an empty room'); const g = near ? .085 : .024; for (const f of [1180, 1420]) for (const k of [0, .52]) tone({ f, g, a: .01, d: .4, at: k, am: 21, pan: near ? 0 : -.45, wet: near ? .5 : 1.3, dry: near ? 1 : .25, type: 'triangle' }); };
A.pick = () => { hit({ f: 900, q: 1, g: .4, d: .05 }); hit({ f: 1700, q: .5, g: .05, a: .3, d: 7 }); };
A.sting = () => { for (const f of [61, 65, 92]) tone({ f, g: .22, a: .02, d: 2.6, type: 'sawtooth', wet: .8 }); hit({ f: 300, q: .5, g: .5, d: 1.2, wet: 1 }); };
A.breach = () => { hit({ f: 90, q: 1, g: .9, d: 1.4, wet: 1.4, type: 'lowpass' }); tone({ f: 240, to: 150, g: .03, a: .5, d: 2.6, at: .8, type: 'sawtooth', wet: 1.2 }); for (let i = 0; i < 4; i++) hit({ f: 90, q: 1.3, g: .5, d: .16, at: 3.4 + i * .85, wet: .6, pan: -.7 + i * .2, type: 'lowpass' }); };
let tape = [];
A.tape = on => { tape.forEach(n => { try { n.stop(); } catch (e) {} }); tape = []; if (!on || !X) return; hit({ f: 500, q: 1, g: .5, d: .08 }); const n = loop(), f = X.createBiquadFilter(), g = X.createGain(); f.type = 'highpass'; f.frequency.value = 2600; g.gain.value = .02; n.connect(f); f.connect(g); g.connect(out); tape.push(n); };
// A worn tape voice: rhythm and pitch of speech, no words.
A.mumble = (text, base = 96) => { if (!X || X.state !== 'running') return 0; let t = 0; const words = text.split(/\s+/); for (const w of words) { const n = Math.max(1, Math.round(w.length / 3.2)); for (let i = 0; i < n; i++) { const o = X.createOscillator(), b1 = X.createBiquadFilter(), b2 = X.createBiquadFilter(), g = X.createGain(), at = X.currentTime + t, d = .1 + Math.random() * .05; o.type = 'sawtooth'; o.frequency.value = base * (1 + Math.sin(t * 1.9) * .07 + Math.random() * .05 - (/[.?!]$/.test(w) ? .1 : 0)); const c = w.charCodeAt(i % w.length); b1.type = b2.type = 'bandpass'; b1.frequency.value = 320 + c % 7 * 70; b1.Q.value = 5; b2.frequency.value = 950 + c % 5 * 230; b2.Q.value = 7; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.12, at + .025); g.gain.linearRampToValueAtTime(0, at + d); o.connect(b1); o.connect(b2); b1.connect(g); b2.connect(g); g.connect(out); o.start(at); o.stop(at + d + .02); tape.push(o); t += d; } t += .045 + (/[.?!]$/.test(w) ? .5 : /,$/.test(w) ? .2 : 0); } return t; };
})();
