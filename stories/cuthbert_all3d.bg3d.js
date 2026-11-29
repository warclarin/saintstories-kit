// three.js for St. Cuthbert, ALL-3D (2026-11-29): every person, animal and prop is 3D; the camera glides freely (camSpline,
// keys { t, look, r, a, e, fov, cu }, azimuth 0 = camera on +z of the target, elevation + looks down). Word times: bg3d_vars.T.
//   sSea      night sea at Coldingham, Cuthbert neck-deep praying        [taurica() + nearSea]
//   sOtters   dawn beach, he kneels, two otters warm his feet, a monk watches from the rocks
//   sShepherd night hills, the boy with his sheep sees angels carry a soul up a stream of light   [anglia()]
//   sFarne    Inner Farne: the round cell wall open to the sky; King Egfrid's boat lands, the king kneels
//   sDeath    night on Farne: he lies before the altar of his oratory; a monk raises two candles toward Lindisfarne
//   sTomb     Lindisfarne church: monks lift the tomb lid, the body whole, as if sleeping     [cathedral()]
//   sDurham   longships on the river; four monks carry the coffin; pilgrims walk to Durham on its hill   [anglia()]
//   sGlory    the bishop in glory on the cliff over the sea, otters at his feet, blessing
// Exported for later reels: otter3d, sheep3d, angel3d, lightStream, farneCell, oratory3d, tomb3d, nearSea, rockPile.
import * as THREE from './three.module.min.js';
window.BG3D_MANUAL = true;
const B = await import('./bakhita.bg3d.js');
const { newRenderer, glowTex, sprite, canvasTex } = B;
const prevLib = window.BG3D_LIB;
window.BG3D_LIB = true;
const C = await import('./clement.bg3d.js');
const E = await import('./edmund.bg3d.js');
const N = await import('./andrew.bg3d.js');
const K = await import('./conrad.bg3d.js');
window.BG3D_LIB = prevLib;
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
const add = (m) => { m.material.blending = THREE.AdditiveBlending; m.material.depthWrite = false; return m; };

