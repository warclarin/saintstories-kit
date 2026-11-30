// three.js for St. Edmund Campion: the road to Tyburn, ALL-3D (browser module; build.mjs copies it to work/<slug>/bg3d.mjs).
//   cHook    grey dawn Tudor street: three priests on hurdles dragged toward the triple gallows   [anglia, base raid]
//   cOxford  golden Oxford spires: young Campion speaks, the queen smiles, then soldiers           [anglia, base abbey]
//   cPort    red-sky harbour, carracks: Campion as a jewel merchant, the hidden chalice           [anglia, base arrive]
//   cLyford  night at Lyford Grange: the gatehouse hide opens, three priests inside                [anglia, base oak]
//   cTower   the Tower: Campion on the rack, a mitre and gold offered                               [cathedral, base choice]
//   cTrial   Westminster Hall: four candles for four debates, the scarlet judge                     [cathedral, base hook]
//   cGallows Tyburn at dusk: the cart under the triple gallows, the answer, the light               [anglia, base hook]
//   cGlory   glory sky: Campion with Sherwin and Briant, palms and halos                            [anglia, base glory]
// Exported for later reels: tudorHouse3d tyburnTree3d spire3d whiteTower3d carrack3d hurdle3d rack3d gatehouse3d cart3d
//   jewelCase3d chalice3d priceOffered.
import * as THREE from './three.module.min.js';
window.BG3D_MANUAL = true;
const B = await import('./bakhita.bg3d.js');
const { glowTex, canvasTex, lam, glowMat, atScreen } = B;
const prevLib = window.BG3D_LIB;
window.BG3D_LIB = true;
const E = await import('./edmund.bg3d.js');
const K = await import('./conrad.bg3d.js');
const A3 = await import('./andrew3d.bg3d.js');
window.BG3D_LIB = prevLib;
const { torch3d, lightBeam } = A3;
const { hd3d, setLight, paint, dark, light, mix } = await import('./hd3d.js');
const VARS = window.BG3D_VARS || {}, TT = VARS.T || {};
const tt = (i, k, d) => (TT[i] && Number.isFinite(TT[i][k]) ? TT[i][k] : d);
let VOICE = null;
try { const r = await fetch('./voice_env.json'); if (r.ok) VOICE = await r.json(); } catch { /* syllable mouth */ }
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, u) => a + (b - a) * u;
const put = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const ball = (r, m, sx = 1, sy = 1, sz = 1) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); b.scale.set(sx, sy, sz); return b; };
const cyl = (r0, r1, h, m, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m);
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const GLOW = glowTex([[0, 'rgba(255,236,190,1)'], [0.25, 'rgba(255,200,120,.7)'], [1, 'rgba(255,170,90,0)']]);
const WHITE = glowTex([[0, 'rgba(255,255,250,1)'], [0.3, 'rgba(255,246,220,.6)'], [1, 'rgba(255,240,210,0)']]);
const SHADOW = glowTex([[0, 'rgba(20,12,20,.5)'], [1, 'rgba(20,12,20,0)']]);
const glowSprite = (tex, s, op = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); return m; };
const shadow = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: SHADOW, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; return m; };
const S = 1.45;   // adult scale (about 4.2 tall); face centre y 3.65 standing
const GOLD = '#f2c46b';
const JES = { top: '#2a2630', plain: true, belt: '#1a1620', trim: '#1a1620', mantle: null, iris: '#4a3a2a', beard: null, age: 'mid' };
const KIND = {
  campion: { ...JES, skin: '#e6bc98', hair: '#5a3e2a', hairStyle: 'short' },
  campionGown: { ...JES, mantle: '#22202a', lining: '#a8282e', skin: '#e6bc98', hair: '#5a3e2a', hairStyle: 'short', age: 'young' },
  campionMerchant: { top: '#7a3a4a', mantle: '#2e3e5e', lining: '#c8a060', trim: GOLD, belt: '#5a3a22', skin: '#e6bc98', hair: '#5a3e2a', hairStyle: 'short', beard: null, age: 'mid', iris: '#4a3a2a', hat: 'bonnet' },
  sherwin: { ...JES, skin: '#e2b48f', hair: '#3a2618', hairStyle: 'curly', age: 'young' },
  briant: { ...JES, skin: '#efc6a2', hair: '#8a5a2e', hairStyle: 'short', age: 'young' },
  chap0: { ...JES, skin: '#d9a47e', hair: '#2a1c14', hairStyle: 'short', beard: '#2a1c14', beardStyle: 'short' },
  chap1: { ...JES, skin: '#e2b48f', hair: '#6a5a4a', hairStyle: 'old', age: 'old' },
  queen: { top: '#f0e6d0', mantle: '#8a1e2a', lining: GOLD, trim: GOLD, belt: GOLD, skin: '#f4dcc8', hair: '#c0582a', hairStyle: 'long', beard: null, age: 'mid', iris: '#4a5a6a', hat: 'crown', ruff: true },
  lord: { top: '#3a2a4a', mantle: '#1e1a24', lining: '#8a6a3a', trim: GOLD, belt: '#c8963e', skin: '#e8bc9a', hair: '#6a5a4a', beard: '#7a6a5a', beardStyle: 'short', age: 'mid', iris: '#3a2a20', ruff: true, hat: 'bonnet' },
  spy: { top: '#5a4a3a', plain: true, mantle: '#3a3028', lining: '#5a4a3a', belt: '#2a2018', skin: '#e2b48f', hair: '#3a2a1e', hairStyle: 'short', beard: '#3a2a1e', beardStyle: 'short', age: 'mid', iris: '#3a2a20' },
  sheriff: { top: '#1e1a22', mantle: '#2a2430', lining: '#5a4a5a', trim: GOLD, belt: '#c8963e', skin: '#e2b48f', hair: '#4a3a2e', beard: '#4a3a2e', beardStyle: 'full', age: 'mid', iris: '#3a2a20', ruff: true, hat: 'bonnet' },
  judge: { top: '#a8282e', plain: true, mantle: '#8a1e24', lining: '#f6f0e2', trim: '#f6f0e2', belt: false, skin: '#e8c4a4', hair: '#cfc8bc', hairStyle: 'old', beard: '#d8d0c4', beardStyle: 'long', age: 'old', iris: '#3a2a20', ruff: true },
  ...Object.fromEntries([['#e2b48f', '#bdb6ac', '#cfc8bc', 'old', 'full'], ['#d9a47e', '#3a2a1e', '#3a2a1e', 'mid', 'short']].map(([skin, hair, beard, age, beardStyle], i) => ['scholar' + i,
    { top: '#1e1a22', plain: true, mantle: '#1e1a22', lining: '#3a3440', belt: '#141018', skin, hair, hairStyle: age === 'old' ? 'old' : 'short', beard, beardStyle, age, iris: '#3a2a20', ruff: true }])),
  ...Object.fromEntries([['#d9a47e', '#2a1c14', null], ['#c48a5f', '#3a2618', '#3a2618'], ['#e2b48f', '#5a3a22', '#5a3a22']].map(([skin, hair, beard], i) => ['sol' + i,
    { top: '#7a2e34', plain: true, mantle: null, belt: '#3a2a22', trim: '#c8a050', skin, hair, hairStyle: 'short', beard, beardStyle: beard ? 'short' : null, age: i ? 'mid' : 'young', iris: '#3a2a20', hat: 'morion' }])),
  ...Object.fromEntries([['#8a5a3a', '#3a2618', '#c48a5f'], ['#5a6a8a', '#2a1c14', '#d9a47e'], ['#7a7a4a', '#5a3a22', '#b8805a'], ['#9a4a3a', '#8a7a6a', '#dcae88']].map(([top, hair, skin], i) => ['town' + i,
    { top, plain: true, mantle: i === 1 ? '#6a4a3a' : null, belt: '#4a3020', trim: dark(top, 0.2), skin, hair, hairStyle: i % 2 ? 'curly' : 'short', beard: i === 1 ? null : hair, beardStyle: i === 1 ? null : 'short', age: i === 3 ? 'old' : 'mid', iris: '#3a2a20', hat: i === 2 ? 'bonnet' : undefined }])),
  ...Object.fromEntries([['#6a7a9a', '#f2ece0', '#d9a47e'], ['#9a6a4a', '#e8dcc8', '#c48a5f']].map(([top, veil, skin], i) => ['wom' + i,
    { top, mantle: dark(top, 0.2), lining: light(top, 0.2), veil, veilHair: 'hidden', belt: false, skin, hair: '#3a2618', beard: null, age: 'mid', iris: '#3a2a20' }])),
};
let PH = 0;
async function person(scene, kind, [x, y, z], o = {}) {
  const ch = await hd3d({ ...KIND[kind], s: S, ph: (PH++ * 0.618) % 1, ...o });
  const holder = new THREE.Group(); holder.add(ch.group); ch.group.position.set(x, y, z); scene.add(holder);
  ch.holder = holder; return ch;
}
async function crowd(scene, places, { kinds = ['town0', 'wom0', 'town1', 'town2', 'wom1', 'town3'], faceTo = [0, -17], ...o } = {}) {
  return Promise.all(places.map(([x, z, extra = {}], k) => person(scene, kinds[k % kinds.length], [x, 0, z], { baseYaw: yawTo([x, z], faceTo) + (k % 2 ? 0.12 : -0.1), energy: 0.9 + (k % 3) * 0.1, ...o, ...extra })));
}
// lying figure, face up, head toward -x, feet at (x, y, z)
const QB = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)));
const lie = (ch, x, y, z) => { ch.group.position.set(0, 0, 0); ch.holder.position.set(x, y, z); ch.holder.quaternion.copy(QB); ch.P && (ch.P.baseYaw = 0); };
const LIGHTDIR = { l: [-0.65, 0.55, 0.5], r: [0.65, 0.55, 0.5], top: [0, 0.85, 0.5], back: [0, 0.6, -0.4] };
function sceneLight(name) { const L = (VARS.light || {})[name]; return L ? { dir: LIGHTDIR[L.from] || LIGHTDIR.l, tint: mix('#ffffff', L.tint, Math.min(1, L.amt * 2.2)), rim: L.rim } : { dir: LIGHTDIR.l }; }
const voiceFor = (name) => { const cv = document.querySelector(`canvas.bg3d[data-bg3d="${name}"]`), Z = cv ? +cv.closest('.scene').dataset.zero || 0 : 0; return VOICE ? { ...VOICE, at: -Z } : undefined; };
function shot(name, v, keys, people, extra) {   // 9:16 needs ~1.45x camera distance for full figures (cu keys keep theirs)
  const rig = camSpline(v.cam, keys.map((k) => (k.cu ? k : { ...k, r: k.r * 1.45 }))), L = sceneLight(name), up = v.update;
  return { scene: v.scene, cam: v.cam, people, update(t) { up.call(v, t, 0); setLight(L); rig(t); for (const p of people) p.update(t, v.cam); extra && extra(t, L); } };
}
function camSpline(cam, keys) {   // as cuthbert_all3d: one smooth monotone curve through every key, slow drift after the last
  const K = keys.map((k) => ({ fov: 46, ...k })), n = K.length, ts = K.map((k) => k.t);
  const vals = K.map((k) => [...k.look, k.r, k.a, k.e, k.fov]);
  const slope = (i) => vals[i + 1].map((v, c) => (v - vals[i][c]) / Math.max(1e-3, ts[i + 1] - ts[i]));
  const M = vals.map((_, i) => vals[i].map((_, c) => {
    if (i === 0 || i === n - 1) return 0;
    const d0 = slope(i - 1)[c], d1 = slope(i)[c];
    if (d0 * d1 <= 0) return 0;
    const m = (d0 + d1) / 2, lim = 3 * Math.min(Math.abs(d0), Math.abs(d1)); return Math.sign(m) * Math.min(Math.abs(m), lim);
  }));
  const pose = (v) => {
    const [lx, ly, lz, r, a, e, fov] = v, ar = (a * Math.PI) / 180, er = (e * Math.PI) / 180;
    cam.position.set(lx + r * Math.cos(er) * Math.sin(ar), ly + r * Math.sin(er), lz + r * Math.cos(er) * Math.cos(ar));
    cam.up.set(0, 1, 0); cam.lookAt(lx, ly, lz);
    if (Math.abs(cam.fov - fov) > 1e-3) { cam.fov = fov; cam.updateProjectionMatrix(); }
  };
  return (t) => {
    if (n === 1 || t <= ts[0]) { const v = [...vals[0]]; if (n === 1) { v[4] += 0.5 * t; v[3] *= 1 - 0.006 * t; } return pose(v); }
    if (t >= ts[n - 1]) { const d = t - ts[n - 1], v = [...vals[n - 1]]; v[4] += 0.5 * (d * d) / (d + 1.5); v[3] *= 1 - 0.006 * d; return pose(v); }
    let i = 0; while (i + 1 < n - 1 && t >= ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    pose(vals[i].map((p0, c) => h00 * p0 + h10 * h * M[i][c] + h01 * vals[i + 1][c] + h11 * h * M[i + 1][c]));
  };
}

// ---------------------------------------------------------------- Tudor parts
const plasterTex = (seed, beam = '#3a2a22', wall = '#e8dcc4') => canvasTex(256, 256, (g, w, h) => {
  const r = rng(seed);
  g.fillStyle = wall; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(120,100,80,${0.04 + r() * 0.06})`; g.fillRect(r() * w, r() * h, 6 + r() * 20, 4 + r() * 10); }
  g.fillStyle = beam;
  g.fillRect(0, 0, w, 14); g.fillRect(0, h - 18, w, 18); g.fillRect(0, h / 2 - 6, w, 12);
  for (let x = 0; x <= w; x += w / 4) g.fillRect(x - 6, 0, 12, h);
  g.lineWidth = 9; g.strokeStyle = beam;
  g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w / 4, 0); g.moveTo(w, h / 2); g.lineTo(w * 0.75, 0); g.stroke();
  g.fillStyle = 'rgba(40,30,20,.25)'; g.fillRect(0, h - 40, w, 22);   // grime at the base
});
const tileTex = (seed, c = '#6a3a2e') => canvasTex(128, 128, (g, w, h) => {
  const r = rng(seed); g.fillStyle = c; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 10) for (let x = (y / 10) % 2 ? 0 : 8; x < w; x += 16) { g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.12})`; g.fillRect(x, y, 15, 2); g.fillStyle = `rgba(255,220,180,${r() * 0.08})`; g.fillRect(x + 2, y + 3, 10, 4); }
});
const stoneTex = (seed, c = '#cfc4ae') => canvasTex(256, 256, (g, w, h) => {
  const r = rng(seed); g.fillStyle = c; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -12 : 0; x < w; x += 26) { g.fillStyle = `rgba(60,50,40,${0.06 + r() * 0.1})`; g.fillRect(x, y, 25, 15); g.fillStyle = 'rgba(60,50,40,.22)'; g.fillRect(x, y + 15, 26, 1.5); }
  g.fillStyle = 'rgba(70,90,50,.18)'; g.fillRect(0, h - 30, w, 30);   // moss at the foot
});
const tbox = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
const beamBetween = (a, b, r, mat) => {
  const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat);
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
};

