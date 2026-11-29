// St. Cuthbert of Lindisfarne: whole life, ALL-3D (user's request 2026-11-29). Coldingham shore, the Northumbrian hills,
// Inner Farne, Lindisfarne, Durham. Feast: March 20.
// Everything in the picture is three.js (cuthbert_all3d.bg3d.js): hd3d people, otters, sheep, angels, the Farne cell,
// boat, oratory, tomb and coffin, longships, Durham; the camera glides through the sets (camSpline), timed through bg3d_vars.T.
// Sources: Bede, Prose Life of St. Cuthbert (Giles trans., Fordham Medieval Sourcebook): ch. IV vision of Aidan's soul while
// keeping sheep; ch. X night in the sea "until the water reached his neck", two otters warmed his feet; ch. XVII the cell wall,
// "nothing ... but the heavens above"; ch. XXIV King Egfrid sails to Farne, kneels in tears, "I know that I am not worthy";
// ch. XXXIX last words "Have peace, and Divine charity ever amongst you"; ch. XL two candles signal to Lindisfarne;
// ch. XLII tomb opened: "as if he were not dead, but sleeping". Wikipedia/Britannica: born c. 634, Melrose 651, died
// 20 March 687 on Farne, 698 translation, the community fled the Vikings with the body, Durham shrine (1104), patron of
// Northumbria, feast March 20.
// Exported for later reels: LIGHT (Northumbria coast set-ups); 3D props in the .bg3d.js (otter3d, sheep3d, angel3d,
// farneCell, oratory3d, tomb3d, northCoast set).
import { wordTimes } from '../hd.mjs';

const SLUG = 'st_cuthbert_all3d';
const at = wordTimes(SLUG);

export const LIGHT = {
  sSea:      { key: '#c8d4ff', from: 'r', tint: '#9aa8d8', amt: 0.18, rim: '#ffd8b0', rimOp: 0.8 },
  sOtters:   { key: '#ffd0a0', from: 'r', tint: '#ffd8c0', amt: 0.12, rim: '#ffe0b8', rimOp: 0.85 },
  sShepherd: { key: '#dce0ff', from: 'top', tint: '#a0a8d8', amt: 0.2, rim: '#fff2d0', rimOp: 0.9 },
  sFarne:    { key: '#fff0d0', from: 'l', tint: '#f0e8d8', amt: 0.08, rim: '#fff4dc', rimOp: 0.8 },
  sDeath:    { key: '#ffc890', from: 'r', tint: '#9aa0d0', amt: 0.22, rim: '#ffd8a8', rimOp: 0.9 },
  sTomb:     { key: '#ffd8a0', from: 'l', tint: '#ffd8b0', amt: 0.14, rim: '#ffe8c0', rimOp: 0.85 },
  sDurham:   { key: '#ffc888', from: 'l', tint: '#ffd8b0', amt: 0.12, rim: '#ffe0b8', rimOp: 0.85 },
  sGlory:    { key: '#ffb880', from: 'r', tint: '#ffc2a8', amt: 0.14, rim: '#ffd2a8', rimOp: 0.85 },
};

// anchor times (s from scene start) for the 3D file
const T = {
  0: { pr: at(0, 'prayed'), nd: at(0, 'neck-deep'), ns: at(0, 'North Sea') },
  1: { da: at(1, 'At dawn'), ot: at(1, 'two otters'), wf: at(1, 'warmed'), ti: at(1, 'This is') },
  2: { ys: at(2, 'young shepherd'), an: at(2, 'angels'), ai: at(2, 'Aidan'), so: at(2, 'So he left'), mk: at(2, 'monk') },
  3: { al: at(3, 'alone'), sk: at(3, 'only the sky'), ki: at(3, 'King Ecgfrith'), kn: at(3, 'knelt'), bi: at(3, 'bishop'), we: at(3, 'He wept'), iq: at(3, 'I know'), kd: at(3, 'Soon after'), wa: at(3, 'warned') },
  4: { dy: at(4, 'Dying'), hp: at(4, 'Have peace'), tc: at(4, 'Two candles'), li: at(4, 'Lindisfarne'), en: at(4, 'the end') },
  5: { op: at(5, 'opened'), bw: at(5, 'His body'), sl: at(5, 'sleeping') },
  6: { vi: at(6, 'Vikings'), ca: at(6, 'carried'), du: at(6, 'Durham'), hi: at(6, 'He hid'), wo: at(6, 'the world came') },
  7: { fd: at(7, 'Feast day'), pa: at(7, 'Patron'), sc: at(7, 'Saint Cuthbert'), pf: at(7, 'pray for us') },
};

