// St. Saturninus (Sernin) of Toulouse: the bull of the Capitol, ALL-3D VERSION (user's request 2026-11-29).
// Same script, narration, tones, voices and music brief as saturninus_bull.mjs (imported). Everything in the picture is
// three.js (saturninus_bull_all3d.bg3d.js): the hd3d people (experiments/hd3d), a 3D bull, the Capitol podium with side
// stairs and temple, braziers, idol, altar, coffin and the Basilica of Saint-Sernin, in the Roman Tolosa world (roma()).
// The camera moves freely in 3D (orbit, crane, high and low angles: camRig from advent_wreath.bg3d.js), timed to the words
// through bg3d_vars.T. The SVG art is empty: only titles, captions, watermark and finishing effects are 2D.
import { wordTimes } from '../hd.mjs';
import { STORY as S0, LIGHT } from './saturninus_bull.mjs';

const SLUG = 'st_saturninus_bull_all3d';
const at = wordTimes(SLUG);

// anchor times (s from scene start) for the 3D file
const T = {
  0: { ob: at(0, 'one bishop'), sb: at(0, 'sacrificial bull'), dr: at(0, 'drove'), ts: at(0, 'temple steps'), ti: at(0, 'This is'), gods: at(0, 'gods'), sil: at(0, 'silent') },
  1: { fb: at(1, 'first bishop'), rg: at(1, 'Roman Gaul'), ed: at(1, 'Each day'), tc: at(1, 'tiny church'), cp: at(1, 'Capitol') },
  2: { pr: at(2, 'priests'), sight: at(2, 'sight'), sil: at(2, 'silent') },
  3: { bu: at(3, 'bull'), cr: at(3, 'furious crowd'), se: at(3, 'seized'), hp: at(3, 'His priest'), fl: at(3, 'fled') },
  4: { or: at(4, 'ordered'), ha: at(4, 'He answered'), ik: at(4, 'I know only'), dm: at(4, 'demons'), ti: at(4, 'So they tied'), fe: at(4, 'feet') },
  5: { be: at(5, 'beat'), pl: at(5, 'plunged'), di: at(5, 'He died'), sn: at(5, 'rope snapped'), gw: at(5, 'gods had won') },
  6: { tw: at(6, 'two women'), co: at(6, 'coffin'), dg: at(6, 'dragged'), si: at(6, 'silence'), ba: at(6, 'basilica'), na: at(6, 'name') },
  7: { fd: at(7, 'feast day'), pa: at(7, 'patron'), to: at(7, 'Toulouse'), ss: at(7, 'Saint Saturninus'), pf: at(7, 'pray for us') },
};

const CAM = { move: 'push', amt: 0.002 };
export const STORY = {
  ...S0,
  slug: SLUG, name: 'St_Saturninus_Bull_of_Toulouse_All3D',
  bg3d: './saturninus_bull_all3d.bg3d.js',
  bg3d_extra: { 'bakhita.bg3d.js': './bakhita_freedom.bg3d.js', 'agnes.bg3d.js': './agnes_of_assisi_too_heavy.bg3d.js', 'edmund.bg3d.js': './edmund_last_stand.bg3d.js',
    'roma.bg3d.js': './gelasius.bg3d.js', 'saturninus.bg3d.js': './saturninus_bull.bg3d.js', 'advent.bg3d.js': './advent_wreath.bg3d.js',
    'hd3d.js': '../experiments/hd3d/hd3d.js' },
  bg3d_vars: { T, light: LIGHT },
  cam3d: null,
  waive: [{ from: 0, to: 999, rules: ['camera', 'faces', 'still', 'change', 'covered', 'buttons'], why: 'all-3D reel: the camera and characters live in three.js, not cam.path/hd()' }],
  thumb_t: 1.2,
  scenes: S0.scenes.map((s, i) => ({ kicker: s.kicker, title: s.title, say: s.say, tone: s.tone, bg3d: s.bg3d, art: () => '', cam: CAM, ...(s.whip ? { whip: s.whip } : {}) })),
};
