// St. Edmund Campion: the road to Tyburn, ONE STORY, ALL-3D (user's request 2026-11-30). Feast: December 1.
// Everything in the picture is three.js (campion_tyburn_all3d.bg3d.js): hd3d people, Tudor London and Oxford, a harbour, Lyford
// Grange at night, the Tower, Westminster Hall, the Tyburn gallows; the camera glides through the sets (camSpline), timed
// through bg3d_vars.T.
// Sources: Wikipedia "Edmund Campion" (welcomed Queen Elizabeth at Oxford and "won her lasting regard"; entered England "in the
//   guise of a jewel merchant"; betrayed at Lyford Grange by the spy George Eliot, who had attended one of his secret Masses;
//   racked "two or three times"; offered "his freedom, wealth and honours, including the Archbishopric of Canterbury"; four
//   disputations in September 1581 while "still suffering from the effects of his torture and allowed neither time nor books";
//   dragged to Tyburn with Ralph Sherwin and Alexander Briant, 1 December 1581; canonized 25 October 1970 by Paul VI);
//   Berkshire History "Campion at Lyford" (a hide in the wall above the gateway, three men lying side by side); EWTN and Jesuit
//   Collections (on the scaffold, asked which queen he prayed for: "Elizabeth, your queen and my queen").
// Exported for later reels: LIGHT; 3D props in the .bg3d.js (tudorHouse3d, tyburnTree3d, spire3d, whiteTower3d, carrack3d, hurdle3d,
//   rack3d, gatehouse3d, cart3d).
import { wordTimes } from '../hd.mjs';

const SLUG = 'st_edmund_campion_tyburn';
const at = wordTimes(SLUG);

export const LIGHT = {
  cHook:    { key: '#ffe0c0', from: 'l', tint: '#c8c4d0', amt: 0.14, rim: '#fff0d8', rimOp: 0.8 },
  cOxford:  { key: '#ffd8a0', from: 'r', tint: '#ffe0b8', amt: 0.1, rim: '#ffe8c0', rimOp: 0.85 },
  cPort:    { key: '#ffb080', from: 'r', tint: '#ffc0a0', amt: 0.14, rim: '#ffd0a8', rimOp: 0.85 },
  cLyford:  { key: '#ffb070', from: 'r', tint: '#9aa0d0', amt: 0.22, rim: '#ffc890', rimOp: 0.9 },
  cTower:   { key: '#ffa060', from: 'r', tint: '#b8a8b8', amt: 0.18, rim: '#ffc080', rimOp: 0.85 },
  cTrial:   { key: '#ffd8a8', from: 'l', tint: '#f0dcc0', amt: 0.1, rim: '#fff0d0', rimOp: 0.8 },
  cGallows: { key: '#ffc8a0', from: 'top', tint: '#a8a8c8', amt: 0.18, rim: '#ffe8c8', rimOp: 0.9 },
  cGlory:   { key: '#ffd8a0', from: 'l', tint: '#ffd8b8', amt: 0.12, rim: '#ffe8c0', rimOp: 0.85 },
};

// anchor times (s from scene start) for the 3D file
const T = {
  0: { lo: at(0, 'London'), ga: at(0, 'gallows'), pr: at(0, 'prayed'), qu: at(0, 'queen who'), th: at(0, 'This is') },
  1: { qu: at(1, 'the queen'), ox: at(1, 'Oxford star'), no: at(1, 'Now'), ou: at(1, 'outlaws') },
  2: { je: at(2, 'Jesuit'), jm: at(2, 'jewel merchant'), se: at(2, 'secret Masses') },
  3: { sp: at(3, 'spy'), so: at(3, 'Soldiers'), hh: at(3, 'hiding hole'), hu: at(3, 'The hunt') },
  4: { to: at(4, 'Tower'), ra: at(4, 'racked'), of: at(4, 'offered'), ar: at(4, 'Archbishop'), fa: at(4, 'faith'), re: at(4, 'He refused') },
  5: { we: at(5, 'Still weak'), de: at(5, 'debated'), fo: at(5, 'four times'), se: at(5, 'sentenced') },
  6: { as: at(6, 'asked'), an: at(6, 'He answered'), el: at(6, 'Elizabeth'), my: at(6, 'my queen'), ki: at(6, 'They could kill'), ha: at(6, 'hate') },
  7: { po: at(7, 'Pope'), fe: at(7, 'His feast'), sa: at(7, 'Saint Edmund'), pf: at(7, 'pray for us') },
};

