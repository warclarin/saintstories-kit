// three.js for St. Saturninus, ALL-3D (2026-11-29): every person, the bull and every prop are 3D, and the camera moves
// freely (camRig from advent_wreath.bg3d.js: keys { t, look, r, a, e, fov, dur }, azimuth 0 = camera on +z of the target,
// elevation + looks down). World: roma() Tolosa (sky, town, hills, near ground y 0, z 20 … -28, then a bank to the city).
// Layout: the Capitol podium (top y PY) with the temple on it, side stairs running down toward +x (the drag), the square
// in front (z > -17.5). People are hd3d characters (s = S), props use hd3d's paint() so they share the storybook shading;
// one light per scene (LIGHT via setLight). Word times: bg3d_vars.T.
import * as THREE from './three.module.min.js';
window.BG3D_MANUAL = true;
const B = await import('./bakhita.bg3d.js');
const { newRenderer, glowTex, sprite } = B;
const prevLib = window.BG3D_LIB;
window.BG3D_LIB = true;
const R = await import('./roma.bg3d.js');
const SB = await import('./saturninus.bg3d.js');
const A = await import('./advent.bg3d.js');
window.BG3D_LIB = prevLib;
const { hd3d, setLight, paint, makeHat, dark, light, mix } = await import('./hd3d.js');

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
const GLOW = glowTex([[0, 'rgba(255,236,190,1)'], [0.25, 'rgba(255,200,120,.7)'], [1, 'rgba(255,170,90,0)']]);
const SMOKE = glowTex([[0, 'rgba(160,150,150,.8)'], [0.5, 'rgba(150,140,140,.35)'], [1, 'rgba(140,130,130,0)']]);
const SHADOW = glowTex([[0, 'rgba(20,12,20,.5)'], [1, 'rgba(20,12,20,0)']]);
const shadow = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: SHADOW, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; return m; };

// ================================================================ layout
const S = 1.45;                       // adult people scale (≈ 4.3 tall)
const PY = 2.8;                        // podium top
const N = 9, RUN = 0.75, RISE = PY / N, X0 = -1.5, XB = X0 + N * RUN;   // side stairs: top at X0, bottom at XB
const ZS0 = -24, ZS1 = -17.5, ZL = -20.6;                               // stairs z range, the drag line
const pathY = (x) => (x <= X0 ? PY : x >= XB ? 0 : PY * (1 - (x - X0) / (XB - X0)));
const slopeAt = (x) => (x > X0 && x < XB ? Math.atan(PY / (XB - X0)) : 0);

