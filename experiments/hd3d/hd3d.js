// hd3d(): a three.js version of the 2D hd() chibi rig (hd.mjs), 2026-11-29. Used by the opt-in all-3D reels (KIT_GUIDE §11:
// andrew_cross_all3d, cuthbert_all3d, saturninus_bull_all3d); default reels stay SVG hd() on 3D backgrounds. Lab: experiments/hd3d/index.html (2D vs 3D,
// moods, poses, looks), scene test: scene.html (a 1080×1920 frame on the subasio set), dev tools in sheet.js.
// Look: hd() proportions (units = 2D px / 100 at s = 1; feet y 0, head centre 2.52 r 0.40), the 2D shading ramp
// (dark(c) ↔ light(c), lit from the upper left, warm rim, no outlines), the 2D face (brows, nose, moustache) projected
// from the front; eyes and mouth drawn live on their own layer (gaze, blinks, voice-driven mouth).
// Build: hair and beards are solid masses grown from the 2D outlines (hairMass), veils are shells with the hood outline,
// a rolled edge and folds; robes and mantles have real folds (clothGeo), lined edges, a belt cinch and a wavy hem; arms are
// one soft sleeve along hidden bones with fingered hands (HANDS) and solved poses (ARM_POSES).
// Options (as hd()): skin top mantle lining trim belt hair beard iris age hairStyle beardStyle plain veil wimple veilHair
// ruche halo s ph propL propR energy (tempo; old 0.75, children 1.3). Schedules are lists of [t, value] (or one value):
//   mood · pose / poseL / poseR (ARM_POSES name or object) · look ('cam' | [yaw, pitch] | [x, y, z] | another character)
//   face (yaw on top of baseYaw) · kneel (0|1) · walk [[t0, t1, [x, z], [x, z]], …] · talk [[from, to], …] with
//   voice (voice_env.py JSON + at). Motion: wind-up/overshoot/settle, overlap (eyes → head → torso → arm → hand),
//   follow-through (veil, hair, belt ends, hems), weight shifts, holds; everything is a pure function of time.
// setLight({ dir, tint, rim }) sets the scene's one light for every character.
import * as THREE from './three.module.min.js';

// ---------------------------------------------------------------- colour helpers (same maths as art.mjs)
const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const dark = (c, t = 0.25) => mix(c, '#2a1c2a', t);
export const light = (c, t = 0.25) => mix(c, '#fff6e0', t);
const GOLD = '#f2c46b', INK = '#2b1d14';

// ---------------------------------------------------------------- storybook paint shader
// Soft two-tone ramp (shadow = dark(c, .30), lit = light(c, .22)), warm rim light on the lit side, optional texture.
const RAW = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);   // keep sRGB numbers: the ramp mixes like art.mjs mix()
const LIGHT_DIR = new THREE.Vector3(-0.62, 0.62, 0.48).normalize();
// scene light (one per scene, like lit() for the SVG): key direction (world), a tint multiplied over every colour, rim colour
const TINT = { value: new THREE.Color(1, 1, 1) }, RIMC = { value: RAW('#ffe9c0') }, FACES = [];
export function setLight({ dir, tint = '#ffffff', rim = '#ffe9c0' } = {}) {
  if (dir) LIGHT_DIR.set(...dir).normalize();
  TINT.value.copy(RAW(tint)); RIMC.value.copy(RAW(rim));
  FACES.forEach((m) => m.color.set(tint));
}
export function paint(color, o = {}) {
  if (o.map) o.map.colorSpace = THREE.NoColorSpace;
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: RAW(color) }, map: { value: o.map || null }, useMap: { value: !!o.map },
      uL: { value: LIGHT_DIR }, uShade: { value: RAW('#2a1c2a') }, uHi: { value: RAW('#fff6e0') },
      uRim: o.rim ? { value: RAW(o.rim) } : RIMC, uTint: TINT, uSway: o.sway || { value: new THREE.Vector3(0, 0, 1) }, uKnee: o.knee || { value: new THREE.Vector3(0, 1, 0) }, uStep: o.step || { value: new THREE.Vector3(0, 0, 0) }, uRimAmt: { value: o.rimAmt ?? 0.3 },
      uShadeAmt: { value: o.shade ?? 0.32 }, uHiAmt: { value: o.hi ?? 0.3 }, uOpacity: { value: o.opacity ?? 1 },
    },
    vertexShader: `attribute float aAO; uniform vec3 uSway, uKnee, uStep; varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying float vAO;
      void main(){ vUv = uv; vAO = aAO; vec3 p = position;
        if (uKnee.x > 0.0 && p.y < uKnee.y) {   // kneeling: the part below the hips folds down to the ground (body is lowered by D)
          float H = uKnee.y, D = uKnee.z * uKnee.x, t = p.y / H, fw = smoothstep(-0.1, 0.35, p.z);
          p.y = D + p.y * (H - D) / H; p.z += uKnee.x * (0.5 * fw * pow(1.0 - t, 0.6) - 0.2 * (1.0 - fw) * (1.0 - t)); p.x *= 1.0 + 0.1 * uKnee.x * (1.0 - t); }
        if (uStep.y > 0.0 && p.y < 0.6) { float w = pow(1.0 - p.y / 0.6, 2.0) * smoothstep(-0.1, 0.3, p.z); p.z += uStep.y * 0.08 * w * (p.x < 0.0 ? uStep.x : -uStep.x); }
        float k = clamp((uSway.z - p.y) / uSway.z, 0.0, 1.0); p.xz += uSway.xy * k * k;
        vec4 wp = modelMatrix * vec4(p,1.0); vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform vec3 uColor, uL, uShade, uHi, uRim, uTint; uniform sampler2D map; uniform bool useMap;
      uniform float uRimAmt, uShadeAmt, uHiAmt, uOpacity; varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying float vAO;
      void main(){ vec4 tx = useMap ? texture2D(map, vUv) : vec4(1.0); if (tx.a < 0.04) discard;
        vec3 base = useMap ? tx.rgb : uColor; vec3 n = normalize(vN); if (!gl_FrontFacing) { n = -n; base = mix(base, uShade, 0.42); }
        float d = dot(n, uL);   // 2D ramp: lit edge light(c), ~front = c, far side dark(c)
        vec3 c = d > 0.3 ? mix(base, uHi, uHiAmt * smoothstep(0.3, 1.0, d)) : mix(base, uShade, uShadeAmt * smoothstep(0.3, -0.55, d));
        float fr = pow(1.0 - max(dot(n, normalize(vV)), 0.0), 2.6);
        c += uRim * fr * uRimAmt * smoothstep(0.0, 0.7, d);
        c = mix(c, uShade, vAO * 0.38);   // inside of a fold
        gl_FragColor = vec4(c * uTint, tx.a * uOpacity);
      }`,
    side: o.side ?? THREE.FrontSide, transparent: !!(o.transparent || o.opacity !== undefined),
  });
  return m;
}
const flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const put = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
const lathe = (pts, mat, seg = 40) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, Math.PI, Math.PI * 2), mat);
const ball = (r, mat, sx = 1, sy = 1, sz = 1, seg = 20) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.7 | 0)), mat); m.scale.set(sx, sy, sz); return m; };
const canvasTex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// ---------------------------------------------------------------- the 2D hd() face as SVG (ported from hd.mjs, same numbers)
const MO = {
  happy: { lt: [0.12, 0.14], lb: 0.22, sc: 1, ir: 6.4, gz: [0, 0] }, joy: { lt: [0.12, 0.12], lb: 0.48, sc: 1, ir: 6.4, gz: [0, 0] },
  sad: { lt: [0.08, 0.5], lb: 0.06, sc: 1, ir: 6.2, gz: [0, 1.8] }, worried: { lt: [0.0, 0.26], lb: 0.04, sc: 1.06, ir: 5.6, gz: [0, 0.6] },
  determined: { lt: [0.2, 0.14], lb: 0.16, sc: 1, ir: 6.4, gz: [0, 0] }, stern: { lt: [0.5, 0.22], lb: 0.12, sc: 1, ir: 6.2, gz: [0, 0] },
  surprised: { lt: [0, 0], lb: 0, sc: 1.16, ir: 5.0, gz: [0, 0] }, awe: { lt: [0, 0.04], lb: 0.06, sc: 1.1, ir: 5.8, gz: [0, -2.4] },
};
const BR = {
  happy: 'M-24 -268 Q-16 -275 -7 -270', joy: 'M-24 -271 Q-16 -279 -7 -273', tender: 'M-24 -269 Q-16 -274 -8 -270',
  sad: 'M-25 -265 Q-17 -266 -8 -275', worried: 'M-25 -266 Q-19 -266 -15 -270 Q-11 -274 -7 -276', pain: 'M-25 -264 Q-16 -266 -7 -273',
  determined: 'M-25 -271 Q-16 -274 -7 -270', stern: 'M-25 -274 L-6 -264', surprised: 'M-24 -276 Q-16 -285 -8 -278',
  awe: 'M-24 -275 Q-16 -283 -8 -277', peaceful: 'M-24 -267 Q-16 -271 -8 -268', downcast: 'M-23 -270 Q-15 -276 -8 -272',
};
export const MOODS = ['happy', 'joy', 'tender', 'sad', 'worried', 'pain', 'determined', 'stern', 'surprised', 'awe', 'peaceful', 'downcast'];
const f = (n) => +(+n).toFixed(1);
let EY = 0;
function faceSVG(P, mood, { blink = false, talk = false, noEyes = false, noMouth = false, onlyMouth = false } = {}) {
  const skin = P.skin, skSh = dark(skin, 0.24), skHi = light(skin, 0.42), iris = P.iris, g = [];
  const mo = MO[mood];
  if (noEyes) { /* eyes: own layer (drawEyes) */ } else if (!mo && mood === 'downcast') {
    g.push([-1, 1].map((sd) => { const cx = sd * 14;
      return `<path d="M${cx - 9} -251 Q${cx} -242 ${cx + 9} -251 Q${cx} -244.5 ${cx - 9} -251Z" fill="${iris}"/>`
        + `<path d="M${cx - 10} -252 Q${cx} -244 ${cx + 10} -252" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`
        + `<path d="M${cx + sd * 10} -252 l${sd * 4} -2.4" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`; }).join(''));
  } else if (!mo || blink) {
    const d = mood === 'tender' ? 'M-22 -248 Q-14 -256 -6 -248 M6 -248 Q14 -256 22 -248'
      : mood === 'pain' ? 'M-22 -255 L-8 -250 L-22 -245 M22 -255 L8 -250 L22 -245' : 'M-22 -251 Q-14 -244 -6 -251 M6 -251 Q14 -244 22 -251';
    g.push(`<path d="${d}" stroke="${INK}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`);
  } else {
    const rx = 7.2 * mo.sc, ry = 8.6 * mo.sc, ir = mo.ir, top = -250 - ry, bot = -250 + ry, lidC = dark(skin, 0.05);
    const look = P.look || [0, 0], gx = mo.gz[0] + look[0], gy = mo.gz[1] + look[1];
    const eye = (cx, sx) => {
      const cl = 'ey' + (++EY), xi = cx - sx * (rx + 2), xo = cx + sx * (rx + 2);
      const [li, lo] = mo.lt, yi = top + li * 2 * ry, yo = top + lo * 2 * ry;
      const ix = f(cx + sx * 0.6 + gx), iy = f(-249 + gy);
      return `<clipPath id="${cl}"><ellipse cx="${cx}" cy="-250" rx="${f(rx)}" ry="${f(ry)}"/></clipPath>`
        + `<ellipse cx="${cx}" cy="-250" rx="${f(rx)}" ry="${f(ry)}" fill="url(#ew)"/>`
        + `<g clip-path="url(#${cl})"><circle cx="${ix}" cy="${iy}" r="${ir}" fill="${iris}"/><circle cx="${ix}" cy="${f(iy + 1.5)}" r="${f(ir * 0.55)}" fill="${light(iris, 0.35)}" opacity=".6"/>`
        + `<circle cx="${ix}" cy="${iy}" r="${f(ir * 0.52)}" fill="${INK}"/>`
        + `<circle cx="${f(ix - 2.6)}" cy="${f(iy - 3.4)}" r="2.4" fill="#fff"/><circle cx="${f(ix + 1.4)}" cy="${f(iy + 3)}" r="1.1" fill="#fff" opacity=".9"/>`
        + (li || lo ? `<path d="M${f(xi)} ${f(top - 3)} L${f(xo)} ${f(top - 3)} L${f(xo)} ${f(yo)} Q${cx} ${f((yi + yo) / 2 + 2)} ${f(xi)} ${f(yi)}Z" fill="${lidC}"/>` : '')
        + (mo.lb ? `<path d="M${f(xi)} ${f(bot + 3)} L${f(xo)} ${f(bot + 3)} L${f(xo)} ${f(bot - mo.lb * ry * 0.7)} Q${cx} ${f(bot - mo.lb * 2 * ry * 1.25)} ${f(xi)} ${f(bot - mo.lb * ry * 0.7)}Z" fill="${skin}"/>` : '')
        + '</g>';
    };
    g.push(eye(-14, -1) + eye(14, 1));
  }
  const pale = (c) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) + ((n >> 8) & 255) + (n & 255)) / 3 > 170; };
  const browSrc = P.beard || P.hair, browC = pale(browSrc) ? '#8e847c' : dark(browSrc, 0.15), br = BR[mood] || BR.happy;
  if (!onlyMouth) g.push(`<g stroke="${browC}" stroke-width="${mood === 'downcast' ? 3.2 : 5}" fill="none" stroke-linecap="round"><path d="${br}"/><path d="${br}" transform="scale(-1,1)"/></g>`);
  if (!onlyMouth) g.push(`<path d="M-1 -248 Q-5 -241 -1 -239 Q3 -238 5 -241" stroke="${skSh}" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="-2" cy="-245" r="1.6" fill="${skHi}" opacity=".7"/>`);
  if (P.blush && !onlyMouth) g.push(`<ellipse cx="-26" cy="-237" rx="8.5" ry="5" fill="#ef6f6a" opacity=".22"/><ellipse cx="26" cy="-237" rx="8.5" ry="5" fill="#ef6f6a" opacity=".22"/>`);
  const my = -224, lip = '#b8584f', dk = '#4a1c18', line = (d, w = 3) => `<path d="${d}" stroke="${lip}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  if (noMouth) { /* mouth: own layer (drawMouth) */ } else if (talk) g.push(`<ellipse cx="0" cy="${my}" rx="7.5" ry="6" fill="${dk}" stroke="${lip}" stroke-width="1.6"/><ellipse cx="0" cy="${my + 3}" rx="4.5" ry="2.4" fill="#d86a6a"/>`);
  else g.push({
    happy: `<path d="M-10 ${my - 2} Q0 ${my + 8} 10 ${my - 2} Q0 ${my + 3} -10 ${my - 2}Z" fill="${lip}"/>${line(`M-10 ${my - 2} Q0 ${my + 8} 10 ${my - 2}`, 1.6)}`,
    joy: `<path d="M-12 ${my - 4} Q0 ${my + 14} 12 ${my - 4}Z" fill="${dk}" stroke="${lip}" stroke-width="1.6"/><path d="M-10.5 ${my - 3.4} Q0 ${my - 1} 10.5 ${my - 3.4} L9.5 ${my - 0.8} Q0 ${my + 1.6} -9.5 ${my - 0.8}Z" fill="#fffaf2"/><path d="M-6 ${my + 5} Q0 ${my + 1} 6 ${my + 5} Q0 ${my + 9} -6 ${my + 5}Z" fill="#e07a78"/>`,
    tender: `<path d="M-11 ${my - 2} Q0 ${my + 7} 11 ${my - 2} Q0 ${my + 3} -11 ${my - 2}Z" fill="${lip}"/>`,
    sad: `<path d="M-9 ${my + 3} Q0 ${my - 5} 9 ${my + 3} Q0 ${my - 1} -9 ${my + 3}Z" fill="${lip}"/>${line(`M-9 ${my + 3} Q0 ${my - 5} 9 ${my + 3}`, 1.6)}`,
    worried: line(`M-9 ${my} Q-5 ${my - 3.5} 0 ${my} Q5 ${my + 3.5} 9 ${my}`, 3.2),
    pain: `<path d="M-10 ${my + 1} Q-5 ${my - 4} 0 ${my - 1} Q5 ${my - 4} 10 ${my + 1} Q0 ${my + 5} -10 ${my + 1}Z" fill="${dk}" stroke="${lip}" stroke-width="1.6"/><path d="M-7 ${my - 0.5} Q0 ${my - 2} 7 ${my - 0.5}" stroke="#fffaf2" stroke-width="2" fill="none"/>`,
    determined: line(`M-9 ${my - 1} Q0 ${my + 3} 9 ${my - 1}`, 3.4),
    stern: line(`M-9 ${my + 2} Q0 ${my - 2} 9 ${my + 2}`, 3.4),
    surprised: `<ellipse cx="0" cy="${my + 1}" rx="5.5" ry="7" fill="${dk}" stroke="${lip}" stroke-width="1.8"/>`,
    awe: `<path d="M-6 ${my - 2} Q0 ${my + 9} 6 ${my - 2} Q0 ${my} -6 ${my - 2}Z" fill="${dk}" stroke="${lip}" stroke-width="1.6"/>`,
    peaceful: line(`M-8 ${my - 1} Q0 ${my + 4} 8 ${my - 1}`, 3),
    downcast: `<path d="M-8 ${my - 1} Q0 ${my + 5} 8 ${my - 1} Q0 ${my + 2} -8 ${my - 1}Z" fill="${lip}"/>`,
  }[mood] || line(`M-9 ${my - 2} Q0 ${my + 6} 9 ${my - 2}`, 3));
  // moustache drawn on the face (sits under the nose, over the beard), as in hd()
  if (P.beard && P.bs && !onlyMouth) g.push(`<path d="M-19 -229 Q-12 -240 -2 -236 Q0 -235 2 -236 Q12 -240 19 -229 Q11 -231 4 -230 Q0 -229 -4 -230 Q-11 -231 -19 -229Z" fill="${dark(P.beard, 0.14)}"/>`
    + `<path d="M-14 -235 Q-8 -238 -3 -236" stroke="${light(P.beard, 0.4)}" stroke-width="1.6" fill="none" opacity=".55" stroke-linecap="round"/>`);
  // the face box is x -48..48, y -300..-204 (96 units); the texture is transparent outside the drawn features
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="-48 -300 96 96"><defs><linearGradient id="ew" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(skin, '#fffaf2', 0.45)}"/><stop offset=".38" stop-color="#fffaf2"/><stop offset="1" stop-color="#fbf3ea"/></linearGradient></defs>${g.join('')}</svg>`;
}
const svgImg = (svg) => new Promise((res) => { const img = new Image(); img.onload = () => res(img); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
const svgTex = (svg) => new Promise((res) => {
  const img = new Image(); img.onload = () => { const t = canvasTex(512, 512, (c) => c.drawImage(img, 0, 0, 512, 512)); res(t); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
});

// a front-projected shell: geometry on a sphere of radius r whose UVs are the 2D face box seen from the front
function faceShell(R, tex, { box = [-0.48, 0.48, 0.48, -0.48] } = {}) {   // R: radius or fn(dir) (lies on the beard)
  const geo = new THREE.SphereGeometry(1, 64, 48, 0.3, Math.PI - 0.6, 0.42, 2.2);   // front cap only
  const p = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); v.multiplyScalar(typeof R === 'function' ? R(v) : R); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - box[0]) / (box[1] - box[0]), (p.getY(i) - box[3]) / (box[2] - box[3]));
  uv.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  FACES.push(mat); mat.color.copy(new THREE.Color(1, 1, 1)); const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; return m;
}