// ================================================================ props
const S = 1.45;   // adult people scale (≈ 4.3 tall)
/** The sea right in front of the beach: a big plane at y with drifting light streaks; update(t) moves the sheen. */
export function nearSea(scene, { z0 = -20.5, y = -0.25, color = '#2e4466', streak = '255,236,210', op = 0.3 } = {}) {
  const w = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1400), paint(color)); w.rotation.x = -Math.PI / 2; w.position.set(0, y, z0 - 700); scene.add(w);
  const st = canvasTex(256, 256, (c, s) => { const r = rng(7); for (let k = 0; k < 90; k++) { c.fillStyle = `rgba(${streak},${(0.15 + r() * 0.5).toFixed(2)})`; c.fillRect(r() * s, r() * s, 8 + r() * 40, 1 + r() * 1.5); } });
  st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(14, 10);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), new THREE.MeshBasicMaterial({ map: st, transparent: true, opacity: op, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.set(0, y + 0.03, z0 - 150); scene.add(sh);
  return { update(t) { st.offset.x = t * 0.004; st.offset.y = -t * 0.01; } };
}
/** Expanding foam rings on the water around (x, z). */
function ripples(scene, x, y, z, n = 3) {
  const rs = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), new THREE.MeshBasicMaterial({ color: '#e8f0ff', transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.04, z); scene.add(m); return m; });
  return { update(t) { rs.forEach((m, k) => { const u = ((t + k * 2.4 / n) % 2.4) / 2.4; m.scale.setScalar(0.9 + u * 2.6); m.material.opacity = 0.45 * (1 - u); }); } };
}
export function rockPile(scene, x, z, { n = 7, s = 1.2, seed = 3, color = '#7a7468', top = 0 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  for (let k = 0; k < n; k++) { const sz = s * (0.6 + r() * 0.8), rk = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 0), paint(mix(color, '#4a4440', r() * 0.4)));
    rk.scale.y = 0.7; rk.rotation.set(r() * 3, r() * 3, r() * 3); rk.position.set((r() - 0.5) * s * 2.4, sz * 0.4 + (k < n / 2 ? 0 : top * r()), (r() - 0.5) * s * 1.6); g.add(rk); }
  if (top) { const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(s * 1.3, 0), paint(color)); cap.scale.set(1.3, top / (s * 1.3) * 0.75, 1); cap.position.y = top * 0.35; g.add(cap); }
  g.position.set(x, 0, z); scene.add(g); return g;
}
/** A sea otter on all fours, facing +x, ~1.6 long at scale 1. set(t, { walk, nuzzle }) */
export function otter3d(seed = 0) {
  const g = new THREE.Group(), fur = paint('#6e4a2e'), belly = paint('#c09a70'), dk = paint('#2e2018');
  const body = ball(1, fur, 0.62, 0.24, 0.26); body.position.set(0, 0.32, 0); g.add(body);
  g.add(put(ball(1, belly, 0.34, 0.18, 0.21), 0.3, 0.27, 0));
  const head = new THREE.Group(); head.position.set(0.66, 0.46, 0); g.add(head);
  head.add(ball(0.2, fur, 1.15, 0.9, 1)); head.add(put(ball(0.11, belly, 1, 0.8, 1.1), 0.17, -0.05, 0)); head.add(put(ball(0.042, dk), 0.27, -0.02, 0));
  for (const z of [-0.09, 0.09]) { head.add(put(ball(0.03, dk), 0.13, 0.07, z)); head.add(put(ball(0.045, fur, 1, 0.8, 1), -0.03, 0.15, z * 1.6)); }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.8, 10), fur); tail.rotation.z = Math.PI / 2; tail.position.set(-0.95, 0.24, 0); g.add(tail);
  const legs = [[0.38, 0.13], [0.38, -0.13], [-0.36, 0.14], [-0.36, -0.14]].map(([x, z]) => { const l = put(ball(0.08, dk, 1, 1.4, 1), x, 0.1, z); g.add(l); return l; });
  g.add(put(new THREE.Mesh(new THREE.CircleGeometry(0.7, 20), new THREE.MeshBasicMaterial({ color: '#140c10', transparent: true, opacity: 0.22, depthWrite: false })), 0, 0.02, 0)).rotation.x = -Math.PI / 2;
  return { group: g, set(t, { walk = 0, nuzzle = 0 } = {}) {
    const w = t * 9 + seed;
    body.position.y = 0.32 + walk * 0.04 * Math.abs(Math.sin(w));
    legs.forEach((l, k) => { l.position.x = [0.38, 0.38, -0.36, -0.36][k] + walk * 0.08 * Math.sin(w + (k % 2 ? Math.PI : 0) + (k > 1 ? Math.PI / 2 : 0)); });
    head.rotation.z = nuzzle ? -0.35 + 0.12 * Math.sin(t * 3 + seed) : 0.06 * Math.sin(t * 1.7 + seed);
    head.position.y = 0.46 - nuzzle * 0.14;
    tail.rotation.y = 0.3 * Math.sin(t * 2.2 + seed);
  } };
}
/** A woolly sheep facing +x; set(t) grazes. */
export function sheep3d(seed = 0) {
  const g = new THREE.Group(), wool = paint('#efe6d4'), face = paint('#3a3030'), r = rng(seed + 5);
  for (let k = 0; k < 8; k++) g.add(put(ball(0.34 + r() * 0.12, wool), (r() - 0.5) * 0.9, 0.9 + (r() - 0.3) * 0.25, (r() - 0.5) * 0.5));
  const head = new THREE.Group(); head.position.set(0.62, 1.0, 0); g.add(head);
  head.add(ball(0.2, face, 1.3, 0.9, 0.85)); head.add(put(ball(0.2, wool), -0.12, 0.13, 0));
  for (const z of [-0.17, 0.17]) { const e = put(ball(0.08, face, 1.4, 0.45, 0.8), -0.06, 0.06, z); e.rotation.x = z * 2; head.add(e); }
  for (const [x, z] of [[0.35, 0.18], [0.35, -0.18], [-0.35, 0.18], [-0.35, -0.18]]) g.add(put(cyl(0.06, 0.05, 0.7, face, 6), x, 0.35, z));
  return { group: g, set(t) { const u = 0.5 + 0.5 * Math.sin(t * 0.7 + seed * 1.7); head.position.y = 1.0 - 0.45 * sm((u - 0.4) / 0.4); head.rotation.z = -0.6 * sm((u - 0.4) / 0.4); } };
}
/** A small glowing angel (robe, head, halo, wings), unlit; ~2.3 tall at scale 1. */
export function angel3d() {
  const g = new THREE.Group(), robe = new THREE.MeshBasicMaterial({ color: '#fff6e4', transparent: true }), skin = new THREE.MeshBasicMaterial({ color: '#f6d6b6', transparent: true });
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 16), robe), 0, 0.8, 0)); g.add(put(ball(0.32, skin), 0, 1.85, 0));
  g.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 6, 24), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true })), 0, 2.28, 0)).rotation.x = Math.PI / 2;
  const ws = new THREE.Shape(); ws.moveTo(0, 0); ws.quadraticCurveTo(0.9, 0.5, 1.1, 1.3); ws.quadraticCurveTo(0.5, 0.9, 0, 0.5);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.ShapeGeometry(ws), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, side: THREE.DoubleSide }));
    w.scale.x = s; w.position.set(0, 1.0, -0.2); w.rotation.y = s * 0.35; g.add(w); }
  const gl = sprite(WHITE, 5, 0.6, true); gl.position.y = 1.3; g.add(gl);
  return g;
}
/** A stream of light from the hills up into the night sky, with angels carrying a soul up it. set(t, on) */
export function lightStream(scene, x, z, { h = 190, n = 4 } = {}) {
  const beam = add(new THREE.Mesh(new THREE.CylinderGeometry(7, 15, h, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0, side: THREE.DoubleSide })));
  beam.position.set(x, h / 2 - 20, z); scene.add(beam);
  const core = add(new THREE.Mesh(new THREE.CylinderGeometry(2.5, 5, h, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide })));
  core.position.copy(beam.position); scene.add(core);
  const angels = Array.from({ length: n }, (_, k) => { const a = angel3d(); a.scale.setScalar(10); scene.add(a); return a; });
  const soul = sprite(WHITE, 16, 0, true); scene.add(soul);
  const fade = (g, op) => g.traverse((o) => { if (o.material) { o.material.transparent = true; o.material.opacity = op * (o.userData.op0 ?? (o.userData.op0 = o.material.opacity)); } });
  return { set(t, on, soulAt = 99) {
    const k = sm((t - on) / 1.0);
    beam.material.opacity = 0.16 * k; core.material.opacity = 0.22 * k;
    const rise = Math.max(0, t - on);
    angels.forEach((a, j) => { const ang = (j / n) * Math.PI * 2 + rise * 0.5, y = 14 + rise * 7 + (j % 2) * 8;
      a.position.set(x + Math.sin(ang) * 16, y, z + Math.cos(ang) * 16); a.rotation.y = -ang; fade(a, k); a.visible = k > 0.01; });
    soul.position.set(x, 24 + rise * 7, z); soul.material.opacity = 0.95 * k * (1 + 0.6 * sm((t - soulAt) / 0.5)); soul.scale.setScalar(14 + 8 * sm((t - soulAt) / 0.6));
  } };
}
/** Cuthbert's round cell on Farne: a dry-stone wall higher than a man, open to the sky, a gap toward +z; a turf hut inside. */
export function farneCell(scene, x, z, { r = 3.6, h = 5.2 } = {}) {
  const g = new THREE.Group(), st = paint('#a49a88', { side: THREE.DoubleSide }), st2 = paint('#8e8676', { side: THREE.DoubleSide }), gap = 0.42;
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.25, h, 36, 4, true, gap, Math.PI * 2 - 2 * gap), st); outer.position.y = h / 2; g.add(outer);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.55, r - 0.5, h, 36, 4, true, gap + 0.06, Math.PI * 2 - 2 * gap - 0.12), st2); inner.position.y = h / 2; g.add(inner);
  const capR = (r + r - 0.55) / 2, cap = new THREE.Mesh(new THREE.TorusGeometry(capR, 0.3, 6, 36, Math.PI * 2 - 2 * gap), paint('#b4aa98'));
  cap.rotation.x = Math.PI / 2; cap.rotation.z = -Math.PI / 2 + gap; cap.position.y = h; g.add(cap);
  const rr = rng(11);   // stones texture: darker blocks stuck on the outer face
  for (let k = 0; k < 70; k++) { const a = gap + rr() * (Math.PI * 2 - 2 * gap), y = 0.3 + rr() * (h - 0.6), b = box(0.7 + rr() * 0.5, 0.34, 0.12, paint(mix('#a49a88', '#6e665a', 0.2 + rr() * 0.5)));
    b.position.set(Math.sin(a) * (r + 0.12 + 0.25 * (1 - y / h)), y, Math.cos(a) * (r + 0.12 + 0.25 * (1 - y / h))); b.rotation.y = a; g.add(b); }
  const hut = box(1.6, 1.6, 1.4, paint('#7a6a52')); hut.position.set(-1.6, 0.8, -1.5); g.add(hut);
  const roof = box(1.9, 0.4, 1.7, paint('#5e6e3a')); roof.position.set(-1.6, 1.75, -1.5); g.add(roof);
  g.position.set(x, 0, z); scene.add(g); return g;
}
/** A small stone oratory opened toward the camera (+z): back wall, side walls, turf roof, a stone altar with a candle. */
export function oratory3d(scene, x, z) {
  const g = new THREE.Group(), st = paint('#8e8474'), turf = paint('#4a5a32');
  g.add(put(box(8, 4.8, 0.5, st), 0, 2.4, -3)); g.add(put(box(0.5, 4.8, 6.4, st), -4, 2.4, 0));   // no right wall: the camera swings round that side
  g.add(put(box(9, 0.6, 3.8, turf), 0, 5.0, -1.7));   // half roof: the camera glides over the open front g.add(put(box(8, 0.05, 6, paint('#6a5e4e')), 0, 0.03, 0));
  g.add(put(box(1.6, 1.3, 0.9, paint('#b0a690')), -2.2, 0.65, -2.2)); g.add(put(box(0.28, 0.9, 0.06, paint('#d9b04a')), -2.2, 2.0, -2.6)); g.add(put(box(0.7, 0.06, 0.06, paint('#d9b04a')), -2.2, 2.2, -2.6));
  const cnd = put(cyl(0.06, 0.07, 0.5, paint('#fbf4e2')), -1.8, 1.55, -2.2); g.add(cnd);
  const fl = sprite(GLOW, 1.4, 0.9, true); fl.position.set(-1.8, 1.9, -2.2); g.add(fl);
  const pl = new THREE.PointLight('#ffb870', 30, 14, 1.6); pl.position.set(-1.6, 2.4, -1.4); g.add(pl);
  g.add(put(box(4.8, 0.36, 1.5, paint('#6a5440')), -0.2, 0.18, -0.4));   // the pallet before the altar
  g.position.set(x, 0, z); scene.add(g); return { group: g, set(t) { fl.material.opacity = 0.85 + 0.12 * Math.sin(t * 9); pl.intensity = 28 + 4 * Math.sin(t * 7); } };
}
/** A stone tomb (hollow) with a lid that the monks lift on its back edge; set(t, t0, dur). */
export function tomb3d(scene, x, z) {
  const g = new THREE.Group(), st = paint('#cfc2aa'), dk = paint('#a89a82');
  g.add(put(box(4.8, 0.24, 1.9, dk), 0, 0.12, 0)); for (const s of [-1, 1]) { g.add(put(box(4.8, 1.3, 0.2, st), 0, 0.65, s * 0.85)); g.add(put(box(0.2, 1.3, 1.9, st), s * 2.3, 0.65, 0)); }
  const cross = new THREE.Group(); cross.add(put(box(0.2, 0.04, 1.0, paint('#c8a858')), 0, 0, 0)); cross.add(put(box(0.6, 0.04, 0.2, paint('#c8a858')), 0, 0, -0.15));
  const lid = new THREE.Group(), lb = box(5.0, 0.22, 2.1, paint('#d8ccb4')); lid.add(lb); cross.position.y = 0.13; cross.rotation.y = Math.PI / 2; lid.add(cross);
  const piv = new THREE.Group(); piv.position.set(0, 1.4, -1.05); g.add(piv); lid.position.set(0, 0, 1.05); piv.add(lid);
  const gl = sprite(GLOW, 5, 0, true); gl.position.set(0, 1.8, 0); g.add(gl);
  g.position.set(x, 0, z); scene.add(g);
  return { group: g, set(t, t0, glowAt) { const u = sm((t - t0) / 1.3); piv.rotation.x = -1.25 * u; piv.position.y = 1.4 + 0.25 * u; gl.material.opacity = 0.32 * sm((t - glowAt) / 0.8) * (0.9 + 0.1 * Math.sin(t * 2)); } };
}
const coffinBox = () => { const g = new THREE.Group(); g.add(put(box(4.6, 0.8, 1.3, paint('#8a6038')), 0, 0.4, 0)); g.add(put(box(4.7, 0.12, 1.4, paint('#6a4628')), 0, 0.82, 0));
  g.add(put(box(0.18, 0.05, 1.0, paint('#d9b04a')), 0.4, 0.9, 0)); g.add(put(box(1.0, 0.05, 0.18, paint('#d9b04a')), 0.2, 0.9, 0)); return g; };