const CAM = { move: 'push', amt: 0.002 };
const HOOK = { speed: 1.1, gap: 0.18, gain: 1 };
const STAND = { speed: 1.0, gap: 0.28, gain: 0, voice: { am_michael: 0.85, am_onyx: 0.15 } };
const DANGER = { speed: 0.95, gap: 0.3, gain: -1.5, voice: { am_michael: 0.8, am_onyx: 0.2 } };
const LAST = { speed: 0.9, gap: 0.34, gain: -0.5 };
const sc = (kicker, title, bg3d, tone, say, more = {}) => ({ kicker, title, bg3d, tone, say, art: () => '', cam: CAM, ...more });

export const STORY = {
  slug: SLUG, name: 'St_Edmund_Campion_Road_to_Tyburn_All3D',
  bg3d: './campion_tyburn_all3d.bg3d.js',
  bg3d_extra: { 'bakhita.bg3d.js': './bakhita_freedom.bg3d.js', 'agnes.bg3d.js': './agnes_of_assisi_too_heavy.bg3d.js', 'edmund.bg3d.js': './edmund_last_stand.bg3d.js',
    'conrad.bg3d.js': './conrad_spider_chalice.bg3d.js', 'andrew3d.bg3d.js': './andrew_cross_all3d.bg3d.js', 'sat3d.bg3d.js': './saturninus_bull_all3d.bg3d.js',
    'clement.bg3d.js': './clement_anchor.bg3d.js', 'roma.bg3d.js': './gelasius.bg3d.js', 'andrew.bg3d.js': './andrew_apostle.bg3d.js',
    'hd3d.js': '../experiments/hd3d/hd3d.js' },
  voice: 'am_michael', speed: 0.95, flow: true,
  fx: { handheld: false, leak: true, loop: true },
  video: { bitrate: 14e6, mode: 'constant' },
  cam3d: null,
  bg3d_vars: { T, light: LIGHT },
  cast: { campion: { voice: 'bm_george', speed: 0.88 } },
  music: { story: 'A brilliant Oxford scholar turned hunted priest in Tudor England, betrayed, racked and hanged at Tyburn praying for the queen who condemned him',
    color: 'Tudor consort colour: viol, lute and a low recorder over low strings, slow tower-bell tolls and a soft wordless choir',
    cues: { 0: 'tense', 2: 'tense', 3: 'danger', 4: 'dark and heavy', 5: 'tense', 6: 'revelation', 7: 'triumphant' } },
  thumb_hook: 'He prayed for his killer', thumb_title: 'St. Edmund Campion', thumb_scene: 7, thumb_t: 3.4, thumb_shift: 0,
  wm_spots: [[56, 560, 'l'], [1024, 640, 'r'], [56, 1250, 'l']],
  waive: [{ from: 0, to: 999, rules: ['camera', 'faces', 'still', 'change', 'covered', 'buttons'], why: 'all-3D reel: the camera and characters live in three.js, not cam.path/hd()' }],
  fix: {},
  scenes: [
    sc('LONDON · 1581', 'He Prayed for His Killer', 'cHook', HOOK,
      ['Three priests were dragged through London to the gallows.', 'One prayed for the queen who sent him there.', 'This is Saint Edmund Campion.']),
    sc('OXFORD · 1566', 'The Queen\'s Favourite', 'cOxford', HOOK,
      ['Once, the queen admired this Oxford star.', 'Now Catholic priests in her England were outlaws.']),
    sc('ENGLAND · 1580', 'A Priest in Disguise', 'cPort', STAND,
      ['So he slipped home as a Jesuit priest, disguised as a jewel merchant, saying secret Masses.'], { whip: 'r' }),
    sc('LYFORD GRANGE · 1581', 'Betrayed', 'cLyford', STAND,
      ['A spy betrayed him.', 'Soldiers found him in a hiding hole above a gate.', 'The hunt was over.']),
    sc('TOWER OF LONDON', 'The Price of a Mitre', 'cTower', STAND,
      ['In the Tower, they racked him.', 'Then they offered to make him Archbishop of Canterbury, if he gave up his faith.', 'He refused.']),
    sc('WESTMINSTER · 1581', 'Four Debates', 'cTrial', DANGER,
      ['Still weak, he debated the queen\'s scholars four times.', 'Then he was sentenced to die.']),
    sc('TYBURN · DECEMBER 1, 1581', 'Your Queen and My Queen', 'cGallows', DANGER,
      ['At the gallows, they asked which queen he prayed for.', 'He answered:',
        { text: 'Elizabeth, your queen and my queen.', who: 'campion', speed: 0.85 },
        { text: 'They could kill him, but they could never make him hate.', speed: 0.95 }]),
    sc('ROME · 1970', 'A Saint of England', 'cGlory', LAST,
      ['Pope Paul VI declared him a saint.', 'His feast is December 1.', 'Saint Edmund Campion, pray for us.']),
  ],
};