/** A timber-framed Tudor house: plastered ground floor, jettied upper storey, steep tiled roof, chimney, lit windows. Base at y 0. */
export function tudorHouse3d({ w = 6, d = 5, h = 3.6, seed = 1, lit = 0.8, wall = '#e8dcc4', roof = '#6a3a2e' } = {}) {
  const r = rng(seed), g = new THREE.Group();
  const tex = plasterTex(seed, '#3a2a22', wall); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const mat = lam('#ffffff', { map: tex });
  g.add(tbox(w, h, d, mat, 0, h / 2, 0));
  g.add(tbox(w + 0.7, h * 0.95, d + 0.7, mat, 0, h + h * 0.475, 0));                                   // jetty
  g.add(tbox(w + 0.9, 0.25, d + 0.9, lam('#3a2a22'), 0, h + 0.05, 0));                                // floor beam
  const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 1.25, 4), lam('#ffffff', { map: tileTex(seed + 3, roof) }));
  rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); rf.position.y = h * 1.95 + h * 0.62; g.add(rf);
  g.add(tbox(0.8, h * 1.1, 0.8, lam('#8a4a36'), w * 0.25 * (r() > 0.5 ? 1 : -1), h * 2.6, 0));            // chimney
  const wm = lit > 0 ? glowMat('#ffc880', lit) : lam('#2a2228');
  for (let k = -1; k <= 1; k += 2) { g.add(tbox(0.9, 0.8, 0.05, wm, k * w * 0.25, h * 1.5, (d + 0.7) / 2 + 0.03)); }
  g.add(tbox(1.1, 0.9, 0.05, wm, w * 0.2, h * 0.55, d / 2 + 0.03));
  g.add(tbox(1.0, 1.9, 0.06, lam('#4a3020'), -w * 0.2, 0.95, d / 2 + 0.03));                          // door
  g.rotation.y = (r() - 0.5) * 0.3; g.scale.setScalar(0.9 + r() * 0.25);
  return g;
}