// ================================================================ props
const STONE = '#e2d6bc';
function capitol(scene, { idol = true } = {}) {
  const g = new THREE.Group(), st = paint(STONE), dk = paint(dark(STONE, 0.12));
  const pod = box(12.5, PY + 6, 17.5, st); pod.position.set(-7.75, (PY - 6) / 2, -26.25); g.add(pod);
  const lip = box(12.7, 0.18, 17.7, paint(light(STONE, 0.2))); lip.position.set(-7.75, PY - 0.05, -26.25); g.add(lip);
  for (let i = 0; i < N; i++) {   // the side stairs down toward +x
    const top = PY - (i + 1) * RISE, s = box(RUN, top + 0.5, ZS1 - ZS0, i % 2 ? st : dk); s.position.set(X0 + (i + 0.5) * RUN, (top - 0.5) / 2, (ZS0 + ZS1) / 2); g.add(s);
  }
  const t = R.romanTemple3d({ stone: '#efe4d0', roof: '#9a5a3a' }); t.scale.setScalar(0.55); t.position.set(-7.5, PY, -30.5); g.add(t);
  let id = null;
  if (idol) { id = idol3d(); id.position.set(-7.5, PY + 8.4, -24.4); id.scale.setScalar(1.15); g.add(id); }
  scene.add(g); return { group: g, idol: id };
}
function idol3d() {   // a stone god with a spear on the pediment
  const g = new THREE.Group(), m = paint('#d8ccb8');
  g.add(put(cyl(0.38, 0.55, 1.7, m), 0, 0.85, 0)); g.add(put(ball(0.34, m), 0, 2.0, 0));
  const arm = put(cyl(0.11, 0.11, 0.9, m), 0.42, 1.95, 0); arm.rotation.z = -0.5; g.add(arm);
  g.add(put(cyl(0.04, 0.04, 2.6, m), 0.68, 2.3, 0)); g.add(put(box(1.1, 0.3, 0.8, m), 0, 0.15, 0));
  return g;
}
function flame(h = 1) {   // a two-tongue flame with a glow; set(t, k) flickers and scales (k 0 = out)
  const g = new THREE.Group(), o = new THREE.MeshBasicMaterial({ color: '#f29a3a', transparent: true }), y = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true });
  const a = put(new THREE.Mesh(new THREE.ConeGeometry(0.28 * h, 0.9 * h, 10), o), 0, 0.45 * h, 0), b = put(new THREE.Mesh(new THREE.ConeGeometry(0.16 * h, 0.55 * h, 10), y), 0.03, 0.3 * h, 0.02);
  const gl = sprite(GLOW, 2.8 * h, 0.75, true); gl.position.y = 0.4 * h; g.add(a, b, gl);
  return { group: g, set(t, k = 1) { const f = 1 + 0.12 * Math.sin(t * 11) + 0.07 * Math.sin(t * 23); g.scale.set(k, k * f, k); g.visible = k > 0.02; gl.material.opacity = 0.75 * k; a.rotation.z = 0.08 * Math.sin(t * 7); } };
}
function smokePuff(scene, pos) {   // smoke that rises after a fire dies: set(t, t0)
  const ps = [0, 1, 2].map((k) => { const s = sprite(SMOKE, 1.4 + k * 0.5, 0); scene.add(s); return s; });
  return { set(t, t0) { ps.forEach((s, k) => { const u = (t - t0 - k * 0.25) / 2.4; s.visible = u > 0 && u < 1; s.material.opacity = 0.6 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))); s.position.set(pos[0] + 0.3 * Math.sin(k + u * 3), pos[1] + u * 3.2, pos[2]); s.scale.setScalar(1.2 + u * 2.5); }); } };
}
function brazier(scene, x, y, z) {
  const g = new THREE.Group(), br = paint('#8a6a3a'), gold = paint('#d0a858');
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2, l = cyl(0.05, 0.05, 1.9, br, 6); l.position.set(Math.sin(a) * 0.32, 0.92, Math.cos(a) * 0.32); l.rotation.set(Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18); g.add(l); }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0.05, 0], [0.55, 0.08], [0.72, 0.32], [0.75, 0.36]].map(([r, yy]) => new THREE.Vector2(r, yy)), 20), gold); bowl.position.y = 1.75; g.add(bowl);
  const f = flame(1.3); f.group.position.y = 2.05; g.add(f.group); g.add(shadow(1.6, 1.6));
  g.position.set(x, y, z); scene.add(g);
  const sp = smokePuff(scene, [x, y + 2.4, z]);
  return { group: g, set(t, outAt = 99) { const k = 1 - sm((t - outAt) / 0.35); f.set(t, k); sp.set(t, outAt + 0.1); } };
}
function altar(scene, x, z, { idol = true } = {}) {
  const g = new THREE.Group(), m = paint('#e8dcc4');
  g.add(put(box(1.6, 1.3, 1.1, m), 0, 0.65, 0)); g.add(put(box(1.8, 0.18, 1.3, paint(light('#e8dcc4', 0.2))), 0, 1.36, 0));
  const f = flame(1.0); f.group.position.y = 1.45; g.add(f.group);
  if (idol) { const id = idol3d(); id.scale.setScalar(0.8); id.position.set(0, 0, -1.6); g.add(id); }
  g.position.set(x, 0, z); scene.add(g); g.add(shadow(2.4, 2));
  const sp = smokePuff(scene, [x, 2.1, z]);
  return { group: g, set(t, outAt = 99) { const k = 1 - sm((t - outAt) / 0.35); f.set(t, k); sp.set(t, outAt + 0.1); } };
}
function tinyChurch(scene, x, z, s = 1) {
  const g = new THREE.Group(), w = paint('#f4eee2'), roof = paint('#a8523a');
  g.add(put(box(3.2, 2.6, 4.4, w), 0, 1.3, 0));
  const sh = new THREE.Shape(); sh.moveTo(-1.85, 0); sh.lineTo(0, 1.4); sh.lineTo(1.85, 0); sh.closePath();
  const rf = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 4.8, bevelEnabled: false }), roof); rf.position.set(0, 2.6, -2.4); g.add(rf);
  g.add(put(box(0.12, 0.9, 0.12, paint('#d9b04a')), 0, 4.4, 2.0)); g.add(put(box(0.5, 0.12, 0.12, paint('#d9b04a')), 0, 4.6, 2.0));
  g.add(put(box(0.8, 1.4, 0.05, paint('#5a3a28')), 0, 0.7, 2.21));
  const lamp = sprite(GLOW, 1.6, 0); lamp.position.set(0.9, 1.6, 2.4); g.add(lamp);
  g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
  return { group: g, set(t, on) { lamp.material.opacity = 0.85 * sm((t - on) / 0.6); } };
}
function coffin3d() {
  const g = new THREE.Group(), w = paint('#8a6038'), d = paint('#6a4628');
  g.add(put(box(3.4, 0.7, 1.2, w), 0, 0.35, 0)); g.add(put(box(3.5, 0.14, 1.3, d), 0, 0.75, 0));
  return g;
}
function candle(scene, x, y, z) {
  const g = new THREE.Group(); g.add(put(cyl(0.08, 0.09, 0.45, paint('#fbf6ea')), 0, 0.22, 0)); const f = flame(0.32); f.group.position.y = 0.46; g.add(f.group);
  const gl = sprite(GLOW, 3, 0.6, true); gl.position.y = 0.6; g.add(gl); g.position.set(x, y, z); scene.add(g);
  return { group: g, set(t, on) { const k = sm((t - on) / 0.5); f.set(t, k); gl.material.opacity = 0.6 * k; } };
}
function sernin3d() {   // the Basilica of Saint-Sernin: a long brick nave, transept, and the octagonal tiered bell tower
  const g = new THREE.Group(), br = paint('#c8785a'), brd = paint('#a85e44'), rf = paint('#8a4a3a'), win = paint('#3a2420');
  g.add(put(box(14, 12, 40, br), 0, 6, 0)); g.add(put(box(34, 11, 12, br), 0, 5.5, 2));
  const roof = (w, l, h, x, z, ry = 0) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.6, 0); sh.lineTo(0, h); sh.lineTo(w / 2 + 0.6, 0); sh.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: l, bevelEnabled: false }), rf); m.position.set(x, 0, z); m.rotation.y = ry; return m; };
  const r1 = roof(14, 40, 5, 0, -20); r1.position.y = 12; g.add(r1);
  const r2 = roof(12, 34, 4.4, -17, 8, Math.PI / 2); r2.position.y = 11; g.add(r2);
  let y = 16, r = 6.2;
  for (let k = 0; k < 5; k++) {   // tiers, each a little narrower, with arched windows
    const h = k ? 4.2 : 5;
    g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), k % 2 ? brd : br), 0, y + h / 2, 2));
    for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2 + Math.PI / 8; const wdw = box(1.0, h * 0.5, 0.2, win); wdw.position.set(Math.sin(a) * r * 0.93, y + h * 0.5, 2 + Math.cos(a) * r * 0.93); wdw.rotation.y = a; g.add(wdw); }
    y += h; r *= 0.86;
  }
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(r * 1.05, 9, 8), rf), 0, y + 4.5, 2)); g.add(put(box(0.3, 2.4, 0.3, paint('#d9b04a')), 0, y + 10, 2));
  return g;
}
function rope(scene) {   // a rope between two points with a sag, rebuilt each frame
  const m = paint('#c8a870'); let mesh = null;
  return { set(a, b, sag = 0.4, on = true) {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }
    if (!on) return;
    const mid = a.clone().lerp(b, 0.5); mid.y -= sag;
    mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 24, 0.06, 6), m); scene.add(mesh);
  } };
}