// ================================================================ cast
const GOLD = '#f2c46b';
const CUTH = { top: '#8e8070', plain: true, mantle: null, belt: '#4e3a2a', skin: '#e2b48f', hair: '#6a4a30', hairStyle: 'tonsure', beard: '#6a4a30', beardStyle: 'short', age: 'mid', iris: '#3a2a20' };
const KIND = {
  cuth: CUTH,
  cuthYoung: { top: '#7a8656', plain: true, mantle: '#8a6a44', lining: '#a88a5e', belt: '#5a4030', skin: '#e6b893', hair: '#7a5232', hairStyle: 'short', beard: null, age: 'young', iris: '#3a2a20' },
  cuthBishop: { ...CUTH, mantle: '#f2e6c8', lining: GOLD, trim: GOLD, plain: true },
  king: { top: '#34467e', mantle: '#a8202c', lining: GOLD, trim: GOLD, belt: '#c8a050', skin: '#e8bc9a', hair: '#c89a5a', hairStyle: 'short', beard: '#c89a5a', beardStyle: 'short', age: 'young', iris: '#3a4a6a', hat: 'crown' },
  ...Object.fromEntries([['#9a8c78', '#4a3424', '#d9a47e'], ['#857866', '#2a1c14', '#e2b48f'], ['#a89880', '#8a7a6a', '#c99a72'], ['#7e7262', '#5a4030', '#dcae88']]
    .map(([top, hair, skin], i) => ['monk' + i, { top, plain: true, mantle: null, belt: '#4e3a2a', skin, hair, hairStyle: 'tonsure', beard: i % 2 ? null : hair, beardStyle: i % 2 ? null : 'short',
      age: i === 2 ? 'old' : 'mid', iris: '#3a2a20' }])),
  ...Object.fromEntries([['#8a5a3a', '#3a2618', '#c48a5f'], ['#5a6a8a', '#2a1c14', '#d9a47e'], ['#7a7a4a', '#5a3a22', '#b8805a']].map(([top, hair, skin], i) => ['town' + i,
    { top, plain: true, mantle: i === 1 ? '#6a4a3a' : null, belt: '#4a3020', trim: dark(top, 0.2), skin, hair, hairStyle: i % 2 ? 'curly' : 'short', beard: i === 1 ? null : hair, beardStyle: i === 1 ? null : 'short', age: 'mid', iris: '#3a2a20' }])),
  woman0: { top: '#7a4a5a', mantle: '#5a3a46', lining: '#9a6a7a', veil: '#3e3448', veilHair: 'hidden', belt: false, skin: '#d9a47e', hair: '#3a2618', beard: null, age: 'mid', iris: '#3a2a20' },
};
let PH = 0;
async function person(scene, kind, [x, y, z], o = {}) {
  const ch = await hd3d({ ...KIND[kind], s: S, ph: (PH++ * 0.618) % 1, ...o });
  const holder = new THREE.Group(); holder.add(ch.group); ch.group.position.set(x, y, z); scene.add(holder);
  ch.holder = holder; return ch;
}
// lying figure, face up, head toward -x, feet at (x, y, z)
const QB = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)));
const lie = (ch, x, y, z) => { ch.group.position.set(0, 0, 0); ch.holder.position.set(x, y, z); ch.holder.quaternion.copy(QB); ch.P && (ch.P.baseYaw = 0); };