// ---------------------------------------------------------------- halo (2D design: glow, double gold ring, fine rays) as a billboard
let HALO_TEX = null;
const haloTex = () => HALO_TEX || (HALO_TEX = canvasTex(512, 512, (g, w) => {
  const c = w / 2, k = w / 300;
  const gr = g.createRadialGradient(c, c, 0, c, c, 140 * k); gr.addColorStop(0, 'rgba(255,231,168,.9)'); gr.addColorStop(0.55, 'rgba(255,210,122,.28)'); gr.addColorStop(1, 'rgba(255,210,122,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(c, c, 140 * k, 0, 7); g.fill();
  g.fillStyle = 'rgba(242,196,107,.16)'; g.beginPath(); g.arc(c, c, 68 * k, 0, 7); g.fill();
  g.strokeStyle = GOLD; g.lineWidth = 7 * k; g.beginPath(); g.arc(c, c, 68 * k, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(255,244,204,.8)'; g.lineWidth = 1.6 * k; g.beginPath(); g.arc(c, c, 61 * k, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(242,196,107,.7)'; g.lineWidth = 2.4 * k; g.lineCap = 'round';
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r1 = 74 * k, r2 = (i % 2 ? 82 : 88) * k; g.beginPath(); g.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2); g.stroke(); }
}));

// ---------------------------------------------------------------- robe texture: clavus stripes, folds, rim, embroidered hem
// LatheGeometry with phiStart = π puts the front (+z) at u = 0.5; v runs hem (0) → neck (1).
function robeTex(P, { v0 = 0.04, v1 = 0.12, kind = 'tunic' } = {}) {
  const hemV = v0;
  const top = P.top, trim = P.trim;
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = top; g.fillRect(0, 0, w, h);
    const X = (u) => u * w, Y = (v) => h - v * h;
    if (!P.plain && kind === 'tunic') {   // clavus stripes, front and back
      g.globalAlpha = 0.45; g.fillStyle = dark(top, 0.45);
      for (const u0 of [0.5, 0]) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(u0 + s * 0.058), Y(1)); g.lineTo(X(u0 + s * 0.052), Y(0.02)); g.lineTo(X(u0 + s * 0.064), Y(0.02)); g.lineTo(X(u0 + s * 0.07), Y(1)); g.fill(); }
      g.globalAlpha = 1;
    }
    g.strokeStyle = dark(top, 0.3); g.globalAlpha = 0.22; g.lineWidth = 5; g.lineCap = 'round';   // fold lines from the belt down
    for (const u of [0.43, 0.52, 0.6, 0.3, 0.75, 0.15, 0.9]) { g.beginPath(); g.moveTo(X(u), Y(0.5)); g.quadraticCurveTo(X(u - 0.004), Y(0.3), X(u - 0.01), Y(v1)); g.stroke(); }
    g.globalAlpha = 1;
    if (kind !== 'tunic') return;
    const yT = Y(P.plain ? v0 + (v1 - v0) * 0.45 : v1), yB = h, ym = (Y(v0) + yT) / 2, d = (Y(v0) - yT) * 0.3;
    g.fillStyle = trim; g.fillRect(0, yT, w, yB - yT);
    if (P.plain) return;
    g.fillStyle = dark(trim, 0.25);
    for (let x = 4; x < w; x += d * 2.6) { g.beginPath(); g.moveTo(x, ym); g.lineTo(x + d * 0.7, ym - d); g.lineTo(x + d * 1.4, ym); g.lineTo(x + d * 0.7, ym + d); g.fill(); }
  });
}


