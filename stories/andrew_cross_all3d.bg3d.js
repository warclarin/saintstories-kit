// three.js for St. Andrew: the X cross at Patras, ALL-3D (2026-11-29): every person and prop is 3D; the camera glides freely
// (camSpline, keys { t, look, r, a, e, fov, cu }, azimuth 0 = camera on +z of the target, elevation + looks down). Word times:
// bg3d_vars.T. Patras: a beach on its gulf (taurica), the town with its temple and stone pines on the right, fishing boats and
// drying nets on the shore; the forum and tribunal (roma).
//   sHook   Andrew tied on the X cross by the sea, over the governor's shoulder; the camera rises over a crowd of thousands
//   sForum  the forum: Andrew preaching to townspeople (Maximilla among them); the governor arrives and points: "a false law"
//   sCourt  the tribunal: the governor sentences him; the X cross stands ready; Andrew opens his arms to it (seen through it)
//   sTwo    soldiers finish the ropes (tied, not nailed); two days pass (night falls twice); the crowd grows and turns on the governor
//   sLight  the governor comes to untie him; Andrew prays; a great light comes down; he dies, head bowed, in the light
//   sBurial night: Maximilla kneels by his body by a rock tomb; the empty cross on the shore, the crowd kneeling with lamps
//   sGlory  Andrew in glory on the headland by his cross; Scotland's flag (the saltire) flies beside him; blessing
// Exported for later reels: saltire3d, andrewOnCross, farCrowd, lightBeam, saltireFlag, tribunal3d, patras, ladder3d, torch3d.
import * as THREE from './three.module.min.js';
window.BG3D_MANUAL = true;
const B = await import('./bakhita.bg3d.js');
const { glowTex, canvasTex } = B;
const prevLib = window.BG3D_LIB;
window.BG3D_LIB = true;
const C = await import('./clement.bg3d.js');
const N = await import('./andrew.bg3d.js');
const R = await import('./roma.bg3d.js');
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
const SHADOW = glowTex([[0, 'rgba(20,12,20,.5)'], [1, 'rgba(20,12,20,0)']]);
const glowSprite = (tex, s, op = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); return m; };
const shadow = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: SHADOW, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; return m; };

const S = 1.45;                 // adult people scale (≈ 4.2 tall); face centre y = 3.65 standing
const GOLD = '#f2c46b';
const WOOD = '#7a5232';

// ================================================================ props
/** The X cross (saltire): two rough beams crossing at `cy`, splayed `ang` from the vertical, ropes ready. Faces +z. */
export function saltire3d({ cy = 3.25, ang = 0.75, len = 9.4, wood = WOOD } = {}) {
  const g = new THREE.Group(), wm = paint(wood), wd = paint(dark(wood, 0.22)), dirs = [];
  for (const s of [1, -1]) {
    const b = box(0.44, len, 0.4, wm); b.position.set(0, cy, -0.42); b.rotation.z = s * ang; g.add(b);
    for (let k = 0; k < 4; k++) { const grain = box(0.05, len * (0.5 + 0.1 * k), 0.41, wd); grain.position.set(-0.12 + 0.08 * k, cy, -0.42); grain.rotation.z = s * ang; g.add(grain); }   // bark seams
    dirs.push(new THREE.Vector2(-Math.sin(s * ang), Math.cos(s * ang)));
  }
  g.add(put(box(0.6, 0.6, 0.5, wd), 0, cy, -0.42).rotateZ(Math.PI / 4));   // the lashed joint
  const rm = paint('#c8a870');
  for (let k = 0; k < 3; k++) { const lash = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 16), rm); lash.position.set(0, cy, -0.42); lash.rotation.set(0, 0, k * 0.6 + 0.3); g.add(lash); }
  for (const s of [-1, 1]) {   // stones wedged round each foot of the cross
    const fx = s * Math.tan(ang) * cy;
    for (let k = 0; k < 4; k++) { const st = ball(0.42 + 0.1 * (k % 2), paint(k % 2 ? '#8a8274' : '#a49a88'), 1.2, 0.6, 1); st.position.set(fx + (k - 1.5) * 0.45, 0.15, -0.42 + (k % 2 ? 0.45 : -0.4)); g.add(st); }
  }
  g.userData = { cy, ang, dirs };
  return g;
}
/** A rope ring around beam `s` (±1) of a saltire at distance d from the crossing (d < 0 = lower arm). */
function beamRing(cross, s, d) {
  const { cy, ang } = cross.userData, a = s * ang, dir = new THREE.Vector2(-Math.sin(a), Math.cos(a));
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.075, 6, 18), paint('#c8a870'));
  r.position.set(dir.x * d, cy + dir.y * d, -0.42); r.rotation.set(Math.PI / 2, 0, a, 'ZYX'); cross.add(r);
  const r2 = r.clone(); r2.position.add(new THREE.Vector3(dir.x * 0.18, dir.y * 0.18, 0)); cross.add(r2);
  return new THREE.Vector3(dir.x * d, cy + dir.y * d, -0.42);
}
const XARMS = { out: 2.32, fwd: 0.04, twist: 0.1, bend: 0.06, wrist: [0.1, 0, 0.3], hand: 'relaxed' };
const BOUND = { out: -0.18, fwd: 0.42, twist: 0.55, bend: 0.8, wrist: [0.5, 0.1, -0.1], hand: 'relaxed' };   // wrists together in front
/** Andrew tied (not nailed) on the X cross at [x, z]: feet FY above the ground, wrists and ankles roped to the beams. */
export async function andrewOnCross(sc, [x, z], o = {}, { FY = 1.35, hands = 2.15, feet = -2.35 } = {}) {
  const cr = saltire3d({ cy: FY + 1.95 }); cr.position.set(x, 0, z); sc.add(cr);
  const m = paint('#c8a870');
  for (const s of [-1, 1]) {
    beamRing(cr, s, hands);
    const lo = beamRing(cr, s, feet);   // ankle ropes run from the lower beams to his feet
    const a = lo.clone(), b = new THREE.Vector3(s * 0.32, FY + 0.12, 0.3);
    const mid = a.clone().lerp(b, 0.5); mid.y -= 0.12;
    cr.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 12, 0.06, 6), m));
    cr.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 14), m), s * 0.3, FY + 0.12, 0.32).rotateX(Math.PI / 2));
  }
  const ch = await person(sc, 'andrew', [x, FY, z + 0.05], { pose: XARMS, energy: 0.6, ...o });
  cr.add(put(shadow(4, 2.4), 0, 0.03, 0.6));
  return { cross: cr, ch };
}
export function ladder3d(len = 5.2) {
  const g = new THREE.Group(), m = paint('#8a6440');
  for (const s of [-1, 1]) g.add(put(box(0.12, len, 0.12, m), s * 0.38, len / 2, 0));
  for (let k = 1; k < 7; k++) g.add(put(box(0.76, 0.08, 0.1, m), 0, (k * len) / 7, 0));
  return g;
}
export function torch3d(sc, x, y, z, h = 2.6) {
  const g = new THREE.Group(); g.add(put(cyl(0.07, 0.09, h, paint('#5a3a22'), 6), 0, h / 2, 0)); g.add(put(cyl(0.16, 0.1, 0.3, paint('#3a2418'), 8), 0, h + 0.1, 0));
  const f = glowSprite(GLOW, 1.6), core = glowSprite(WHITE, 0.6); f.position.y = core.position.y = h + 0.5; g.add(f); g.add(core);
  g.position.set(x, y, z); sc.add(g);
  return { group: g, set(t) { const k = 1 + 0.12 * Math.sin(t * 11 + x) + 0.08 * Math.sin(t * 17.3 + z); f.scale.setScalar(1.6 * k); core.scale.setScalar(0.6 * k); } };
}
/** Thousands of people as instanced low figures (body, head, raised arm), facing a point; they can arrive (grow), raise
 *  fists (raise 0..1) and kneel. Colours vary per figure; deterministic. */
