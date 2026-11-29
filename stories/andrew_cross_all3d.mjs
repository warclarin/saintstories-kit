// St. Andrew the Apostle: the X cross at Patras, ONE STORY, ALL-3D (user's request 2026-11-29). Feast: November 30.
// Everything in the picture is three.js (andrew_cross_all3d.bg3d.js): hd3d people, the X cross, Patras on its gulf, the
// governor's tribunal, the crowd, the light; the camera glides through the sets (camSpline), timed through bg3d_vars.T.
// Sources (the episode is late tradition, told as "Old accounts say"): Golden Legend (Caxton 1483, christianiconography.info):
// Aegeas, judge of Patras, forced Christians to sacrifice, called Andrew's teaching "a false law"; Andrew "bounden by the
// feet and hands", greeted the cross; "lived two days, and preached to twenty thousand men"; the crowd turned on Aegeas, who
// came to take him down; Andrew prayed "suffer me not to descend from this cross alive"; "a right great shining light"
// for half an hour; Maximilla buried him honourably. OrthodoxWiki (Apostle Andrew): "O good Cross, made beautiful by the body
// of my Lord"; tied, not nailed, to an X-shaped cross to prolong his suffering; for two days he taught the citizens; "fearing
// a riot" Aegeates stopped the execution; a ray of light; year 62 (Wikipedia: about 60). Patron of Scotland; the saltire
// (St. Andrew's cross) on Scotland's flag; feast November 30 (Britannica, National Museums Scotland).
// Exported for later reels: LIGHT; 3D props in the .bg3d.js (saltire3d, tribunal3d, patrasTown, scotFlag).
import { wordTimes } from '../hd.mjs';

const SLUG = 'st_andrew_cross_all3d';
const at = wordTimes(SLUG);

export const LIGHT = {
  sHook:   { key: '#ffc890', from: 'r', tint: '#ffd0b0', amt: 0.14, rim: '#ffe0b8', rimOp: 0.85 },
  sForum:  { key: '#fff0d0', from: 'l', tint: '#f8ecd8', amt: 0.08, rim: '#fff4dc', rimOp: 0.8 },
  sCourt:  { key: '#ffe0b0', from: 'l', tint: '#f0e0c8', amt: 0.1, rim: '#fff0d0', rimOp: 0.8 },
  sTwo:    { key: '#ffb880', from: 'r', tint: '#e8b8a0', amt: 0.16, rim: '#ffd2a8', rimOp: 0.85 },
  sLight:  { key: '#fff2d8', from: 'top', tint: '#c8c0e0', amt: 0.18, rim: '#fff8e0', rimOp: 0.95 },
  sBurial: { key: '#ffc0a0', from: 'r', tint: '#b8a8d0', amt: 0.2, rim: '#ffd8b8', rimOp: 0.85 },
  sGlory:  { key: '#ffd8a0', from: 'l', tint: '#ffd8b8', amt: 0.12, rim: '#ffe8c0', rimOp: 0.85 },
};

// anchor times (s from scene start) for the 3D file
const T = {
  0: { gv: at(0, 'governor'), ti: at(0, 'tied'), tw: at(0, 'twenty thousand'), li: at(0, 'listen'), th: at(0, 'This is') },
  1: { oa: at(1, 'Old accounts'), fa: at(1, 'first apostle'), pa: at(1, 'Patras'), gv: at(1, 'The governor'), fl: at(1, 'false law') },
  2: { se: at(2, 'sentenced'), en: at(2, 'It looked'), gr: at(2, 'greeted'), og: at(2, 'O good cross'), bo: at(2, 'body') },
  3: { tn: at(3, 'Tied'), su: at(3, 'suffer'), td: at(3, 'two days'), tw: at(3, 'Twenty thousand'), de: at(3, 'demanded') },
  4: { af: at(4, 'Afraid'), un: at(4, 'untie'), pr: at(4, 'prayed'), lo: at(4, 'Lord'), gl: at(4, 'great light'), di: at(4, 'he died') },
  5: { mx: at(5, 'Maximilla'), bu: at(5, 'buried'), si: at(5, 'silence'), pu: at(5, 'It became') },
  6: { fd: at(6, 'Feast day'), sc: at(6, 'Scotland'), sa: at(6, 'Saint Andrew'), pf: at(6, 'pray for us') },
};