/** The "Tyburn tree": three posts in a triangle joined by three cross-beams at the top. Base at y 0. */
export function tyburnTree3d({ h = 6.5, r = 2.6, wood = '#3a2a22' } = {}) {
  const g = new THREE.Group(), m = lam(wood), tops = [];
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + (k * 2 * Math.PI) / 3, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, h, 8), m); post.position.set(x, h / 2, z); g.add(post);
    tops.push(new THREE.Vector3(x, h - 0.25, z));
  }
  for (let k = 0; k < 3; k++) g.add(beamBetween(tops[k].clone().multiplyScalar(1.12).setY(h - 0.25), tops[(k + 1) % 3].clone().multiplyScalar(1.12).setY(h - 0.25), 0.2, m));
  return g;
}

/** A Gothic spire on a square tower (Oxford colleges, St Paul's). Base at y 0. */
export function spire3d({ h = 14, stone = '#d8c8a8', lit = 0 } = {}) {
  const g = new THREE.Group(), m = lam('#ffffff', { map: stoneTex(7, stone) });
  g.add(tbox(2.4, h * 0.45, 2.4, m, 0, h * 0.225, 0));
  const sp = new THREE.Mesh(new THREE.ConeGeometry(1.4, h * 0.55, 8), lam(stone)); sp.position.y = h * 0.45 + h * 0.275; g.add(sp);
  for (const [x, z] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.6, 6), lam(stone)); p.position.set(x, h * 0.45 + 0.8, z); g.add(p); }
  g.add(tbox(0.5, 1.1, 0.05, lit ? glowMat('#ffd090', lit) : lam('#3a3040'), 0, h * 0.3, 1.23));
  return g;
}

/** The White Tower: square keep, four corner turrets with lead caps, battlements, slit windows. Base at y 0. */
export function whiteTower3d({ stone = '#e0d6c2' } = {}) {
  const g = new THREE.Group(), m = lam('#ffffff', { map: stoneTex(11, stone) });
  g.add(tbox(12, 10, 10, m, 0, 5, 0));
  for (let k = 0; k < 10; k++) g.add(tbox(0.7, 0.7, 0.7, m, -5.5 + k * 1.22, 10.35, 5));
  for (const [x, z] of [[-6, -5], [6, -5], [-6, 5], [6, 5]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 12.5, 12), m); t.position.set(x, 6.25, z); g.add(t);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam('#6a7078')); cap.position.set(x, 12.5, z); cap.scale.y = 1.4; g.add(cap);
  }
  for (let k = 0; k < 4; k++) g.add(tbox(0.35, 1.2, 0.05, lam('#2a2430'), -4 + k * 2.6, 6.5, 5.03));
  return g;
}

/** A Tudor carrack: dark hull, high fore and aft castles, three masts, cream sails with the St George cross. Waterline at y 0. */
export function carrack3d({ hull = '#4a3226' } = {}) {
  const g = new THREE.Group(), hm = lam(hull), dk = lam('#2e2018');
  const hb = tbox(9, 2.2, 2.8, hm, 0, 0.6, 0); g.add(hb);
  g.add(tbox(2.6, 1.8, 2.9, hm, -3.6, 2.4, 0)); g.add(tbox(2, 1.3, 2.7, hm, 3.6, 2.1, 0));
  g.add(tbox(9.2, 0.25, 2.9, lam('#c89a4a'), 0, 1.6, 0));                                             // gilded rail
  const sail = lam('#ffffff', { map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#efe4cc'; c.fillRect(0, 0, w, h); c.fillStyle = '#b8323a'; c.fillRect(w / 2 - 9, 0, 18, h); c.fillRect(0, h / 2 - 9, w, 18); }), side: THREE.DoubleSide });
  [[-2.4, 7, 2.6], [0.8, 8.5, 3.2], [3.4, 6, 2.2]].forEach(([x, mh, sw]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, mh, 6), dk); mast.position.set(x, 1.6 + mh / 2, 0); g.add(mast);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw * 0.8), sail); s.position.set(x, 1.6 + mh * 0.62, 0.2); g.add(s);
  });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), lam('#b8323a', { side: THREE.DoubleSide })); flag.position.set(1.4, 10.4, 0); g.add(flag);
  g.rotation.y = 0.35;
  return g;
}

// ---------------------------------------------------------------- placing parts on a set
/** Put obj with its base at screen (sx, sy), dist units in front of the set's start camera; s = scale. */
const place = (v, obj, sx, sy, dist, s = 1) => { const p = atScreen(v.cam, sx, sy, dist); obj.position.copy(p); obj.scale.multiplyScalar(s); v.scene.add(obj); return obj; };
const houses = (v, row, seed = 1, lit = 0.8) => row.forEach(([sx, sy, dist, s], k) => place(v, tudorHouse3d({ seed: seed + k * 7, lit, w: 5 + (k % 3), roof: k % 2 ? '#5a4a44' : '#6a3a2e' }), sx, sy, dist, s));


// ---------------------------------------------------------------- story props (paint(), so they match the people)
const WOOD = '#6a4a2e';
/** A wicker hurdle (the frame condemned men were dragged on): two rails, cross slats, woven withies; along x, at y 0. */
export function hurdle3d({ len = 4.8, w = 1.5 } = {}) {
  const g = new THREE.Group(), wm = paint(WOOD), wk = paint('#9a7a4a'), wd = paint('#5a3e26');
  for (const s of [-1, 1]) g.add(put(box(len, 0.14, 0.14, wm), 0, 0.2, s * w / 2));
  for (let k = 0; k < 8; k++) g.add(put(box(0.1, 0.1, w, wd), -len / 2 + 0.2 + k * (len - 0.4) / 7, 0.22, 0));
  for (let k = 0; k < 9; k++) g.add(put(box(len - 0.3, 0.05, 0.08, k % 2 ? wk : wd), 0, 0.27, -w / 2 + 0.15 + k * (w - 0.3) / 8));
  const rope = put(cyl(0.035, 0.035, 9, paint('#c8a870'), 6), -len / 2 - 4.4, 0.25, 0); rope.rotation.z = Math.PI / 2 - 0.03; g.add(rope);
  return g;
}
/** The rack: a long frame on four legs, a roller at each end with spoked handles, ropes to the middle; along x, top at y 1.05. */
export function rack3d({ len = 5.0, w = 1.4 } = {}) {
  const g = new THREE.Group(), wm = paint(WOOD), wd = paint('#4a3220'), rm = paint('#c8a870');
  for (const s of [-1, 1]) g.add(put(box(len, 0.2, 0.18, wm), 0, 1.0, s * w / 2));
  for (const x of [-1, 1]) for (const s of [-1, 1]) g.add(put(box(0.18, 1.0, 0.18, wd), x * (len / 2 - 0.2), 0.5, s * w / 2));
  for (let k = 0; k < 5; k++) g.add(put(box(0.12, 0.08, w, wd), -len / 2 + 0.6 + k * (len - 1.2) / 4, 0.95, 0));
  for (const x of [-1, 1]) {
    const rl = put(cyl(0.16, 0.16, w + 0.4, wd, 10), x * (len / 2 - 0.15), 1.15, 0); rl.rotation.x = Math.PI / 2; g.add(rl);
    for (let k = 0; k < 4; k++) { const sp = put(box(0.07, 0.9, 0.07, wm), x * (len / 2 - 0.15), 1.15, (w / 2 + 0.25)); sp.rotation.z = k * Math.PI / 4; g.add(sp); }
    const rp = put(cyl(0.03, 0.03, 0.9, rm, 6), x * (len / 2 - 0.65), 1.18, 0); rp.rotation.z = Math.PI / 2; g.add(rp);
  }
  return g;
}
/** Lyford's gatehouse: stone piers and lintel, a plastered timber room above with the priests' hide behind a plank panel.
 *  Returns { group, panel, floorY }: panel hinges at its foot and falls outward (set(t, at)). Faces +z. */
