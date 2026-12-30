// Night Shift engine: progressive soft lighting for a still security camera.
// Each frame adds a few light samples (one direct, one bounced) to a running average,
// so rooms settle into real soft shadows and then cost almost nothing to show.
(function () {
const NS = window.NS = window.NS || {};
const T = THREE;
T.ColorManagement.legacyMode = false;
T.ShaderChunk.lights_pars_begin = T.ShaderChunk.lights_pars_begin.replace(/max\( pow\( lightDistance, decayExponent \), 0\.01 \)/g, 'max( pow( lightDistance, decayExponent ), 0.8 )');

const W = 704, H = 640, MIN = 12, MAX = 72, K = 0.22;
const E = NS.engine = { W, H, aspect: W / H, MIN, MAX, n: 0, view: { z: 1, cx: .5, cy: .5 }, noise: 0, dim: 1, bright: 1, calm: false, clock: 0, ring: false, ready: false };
let R, cam, vcam, S, P, Q, F, C, M, fs, fsCam, blitM, accM, postM, spotA, spotB, room = null, back, fView = null, bView = null, time = 0;
const ray = new T.Raycaster(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3();

const rt = (w, h, depth, half) => new T.WebGLRenderTarget(w, h, { type: half ? T.HalfFloatType : T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: depth, generateMipmaps: false });
const quad = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const shader = (frag, u) => new T.ShaderMaterial({ vertexShader: quad, fragmentShader: 'varying vec2 vUv;' + frag, uniforms: u, depthTest: false, depthWrite: false });

E.init = canvas => {
  R = E.renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'default' });
  R.setPixelRatio(1); R.setSize(W, H, false);
  R.physicallyCorrectLights = true; R.outputEncoding = T.LinearEncoding; R.toneMapping = T.NoToneMapping;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false;
  R.autoClear = false; R.setClearColor(0, 1);
  S = rt(W, H, true, true); P = rt(W, H, false, true); Q = rt(W, H, false, true); F = rt(W, H, false, true); C = rt(W, H, false, true); M = rt(W >> 1, H >> 1, true, true);
  E.mirrorTex = M.texture;
  cam = new T.PerspectiveCamera(60, W / H, .05, 60); vcam = new T.PerspectiveCamera(60, W / H, .05, 60); vcam.matrixAutoUpdate = false;
  fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); fs = new T.Mesh(new T.PlaneGeometry(2, 2)); fs.frustumCulled = false;
  blitM = shader('uniform sampler2D t;void main(){gl_FragColor=texture2D(t,vUv);}', { t: { value: null } });
  accM = shader('uniform sampler2D t,p;uniform float k;void main(){gl_FragColor=vec4(mix(texture2D(p,vUv).rgb,min(texture2D(t,vUv).rgb,vec3(6.)),k),1.);}', { t: { value: null }, p: { value: null }, k: { value: 1 } });
  postM = shader(`
uniform sampler2D t;uniform vec4 vr,tr;uniform float time,noise,dim,bright,zoom,calm;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 lens(vec2 f){vec2 c=f-.5;return .5+c*(1.+${K}*dot(c,c))/(1.+${K}*.5);}
vec3 get(vec2 u){return texture2D(t,clamp((lens(vr.xy+u*vr.zw)-tr.xy)/tr.zw,.001,.999)).rgb;}
void main(){
 vec2 u=vUv;float ft=floor(time*18.);
 float line=floor(u.y*300.);
 u.x+=(h(vec2(line,ft))-.5)*(.0012+noise*.05);
 float band=smoothstep(.06,0.,abs(fract(u.y+time*.035)-.5));
 u.x+=band*(h(vec2(line,ft+7.))-.5)*.004;
 float r=.0011;
 vec3 a=get(u),b=get(u+vec2(r,0.)),c=get(u-vec2(r,0.)),d=get(u+vec2(0.,r)),e=get(u-vec2(0.,r));
 vec3 col=a*1.6-(b+c+d+e)*.15;col.r=mix(col.r,get(u+vec2(.0022,0.)).r,.5);col.b=mix(col.b,get(u-vec2(.0022,0.)).b,.5);
 vec3 gl=(get(u+vec2(.012,0.))+get(u-vec2(.012,0.))+get(u+vec2(0.,.012))+get(u-vec2(0.,.012)))*.25;
 col=max(col,0.)+max(gl-.75,0.)*.35;
 col*=dim*2.3;
 col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
 col=pow(clamp(col,0.,1.),vec3(1./2.2));
 float l=dot(col,vec3(.3,.59,.11));
 col=mix(vec3(l),col,.62)*vec3(.95,1.02,.97);
 float g=h(gl_FragCoord.xy+vec2(ft*17.3,ft*9.1))-.5,g2=h(floor(gl_FragCoord.xy*.5)+vec2(ft*5.3,ft*3.7))-.5;
 col+=(g*.07+g2*.07)*(1.15-l*.7);
 col*=.965+.035*sin(vUv.y*640.*1.5708);
 col+=band*.018;
 float s=h(vec2(floor(vUv.x*230.),floor(vUv.y*260.))+vec2(ft*3.1,ft*11.7));
 col=mix(col,vec3(s*s*mix(.62,.3,calm)),clamp(noise,0.,1.));
 vec2 q=vUv-.5;col*=1.-dot(q,q)*.75;
 col=pow(max(col,0.),vec3(1./bright));
 gl_FragColor=vec4(col,1.);}`, { t: { value: null }, vr: { value: new T.Vector4 }, tr: { value: new T.Vector4 }, time: { value: 0 }, noise: { value: 0 }, dim: { value: 1 }, bright: { value: 1 }, zoom: { value: 1 }, calm: { value: 0 } });
  const mk = () => { const s = new T.SpotLight(0xffffff, 1, 0, 1.36, 1, 2); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -.0006; s.shadow.normalBias = .025; s.shadow.camera.near = .08; s.shadow.camera.far = 40; return s; };
  spotA = mk(); spotB = mk(); spotB.shadow.mapSize.set(512, 512);
  back = P;
};