// ================================================================ wiring
const LIGHTDIR = { l: [-0.65, 0.55, 0.5], r: [0.65, 0.55, 0.5], top: [0, 0.85, 0.5], back: [0, 0.6, -0.4] };
function sceneLight(name) { const L = (VARS.light || {})[name]; return L ? { dir: LIGHTDIR[L.from] || LIGHTDIR.l, tint: mix('#ffffff', L.tint, Math.min(1, L.amt * 2.2)), rim: L.rim } : { dir: LIGHTDIR.l }; }
const voiceFor = (name) => { const cv = document.querySelector(`canvas.bg3d[data-bg3d="${name}"]`), Z = cv ? +cv.closest('.scene').dataset.zero || 0 : 0; return VOICE ? { ...VOICE, at: -Z } : undefined; };
function shot(name, v, keys, people, extra) {   // 9:16 needs ~1.45x camera distance for full figures (cu keys keep theirs)
  const rig = camSpline(v.cam, keys.map((k) => (k.cu ? k : { ...k, r: k.r * 1.45 }))), L = sceneLight(name), up = v.update;
  return { scene: v.scene, cam: v.cam, people, update(t) { up.call(v, t, 0); setLight(L); rig(t); for (const p of people) p.update(t, v.cam); extra && extra(t); } };
}
function camSpline(cam, keys) {   // as saturninus_bull_all3d: one smooth monotone curve through every key, slow drift after the last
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
const NORTH = { stone: '#a8a294', near: '#b8a888', water: '#2e4060', ships: [], town: null };
const coast = (name, o) => C.taurica(name, { ...NORTH, ...o });

// ================================================================ scenes
// 0 · Night sea at Coldingham: close on his face above the black water, praying, eyes to the stars; the camera draws back
//     over the waves until he is a small head in the sea under the stars.
async function sSea() {
  const name = 'sSea', v = coast(name, { base: 'hook', beach: true, cliffs: true, stars: 160, sun: [820, 1080, 0.35], rays: { op: 0 },
    sky: [[0, '#0c1030'], [0.22, '#1c2250'], [0.4, '#3a3a6a'], [0.5, '#7a5a78'], [0.56, '#a8707a'], [1, '#a8707a']], fog: '#3a3a5a', hemi: ['#a8b4e8', '#1a1a2a', 1.1], cloudLit: '#8a8ab0', cloudShade: '#2a2a4a' }), sc = v.scene;
  const T = { pr: tt(0, 'pr', 0.6), nd: tt(0, 'nd', 1.6), ns: tt(0, 'ns', 2.9) };
  const sea = nearSea(sc, { color: '#24365a', streak: '200,210,255', op: 0.28 }), rip = ripples(sc, 0, -0.25, -26);
  const cu = await person(sc, 'cuth', [0, -3.2, -26], { baseYaw: 0.12, mood: [[0, 'peaceful'], [T.nd, 'determined'], [T.ns + 0.3, 'peaceful']], look: [[0, [0, 0.45]], [T.nd, [0.25, 0.3]], [T.ns, [0, 0.5]]], pose: 'rest' });
  const keys = [
    { cu: true, t: 0, look: [0, 0.9, -26], r: 6.4, a: 16, e: 4, fov: 40 },
    { cu: true, t: T.nd, look: [0, 1.0, -26], r: 8.4, a: 4, e: 5, fov: 42 },
    { t: T.ns + 0.6, look: [0, 2.6, -28], r: 13, a: -8, e: 6, fov: 46 }];
  return shot(name, v, keys, [cu], (t) => { sea.update(t); rip.update(t); });
}

// 1 · Dawn on the beach: he kneels on the wet sand, two otters run up out of the waves to his feet and nuzzle them; a monk
//     watches from the rocks; on "This is" he looks at us, tender, halo.
async function sOtters() {
  const name = 'sOtters', v = coast(name, { base: 'hook', beach: true, cliffs: true, sun: [760, 1060, 0.9], rays: { op: 0.06, dir: -0.3, spread: 1.0 } }), sc = v.scene;
  const T = { ot: tt(1, 'ot', 0.7), wf: tt(1, 'wf', 1.3), ti: tt(1, 'ti', 2.2) };
  const sea = nearSea(sc, { color: '#3a4a6e', streak: '255,210,170', op: 0.35 });
  rockPile(sc, -9.5, -19.5, { n: 9, s: 1.5, seed: 4, top: 2.2 });
  const cuP = [0, 0, -15];
  const cu = await person(sc, 'cuth', cuP, { baseYaw: 0, kneel: 1, mood: [[0, 'peaceful'], [T.wf, 'tender'], [T.ti, 'happy']], look: [[0, [0, -0.35]], [T.wf, [0, -0.5]], [T.ti, 'cam']],
    pose: 'pray', halo: T.ti + 0.15 });
  const monk = await person(sc, 'monk1', [-9.2, 2.0, -20.4], { baseYaw: 0.75, mood: [[0, 'worried'], [T.ot + 0.3, 'surprised']], look: [[0, cu], [T.ti, [0.6, 0]]], poseL: 'rest', poseR: [[0, 'rest'], [T.ot + 0.3, 'heart']] });
  const ot = [otter3d(0), otter3d(2.1)]; ot.forEach((o) => { o.group.scale.setScalar(1.35); sc.add(o.group); });
  const paths = [[[-2.6, -22.5], [-0.75, -13.7]], [[2.8, -23], [0.8, -13.8]]], arrive = T.ot + 0.5;
  const keys = [
    { t: 0, look: [0, 1.6, -16.5], r: 8.5, a: 10, e: 14, fov: 44 },
    { cu: true, t: T.wf + 0.15, look: [0, 1.5, -14.4], r: 9.4, a: 32, e: 20, fov: 42 },
    { cu: true, t: T.ti, look: [0, 2.55, -15], r: 5.4, a: 0, e: 2, fov: 40 }];
  return shot(name, v, keys, [cu, monk], (t) => {
    sea.update(t);
    ot.forEach((o, k) => { const [[x0, z0], [x1, z1]] = paths[k], u = sm(t / arrive), x = lerp(x0, x1, u), z = lerp(z0, z1, u);
      o.group.position.set(x, -0.5 * (1 - sm(t / 0.5)), z);
      o.group.rotation.y = t < arrive ? Math.atan2(-(z1 - z0), x1 - x0) : Math.atan2(-((cuP[2] + 0.4) - z1), (k ? -0.4 : 0.4) * -1) * 0 + (k ? Math.PI * 0.9 : Math.PI * 0.1);
      o.set(t, { walk: t < arrive ? 1 : 0, nuzzle: t > arrive ? 1 : 0 }); });
  });
}

// 2 · Night on the hills: the young shepherd with his crook among the sheep; a stream of light opens far away and angels carry
//     a soul up it (he looks up in awe); on "So he left" he turns and walks away over the hill, toward Melrose.
async function sShepherd() {
  const name = 'sShepherd', v = E.anglia(name, { base: 'hall', hall: null, ships: [], smoke: [], stars: 170, sun: null, rays: { op: 0 }, air: null,
    sky: [[0, '#080a24'], [0.24, '#141a40'], [0.42, '#2a3060'], [0.52, '#4a4a7a'], [0.58, '#5a5a86'], [1, '#5a5a86']], fog: '#2a2e50',
    near: '#3e4a30', valley: ['#2e3a2a', '#34402c', '#2a3426', '#3a4430', '#30382a', '#2c3628', '#36402e'], ridges: ['#2a2c48', '#24263e', '#1e2230'],
    hemi: ['#9aa4d8', '#141420', 1.05], cloudLit: '#6a6a9a', cloudShade: '#2a2a48', clouds: [[150, 560, 900, 8], [930, 600, 900, 8]] }), sc = v.scene;
  const T = { ys: tt(2, 'ys', 0.4), an: tt(2, 'an', 1.6), ai: tt(2, 'ai', 2.8), so: tt(2, 'so', 4.4), mk: tt(2, 'mk', 5.6) };
  const beam = lightStream(sc, -40, -330);
  const boyP = [-1.5, 0, -14];
  const boy = await person(sc, 'cuthYoung', boyP, { s: S * 0.9, baseYaw: -0.25, face: [[0, 0], [T.an, -0.2]], walk: [[T.so + 0.3, T.so + 2.6, [boyP[0], boyP[2]], [5.5, -25]]],
    mood: [[0, 'happy'], [T.an, 'awe'], [T.ai + 0.3, 'sad'], [T.so, 'determined']], look: [[0, [0.5, 0.1]], [T.an, [-0.3, 0.55]], [T.ai + 0.3, [-0.2, 0.3]], [T.so, [0, 0]]],
    poseL: 'staff', propL: 'crook', poseR: [[0, 'rest'], [T.an + 0.2, 'heart'], [T.so, 'rest']] });
  const sheep = [[3.2, -12, 0.4], [5.6, -15.5, 2.6], [-6.2, -11.5, -0.3], [-4.6, -16.8, 1.4], [7.4, -12.6, -2.7], [1.0, -18.5, 3.0], [-8.4, -15, 0.9]].map(([x, z, ry], k) => {
    const s = sheep3d(k); s.group.position.set(x, 0, z); s.group.rotation.y = ry; s.group.scale.setScalar(1.25); sc.add(s.group); return s; });
  const keys = [
    { t: 0, look: [-1.5, 3.2, -14], r: 8.5, a: 22, e: 2, fov: 42 },
    { cu: true, t: T.an + 0.4, look: [-8, 14, -80], r: 75.4, a: 6.9, e: -8.7, fov: 54 },
    { cu: true, t: T.mk + 0.3, look: [3, 4, -28], r: 26, a: -6, e: -6, fov: 50 }];
  return shot(name, v, keys, [boy], (t) => { beam.set(t, T.an - 0.3, T.ai); sheep.forEach((s) => s.set(t)); });
}

// 3 · Inner Farne: from above, he kneels alone inside the round wall and looks up at the sky (us). The king's boat sails in;
//     Cuthbert rises and walks out of the gap; the crowned king walks up the shore and kneels begging, in tears; "He wept":
//     close on Cuthbert, sad, saying "I know that I am not worthy."
async function sFarne() {
  const name = 'sFarne', v = coast(name, { base: 'spring', beach: true, cliffs: true, quarry: null, near: '#8a8e5e', stone: '#a8a294' }), sc = v.scene;
  const T = { al: tt(3, 'al', 0.9), sk: tt(3, 'sk', 2.8), ki: tt(3, 'ki', 4.3), kn: tt(3, 'kn', 5.4), bi: tt(3, 'bi', 6.8), we: tt(3, 'we', 8.2), iq: tt(3, 'iq', 9.2), kd: tt(3, 'kd', 11.9) };
  const sea = nearSea(sc, { color: '#4a6688', op: 0.3 });
  farneCell(sc, 0, -18.5); rockPile(sc, -9, -17, { n: 8, s: 1.3, seed: 9 }); rockPile(sc, 10.5, -14.5, { n: 6, s: 1.0, seed: 12 });
  const boat = N.boat3d({ s: 1.25, sail: '#e8dcc0' }); boat.rotation.y = 0.35; sc.add(boat);
  const cuP0 = [0, -18.6], cuP1 = [0.6, -11.2], kgP0 = [10.1, -24.3], kgP1 = [4.4, -11.6];
  const toKing = yawTo(cuP1, kgP1);
  const cu = await person(sc, 'cuth', [cuP0[0], 0, cuP0[1]], { baseYaw: toKing, face: [[0, -toKing], [T.ki + 1.8, 0]], kneel: [[0, 1], [T.ki - 0.5, 0]],
    walk: [[T.ki + 0.1, T.ki + 1.8, cuP0, cuP1]], mood: [[0, 'peaceful'], [T.sk, 'awe'], [T.ki, 'surprised'], [T.kn + 0.4, 'worried'], [T.we, 'sad'], [T.iq + 2.4, 'determined'], [T.kd + 0.3, 'sad']],
    look: [[0, 'cam'], [T.ki - 0.4, [0.5, 0]], [T.kn, [0, -0.25]], [T.we, [0.1, -0.35]], [T.kd, [0.4, 0]], [T.kd + 2.2, [0.2, -0.2]]], pose: [[0, 'pray'], [T.ki - 0.5, 'rest'], [T.we, 'heart']],
    talk: [[T.iq, T.iq + 2.3]], voice: voiceFor(name) });
  const kg = await person(sc, 'king', [kgP0[0], 0, kgP0[1]], { baseYaw: yawTo(kgP1, cuP1), walk: [[T.ki + 0.2, T.kn - 0.1, kgP0, kgP1], [T.kd, T.kd + 1.8, kgP1, kgP0]], kneel: [[0, 0], [T.kn, 1], [T.kd - 0.5, 0]],
    mood: [[0, 'determined'], [T.kn, 'worried'], [T.bi, 'sad'], [T.kd - 0.5, 'determined']], look: [[0, [-0.6, 0]], [T.kn, cu], [T.kd, [0, 0]]],
    poseL: [[0, 'rest'], [T.kn + 0.3, 'reach'], [T.kd - 0.5, 'rest']], poseR: [[0, 'rest'], [T.kn + 0.3, 'heart'], [T.kd - 0.5, 'rest']] });
  const keys = [
    { cu: true, t: 0, look: [0, 1.4, -18.5], r: 15, a: 0, e: 68, fov: 44 },
    { cu: true, t: T.sk, look: [0, 1.6, -18.5], r: 12, a: 8, e: 76, fov: 42 },
    { t: T.ki + 0.8, look: [4, 2.4, -18], r: 14, a: 28, e: 10, fov: 46 },
    { t: T.kn + 0.5, look: [2.5, 2.6, -11.4], r: 11, a: 0, e: 4, fov: 44 },
    { cu: true, t: T.we + 0.3, look: [0.6, 3.6, -11.2], r: 5.6, a: 58, e: 2, fov: 40 },
    { cu: true, t: T.kd + 0.6, look: [4, 2.5, -20], r: 17.6, a: -13.2, e: 8.2, fov: 50 },
    { cu: true, t: T.kd + 2.5, look: [0.6, 3.6, -11.2], r: 5.6, a: 78, e: 3, fov: 42 }];
  return shot(name, v, keys, [cu, kg], (t) => {
    sea.update(t);
    const u = sm(t / (T.ki + 0.1)), bx = t < T.kd + 1.9 ? lerp(34, 10.5, u) : lerp(10.5, 44, sm((t - T.kd - 1.9) / 3.2));   // in, then away with the king
    boat.position.set(bx, -0.55 + 0.08 * Math.sin(t * 1.3), -24.5); boat.rotation.z = 0.02 * Math.sin(t * 1.1);
    const inBoat = t < T.ki + 0.2 || t > T.kd + 1.6;   // the king steps down out of the boat, and back in to leave
    const kh = t < T.kd ? (t < T.ki + 0.2 ? 0.95 : 0.95 * (1 - sm((t - T.ki - 0.2) / 0.5))) : 0.95 * sm((t - T.kd - 1.5) / 0.4);
    kg.holder.position.set(inBoat ? bx - 10.5 : 0, kh, 0);
  });
}

// 4 · Night on Farne: he lies on his pallet before the altar of his little oratory, two monks kneel by him; he says "Have
//     peace…" (close); the camera travels out to a monk on the high rock raising two candles; far over the sea a light answers
//     on Lindisfarne; then it pulls back: the dark island, the small glow of the oratory.
async function sDeath() {
  const name = 'sDeath', v = coast(name, { base: 'anchor', cliffs: true, stars: 140, near: '#4a4e3a', stone: '#7a7870' }), sc = v.scene;
  const T = { hp: tt(4, 'hp', 2.1), tc: tt(4, 'tc', 5.8), li: tt(4, 'li', 7.4), en: tt(4, 'en', 8.8) };
  const ora = oratory3d(sc, 0, -18.5);
  const cu = await person(sc, 'cuth', [0, 0, 0], { mood: [[0, 'peaceful'], [T.hp, 'tender'], [T.tc, 'peaceful']], look: [[0, [0, 0.4]], [T.hp, [0.4, 0.2]], [T.tc - 0.3, [0, 0.6]]],
    pose: 'rest', halo: T.tc - 0.2, talk: [[T.hp, T.tc - 0.35]], voice: voiceFor(name) });
  lie(cu, 2.3, 0.4, -18.9);
  const m0 = await person(sc, 'monk0', [1.6, 0, -20.6], { baseYaw: -0.15, kneel: 1, mood: [[0, 'sad'], [T.tc, 'peaceful']], look: [[0, [0, -0.4]]], pose: 'pray' });
  const m1 = await person(sc, 'monk2', [-0.4, 0, -20.6], { baseYaw: 0.1, kneel: 1, mood: 'sad', look: [[0, [0, -0.35]]], pose: 'pray' });
  rockPile(sc, 12, -23, { n: 8, s: 1.6, seed: 21, top: 2.6, color: '#5e5c58' });
  const sig = await person(sc, 'monk3', [12, 2.4, -23], { baseYaw: -2.6, mood: [[0, 'sad'], [T.tc, 'determined'], [T.en, 'sad']], look: [[0, [0, -0.2]], [T.tc, [0, 0.25]]],
    poseL: [[0, 'hold'], [T.tc, 'praise']], poseR: [[0, 'hold'], [T.tc + 0.15, 'praise']], propL: 'candle', propR: 'candle' });
  const isle = new THREE.Group(); isle.add(put(ball(1, paint('#2a2c3a'), 60, 6, 22), 0, -9, 0));
  const ch = new THREE.Group(); ch.add(put(box(6, 5, 10, paint('#5a5a6a')), 0, 2.5, 0)); ch.add(put(box(3, 9, 3, paint('#52525e')), 0, 4.5, 5)); ch.position.set(4, -4, 0); isle.add(ch);
  const lamp = sprite(GLOW, 16, 0, true); lamp.position.set(4, 1.5, 6); isle.add(lamp);
  isle.position.set(-70, 0, -260); sc.add(isle);
  const keys = [
    { t: 0, look: [0.2, 1.8, -18.8], r: 7.6, a: 8, e: 22, fov: 44 },
    { cu: true, t: T.hp + 0.3, look: [-1.3, 1.0, -18.9], r: 6.4, a: 82, e: 32, fov: 42 },
    { cu: true, t: T.tc - 0.6, look: [-1.0, 1.2, -18.9], r: 7.2, a: 76, e: 30, fov: 42 },
    { t: T.tc + 0.9, look: [12, 6.0, -23], r: 8, a: 40, e: 0, fov: 44 },
    { t: T.li + 0.3, look: [12, 6.2, -23], r: 8.6, a: 34, e: 2, fov: 44 },
    { cu: true, t: T.en + 0.2, look: [-66, -1, -254], r: 252, a: 18.5, e: 2.4, fov: 30 }];
  return shot(name, v, keys, [cu, m0, m1, sig], (t) => { ora.set(t); lamp.material.opacity = 0.9 * sm((t - T.li) / 0.6); });
}

// 5 · Lindisfarne church: two monks lift the tomb lid on its back edge; light wells up; from above his face, whole and at
//     peace, as if sleeping; the monks fall to their knees.
async function sTomb() {
  const name = 'sTomb'; window.__conradMode = name;
  const v = K.cathedral(name, { base: 'choice', shaft: 0.1 }), sc = v.scene;
  const T = { op: tt(5, 'op', 1.3), bw: tt(5, 'bw', 2.5), sl: tt(5, 'sl', 5.2) };
  const tb = tomb3d(sc, 0, -18);
  const body = await person(sc, 'cuthBishop', [0, 0, 0], { mood: 'peaceful', look: [[0, [0, 0.6]]], pose: 'pray', halo: T.bw + 0.2 });
  lie(body, 2.15, 0.42, -18);
  const ms = await Promise.all([[-1.6, -20.3, 'monk0'], [1.8, -20.4, 'monk1']].map(([x, z, k], i) => person(sc, k, [x, 0, z], { baseYaw: 0.05 * (i ? -1 : 1),
    mood: [[0, 'determined'], [T.bw, 'surprised'], [T.sl - 0.8, 'awe']], look: [[0, [0, -0.5]], [T.bw, [0, -0.6]]], kneel: [[0, 0], [T.sl - 0.8 + i * 0.15, 1]],
    pose: [[0, 'reach'], [T.op + 1.4, 'rest'], [T.bw + 0.2, 'heart'], [T.sl - 0.8, 'pray']] })));
  const keys = [
    { t: 0, look: [0, 2.0, -18.5], r: 9.5, a: 14, e: 16, fov: 44 },
    { cu: true, t: T.bw + 0.3, look: [-1.3, 0.9, -18], r: 5.4, a: 80, e: 48, fov: 40 },
    { cu: true, t: T.sl + 0.6, look: [-0.6, 1.3, -18.2], r: 8.0, a: 84, e: 42, fov: 42 }];
  return shot(name, v, keys, [body, ...ms], (t) => tb.set(t, T.op, T.bw));
}

// 6 · Longships on the river; four monks carry the coffin on their shoulders across the field; on "He hid" pilgrims walk up
//     toward Durham on its hill, the cathedral glowing; the camera rises to it on the quotable line.
async function sDurham() {
  const name = 'sDurham', v = E.anglia(name, { base: 'abbey', abbey: null, ships: [], smoke: [] }), sc = v.scene;
  const T = { vi: tt(6, 'vi', 0.6), ca: tt(6, 'ca', 1.8), du: tt(6, 'du', 3.6), hi: tt(6, 'hi', 4.5), wo: tt(6, 'wo', 6.4) };
  const ships = [[-30, -100, 1], [6, -116, -1]].map(([x, z, d]) => { const s = E.longship3d({ sailUp: true, oars: true }); s.scale.setScalar(2.2); s.position.set(x, -3.1, z); s.rotation.y = d > 0 ? 0.15 : Math.PI - 0.15; sc.add(s); return [s, x, d]; });
  const hill = put(ball(1, paint('#6a7a40'), 90, 22, 40), 30, -8, -200); sc.add(hill);
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(900, 140), paint('#4e5a2e')); flat.rotation.x = -Math.PI / 2; flat.position.set(0, -2.6, -95); sc.add(flat);   // closes the gap between the brow and the river
  const dur = E.abbey3d({ lit: 1, stone: '#e0cca8' }); dur.position.set(30, 11, -200); dur.rotation.y = -0.2; dur.scale.setScalar(0.9); sc.add(dur);
  const glow = sprite(GLOW, 120, 0, true); glow.position.set(30, 30, -195); sc.add(glow);
  const cof = coffinBox(); cof.scale.set(0.8, 1, 0.75); sc.add(cof);
  const X0 = -16, X1 = 2;
  const bearers = await Promise.all([[-2.0, -14.6], [1.8, -14.6], [-2.0, -16.6], [1.8, -16.6]].map(([dx, z], i) => person(sc, 'monk' + i, [X0 + dx, 0, z], { baseYaw: Math.PI / 2,
    walk: [[0, T.du + 0.4, [X0 + dx, z], [X1 + dx, z]]], mood: [[0, 'determined'], [T.du + 0.4, 'happy']], look: [[0, [0, 0]]], poseL: i < 2 ? 'hold' : 'rest', poseR: i < 2 ? 'rest' : 'hold' })));
  const pil = await Promise.all([[9, -12.5, 'town0'], [11.5, -14.2, 'woman0'], [13.5, -13, 'town2']].map(([x, z, k], i) => person(sc, k, [x, 0, z], { baseYaw: Math.PI,
    walk: [[T.hi - 0.2 + i * 0.25, T.wo + 1.6, [x, z], [x - 2.5, z - 12]]], mood: [[0, 'happy'], [T.wo, 'joy']], look: [[0, [0, 0.2]]], poseR: i === 1 ? 'heart' : 'rest' })));
  const keys = [
    { t: 0, look: [-12, 3, -30], r: 16, a: 24, e: 6, fov: 46 },
    { t: T.du, look: [-1.5, 2.8, -15.6], r: 15, a: 14, e: 6, fov: 46 },
    { cu: true, t: T.hi + 0.6, look: [30, 20, -200], r: 204, a: -6.2, e: -4.2, fov: 44 },
    { cu: true, t: T.wo + 0.6, look: [30, 20, -200], r: 200, a: -5.8, e: -3.9, fov: 42 }];
  return shot(name, v, keys, [...bearers, ...pil], (t) => {
    ships.forEach(([s, x, d]) => { s.position.x = x + d * t * 2.2; s.rotation.z = 0.02 * Math.sin(t * 1.2 + x); });
    const u = Math.min(1, Math.max(0, t / (T.du + 0.4))), e = sm(u) * 0.5 + u * 0.5;   // the same ease as hd3d's walk
    cof.position.set(lerp(X0, X1, e) - 0.1, 2.75 + 0.04 * Math.sin(t * 7), -15.6);
    glow.material.opacity = 0.35 + 0.4 * sm((t - T.wo) / 1.2);
  });
}