export function gatehouse3d() {
  const g = new THREE.Group(), st = lam('#ffffff', { map: stoneTex(5, '#b8ac98') });
  for (const s of [-1, 1]) g.add(tbox(1.8, 4.4, 2.8, st, s * 2.7, 2.2, 0));
  g.add(tbox(7.2, 0.8, 2.8, st, 0, 4.8, 0));
  const ptex = plasterTex(9, '#3a2a22', '#d8ccb4'); const pm = lam('#ffffff', { map: ptex });
  g.add(tbox(7.4, 2.2, 0.2, pm, 0, 6.3, -1.3)); for (const s of [-1, 1]) g.add(tbox(0.2, 2.2, 2.8, pm, s * 3.6, 6.3, 0));
  for (const s of [-1, 1]) g.add(tbox(1.9, 2.2, 0.2, pm, s * 2.75, 6.3, 1.4));
  g.add(tbox(3.6, 0.5, 0.2, pm, 0, 7.15, 1.4));
  g.add(tbox(3.6, 0.1, 2.6, paint('#5a4030'), 0, 5.25, 0));                                           // the hide's floor
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.4, 4), lam('#ffffff', { map: tileTex(4, '#5a4a44') })); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.55); roof.position.y = 8.6; g.add(roof);
  const hinge = new THREE.Group(); hinge.position.set(0, 5.2, 1.45); g.add(hinge);
  const pl = paint('#7a5a3a'), pd = paint('#5a3e26');
  for (let k = 0; k < 5; k++) hinge.add(put(box(0.7, 1.7, 0.1, k % 2 ? pl : pd), -1.44 + k * 0.72, 0.85, 0));
  const slit = glowSprite(GLOW, 0.9, 0.0); slit.position.set(0.36, 6.1, 1.6); g.add(slit);            // light between two planks
  return { group: g, floorY: 5.3, set(t, at) { const u = sm((t - at) / 0.55); hinge.rotation.x = u * 1.45; slit.material.opacity = (1 - u) * (0.55 + 0.25 * Math.sin(t * 9)); } };
}
/** An open cart (the condemned stood on it under the gallows): plank bed on two big wheels. Bed top y 1.15. Along x. */
export function cart3d() {
  const g = new THREE.Group(), wm = paint(WOOD), wd = paint('#4a3220');
  g.add(put(box(3.8, 0.2, 2.2, wm), 0, 1.05, 0));
  for (const s of [-1, 1]) { g.add(put(box(3.8, 0.4, 0.1, wd), 0, 1.35, s * 1.1)); const wh = put(new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 6, 20), wd), 0.4, 0.85, s * 1.2); g.add(wh);
    for (let k = 0; k < 4; k++) { const sp = put(box(0.06, 1.6, 0.06, wm), 0.4, 0.85, s * 1.2); sp.rotation.z = k * Math.PI / 4; g.add(sp); } }
  for (const s of [-1, 1]) { const sh = put(box(3, 0.1, 0.1, wd), -3.2, 0.7, s * 0.6); sh.rotation.z = -0.2; g.add(sh); }
  return g;
}
const gilt = () => paint('#e8b850', { rimAmt: 0.5 });
/** A merchant's jewel case on a barrel: open lid, red velvet, glinting gems. Returns { group, set(t) }. Base y 0. */
export function jewelCase3d() {
  const g = new THREE.Group(), wd = paint('#4a2e1e');
  g.add(put(cyl(0.5, 0.55, 1.2, paint('#7a5232'), 12), 0, 0.6, 0));
  g.add(put(box(1.0, 0.3, 0.7, wd), 0, 1.35, 0)); g.add(put(box(0.9, 0.05, 0.6, paint('#8a1e2a')), 0, 1.5, 0));
  const lid = put(box(1.0, 0.06, 0.7, wd), 0, 1.75, -0.4); lid.rotation.x = -1.3; g.add(lid);
  const cols = ['#e83a4a', '#3a8ae8', '#3ac87a', '#f2c46b', '#c86ae8', '#e8e8f8'], gl = [];
  cols.forEach((c, k) => { const gem = put(ball(0.07 + (k % 2) * 0.03, paint(c, { rimAmt: 0.8 })), -0.32 + (k % 3) * 0.3, 1.56, -0.12 + Math.floor(k / 3) * 0.24); g.add(gem);
    const sp = glowSprite(WHITE, 0.3, 0); sp.position.copy(gem.position).add(new THREE.Vector3(0, 0.08, 0.05)); g.add(sp); gl.push(sp); });
  return { group: g, set(t, on = 1) { gl.forEach((s, k) => { s.material.opacity = on * Math.max(0, Math.sin(t * 3 + k * 1.7)) * 0.9; }); } };
}
/** A gold chalice with a soft glow (the Mass he carried). Base y 0, ~0.8 tall. */
export function chalice3d() {
  const g = new THREE.Group(), m = gilt();
  g.add(put(cyl(0.22, 0.26, 0.06, m, 16), 0, 0.03, 0)); g.add(put(cyl(0.05, 0.07, 0.4, m, 10), 0, 0.26, 0)); g.add(put(ball(0.08, m), 0, 0.3, 0));
  g.add(put(cyl(0.22, 0.08, 0.3, m, 16), 0, 0.6, 0));
  const gl = glowSprite(GLOW, 1.6, 0.7); gl.position.y = 0.7; g.add(gl); g.userData.glow = gl;
  return g;
}
/** A mitre on a red cushion, and a bag of gold beside it (the price offered). Base y 0. */
export function priceOffered() {
  const g = new THREE.Group();
  g.add(put(box(0.9, 0.18, 0.7, paint('#a8202a')), 0, 0.09, 0));
  const sh = new THREE.Shape(); sh.moveTo(-0.3, 0); sh.lineTo(-0.34, 0.56); sh.quadraticCurveTo(-0.18, 0.9, 0, 1.02); sh.quadraticCurveTo(0.18, 0.9, 0.34, 0.56); sh.lineTo(0.3, 0); sh.closePath();
  const mi = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 2 }), paint('#f4ead2')); mi.position.set(0, 0.18, -0.09); g.add(mi);
  g.add(put(box(0.07, 0.95, 0.3, gilt()), 0, 0.66, 0)); g.add(put(box(0.66, 0.07, 0.3, gilt()), 0, 0.5, 0));
  const bag = put(ball(0.32, paint('#7a5232'), 1, 0.9, 1), 0.85, 0.3, 0.1); g.add(bag); g.add(put(ball(0.08, paint('#c8a870'), 1.6, 0.8, 1.6), 0.85, 0.58, 0.1));
  for (let k = 0; k < 5; k++) g.add(put(cyl(0.09, 0.09, 0.03, gilt(), 12), 0.55 + k * 0.14, 0.03 + (k % 2) * 0.03, 0.42 - (k % 3) * 0.08));
  const gl = glowSprite(GLOW, 2.4, 0); gl.position.y = 0.7; g.add(gl); g.userData.glow = gl;
  return g;
}
const table3d = (w = 2.4, d = 1.1, h = 1.3) => { const g = new THREE.Group(), wm = paint(WOOD), wd = paint('#4a3220'); g.add(put(box(w, 0.12, d, wm), 0, h, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(put(box(0.12, h, 0.12, wd), x * (w / 2 - 0.15), h / 2, z * (d / 2 - 0.12)));
  g.add(put(box(w * 0.98, 0.04, d * 0.6, paint('#2e4a3a')), 0, h + 0.08, 0)); return g; };
/** count candles lit one by one from `at`, `gap` s apart. */
function candles(sc, n, x0, dx, y, z, at, gap) {
  const L = []; for (let k = 0; k < n; k++) { const x = x0 + k * dx; sc.add(put(cyl(0.06, 0.07, 0.42, paint('#f4ead2'), 8), x, y + 0.21, z));
    const f = glowSprite(GLOW, 0.9, 0), c = glowSprite(WHITE, 0.3, 0); f.position.set(x, y + 0.55, z); c.position.set(x, y + 0.5, z); sc.add(f); sc.add(c); L.push([f, c]); }
  return { set(t) { L.forEach(([f, c], k) => { const u = sm((t - at - k * gap) / 0.15) * (1 + 0.1 * Math.sin(t * 13 + k)); f.material.opacity = 0.9 * u; c.material.opacity = u; }); } };
}
/** A noose hanging from a beam end at (x, top, z), down to y0. */
function noose(sc, x, top, y0, z) { const rm = paint('#c8a870'); sc.add(put(cyl(0.035, 0.035, top - y0, rm, 6), x, (top + y0) / 2, z));
  const ring = put(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 14), rm), x, y0 - 0.2, z); sc.add(ring); }
