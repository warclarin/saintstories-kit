// three.js for St. Saturninus, 3D-CHARACTER VERSION (2026-11-29): the sets of saturninus_bull.bg3d.js (Roman Tolosa, roma())
// plus the people as hd3d characters (experiments/hd3d/hd3d.js) in each set's foreground pass (v.front), which is drawn over
// the SVG: the bull, steps, crowd and effects stay SVG behind them; the front grass stays in front of their feet.
// The story records every figure (saturninus_bull_3d.mjs → BG3D_VARS.people[set] = [{ kind, x, y, s, depth, steps, walk,
// walkOut, show, lie }]); here each record becomes a character placed where its 2D card stood: the SVG point at layer depth d
// is the point on the card plane at plane / d from the camera the cards are placed from (makeRig's cam0), and the size
// matches hd(x, y, s). hd() step options map to hd3d schedules: mood, look (flip mirrors it, as in 2D), a body turn toward
// the look, arm angles → named poses (ARM_POSES), kneel, talk (mouth from voice_env.json when present), halo, props, mitre.
import * as THREE from './three.module.min.js';
window.BG3D_MANUAL = true;
const B = await import('./bakhita.bg3d.js');
const { makeRig, W, H, FOV } = B;
const prevLib = window.BG3D_LIB;
window.BG3D_LIB = true;
const SB = await import('./saturninus.bg3d.js');
window.BG3D_LIB = prevLib;
const { hd3d, setLight, dark, light, mix } = await import('./hd3d.js');

const VARS = window.BG3D_VARS || {}, PLANE = (window.CAM3D || {}).plane || 20;
const F0 = (H / 2) / Math.tan((FOV * Math.PI) / 360);
let VOICE = null;   // mouth envelope of the whole narration (experiments/hd3d/voice_env.py narration_raw.wav voice_env.json)
try { const r = await fetch('./voice_env.json'); if (r.ok) VOICE = await r.json(); } catch { /* no envelope: syllable mouth */ }

// ---- the cast, as in saturninus_bull.mjs (hd() options carried over)
const GOLD = '#f2c46b';
const TOWN = [['#8a5a3a', '#3a2618', '#c48a5f'], ['#5a6a8a', '#2a1c14', '#d9a47e'], ['#7a7a4a', '#5a3a22', '#b8805a']];
const WOM = [['#7a4a5a', '#3e3448', '#d9a47e'], ['#4a5a6a', '#e4dccb', '#c48a5f']];
const KIND = {
  sat: { top: '#f4eee2', plain: true, trim: GOLD, mantle: '#a8202c', lining: GOLD, belt: false, skin: '#dca47c', hair: '#5e4a3a', hairStyle: 'short',
    beard: '#6e5a4a', beardStyle: 'full', age: 'mid', iris: '#3a2a20' },
  priest: { top: '#f2ece0', mantle: '#f6f2ea', lining: '#6a2a6a', trim: '#6a2a6a', belt: false, skin: '#e8bc9a', hair: '#bcb6ac', hairStyle: 'short',
    beard: null, age: 'old', iris: '#4a3a2a', hat: 'wreath' },
  ...Object.fromEntries(TOWN.map(([top, hair, skin], i) => ['town' + i, { top, plain: true, mantle: null, belt: '#4a3020', trim: dark(top, 0.2), skin, hair,
    hairStyle: i % 2 ? 'curly' : 'short', beard: i === 1 ? null : hair, beardStyle: i === 1 ? null : 'short', age: 'mid', iris: '#3a2a20' }])),
  ...Object.fromEntries([0, 1, 2].map((i) => ['cleric' + i, { top: '#ece4d2', plain: true, trim: '#c8a060', mantle: i ? null : '#7a5a3a', lining: '#c8a060', belt: false,
    skin: ['#d9a47e', '#e2b48f', '#c99a72'][i], hair: ['#4a3424', '#2a1c14', '#6a4a30'][i], hairStyle: i === 2 ? 'curly' : 'short', beard: i ? null : '#4a3424',
    beardStyle: i ? null : 'short', age: i ? 'young' : 'mid', iris: '#3a2a20' }])),
  ...Object.fromEntries(WOM.map(([top, veil, skin], i) => ['woman' + i, { top, mantle: dark(top, 0.2), lining: light(top, 0.2), veil, veilHair: 'hidden', belt: false,
    skin, hair: '#3a2618', beard: null, age: 'mid', iris: '#3a2a20' }])),
};