const lens = (x, y) => { const a = x - .5, b = y - .5, s = (1 + K * (a * a + b * b)) / (1 + K * .5); return [.5 + a * s, .5 + b * s]; };
E.rect = () => { const v = E.view, w = 1 / v.z; v.cx = Math.min(1 - w / 2, Math.max(w / 2, v.cx)); v.cy = Math.min(1 - w / 2, Math.max(w / 2, v.cy)); return [v.cx - w / 2, v.cy - w / 2, w, w]; };
function renderRect() {
  const [x, y, w] = E.rect(); if (w > .999) return [0, 0, 1, 1];
  let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const [a, b] = lens(x + w * i / 4, y + w * j / 4); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
  const p = .02 * w; return [x0 - p, y0 - p, x1 - x0 + 2 * p, y1 - y0 + 2 * p];
}
// Rects use y up (GL). setViewOffset wants y down.
function aim(c, r, jx, jy) { c.setViewOffset(W, H, r[0] * W + jx, (1 - r[1] - r[3]) * H + jy, r[2] * W, r[3] * H); }

E.show = (id, on, keepView) => {
  if (room) { room.scene.remove(spotA, spotB, spotA.target, spotB.target); }
  room = E.room = NS.buildRoom(id, on);
  room.scene.add(spotA, spotB, spotA.target, spotB.target);
  cam.fov = room.cam.fov; cam.position.set(...room.cam.p); cam.up.set(0, 1, 0); cam.lookAt(...room.cam.at); if (room.cam.roll) cam.rotateZ(room.cam.roll); cam.updateMatrixWorld(true);
  if (!keepView) Object.assign(E.view, { z: 1, cx: .5, cy: .5 });
  fView = null; bView = renderRect(); E.n = 0; E.ready = false;
};
E.retake = () => { if (!room) return; if (E.n >= MIN) { const f = F; F = back; back = f; if (P !== back && Q !== back) { if (P === F) P = f; else Q = f; } fView = bView; } bView = renderRect(); E.n = 0; };

function pass(mat, target) { fs.material = mat; R.setRenderTarget(target); R.render(fs, fsCam); }
const basis = (n, a, b) => { a.set(Math.abs(n.y) > .9 ? 1 : 0, Math.abs(n.y) > .9 ? 0 : 1, 0).cross(n).normalize(); b.copy(n).cross(a); };
function aimSpot(s, p, n, col, I) { s.position.copy(p); s.target.position.copy(p).addScaledVector(n, 1); if (Math.abs(n.y) > .99) s.target.position.x += .001; s.color.copy(col); s.intensity = I; }
const N = new T.Vector3(), A = new T.Vector3(), Bv = new T.Vector3(), hp = new T.Vector3(), hn = new T.Vector3(), hc = new T.Color(), nm = new T.Matrix3();