const sparkleRise = (sc, x, z, n = 40, seed = 3) => { const r = rng(seed), S2 = []; for (let k = 0; k < n; k++) { const s = glowSprite(GLOW, 0.25 + r() * 0.2, 0); s.userData = { x: x + (r() - 0.5) * 8, z: z + (r() - 0.5) * 5, sp: 0.6 + r(), ph: r() * 10 }; sc.add(s); S2.push(s); }
  return { set(t, k = 1) { for (const s of S2) { const u = s.userData, yy = (t * u.sp + u.ph) % 9; s.position.set(u.x, yy, u.z); s.material.opacity = k * 0.8 * Math.sin(Math.PI * yy / 9); } } }; };

// ---------------------------------------------------------------- sets (Tudor dressing on anglia / cathedral)
const ang = (name, extra, dress) => { const v = E.anglia(name, { ships: [], move: 'push', ...extra }); dress && dress(v); return v; };
const STONE = { wall: '#8a8478', col: '#a8a090', floorA: '#8a8072', floorB: '#4a4440', ceil: '#221c1a', fog: '#2a2628', bg: [[0, '#100c10'], [1, '#2a2226']],
  hemi: ['#c8b8a8', '#1a1416', 0.9], key: '#ffb070', win: '#a8b0c8', shaft: 0.06, apse: 0.4, bigFlames: true, air: 'dust' };
const hall = (name, extra) => { window.__conradMode = name; return K.cathedral(name, { ...STONE, ...extra }); };
const street = (sc, side, z0, z1, seed, lit = 0.6) => { const r = rng(seed); for (let z = z0; z > z1; z -= 7 + r() * 2) { const h = tudorHouse3d({ seed: seed + Math.round(z), lit, w: 5 + r() * 2, roof: r() > 0.5 ? '#5a4a44' : '#6a3a2e' });
  h.position.set(side * (11 + r() * 2), 0, z); h.rotation.y = side > 0 ? -Math.PI / 2 + (r() - 0.5) * 0.2 : Math.PI / 2 + (r() - 0.5) * 0.2; sc.add(h); } };

// ==== scenes
const FACE = 3.65, HEADL = 3.55;   // standing face height; head distance from the feet of a lying figure (S 1.45)

// 0 · Tyburn road at grey dawn: three hurdles dragged left through a Tudor street, the triple gallows ahead in the haze;
//     close above Campion's face (bound, praying); "gallows": the camera rises to show the street and the gallows;
//     "prayed": down to his face, tender; "This is": he looks up at us, the halo fades in.
async function cHook() {
  const name = 'cHook', v = ang(name, { base: 'raid', smoke: [[860, 1120, 300, 1], [120, 1125, 380, 0.8]], air: 'dust' }), sc = v.scene;
  const T = { lo: tt(0, 'lo', 1.9), ga: tt(0, 'ga', 2.6), pr: tt(0, 'pr', 3.4), qu: tt(0, 'qu', 4.2), th: tt(0, 'th', 5.5) };
  street(sc, -1, 2, -60, 3); street(sc, 1, -2, -60, 9);
  const tree = tyburnTree3d(); tree.position.set(-14, 0, -52); tree.scale.setScalar(1.5); sc.add(tree);
  const sp = spire3d({ h: 26, stone: '#b8b0a0' }); sp.position.set(18, 0, -120); sp.scale.setScalar(1.6); sc.add(sp);
  const drag = (t) => -0.32 * t;   // they move left
  const H = [[2.8, -15, 'campion'], [4.6, -19.2, 'sherwin'], [7.0, -23, 'briant']].map(([x, z, k]) => { const h = hurdle3d(); h.position.set(x - 2.0, 0, z); sc.add(h); return { h, x, z, k }; });
  const lying = await Promise.all(H.map(({ x, z, k }, i) => person(sc, k, [0, 0, 0], { mood: i ? [[0, 'peaceful']] : [[0, 'determined'], [T.pr, 'tender'], [T.th, 'tender']],
    look: i ? [[0, [0, 0.6]]] : [[0, [0.2, 0.7]], [T.pr, [0, 0.9]], [T.th - 0.2, 'cam']], pose: 'pray', halo: i ? false : T.th + 0.25 })));
  lying.forEach((ch, i) => lie(ch, H[i].x, 0.38, H[i].z));
  const guards = await Promise.all([[8.4, -11.2, 'sol0'], [9.6, -19.4, 'sol1']].map(([x, z, k]) => person(sc, k, [x, 0, z], { baseYaw: -Math.PI / 2,
    walk: [[0, 9, [x, z], [x - 2.9, z]]], mood: 'stern', poseR: 'staff', propR: 'stick' })));
  const folk = await crowd(sc, [[-6.5, -8.6], [-8.8, -12.5], [5.8, -8.2], [8.6, -11], [-9.6, -21], [10, -24]], { faceTo: [0, -15], mood: [[0, 'sad'], [T.pr, 'surprised']], look: [[0, lying[0]]] });
  const hx = (t) => H[0].x - HEADL + drag(t);
  const keys = [
    { cu: true, t: 0, look: [hx(0) + 1.2, 0.8, -15], r: 8.2, a: 64, e: 42, fov: 42 },
    { t: T.ga + 0.3, look: [2, 1.2, -19], r: 12, a: -18, e: 18, fov: 46 },
    { cu: true, t: T.pr + 0.5, look: [hx(T.pr + 0.5) + 1.3, 0.8, -15], r: 7.6, a: 66, e: 40, fov: 40 },
    { cu: true, t: T.th + 0.4, look: [hx(T.th + 0.4) + 0.9, 0.8, -15], r: 6.8, a: 70, e: 44, fov: 38 }];
  return shot(name, v, keys, [...lying, ...guards, ...folk], (t) => {
    H.forEach(({ h, x }, i) => { h.position.x = x - 2.0 + drag(t); lying[i].holder.position.x = x + drag(t); h.position.y = lying[i].holder.position.y - 0.38 + 0.03 * Math.sin(t * 6 + i); });
    lying.forEach((ch, i) => { ch.holder.position.y = 0.38 + 0.03 * Math.sin(t * 6 + i); });
  });
}