// ---------------------------------------------------------------- 2D-outline shells (hair, hoods, wimples)
// Texture box in hd() 2D coordinates: x -70..70, y -340..-140 (head-local: x/100, -(y + 252)/100).
const BOX = { x0: -70, x1: 70, y0: -340, y1: -140 }, TK = 3.2;
const fillP = (c, d, col) => { c.fillStyle = col; c.fill(new Path2D(d)); };
const strokeP = (c, d, col, w, op = 1, dash = null) => { c.save(); c.globalAlpha = op; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; if (dash) c.setLineDash(dash); c.stroke(new Path2D(d)); c.restore(); };
function shell(r, [sx, sy, sz], dy, color, { back = [-9, 9], crown = 0, side = THREE.DoubleSide, zf = [-0.12, -0.04], wave = 0.025, fold = null, draw }) {
  const tex = canvasTex((BOX.x1 - BOX.x0) * TK, (BOX.y1 - BOX.y0) * TK, (c) => { c.setTransform(TK, 0, 0, TK, -BOX.x0 * TK, -BOX.y0 * TK); draw(c); });
  tex.colorSpace = THREE.NoColorSpace; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const geo = new THREE.SphereGeometry(r, 72, 48); geo.scale(sx, sy, sz); geo.translate(0, dy, 0); geo.setAttribute('aBase', geo.attributes.position.clone());
  if (fold) { const P = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const l = v.length(); v.multiplyScalar((l + fold(v)) / l); P.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals(); }
  return new THREE.Mesh(geo, shellMat(tex, color, { back, crown, side, zf, wave }));
}
function shellMat(tex, color, { back = [-9, 9], crown = 0, side = THREE.DoubleSide, zf = [-0.12, -0.04], wave = 0.025 } = {}) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, uColor: { value: RAW(color) }, uL: { value: LIGHT_DIR }, uShade: { value: RAW('#2a1c2a') }, uHi: { value: RAW('#fff6e0') },
      uRim: RIMC, uTint: TINT, uBack: { value: new THREE.Vector2(...back) }, uCrown: { value: crown }, uZf: { value: new THREE.Vector2(...zf) }, uWave: { value: wave },
      uBox: { value: new THREE.Vector4(BOX.x0 / 100, BOX.x1 / 100, -(BOX.y1 + 252) / 100, -(BOX.y0 + 252) / 100) } },
    vertexShader: `attribute vec3 aBase; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vP = aBase; vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uColor, uL, uShade, uHi, uRim, uTint; uniform vec2 uBack; uniform float uCrown, uWave; uniform vec4 uBox; uniform vec2 uZf;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        vec2 uv = vec2((vP.x - uBox.x) / (uBox.y - uBox.x), (vP.y - uBox.z) / (uBox.w - uBox.z));
        vec4 tx = (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) ? vec4(0.0) : texture2D(map, uv);
        float front = smoothstep(uZf.x, uZf.y, vP.z);
        float wv = uWave * sin(atan(vP.x, vP.z) * 11.0);   // soft scalloped edge at the nape / crown
        float backA = step(uBack.x + wv, vP.y) * step(vP.y, uBack.y + wv);
        float a = mix(backA, tx.a, front);
        if (uCrown > 0.0 && vP.y > 0.0 && length(vP.xz) < uCrown) a = 0.0;
        if (a < 0.5) discard;
        vec3 base = mix(uColor, tx.a > 0.5 ? tx.rgb : uColor, front);
        vec3 n = normalize(vN); if (!gl_FrontFacing) { n = -n; base = mix(base, uShade, 0.45); }
        float d = dot(n, uL);
        vec3 c = d > 0.3 ? mix(base, uHi, 0.3 * smoothstep(0.3, 1.0, d)) : mix(base, uShade, 0.32 * smoothstep(0.3, -0.55, d));
        c += uRim * pow(1.0 - max(dot(n, normalize(vV)), 0.0), 2.6) * 0.4 * smoothstep(0.0, 0.7, d);
        gl_FragColor = vec4(c * uTint, 1.0); }`,
    side,
  });
  return mat;
}
// masses (hair, beards): sphere directions pushed out from a base surface by thickness × coverage, coverage = blurred 2D
// outline on the front (as seen from the front) blended into a height band on the back; the sharp outline cuts the edge
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function maskCanvas(draw, blur = 0) {
  const W = (BOX.x1 - BOX.x0) * TK, H = (BOX.y1 - BOX.y0) * TK, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'); c.setTransform(TK, 0, 0, TK, -BOX.x0 * TK, -BOX.y0 * TK); draw(c);
  if (!blur) return cv;
  const b = document.createElement('canvas'); b.width = W; b.height = H; const g = b.getContext('2d'); g.filter = `blur(${blur}px)`; g.drawImage(cv, 0, 0); return b;
}
function sampler(cv) {
  const W = cv.width, H = cv.height, d = cv.getContext('2d').getImageData(0, 0, W, H).data;
  return (x, y) => { const X = (x * 100 - BOX.x0) * TK, Y = (-(y * 100) - 252 - BOX.y0) * TK; return X < 0 || Y < 0 || X >= W || Y >= H ? 0 : d[((Y | 0) * W + (X | 0)) * 4 + 3] / 255; };
}
// chin volume: the base surface is the head sphere smoothly merged with an ellipsoid (centre c, radii e) below the face
function chinBase(c, e) {
  return (d) => {
    const ox = -c[0] / e[0], oy = -c[1] / e[1], oz = -c[2] / e[2], dx = d.x / e[0], dy = d.y / e[1], dz = d.z / e[2];
    const A = dx * dx + dy * dy + dz * dz, Bq = 2 * (ox * dx + oy * dy + oz * dz), Cq = ox * ox + oy * oy + oz * oz - 1, D = Bq * Bq - 4 * A * Cq;
    const t = D < 0 ? 0 : (-Bq + Math.sqrt(D)) / (2 * A), a = 0.4, k = 0.06, h = Math.min(1, Math.max(0, 0.5 + 0.5 * (t - a) / k));
    return t * h + a * (1 - h) + k * h * (1 - h);   // smooth max(head, chin)
  };
}
function hairMass(color, { draw, back = [-9, 9], crown = 0, thick = () => 0.05, lump = () => 0, base = () => 0.4, zf = [-0.12, -0.04], seg = 128 }) {
  const sharp = maskCanvas(draw), S = sampler(maskCanvas(draw, 5 * TK)), v = new THREE.Vector3();
  const tex = new THREE.CanvasTexture(sharp); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
  const R = (d) => {
    const rb = base(d), p = { x: d.x * rb, y: d.y * rb, z: d.z * rb }, fw = sstep(zf[0], zf[1], p.z);
    const wv = 0.025 * Math.sin(Math.atan2(p.x, p.z) * 11);
    let bc = sstep(back[0] + wv - 0.05, back[0] + wv + 0.05, p.y) * (1 - sstep(back[1] + wv - 0.05, back[1] + wv + 0.05, p.y));
    if (crown) bc *= p.y > 0 ? sstep(crown - 0.04, crown + 0.04, Math.hypot(p.x, p.z)) : 1;
    const cov = bc + (S(p.x, p.y) - bc) * fw;
    return rb + 0.004 + thick(fw, p) * sstep(0.1, 1, cov) + lump(p) * cov;
  };
  const geo = new THREE.SphereGeometry(1, seg, seg * 0.75), P = geo.attributes.position, baseA = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); const rb = base(v); baseA.set([v.x * rb, v.y * rb, v.z * rb], i * 3); v.multiplyScalar(R(v)); P.setXYZ(i, v.x, v.y, v.z); }
  geo.setAttribute('aBase', new THREE.BufferAttribute(baseA, 3)); geo.computeVertexNormals();
  return { mesh: new THREE.Mesh(geo, shellMat(tex, color, { back, crown, zf, side: THREE.FrontSide })), R: (d) => R(d.clone().normalize()) };
}
// a cloth curtain hanging around the back: pts [[radius, y], …] top → bottom; gap = front half-angle (number or fn(y))
function curtain(pts, gap, zs, mat, cols = 40, fold = null) {
  const G = typeof gap === 'function' ? gap : () => gap, pos = [], uv = [], idx = [];
  const rows = 24, at = (u) => { const k = Math.min(pts.length - 2, Math.floor(u * (pts.length - 1))), f = u * (pts.length - 1) - k;
    return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]; };
  for (let i = 0; i <= rows; i++) { const [r, y] = at(i / rows), g = G(y);
    for (let j = 0; j <= cols; j++) { const a = g + (Math.PI * 2 - 2 * g) * (j / cols), rr = r + (fold ? fold(a, y) : 0); pos.push(Math.sin(a) * rr, y, Math.cos(a) * rr * zs); uv.push(j / cols, 1 - i / rows); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}


// ---------------------------------------------------------------- hands and arm poses
// Hand: c = curl per finger [index, middle, ring, pinky] (0 straight … 1.8 fist), t = thumb bend, ts = thumb across the palm,
// spread = fingers fanned. Arm (right arm; the left mirrors): out = raise sideways, fwd = raise forward, twist = turn the
// arm inward (+) / outward (-), bend = elbow, wrist = [flex toward the palm, sideways, turn (+ = palm up/forward)].
export const HANDS = {
  relaxed: { c: [0.45, 0.55, 0.6, 0.65], t: 0.3, ts: 0.1, spread: 0.2 },
  open:    { c: [0.08, 0.06, 0.08, 0.12], t: 0.05, ts: 0, spread: 1 },
  fist:    { c: [1.7, 1.75, 1.75, 1.7], t: 1.0, ts: 0.9, spread: 0 },
  point:   { c: [0.0, 1.7, 1.75, 1.7], t: 0.9, ts: 0.8, spread: 0 },
  bless:   { c: [0.0, 0.0, 1.5, 1.55], t: 1.0, ts: 0.9, spread: 0 },     // two-finger blessing (index + middle up)
  pray:    { c: [0.02, 0.02, 0.04, 0.06], t: 0.1, ts: 0, spread: 0 },
  hold:    { c: [1.15, 1.2, 1.25, 1.25], t: 0.7, ts: 0.4, spread: 0 },
};
export const ARM_POSES = {
  rest:   { out: 0.12, fwd: 0.06, twist: 0, bend: 0.18, wrist: [0.05, 0, 0], hand: 'relaxed' },
  pray: { out: -0.26, fwd: 0.32, twist: 0.57, bend: 1, wrist: [1.2, 0.16, -0.11], hand: 'pray' },   // solved
  bless: { out: 1.19, fwd: 0.55, twist: -0.09, bend: 2.23, wrist: [-1.2, 0.34, -1.08], hand: 'bless' },   // solved
  point: { out: 1.4, fwd: 1.22, twist: 0.04, bend: 0.22, wrist: [-0.42, 0.6, 0.79], hand: 'point' },   // solved
  welcome: { out: 0.26, fwd: 0.55, twist: -1.49, bend: 1.01, wrist: [-0.65, -0.29, 0.85], hand: 'open' },   // solved
  heart: { out: -0.26, fwd: 0.44, twist: 1.05, bend: 1.19, wrist: [0.73, -0.6, 0.87], hand: 'open' },   // solved
  praise: { out: 2.33, fwd: 0.35, twist: 0.6, bend: 0.08, wrist: [0.74, 0.47, 2.16], hand: 'open' },   // solved
  hold: { out: 0.34, fwd: 0.3, twist: 0.77, bend: 1.26, wrist: [-0.18, 0.6, 0.68], hand: 'hold' },   // solved
  fist:   { out: 0.1, fwd: 0.1, twist: 0, bend: 0.3, wrist: [0.1, 0, 0], hand: 'fist' },
  reach:  { out: 0.28, fwd: 1.25, twist: 0.25, bend: 0.25, wrist: [0, 0, -1.2], hand: 'open' },        // grab / reach forward
  raise:  { out: 2.33, fwd: 0.35, twist: 0.6, bend: 0.25, wrist: [0.4, 0.3, 1.2], hand: 'fist' },      // one fist up (a stick raised)
  strike: { out: 0.9, fwd: 1.1, twist: 0.3, bend: 0.2, wrist: [0, 0, -0.6], hand: 'fist' },           // the blow coming down
  staff:  { out: 0.1, fwd: 0.42, twist: 0.3, bend: 1.2, wrist: [0, 0.2, 0], hand: 'hold' },           // holding a staff upright at the side
  flail:  { out: 0.7, fwd: 0.5, twist: -0.3, bend: 0.6, wrist: [-0.3, 0, -0.8], hand: 'open' },       // arms up in alarm (fleeing)
  overhead: { out: 2.6, fwd: 0.3, twist: 0, bend: 0.1, wrist: [0, 0, 0], hand: 'relaxed' },           // lying: arms above the head
};
const lerpN = (a, b, u) => a + (b - a) * u;
function poseVal(p) { const A = typeof p === 'string' ? ARM_POSES[p] || ARM_POSES.rest : p; const H = typeof A.hand === 'string' ? HANDS[A.hand] : A.hand; return { ...A, hand: H }; }
function blendPose(a, b, u) {
  return { out: lerpN(a.out, b.out, u), fwd: lerpN(a.fwd, b.fwd, u), twist: lerpN(a.twist, b.twist, u), bend: lerpN(a.bend, b.bend, u),
    wrist: a.wrist.map((v, i) => lerpN(v, b.wrist[i], u)),
    hand: { c: a.hand.c.map((v, i) => lerpN(v, b.hand.c[i], u)), t: lerpN(a.hand.t, b.hand.t, u), ts: lerpN(a.hand.ts, b.hand.ts, u), spread: lerpN(a.hand.spread, b.hand.spread, u) } };
}
// pose-to-pose with a wind-up before the move and an overshoot that settles (back-in-out, size k)
const backIO = (x, k) => { x = Math.min(1, Math.max(0, x)); const c = 1.70158 * 1.525 * k;
  return x < 0.5 ? ((2 * x) ** 2 * ((c + 1) * 2 * x - c)) / 2 : ((2 * x - 2) ** 2 * ((c + 1) * (2 * x - 2) + c) + 2) / 2; };
function poseMotion(list, t, E = 1) {
  if (!Array.isArray(list)) return poseVal(list || 'rest');
  let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++;
  const cur = poseVal(list[i][1]), prev = poseVal(i ? list[i - 1][1] : list[i][1]);
  return blendPose(prev, cur, backIO((t - list[i][0]) / (0.42 / E), Math.min(0.8, 0.45 * E)));
}
// follow-through (pure function of time): a damped spring driven by f, sampled back in time; returns spring − f(t)
function lagOffset(f, t, { freq = 2, damp = 0.3, span = 1.4, n = 20 } = {}) {
  const om = 2 * Math.PI * freq, wd = om * Math.sqrt(1 - damp * damp); let s = 0, w = 0;
  for (let k = 0; k < n; k++) { const tau = ((k + 0.5) * span) / n, h = Math.exp(-damp * om * tau) * Math.sin(wd * tau); s += h * f(t - tau); w += h; }
  return s / w - f(t);
}
const POSE_LEAN = { rest: 0, pray: 0.05, bless: 0.025, point: 0.06, welcome: -0.02, heart: 0.03, praise: -0.06, hold: 0.02, fist: 0.01 };
const MOOD_LEAN = { awe: -0.035, sad: 0.04, worried: 0.02, joy: -0.015, surprised: -0.03, peaceful: 0.02, downcast: 0.03, pain: 0.03 };
function numSched(list, t, dur) {   // [[t, number], …] eased over dur
  let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++;
  const prev = i ? list[i - 1][1] : list[i][1]; return prev + (list[i][1] - prev) * sm((t - list[i][0]) / dur);
}
function poseAt(list, t, dur = 0.32) {   // schedule [[t, pose], …] → blended pose (hand shape lags the arm a little)
  if (!Array.isArray(list)) return poseVal(list || 'rest');
  let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++;
  const cur = poseVal(list[i][1]), prev = poseVal(i ? list[i - 1][1] : list[i][1]), dt = t - list[i][0];
  const out = blendPose(prev, cur, sm(dt / dur)); out.hand = blendPose(prev, cur, sm((dt - 0.06) / dur)).hand; return out;
}

// ---------------------------------------------------------------- eyes on their own layer (canvas; same shapes as hd())
// gaze [gx, gy] in 2D face units (x right, y down, about ±3.5), blink 0..1 lowers the upper lids.
function drawEyes(c, P, mood, gx, gy, b) {
  const k = 512 / 96; c.setTransform(k, 0, 0, k, 48 * k, 300 * k); c.clearRect(-48, -300, 96, 96);
  const iris = P.iris, skin = P.skin, mo = MO[mood], pth = (d) => new Path2D(d);
  const line = (d, w) => { c.strokeStyle = INK; c.lineWidth = w; c.lineCap = 'round'; c.stroke(pth(d)); };
  if (!mo && mood === 'downcast') {
    for (const sd of [-1, 1]) { const cx = sd * 14 + gx * 0.3; c.fillStyle = iris; c.fill(pth(`M${cx - 9} -251 Q${cx} -242 ${cx + 9} -251 Q${cx} -244.5 ${cx - 9} -251Z`));
      line(`M${cx - 10} -252 Q${cx} -244 ${cx + 10} -252`, 3); line(`M${cx + sd * 10} -252 l${sd * 4} -2.4`, 2); }
    return;
  }
  if (!mo || b > 0.86) {
    line(mood === 'tender' ? 'M-22 -248 Q-14 -256 -6 -248 M6 -248 Q14 -256 22 -248' : mood === 'pain' ? 'M-22 -255 L-8 -250 L-22 -245 M22 -255 L8 -250 L22 -245'
      : 'M-22 -251 Q-14 -244 -6 -251 M6 -251 Q14 -244 22 -251', 3.4);
    return;
  }
  const rx = 7.2 * mo.sc, ry = 8.6 * mo.sc, ir = mo.ir, top = -250 - ry, bot = -250 + ry;
  gx = Math.max(-3.6, Math.min(3.6, mo.gz[0] + gx)); gy = Math.max(-3.2, Math.min(3.2, mo.gz[1] + gy));
  const ew = c.createLinearGradient(0, top, 0, bot); ew.addColorStop(0, mix(skin, '#fffaf2', 0.45)); ew.addColorStop(0.38, '#fffaf2'); ew.addColorStop(1, '#fbf3ea');
  for (const [cx, sx] of [[-14, -1], [14, 1]]) {
    const xi = cx - sx * (rx + 2), xo = cx + sx * (rx + 2), li = mo.lt[0] + (1 - mo.lt[0]) * b, lo = mo.lt[1] + (1 - mo.lt[1]) * b;
    const yi = top + li * 2 * ry, yo = top + lo * 2 * ry, ix = cx + sx * 0.6 + gx, iy = -249 + gy;
    c.save(); c.beginPath(); c.ellipse(cx, -250, rx, ry, 0, 0, 7); c.fillStyle = ew; c.fill(); c.clip();
    const disc = (x, y, r, col, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; };
    disc(ix, iy, ir, iris); disc(ix, iy + 1.5, ir * 0.55, light(iris, 0.35), 0.6); disc(ix, iy, ir * 0.52, INK);
    disc(ix - 2.6, iy - 3.4, 2.4, '#fff'); disc(ix + 1.4, iy + 3, 1.1, '#fff', 0.9);
    c.fillStyle = dark(skin, 0.05);
    if (li || lo) c.fill(pth(`M${xi} ${top - 3} L${xo} ${top - 3} L${xo} ${yo} Q${cx} ${(yi + yo) / 2 + 2} ${xi} ${yi}Z`));
    const lb = mo.lb + b * 0.15;
    if (lb) { c.fillStyle = skin; c.fill(pth(`M${xi} ${bot + 3} L${xo} ${bot + 3} L${xo} ${bot - lb * ry * 0.7} Q${cx} ${bot - lb * 2 * ry * 1.25} ${xi} ${bot - lb * ry * 0.7}Z`)); }
    c.restore();
  }
}
// mouth on the live layer: the mood's own mouth when closed (an image of the hd() mouth), an open talking mouth shaped by
// the voice envelope: open 0..1, shape 'e' wide / 'a' open / 'o' round; jaw drops with opening, teeth and tongue show
function drawMouth(c, mood, open, shape, img) {
  if (open < 0.12) { if (img) c.drawImage(img, -48, -300, 96, 96); return; }
  const lip = '#b8584f', dk = '#4a1c18', my = -224, smile = ['happy', 'joy', 'tender', 'awe', 'peaceful'].includes(mood) ? 1 : ['sad', 'stern', 'worried', 'pain'].includes(mood) ? -1 : 0;
  const S = { e: [9.2, 1.2, 4.2], a: [7.4, 1.8, 6.6], o: [5.0, 2.4, 5.2] }[shape] || [7.4, 1.8, 6.6];
  const rx = S[0], ry = S[1] + S[2] * open, cy = my + ry * 0.25;
  c.save(); c.beginPath();
  c.moveTo(-rx, cy - smile * 1.2); c.quadraticCurveTo(0, cy - ry - smile * 0.8, rx, cy - smile * 1.2); c.quadraticCurveTo(0, cy + ry * 1.15, -rx, cy - smile * 1.2); c.closePath();
  c.fillStyle = dk; c.fill(); c.clip();
  if (open > 0.5 && shape !== 'o') { c.fillStyle = '#fffaf2'; c.fillRect(-rx, cy - ry - 2, rx * 2, Math.min(3.2, ry * 0.45) + 1.2); }   // upper teeth
  if (open > 0.35) { c.fillStyle = '#d86a6a'; c.beginPath(); c.ellipse(0, cy + ry * 0.75, rx * 0.6, ry * 0.45, 0, 0, 7); c.fill(); }   // tongue
  c.restore(); c.strokeStyle = lip; c.lineWidth = 1.7; c.lineJoin = 'round'; c.beginPath();
  c.moveTo(-rx, cy - smile * 1.2); c.quadraticCurveTo(0, cy - ry - smile * 0.8, rx, cy - smile * 1.2); c.quadraticCurveTo(0, cy + ry * 1.15, -rx, cy - smile * 1.2); c.stroke();
}
// irregular blinks (pure function of time): intervals 2.2–6 s from a seeded sequence, some doubles
function blinkTimes(seed) {
  const r = rng(seed), out = []; let t = 0.6 + r() * 2;
  while (t < 600) { out.push(t); if (r() < 0.18) out.push(t + 0.32); t += 2.2 + r() * 3.8; }
  return out;
}
const blinkAmt = (times, t, extra = []) => {   // 0..1 lid closure, ~0.16 s per blink (fast close, slower open)
  let b = 0;
  for (const s of [...extra, ...times]) { const d = t - s; if (d < -0.01) continue; if (d < 0.06) b = Math.max(b, d / 0.06); else if (d < 0.17) b = Math.max(b, 1 - (d - 0.06) / 0.11); }
  return b;
};
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- cloth: lathe-like surfaces with real folds
// rOf(y) radius, sx(y) extra width (shoulders), a0..a1 angle range (front = 0, at u .5 for the full turn), amp(y) fold depth;
// folds bend in and out around the body (two mixed frequencies), the hem lifts a little on fold crests, aAO marks troughs
function clothGeo({ rOf, sx = () => 1, y0 = 0, y1 = 2.2, a0 = Math.PI, a1 = Math.PI * 3, amp = () => 0, freq = [7, 12], ph = 0.5, hemLift = 0.02, rows = 44, cols = 72, zs = 1 }) {
  const pos = [], uv = [], ao = [], idx = [];
  for (let i = 0; i <= rows; i++) {
    const v = i / rows, yb = y0 + (y1 - y0) * v;
    for (let j = 0; j <= cols; j++) {
      const a = a0 + (a1 - a0) * (j / cols), f = 0.6 * Math.sin(a * freq[0] + ph) + 0.4 * Math.sin(a * freq[1] + ph * 3.1);
      const A = amp(yb), r = rOf(yb) + A * f, y = i === 0 ? yb + hemLift * (f + 1) / 2 : yb;
      pos.push(Math.sin(a) * r * sx(yb), y, Math.cos(a) * r * zs); uv.push(j / cols, y / 2.2); ao.push(A > 0.004 ? Math.max(0, -f) * Math.min(1, A / 0.03) : 0);
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aAO', new THREE.Float32BufferAttribute(ao, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const gauss = (y, c, w) => Math.exp(-(((y - c) / w) ** 2));

// ---------------------------------------------------------------- props (by name) and hats
const GILT = '#d9b04a';
export function makeProp(name) {
  const g = new THREE.Group();
  if (name === 'crozier') {   // bishop's staff, held upright: staff from the ground to above the head, a gilt crook
    const m = paint(GILT, { rimAmt: 0.5 });
    g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.75, 10), m), 0, 0.15, 0));
    const crook = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 24, Math.PI * 1.35), m); crook.position.set(-0.17, 1.52, 0); crook.rotation.z = -0.2; g.add(crook);
    g.add(put(ball(0.06, m), 0, 1.5, 0)); g.userData.upright = true;
  } else if (name === 'stick') {   // a cudgel along the fingers
    g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 8), paint('#7a5a3a')), 0, -0.6, 0));
  } else if (name === 'coil') {   // a coil of rope
    for (const [r, y] of [[0.17, 0], [0.13, 0.03]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 6, 20), paint('#c8a870')); t.rotation.x = Math.PI / 2; t.position.y = y - 0.05; g.add(t); }
  } else if (name === 'candle') {   // a lit candle held upright (2026-11-29, Cuthbert): wax stick, flame, glow
    g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.5, 10), paint('#fbf4e2')), 0, 0.3, 0));
    g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 8), new THREE.MeshBasicMaterial({ color: '#ffd27a' })), 0, 0.63, 0));
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (c, w) => { const gr = c.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(0.3, 'rgba(255,200,120,.6)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); }), color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    gl.scale.setScalar(0.9); gl.position.y = 0.64; g.add(gl); g.userData.upright = true;
  } else if (name === 'crook') {   // a shepherd's wooden crook, upright
    const m = paint('#8a6440');
    g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.75, 8), m), 0, 0.15, 0));
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 20, Math.PI * 1.2), m); c.position.set(-0.16, 1.52, 0); c.rotation.z = -0.1; g.add(c);
    g.userData.upright = true;
  } else if (name === 'palm') {   // martyr's palm, held upright
    const m = paint('#5e8a3a'); g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.9, 6), paint('#7a8a3a')), 0, 0.35, 0));
    for (let k = 0; k < 9; k++) { const y = 0.3 + k * 0.08, l = 0.22 - k * 0.015; for (const sd of [-1, 1]) { const f = put(ball(1, m, l, 0.025, 0.05), sd * l * 0.8, y, 0); f.rotation.z = sd * 0.5; g.add(f); } }
    g.add(put(ball(1, m, 0.05, 0.12, 0.04), 0, 1.0, 0)); g.userData.upright = true;
  }
  return g;
}
export function makeHat(name, P) {
  const g = new THREE.Group();
  if (name === 'mitre') {   // bishop's mitre: the 2D outline extruded, gilt bands front and back
    const sh = new THREE.Shape(); sh.moveTo(-30, 0); sh.lineTo(-34, 56); sh.quadraticCurveTo(-18, 90, 0, 102); sh.quadraticCurveTo(18, 90, 34, 56); sh.lineTo(30, 0); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 18, bevelEnabled: true, bevelSize: 5, bevelThickness: 7, bevelSegments: 3, curveSegments: 16 }); geo.translate(0, 0, -9); geo.scale(0.0085, 0.0085, 0.0085);
    g.add(new THREE.Mesh(geo, paint('#f4ead2')));
    const gm = paint(GILT);
    for (const z of [0.16, -0.16]) { g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.97, 0.02), gm), 0, 0.48, z)); g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.065, 0.02), gm), 0, 0.4, z * 0.98)); }
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.4), gm), 0, 0.04, 0));
    g.position.set(0, 0.22, -0.02); g.rotation.x = -0.12;
  } else if (name === 'crown') {   // a king's gold crown with five points and red gems (2026-11-29, Cuthbert)
    const gm = paint(GILT, { rimAmt: 0.5 }), rm = paint('#b02a30');
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.42, 0.16, 32, 1, true), gm); band.material.side = THREE.DoubleSide; g.add(band);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; const pt = put(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), gm), Math.sin(a) * 0.43, 0.17, Math.cos(a) * 0.43); g.add(pt);
      g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), rm), Math.sin(a) * 0.45, 0.0, Math.cos(a) * 0.45)); }
    g.position.y = 0.26; g.rotation.x = -0.15;
  } else if (name === 'helmet') {   // Roman soldier's galea: iron bowl, bronze brow band, neck guard, cheek pieces, red crest (2026-11-29, Andrew)
    const im = paint('#9c9ca4', { rimAmt: 0.6 }), bm = paint('#b8903c', { rimAmt: 0.5 }), cm = paint('#b02a30');
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.47, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), im));
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.035, 6, 36), bm); brow.rotation.x = Math.PI / 2; g.add(brow);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.6, 0.18, 24, 1, true, Math.PI * 0.62, Math.PI * 0.76), im); neck.material.side = THREE.DoubleSide; neck.position.y = -0.08; g.add(neck);
    for (const s of [-1, 1]) { const ck = put(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.24), im), s * 0.45, -0.2, 0.08); ck.rotation.z = s * 0.12; g.add(ck); }
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 20, 1, false, -Math.PI / 2, Math.PI), cm); crest.rotation.z = Math.PI / 2; crest.scale.set(1, 1, 3.2); crest.position.y = 0.5; g.add(crest);
    g.position.y = 0.06;
  } else if (name === 'wreath') {   // laurel wreath round the head
    const m = paint('#6e9a3a'); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.022, 6, 40), paint('#557a2e')); ring.rotation.x = Math.PI / 2 - 0.25; g.add(ring);
    for (let k = 0; k < 22; k++) { const a = (k / 22) * Math.PI * 2, l = put(ball(1, m, 0.08, 0.035, 0.045), Math.sin(a) * 0.44, 0.0, Math.cos(a) * 0.44); l.rotation.y = a + 0.6; l.rotation.z = 0.4; g.add(l); }
    g.position.y = 0.2; g.rotation.x = -0.2;
  } else if (name === 'bonnet') {   // Tudor flat cap: black velvet crown on a wide brim, white feather (2026-11-30, Campion)
    const bm = paint('#221e28', { rimAmt: 0.5 });
    g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.07, 32), bm), 0, 0, 0));
    g.add(put(ball(1, paint('#2e2834'), 0.44, 0.17, 0.44), 0, 0.08, 0));
    const fe = put(ball(1, paint('#f6f0e2'), 0.07, 0.3, 0.05), 0.4, 0.22, 0.1); fe.rotation.z = -0.9; g.add(fe);
    g.add(put(ball(0.05, paint('#f2c46b')), 0.3, 0.1, 0.3));
    g.position.set(0.03, 0.3, -0.02); g.rotation.z = -0.14; g.rotation.x = -0.1;
  } else if (name === 'morion') {   // Tudor soldier's morion: steel bowl, high comb, brim turned up front and back (2026-11-30, Campion)
    const im = paint('#a8acb4', { rimAmt: 0.6 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), im));
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.62, 0.05, 32), im); brim.scale.set(0.72, 1, 1.2); g.add(brim);
    const comb = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 24, 1, false, 0, Math.PI), im); comb.rotation.z = Math.PI / 2; comb.rotation.y = Math.PI / 2; comb.position.y = 0.3; g.add(comb);
    g.position.y = 0.12;
  } else if (name === 'ruff') {   // white Elizabethan ruff round the neck (P.ruff adds it under any hat)
    const rm = paint('#f6f0e2'); const n = 22;
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, b = put(ball(1, rm, 0.1, 0.09, 0.13), Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4); b.rotation.y = a; g.add(b); }
    g.position.y = -0.62;
  }
  return g;
}
const schedVal = (v, t) => (Array.isArray(v) && Array.isArray(v[0]) ? (() => { let i = 0; while (i + 1 < v.length && t >= v[i + 1][0]) i++; return v[i][1]; })() : v);

