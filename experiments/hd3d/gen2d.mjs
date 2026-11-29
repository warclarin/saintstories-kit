// Renders 2D hd() reference SVGs for the 3D character design page (experiments/hd3d/index.html).
import fs from 'fs';
import { hd } from '../../hd.mjs';
export const CAST = {
  apostle: { top: '#4f7f5c', mantle: '#b0463c', hair: '#4a3424', age: 'mid', halo: true },
  elder:   { top: '#6b5a8a', mantle: '#d9b45a', hair: '#e8e2d6', age: 'old', halo: true },
  nun:     { top: '#2b2a33', veil: '#2b2a33', wimple: '#f6f0e2', plain: true, belt: false, beard: null, age: 'young', skin: '#e8bc98' },
  mary:    { top: '#f1e6d2', mantle: '#3d6fb0', veil: '#3d6fb0', veilHair: 'parted', beard: null, age: 'young', skin: '#ecc19e', halo: true },
  girl:    { top: '#f3d9e0', veil: '#e9e4f2', veilHair: 'long', beard: null, age: 'young', skin: '#f0c9a8', hair: '#6a4024' },
  anne:    { top: '#a4483e', mantle: '#4c6a52', veil: '#e8dcc4', veilHair: 'hidden', beard: null, age: 'old', skin: '#e2b48f', halo: true },
  monk:    { top: '#6b4a32', hairStyle: 'tonsure', plain: true, beard: null, age: 'mid', belt: '#e8dcc0' },
  baptist: { top: '#a8784a', mantle: '#8a3a2e', hairStyle: 'wild', beardStyle: 'full', hair: '#3a2618', shaggy: true, halo: true },
  boy:     { top: '#c0703c', beard: null, age: 'young', hairStyle: 'curly', hair: '#3a2618', skin: '#c48a5f' },
};
const DEFS = `<defs><radialGradient id="haloGlow"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".9"/><stop offset=".55" stop-color="#ffd27a" stop-opacity=".28"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient><filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>`;
const svg = (body, w = 320, h = 420) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${DEFS}${body}</svg>`;
const out = 'experiments/hd3d/ref/';
for (const [k, o] of Object.entries(CAST)) fs.writeFileSync(out + k + '.svg', svg(hd(160, 390, k === 'boy' ? 0.85 : 1.15, o)));
const MOODS = ['happy', 'joy', 'tender', 'sad', 'worried', 'pain', 'determined', 'stern', 'surprised', 'awe', 'peaceful', 'downcast'];
for (const m of MOODS) fs.writeFileSync(out + 'mood_' + m + '.svg', svg(hd(100, 100 + 252 * 1.6, 1.6, { ...CAST.apostle, halo: undefined, mood: m }), 200, 200));
fs.writeFileSync(out + 'list.json', JSON.stringify({ cast: Object.keys(CAST), moods: MOODS }));
console.log('ok', fs.readdirSync(out).length);
