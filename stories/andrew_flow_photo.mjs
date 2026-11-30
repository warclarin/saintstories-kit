// St. Andrew the Apostle: preached from the X-shaped cross at Patras (one story). Feast: November 30.
// TEST FORMAT (2026-12-01): photoreal still images made by the user in Google Flow (Nano Banana), one per sentence,
// with a slow Ken Burns move each and hard cuts on the words. No 3D, no hd() characters.
// Images: work/st_andrew_flow_photo/img/<NN>.jpg (768x1376, copied by hand; not in git).
// Narration, script and sources: same as andrew_cross_all3d.mjs (Golden Legend / Acts of Andrew tradition).
import { M } from '../art.mjs';
import { wordTimes } from '../hd.mjs';

const SLUG = 'st_andrew_flow_photo';
const at = wordTimes(SLUG);

// one still: covers the 1080x1920 frame, slow push in / pull out / drift, starting at t (scene time)
const KB = [
  { s0: 1.0, s1: 1.09, x0: 0, x1: 0 },      // push in
  { s0: 1.1, s1: 1.02, x0: 0, x1: 0 },      // pull out
  { s0: 1.08, s1: 1.08, x0: 30, x1: -30 },  // drift left
  { s0: 1.02, s1: 1.1, x0: -10, x1: 10 },   // push + drift right
];
let K = 0;
const still = (file, t0, t1, kb = KB[K++ % KB.length], o = {}) => {
  const dur = Math.max(0.5, t1 - t0 + 0.3);
  const img = `<image href="img/${file}.jpg" x="${-20 + (o.dx || 0)}" y="${-40 + (o.dy || 0)}" width="1120" height="2000" preserveAspectRatio="xMidYMid slice"/>`;
  const move = `<g${M.tw([{ at: t0, dur, from: { scale: kb.s0, x: kb.x0 }, to: { scale: kb.s1, x: kb.x1 }, ease: 'sine.inOut', origin: '540 960' }])}>${img}</g>`;
  if (t0 <= 0) return t1 >= 999 ? move : `<g${M.tw([{ at: t1 - 0.02, dur: 0.04, from: { opacity: 1 }, to: { opacity: 0 } }])}>${move}</g>`;
  const tw = [{ at: t0 - 0.02, dur: 0.04, from: { opacity: 0 }, to: { opacity: 1 } }];
  if (t1 < 999) tw.push({ at: t1 - 0.02, dur: 0.04, to: { opacity: 0 } });
  return `<g opacity="0"${M.tw(tw)}>${move}</g>`;
};
// title band and caption shade so the kicker, title and captions read on bright skies
const SHADE = `<defs><linearGradient id="afpTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
<linearGradient id="afpBot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient></defs>
<rect x="-100" y="-100" width="1280" height="520" fill="url(#afpTop)"/><rect x="-100" y="1300" width="1280" height="720" fill="url(#afpBot)"/>`;
const flash = (t) => `<g opacity="0"${M.tw([{ at: t, dur: 0.12, from: { opacity: 0 }, to: { opacity: 0.85 } }, { at: t + 0.15, dur: 0.9, to: { opacity: 0 } }])}><rect x="-300" y="-300" width="1680" height="2520" fill="#fff6e0"/></g>`;

// shots: [image, start word] per scene; each image runs until the next one starts
const SHOTS = [
  [['01', 0], ['02', 'This is']],
  [['03', 0], ['04', 'The governor']],
  [['05', 0], ['06', 'It looked'], ['07', 'But Andrew'], ['08', 'O good cross']],
  [['09', 0], ['10', 'Twenty thousand']],
  [['11', 0], ['12', 'Andrew prayed'], ['13', 'Lord, do not'], ['14', 'Then a great light']],
  [['15', 0], ['16', 'They tied'], ['17', 'It became']],
  [['18a', 0], ['18b', 'Saint Andrew, pray']],
];
const art = (n) => () => {
  const ts = SHOTS[n].map(([, w]) => (w === 0 ? 0 : at(n, w)));
  return SHOTS[n].map(([f], i) => still(f, ts[i], i + 1 < ts.length ? ts[i + 1] : 999)).join('')
    + (n === 4 ? flash(at(4, 'great light')) : '') + SHADE;
};