// ---------------------------------------------------------------- the sacrificial bull (faces +x; feet at y 0)
// Dressed as a Roman victim: gilded horn tips, a white infula with red ribbons on the brow, a red dorsuale with a gold
// fringe over the back, a garland round the neck. set(t, { run, pitch, snort, head }) animates the gait.
function bull3d() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const hide = paint('#4e3226'), belly = paint('#6a4636'), hoof = paint('#241812'), horn = paint('#f0e6d0'), gold = paint('#e8c060');
  body.add(put(ball(1, hide, 2.0, 1.05, 0.95), 0, 2.15, 0));
  body.add(put(ball(1, hide, 0.95, 1.05, 0.9), 1.2, 2.45, 0));                 // shoulder hump
  body.add(put(ball(1, belly, 1.6, 0.5, 0.75), -0.1, 1.55, 0));
  const legs = [[1.25, 0.45], [1.25, -0.45], [-1.3, 0.45], [-1.3, -0.45]].map(([x, z]) => {
    const p = put(new THREE.Group(), x, 1.85, z); body.add(p);
    p.add(put(new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.2, 4, 10), hide), 0, -0.85, 0)); p.add(put(ball(1, hoof, 0.24, 0.16, 0.24), 0.03, -1.7, 0)); return p; });
  const neck = put(new THREE.Group(), 1.9, 2.55, 0); body.add(neck);
  const head = put(new THREE.Group(), 0.6, -0.05, 0); neck.add(head);
  head.add(ball(1, hide, 0.62, 0.55, 0.52)); head.add(put(ball(1, paint('#8a6050'), 0.42, 0.34, 0.4), 0.5, -0.22, 0));
  for (const s of [-1, 1]) {
    head.add(put(ball(0.05, paint('#2a1a14')), 0.86, -0.18, s * 0.12));                                                   // nostril
    const ew = put(ball(1, paint('#fbf6ea'), 0.11, 0.12, 0.06), 0.33, 0.12, s * 0.43); head.add(ew); head.add(put(ball(1, paint('#1a1010'), 0.06, 0.08, 0.04), 0.37, 0.12, s * 0.47));
    const ear = put(ball(1, hide, 0.08, 0.14, 0.24), -0.15, 0.3, s * 0.55); ear.rotation.x = s * 0.6; head.add(ear);
    const hc = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.05, 0.38, s * 0.35), new THREE.Vector3(0, 0.65, s * 0.95), new THREE.Vector3(0.35, 1.05, s * 0.85));
    head.add(new THREE.Mesh(new THREE.TubeGeometry(hc, 12, 0.07, 8), horn));
    head.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 8), gold), 0.4, 1.12, s * 0.83));
  }
  const inf = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 6, 24, Math.PI), paint('#fbf8f0')); inf.position.set(-0.05, 0.3, 0); inf.rotation.set(0, Math.PI / 2, 0); head.add(inf);
  for (const s of [-1, 1]) { const rb = put(box(0.06, 0.7, 0.12, paint('#c8323a')), 0.0, -0.1, s * 0.52); rb.rotation.x = s * 0.15; head.add(rb); }
  const gar = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.13, 8, 24), paint('#557a2e')); gar.rotation.y = Math.PI / 2; gar.position.set(0.1, -0.15, 0); neck.add(gar);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; neck.add(put(ball(0.09, paint(k % 2 ? '#f2c46b' : '#e8786a')), 0.12, -0.15 + Math.sin(a) * 0.62, Math.cos(a) * 0.62)); }
  // dorsuale: a red cloth over the back with a gold border
  const dor = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 2.2, 24, 1, true, -Math.PI * 0.42, Math.PI * 0.84), paint('#b0303a', { side: THREE.DoubleSide }));
  dor.rotation.z = Math.PI / 2; dor.rotation.y = Math.PI / 2; dor.scale.set(1, 1, 0.95); dor.position.set(0.1, 2.25, 0); dor.rotation.order = 'YXZ'; dor.rotation.set(0, 0, Math.PI / 2); body.add(dor);
  for (const s of [-1, 1]) body.add(put(box(2.2, 0.1, 0.05, paint('#e8c060')), 0.1, 1.55, s * 0.96));
  const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1.95, 2.6, 0), new THREE.Vector3(-2.4, 2.2, 0), new THREE.Vector3(-2.3, 1.3, 0)), 10, 0.05, 6), hide); body.add(tail);
  body.add(put(ball(1, hide, 0.1, 0.18, 0.1), -2.3, 1.2, 0));
  g.add(shadow(5, 2.4));
  const puff = [0, 1].map(() => { const s = sprite(SMOKE, 0.6, 0); g.add(s); return s; });
  return { group: g, set(t, { run = 0, pitch = 0, snort = 1, head: hd = 0 } = {}) {
    const ph = t * (run ? 9 : 0);
    legs.forEach((l, i) => { l.rotation.z = run * 0.6 * Math.sin(ph + (i < 2 ? 0 : Math.PI) + (i % 2) * 0.6); });
    body.position.y = run * 0.12 * Math.abs(Math.sin(ph)) + 0.02 * Math.sin(t * 1.7);
    body.rotation.z = -pitch + run * 0.04 * Math.sin(ph);
    neck.rotation.z = -0.15 * run + hd + 0.04 * Math.sin(t * 1.3);
    puff.forEach((s, k) => { const u = ((t * 0.7 + k * 0.5) % 1); s.visible = snort > 0; s.material.opacity = snort * 0.45 * Math.sin(Math.PI * u); s.position.set(3.3 + u * 0.6, 2.2 - u * 0.2, (k ? 1 : -1) * 0.15); s.scale.setScalar(0.3 + u * 0.6); });
  } };
}

// ================================================================ cast
const GOLD = '#f2c46b';
const TOWN = [['#8a5a3a', '#3a2618', '#c48a5f'], ['#5a6a8a', '#2a1c14', '#d9a47e'], ['#7a7a4a', '#5a3a22', '#b8805a']];
const WOM = [['#7a4a5a', '#3e3448', '#d9a47e'], ['#4a5a6a', '#e4dccb', '#c48a5f']];
const KIND = {
  sat: { top: '#f4eee2', plain: true, trim: GOLD, mantle: '#a8202c', lining: GOLD, belt: false, skin: '#dca47c', hair: '#5e4a3a', hairStyle: 'short',
    beard: '#6e5a4a', beardStyle: 'full', age: 'mid', iris: '#3a2a20' },
  priest: { top: '#f2ece0', mantle: '#f6f2ea', lining: '#6a2a6a', trim: '#6a2a6a', belt: false, skin: '#e8bc9a', hair: '#bcb6ac', hairStyle: 'short',
    beard: null, age: 'old', iris: '#4a3a2a', hat: 'wreath', energy: 0.8 },
  ...Object.fromEntries(TOWN.map(([top, hair, skin], i) => ['town' + i, { top, plain: true, mantle: null, belt: '#4a3020', trim: dark(top, 0.2), skin, hair,
    hairStyle: i % 2 ? 'curly' : 'short', beard: i === 1 ? null : hair, beardStyle: i === 1 ? null : 'short', age: 'mid', iris: '#3a2a20', mood: 'stern' }])),
  ...Object.fromEntries([0, 1, 2].map((i) => ['cleric' + i, { top: '#ece4d2', plain: true, trim: '#c8a060', mantle: i ? null : '#7a5a3a', lining: '#c8a060', belt: false,
    skin: ['#d9a47e', '#e2b48f', '#c99a72'][i], hair: ['#4a3424', '#2a1c14', '#6a4a30'][i], hairStyle: i === 2 ? 'curly' : 'short', beard: i ? null : '#4a3424',
    beardStyle: i ? null : 'short', age: i ? 'young' : 'mid', iris: '#3a2a20' }])),
  ...Object.fromEntries(WOM.map(([top, veil, skin], i) => ['woman' + i, { top, mantle: dark(top, 0.2), lining: light(top, 0.2), veil, veilHair: 'hidden', belt: false,
    skin, hair: '#3a2618', beard: null, age: 'mid', iris: '#3a2a20' }])),
};
let PH = 0;
// person(kind, [x, y, z], o): an hd3d character at a place, facing yaw (or a point), with the kind's options
async function person(scene, kind, [x, y, z], o = {}) {
  const ch = await hd3d({ ...KIND[kind], s: S, ph: (PH++ * 0.618) % 1, ...o });
  const holder = new THREE.Group(); holder.add(ch.group); ch.group.position.set(x, y, z); scene.add(holder);   // walks move the character inside the holder (world coords); lying moves the holder
  ch.holder = holder; return ch;
}
const face = (from, to) => yawTo([from[0], from[2]], [to[0], to[2]]);
// a crowd of townsmen: places [[x, z], …], moods, a raised fist on every other one
async function crowd(scene, places, { y = 0, mood = [[0, 'stern']], faceTo = [0, -20], fists = 1, from = null } = {}) {
  return Promise.all(places.map(([x, z], k) => person(scene, 'town' + (k % 3), [x, y, z], { baseYaw: yawTo([x, z], faceTo) + (k % 2 ? 0.15 : -0.12), mood,
    poseR: fists && k % 2 ? [[0, 'raise']] : 'rest', look: [[0, [0, 0.1]]], energy: 1 + (k % 3) * 0.1, ...(from ? { walk: [[from[0], from[1], [x + from[2], z], [x, z]]] } : {}) })));
}