const CAM = { move: 'push', amt: 0.002 };
const HOOK = { speed: 1.1, gap: 0.18, gain: 1 };
const STAND = { speed: 1.0, gap: 0.28, gain: 0, voice: { am_michael: 0.85, am_onyx: 0.15 } };
const DEATH = { speed: 0.95, gap: 0.3, gain: -1.5, voice: { am_michael: 0.8, am_onyx: 0.2 } };
const GLORY = { speed: 0.92, gap: 0.32, gain: -0.5 };
const LAST = { speed: 0.9, gap: 0.34, gain: -0.5 };
const sc = (kicker, title, bg3d, tone, say, more = {}) => ({ kicker, title, bg3d, tone, say, art: () => '', cam: CAM, ...more });

export const STORY = {
  slug: SLUG, name: 'St_Andrew_X_Cross_All3D',
  bg3d: './andrew_cross_all3d.bg3d.js',
  bg3d_extra: { 'bakhita.bg3d.js': './bakhita_freedom.bg3d.js', 'agnes.bg3d.js': './agnes_of_assisi_too_heavy.bg3d.js', 'edmund.bg3d.js': './edmund_last_stand.bg3d.js',
    'clement.bg3d.js': './clement_anchor.bg3d.js', 'roma.bg3d.js': './gelasius.bg3d.js', 'andrew.bg3d.js': './andrew_apostle.bg3d.js',
    'sat3d.bg3d.js': './saturninus_bull_all3d.bg3d.js', 'hd3d.js': '../experiments/hd3d/hd3d.js' },
  voice: 'am_michael', speed: 0.95, flow: true,
  fx: { handheld: false, leak: true, loop: true },
  video: { bitrate: 14e6, mode: 'constant' },
  cam3d: null,
  bg3d_vars: { T, light: LIGHT },
  cast: { andrew: { voice: 'bm_george', speed: 0.9 } },
  music: { story: 'An old fisherman-apostle tied to an X-shaped cross who preached from it for two days and died in a great light',
    color: 'ancient lyre, low brass, frame drum and a soft wordless choir over a Mediterranean sea-swell drone', cues: { 0: 'tense', 2: 'tense', 3: 'Rising and stubborn: the crowd grows, drums build', 4: 'revelation', 5: 'sorrow', 6: 'triumphant' } },
  thumb_hook: 'He preached from the cross', thumb_title: 'St. Andrew the Apostle', thumb_scene: 0, thumb_t: 5.9, thumb_shift: 0,
  wm_spots: [[56, 560, 'l'], [1024, 640, 'r'], [56, 1250, 'l']],
  waive: [{ from: 0, to: 999, rules: ['camera', 'faces', 'still', 'change', 'covered', 'buttons'], why: 'all-3D reel: the camera and characters live in three.js, not cam.path/hd()' }],
  fix: { 'pˈætɹəz': 'pˈætɹəs' },
  scenes: [
    sc('PATRAS · AROUND AD 60', 'Two Days on a Cross', 'sHook', HOOK,
      ['A governor tied a fisherman to a cross, and twenty thousand people stayed to listen.', 'This is Saint Andrew.']),
    sc('PATRAS · GREECE', 'A False Law', 'sForum', HOOK,
      ['Old accounts say Andrew, the first apostle Jesus called, preached in Patras, Greece.', 'The governor called it a false law.']),
    sc("THE GOVERNOR'S COURT", 'A Cross for Andrew', 'sCourt', STAND,
      ['So he sentenced Andrew to the cross.', 'It looked like the end.', 'But Andrew greeted it:',
        { text: 'O good cross, made beautiful by the body of my Lord.', who: 'andrew' }]),
    sc('TWO DAYS', 'Twenty Thousand Listened', 'sTwo', STAND,
      ['Tied, not nailed, so he would suffer longer, he preached for two days.', 'Twenty thousand people listened and demanded his release.'], { whip: 'r' }),
    sc('PATRAS · THE LAST DAY', 'He Would Not Come Down', 'sLight', DEATH,
      ['Afraid of a riot, the governor came to untie him.', 'Andrew prayed:', { text: 'Lord, do not let me come down alive.', who: 'andrew' },
        { text: 'Then a great light shone around him, and he died.', speed: 0.85 }]),
    sc('PATRAS · NIGHT', 'His Pulpit', 'sBurial', GLORY,
      ["Maximilla, the governor's wife, buried him.", 'They tied him to a cross to silence him.', { text: 'It became his pulpit.', speed: 0.95 }]),
    sc('FEAST · NOVEMBER 30', 'Patron of Scotland', 'sGlory', LAST,
      ["Feast day, November 30. His cross still flies on Scotland's flag.", 'Saint Andrew, pray for us.']),
  ],
};