// ---- hd() step options → hd3d schedules
const ang = (a) => (Array.isArray(a) ? a[0] : a ?? 8);
const sway = (a) => (Array.isArray(a) ? a[1] || 0 : 0);
function armPose(a, sw, kind, prop, o) {
  if (a < 0) return 'pray';
  if (o.kneel && a >= 50) return 'reach';
  if (a <= 25) return prop === 'crozier' || prop === 'palm' ? 'staff' : 'rest';
  if (a <= 50) return sw >= 4 ? 'flail' : a >= 40 ? 'welcome' : prop === 'crozier' ? 'staff' : 'rest';
  if (a <= 100) return prop === 'stick' ? 'strike' : kind === 'priest' ? 'point' : 'reach';
  if (a <= 135) return kind === 'sat' ? 'bless' : 'raise';
  return prop === 'stick' ? 'raise' : o.lying ? 'overhead' : 'praise';
}
function schedules(sp) {
  const S = { mood: [], look: [], face: [], poseL: [], poseR: [], propL: [], propR: [], kneel: [], hat: [], talk: [] };
  let halo;
  for (const [t, o] of sp.steps) {
    const fl = !!o.flip, lk = o.look || [0, 0], lx = fl ? -lk[0] : lk[0], ly = lk[1];
    S.mood.push([t, o.mood || (sp.kind.startsWith('town') ? 'stern' : 'happy')]);
    const yaw = (lx / 2.4) * 0.55, pitch = (-ly / 1.4) * 0.3;
    S.look.push([t, lx === 0 && ly === 0 ? 'cam' : [yaw, pitch]]);
    S.face.push([t, Math.max(-0.5, Math.min(0.5, yaw * 0.6))]);
    // screen-left arm = hd armL (unflipped) / armR (flipped)
    const [aS, pS] = fl ? ['armR', 'propR'] : ['armL', 'propL'], [bS, qS] = fl ? ['armL', 'propL'] : ['armR', 'propR'];
    const lying = !!sp.lie, oo = { ...o, lying };
    S.poseL.push([t, armPose(ang(o[aS]), sway(o[aS]), sp.kind, o[pS], oo)]); S.propL.push([t, o[pS] || null]);
    S.poseR.push([t, armPose(ang(o[bS]), sway(o[bS]), sp.kind, o[qS], oo)]); S.propR.push([t, o[qS] || null]);
    S.kneel.push([t, o.kneel ? 1 : 0]);
    S.hat.push([t, sp.kind === 'sat' ? (o.mitred !== false && !o.kneel && !lying ? 'mitre' : null) : KIND[sp.kind]?.hat || null]);
    if (o.talk) S.talk.push(o.talk);
    if (o.halo !== undefined && halo === undefined) halo = o.halo;
  }
  const dedupe = (L) => L.filter((e, i) => !i || JSON.stringify(e[1]) !== JSON.stringify(L[i - 1][1]));
  for (const k of ['mood', 'look', 'face', 'poseL', 'poseR', 'propL', 'propR', 'kneel', 'hat']) S[k] = dedupe(S[k]);
  return { ...S, halo };
}