// 1 · Oxford in gold: young Campion in his gown, speaking; the crowned queen on a low dais smiles ("admired");
//     "Now": her face hardens, soldiers march in behind her, Campion's smile fades ("outlaws").
async function cOxford() {
  const name = 'cOxford', v = ang(name, { base: 'abbey', abbey: [760, 1110, 240, 0], air: 'gold' }), sc = v.scene;
  const T = { qu: tt(1, 'qu', 0.4), ox: tt(1, 'ox', 1.6), no: tt(1, 'no', 2.7), ou: tt(1, 'ou', 4.5) };
  [[-14, -46, 15], [-4, -62, 19], [16, -50, 16]].forEach(([x, z, h], k) => { const s = spire3d({ h, lit: 0.7 }); s.position.set(x, 0, z); sc.add(s); });
  street(sc, -1, -2, -34, 21, 0.8); street(sc, 1, -6, -34, 27, 0.8);
  sc.add(put(box(3.4, 0.5, 2.8, paint('#8a2a30')), 2.1, 0.25, -16.0));   // the queen's dais
  const caP = [-1.5, -14.6], quP = [1.9, -15.8];
  const ca = await person(sc, 'campionGown', [caP[0], 0, caP[1]], { baseYaw: yawTo(caP, quP) * 0.45, mood: [[0, 'happy'], [T.ox, 'joy'], [T.no + 0.2, 'worried']],
    look: [[0, [0, 0.1]], [T.ox, 'cam'], [T.no + 0.2, [0.4, 0]]], poseR: [[0, 'welcome'], [T.qu, 'bless'], [T.no, 'rest']], poseL: [[0, 'hold'], [T.no, 'rest']], talk: [[0, T.no]] });
  const qu = await person(sc, 'queen', [quP[0], 0.5, quP[1]], { baseYaw: yawTo(quP, caP), mood: [[0, 'happy'], [T.qu, 'joy'], [T.no, 'stern']],
    look: [[0, ca], [T.no + 0.3, [-0.2, 0]]], poseR: [[0, 'rest'], [T.qu, 'praise'], [T.no, 'rest']], poseL: [[0, 'heart'], [T.no, 'rest']] });
  const so = await Promise.all([[12, -18.5], [13, -15.2]].map(([x, z], k) => person(sc, 'sol' + k, [x, 0, z], { baseYaw: -Math.PI / 2,
    walk: [[T.no, T.ou + 0.4, [x, z], [x - 6.6 + k * 0.4, z]]], mood: 'stern', poseR: 'staff', propR: 'stick' })));
  const sch = await crowd(sc, [[-4.8, -19.6, {}], [-6.6, -17.4, {}], [-2.4, -21.4, {}]], { kinds: ['scholar0', 'scholar1', 'scholar0'], faceTo: caP, mood: [[0, 'happy'], [T.no, 'worried']], look: [[0, ca]] });
  const keys = [
    { t: 0, look: [0.2, 3.3, -15.2], r: 8.4, a: 4, e: 4, fov: 44 },
    { t: T.ox + 0.3, look: [caP[0] + 0.5, FACE - 0.3, caP[1]], r: 6.4, a: 22, e: 3, fov: 42 },
    { t: T.ou + 0.2, look: [1.6, 3.4, -16], r: 10.5, a: -10, e: 5, fov: 46 }];
  return shot(name, v, keys, [ca, qu, ...so, ...sch], () => {});
}

// 2 · A harbour under a red sky, a carrack with St George sails: Campion as a jewel merchant (feathered bonnet) walks in;
//     a customs officer stops him at a barrel; "jewel merchant": the case glitters, the officer is charmed and waves him on;
//     "secret Masses": the officer walks off, a gold chalice rises glowing from under the gems, Campion turns to us.
async function cPort() {
  const name = 'cPort', v = ang(name, { base: 'arrive', beach: true, smoke: [[160, 1130, 260, 0.7]], air: 'dust' }), sc = v.scene;
  const T = { je: tt(2, 'je', 1.6), jm: tt(2, 'jm', 3.0), se: tt(2, 'se', 5.0) };
  const sh = carrack3d(); sh.position.set(22, -2.3, -110); sh.scale.setScalar(2.6); sc.add(sh);
  const sh2 = carrack3d({ hull: '#3a2a24' }); sh2.position.set(-26, -2.3, -90); sh2.scale.setScalar(2.0); sc.add(sh2);
  street(sc, -1, -6, -30, 31, 0.7);
  for (let k = 0; k < 4; k++) sc.add(put(cyl(0.5, 0.55, 1.2, paint(k % 2 ? '#7a5232' : '#6a4a2e'), 12), 7 + (k % 2) * 1.1, 0.6, -18 - k * 0.9));   // barrels on the quay
  const jc = jewelCase3d(); jc.group.position.set(0.4, 0, -14.2); sc.add(jc.group);
  const ch = chalice3d(); ch.position.set(0.4, 1.4, -14.2); ch.scale.setScalar(0.01); sc.add(ch);
  const caP0 = [-9, -14.6], caP1 = [-1.3, -14.6], ofP = [2.6, -15.0];
  const ca = await person(sc, 'campionMerchant', [caP0[0], 0, caP0[1]], { baseYaw: Math.PI / 2, walk: [[0, T.je + 0.2, caP0, caP1]], face: [[0, 0], [T.je + 0.3, -0.5], [T.se + 0.2, -1.2]],
    mood: [[0, 'determined'], [T.jm, 'happy'], [T.se, 'tender']], look: [[0, [0, 0]], [T.je + 0.3, [0.6, 0]], [T.se + 0.3, 'cam']], poseR: [[0, 'rest'], [T.je + 0.3, 'welcome'], [T.se, 'heart']] });
  const of = await person(sc, 'sol2', [ofP[0], 0, ofP[1]], { baseYaw: yawTo(ofP, caP1), walk: [[T.se - 0.1, T.se + 2.6, ofP, [9.5, -19]]],
    mood: [[0, 'stern'], [T.jm, 'surprised'], [T.jm + 0.8, 'happy']], look: [[0, ca], [T.jm, [-0.2, 0.5]], [T.jm + 0.9, ca]], poseR: [[0, 'reach'], [T.jm + 0.8, 'welcome'], [T.se, 'rest']] });
  const keys = [
    { t: 0, look: [-5, 3.2, -14.6], r: 12, a: 18, e: 5, fov: 46 },
    { t: T.jm, look: [0.6, 2.8, -14.5], r: 8.6, a: 6, e: 12, fov: 44 },
    { cu: true, t: T.se + 0.6, look: [-0.6, 3.1, -14.4], r: 7.4, a: -10, e: 6, fov: 42 }];
  return shot(name, v, keys, [ca, of], (t) => {
    jc.set(t, 1 - sm((t - T.se) / 0.6)); sh.rotation.z = 0.015 * Math.sin(t * 0.9); sh2.rotation.z = 0.015 * Math.sin(t * 0.8 + 1);
    const u = sm((t - T.se) / 0.8); ch.scale.setScalar(Math.max(0.01, u)); ch.position.y = 1.45 + 0.35 * u; ch.userData.glow.material.opacity = 0.75 * u;
  });
}