export function farCrowd(sc, { n = 400, x0 = -30, x1 = 30, z0 = -4, z1 = -14, face = [0, -17], seed = 1, clear = [], grow = null, kneel = 0, lamps = 0 } = {}) {
  const r = rng(seed), P = [];
  const COL = ['#8a5a3a', '#5a6a8a', '#7a7a4a', '#a8806a', '#6a4a5a', '#c8b48a', '#4e6a5a', '#9a4a3a', '#e8dcc4', '#7a5a7a'];
  const SK = ['#d9a47e', '#c48a5f', '#e2b48f', '#b8805a', '#dcae88'], HAIR = ['#3a2618', '#2a1c14', '#5a3a22', '#8a7a6a', '#1e140e'];
  for (let tries = 0; P.length < n && tries < n * 8; tries++) {
    const x = lerp(x0, x1, r()), z = lerp(z0, z1, r());
    if (clear.some(([cx, cz, cr]) => (x - cx) ** 2 + (z - cz) ** 2 < cr * cr)) continue;
    if (P.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 1.1)) continue;
    P.push({ x, z, s: 0.82 + 0.3 * r(), yaw: yawTo([x, z], face) + (r() - 0.5) * 0.5, ph: r() * 6.28, c: COL[(r() * COL.length) | 0], sk: SK[(r() * SK.length) | 0],
      h: HAIR[(r() * HAIR.length) | 0], fist: r() < 0.4, side: r() < 0.5 ? -1 : 1, t0: grow ? lerp(grow[0], grow[1], r()) : -1, kn: r() < kneel });
  }
  const mat = () => new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const bodyG = new THREE.CylinderGeometry(0.5, 0.8, 2.2, 9), headG = new THREE.SphereGeometry(0.58, 12, 9), hairG = new THREE.SphereGeometry(0.6, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), armG = new THREE.CylinderGeometry(0.14, 0.12, 1.25, 6);
  const IM = [bodyG, headG, hairG, armG].map((geo) => { const m = new THREE.InstancedMesh(geo, mat(), P.length); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sc.add(m); return m; });
  const col = new THREE.Color();
  P.forEach((p, i) => { IM[0].setColorAt(i, col.set(p.c)); IM[1].setColorAt(i, col.set(p.sk)); IM[2].setColorAt(i, col.set(p.h)); IM[3].setColorAt(i, col.set(p.c)); });
  IM.forEach((m) => { m.instanceColor.needsUpdate = true; });
  let lampM = null;
  if (lamps) { lampM = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: GLOW, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), P.length); sc.add(lampM); }
  const D = new THREE.Object3D(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const set = (m, i, x, y, z, yaw, sx, sy, sz, rz = 0) => { D.position.set(x, y, z); D.rotation.set(0, yaw, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); m.setMatrixAt(i, D.matrix); };
  return { count: P.length, update(t, { raise = 0, cam = null } = {}) {
    P.forEach((p, i) => {
      const k = p.t0 < 0 ? 1 : sm((t - p.t0) / 0.45), s = p.s * Math.max(0.001, k), kn = p.kn ? 0.62 : 1;
      const bob = 0.05 * Math.sin(t * 2.1 + p.ph) * s, hy = (2.2 * kn + 0.42) * s + bob;
      set(IM[0], i, p.x, 1.1 * kn * s, p.z, p.yaw, s, s * kn, s);
      set(IM[1], i, p.x, hy, p.z, p.yaw + 0.25 * Math.sin(t * 0.7 + p.ph), s, s, s);
      set(IM[2], i, p.x, hy + 0.06 * s, p.z, p.yaw, s * 1.02, s * 1.02, s * 1.02);
      const up = p.fist ? raise * (0.85 + 0.15 * Math.sin(t * 6 + p.ph)) : 0, ax = p.side * 0.62 * s;
      const cx = Math.cos(p.yaw), sx = -Math.sin(p.yaw);
      set(IM[3], i, p.x + ax * cx, (1.85 * kn + 0.62 * up) * s, p.z + ax * sx, p.yaw, s * (up > 0.02 ? 1 : 0.001), s * Math.max(0.001, up), s, -p.side * 0.25);
      if (lampM) { D.position.set(p.x, (1.9 * kn) * s, p.z); D.quaternion.copy(cam ? cam.quaternion : Q); const ls = 1.3 * s * (1 + 0.1 * Math.sin(t * 9 + p.ph)) * k; D.scale.set(ls, ls, ls); D.updateMatrix(); lampM.setMatrixAt(i, D.matrix); }
    });
    IM.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    if (lampM) lampM.instanceMatrix.needsUpdate = true;
    void UP;
  } };
}
/** The great light: a soft column from the sky onto (x, z), a halo of light round him and motes rising. set(t, k). */
export function lightBeam(sc, x, z, { y = 5, r0 = 3.2, r1 = 6.5 } = {}) {
  const tex = canvasTex(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,250,230,0.05)'); g.addColorStop(0.55, 'rgba(255,244,210,0.55)'); g.addColorStop(1, 'rgba(255,250,236,0.95)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 90, 32, 1, true), mat); beam.renderOrder = 2; beam.position.set(x, 45, z); sc.add(beam);
  const g1 = glowSprite(WHITE, 11, 0), g2 = glowSprite(GLOW, 26, 0); g1.position.set(x, y, z - 1.6); g2.position.set(x, y + 1, z - 2.2);   // behind him: he stays visible sc.add(g2); sc.add(g1);
  const r = rng(77), motes = [];
  for (let k = 0; k < 40; k++) { const m = glowSprite(WHITE, 0.35, 0); m.userData = { a: r() * 6.28, rr: 0.6 + r() * r1 * 0.7, sp: 1 + r() * 2, ph: r() * 20 }; sc.add(m); motes.push(m); }
  return { set(t, k) {
    mat.opacity = 0.26 * k; g1.material.opacity = 0.8 * k; g2.material.opacity = 0.45 * k;
    for (const m of motes) { const u = m.userData, yy = ((t * u.sp + u.ph) % 18); m.position.set(x + Math.cos(u.a + t * 0.3) * u.rr, y - 4 + yy, z + Math.sin(u.a + t * 0.3) * u.rr); m.material.opacity = k * 0.9 * Math.sin(Math.PI * yy / 18); }
  } };
}
/** Scotland's flag: the white saltire on blue (St. Andrew's cross), waving on a pole at (x, z). */
export function saltireFlag(sc, x, z, { h = 10, w = 5.4, fh = 3.4 } = {}) {
  const g = new THREE.Group(); g.add(put(cyl(0.12, 0.16, h, paint('#d8d0c0'), 10), 0, h / 2, 0)); g.add(put(ball(0.22, paint(GOLD)), 0, h + 0.15, 0));
  const tex = canvasTex(512, 320, (c, W, H) => { c.fillStyle = '#0065bd'; c.fillRect(0, 0, W, H); c.strokeStyle = '#ffffff'; c.lineWidth = H * 0.2; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(W, H); c.moveTo(W, 0); c.lineTo(0, H); c.stroke(); });
  const geo = new THREE.PlaneGeometry(w, fh, 30, 12); geo.translate(w / 2, 0, 0);
  const cloth = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); cloth.position.set(0.12, h - fh / 2 - 0.2, 0); g.add(cloth);
  const base = geo.attributes.position.array.slice();
  g.position.set(x, 0, z); sc.add(g);
  return { group: g, set(t) {
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) { const u = base[i] / w; p[i + 2] = u * (0.45 * Math.sin(t * 4.2 - u * 7) + 0.15 * Math.sin(t * 7.1 - u * 13 + base[i + 1])); p[i + 1] = base[i + 1] - u * 0.25 * (1 + 0.3 * Math.sin(t * 3)); }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  } };
}
/** The governor's tribunal: a stone podium with steps, his chair, columns and red banners behind, braziers either side. */
export function tribunal3d(sc, x, z, { top = 1.4 } = {}) {
  const g = new THREE.Group(), st = paint('#e6dac2'), dk = paint('#cbbd9f');
  g.add(put(box(9, top, 6, st), 0, top / 2, 0)); g.add(put(box(9.3, 0.16, 6.3, paint(light('#e6dac2', 0.2))), 0, top, 0));
  for (let k = 0; k < 4; k++) g.add(put(box(4, (top * (k + 1)) / 5, 0.7, k % 2 ? st : dk), 0, (top * (k + 1)) / 10, 3.0 + (4 - k) * 0.7 - 0.35));
  const chair = new THREE.Group(), cm = paint('#b88a3a');
  chair.add(put(box(1.4, 0.18, 1.0, paint('#a8202c')), 0, 1.0, 0));
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 16, Math.PI), cm); l.position.set(s * 0.6, 0.48, 0); l.rotation.y = Math.PI / 2; l.rotation.z = Math.PI; chair.add(l); }
  chair.position.set(1.6, top, -1.6); g.add(chair);
  for (const cx of [-3.6, -1.2, 1.2, 3.6]) { g.add(put(cyl(0.34, 0.38, 7.5, paint('#efe6d2'), 14), cx, top + 3.75, -2.6)); g.add(put(box(0.9, 0.3, 0.9, dk), cx, top + 7.6, -2.6)); }
  g.add(put(box(8.6, 0.8, 1.0, st), 0, top + 8.1, -2.6));
  for (const bx of [-2.4, 2.4]) {   // red banners with a gold eagle disc
    const ban = box(1.3, 3.2, 0.06, paint('#a8202c')); ban.position.set(bx, top + 5.3, -2.0); g.add(ban);
    g.add(put(new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), paint(GOLD)), bx, top + 5.9, -1.96)); g.add(put(box(1.4, 0.08, 0.08, paint(GOLD)), bx, top + 6.95, -2.0));
  }
  g.position.set(x, 0, z); sc.add(g);
  const fires = [-4.6, 4.6].map((bx) => torch3d(sc, x + bx, 0, z + 2.6, 2.2));
  return { group: g, top, set(t) { fires.forEach((f) => f.set(t)); } };
}
/** Patras on its gulf: the town and its hill temple on the right, stone pines, boats drawn up and nets drying on the left. */
export function patras(sc, { lit = 0, boats = true, seed = 7 } = {}) {
  const t1 = N.town3d(22, 66, 4, 11, seed, { lit }); sc.add(t1.group);
  const t2 = N.town3d(30, 80, -6, 8, seed + 3, { lit }); t2.group.position.y = 1.2; sc.add(t2.group);
  const hill = ball(16, paint('#a89a72'), 1.6, 0.45, 1); hill.position.set(58, -2.5, -16); sc.add(hill);
  const tm = R.romanTemple3d({ stone: '#efe4d0', roof: '#9a5a3a' }); tm.scale.setScalar(0.5); tm.position.set(54, 4.0, -18); tm.rotation.y = -0.5; sc.add(tm);
  [[20, 0, 7, 1], [26, -6, 8, 2], [44, -9, 9, 3], [-24, -2, 7.5, 4], [-31, 2, 8.5, 5]].forEach(([x, z, h, s]) => sc.add(R.stonePine3d(x, z, h, s)));
  if (boats) {
    [[-22, -18.2, 0.3], [-16.5, -19.3, -0.4]].forEach(([x, z, ry]) => { const b = N.boat3d({ s: 0.95, sailOn: false }); b.position.set(x, -0.1, z); b.rotation.set(0, ry, 0.12); sc.add(b); });
    const nm = new THREE.MeshLambertMaterial({ color: '#8a7a5a', transparent: true, opacity: 0.75, side: THREE.DoubleSide });
    for (const nx of [-27, -21]) {   // nets drying between poles
      for (const s of [0, 4.2]) sc.add(put(cyl(0.08, 0.1, 3.2, paint('#6a4a2a'), 6), nx + s, 1.6, -12.5));
      const net = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.2, 8, 4), nm); net.position.set(nx + 2.1, 1.9, -12.5); sc.add(net);
    }
    for (let k = 0; k < 4; k++) { const bk = cyl(0.45, 0.35, 0.6, paint(k % 2 ? '#a07a48' : '#8a6438'), 10); bk.position.set(-18 + k * 1.1, 0.3, -11.2 - (k % 2) * 0.8); sc.add(bk); }
  }
  const r = rng(seed + 11);
  for (let k = 0; k < 26; k++) { const st = ball(0.3 + r() * 0.5, paint(r() < 0.5 ? '#9a9080' : '#b4a890'), 1.3, 0.55, 1); st.position.set(lerp(-34, 34, r()), 0.1, lerp(-19.5, 6, r())); sc.add(st); }
}
/** A low sandy mound under the cross with rocks round it. */
function mound(sc, x, z) {
  const m = ball(5.2, paint('#c4b088'), 1, 0.16, 0.8); m.position.set(x, 0, z); sc.add(m);
  const r = rng(5); for (let k = 0; k < 9; k++) { const a = r() * 6.28, st = ball(0.35 + r() * 0.4, paint(r() < 0.5 ? '#8e8474' : '#a89c88'), 1.2, 0.6, 1); st.position.set(x + Math.cos(a) * (4 + r()), 0.12, z + Math.sin(a) * (3.2 + r())); sc.add(st); }
}
/** Night overlay for a time-lapse: a sky dome that darkens the far set and the people's light. set(k). */
function nightDome(sc, cam) {
  const tex = B.skyTex([[0, '#0a0e2a'], [0.5, '#1a2048'], [0.62, '#3a3a64'], [1, '#2a2a48']]);
  const m = new THREE.Mesh(new THREE.SphereGeometry(240, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  sc.add(m);
  const st = B.stars ? B.stars(120, 21, 0.8, { el0: 0.3, el1: 0.7 }) : null; if (st) { st.traverse((o) => { if (o.material) { o.material.transparent = true; o.material.opacity = 0; } }); sc.add(st); }
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ color: '#0e1430', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
  veil.position.z = -1; veil.renderOrder = 999; cam.add(veil); if (!cam.parent) sc.add(cam);   // the night falls on everything in view
  return { set(k) { m.material.opacity = 0.88 * k; veil.material.opacity = 0.62 * k; if (st) st.traverse((o) => { if (o.material) o.material.opacity = k; }); } };
}

// ================================================================ people
const KIND = {
  andrew: { top: '#4e7a5a', mantle: '#c8843a', lining: '#e8c070', trim: GOLD, belt: false, skin: '#dca47c', hair: '#ece8e0', hairStyle: 'old', beard: '#ece8e0', beardStyle: 'long', age: 'old', iris: '#3a2a20', halo: true },
  gov: { top: '#f4eee2', plain: true, mantle: '#f6f2ea', lining: '#7a2a6a', trim: '#7a2a6a', belt: false, skin: '#e8bc9a', hair: '#4a3a30', hairStyle: 'short', beard: null, age: 'mid', iris: '#4a3a2a' },
  max: { top: '#8a3a5a', mantle: '#5a2a4a', lining: GOLD, trim: GOLD, veil: '#efe6d6', veilHair: 'hidden', belt: false, skin: '#e8bc9a', hair: '#3a2618', beard: null, age: 'mid', iris: '#3a2a20' },
  ...Object.fromEntries([['#d9a47e', '#2a1c14', null], ['#c48a5f', '#3a2618', '#3a2618'], ['#e2b48f', '#5a3a22', null]].map(([skin, hair, beard], i) => ['sol' + i,
    { top: '#a8282c', plain: true, mantle: '#6e1a1e', lining: '#8a2a2a', belt: '#5a3a22', trim: '#c8a050', skin, hair, hairStyle: 'short', beard, beardStyle: beard ? 'short' : null, age: i ? 'mid' : 'young', iris: '#3a2a20', hat: 'helmet' }])),
  ...Object.fromEntries([['#8a5a3a', '#3a2618', '#c48a5f'], ['#5a6a8a', '#2a1c14', '#d9a47e'], ['#7a7a4a', '#5a3a22', '#b8805a'], ['#9a4a3a', '#8a7a6a', '#dcae88']].map(([top, hair, skin], i) => ['town' + i,
    { top, plain: true, mantle: i === 1 ? '#6a4a3a' : null, belt: '#4a3020', trim: dark(top, 0.2), skin, hair, hairStyle: i % 2 ? 'curly' : 'short', beard: i === 1 ? null : hair, beardStyle: i === 1 ? null : 'short', age: i === 3 ? 'old' : 'mid', iris: '#3a2a20' }])),
  ...Object.fromEntries([['#6a7a9a', '#e8dcc8', '#d9a47e'], ['#9a6a4a', '#5a4a3a', '#c48a5f']].map(([top, veil, skin], i) => ['wom' + i,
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

// ================================================================ wiring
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
const shore = (name, base, o = {}) => C.taurica(name, { base, beach: true, cliffs: true, town: null, ships: [], quarry: null, near: '#c8b48a', stone: '#d8c8a8', ...o });
const city = (name, base = 'city', o = {}) => R.roma(name, { base, colosseum: false, aqueduct: false, ...o });
const CX = [0, -17];            // the cross on the shore
const FACE_X = 4.95;            // Andrew's face height on the cross
const CROWD_CLEAR = [[0, -17, 6.5], [-7.5, -9.5, 3]];

// ================================================================ scenes
// 0 · Over the governor's shoulder: Andrew tied on the X cross by the sea, speaking to the people; the camera rises over a
//     crowd of thousands on the beach; back to Andrew, who looks at us on "This is Saint Andrew".
async function sHook() {
  const name = 'sHook', v = shore(name, 'relics'), sc = v.scene;
  const T = { gv: tt(0, 'gv', 0.5), ti: tt(0, 'ti', 1.0), tw: tt(0, 'tw', 2.6), li: tt(0, 'li', 4.0), th: tt(0, 'th', 5.07) };
  patras(sc); mound(sc, CX[0], CX[1] + 0.5);
  const { ch: an } = await andrewOnCross(sc, CX, { mood: [[0, 'determined'], [T.tw, 'happy']], look: [[0, [0.35, -0.12]], [T.tw, [-0.3, -0.15]], [T.th - 0.3, 'cam']] });
  const gv = await person(sc, 'gov', [-3.1, 0, -12.8], { baseYaw: yawTo([-3.1, -12.8], CX), mood: 'stern', look: [[0, [0.1, 0.15]]], poseR: [[0, 'rest'], [T.ti, 'point'], [T.tw + 0.6, 'rest']] });
  const so = await Promise.all([[-4.2, -15.0], [4.2, -15.4]].map(([x, z], k) => person(sc, 'sol' + k, [x, 0, z], { baseYaw: k ? 0.5 : -0.5, mood: 'stern', poseR: 'staff', propR: 'stick', look: [[0, [0, 0]]] })));
  const near = await crowd(sc, [[7.4, -10.8], [10.2, -12.2], [12.6, -10.4], [-9.6, -12.4], [-12.4, -11]], { mood: [[0, 'awe'], [T.li, 'happy']], look: [[0, [0, 0.2]]] });
  const far = farCrowd(sc, { n: 520, x0: -34, x1: 34, z0: 8, z1: -14.5, clear: [...CROWD_CLEAR, [7.4, -10.8, 2], [10.2, -12.2, 2], [12.6, -10.4, 2], [-9.6, -12.4, 2], [-12.4, -11, 2]], seed: 3 });
  const keys = [
    { cu: true, t: 0, look: [0, FACE_X - 0.2, -17], r: 9.6, a: -24, e: -2, fov: 40 },
    { t: T.tw - 0.1, look: [0, 3.2, -11], r: 24, a: 16, e: 26, fov: 48 },
    { cu: true, t: T.th + 0.15, look: [0, FACE_X - 0.1, -17], r: 7.6, a: 6, e: 2, fov: 38 }];
  return shot(name, v, keys, [an, gv, ...so, ...near], (t) => far.update(t));
}

// 1 · The forum of Patras: Andrew preaching on the temple steps; townspeople and Maximilla listen; the camera rises over the
//     forum toward the gulf; the governor arrives with soldiers and points at him: "a false law".
async function sForum() {
  const name = 'sForum', v = city(name), sc = v.scene;
  const T = { oa: tt(1, 'oa', 0.1), fa: tt(1, 'fa', 1.6), pa: tt(1, 'pa', 3.8), gv: tt(1, 'gv', 5.68), fl: tt(1, 'fl', 6.9) };
  const tm = R.romanTemple3d({ stone: '#efe4d0', roof: '#9a5a3a' }); tm.scale.setScalar(0.62); tm.position.set(-6, 0, -30); sc.add(tm);
  const al = torch3d(sc, -11, 0, -19.5, 2.0); const al2 = torch3d(sc, -1, 0, -19.5, 2.0);
  for (const [x0, x1, z, n, sd] of [[18, 46, 12, 9, 5], [24, 60, 26, 10, 8], [-30, 0, 18, 8, 11]]) { const tw = N.town3d(x0, x1, z, n, sd); tw.group.rotation.y = Math.PI; tw.group.position.set(x0 + x1, 0, 2 * z - 14); sc.add(tw.group); }   // the town round the forum (also behind the governor)
  [[20, 4, 8, 6], [30, 10, 9, 7], [14, 14, 7.5, 8]].forEach(([x, z, h, sd]) => sc.add(R.stonePine3d(x, z, h, sd)));
  const step = paint('#e2d6bc'); for (let k = 0; k < 3; k++) sc.add(put(box(16, 0.3 * (3 - k), 2.2, step), -2, 0.15 * (3 - k), -18 + k * 1.6 - 3.2));
  const anP = [-2, -15.6];
  const an = await person(sc, 'andrew', [anP[0], 0.6, anP[1]], { baseYaw: 0.15, mood: [[0, 'happy'], [T.fa, 'joy'], [T.gv + 0.4, 'surprised'], [T.fl, 'determined']],
    look: [[0, [0.5, 0]], [T.fa, [-0.4, 0.1]], [T.pa, [0.3, 0]], [T.gv + 0.3, [0.9, 0]]],
    poseR: [[0, 'welcome'], [T.fa, 'bless'], [T.pa, 'welcome'], [T.gv + 0.3, 'rest']], poseL: [[0, 'rest'], [T.pa, 'welcome'], [T.gv + 0.3, 'rest']] });
  const L = [[3.2, -10.6], [6, -11.8], [-6.4, -10.8], [-8.8, -12.4], [-4.2, -8.6]];
  const ls = await crowd(sc, L, { faceTo: anP, kinds: ['town0', 'wom1', 'town1', 'town2', 'town3'], mood: [[0, 'happy'], [T.fl, 'worried']], look: [[0, an], [T.gv + 0.4, [0.9, 0]]] });
  const mx = await person(sc, 'max', [4.6, 0, -8.6], { baseYaw: yawTo([4.6, -8.6], anP), mood: [[0, 'tender'], [T.fl, 'worried']], look: [[0, an], [T.gv + 0.5, [0.8, 0]]], poseR: [[0, 'heart']] });
  const gvP0 = [22, -14], gvP1 = [12.5, -13];
  const gv = await person(sc, 'gov', [gvP0[0], 0, gvP0[1]], { baseYaw: yawTo(gvP1, anP), walk: [[T.gv - 1.2, T.gv + 0.3, gvP0, gvP1]], mood: 'stern', look: [[0, [-0.6, 0]], [T.fl - 0.3, an]], poseR: [[0, 'rest'], [T.fl, 'point']] });
  const so = await Promise.all([[25, -17.4], [25.4, -15.6]].map(([x, z], k) => person(sc, 'sol' + (k + 1), [x, 0, z], { baseYaw: -Math.PI / 2, walk: [[T.gv - 1.0, T.gv + 0.5, [x, z], [x - 9.0 + k * 0.6, z]]], mood: 'stern', poseR: 'staff', propR: 'stick' })));
  const keys = [
    { t: 0, look: [-1, 3.6, -13.5], r: 10.5, a: 16, e: 4, fov: 42 },
    { t: T.pa - 0.1, look: [-2, 6, -20], r: 22, a: -12, e: 22, fov: 48 },
    { t: T.gv + 0.6, look: [11.6, 3.7, -13.4], r: 9.5, a: -120, e: 6, fov: 44 }];
  return shot(name, v, keys, [an, ...ls, mx, gv, ...so], (t) => { al.set(t); al2.set(t); });
}

// 2 · The tribunal: the governor sentences him and points; the X cross stands ready with the soldiers; Andrew turns to it,
//     opens his arms and greets it — seen through the arms of the cross.
async function sCourt() {
  const name = 'sCourt', v = city(name, 'letter'), sc = v.scene;
  const T = { se: tt(2, 'se', 0.4), en: tt(2, 'en', 2.29), gr: tt(2, 'gr', 3.79), og: tt(2, 'og', 5.24), bo: tt(2, 'bo', 7.6) };
  const tb = tribunal3d(sc, 9, -22);
  const gv = await person(sc, 'gov', [9, tb.top, -20.4], { baseYaw: -0.55, mood: 'stern', look: [[0, [-0.6, -0.1]]], poseR: [[0, 'rest'], [T.se, 'point'], [T.en + 0.8, 'rest']] });
  const crP = [-7.2, -12.5], anP = [0.6, -15.2];
  const cr = saltire3d({ cy: 2.6, len: 8 }); cr.position.set(crP[0], 0, crP[1]); cr.rotation.y = yawTo(crP, anP); sc.add(cr);
  const toX = yawTo(anP, crP);
  const an = await person(sc, 'andrew', [anP[0], 0, anP[1]], { baseYaw: 0.35, face: [[0, 0], [T.gr - 0.2, toX - 0.35]], mood: [[0, 'determined'], [T.en, 'peaceful'], [T.gr, 'awe'], [T.og + 0.4, 'tender']],
    look: [[0, gv], [T.en, [0, -0.2]], [T.gr - 0.2, [0, 0.12]]], poseR: [[0, 'rest'], [T.gr, 'welcome']], poseL: [[0, 'rest'], [T.gr, 'welcome']],
    talk: [[T.og, T.bo + 1.4]], voice: voiceFor(name) });
  const so = await Promise.all([[3.4, -13.0], [4.0, -17.2]].map(([x, z], k) => person(sc, 'sol' + k, [x, 0, z], { baseYaw: yawTo([x, z], anP), mood: [[0, 'stern'], [T.gr + 0.4, 'surprised']], look: [[0, an]], poseR: 'staff', propR: 'stick' })));
  const ls = await crowd(sc, [[-11, -9.6], [-13.6, -11.6], [12.8, -12.4]], { faceTo: anP, mood: [[0, 'worried'], [T.gr + 0.6, 'surprised']], look: [[0, an]] });
  const keys = [
    { t: 0, look: [8, 4.8, -19], r: 9.5, a: -22, e: 2, fov: 42 },
    { t: T.en, look: [-2, 3.2, -14], r: 15, a: 4, e: 10, fov: 46 },
    { cu: true, t: T.og, look: [anP[0], 3.7, anP[1]], r: 19, a: (toX * 180) / Math.PI, e: -1.2, fov: 17 },   // through the arms of the cross
    { cu: true, t: T.og + 2.6, look: [anP[0], 3.75, anP[1]], r: 17.5, a: (toX * 180) / Math.PI + 1.5, e: -1.4, fov: 16 }];
  return shot(name, v, keys, [gv, an, ...so, ...ls], (t) => tb.set(t));
}

// 3 · Close on the rope at his wrist (tied, not nailed); soldiers step down from a ladder and the foot of the cross; his face
//     in pain, then set; two days pass (night falls twice) while the crowd grows; the people turn on the governor.
async function sTwo() {
  const name = 'sTwo', v = shore(name, 'spring'), sc = v.scene;
  const T = { tn: tt(3, 'tn', 0.1), su: tt(3, 'su', 1.7), td: tt(3, 'td', 3.3), tw: tt(3, 'tw', 4.55), de: tt(3, 'de', 6.6) };
  patras(sc); mound(sc, CX[0], CX[1] + 0.5);
  const { ch: an } = await andrewOnCross(sc, CX, { mood: [[0, 'pain'], [T.su + 0.9, 'determined'], [T.td + 0.4, 'happy']], look: [[0, [-0.2, 0.1]], [T.su, [0, -0.05]], [T.td, [0.3, -0.15]], [T.tw, [-0.3, -0.15]]] });
  const lad = ladder3d(); lad.position.set(-2.4, 0, -15.6); lad.rotation.z = 0.2; sc.add(lad);
  const s0 = await person(sc, 'sol0', [-2.2, 2.2, -15.2], { baseYaw: Math.PI + 0.2, mood: 'stern', poseR: [[0, 'reach'], [T.su, 'rest']], poseL: [[0, 'reach'], [T.su, 'rest']], look: [[0, [0, 0.5]]] });
  const s1 = await person(sc, 'sol1', [1.6, 0, -15.0], { baseYaw: Math.PI - 0.4, kneel: [[0, 1], [T.su - 0.3, 0]], walk: [[T.su, T.su + 1.4, [1.6, -15], [4.6, -13.6]]], mood: 'stern', poseR: [[0, 'reach'], [T.su - 0.3, 'rest']], look: [[0, [0, -0.3]]] });
  const gvP = [-7.5, -9.5];
  const gv = await person(sc, 'gov', [gvP[0], 0, gvP[1]], { baseYaw: yawTo(gvP, CX), mood: [[0, 'stern'], [T.de + 0.3, 'worried']], look: [[0, [0.1, 0.15]], [T.de, [0.7, 0]]] });
  const near = await crowd(sc, [[-3.2, -6.8], [-1, -5.2], [1.6, -6.4], [4.2, -5.6], [-5.6, -5.2]], { faceTo: CX, mood: [[0, 'awe'], [T.de, 'stern']],
    face: [[0, 0], [T.de, -0.9]], poseR: [[0, 'rest'], [T.de + 0.15, 'raise']], look: [[0, [0, 0.3]], [T.de, gv]] });
  const far = farCrowd(sc, { n: 640, x0: -36, x1: 36, z0: 10, z1: -14.5, clear: [...CROWD_CLEAR, [-3.2, -6.8, 2], [-1, -5.2, 2], [1.6, -6.4, 2], [4.2, -5.6, 2], [-5.6, -5.2, 2], [4.6, -13.6, 2.5]], seed: 9, grow: [T.td - 0.6, T.tw + 0.8] });
  const night = nightDome(sc, v.cam);
  const handY = 1.35 + 1.95 + Math.cos(0.75) * 2.15, handX = Math.sin(0.75) * 2.15;
  const keys = [
    { cu: true, t: 0, look: [handX, handY, -17.2], r: 4.6, a: 14, e: 2, fov: 40 },
    { cu: true, t: T.su + 0.3, look: [0, FACE_X, -17], r: 6.6, a: -10, e: 2, fov: 38 },
    { t: T.td + 0.4, look: [0, 3.2, -12], r: 26, a: 22, e: 22, fov: 48 },
    { t: T.de + 0.3, look: [-7.5, 3.6, -9.5], r: 10, a: 70, e: 12, fov: 44 }];
  return shot(name, v, keys, [an, s0, s1, gv, ...near], (t, L) => {
    const d = t - T.td, k = d > 0 && d < 1.6 ? Math.sin(Math.PI * (d / 0.8)) ** 2 : 0;   // night falls twice
    night.set(k); far.update(t, { raise: sm((t - T.de) / 0.4) });
    if (k > 0) setLight({ ...L, tint: mix(L.tint || '#ffffff', '#3a4070', 0.75 * k) });
    s0.group.visible = t < T.su + 0.4; if (t > T.su - 0.1 && t < T.su + 0.4) s0.group.position.y = lerp(2.2, 0, sm((t - T.su + 0.1) / 0.5));
  });
}

// 4 · The governor comes with soldiers to untie him; they reach for the ropes; Andrew looks up and prays (close, low); the
//     great light comes down on him (wide), the soldiers fall back, the people kneel; he dies, head bowed, in the light.
async function sLight() {
  const name = 'sLight', v = shore(name, 'glory'), sc = v.scene;
  const T = { af: tt(4, 'af', 0.1), un: tt(4, 'un', 2.4), pr: tt(4, 'pr', 3.43), lo: tt(4, 'lo', 4.78), gl: tt(4, 'gl', 8.0), di: tt(4, 'di', 9.9) };
  patras(sc, { lit: 0.6 }); mound(sc, CX[0], CX[1] + 0.5);
  const { ch: an } = await andrewOnCross(sc, CX, { mood: [[0, 'determined'], [T.pr, 'peaceful'], [T.lo, 'awe'], [T.gl + 0.2, 'awe'], [T.di, 'peaceful']],
    look: [[0, [-0.4, -0.2]], [T.pr - 0.2, [0, 0.55]], [T.di, [0, -0.6]]], talk: [[T.lo, T.lo + 2.7]], voice: voiceFor(name) });
  const gvP0 = [-12, -8], gvP1 = [-4.2, -13.2];
  const gv = await person(sc, 'gov', [gvP0[0], 0, gvP0[1]], { baseYaw: yawTo(gvP0, gvP1), walk: [[T.af, T.un - 0.2, gvP0, gvP1], [T.gl + 0.2, T.gl + 1.4, gvP1, [-7, -10.6]]],
    face: [[0, 0], [T.un, 0.6], [T.gl + 0.2, 0]], mood: [[0, 'worried'], [T.gl, 'surprised'], [T.di, 'sad']], look: [[0, [0.3, 0.1]], [T.un, an]], poseR: [[0, 'rest'], [T.un, 'welcome'], [T.gl, 'flail'], [T.gl + 1.4, 'rest']] });
  const so = await Promise.all([[-1.9, -14.6, -10, -6.6], [2.2, -14.8, -9, -9.6]].map(([x, z, x0, z0], k) => person(sc, 'sol' + k, [x0, 0, z0], { baseYaw: yawTo([x0, z0], [x, z]),
    walk: [[T.af + 0.2, T.un, [x0, z0], [x, z]], [T.gl + 0.15, T.gl + 1.2, [x, z], [x + (k ? 2.4 : -2.4), z + 2.2]]], face: [[0, 0], [T.un, (k ? -1 : 1) * 2.6]],
    mood: [[0, 'stern'], [T.gl, 'surprised']], poseR: [[0, 'rest'], [T.un, 'reach'], [T.gl, 'flail'], [T.gl + 1.2, 'rest']], poseL: [[0, 'rest'], [T.un, 'reach'], [T.gl, 'flail'], [T.gl + 1.2, 'rest']], look: [[0, [0, 0]], [T.un, an]] })));
  const near = await crowd(sc, [[6.8, -9.8], [9.6, -11.4], [-11.6, -12.6], [4.2, -7.6]], { faceTo: CX, mood: [[0, 'worried'], [T.gl, 'awe'], [T.di, 'sad']], kneel: [[0, 0], [T.gl + 0.5, 1]], poseR: [[0, 'rest'], [T.gl + 0.5, 'pray']], poseL: [[0, 'rest'], [T.gl + 0.5, 'pray']], look: [[0, an]] });
  const far = farCrowd(sc, { n: 560, x0: -36, x1: 36, z0: 10, z1: -14.5, clear: [...CROWD_CLEAR, [6.8, -9.8, 2], [9.6, -11.4, 2], [-11.6, -12.6, 2], [4.2, -7.6, 2], [-4.2, -13.2, 2.4], [-12, -8, 3], [-10, -6.6, 2.4], [-9, -9.6, 2.4]], seed: 13 });
  const beam = lightBeam(sc, CX[0], CX[1], { y: FACE_X });
  const keys = [
    { t: 0, look: [-10.5, 3.6, -9], r: 8, a: 70, e: 4, fov: 42 },
    { t: T.un + 0.2, look: [0, 3.6, -15.5], r: 12.5, a: 22, e: 6, fov: 44 },
    { cu: true, t: T.lo, look: [0, FACE_X - 0.1, -17], r: 6.2, a: 8, e: -9, fov: 38 },
    { t: T.gl + 0.3, look: [0, 8, -16], r: 23, a: 2, e: 6, fov: 48 },
    { cu: true, t: T.di + 0.7, look: [0, FACE_X - 0.3, -17], r: 10.5, a: 4, e: 4, fov: 40 }];
  return shot(name, v, keys, [an, gv, ...so, ...near], (t) => {
    const k = sm((t - T.gl) / 0.7) * (1 - 0.55 * sm((t - T.di - 0.4) / 1.2));
    beam.set(t, k); far.update(t);
  });
}

// 5 · Night: Maximilla kneels with a lamp by his body, wrapped in linen before a rock tomb, two believers with torches; the
//     camera travels to the empty X cross on the shore, ropes hanging; it rises: the people kneel round it with their lamps.
async function sBurial() {
  const name = 'sBurial', v = shore(name, 'anchor', { stars: 140 }), sc = v.scene;
  const T = { mx: tt(5, 'mx', 0.1), bu: tt(5, 'bu', 2.0), si: tt(5, 'si', 3.02), pu: tt(5, 'pu', 5.69) };
  patras(sc, { lit: 1 }); mound(sc, CX[0], CX[1] + 0.5);
  const cr = saltire3d({ cy: 3.3 }); cr.position.set(CX[0], 0, CX[1]); sc.add(cr);
  for (const s of [-1, 1]) { beamRing(cr, s, 2.15); beamRing(cr, s, -2.35); }
  const BP = [12, -6.5];
  const rock = ball(5, paint('#6a6458'), 1.3, 0.9, 1); rock.position.set(BP[0] + 6.5, 1.2, BP[1] - 3.5); sc.add(rock);
  const door = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#140e10' })); door.position.set(BP[0] + 6.5, 0.3, BP[1] + 0.95); sc.add(door);
  const stone = cyl(1.6, 1.6, 0.4, paint('#8a8274'), 20); stone.rotation.x = Math.PI / 2; stone.position.set(BP[0] + 9.1, 1.6, BP[1] + 1.0); sc.add(stone);
  const slab = box(4.8, 0.9, 1.7, paint('#b8ae9a')); slab.position.set(BP[0], 0.45, BP[1] + 1.6); sc.add(slab);
  const body = await person(sc, 'andrew', [0, 0, 0], { mood: 'peaceful', look: [[0, [0, 0.4]]], pose: 'pray', energy: 0.2 });
  lie(body, BP[0] + 2.0, 1.25, BP[1] + 1.6);
  const shroud = box(3.0, 0.5, 1.5, paint('#f2ece0')); shroud.position.set(BP[0] + 0.7, 1.5, BP[1] + 1.6); sc.add(shroud);
  const mxP = [BP[0] - 0.2, BP[1] - 0.1];
  const mx = await person(sc, 'max', [mxP[0], 0, mxP[1]], { baseYaw: 0.15, kneel: 1, mood: 'sad', look: [[0, [0, -0.35]]], poseR: 'hold', propR: 'candle', poseL: 'heart' });
  const be = await crowd(sc, [[BP[0] + 4.6, BP[1] + 3.6], [BP[0] + 3.0, BP[1] + 5.0]], { faceTo: BP, kinds: ['town3', 'wom0'], mood: 'sad', look: [[0, [0, -0.3]]], poseR: 'staff' });
  const tor = [torch3d(sc, BP[0] + 5.4, 0, BP[1] + 3.1, 2.6), torch3d(sc, BP[0] + 4.0, 0, BP[1] + 6.0, 2.6)];
  const far = farCrowd(sc, { n: 260, x0: -24, x1: 24, z0: -4, z1: -14.5, clear: [...CROWD_CLEAR, [BP[0], BP[1], 7]], seed: 21, kneel: 1, lamps: 1 });
  const keys = [
    { cu: true, t: 0, look: [BP[0] - 1.0, 1.9, BP[1] + 1.2], r: 8.4, a: 16, e: 14, fov: 42 },
    { cu: true, t: T.bu + 0.3, look: [BP[0] - 0.8, 2.0, BP[1] + 1.0], r: 7.0, a: 10, e: 13, fov: 41 },   // hold on the burial
    { t: Math.max(T.bu + 2.0, T.si - 0.2), look: [0, 4.4, -17], r: 13, a: -20, e: 13, fov: 44 },   // round the rock's left side to the empty cross
    { t: T.pu + 0.1, look: [0, 6.5, -16], r: 25, a: 2, e: 16, fov: 48 }];
  return shot(name, v, keys, [body, mx, ...be], (t) => { tor.forEach((x) => x.set(t)); far.update(t, { cam: v.cam }); });
}

// 6 · Glory: Andrew with his halo on the headland beside his cross; Scotland's flag, the white saltire, flies beside him;
//     the camera looks up past the flag to a saltire of cloud; back to him blessing, looking at us.
async function sGlory() {
  const name = 'sGlory', v = shore(name, 'relics', { air: 'gold' }), sc = v.scene;
  const T = { fd: tt(6, 'fd', 0.1), sc: tt(6, 'sc', 3.6), sa: tt(6, 'sa', 5.41), pf: tt(6, 'pf', 6.6) };
  patras(sc, { boats: true });
  const anP = [1.6, -14];
  const cr = saltire3d({ cy: 3.3 }); cr.position.set(-2.8, 0, -16.2); cr.rotation.y = 0.3; sc.add(cr);
  const an = await person(sc, 'andrew', [anP[0], 0, anP[1]], { baseYaw: -0.15, mood: [[0, 'happy'], [T.sa - 0.2, 'tender']], look: [[0, [-0.6, 0.2]], [T.sc, [0.7, 0.35]], [T.sa - 0.3, 'cam']],
    poseL: [[0, 'reach'], [T.sa, 'rest']], poseR: [[0, 'rest'], [T.sa, 'bless']] });
  const fl = saltireFlag(sc, 8.4, -16.5);
  const bt = N.boat3d({ s: 1, sail: '#efe2c4' }); bt.position.set(-20, -0.45, -34); bt.rotation.y = 0.4; sc.add(bt);
  const keys = [
    { t: 0, look: [0, 4, -14.5], r: 17, a: -16, e: 6, fov: 44 },
    { t: T.sc - 1.2, look: [8, 7.6, -16], r: 12, a: 26, e: -8, fov: 46 },
    { t: T.sc + 0.45, look: [8, 7.7, -16], r: 11.4, a: 24, e: -8, fov: 46 },   // hold on the flag through "Scotland's flag"
    { cu: true, t: Math.max(T.sa + 0.9, T.sc + 1.95), look: [anP[0], 3.75, anP[1]], r: 8, a: 4, e: 2, fov: 38 }];
  return shot(name, v, keys, [an], (t) => { fl.set(t); bt.position.y = -0.45 + 0.08 * Math.sin(t * 1.2); });
}

const MAKERS = { sHook, sForum, sCourt, sTwo, sLight, sBurial, sGlory };
export const BUILD = MAKERS;

if (!window.BG3D_LIB) {
  const cvs = [...document.querySelectorAll('canvas.bg3d')];
  const views = [];
  for (const cv of cvs) {   // each canvas builds its own world (scene 0 has a second copy for the loop)
    const sc = cv.closest('.scene'), renderer = B.newRenderer(cv);
    const Z = +sc.dataset.zero, Cs = +sc.dataset.start, D = +sc.dataset.duration, v = await MAKERS[cv.dataset.bg3d]();
    views.push({ renderer, v, Z, active: (T) => T >= Cs - 0.05 && T <= Cs + D + 0.05 });
  }
  const renderAt = (T) => { for (const w of views) { if (!w.active(T)) continue; w.v.update(Math.max(0, T - w.Z)); w.renderer.render(w.v.scene, w.v.cam); } };
  window.__views = views;   // debugging aid
  window.addEventListener('hf-seek', (e) => renderAt(e.detail.time));
  renderAt(0);
  window.__bg3dDone && window.__bg3dDone();
}