function sample() {
  const i = E.n, Ls = room.lights, L = Ls[i % Ls.length], k = Math.floor(i / Ls.length) + 1;
  const r1 = (k * .7548776662 + .13 * (i % Ls.length)) % 1, r2 = (k * .5698402910 + .31 * (i % Ls.length)) % 1, r3 = (i * .6180339887 + .5) % 1, r4 = (i * .4142135623 + .25) % 1;
  N.set(...L.n); basis(N, A, Bv);
  v1.set(...L.p).addScaledVector(A, (r1 - .5) * L.w).addScaledVector(Bv, (r2 - .5) * L.d);
  const lc = L.col || (L.col = new T.Color(L.c));
  aimSpot(spotA, v1, N, lc, L.I * Ls.length);
  const ph = r3 * 6.2832, sr = Math.sqrt(r4);
  v2.copy(N).multiplyScalar(Math.sqrt(1 - r4)).addScaledVector(A, sr * Math.cos(ph)).addScaledVector(Bv, sr * Math.sin(ph)).normalize();
  ray.set(v1, v2); ray.near = .1;
  const hit = ray.intersectObjects(room.solid, false)[0];
  if (hit) {
    hn.copy(hit.face.normal).applyMatrix3(nm.getNormalMatrix(hit.object.matrixWorld)).normalize(); hp.copy(hit.point).addScaledVector(hn, .12);
    const m = hit.object.material; hc.copy(m.color || lc).multiplyScalar(m.userData.k || 1).multiply(lc);
    aimSpot(spotB, hp, hn, hc, L.I * Ls.length * 1.25);
  } else spotB.intensity = 0;
  R.shadowMap.needsUpdate = true;
  const jx = ((i * .7548776662) % 1 - .5) * bView[2], jy = ((i * .5698402910) % 1 - .5) * bView[3];
  aim(cam, bView, jx, jy);
  if (room.mirror) {
    const m = room.mirror; v3.set(...m.n); if (m.rough) v3.add(v1.set(r1 - .5, r2 - .5, r3 - .5).multiplyScalar(m.rough)).normalize();
    const d = v3.x * m.p[0] + v3.y * m.p[1] + v3.z * m.p[2], a = v3;
    const Rm = new T.Matrix4().set(1 - 2 * a.x * a.x, -2 * a.x * a.y, -2 * a.x * a.z, 2 * d * a.x, -2 * a.x * a.y, 1 - 2 * a.y * a.y, -2 * a.y * a.z, 2 * d * a.y, -2 * a.x * a.z, -2 * a.y * a.z, 1 - 2 * a.z * a.z, 2 * d * a.z, 0, 0, 0, 1);
    vcam.matrix.copy(Rm).multiply(cam.matrixWorld).multiply(new T.Matrix4().makeScale(-1, 1, 1)); vcam.matrixWorldNeedsUpdate = true;
    vcam.projectionMatrix.copy(cam.projectionMatrix); vcam.projectionMatrix.elements[8] *= -1; vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();
    m.hide.forEach(o => o.visible = false); m.only.forEach(o => o.visible = true);
    R.setRenderTarget(M); R.clear(); R.render(room.scene, vcam);
    m.hide.forEach(o => o.visible = true); m.only.forEach(o => o.visible = false);
    R.shadowMap.needsUpdate = m.only.length > 0;
  }
  R.setRenderTarget(S); R.clear(); R.render(room.scene, cam);
  const dst = back === P ? Q : P;
  accM.uniforms.t.value = S.texture; accM.uniforms.p.value = back.texture; accM.uniforms.k.value = 1 / (i + 1);
  pass(accM, dst); back = dst; E.n++;
  if (E.n >= MIN) E.ready = true;
}
E.step = k => { if (!room) return; while (k-- > 0 && E.n < MAX) sample(); };
E.draw = dt => {
  time += dt; if (!room) return;
  const useBack = E.n >= MIN, tex = useBack ? back : fView ? F : null, v = useBack ? bView : fView, u = postM.uniforms;
  if (tex) {
    blitM.uniforms.t.value = tex.texture; pass(blitM, C);
    if (room.dyn) { room.tick(E, time); aim(cam, v, 0, 0); R.setRenderTarget(C); R.render(room.dyn, cam); }
  }
  const r = E.rect(); u.t.value = C.texture; u.vr.value.set(...r); if (v) u.tr.value.set(...v);
  u.time.value = time; u.noise.value = tex ? E.noise : 1; u.dim.value = E.dim * (room.gain || 1); u.bright.value = E.bright; u.calm.value = E.calm ? 1 : 0;
  pass(postM, null);
};
// Feed position (0..1, y down) to lens-corrected frame position (y up).
E.toFrame = (x, y) => { const r = E.rect(); return lens(r[0] + x * r[2], r[1] + (1 - y) * r[3]); };
// Project a world box to a frame rect.
E.boxOf = ([x, y, z, s, sy]) => {
  cam.clearViewOffset(); let b = [9, 9, -9, -9];
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { v1.set(x + i * s, y + j * (sy || s), z + k * s).project(cam); const a = v1.x / 2 + .5, c = v1.y / 2 + .5; b = [Math.min(b[0], a), Math.min(b[1], c), Math.max(b[2], a), Math.max(b[3], c)]; }
  return b;
};
})();