// 3 · Lyford Grange at night: the spy points up at the gatehouse; soldiers with torches march in; "hiding hole": the plank
//     panel above the gate falls, three priests lie side by side in the hide, Campion in front; "The hunt": close on his face.
async function cLyford() {
  const name = 'cLyford', v = ang(name, { base: 'oak', wood: false, stars: 140, air: 'dust', smoke: [[640, 1110, 200, 0.6]],
    sky: [[0, '#0a0c22'], [0.3, '#1a1e44'], [0.48, '#3a3a66'], [0.56, '#5a5272'], [1, '#5a5272']], fog: '#2a2a44', hemi: ['#8890c0', '#1a1424', 0.8] }), sc = v.scene;
  const T = { sp: tt(3, 'sp', 0.4), so: tt(3, 'so', 1.8), hh: tt(3, 'hh', 3.6), hu: tt(3, 'hu', 5.1) };
  const gh = gatehouse3d(); gh.group.position.set(0, 0, -20); sc.add(gh.group);
  for (const [x, z, s] of [[-12, -26, 1.6], [12, -27, 1.5], [-22, -40, 1.8]]) { const h = tudorHouse3d({ seed: Math.round(x + 50), lit: 1, w: 7 }); h.position.set(x, 0, z); h.scale.setScalar(s); sc.add(h); }
  for (let k = 0; k < 5; k++) sc.add(E.oak3d(-34 + k * 17, -60 - (k % 2) * 20, 14 + (k % 3) * 4, 60 + k, { leaves: ['#2a3a2e', '#33402e', '#26322a'] }));
  const tor = [torch3d(sc, -3.9, 0, -18.2, 2.4), torch3d(sc, 3.9, 0, -18.2, 2.4)];
  const hl = glowSprite(GLOW, 5, 0); hl.position.set(-0.6, 6.4, -18.6); sc.add(hl);
  const hide = await Promise.all([['chap0', -0.75], ['chap1', -0.05], ['campion', 0.65]].map(([k, dz], i) => person(sc, k, [0, 0, 0], { mood: [[0, 'worried'], [T.hu, i === 2 ? 'determined' : 'sad']],
    look: [[0, [0.3, 0.6]], [T.hh + 0.5, i === 2 ? [0.6, 0.2] : [0.3, 0.5]], [T.hu + 0.1, i === 2 ? 'cam' : [0.3, 0.4]]], pose: 'pray' })));
  hide.forEach((ch, i) => lie(ch, 2.9, gh.floorY, -20 + [-0.75, -0.05, 0.65][i]));
  const spP = [-4.2, -12.6];
  const spy = await person(sc, 'spy', [spP[0], 0, spP[1]], { baseYaw: 0.4, mood: [[0, 'stern']], look: [[0, [0.3, 0.7]]], poseR: [[0, 'rest'], [T.sp, 'point']] });
  const so = await Promise.all([[12, -14.4], [13.4, -16.6], [14.6, -13]].map(([x, z], k) => person(sc, 'sol' + k, [x, 0, z], { baseYaw: -Math.PI / 2,
    walk: [[T.so - 0.3, T.hh - 0.1, [x, z], [x - 9.4 + k * 0.8, z - 1]]], face: [[0, 0], [T.hh, -0.8]], mood: [[0, 'stern'], [T.hh + 0.4, 'surprised'], [T.hu, 'stern']],
    look: [[0, [0, 0]], [T.hh, [0, 0.8]]], poseR: [[0, 'staff'], [T.hh + 0.3, 'point']], propR: [[0, 'stick'], [T.hh + 0.3, 'candle']] })));
  const keys = [
    { t: 0, look: [-1.2, 4.2, -17], r: 13, a: -12, e: 2, fov: 46 },
    { t: T.so + 0.6, look: [1.5, 3.6, -16.5], r: 13.5, a: 14, e: 3, fov: 46 },
    { cu: true, t: T.hh + 0.7, look: [-0.3, 5.9, -19.6], r: 8.5, a: -4, e: 18, fov: 42 },
    { cu: true, t: T.hu + 0.3, look: [-0.5, 5.8, -19.5], r: 7.6, a: -8, e: 22, fov: 42 }];
  return shot(name, v, keys, [...hide, spy, ...so], (t) => { gh.set(t, T.hh); tor.forEach((x) => x.set(t)); hl.material.opacity = 0.3 * sm((t - T.hh - 0.2) / 0.5); });
}

// 4 · The Tower: cold stone, torchlight. Campion stretched on the rack ("racked", pain); "offered": a courtier in a ruff steps in
//     beside a table with a mitre on a cushion and a bag of gold; "Archbishop": the mitre glows; "He refused": Campion turns
//     his face to the courtier, resolute; the courtier scowls.
async function cTower() {
  const name = 'cTower', v = hall(name, { base: 'choice' }), sc = v.scene;
  const T = { to: tt(4, 'to', 0.4), ra: tt(4, 'ra', 1.2), of: tt(4, 'of', 2.4), ar: tt(4, 'ar', 3.6), fa: tt(4, 'fa', 5.8), re: tt(4, 're', 6.7) };
  const rk = rack3d(); rk.position.set(-0.6, 0, -16); sc.add(rk);
  const ca = await person(sc, 'campion', [0, 0, 0], { mood: [[0, 'peaceful'], [T.ra, 'pain'], [T.of + 0.6, 'sad'], [T.re, 'determined']],
    look: [[0, [0, 0.7]], [T.of + 0.6, [0.5, 0.4]], [T.re - 0.2, [0.9, 0.2]]], pose: 'raise' });
  lie(ca, 1.6, 1.12, -16);
  const tb = table3d(1.8, 1.0, 1.2); tb.position.set(1.0, 0, -18.6); sc.add(tb);
  const pr = priceOffered(); pr.position.set(0.8, 1.32, -18.6); sc.add(pr);
  const lP0 = [7, -19.4], lP1 = [2.8, -19.4];
  const lord = await person(sc, 'lord', [lP0[0], 0, lP0[1]], { baseYaw: -Math.PI / 2, walk: [[T.of - 0.6, T.of + 0.6, lP0, lP1]], face: [[0, 0], [T.of + 0.7, -0.3]],
    mood: [[0, 'stern'], [T.of + 0.6, 'happy'], [T.re + 0.3, 'stern']], look: [[0, [0, 0]], [T.of + 0.7, ca]], poseR: [[0, 'rest'], [T.ar, 'welcome'], [T.re + 0.3, 'fist']] });
  const gd = await person(sc, 'sol1', [-5.2, 0, -19.6], { baseYaw: 0.5, mood: 'stern', look: [[0, ca]], poseR: 'staff', propR: 'stick' });
  const tor = [torch3d(sc, -3.4, 0, -19.5, 3.2), torch3d(sc, 6, 0, -19.5, 3.2)];
  const keys = [
    { cu: true, t: 0, look: [-0.6, 1.8, -16.6], r: 8.6, a: 58, e: 32, fov: 42 },
    { cu: true, t: T.ra + 0.3, look: [-1.6, 1.5, -16], r: 6.8, a: 64, e: 40, fov: 40 },
    { t: T.ar + 0.1, look: [1.2, 2.6, -18.4], r: 8.5, a: 30, e: 12, fov: 44 },
    { cu: true, t: T.re + 0.3, look: [-1.9, 1.5, -16], r: 6.6, a: 62, e: 38, fov: 40 }];
  return shot(name, v, keys, [ca, lord, gd], (t) => { tor.forEach((x) => x.set(t)); pr.userData.glow.material.opacity = 0.8 * sm((t - T.ar) / 0.5) * (1 - 0.6 * sm((t - T.re) / 0.6)); });
}

// 5 · Westminster Hall: Campion stands alone, weak ("Still weak", worried); "debated": he points, two scholars in ruffs point
//     back; "four times": four candles light one by one; "sentenced": the scarlet judge on the high bench raises his hand.
async function cTrial() {
  const name = 'cTrial', v = hall(name, { base: 'hook', wall: '#a89880', col: '#c0b098', floorA: '#a89276', floorB: '#5e4a3a', fog: '#4a3628', bg: [[0, '#1a1210'], [1, '#4a3424']],
    hemi: ['#ffd8b0', '#2a1e18', 1.2], key: '#ffc890', win: '#ffd9a0', shaft: 0.12, apse: 0.9, bigFlames: false }), sc = v.scene;
  const T = { we: tt(5, 'we', 0.1), de: tt(5, 'de', 1.0), fo: tt(5, 'fo', 2.6), se: tt(5, 'se', 3.7) };
  const tb = table3d(3.2, 1.2, 1.25); tb.position.set(1.4, 0, -13.2); sc.add(tb);
  const cn = candles(sc, 4, 0.35, 0.7, 1.35, -13.2, T.fo, 0.28);
  sc.add(put(box(5, 2.2, 1.6, paint('#5a3a28')), 0, 1.1, -21)); sc.add(put(box(5.2, 0.2, 1.8, paint('#7a5232')), 0, 2.25, -21));   // the high bench
  const caP = [-2.4, -13.4];
  const ca = await person(sc, 'campion', [caP[0], 0, caP[1]], { baseYaw: 0.5, mood: [[0, 'worried'], [T.de, 'determined'], [T.se + 0.3, 'sad'], [T.se + 1.4, 'peaceful']],
    look: [[0, [0, -0.3]], [T.de, [0.8, 0]], [T.se + 0.2, [0.2, 0.4]]], poseR: [[0, 'rest'], [T.de, 'point'], [T.se, 'heart']], poseL: [[0, 'heart'], [T.de, 'rest']] });
  const sch = await Promise.all([[4.2, -14.8, 'scholar0'], [5.4, -12.4, 'scholar1']].map(([x, z, k]) => person(sc, k, [x, 0, z], { baseYaw: yawTo([x, z], caP),
    mood: [[0, 'stern'], [T.fo + 1, 'surprised'], [T.se, 'stern']], look: [[0, ca]], poseR: [[0, 'rest'], [T.de + 0.4, 'point'], [T.se, 'rest']] })));
  const jd = await person(sc, 'judge', [0, 2.35, -21.4], { mood: 'stern', look: [[0, ca]], poseR: [[0, 'rest'], [T.se, 'raise']] });
  const keys = [
    { cu: true, t: 0, look: [caP[0], FACE - 0.1, caP[1]], r: 5.2, a: 22, e: 0, fov: 40 },
    { t: T.de + 0.3, look: [1.2, 3.2, -13.8], r: 9.5, a: 4, e: 6, fov: 44 },
    { t: T.fo + 0.8, look: [0.2, 2.6, -13.6], r: 9.0, a: 26, e: 10, fov: 44 },
    { t: T.se + 0.5, look: [-0.6, 4.4, -18], r: 10.5, a: 10, e: 2, fov: 46 }];
  return shot(name, v, keys, [ca, ...sch, jd], (t) => cn.set(t));
}