// 7 · Glory: the bishop on the cliff over the sea at sunset, mitre and crozier, halo, the two otters at his feet; he looks
//     out to Farne on "Patron", then blesses us on "Saint Cuthbert".
async function sGlory() {
  const name = 'sGlory', v = coast(name, { base: 'glory', cliffs: true }), sc = v.scene;
  const T = { pa: tt(7, 'pa', 1.8), sc: tt(7, 'sc', 4.0) };
  [[-60, -160, 9], [-30, -200, 6], [40, -230, 8]].forEach(([x, z, s], k) => { const g = rockPile(sc, x, z, { n: 6, s, seed: 30 + k, color: '#6a5a6a' }); g.position.y = -10; });
  const cuP = [-0.6, 0, -15];
  const cu = await person(sc, 'cuthBishop', cuP, { baseYaw: 0.1, halo: true, hat: 'mitre', mood: [[0, 'tender'], [T.pa, 'happy'], [T.sc, 'tender']], look: [[0, 'cam'], [T.pa, [-0.7, 0.2]], [T.sc - 0.3, 'cam']],
    poseL: 'staff', propL: 'crozier', poseR: [[0, 'heart'], [T.sc, 'bless']] });
  const ot = [otter3d(1), otter3d(3)]; ot.forEach((o, k) => { o.group.scale.setScalar(1.05); o.group.position.set(k ? 2.1 : -2.7, 0, -15.3 - k * 0.3); o.group.rotation.y = k ? 2.6 : 0.5; sc.add(o.group); });
  const keys = [
    { t: 0, look: [-0.6, 3.6, -15], r: 8.4, a: 14, e: -4, fov: 42 },
    { t: T.pa + 0.4, look: [-2, 3, -24], r: 16, a: 24, e: 8, fov: 48 },
    { cu: true, t: T.sc, look: [-0.6, 3.5, -15], r: 7.2, a: 0, e: 0, fov: 40 }];
  return shot(name, v, keys, [cu], (t) => ot.forEach((o) => o.set(t)));
}

const MAKERS = { sSea, sOtters, sShepherd, sFarne, sDeath, sTomb, sDurham, sGlory };
export const BUILD = MAKERS;

if (!window.BG3D_LIB) {
  const cvs = [...document.querySelectorAll('canvas.bg3d')];
  const views = [];
  for (const cv of cvs) {   // each canvas builds its own world (scene 0 has a second copy for the loop)
    const sc = cv.closest('.scene'), renderer = newRenderer(cv);
    const Z = +sc.dataset.zero, Cs = +sc.dataset.start, D = +sc.dataset.duration, v = await MAKERS[cv.dataset.bg3d]();
    views.push({ renderer, v, Z, active: (T) => T >= Cs - 0.05 && T <= Cs + D + 0.05 });
  }
  const renderAt = (T) => { for (const w of views) { if (!w.active(T)) continue; w.v.update(Math.max(0, T - w.Z)); w.renderer.render(w.v.scene, w.v.cam); } };
  window.__views = views;   // debugging aid
  window.addEventListener('hf-seek', (e) => renderAt(e.detail.time));
  renderAt(0);
  window.__bg3dDone && window.__bg3dDone();
}