const CAM = { move: 'push', amt: 0.001 };
const HOOK = { speed: 1.1, gap: 0.18, gain: 1 };
const STAND = { speed: 1.0, gap: 0.28, gain: 0, voice: { am_michael: 0.85, am_onyx: 0.15 } };
const DEATH = { speed: 0.95, gap: 0.3, gain: -1.5, voice: { am_michael: 0.8, am_onyx: 0.2 } };
const GLORY = { speed: 0.92, gap: 0.32, gain: -0.5 };
const LAST = { speed: 0.9, gap: 0.34, gain: -0.5 };
const sc = (n, kicker, title, tone, say, more = {}) => ({ kicker, title, tone, say, art: art(n), cam: CAM, ...more });

export const STORY = {
  slug: SLUG, name: 'St_Andrew_Flow_Photo',
  voice: 'am_michael', speed: 0.95, flow: true,
  fx: { handheld: false, leak: true, loop: true },
  video: { bitrate: 14e6, mode: 'constant' },
  cast: { andrew: { voice: 'bm_george', speed: 0.9 } },
  music: { story: 'An old fisherman-apostle tied to an X-shaped cross who preached from it for two days and died in a great light',
    color: 'ancient lyre, low brass, frame drum and a soft wordless choir over a Mediterranean sea-swell drone', cues: { 0: 'tense', 2: 'tense', 3: 'Rising and stubborn: the crowd grows, drums build', 4: 'revelation', 5: 'sorrow', 6: 'triumphant' } },
  thumb_hook: 'He preached from the cross', thumb_title: 'St. Andrew the Apostle', thumb_scene: 0, thumb_t: 1.5, thumb_shift: 0,
  wm_spots: [[56, 560, 'l'], [1024, 640, 'r'], [56, 1250, 'l']],
  waive: [{ from: 0, to: 999, rules: ['camera', 'faces', 'still', 'change', 'covered', 'buttons'], why: 'photo test reel: stills with Ken Burns moves, no cam.path/hd()' }],
  fix: { 'pˈætɹəz': 'pˈætɹəs' },
  scenes: [
    sc(0, 'PATRAS · AROUND AD 60', 'Two Days on a Cross', HOOK,
      ['A governor tied a fisherman to a cross, and twenty thousand people stayed to listen.', 'This is Saint Andrew.']),
    sc(1, 'PATRAS · GREECE', 'A False Law', HOOK,
      ['Old accounts say Andrew, the first apostle Jesus called, preached in Patras, Greece.', 'The governor called it a false law.']),
    sc(2, "THE GOVERNOR'S COURT", 'A Cross for Andrew', STAND,
      ['So he sentenced Andrew to the cross.', 'It looked like the end.', 'But Andrew greeted it:',
        { text: 'O good cross, made beautiful by the body of my Lord.', who: 'andrew' }]),
    sc(3, 'TWO DAYS', 'Twenty Thousand Listened', STAND,
      ['Tied, not nailed, so he would suffer longer, he preached for two days.', 'Twenty thousand people listened and demanded his release.'], { whip: 'r' }),
    sc(4, 'PATRAS · THE LAST DAY', 'He Would Not Come Down', DEATH,
      ['Afraid of a riot, the governor came to untie him.', 'Andrew prayed:', { text: 'Lord, do not let me come down alive.', who: 'andrew' },
        { text: 'Then a great light shone around him, and he died.', speed: 0.85 }]),
    sc(5, 'PATRAS · NIGHT', 'His Pulpit', GLORY,
      ["Maximilla, the governor's wife, buried him.", 'They tied him to a cross to silence him.', { text: 'It became his pulpit.', speed: 0.95 }]),
    sc(6, 'FEAST · NOVEMBER 30', 'Patron of Scotland', LAST,
      ["Feast day, November 30. His cross still flies on Scotland's flag.", 'Saint Andrew, pray for us.']),
  ],
};