// 6 · Tyburn at stormy dusk: Campion stands on the cart under the triple gallows, a noose hanging beside him; the sheriff
//     below asks ("asked"); he answers, close ("Elizabeth, your queen and my queen"); "They could kill him": light pours down on
//     him, the halo fades in, the camera cranes up with him into the light.
async function cGallows() {
  const name = 'cGallows', v = ang(name, { base: 'hook', smoke: [[200, 1120, 320, 1], [960, 1125, 360, 0.8]], air: 'dust' }), sc = v.scene;
  const T = { as: tt(6, 'as', 1.5), an: tt(6, 'an', 3.2), el: tt(6, 'el', 4.4), my: tt(6, 'my', 6.4), ki: tt(6, 'ki', 7.8), ha: tt(6, 'ha', 10) };
  const tree = tyburnTree3d(); tree.position.set(0.4, 0, -17.2); tree.rotation.y = Math.PI / 3; tree.scale.setScalar(1.45); sc.add(tree);
  const ct = cart3d(); ct.position.set(0, 0, -16.2); sc.add(ct);
  noose(sc, -1.4, 9.0, 6.6, -16.6);
  street(sc, -1, -6, -50, 51, 0.7); street(sc, 1, -10, -50, 57, 0.7);
  const caP = [0.4, -16.2];
  const ca = await person(sc, 'campion', [caP[0], 1.15, caP[1]], { mood: [[0, 'peaceful'], [T.as + 0.4, 'tender'], [T.ki, 'peaceful']],
    look: [[0, [0.2, 0.5]], [T.as + 0.3, [-0.7, -0.3]], [T.el, [-0.4, -0.2]], [T.ki, [0, 0.8]]], pose: [[0, 'pray'], [T.el, 'welcome'], [T.ki, 'pray']],
    talk: [[T.el, T.ki - 0.25]], voice: voiceFor(name), halo: T.ki + 0.4 });
  const shP = [-4.2, -12.4];
  const sh = await person(sc, 'sheriff', [shP[0], 0, shP[1]], { baseYaw: yawTo(shP, caP), mood: [[0, 'stern'], [T.my, 'surprised']], look: [[0, ca]], poseR: [[0, 'staff'], [T.as, 'point'], [T.an, 'staff']], propR: 'stick' });
  const folk = await crowd(sc, [[4.6, -11.2], [6.8, -13.6], [-7.6, -15.6], [2.4, -9.4], [8.6, -17.6], [-9.4, -11.4]], { faceTo: caP, mood: [[0, 'sad'], [T.my, 'surprised'], [T.ki, 'awe']], look: [[0, ca]] });
  const lb = lightBeam(sc, caP[0], caP[1], { y: 6, r0: 2.6, r1: 5.5 });
  const keys = [
    { t: 0, look: [0, 4.6, -16.5], r: 11.5, a: 8, e: -4, fov: 46 },
    { t: T.as + 0.4, look: [-2.2, 3.6, -14], r: 10, a: -24, e: 2, fov: 44 },
    { cu: true, t: T.el + 0.4, look: [caP[0], FACE + 1.15, caP[1]], r: 5.4, a: -6, e: -4, fov: 40 },
    { cu: true, t: T.my + 0.6, look: [caP[0], FACE + 1.1, caP[1]], r: 4.8, a: 4, e: -6, fov: 38 },
    { t: T.ha, look: [caP[0], 6.4, caP[1]], r: 9.5, a: 6, e: -14, fov: 46 }];
  return shot(name, v, keys, [ca, sh, ...folk], (t) => lb.set(t, sm((t - T.ki) / 1.2)));
}

// 7 · Glory over London: Campion in his cassock with the martyr's palm, halo; his two companions walk in with palms ("saint");
//     "feast": golden sparks rise; "Saint Edmund Campion": he turns to us and blesses.
async function cGlory() {
  const name = 'cGlory', v = ang(name, { base: 'glory', abbey: [800, 1080, 420, 1] }), sc = v.scene;
  const T = { po: tt(7, 'po', 0.1), fe: tt(7, 'fe', 2.8), sa: tt(7, 'sa', 5.1), pf: tt(7, 'pf', 6.6) };
  [[-18, -70, 18], [14, -84, 22]].forEach(([x, z, h]) => { const s = spire3d({ h, lit: 0.9 }); s.position.set(x, 0, z); s.scale.setScalar(1.4); sc.add(s); });
  const sp = sparkleRise(sc, 0, -15, 46, 5);
  const caP = [0, -15];
  const ca = await person(sc, 'campion', [caP[0], 0, caP[1]], { mood: [[0, 'awe'], [T.fe, 'happy'], [T.sa, 'tender']], look: [[0, [0, 0.6]], [T.fe, [0.4, 0.2]], [T.sa - 0.1, 'cam']],
    poseR: [[0, 'heart'], [T.sa, 'bless']], poseL: [[0, 'pray'], [T.sa, 'rest']], halo: true });
  const co = await Promise.all([[-8, -17.2, 'sherwin', -3.2], [8, -17.4, 'briant', 3.2]].map(([x, z, k, x1]) => person(sc, k, [x, 0, z], { baseYaw: x < 0 ? Math.PI / 2 : -Math.PI / 2,
    walk: [[T.po, T.fe + 0.2, [x, z], [x1, z]]], face: [[0, 0], [T.fe + 0.3, x < 0 ? -1.2 : 1.2]], mood: [[0, 'happy'], [T.sa, 'tender']], look: [[0, [0, 0.3]], [T.fe + 0.3, ca]],
    poseR: 'hold', propR: 'palm', halo: true })));
  const keys = [
    { t: 0, look: [0, 3.4, -15.5], r: 11.5, a: 0, e: 2, fov: 46 },
    { t: T.fe + 0.3, look: [0, 3.6, -15.8], r: 12, a: -10, e: 4, fov: 46 },
    { cu: true, t: T.sa + 0.4, look: [0, FACE - 0.3, -15], r: 8.6, a: 4, e: 2, fov: 42 }];
  return shot(name, v, keys, [ca, ...co], (t) => sp.set(t, 0.3 + 0.7 * sm((t - T.fe) / 0.8)));
}

const MAKERS = { cHook, cOxford, cPort, cLyford, cTower, cTrial, cGallows, cGlory };
export const BUILD = MAKERS;

if (!window.BG3D_LIB) {
  const cvs = [...document.querySelectorAll('canvas.bg3d')];
  const views = [];
  for (const cv of cvs) {   // each canvas builds its own world (scene 0 has a second copy for the loop)
    const sc = cv.closest('.scene'), renderer = B.newRenderer(cv);
    const Z = +sc.dataset.zero, Cs = +sc.dataset.start, D = +sc.dataset.duration, v = await BUILD[cv.dataset.bg3d]();
    views.push({ renderer, v, Z, active: (T) => T >= Cs - 0.05 && T <= Cs + D + 0.05 });
  }
  const renderAt = (T) => { for (const w of views) { if (!w.active(T)) continue; w.v.update(Math.max(0, T - w.Z)); w.renderer.render(w.v.scene, w.v.cam); } };
  window.__views = views;   // debugging aid
  window.addEventListener('hf-seek', (e) => renderAt(e.detail.time));
  renderAt(0);
  window.__bg3dDone && window.__bg3dDone();
}