// ================================================================ scenes
function base(name, o) { const v = R.roma(name, { ...SB.TOLOSA, temples: [], ...o }); return v; }
const LIGHTDIR = { l: [-0.65, 0.55, 0.5], r: [0.65, 0.55, 0.5], top: [0, 0.85, 0.5], back: [0, 0.6, -0.4] };
function sceneLight(name) { const L = (VARS.light || {})[name]; return L ? { dir: LIGHTDIR[L.from] || LIGHTDIR.l, tint: mix('#ffffff', L.tint, Math.min(1, L.amt * 2.2)), rim: L.rim } : { dir: LIGHTDIR.l }; }
const voiceFor = (name) => { const cv = document.querySelector(`canvas.bg3d[data-bg3d="${name}"]`), Z = cv ? +cv.closest('.scene').dataset.zero || 0 : 0; return VOICE ? { ...VOICE, at: -Z } : undefined; };
function shot(name, v, keys, people, extra) {   // wire a scene: camera keys, people updates, the scene's light
  // distances were set for a landscape feel; a 9:16 frame needs ~1.45x more for full figures (close-ups marked cu keep theirs)
  const rig = camSpline(v.cam, keys.map((k) => (k.cu ? k : { ...k, r: k.r * 1.45 }))), L = sceneLight(name), up = v.update;
  return { scene: v.scene, cam: v.cam, people, update(t) { up.call(v, t, 0); setLight(L); rig(t); for (const p of people) p.update(t, v.cam); extra && extra(t); } };
}
// camSpline(cam, keys): the camera glides through every key on one smooth curve (monotone cubic Hermite per value:
// target x/y/z, distance, azimuth, elevation, fov), passing each key's pose on its word, never stopping in between;
// it eases out of the first key and into the last, then drifts very slowly (0.5°/s, easing in).
function camSpline(cam, keys) {
  const K = keys.map((k) => ({ fov: 46, ...k })), n = K.length, ts = K.map((k) => k.t);
  const vals = K.map((k) => [...k.look, k.r, k.a, k.e, k.fov]);
  const slope = (i, j) => vals[i + 1].map((v, c) => (v - vals[i][c]) / Math.max(1e-3, ts[i + 1] - ts[i]));
  const M = vals.map((_, i) => vals[i].map((_, c) => {
    if (i === 0 || i === n - 1) return 0;
    const d0 = slope(i - 1)[c], d1 = slope(i)[c];
    if (d0 * d1 <= 0) return 0;   // a turn in this value: stop there (no overshoot)
    const m = (d0 + d1) / 2, lim = 3 * Math.min(Math.abs(d0), Math.abs(d1)); return Math.sign(m) * Math.min(Math.abs(m), lim);
  }));
  const pose = (v) => {
    const [lx, ly, lz, r, a, e, fov] = v, ar = (a * Math.PI) / 180, er = (e * Math.PI) / 180;
    cam.position.set(lx + r * Math.cos(er) * Math.sin(ar), ly + r * Math.sin(er), lz + r * Math.cos(er) * Math.cos(ar));
    cam.up.set(0, 1, 0); cam.lookAt(lx, ly, lz);
    if (Math.abs(cam.fov - fov) > 1e-3) { cam.fov = fov; cam.updateProjectionMatrix(); }
  };
  return (t) => {
    if (n === 1 || t <= ts[0]) return pose(vals[0]);
    if (t >= ts[n - 1]) { const d = t - ts[n - 1], v = [...vals[n - 1]]; v[4] += 0.5 * (d * d) / (d + 1.5); v[3] *= 1 - 0.006 * d; return pose(v); }
    let i = 0; while (i + 1 < n - 1 && t >= ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    pose(vals[i].map((p0, c) => h00 * p0 + h10 * h * M[i][c] + h01 * vals[i + 1][c] + h11 * h * M[i + 1][c]));
  };
}
// lying (dragged) figure: feet at path x, body up the slope behind, face up
const QB = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)));
function layAt(ch, xf, z) {
  const a = slopeAt(xf - 2.1 * S * 0.7);
  ch.group.position.set(0, 0, 0); ch.holder.position.set(xf, pathY(xf) + 0.5, z);
  ch.holder.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -a).multiply(QB));
  ch.P.baseYaw = 0;
}
const standAt = (ch, p, yaw) => { ch.holder.position.set(0, 0, 0); ch.holder.quaternion.identity(); ch.group.position.set(...p); ch.P.baseYaw = yaw; };