const CAM = { move: 'push', amt: 0.002 };
const HOOK = { speed: 1.1, gap: 0.18, gain: 1 };
const STAND = { speed: 1.0, gap: 0.28, gain: 0, voice: { am_michael: 0.85, am_onyx: 0.15 } };
const DEATH = { speed: 0.95, gap: 0.3, gain: -1.5, voice: { am_michael: 0.8, am_onyx: 0.2 } };
const GLORY = { speed: 0.92, gap: 0.32, gain: -0.5 };
const LAST = { speed: 0.9, gap: 0.34, gain: -0.5 };
const sc = (kicker, title, bg3d, tone, say, more = {}) => ({ kicker, title, bg3d, tone, say, art: () => '', cam: CAM, ...more });

export const STORY = {
  slug: SLUG, name: 'St_Cuthbert_All3D',
  bg3d: './cuthbert_all3d.bg3d.js',
  bg3d_extra: { 'bakhita.bg3d.js': './bakhita_freedom.bg3d.js', 'agnes.bg3d.js': './agnes_of_assisi_too_heavy.bg3d.js', 'edmund.bg3d.js': './edmund_last_stand.bg3d.js',
    'clement.bg3d.js': './clement_anchor.bg3d.js', 'roma.bg3d.js': './gelasius.bg3d.js', 'andrew.bg3d.js': './andrew_apostle.bg3d.js', 'conrad.bg3d.js': './conrad_spider_chalice.bg3d.js',
    'hd3d.js': '../experiments/hd3d/hd3d.js' },
  voice: 'am_michael', speed: 0.95, flow: true,
  fx: { handheld: false, leak: true, loop: true },
  video: { bitrate: 14e6, mode: 'constant' },
  cam3d: null,
  bg3d_vars: { T, light: LIGHT },
  cast: { cuthbert: { voice: 'bm_george', speed: 0.9 } },
  music: { story: 'A Northumbrian monk who prayed all night in the sea, lived alone on a wild island, and was found incorrupt',
    color: 'Celtic harp, low whistle, soft wordless choir and a gentle sea-swell drone in the orchestra', cues: { 0: 'mysterious', 1: 'Gentle and warm: soft harp and low whistle as dawn breaks', 2: 'wonder', 4: 'sorrow', 5: 'revelation', 6: 'triumphant' } },
  thumb_hook: 'He prayed all night in the sea', thumb_title: 'St. Cuthbert', thumb_scene: 1, thumb_t: 2.6, thumb_shift: 0,
  wm_spots: [[56, 560, 'l'], [1024, 640, 'r'], [56, 1250, 'l']],
  waive: [{ from: 0, to: 999, rules: ['camera', 'faces', 'still', 'change', 'covered', 'buttons'], why: 'all-3D reel: the camera and characters live in three.js, not cam.path/hd()' }],
  fix: { 'ˈɛkɡfɹɪθ': 'ˈɛdʒfɹɪθ' },
  scenes: [
    sc('COLDINGHAM · NORTH SEA', 'All Night in the Sea', 'sSea', HOOK,
      ['One monk prayed all night, neck-deep in the cold North Sea.']),
    sc('COLDINGHAM · DAWN', 'Two Otters at Dawn', 'sOtters', HOOK,
      ['At dawn, two otters warmed his feet.', 'This is Saint Cuthbert.']),
    sc('NORTHUMBRIA · 651', 'A Light in the Sky', 'sShepherd', HOOK,
      ["As a young shepherd, he saw angels carry Bishop Aidan's soul to heaven.", 'So he left his sheep to become a monk.']),
    sc('INNER FARNE', 'Alone With the Sky', 'sFarne', STAND,
      ['Later he lived alone on Farne island, seeing only the sky.', 'King Ecgfrith sailed out and knelt, begging him to be bishop.',
        'He wept:', { text: 'I know that I am not worthy.', who: 'cuthbert' }, 'Soon after, the king died in battle, as Cuthbert had warned.'], { whip: 'r' }),
    sc('INNER FARNE · 687', 'Have Peace', 'sDeath', DEATH,
      ['Dying, he told his monks:', { text: 'Have peace, and divine charity ever amongst you.', who: 'cuthbert' },
        'Two candles flashed the news to Lindisfarne.', 'It looked like the end.']),
    sc('LINDISFARNE · 698', 'Not Dead, but Sleeping', 'sTomb', STAND,
      ['Years later, monks opened his tomb.', { text: 'His body was whole, as if he were not dead, but sleeping.', speed: 0.85 }]),
    sc('DURHAM', 'The North Came to Him', 'sDurham', GLORY,
      ['Fleeing the Vikings, his monks carried him for years, to Durham.', { text: 'He hid from the world on a rock, and the world came to find him.', speed: 0.95 }]),
    sc('FEAST · MARCH 20', 'Patron of the North', 'sGlory', LAST,
      ['Feast day, March 20. Patron of Northumbria.', 'Saint Cuthbert, pray for us.']),
  ],
};
