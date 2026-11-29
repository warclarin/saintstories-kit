// Contact sheet for the lab: every cast member's head from front, 3/4, side and back. Run from the console:
// (await import('./sheet.js?v=' + Date.now())).sheet(CAST)  — shows the sheet over the page (click to close).
import * as THREE from '../../vendor/three.module.min.js';
export async function sheet(CAST, { W = 150, H = 170, views = [0, -0.75, -1.57, 3.14], v = Date.now() } = {}) {
  const { hd3d } = await import('./hd3d.js?v=' + v), names = Object.keys(CAST);
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.outputColorSpace = THREE.SRGBColorSpace;
  const cv = document.createElement('canvas'); cv.width = W * names.length; cv.height = H * views.length; const g = cv.getContext('2d');
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 50);
  for (let i = 0; i < names.length; i++) {
    const sc = new THREE.Scene(); sc.background = new THREE.Color('#7a5a7e');
    const c = await hd3d({ ...CAST[names[i]], halo: false, s: 1 }); sc.add(c.group);
    views.forEach((y, k) => { cam.position.set(Math.sin(y) * 4.6, 2.55, Math.cos(y) * 4.6); cam.lookAt(0, 2.35, 0); c.update(0.5, cam); r.render(sc, cam); g.drawImage(r.domElement, i * W, k * H); });
  }
  r.dispose();
  let img = document.getElementById('sheet');
  if (!img) { img = document.createElement('img'); img.id = 'sheet'; img.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:9;background:#000'; img.onclick = () => img.remove(); document.body.appendChild(img); }
  img.src = cv.toDataURL();
}
// Pose sheet: one character in every arm pose, front and 3/4 (upper body). (await import('./sheet.js?v=…')).poseSheet(CAST.apostle, POSES)
export async function poseSheet(o, POSES, { W = 160, H = 200, views = [0, -0.7], v = Date.now(), look = 'cam' } = {}) {
  const { hd3d } = await import('./hd3d.js?v=' + v), names = Object.keys(POSES);
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.outputColorSpace = THREE.SRGBColorSpace;
  const cv = document.createElement('canvas'); cv.width = W * names.length; cv.height = H * views.length; const g = cv.getContext('2d');
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 50), sc = new THREE.Scene(); sc.background = new THREE.Color('#7a5a7e');
  const c = await hd3d({ ...o, halo: false, s: 1, look }); sc.add(c.group);
  names.forEach((n, i) => { c.P.poseL = POSES[n][0]; c.P.poseR = POSES[n][1];
    views.forEach((y, k) => { cam.position.set(Math.sin(y) * 7, 2.1, Math.cos(y) * 7); cam.lookAt(0, 1.85, 0); c.update(5, cam); r.render(sc, cam); g.drawImage(r.domElement, i * W, k * H); g.fillStyle = '#fff'; g.font = '13px sans-serif'; g.fillText(n, i * W + 6, k * H + 16); }); });
  r.dispose();
  let img = document.getElementById('sheet');
  if (!img) { img = document.createElement('img'); img.id = 'sheet'; img.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:9;background:#000'; img.onclick = () => img.remove(); document.body.appendChild(img); }
  img.src = cv.toDataURL();
}
// Pose solver (dev tool): finds right-arm pose numbers that put the palm at a target with a given palm normal and finger
// direction (character space: feet at 0, facing +z, s = 1). Coordinate descent with restarts; returns the best pose.
export async function solvePose(o, goal, { v = Date.now(), iters = 2500 } = {}) {
  const { hd3d, HANDS } = await import('./hd3d.js?v=' + v);
  const c = await hd3d({ ...o, halo: false, s: 1 }), A = c.arms.R, pos = new THREE.Vector3(), n = new THREE.Vector3(), fd = new THREE.Vector3();
  const keys = ['out', 'fwd', 'twist', 'bend', 'w0', 'w1', 'w2'], lim = { out: [-0.4, 2.8], fwd: [-0.5, 2.6], twist: [-1.6, 1.6], bend: [0, 2.5], w0: [-1.2, 1.2], w1: [-0.6, 0.6], w2: [-2.2, 2.2] };
  const G = { p: new THREE.Vector3(...goal.p), n: new THREE.Vector3(...goal.n).normalize(), f: new THREE.Vector3(...goal.f).normalize() };
  const err = (x) => {
    A.set({ out: x.out, fwd: x.fwd, twist: x.twist, bend: x.bend, wrist: [x.w0, x.w1, x.w2], hand: HANDS[goal.hand || 'open'] });
    c.group.updateWorldMatrix(true, true); A.hand.updateWorldMatrix(true, false);
    pos.set(-0.004, -0.07, 0).applyMatrix4(A.hand.matrixWorld);
    const m = A.hand.matrixWorld; n.set(-1, 0, 0).transformDirection(m); fd.set(0, -1, 0).transformDirection(m);
    const el = new THREE.Vector3(); A.el.getWorldPosition(el);
    const inBody = Math.max(0, 0.3 - Math.hypot(el.x, el.z * 1.25)) * 8;   // keep the elbow outside the robe
    return pos.distanceTo(G.p) * 6 + (1 - n.dot(G.n)) * (goal.wn ?? 1) + (1 - fd.dot(G.f)) * (goal.wf ?? 1) + inBody;
  };
  const r = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  let best = null, be = 1e9;
  for (let rs = 0; rs < 12; rs++) {
    let x = Object.fromEntries(keys.map((k) => [k, lim[k][0] + (lim[k][1] - lim[k][0]) * r()])), e = err(x), step = 0.4;
    for (let it = 0; it < iters / 12; it++) {
      const k = keys[it % keys.length], y = { ...x }; y[k] = Math.min(lim[k][1], Math.max(lim[k][0], x[k] + (r() * 2 - 1) * step));
      const ey = err(y); if (ey < e) { x = y; e = ey; } if (it % 70 === 69) step *= 0.8;
    }
    if (e < be) { be = e; best = x; }
  }
  const f2 = (v) => +v.toFixed(2);
  return { err: +be.toFixed(3), pose: { out: f2(best.out), fwd: f2(best.fwd), twist: f2(best.twist), bend: f2(best.bend), wrist: [f2(best.w0), f2(best.w1), f2(best.w2)], hand: goal.hand } };
}