// 0 · HOOK: the bishop tied to the dressed bull on the Capitol landing; the bull plunges down the side stairs and drags him;
//     his mitre falls; push in on his face at the foot of the steps (halo); crane up to the god on the roof; the brazier dies.
async function sDragHook() {
  const name = 'sDragHook', v = base(name, { base: 'hook', air: 'gold' }), sc = v.scene;
  const T = { ob: tt(0, 'ob', 1.0), sb: tt(0, 'sb', 2.0), dr: tt(0, 'dr', 3.0), ts: tt(0, 'ts', 4.0), ti: tt(0, 'ti', 5.2), gods: tt(0, 'gods', 6.6), sil: tt(0, 'sil', 7.2) };
  const cap = capitol(sc), bz = brazier(sc, -12, PY, -18.9), bull = bull3d(); sc.add(bull.group);
  const satP = [-9.6, PY, ZL], drv = [-5.6, PY, -23.1];
  const sat = await person(sc, 'sat', satP, { baseYaw: 0.35, mood: [[0, 'determined'], [T.dr, 'pain'], [T.ti, 'peaceful']], look: [[0, [0.6, 0]], [T.ob, 'cam'], [T.dr, [0, 0]]],
    poseL: [[0, 'staff'], [T.dr, 'overhead']], poseR: [[0, 'rest'], [T.dr, 'overhead']], propL: [[0, 'crozier'], [T.dr, null]], hat: [[0, 'mitre'], [T.dr, null]], halo: T.ti + 0.15 });
  const driver = await person(sc, 'town0', drv, { baseYaw: 0.9, mood: 'stern', look: [[0, [0.4, -0.2]]], poseR: [[0, 'raise'], [T.dr - 0.15, 'strike'], [T.dr + 0.4, 'raise']], propR: 'stick' });
  const mob = await crowd(sc, [[10.2, -21.6], [11.8, -20.0], [13.4, -21.8], [14.6, -19.6], [12.6, -18.2]], { mood: [[0, 'stern'], [T.dr + 0.3, 'surprised']], faceTo: [0, -21] });
  const mitre = makeHat('mitre'); mitre.scale.setScalar(S); mitre.rotation.set(0, 0.4, 1.4); sc.add(mitre);
  const rp = rope(sc);
  // the drag: bull centre from x -4.4 on the landing to 9.5 below; his feet follow 4.9 behind; then the bull stands snorting
  const bx = (t) => lerp(-4.4, 9.6, sm((t - T.dr) / (T.ti - 0.15 - T.dr)) * 0.35 + Math.min(1, Math.max(0, (t - T.dr) / (T.ti - 0.15 - T.dr))) * 0.65);
  const keys = [
    { t: 0, look: [-9.6, PY + 3.5, ZL], r: 9.5, a: 32, e: -6, fov: 40 },
    { t: T.sb, look: [-4.4, PY + 2.5, ZL], r: 9.0, a: 44, e: 2, fov: 42 },
    { t: T.dr + 0.6, look: [2.4, 1.6, ZL], r: 15, a: 24, e: 28, fov: 46 },
    { cu: true, t: T.ti, look: [2.2, 1.9, ZL], r: 5.8, a: 12, e: 46, fov: 40, dur: 0.9 },
    { t: T.gods + 0.4, look: [-7.5, PY + 9.4, -24.4], r: 13, a: 8, e: -16, fov: 44 }];
  const people = [sat, driver, ...mob];
  return shot(name, v, keys, people, (t) => {
    bz.set(t, T.sil);
    const b = t < T.dr ? -4.4 : bx(t), running = t > T.dr && t < T.ti - 0.1 ? 1 : 0, yb = pathY(b + 1.0);
    bull.group.position.set(b, Math.max(pathY(b - 1.2), yb), ZL); bull.group.rotation.z = -slopeAt(b) * (running ? 1 : 0.5); bull.set(t, { run: running, snort: running ? 0 : 1 });
    if (t < T.dr) { standAt(sat, satP, 0.35); mitre.visible = false; }
    else { layAt(sat, Math.max(-9.6, b - 4.9), ZL); mitre.visible = true; mitre.position.set(-9.0, PY + 0.25, ZL + 0.6); }
    const feet = (t < T.dr ? new THREE.Vector3(...satP) : sat.holder.position.clone()).add(new THREE.Vector3(0.2, 0.1, 0)), tailP = new THREE.Vector3(b - 2.0, bull.group.position.y + 1.6, ZL);
    rp.set(tailP, t < T.dr ? new THREE.Vector3(satP[0] + 0.5, PY + 0.25, ZL) : feet, t < T.dr ? 0.6 : 0.1);
  });
}

// 1 · He walks across the square with his crozier; crane up over Tolosa; the tiny church glows; two townsmen by the
//     Capitol stairs turn and glare.
async function sCity() {
  const name = 'sCity', v = base(name, { base: 'city' }), sc = v.scene;
  const T = { fb: tt(1, 'fb', 0.8), rg: tt(1, 'rg', 2.6), ed: tt(1, 'ed', 3.6), tc: tt(1, 'tc', 5.0), cp: tt(1, 'cp', 6.4) };
  capitol(sc, { idol: true }); const ch = tinyChurch(sc, -21, -15, 1.4);
  const sat = await person(sc, 'sat', [-14, 0, -12], { baseYaw: Math.PI / 2, walk: [[0, 1.5, [-14, -12], [-5, -12]]], face: [[0, 0], [1.6, -Math.PI / 2 + 0.2]],
    mood: [[0, 'happy'], [T.tc, 'tender'], [T.cp, 'happy']], look: [[0, [0.3, 0]], [T.fb, 'cam'], [T.tc, [-0.6, 0.1]], [T.cp, [0.6, 0]]], poseL: 'staff', propL: 'crozier', hat: 'mitre' });
  const t1 = await person(sc, 'town0', [6.8, 0, -15.8], { baseYaw: 0.6, mood: [[0, 'happy'], [T.cp, 'stern']], look: [[0, [0.8, 0]], [T.cp, [-0.9, 0]]], face: [[0, 0.6], [T.cp, -0.9]] });
  const t2 = await person(sc, 'town2', [9.0, 0, -16.6], { baseYaw: 0.4, mood: [[0, 'happy'], [T.cp + 0.2, 'stern']], look: [[0, [-0.6, 0]], [T.cp + 0.2, [-0.9, 0]]], face: [[0, 0.4], [T.cp + 0.2, -0.9]] });
  const keys = [
    { t: 0, look: [-13.2, 3.4, -12], r: 9.5, a: 6, e: -2, fov: 42 },   // tracking alongside the walk
    { t: Math.max(T.fb, 1.5), look: [-5, 3.7, -12], r: 7.2, a: 8, e: -5, fov: 40, dur: 1.5 },   // lands with the walk
    { t: T.rg + 0.7, look: [-3, 4.5, -20], r: 24, a: 10, e: 28, fov: 48 },
    { t: T.tc, look: [-21, 2.6, -15], r: 11, a: -20, e: 8, fov: 44, dur: 1.2 },
    { t: T.cp, look: [7.9, 3.4, -16.2], r: 8.5, a: 28, e: 0, fov: 42, dur: 1.2 }];
  return shot(name, v, keys, [sat, t1, t2], (t) => ch.set(t, T.tc));
}