// ---- build every set's people up front (textures load async); place them on the first frame (cam0 known then)
// one cast per canvas: a set can appear twice (the loop's copy of scene 0), and a three.js object has one parent
const PEOPLE = {}, castOf = async (name, list) => Promise.all(list.map(async (sp, i) => {
    const z = PLANE / (sp.depth || 1), k = (sp.s * 100 * z) / F0, S = schedules(sp);
    const o = { ...KIND[sp.kind], s: k, ph: (i * 0.618 + name.length * 0.1) % 1, mood: S.mood, look: S.look, face: S.face, poseL: S.poseL, poseR: S.poseR,
      propL: S.propL, propR: S.propR, kneel: S.kneel, hat: S.hat, show: sp.show, energy: sp.kind === 'priest' ? 0.8 : 1 };
    if (S.halo !== undefined) o.halo = S.halo;
    if (S.talk.length) o.talk = S.talk;
    const ch = await hd3d(o), holder = new THREE.Group(); holder.add(ch.group);
    // the dragged (lying) figure is drawn over everyone, as the 2D drag was: it starts with a fresh depth buffer and renders
    // after the others' solid parts (everyone else sorts by real 3D depth, so halos and faces stay behind their own heads)
    if (sp.lie) {
      holder.traverse((m) => { if (m.isMesh || m.isSprite) m.renderOrder += 1000; });
      const clr = new THREE.Mesh(new THREE.PlaneGeometry(1e-3, 1e-3), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
      clr.renderOrder = 999; clr.frustumCulled = false; clr.onBeforeRender = (r) => r.clearDepth(); holder.add(clr);
    }
    return { sp, ch, holder, z };
  }));
for (const [name, list] of Object.entries(VARS.people || {})) {
  const n = Math.max(1, document.querySelectorAll(`canvas.bg3d[data-bg3d="${name}"]`).length);
  PEOPLE[name] = []; for (let k = 0; k < n; k++) PEOPLE[name].push(await castOf(name, list));
}
const USED = {};

const LIGHTDIR = { l: [-0.65, 0.55, 0.5], r: [0.65, 0.55, 0.5], top: [0, 0.85, 0.5], back: [0, 0.6, -0.4] };
function sceneLight(name) {
  const L = (VARS.light || {})[name]; if (!L) return { dir: LIGHTDIR.l };
  return { dir: LIGHTDIR[L.from] || LIGHTDIR.l, tint: mix('#ffffff', L.tint, Math.min(1, L.amt * 2.2)), rim: L.rim };
}

function attach(name, v) {
  const k = (USED[name] = (USED[name] ?? -1) + 1), list = (PEOPLE[name] || [])[k] || []; if (!list.length) return v;
  if (!v.front) { v.front = new THREE.Scene(); }
  for (const p of list) v.front.add(p.holder);
  const LT = sceneLight(name), orig = v.update;
  let placed = false, cam0 = null, Z = 0;
  const toWorld = (sx, sy, z) => cam0.localToWorld(new THREE.Vector3(((sx - W / 2) / F0) * z, (-(sy - H / 2) / F0) * z, -z));
  const yawTo = (p) => Math.atan2(cam0.position.x - p.x, cam0.position.z - p.z);
  const place = () => {
    cam0 = v.cam0; placed = true;
    const cv = document.querySelectorAll(`canvas.bg3d[data-bg3d="${name}"]`)[k]; Z = cv ? +cv.closest('.scene').dataset.zero || 0 : 0;
    for (const p of list) {
      const { sp, ch } = p;
      if (sp.lie) continue;
      const x0 = sp.walk ? sp.x + sp.walk[2] : sp.x, home = toWorld(sp.x, sp.y, p.z), start = toWorld(x0, sp.y, p.z);
      ch.group.position.copy(start); ch.P.baseYaw = yawTo(home);
      if (sp.walk) ch.P.walk = [[sp.walk[0], sp.walk[0] + sp.walk[1], [start.x, start.z], [home.x, home.z]]];
      if (sp.walkOut) { const end = toWorld(sp.x + sp.walkOut[2], sp.y, p.z); ch.P.walk = [[sp.walkOut[0], sp.walkOut[0] + sp.walkOut[1], [home.x, home.z], [end.x, end.z]]]; }
      if (ch.P.talk && VOICE) ch.P.voice = { ...VOICE, at: -Z };
    }
  };
  const lieUpdate = (p, t) => {   // a lying (dragged) figure: its 2D transform, recomputed in 3D every frame
    const L = p.sp.lie; let mx = 0;
    if (L.move) { const [t0, t1, a, b] = L.move, u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); mx = a + (b - a) * (L.move[4] === 'in' ? u * u : u); }
    const by = L.bob && L.move && t > L.move[0] && t < L.move[1] ? L.bob[0] * Math.sin((2 * Math.PI * t) / L.bob[1]) : 0;
    const lx = L.local[0] + mx, ly = L.local[1] + by, c = Math.cos((L.ang * Math.PI) / 180), s = Math.sin((L.ang * Math.PI) / 180);
    const sx = L.org[0] + lx * c - ly * s, sy = L.org[1] + lx * s + ly * c, w = toWorld(sx, sy, p.z);
    p.holder.position.copy(w); p.ch.group.position.set(0, 0, 0); p.ch.P.baseYaw = yawTo(w);
    const axis = cam0.position.clone().sub(w).normalize();
    p.holder.quaternion.setFromAxisAngle(axis, (-(L.ang + L.rot) * Math.PI) / 180);
  };
  v.update = function (t, pr) {
    const r = orig.call(this, t, pr);
    if (!placed && v.cam0) place();
    if (placed) {
      setLight(LT);
      for (const p of list) { if (p.sp.lie) lieUpdate(p, t); p.ch.update(t, v.cam); }
    }
    return r;
  };
  return v;
}

window.__people = PEOPLE;   // debugging aid
export const BUILD = Object.fromEntries(Object.entries(SB.BUILD).map(([name, mk]) => [name, () => attach(name, mk())]));

if (!window.BG3D_LIB) {
  const C3 = window.CAM3D || {};
  const rigs = [...document.querySelectorAll('canvas.bg3d')].map((cv) => makeRig(cv, BUILD, { dof: C3.dof ?? 2 }));
  const renderAt = (T) => { for (const w of rigs) w.draw(T); };
  window.addEventListener('hf-seek', (e) => renderAt(e.detail.time));
  renderAt(0);
  window.__bg3dDone && window.__bg3dDone();
}