// ---------------------------------------------------------------- the character
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
function sched(list, t, dur = 0.12) {   // [[t, v], …] → value at t (numbers / arrays ease over dur, others switch)
  if (!Array.isArray(list) || !Array.isArray(list[0])) return list;
  let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++;
  const cur = list[i][1], prev = i ? list[i - 1][1] : cur, u = sm((t - list[i][0]) / dur);
  if (typeof cur === 'number') return prev + (cur - prev) * u;
  if (Array.isArray(cur)) return cur.map((v, k) => prev[k] + (v - prev[k]) * u);
  return cur;
}

export async function hd3d(o = {}) {
  const P = { skin: '#d9a47e', top: '#4f7f5c', hair: '#4a3424', iris: '#6a4228', belt: '#7a5434', age: 'mid', s: 1, pos: [0, 0], ...o };
  P.trim = P.trim || (P.plain ? dark(P.top, 0.1) : GOLD);
  if (P.beard === undefined) P.beard = P.hair;
  P.lining = P.lining || (P.mantle ? light(P.mantle, 0.35) : null);
  P.hs = P.veil ? 'none' : P.hairStyle || (P.age === 'old' ? 'old' : 'short');
  P.bs = P.beardStyle === undefined ? (P.beard ? (P.age === 'old' ? 'long' : 'full') : null) : P.beardStyle;
  const skin = paint(P.skin), hairM = paint(P.hair, { rimAmt: 0.5 });
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const trail = { head: [], belt: null };   // follow-through parts
  // ground shadow (as hd(): soft dark ellipse)
  const shT = canvasTex(128, 128, (c, w) => { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(26,15,26,.42)'); gr.addColorStop(1, 'rgba(26,15,26,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); });
  const shd = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false }));
  shd.rotation.x = -Math.PI / 2; shd.position.y = 0.01; g.add(shd);

  // feet: sandalled toes peeking under the hem (they step when walking, tuck away when kneeling)
  const KNEE = { value: new THREE.Vector3(0, 1.0, 0.62) }, STEP = { value: new THREE.Vector3(0, 0, 0) }, feet = [];
  for (const s of [-1, 1]) {
    const ft = new THREE.Group(); ft.position.set(s * 0.17, 0, 0.36); body.add(ft); feet.push(ft);
    ft.add(put(ball(1, paint('#5a3a22'), 0.17, 0.045, 0.24), 0, 0.03, 0.02));
    ft.add(put(ball(1, skin, 0.14, 0.075, 0.2), 0, 0.08, 0.03));
    const st = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 20, Math.PI), paint('#6a4428')); st.rotation.set(0, 0, 0); st.scale.set(1, 0.7, 1); st.position.set(0, 0.06, 0.06); ft.add(st);
  }
  // robe: A-line lathe (2D: ±37 at -207 → ±58 at -8), depth 0.8 of the width
  const R = (y) => 0.37 + (0.58 - 0.37) * Math.pow(Math.max(0, 2.07 - y) / 2.07, 1.15);
  // robe: folds that start at the belt and deepen to the hem, the belt cinches the waist and the cloth pouches over it,
  // rounded shoulders a little wider than the chest, a hem that lifts on the fold crests; it sways (uSway) with the body
  const SWAY = { value: new THREE.Vector3(0, 0, 1.3) }, belted = P.belt !== false;
  const robeR = (y) => (y <= 2.07 ? R(y) : 0.37 - 0.23 * Math.sin(((y - 2.07) / 0.13) * Math.PI / 2)) * (belted ? 1 - 0.065 * gauss(y, 1.18, 0.05) + 0.035 * gauss(y, 1.29, 0.07) : 1);
  const robeAmp = (y) => (y < 1.12 ? 0.012 + 0.03 * sm((1.12 - y) / 1.0) : belted ? 0.01 * gauss(y, 1.4, 0.25) : 0.008 + 0.02 * sm((1.6 - y) / 1.6));
  const robe = new THREE.Mesh(clothGeo({ rOf: robeR, sx: (y) => 1 + 0.1 * sm((y - 1.6) / 0.4), y0: 0, y1: 2.2, amp: robeAmp, ph: 0.5 + (P.ph ?? 0.37) * 3 }),
    paint(P.top, { map: robeTex(P, { v0: 0, v1: 0.17 / 2.2 }), sway: SWAY, knee: KNEE, step: STEP }));
  robe.scale.z = 0.8; body.add(robe);
  // belt with a knot and hanging ends
  if (P.belt !== false) {
    const bm = paint(P.belt), by = 1.18, br = R(by) + 0.012;
    const bt = new THREE.Mesh(new THREE.TorusGeometry(br, 0.045, 8, 48), bm); bt.rotation.x = Math.PI / 2; bt.scale.set(1, 0.8, 1.6); bt.position.y = by; body.add(bt);
    const kx = -0.16, kz = Math.sqrt(Math.max(0, br * br - kx * kx)) * 0.8 + 0.03;
    body.add(put(ball(0.075, paint(dark(P.belt, 0.15)), 1, 0.8, 0.7), kx, by - 0.02, kz));
    const bg = put(new THREE.Group(), kx, by - 0.05, kz + 0.01); body.add(bg); trail.belt = bg;   // hanging ends swing from the knot
    for (const [dx, len, rz] of [[-0.03, 0.46, 0.12], [0.05, 0.38, -0.12]]) {
      const e = put(new THREE.Mesh(new THREE.CapsuleGeometry(0.03, len, 4, 8), bm), dx, -0.01 - len / 2, 0); e.rotation.z = rz; bg.add(e);
    }
  }
  // mantle: back panel + a front drape from the left shoulder to the right hip, lined edge (2D outline numbers)
  if (P.mantle) {
    const Rm = (y) => robeR(y) + 0.05, mAmp = (y) => 0.012 + 0.028 * sm((1.9 - y) / 1.8);
    // back panel: the cloth hangs from the shoulders behind, folds deepen toward the hem
    const back = new THREE.Mesh(clothGeo({ rOf: (y) => (y > 1.95 ? 0.41 - 0.4 * (y - 1.95) : Rm(y)), sx: (y) => 1 + 0.1 * sm((y - 1.6) / 0.4), y0: 0.05, y1: 2.15,
      a0: Math.PI * 0.5, a1: Math.PI * 1.5, amp: mAmp, freq: [6, 10], ph: 1.3, rows: 40, cols: 48 }), paint(P.mantle, { side: THREE.DoubleSide, sway: SWAY, knee: KNEE, step: STEP }));
    back.scale.z = 0.82; body.add(back);
    // front drape band from the left shoulder to the right hip (2D outline): folds run along the band, a rolled lining edge
    // on the upper/right edge and a thick lower edge
    const eR = (y) => 0.12 + 0.46 * sm((2.14 - y) / 2.0) - 0.04 * Math.sin(Math.PI * (2.14 - y) / 2.1);   // right/upper edge: -12 → 18 → 58
    const eL = (y) => -0.48 + 0.7 * sm((1.96 - y) / 1.9);                                                // left/lower edge: -50 → -4 → 22
    const rows = 40, cols = 24, pos = [], idx = [], uvs = [], ao = [], edgeR = [], edgeL = [];
    for (let i = 0; i <= rows; i++) {
      const y = 2.14 - (2.1 * i) / rows, r = Rm(y) + 0.01, A = 0.008 + 0.026 * sm(i / rows);
      const a0 = Math.asin(Math.max(-1, Math.min(1, eL(y) / r))), a1 = Math.asin(Math.max(-1, Math.min(1, Math.max(eL(y) + 0.06, eR(y)) / r)));
      const aL = i === 0 ? -Math.PI / 2 : a0;   // the top row wraps over the left shoulder to the back panel
      for (let j = 0; j <= cols; j++) {
        const u = j / cols, a = aL + (a1 - aL) * u, f = Math.sin(u * Math.PI * 3 + i * 0.12), rr = r + A * (f + 1) / 2, sxy = 1 + 0.1 * sm((y - 1.6) / 0.4);
        const yy = i === rows ? y + 0.02 * (f + 1) / 2 : y, p = [Math.sin(a) * rr * sxy, yy, Math.cos(a) * rr * 0.82 + 0.01];
        pos.push(...p); uvs.push(u, i / rows); ao.push(Math.max(0, -f) * Math.min(1, A / 0.025));
        if (j === cols) edgeR.push(new THREE.Vector3(...p)); if (j === 0 && i > 0) edgeL.push(new THREE.Vector3(...p));
      }
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); dg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    dg.setAttribute('aAO', new THREE.Float32BufferAttribute(ao, 1)); dg.setIndex(idx); dg.computeVertexNormals();
    const foldT = canvasTex(256, 512, (c, w, h) => { c.fillStyle = P.mantle; c.fillRect(0, 0, w, h); c.strokeStyle = dark(P.mantle, 0.38); c.globalAlpha = 0.25; c.lineWidth = 5; c.lineCap = 'round';
      for (const x of [0.3, 0.55, 0.78]) { c.beginPath(); c.moveTo(x * w, h * 0.15); c.quadraticCurveTo(x * w - 10, h * 0.6, x * w + 6, h * 0.97); c.stroke(); } });
    body.add(new THREE.Mesh(dg, paint(P.mantle, { map: foldT, side: THREE.DoubleSide, sway: SWAY, knee: KNEE, step: STEP })));
    const tubeM = (pts, r, col) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, r, 8), paint(col, { sway: SWAY, knee: KNEE, step: STEP }));
    body.add(tubeM(edgeR, 0.03, P.lining), tubeM(edgeL, 0.022, dark(P.mantle, 0.1)));
  }
  // neck
  body.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.24, 16), skin), 0, 2.17, 0));
  // neckline trim
  if (!P.plain && !P.veil) { const nt = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 28), paint(P.trim)); nt.rotation.x = Math.PI / 2; nt.position.y = 2.16; nt.scale.y = 0.85; body.add(nt); }

  // arms: two bones (shoulder → elbow → wrist), built as a right arm and mirrored for the left (scale.x = -1).
  // Upper sleeve on the arm; the wide forearm sleeve hangs partly with gravity; a hand with a palm, four two-joint fingers
  // and a thumb, shaped by HANDS (open, relaxed, fist, point, bless, pray, hold). Poses: ARM_POSES (see top of file).
  const arm = (side) => {
    const root = put(new THREE.Group(), side * 0.35, 1.98, 0); root.scale.x = side; body.add(root);
    const sh = new THREE.Group(); sh.rotation.order = 'ZXY'; root.add(sh);
    const cover = P.mantle && side < 0, col = cover ? P.mantle : P.top, cuff = cover ? P.lining : P.trim, cm = paint(col);
    // one soft sleeve from shoulder to wrist (no visible elbow): a tube along a curve through the hidden bones, rebuilt
    // each frame, so a bent arm reads as one rounded bend, like the 2D arm; it flares to a trimmed cuff at the wrist
    sh.add(ball(0.12, cm, 1, 0.85, 1));                                                  // shoulder, blends into the robe
    const el = put(new THREE.Group(), 0, -0.43, 0); sh.add(el);                          // hidden elbow bone
    const hang = new THREE.Group();
    const SEG = 20, RAD = 14, sleeveR = (u) => 0.112 + 0.012 * Math.sin(u * Math.PI) + 0.036 * sm((u - 0.62) / 0.38);
    const sGeo = new THREE.BufferGeometry(), sPos = new Float32Array((SEG + 1) * (RAD + 1) * 3), sIdx = [];
    for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) { const q = i * (RAD + 1) + j, w = q + RAD + 1; sIdx.push(q, w, q + 1, w, w + 1, q + 1); }
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sGeo.setIndex(sIdx);
    const sleeve = new THREE.Mesh(sGeo, paint(col, { side: THREE.DoubleSide })); sleeve.frustumCulled = false; root.add(sleeve);
    const cf = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.06, 0.5, 28, 1, true), paint(cuff, { side: THREE.DoubleSide })); cf.frustumCulled = false; root.add(cf);   // trim band at the sleeve end
    const wr = put(new THREE.Group(), 0, -0.37, 0); wr.rotation.order = 'YXZ'; el.add(wr);
    wr.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.12, 10), skin), 0, 0.02, 0));   // wrist
    // hand (right hand; palm faces -x = the body when hanging; index finger toward +z)
    const hand = put(new THREE.Group(), 0, -0.04, 0); wr.add(hand);
    hand.add(put(ball(1, skin, 0.05, 0.085, 0.078), -0.004, -0.06, 0));               // palm
    const fingers = [0.048, 0.017, -0.015, -0.044].map((z, i) => {
      const len = [0.06, 0.066, 0.06, 0.05][i], r = i === 3 ? 0.018 : 0.021;
      const f0 = put(new THREE.Group(), -0.004, -0.13, z); hand.add(f0);
      f0.add(put(new THREE.Mesh(new THREE.CapsuleGeometry(r, len * 0.55, 4, 8), skin), 0, -len * 0.4, 0));
      const f1 = put(new THREE.Group(), 0, -len * 0.75, 0); f0.add(f1);
      f1.add(put(new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.92, len * 0.4, 4, 8), skin), 0, -len * 0.3, 0));
      return [f0, f1];
    });
    const th = put(new THREE.Group(), -0.03, -0.035, 0.055); hand.add(th);               // thumb root on the palm side, front
    th.add(put(new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.045, 4, 8), skin), 0, -0.035, 0));
    const th1 = put(new THREE.Group(), 0, -0.065, 0); th.add(th1);
    th1.add(put(new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.03, 4, 8), skin), 0, -0.025, 0));
    const prop = put(new THREE.Group(), -0.05, -0.11, 0); hand.add(prop);
    const pv = side > 0 ? P.propR : P.propL, names = new Set((Array.isArray(pv) && Array.isArray(pv[0]) ? pv.map((e) => e[1]) : [pv]).filter((n) => typeof n === 'string'));
    const props = {}; for (const n of names) { props[n] = makeProp(n); prop.add(props[n]); }
    if (pv && typeof pv === 'object' && pv.isObject3D) prop.add(pv);
    const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, -1, 0);
    return { root, sh, el, wr, hand, hang, fingers, th, th1, side, prop, props,
      set(A) {   // A = blended pose { out, fwd, twist, bend, wrist: [flex, dev, twist], hand: { c: [i, m, r, p], t, ts, spread } }
        sh.rotation.set(-A.fwd, -A.twist, A.out); el.rotation.set(-A.bend, 0, 0); wr.rotation.set(-A.wrist[0], A.wrist[2], A.wrist[1]);
        const H = A.hand;
        fingers.forEach(([f0, f1], i) => { f0.rotation.set(0, 0, -H.c[i] * 0.85); f0.rotation.x = (i - 1.5) * -0.08 * H.spread; f1.rotation.z = -H.c[i] * 0.9; });
        th.rotation.set(0.35 + H.ts * 0.5, 0, -0.35 - H.t * 0.9); th1.rotation.z = -H.t * 0.8;
      },
      hangUpdate() {   // rebuild the sleeve along shoulder → elbow → wrist (quadratic curve = a soft, rounded bend)
        root.updateWorldMatrix(true, true);
        const S = new THREE.Vector3(0, 0.02, 0), E = el.getWorldPosition(new THREE.Vector3()), W = wr.getWorldPosition(new THREE.Vector3());
        root.worldToLocal(E); root.worldToLocal(W); W.lerp(E, 0.06);                         // stop just short of the wrist
        const curve = new THREE.QuadraticBezierCurve3(S, E, W), up = new THREE.Vector3(0, 0, 1), nrm = new THREE.Vector3(), bin = new THREE.Vector3(), T = new THREE.Vector3();
        let k = 0;
        for (let i = 0; i <= SEG; i++) {
          const u = i / SEG, c = curve.getPoint(u); curve.getTangent(u, T);
          nrm.crossVectors(up, T); if (nrm.lengthSq() < 1e-6) nrm.set(1, 0, 0); nrm.normalize(); bin.crossVectors(T, nrm).normalize(); up.copy(bin);   // parallel transport
          const r = sleeveR(u);
          for (let j = 0; j <= RAD; j++) { const a = (j / RAD) * Math.PI * 2, cx = Math.cos(a) * r, cy = Math.sin(a) * r;
            sPos[k++] = c.x + nrm.x * cx + bin.x * cy; sPos[k++] = c.y + nrm.y * cx + bin.y * cy; sPos[k++] = c.z + nrm.z * cx + bin.z * cy; }
        }
        sGeo.attributes.position.needsUpdate = true; sGeo.computeVertexNormals();
        cf.position.copy(curve.getPoint(0.985)); cf.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangent(1)); cf.scale.set(sleeveR(1), 0.11, sleeveR(1));
      } };
  };
  const armL = arm(-1), armR = arm(1);

  // head
  const head = put(new THREE.Group(), 0, 2.52, 0); body.add(head);
  head.add(ball(0.4, skin, 1, 1, 0.96, 48));
  if (!P.veil) for (const s of [-1, 1]) head.add(put(ball(1, skin, 0.07, 0.1, 0.06), s * 0.395, -0.01, 0.03));
  // hair and beards are solid MASSES grown out of the head (hairMass): every point of a sphere around the head centre
  // is pushed out by a thickness that follows the 2D hd() outline (front view, blurred so the mass rounds off and meets
  // the scalp at its edge instead of floating) and a height band on the back. Strand grooves give the surface relief.
  const HSH = dark(P.hair, 0.32), HHI = light(P.hair, 0.4);
  const groove = (k, a) => (p) => a * Math.sin(Math.atan2(p.x, p.z) * k + p.y * 5);   // hair grooves running front → back
  if (P.hs === 'short' || P.hs === 'tonsure') head.add(hairMass(P.hair, { back: [-0.3, 9], crown: P.hs === 'tonsure' ? 0.2 : 0,
    thick: (fw) => 0.05 + 0.015 * (1 - fw), lump: groove(22, 0.006), draw: (c) => {
      fillP(c, 'M-42 -250 Q-46 -298 0 -297 Q46 -298 42 -250 Q38 -270 22 -276 Q14 -266 6 -276 Q-6 -266 -16 -277 Q-34 -272 -42 -250Z', P.hair);
      strokeP(c, 'M-30 -282 Q-18 -292 -4 -290 M4 -291 Q18 -292 30 -280 M-38 -262 Q-34 -276 -24 -282', HSH, 2, 0.6);
      if (P.hs !== 'tonsure') strokeP(c, 'M-20 -288 Q-8 -294 6 -292', HHI, 3, 0.5);
    } }).mesh);
  if (P.hs === 'curly') {
    const C = [[-34, -270], [-24, -284], [-10, -292], [6, -293], [20, -288], [32, -276], [38, -260], [-40, -256]];
    const hm = hairMass(P.hair, { back: [-0.3, 9], thick: () => 0.045, lump: (p) => 0.012 * Math.sin(Math.atan2(p.x, p.z) * 14) * Math.sin(p.y * 22), draw: (c) => {
      fillP(c, 'M-42 -252 Q-44 -296 0 -296 Q44 -296 42 -252 Q36 -270 18 -272 Q0 -266 -18 -272 Q-36 -270 -42 -252Z', P.hair);
      C.forEach(([x, y], k) => fillP(c, `M${x + 11 + (k % 3)} ${y} A${11 + (k % 3)} ${11 + (k % 3)} 0 1 0 ${x - 11 - (k % 3)} ${y} A${11 + (k % 3)} ${11 + (k % 3)} 0 1 0 ${x + 11 + (k % 3)} ${y}Z`, P.hair));
      strokeP(c, 'M-30 -276 q4 -6 10 -4 M-6 -288 q4 -6 10 -4 M18 -284 q4 -6 10 -4 M30 -266 q4 -6 8 -2', HHI, 2, 0.6);
    } });
    head.add(hm.mesh);
    const curl = paint(P.hair, { rimAmt: 0.5 });   // curls as bumps sitting ON the mass (2D circle centres, half sunk in)
    C.forEach(([x, y], k) => { const d = new THREE.Vector3(x / 100, -(y + 252) / 100, 0.25).normalize(), r = (10 + (k % 3)) / 100;
      head.add(put(ball(r, curl), ...d.multiplyScalar(hm.R(d) - r * 0.35).toArray())); });
    for (let k = 0; k < 14; k++) { const a = Math.PI * 0.5 + k * 0.215, y = 0.3 - (k % 3) * 0.2;
      const d = new THREE.Vector3(Math.sin(a), y, Math.cos(a)).normalize(); head.add(put(ball(0.1, curl), ...d.multiplyScalar(hm.R(d) - 0.04).toArray())); }
  }
  if (P.hs === 'long' || P.hs === 'wild') {
    const w = P.hs === 'wild';
    head.add(hairMass(P.hair, { back: [-0.9, 9], thick: (fw, p) => 0.055 + (w ? 0.03 : 0) + 0.12 * Math.max(0, -p.y - 0.1) * (1 - fw), lump: groove(18, w ? 0.014 : 0.008), draw: (c) => {
      fillP(c, `M-44 -246 Q-48 ${w ? -310 : -300} 0 ${w ? -304 : -298} Q48 ${w ? -310 : -300} 44 -246 Q44 -214 ${w ? 52 : 46} -186 Q34 -184 32 -200 L34 -258 Q22 -276 4 -272 Q-2 -262 -8 -272 Q-24 -276 -34 -258 L-32 -200 Q-34 -184 ${w ? -52 : -46} -186 Q-44 -214 -44 -246Z`, P.hair);
      strokeP(c, 'M-6 -294 Q-22 -288 -34 -264 M4 -294 Q22 -288 34 -264 M-38 -240 Q-40 -214 -42 -196 M38 -240 Q40 -214 42 -196', HSH, 2.2, 0.65);
      strokeP(c, 'M-12 -290 Q-26 -282 -32 -268 M14 -290 Q26 -282 32 -268', HHI, 2, 0.55);
    } }).mesh);
    const hm = paint(P.hair);   // hair falling down the back and two locks in front of the shoulders
    const hairG = new THREE.Group(); head.add(hairG); trail.head.push(hairG);
    hairG.add(curtain([[0.44, -0.05], [0.47, -0.35], [0.5, -0.66]], 1.5, 0.95, paint(P.hair, { side: THREE.DoubleSide })));
    for (const s of [-1, 1]) { const lock = put(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 6, 12), hm), s * 0.39, -0.4, 0.04); lock.scale.z = 0.7; lock.rotation.z = s * 0.08; hairG.add(lock); }
  }
  if (P.hs === 'old') {   // bald crown; a white mass behind the head and the ears, wider than the head (2D ±58), tufts over the ears
    head.add(hairMass(P.hair, { back: [-0.62, 0.15], thick: (fw, p) => 0.06 + (1 - fw) * (0.1 + 0.3 * Math.max(0, -p.y)) * (1 - 0.75 * sstep(-0.1, 0.16, p.y)), lump: groove(16, 0.012), draw: (c) => {
      fillP(c, 'M-43 -256 Q-50 -280 -32 -288 Q-36 -274 -28 -262 Q-34 -254 -43 -256Z M43 -256 Q50 -280 32 -288 Q36 -274 28 -262 Q34 -254 43 -256Z', P.hair);
    } }).mesh);
    head.add(put(ball(1, paint(P.hair), 0.17, 0.035, 0.08), 0, 0.41, 0.07));   // the wisp on the crown
  }
  // beard: a mass on the jaw; under the head it grows on a chin volume, so the tuft hangs below the chin as in 2D
  let beardR = null;
  if (P.beard && P.bs) {
    const len = P.bs === 'long' ? -174 : P.bs === 'full' ? -194 : -204, sx = f((P.bs === 'long' ? 20 : P.bs === 'full' ? 24 : 27) * 0.6);
    const ry = (-(len + 252) / 100) * -1 - 0.26 - 0.05, chin = chinBase([0, -0.26, 0.1], [0.3, ry, 0.27]);
    const out = `M-40 -262 Q-45 -238 -38 -224 Q-32 ${len - 2} -${sx} ${len - 6} Q0 ${len + 10} ${sx} ${len - 6} Q32 ${len - 2} 38 -224 Q45 -238 40 -262`;
    const B = P.beard, bm = hairMass(B, { back: [9, 9], base: chin, thick: () => 0.05, lump: (p) => 0.007 * Math.sin(p.x * 48), zf: [-0.2, -0.05], draw: (c) => {
      fillP(c, `${out} L35 -260 Q34 -242 24 -235 Q12 -231 0 -233 Q-12 -231 -24 -235 Q-34 -242 -35 -260Z`, B);
      c.globalAlpha = 0.45; fillP(c, 'M-40 -262 Q-45 -238 -38 -224 Q-34 -210 -26 -206 Q-30 -224 -35 -260Z', light(B, 0.22));
      fillP(c, `M38 -224 Q32 ${len - 2} ${sx} ${len - 6} Q8 ${len + 3} 0 ${len + 2} Q16 ${len - 6} 26 -222Z`, dark(B, 0.3)); c.globalAlpha = 1;
      strokeP(c, `M-30 -234 Q-26 ${len + 10} -14 ${len - 10} M-12 -218 Q-8 ${len + 4} -5 ${len - 4} M12 -218 Q8 ${len + 4} 5 ${len - 4} M30 -234 Q26 ${len + 10} 14 ${len - 10}`, dark(B, 0.34), 1.8, 0.55);
      strokeP(c, 'M-36 -246 Q-36 -230 -28 -212', light(B, 0.5), 2, 0.5);
    } });
    head.add(bm.mesh); beardR = bm.R;
  }
  // veils: hair under the hood (veilHair), the hood (2D hood outline + the drape beside the face, face opening cut out),
  // a drape down the back that leaves the face and cheeks free, and the wimple band + throat cloth for nuns
  if (P.veil) {
    const vh = P.wimple || !P.veilHair ? null : P.veilHair === true ? 'parted' : P.veilHair;
    const VH = {
      parted: 'M-48 -256 Q-50 -304 0 -307 Q50 -304 48 -256 Q47 -232 42 -212 Q36 -216 37 -236 Q36 -262 22 -274 Q10 -278 2 -273 L0 -269 L-2 -273 Q-10 -278 -22 -274 Q-36 -262 -37 -236 Q-36 -216 -42 -212 Q-47 -232 -48 -256Z',
      covered: 'M-48 -256 Q-50 -298 0 -300 Q50 -298 48 -256 Q46 -244 42 -236 Q38 -258 24 -276 Q10 -284 2 -281 L0 -278 L-2 -281 Q-10 -284 -24 -276 Q-38 -258 -42 -236 Q-46 -244 -48 -256Z',
      long: 'M-49 -262 Q-52 -312 0 -316 Q52 -312 49 -262 Q52 -214 50 -176 Q42 -168 34 -176 Q38 -214 37 -240 Q36 -262 22 -274 Q10 -278 2 -273 L0 -269 L-2 -273 Q-10 -278 -22 -274 Q-36 -262 -37 -240 Q-38 -214 -34 -176 Q-42 -168 -50 -176 Q-52 -214 -49 -262Z',
    };
    if (VH[vh]) head.add(hairMass(P.hair, { back: [-9, 9], thick: () => 0.035, lump: groove(20, 0.005), draw: (c) => {
      fillP(c, VH[vh], P.hair);
      strokeP(c, 'M-3 -300 Q-14 -290 -26 -276 Q-36 -262 -40 -232 M3 -300 Q14 -290 26 -276 Q36 -262 40 -232', HSH, 2, 0.55);
      strokeP(c, 'M-8 -298 Q-22 -288 -30 -272 M8 -298 Q22 -288 30 -272', HHI, 2, 0.5);
    } }).mesh);
    if (vh === 'long') for (const s of [-1, 1]) head.add(put(ball(1, paint(P.hair), 0.07, 0.26, 0.09), s * 0.44, -0.5, 0.1));
    // hood outline and its inner (face-opening) edge per style, from hd()
    const IN = { hidden: [50, -282, -288], covered: [48, -290, -293], long: [45, -310, -315] }[vh] || [46, -302, -306];
    const HOOD = vh === 'hidden' ? 'M-52 -248 Q-55 -320 0 -320 Q55 -320 52 -248 Q50 -282 0 -288 Q-50 -282 -52 -248Z'
      : vh === 'covered' ? 'M-52 -252 Q-55 -320 0 -320 Q55 -320 52 -252 Q48 -290 0 -293 Q-48 -290 -52 -252Z'
      : vh === 'long' ? 'M-50 -262 Q-53 -326 0 -327 Q53 -326 50 -262 Q45 -310 0 -315 Q-45 -310 -50 -262Z'
      : 'M-51 -256 Q-54 -320 0 -320 Q54 -320 51 -256 Q46 -302 0 -306 Q-46 -302 -51 -256Z';
    const ox = P.wimple ? 44 : vh === 'long' ? 50 : 47;   // half-width of the face opening below the band
    const hoodFold = (v) => 0.022 * Math.sin(Math.atan2(v.x, v.z) * 8 + 0.6) * sstep(0.45, -0.25, v.y) + 0.02 * sstep(0.2, 0.6, v.y);
    const hood = shell(0.5, [1.09, 1.18, 1.07], 0.08, P.veil, { back: [-9, 9], zf: [0.12, 0.2], fold: hoodFold, draw: (c) => {
      fillP(c, HOOD, P.veil);
      fillP(c, 'M-53 -276 Q-74 -200 -70 -130 L70 -130 Q74 -200 53 -276Z', P.veil);   // the veil beside the face
      c.globalCompositeOperation = 'destination-out';
      fillP(c, `M${-ox} -120 L${-ox} -256 Q${-IN[0]} ${IN[1]} 0 ${IN[2]} Q${IN[0]} ${IN[1]} ${ox} -256 L${ox} -120Z`, '#000');
      c.globalCompositeOperation = 'source-over';
      strokeP(c, 'M-40 -296 Q-20 -314 6 -314', light(P.veil, 0.35), 3, 0.5);
      strokeP(c, 'M48 -262 Q48 -296 30 -310', dark(P.veil, 0.3), 2.4, 0.5);
      if (vh === 'hidden') strokeP(c, 'M-49 -250 Q-47 -280 0 -285 Q47 -280 49 -250', P.undercloth || '#fbf8f0', 5, 0.95);
    } });
    head.add(hood);
    const foldT = canvasTex(512, 256, (c, w, h) => { c.fillStyle = P.veil; c.fillRect(0, 0, w, h);   // soft folds down the back
      for (let k = 0; k < 9; k++) { const x = (k + 0.5) * w / 9, gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
        c.save(); c.globalAlpha = 0.5; c.strokeStyle = dark(P.veil, 0.3); c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, h * 0.25); c.quadraticCurveTo(x + 6, h * 0.6, x - 4, h); c.stroke();
        c.strokeStyle = light(P.veil, 0.3); c.lineWidth = 6; c.globalAlpha = 0.35; c.beginPath(); c.moveTo(x + 16, h * 0.35); c.quadraticCurveTo(x + 22, h * 0.65, x + 14, h); c.stroke(); c.restore(); } });
    const vm = paint(P.veil, { side: THREE.DoubleSide, map: foldT });
    // drape: from under the hood to the upper back (2D: ±52 at the head → ±62 at y -112); the front gap is wide at the
    // face (cheeks stay free) and narrows over the shoulders
    const dPts = [[0.53, 0.05], [0.56, -0.35], [0.6, -0.8], [0.66, -1.4]], dGap = (y) => 1.25 - 0.45 * sm(-y / 0.9);
    const dFold = (a, y) => 0.035 * sm(-y / 1.3) * Math.sin(a * 9 + 0.4) + 0.012 * sm(-y / 0.6);
    const drapeG = new THREE.Group(); head.add(drapeG); trail.head.push(drapeG);
    drapeG.add(curtain(dPts, dGap, 0.86, vm, 64, dFold));
    // rolled cloth edge (hem) around the face opening and down both front edges of the drape: gives the veil its thickness
    const dR = (y) => { const k = Math.min(dPts.length - 2, dPts.findIndex((q, n) => n > 0 && y >= q[1]) - 1 < 0 ? dPts.length - 2 : dPts.findIndex((q, n) => n > 0 && y >= q[1]) - 1);
      const [r0, y0] = dPts[k], [r1, y1] = dPts[k + 1]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); };
    const ray = new THREE.Raycaster(), hoodZ = (x, y) => { ray.set(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1)); const h = ray.intersectObject(hood)[0]; return h ? h.point.z : -9; };
    const edge = (s, y) => { const a = s > 0 ? dGap(y) : Math.PI * 2 - dGap(y), r = dR(y) + dFold(a, y); const x = Math.sin(a) * r, z = Math.cos(a) * r * 0.86;
      return new THREE.Vector3(x, y, Math.max(z, hoodZ(x, y) + 0.012)); };
    const rimL = [], rimPts = [edge(-1, -0.04)], rimR = [];
    for (let k = 0; k <= 14; k++) rimL.push(edge(-1, -1.38 + (1.38 - 0.04) * (k / 14)));
    const q = (t, a, b, c) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c, oxL = ox / 100, yE = (-256 + 252) / -100;
    for (let k = 1; k < 24; k++) { const t = k / 24, half = t < 0.5, u = half ? t * 2 : t * 2 - 1;
      const x = half ? q(u, -oxL, -IN[0] / 100, 0) : q(u, 0, IN[0] / 100, oxL), y = half ? q(u, yE, -(IN[1] + 252) / 100, -(IN[2] + 252) / 100) : q(u, -(IN[2] + 252) / 100, -(IN[1] + 252) / 100, yE);
      const z = hoodZ(x, y); if (z > -9) rimPts.push(new THREE.Vector3(x, y, z + 0.006)); }
    rimPts.push(edge(1, -0.04));
    for (let k = 14; k >= 0; k--) rimR.push(edge(1, -1.38 + (1.38 - 0.04) * (k / 14)));
    const rimM = paint(light(P.veil, 0.06)), tube = (pts, n) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.026, 10), rimM);
    head.add(tube(rimPts, 90));                                   // the hood edge stays with the head
    drapeG.add(tube(rimL, 60), tube(rimR, 60));                   // the drape edges trail with the drape
    for (const s2 of [-1, 1]) head.add(put(ball(0.03, rimM), ...edge(s2, -0.04).toArray()));   // joint
    if (P.wimple) {
      const wm = paint(P.wimple);
      head.add(shell(0.43, [1.02, 1.06, 0.99], 0, P.wimple, { back: [-9, 9], zf: [0.1, 0.18], draw: (c) => {
        fillP(c, 'M-70 -340 L70 -340 L70 -140 L-70 -140Z', P.wimple);   // wraps the whole head except the face oval
        c.globalCompositeOperation = 'destination-out';
        fillP(c, 'M-32 -226 Q-40 -291 0 -294 Q40 -291 32 -226 Q20 -207 0 -205 Q-20 -207 -32 -226Z', '#000');
        c.globalCompositeOperation = 'source-over';
        strokeP(c, 'M-35 -230 Q-42 -290 0 -294', dark(P.wimple, 0.12), 2, 0.6);
        if (P.ruche) strokeP(c, 'M-38 -224 Q-47 -297 0 -301 Q47 -297 38 -224', dark(P.wimple, 0.2), 12, 0.7, [1.6, 5]);
      } }));
      head.add(put(lathe([[0.001, -0.3], [0.3, -0.3], [0.36, -0.46], [0.46, -0.64], [0.001, -0.68]], wm, 40)));   // throat cloth
    }
  }
  if (P.ruff) head.add(makeHat('ruff', P));   // opt-in (2026-11-30): Elizabethan ruff, worn with any hat
  const hats = {}; for (const n of new Set((Array.isArray(P.hat) && Array.isArray(P.hat[0]) ? P.hat.map((e) => e[1]) : [P.hat]).filter((x) => typeof x === 'string'))) { hats[n] = makeHat(n, P); head.add(hats[n]); }
  // face textures: brows, nose, mouth per mood (+ talk); the eyes are their own layer, redrawn when gaze/blink/mood change
  const TEX = {}, MOUTH = {};
  await Promise.all(MOODS.flatMap((m) => [
    svgTex(faceSVG(P, m, { noEyes: true, noMouth: true })).then((t) => (TEX[m] = t)),
    svgImg(faceSVG(P, m, { noEyes: true, onlyMouth: true })).then((im) => (MOUTH[m] = im)),
  ]));
  const faceR = beardR ? (d) => Math.max(0.405, beardR(d) + 0.006) : 0.405;
  const face = faceShell(faceR, TEX.happy); head.add(face);
  const eyeTex = canvasTex(512, 512, () => {}), eyeCtx = eyeTex.image.getContext('2d');
  const eyes = faceShell(faceR, eyeTex); eyes.renderOrder = 3; head.add(eyes);
  let eyeKey = '';
  // halo: billboard behind the head
  let halo = null;
  if (P.halo !== undefined && P.halo !== false && P.halo !== null) { halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), transparent: true, depthWrite: false })); halo.scale.setScalar(3.0 * 0.9); g.add(halo); }

  g.scale.setScalar(P.s);
  g.position.set(P.pos[0], 0, P.pos[1]);
  const ph = (P.ph ?? 0.37) * 6.283, BLINKS = blinkTimes(Math.round((P.ph ?? 0.37) * 1000) + 7);
  // legacy hd() arm angles → poses
  const legacy = (deg, fx) => (t) => ({ ...ARM_POSES.rest, out: sched(deg, t) * Math.PI / 180, fwd: -sched(fx ?? 0, t), hand: 'relaxed' });
  const armSched = (side) => P[side < 0 ? 'poseL' : 'poseR'] ?? P.pose ?? null;
  const tmp = new THREE.Vector3(), hw = new THREE.Vector3(), hq = new THREE.Quaternion();
  // gaze: angles (yaw, pitch) from the head to a target, in the character's own frame
  const aim = (tg, cam) => {
    if (!tg || tg === 'ahead') return [0, 0];
    if (tg === 'cam') { if (!cam) return [0, 0]; tmp.copy(cam.position); }
    else if (Array.isArray(tg)) { if (typeof tg[0] === 'number' && tg.length === 2) return tg; tmp.set(...tg); }   // [yaw, pitch] or world [x, y, z]
    else if (tg.headWorld) tg.headWorld(tmp); else tmp.copy(tg);
    g.updateWorldMatrix(true, false); g.worldToLocal(tmp); tmp.y -= 2.52 + body.position.y;
    return [Math.atan2(tmp.x, tmp.z), Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z))];
  };
  // timing: energy (elder slower, children quicker), look (eyes first, head follows with a small overshoot), lean,
  // weight shifts and the settle after each pose change — all pure functions of time
  const energy = P.energy ?? (P.age === 'old' ? 0.75 : P.kid || P.s < 0.8 ? 1.3 : 1);
  const lookList = () => (Array.isArray(P.look) && Array.isArray(P.look[0]) ? P.look : [[0, P.look || 'cam']]);
  const lookAt = (tt, cam) => {
    const L = lookList(); let i = 0; while (i + 1 < L.length && tt >= L[i + 1][0]) i++;
    const a1 = aim(L[i][1], cam), a0 = i ? aim(L[i - 1][1], cam) : a1, dt = tt - L[i][0], E = energy;
    const ue = sm(dt / (0.06 / E)), uh = backIO(0.5 + 0.5 * Math.min(1, Math.max(0, (dt - 0.08 / E) / (0.5 / E))), 0.35);
    return { eyeY: lerpN(a0[0], a1[0], ue), eyeP: lerpN(a0[1], a1[1], ue),
      hy: Math.max(-0.9, Math.min(0.9, lerpN(a0[0], a1[0], uh) * 0.6)), hp: Math.max(-0.35, Math.min(0.4, lerpN(a0[1], a1[1], uh) * 0.5)) };
  };
  const turnBlinks = (cam) => { const L = lookList(); return L.filter((e, k) => k && Math.abs(aim(L[k][1], cam)[0] - aim(L[k - 1][1], cam)[0]) > 0.35).map(([s]) => s + 0.02); };
  const leanList = (sd) => { const s = armSched(sd); return Array.isArray(s) ? s.map(([a, v]) => [a, POSE_LEAN[v] ?? 0]) : [[0, POSE_LEAN[s] ?? 0]]; };
  const moodLean = () => (Array.isArray(P.mood) ? P.mood.map(([a, v]) => [a, MOOD_LEAN[v] ?? 0]) : [[0, MOOD_LEAN[P.mood] ?? 0]]);
  const leanAt = (tt) => (numSched(leanList(-1), tt, 0.5 / energy) + numSched(leanList(1), tt, 0.5 / energy)) / 2 + numSched(moodLean(), tt, 0.6);
  const SH = (() => { const r = rng(Math.round((P.ph ?? 0.37) * 977) + 3), out = [[0, 0]]; let t = 1 + r() * 3, sgn = r() < 0.5 ? -1 : 1;
    while (t < 600) { out.push([t, sgn * (0.4 + 0.6 * r())]); sgn = -sgn; t += (3.5 + r() * 3.5) / energy; } return out; })();
  const shiftAt = (tt) => numSched(SH, tt, 0.9);
  // kneel: P.kneel = [[t, 0|1], …] (or true); down in ~0.7 s with a small wind-up and a settle on landing
  const kneelList = () => (Array.isArray(P.kneel) ? P.kneel : [[0, P.kneel ? 1 : 0]]);
  const kneelAt = (tt) => { const L = kneelList(); let i = 0; while (i + 1 < L.length && tt >= L[i + 1][0]) i++;
    const a = i ? +L[i - 1][1] : +L[i][1], b2 = +L[i][1]; return a + (b2 - a) * backIO((tt - L[i][0]) / (0.75 / energy), 0.25); };
  // walk: P.walk = [[t0, t1, [x, z], [x, z]], …] in the parent's coordinates; eases in and out, turns to face the way it
  // goes (and back after), strides by distance (0.36 per step at s = 1), bobs twice per stride, sways, swings the arms
  const walkAt = (tt) => {
    const W = P.walk || []; let pos = null, amt = 0, dir = null, dist = 0;
    for (const [t0, t1, a, b2] of W) {
      const len = Math.hypot(b2[0] - a[0], b2[1] - a[1]), dur = t1 - t0;
      if (tt >= t0) { const u = Math.min(1, (tt - t0) / dur), e = u * u * (3 - 2 * u) * 0.5 + u * 0.5;   // gentle ease at both ends
        pos = [a[0] + (b2[0] - a[0]) * e, a[1] + (b2[1] - a[1]) * e]; dist += len * e; dir = Math.atan2(b2[0] - a[0], b2[1] - a[1]);
        amt = Math.max(amt, sm((tt - t0) / 0.25) * (1 - sm((tt - t1 + 0.15) / 0.3))); }
      else break;
    }
    return { pos, amt, dir, dist };
  };
  const turnW = (tt) => (P.walk || []).reduce((w, [t0, t1]) => Math.max(w, sm((tt - t0 + 0.2) / 0.3) * (1 - sm((tt - t1 - 0.1) / 0.45))), 0);
  const changes = () => [-1, 1].flatMap((sd) => { const s = armSched(sd); return Array.isArray(s) ? s.slice(1).map(([a]) => a) : []; })
    .concat(kneelList().slice(1).map(([a]) => a + 0.45 / energy));
  const settleAt = (tt) => changes().reduce((acc, tc) => { const d = tt - tc - 0.3 / energy; return d > 0 && d < 1.2 ? acc + 0.012 * Math.exp(-6 * d) * Math.sin(10 * d * energy) : acc; }, 0);
  // mouth: P.talk = [[from, to], …] (this character's own voiced lines), P.voice = { open, shape, fps, at } from
  // voice_env.py (at = timeline time of the clip start). Lips lead the sound by ~1 frame. Without an envelope: a
  // syllable pattern (irregular, 3.5–6 per second) so it still never flaps on a fixed beat.
  const SY = (() => { const r = rng(Math.round((P.ph ?? 0.37) * 571) + 11), out = []; let t = 0; while (t < 600) { const d = 0.16 + r() * 0.13; out.push([t, d, 0.45 + r() * 0.55, 'eao'[Math.floor(r() * 3)]]); t += d + (r() < 0.2 ? 0.12 : 0.02); } return out; })();
  const mouthAt = (tt) => {
    if (!Array.isArray(P.talk) || !P.talk.some(([a, b2]) => tt >= a && tt < b2)) return { open: 0, shape: '-' };
    const V = P.voice;
    if (V && V.open) { const f = (tt + 0.035 - (V.at || 0)) * V.fps, i = Math.floor(f), u = f - i;
      if (i < 0 || i >= V.open.length) return { open: 0, shape: '-' };
      const o = V.open[i] * (1 - u) + (V.open[i + 1] ?? 0) * u, sh = V.shape[Math.min(V.shape.length - 1, Math.round(f))]; return { open: o, shape: sh === '-' ? 'a' : sh }; }
    let lo = 0, hi = SY.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SY[m][0] <= tt) lo = m; else hi = m - 1; }
    const [s0, d, amp, sh] = SY[lo], u = (tt - s0) / d; return { open: u < 1 ? amp * Math.sin(Math.PI * Math.min(1, u)) : 0, shape: sh };
  };
  const self = { group: g, head, P, MOODS, arms: { L: armL, R: armR }, setMood(m) { P.mood = m; },
    headWorld(v) { return head.getWorldPosition(v); },
    update(t, cam) {
      const E = energy, mood = sched(P.mood || 'happy', t) || 'happy';
      face.material.map = TEX[mood] || TEX.happy;
      const M = mouthAt(t);
      // look: eyes first, head after (see lookAt)
      const Lk = lookAt(t, cam), b = blinkAmt(BLINKS, t, turnBlinks(cam));
      const gx = (Lk.eyeY - Lk.hy) * 5.5, gy = -(Lk.eyeP - Lk.hp) * 5;
      const key = `${mood}|${Math.round(gx * 6)}|${Math.round(gy * 6)}|${Math.round(b * 10)}|${Math.round(M.open * 12)}|${M.shape}`;
      if (key !== eyeKey) { eyeKey = key; drawEyes(eyeCtx, P, mood, gx, gy, b); drawMouth(eyeCtx, mood, M.open, M.shape, MOUTH[mood]); eyeTex.needsUpdate = true; }
      // body: the torso leads the arms (lean from the pose, evaluated a little ahead), a weight shift every few seconds,
      // breathing, and a small dip that settles after each pose change
      const lean = leanAt(t + 0.04 / E), ws = shiftAt(t), dip = settleAt(t);
      body.rotation.set(lean, 0, ws * 0.018);
      const kn = kneelAt(t), Wk = walkAt(t), stride = 0.36, phase = Wk.amt > 0 || Wk.dist > 0 ? (Wk.dist / Math.max(1e-6, g.scale.x)) / stride * Math.PI : 0;
      const stepS = Math.sin(phase) * Wk.amt, bob = Wk.amt * 0.035 * Math.abs(Math.sin(phase));
      KNEE.value.x = kn; STEP.value.set(Math.sin(phase), Wk.amt * (1 - kn), 0);
      body.position.set(ws * 0.012 + Wk.amt * 0.012 * Math.sin(phase), 0.007 * Math.sin(t * 1.6 / Math.max(0.7, E) + ph) - dip - kn * KNEE.value.z + bob, 0);
      feet.forEach((ft, i) => { const sd = i ? 1 : -1, lead = sd < 0 ? stepS : -stepS;
        ft.position.set(sd * 0.17, Wk.amt * 0.05 * Math.max(0, Math.cos(phase) * sd * Math.sign(Math.sin(phase) || 1)), 0.36 + 0.13 * lead);
        ft.scale.setScalar(Math.max(0.001, 1 - sm((kn - 0.2) / 0.4))); });
      const emph = [0.05, 0.1, 0.15, 0.2].reduce((a, d) => a + mouthAt(t - d).open, 0) / 4;   // speech beat → small nods
      head.rotation.set(-Lk.hp + 0.012 * Math.sin(t * 0.8 + ph) - lean * 0.5 + emph * 0.045, Lk.hy + 0.02 * Math.sin(t * 0.55 + ph), 0.012 * Math.sin(t * 0.9 + ph) - ws * 0.02);
      // arms: successive breaking — upper arm first, elbow, wrist and hand each a few frames later; every change winds
      // up, overshoots and settles (energy scales speed and size)
      for (const A of [armL, armR]) {
        const s = armSched(A.side);
        if (!s) { A.set(poseVal(legacy(A.side < 0 ? P.armL ?? 8 : P.armR ?? 8, A.side < 0 ? P.armLx : P.armRx)(t))); continue; }
        const d = 1 / E, p0 = poseMotion(s, t, E), p1 = poseMotion(s, t - 0.05 * d, E), p2 = poseMotion(s, t - 0.09 * d, E), p3 = poseMotion(s, t - 0.13 * d, E);
        const swing = 0.32 * stepS * A.side;   // arms swing against the legs
        A.set({ out: p0.out, fwd: p0.fwd + swing, twist: p0.twist, bend: p1.bend, wrist: p2.wrist, hand: p3.hand });
      }
      const baseYaw = (P.baseYaw ?? 0) + sched(P.face ?? 0, t), tw = turnW(t);
      let travel = Wk.dir ?? baseYaw; while (travel - baseYaw > Math.PI) travel -= 2 * Math.PI; while (travel - baseYaw < -Math.PI) travel += 2 * Math.PI;
      g.rotation.y = baseYaw + (travel - baseYaw) * tw;
      if (Wk.pos) g.position.set(Wk.pos[0], g.position.y, Wk.pos[1]);
      // follow-through: cloth and hair hanging from the head trail the head's turns and nods; belt ends trail the body
      const yawOff = lagOffset((u) => lookAt(u, cam).hy + sched(P.face ?? 0, u), t, { freq: 1.6, damp: 0.32 });
      const nodOff = lagOffset((u) => -lookAt(u, cam).hp - leanAt(u + 0.04 / E) * 0.5, t, { freq: 1.8, damp: 0.3 });
      for (const o of trail.head) { o.rotation.y = yawOff * 0.55; o.rotation.x = nodOff * 0.6; }
      if (trail.belt) {
        const sw = lagOffset((u) => shiftAt(u) * 0.018 + sched(P.face ?? 0, u) * 0.3, t, { freq: 2.4, damp: 0.25 });
        const fb = lagOffset((u) => leanAt(u + 0.04 / E) - settleAt(u) * 3, t, { freq: 2.6, damp: 0.25 });
        trail.belt.rotation.set(fb * 2.5, 0, sw * 3);
      }
      // robe and mantle hems trail the weight shifts, leans and settles (cloth stays behind, then swings past and settles)
      SWAY.value.x = 4 * lagOffset((u) => shiftAt(u) * 0.012 + sched(P.face ?? 0, u) * 0.05, t, { freq: 1.5, damp: 0.3 });
      SWAY.value.y = 3 * lagOffset((u) => leanAt(u + 0.04 / E) * 0.4 - settleAt(u) * 2, t, { freq: 1.7, damp: 0.3 });
      g.updateWorldMatrix(true, true);
      armL.hangUpdate(); armR.hangUpdate();
      g.visible = !P.show || !!schedVal(P.show, t);
      if (halo) { const ht = schedVal(P.halo, t); halo.material.opacity = typeof ht === 'number' ? sm((t - ht) / 1.2) : ht ? 1 : 0; }
      const hatNow = schedVal(P.hat, t); for (const n in hats) hats[n].visible = n === hatNow;
      for (const A of [armL, armR]) {
        const now = schedVal(A.side > 0 ? P.propR : P.propL, t);
        for (const n in A.props) { const pr = A.props[n]; pr.visible = n === now;
          if (pr.visible && pr.userData.upright) { A.prop.updateWorldMatrix(true, false); const q = new THREE.Quaternion(); A.prop.getWorldQuaternion(q); g.getWorldQuaternion(hq); pr.quaternion.copy(q.invert().multiply(hq)); } }
      }
      if (halo && cam) {   // behind the head, away from the camera
        head.getWorldPosition(hw);
        const dir = hw.clone().sub(cam.position).normalize();
        halo.position.copy(g.worldToLocal(hw.add(dir.multiplyScalar(0.35 * P.s)))).add(new THREE.Vector3(0, -0.04, 0));
      }
    } };
  return self;
}