// 2 · The wreathed priest of the Capitol accuses the bishop before the idol; the altar fire dies on "silent".
async function sHook() {
  const name = 'sHook', v = base(name, { base: 'hook' }), sc = v.scene;
  const T = { pr: tt(2, 'pr', 0.5), sight: tt(2, 'sight', 1.6), sil: tt(2, 'sil', 3.2) };
  capitol(sc); const al = altar(sc, 0.2, -14.6);
  const satP = [-3.6, 0, -11.2], prP = [4.0, 0, -11.8];
  const sat = await person(sc, 'sat', satP, { baseYaw: face(satP, prP) * 0.6, mood: [[0, 'determined'], [T.sil + 0.3, 'peaceful']], look: [[0, [0.7, 0]], [T.sil + 0.3, [0.4, 0.2]]],
    poseL: 'staff', propL: 'crozier', hat: 'mitre' });
  const pr = await person(sc, 'priest', prP, { baseYaw: face(prP, satP) * 0.7, mood: 'stern', look: [[0, [-0.7, 0]]], poseR: 'rest', poseL: [[0, 'point'], [T.sil, 'raise']] });
  const keys = [
    { t: 0, look: [4.0, 3.7, -11.8], r: 7, a: -38, e: -4, fov: 40 },
    { t: T.sight, look: [0.2, 2.8, -12.5], r: 9.5, a: 4, e: 8, fov: 44 },
    { t: T.sil, look: [0.2, 1.8, -14.6], r: 5.0, a: 16, e: 16, fov: 42, dur: 0.8 }];
  return shot(name, v, keys, [sat, pr], (t) => al.set(t, T.sil));
}

// 3 · The bull stands ready; a crowd rushes in and two townsmen seize him; his priest and two deacons flee; he watches, sad.
async function sTemple() {
  const name = 'sTemple', v = base(name, { base: 'hook', sun: [860, 720, 0.7] }), sc = v.scene;
  const T = { bu: tt(3, 'bu', 0.6), cr: tt(3, 'cr', 2.0), se: tt(3, 'se', 3.0), hp: tt(3, 'hp', 4.2), fl: tt(3, 'fl', 5.4) };
  capitol(sc); const bz1 = brazier(sc, -11, 0, -15.8), bz2 = brazier(sc, 12, 0, -16.5); const bull = bull3d(); bull.group.position.set(6.4, 0, -18.6); bull.group.rotation.y = Math.PI; sc.add(bull.group);
  const satP = [-0.8, 0, -13];
  const sat = await person(sc, 'sat', satP, { baseYaw: 0.2, mood: [[0, 'happy'], [T.cr + 0.6, 'determined'], [T.fl + 0.3, 'sad']], look: [[0, [0.6, 0]], [T.cr + 0.4, [0.5, 0]], [T.fl + 0.3, [-0.8, 0.1]]], hat: 'mitre' });
  const cl = await Promise.all([[-7.0, -14.4], [-9.0, -13.6], [-11.0, -14.6]].map(([x, z], i) => person(sc, 'cleric' + i, [x, 0, z], { baseYaw: 0.5,
    mood: [[0, 'happy'], [T.cr, 'worried']], look: [[0, [0.6, 0]], [T.cr, [0.8, 0.1]]], poseL: [[0, 'rest'], [T.hp, 'flail']], poseR: [[0, 'rest'], [T.hp, 'flail']],
    walk: [[T.hp + 0.25 + i * 0.1, T.hp + 1.9 + i * 0.1, [x, z], [x - 20, z + 2]]] })));
  const g1 = await person(sc, 'town0', [1.6, 0, -12.6], { baseYaw: -1.2, walk: [[T.cr, T.cr + 0.8, [14, -11.5], [1.6, -12.6]]], mood: 'stern', look: [[0, 'cam'], [T.cr + 0.8, [-0.9, 0]]], poseL: [[0, 'rest'], [T.cr + 0.8, 'reach']], poseR: [[0, 'rest'], [T.cr + 0.8, 'reach']] });
  const g2 = await person(sc, 'town2', [-2.9, 0, -14.0], { baseYaw: 1.0, walk: [[T.cr + 0.1, T.cr + 1.0, [14, -15], [-2.9, -14.0]]], mood: 'stern', look: [[0, [0.9, 0]]], poseR: [[0, 'rest'], [T.cr + 1.0, 'reach']] });
  const mob = await crowd(sc, [[5.5, -11.2], [7.5, -10.4], [9.4, -11.8], [10.2, -9.8]], { mood: [[0, 'stern']], faceTo: [-0.8, -13], from: [T.cr - 0.1, T.cr + 1.0, 10] });
  const keys = [
    { t: 0, look: [6.4, 2.4, -18.6], r: 7.5, a: 40, e: -6, fov: 42 },
    { t: T.cr + 0.4, look: [1.6, 2.9, -13], r: 12.5, a: -4, e: 8, fov: 46 },
    { t: T.hp + 0.5, look: [-7.5, 3.0, -14], r: 9.5, a: -40, e: 4, fov: 44 },
    { t: T.fl + 0.2, look: [-0.8, 3.8, -13], r: 6.2, a: -22, e: 2, fov: 40, dur: 1.0 }];
  return shot(name, v, keys, [sat, ...cl, g1, g2, ...mob], (t) => { bz1.set(t); bz2.set(t); bull.set(t, { snort: 1 }); });
}

// 4 · The priest orders the sacrifice; the bishop answers (his own voice); a townsman kneels and ties the rope from the bull to his feet.
async function sTrial() {
  const name = 'sTrial', v = base(name, { base: 'letter', air: 'embers' }), sc = v.scene;
  const T = { or: tt(4, 'or', 0.4), ha: tt(4, 'ha', 1.6), ik: tt(4, 'ik', 2.4), dm: tt(4, 'dm', 6.4), ti: tt(4, 'ti', 7.4), fe: tt(4, 'fe', 8.6) };
  capitol(sc); const al = altar(sc, 8.6, -15.6, { idol: true }), bz = brazier(sc, -9.6, 0, -14);
  const bull = bull3d(); bull.group.position.set(1.0, 0, -15.2); sc.add(bull.group);
  const satP = [-4.4, 0, -11.4], prP = [5.6, 0, -12.2];
  const sat = await person(sc, 'sat', satP, { baseYaw: 0.35, mood: [[0, 'determined'], [T.fe, 'peaceful']], look: [[0, [0.8, 0]], [T.ik, 'cam'], [T.dm + 0.6, [0.7, 0]], [T.fe, [0.2, -0.45]]],
    poseL: 'staff', propL: 'crozier', poseR: [[0, 'rest'], [T.ik, 'welcome'], [T.dm + 0.6, 'rest']], talk: [[T.ik, T.dm + 0.5]], voice: voiceFor(name), hat: 'mitre' });
  const pr = await person(sc, 'priest', prP, { baseYaw: face(prP, satP) * 0.6, mood: [[0, 'stern'], [T.dm, 'surprised'], [T.ti, 'stern']],
    look: [[0, [-0.6, 0]], [T.or + 0.4, [-0.3, 0.1]], [T.dm, [-0.7, 0]]], poseL: [[0, 'point'], [T.dm, 'rest'], [T.ti, 'point']] });
  const kn = await person(sc, 'town2', [-2.6, 0, -10.6], { baseYaw: -1.4, walk: [[T.ti, T.ti + 0.6, [7, -9.2], [-2.6, -10.6]]], kneel: [[0, 0], [T.ti + 0.65, 1]],
    mood: 'stern', look: [[0, [0, -0.3]]], poseL: [[0, 'rest'], [T.ti + 0.65, 'reach']], poseR: [[0, 'rest'], [T.ti + 0.65, 'reach']], propR: [[0, 'coil'], [T.ti + 0.65, null]], show: [[0, 0], [T.ti, 1]] });
  const mob = await crowd(sc, [[10.6, -10.6], [12.4, -11.8], [13.6, -10.0]], { mood: [[0, 'stern']], faceTo: satP.filter((_, i) => i !== 1) });
  const rp = rope(sc);
  const keys = [
    { t: 0, look: [3.4, 3.4, -13.2], r: 10, a: -36, e: 2, fov: 42 },   // the priest, the bull beside him
    { cu: true, t: T.ha, look: [-4.4, 4.0, -11.4], r: 5.4, a: 22, e: -4, fov: 38, dur: 0.9 },
    { cu: true, t: T.dm, look: [-4.4, 4.05, -11.4], r: 3.8, a: 10, e: -5, fov: 34, dur: 0.7 },
    { t: T.ti + 0.7, look: [-2.8, 1.3, -12.0], r: 8, a: -24, e: 22, fov: 44 }];   // the binding and the rope at his feet in one high shot
  return shot(name, v, keys, [sat, pr, kn, ...mob], (t) => {
    al.set(t); bz.set(t); bull.set(t, { snort: 1 });
    rp.set(new THREE.Vector3(-1.0, 1.7, -15.2), new THREE.Vector3(-4.1, 0.25, -11.1), 0.3, t >= T.fe);
  });
}

// 5 · Side view of the Capitol stairs: a townsman beats the bull; it plunges down, dragging him; the rope snaps (flash), the
//     bull bolts; he lies still on the steps, the halo comes up; the priest on the landing raises his arms.
async function sDrag() {
  const name = 'sDrag', v = base(name, { base: 'feast', air: 'dust' }), sc = v.scene;
  const T = { be: tt(5, 'be', 0.5), pl: tt(5, 'pl', 1.8), di: tt(5, 'di', 3.6), sn: tt(5, 'sn', 4.8), gw: tt(5, 'gw', 6.6) };
  capitol(sc); const bull = bull3d(); sc.add(bull.group);
  const drv = [-4.4, PY, -18.3], prP = [-11.2, PY, -20.0];   // the driver stands in front of the bull, toward the camera
  const sat = await person(sc, 'sat', [-7.2, PY, ZL], { mood: [[0, 'pain'], [T.pl + 0.9, 'peaceful']], look: [[0, [0, 0]]], poseL: 'overhead', poseR: 'overhead', halo: T.sn + 0.4 });
  const driver = await person(sc, 'town0', drv, { baseYaw: 1.9, mood: 'stern', look: [[0, [0.5, -0.3]]], poseR: [[0, 'raise'], [T.be, 'strike'], [T.be + 0.45, 'raise'], [T.pl - 0.1, 'strike'], [T.pl + 0.5, 'raise']], propR: 'stick' });
  const pr = await person(sc, 'priest', prP, { baseYaw: 0.6, mood: 'stern', look: [[0, [0.6, -0.3]], [T.gw, [0.3, 0.3]]], poseL: [[0, 'rest'], [T.gw, 'praise']], poseR: [[0, 'rest'], [T.gw, 'praise']] });
  const mob = await crowd(sc, [[13.0, -19.0], [14.6, -17.4], [16.2, -19.4], [15.4, -15.8]], { mood: [[0, 'stern'], [T.sn, 'surprised']], faceTo: [2, -21] });
  const rp = rope(sc), flash = sprite(GLOW, 1, 0, true); sc.add(flash);
  // bull centre: on the landing at -2.6 → down the stairs (ease in) until the snap → bolts off to the right
  const bxAt = (t) => (t < T.pl ? -2.6 : t < T.sn ? lerp(-2.6, 8.2, ((t - T.pl) / (T.sn - T.pl)) ** 1.6) : 8.2 + (t - T.sn) * 14);
  const xfSnap = bxAt(T.sn) - 4.9, faceAt = new THREE.Vector3(xfSnap - 3.3, pathY(xfSnap - 3.3) + 1.2, ZL);
  const keys = [
    { t: 0, look: [-3.6, PY + 2.6, -19.6], r: 8.5, a: 26, e: -6, fov: 42 },
    { t: T.pl + 0.8, look: [2.6, 1.6, ZL], r: 12, a: 40, e: 36, fov: 46 },
    { cu: true, t: T.sn, look: faceAt.toArray(), r: 7.0, a: 10, e: 50, fov: 42, dur: 1.0 },
    { t: T.gw, look: [-11.2, PY + 3.4, -20], r: 8.5, a: -26, e: -14, fov: 42, dur: 1.1 }];
  return shot(name, v, keys, [sat, driver, pr, ...mob], (t) => {
    const b = bxAt(t), running = t > T.pl && t < T.sn + 1.2 ? 1 : 0;
    bull.group.position.set(b, Math.max(pathY(b - 1.2), pathY(b + 1.0)), ZL); bull.group.rotation.z = -slopeAt(b) * 0.8; bull.group.visible = b < 26;
    bull.set(t, { run: running, snort: running ? 0 : 1, head: t > T.be && t < T.pl ? -0.2 : 0 });
    const xf = t < T.sn ? Math.max(-7.2, b - 4.9) : xfSnap; layAt(sat, xf, ZL);
    const feet = sat.holder.position.clone().add(new THREE.Vector3(0.2, 0.1, 0)), tail = new THREE.Vector3(b - 2.0, bull.group.position.y + 1.6, ZL);
    if (t < T.sn) rp.set(tail, feet, 0.1); else rp.set(feet, feet.clone().add(new THREE.Vector3(0.8, -0.1, 0.2)), 0.05);   // a frayed end stays on his feet
    const fu = (t - T.sn) / 0.5; flash.visible = fu > 0 && fu < 1; flash.material.opacity = 0.9 * Math.sin(Math.PI * Math.min(1, Math.max(0, fu))); flash.scale.setScalar(2 + fu * 6); flash.position.copy(feet).add(new THREE.Vector3(1.4, 0.8, 0.5));
  });
}

// 6 · Night: two veiled women walk to the trench; the coffin sinks and the mound rises; they kneel; the candle; Saint-Sernin
//     rises behind them, glowing.
async function sBurial() {
  const name = 'sBurial', v = base(name, { base: 'death' }), sc = v.scene;
  const T = { tw: tt(6, 'tw', 0.5), co: tt(6, 'co', 2.2), dg: tt(6, 'dg', 3.8), si: tt(6, 'si', 5.0), ba: tt(6, 'ba', 6.6), na: tt(6, 'na', 8.6) };
  const trench = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: '#1e1812', transparent: true, opacity: 0.85 })); trench.rotation.x = -Math.PI / 2; trench.scale.set(2.6, 1.1, 1); trench.position.set(0, 0.03, -16); sc.add(trench);
  const cof = coffin3d(); cof.position.set(0, 0, -16); sc.add(cof);
  const mound = ball(1, paint('#5a4632'), 2.4, 0.8, 1.1); mound.position.set(0, 0, -16); sc.add(mound);
  const cd = candle(sc, 0, 0.75, -15.4);
  const ser = sernin3d(); ser.position.set(0, -80, -66); ser.rotation.y = 0.35; sc.add(ser);
  const serGlow = sprite(GLOW, 70, 0, true); serGlow.position.set(0, 14, -70); sc.add(serGlow);
  const w0 = await person(sc, 'woman0', [-3.4, 0, -14.6], { baseYaw: 0.9, walk: [[0, 1.4, [-2.4, -24.5], [-3.4, -14.6]]], mood: [[0, 'sad'], [T.co + 0.4, 'peaceful'], [T.ba + 0.3, 'awe']],
    kneel: [[0, 0], [T.co + 0.4, 1]], poseL: [[0, 'rest'], [T.co + 0.4, 'pray']], poseR: [[0, 'rest'], [T.co + 0.4, 'pray']], look: [[0, [0.6, 0.3]], [T.ba + 0.3, [0.2, 0.55]]] });
  const w1 = await person(sc, 'woman1', [3.4, 0, -15.2], { baseYaw: -0.9, walk: [[0, 1.4, [2.6, -25], [3.4, -15.2]]], mood: [[0, 'sad'], [T.co + 0.4, 'peaceful'], [T.ba + 0.3, 'awe']],
    kneel: [[0, 0], [T.co + 0.5, 1]], poseL: [[0, 'rest'], [T.co + 0.5, 'pray']], poseR: [[0, 'rest'], [T.co + 0.5, 'pray']], look: [[0, [-0.6, 0.3]], [T.ba + 0.3, [-0.2, 0.55]]] });
  const keys = [
    { t: 0, look: [0, 2.6, -15], r: 13, a: 0, e: 5, fov: 46 },
    { t: T.co, look: [0, 0.6, -16], r: 7.5, a: 8, e: 55, fov: 44, dur: 1.2 },
    { cu: true, t: T.dg, look: [0, 1.0, -15.6], r: 4.6, a: 30, e: 20, fov: 42, dur: 0.9 },
    { t: T.ba, look: [0, 10, -60], r: 52, a: 2, e: -3, fov: 50, dur: 1.5 },
    { t: T.na, look: [0, 12, -62], r: 46, a: -3, e: -2, fov: 48 }];
  return shot(name, v, keys, [w0, w1], (t) => {
    const cs = sm((t - T.co) / 1.2); cof.position.y = -1.2 * cs; cof.visible = cs < 0.98;
    const ms = sm((t - T.co - 0.5) / 0.9); mound.scale.set(2.4 * Math.max(0.01, ms), 0.8 * Math.max(0.01, ms), 1.1 * Math.max(0.01, ms)); mound.visible = ms > 0.01;
    cd.set(t, T.dg - 0.2);
    const rs = sm((t - T.ba) / 1.6); ser.position.y = lerp(-80, -6, rs); serGlow.material.opacity = 0.5 * rs;
  });
}

// 7 · Feast: the saint in glory before Saint-Sernin, crozier and martyr's palm, the bull calm beside him; he blesses us.
async function sGlory() {
  const name = 'sGlory', v = base(name, { base: 'glory' }), sc = v.scene;
  const T = { fd: tt(7, 'fd', 0.6), pa: tt(7, 'pa', 2.0), to: tt(7, 'to', 3.0), ss: tt(7, 'ss', 4.0), pf: tt(7, 'pf', 5.2) };
  const ser = sernin3d(); ser.position.set(10, -6, -66); ser.rotation.y = 0.5; sc.add(ser);
  const bull = bull3d(); bull.group.position.set(4.6, 0, -17); bull.group.rotation.y = Math.PI + 0.3; sc.add(bull.group);
  const satP = [-2, 0, -14];
  const sat = await person(sc, 'sat', satP, { baseYaw: 0.1, halo: true, mood: [[0, 'tender'], [T.pa, 'happy'], [T.ss, 'tender']], look: [[0, 'cam'], [T.pa, [0.6, 0.35]], [T.to + 0.4, 'cam']],
    poseL: 'staff', propL: 'crozier', poseR: [[0, 'staff'], [T.ss, 'bless']], propR: [[0, 'palm'], [T.ss, null]], hat: 'mitre' });
  const keys = [
    { t: 0, look: [-2, 3.9, -14], r: 8.2, a: 14, e: -6, fov: 42 },
    { t: T.pa, look: [10, 12, -62], r: 44, a: 6, e: 1, fov: 48, dur: 1.3 },
    { cu: true, t: T.ss, look: [-2, 4.0, -14], r: 6.4, a: 0, e: 0, fov: 40, dur: 1.0 }];
  return shot(name, v, keys, [sat], (t) => bull.set(t, { snort: 0, head: 0.05 }));
}

const MAKERS = { sDragHook, sCity, sHook, sTemple, sTrial, sDrag, sBurial, sGlory };
export const BUILD = MAKERS;

if (!window.BG3D_LIB) {
  const cvs = [...document.querySelectorAll('canvas.bg3d')];
  const views = [];
  for (const cv of cvs) {   // each canvas builds its own world (scene 0 has a second copy for the loop)
    const sc = cv.closest('.scene'), renderer = newRenderer(cv);
    const Z = +sc.dataset.zero, C = +sc.dataset.start, D = +sc.dataset.duration, v = await MAKERS[cv.dataset.bg3d]();
    views.push({ renderer, v, Z, active: (T) => T >= C - 0.05 && T <= C + D + 0.05 });
  }
  const renderAt = (T) => { for (const w of views) { if (!w.active(T)) continue; w.v.update(Math.max(0, T - w.Z)); w.renderer.render(w.v.scene, w.v.cam); } };
  window.__views = views;   // debugging aid
  window.addEventListener('hf-seek', (e) => renderAt(e.detail.time));
  renderAt(0);
  window.__bg3dDone && window.__bg3dDone();
}
