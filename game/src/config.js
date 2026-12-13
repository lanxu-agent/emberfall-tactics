// Emberfall Tactics — static tuning tables: board, terrain, unit classes
// and the three hand-built battlefields of the campaign.

export const COLS = 11;
export const ROWS = 8;
export const TILE = 64;
export const BOARD_X = 24;
export const BOARD_Y = 84;
export const CANVAS_W = 1064;
export const CANVAS_H = 640;

export const TERRAIN = {
  '.': { name: 'Ember plain', cost: 1, defense: 0, passable: true },
  f: { name: 'Ashwood', cost: 2, defense: 2, passable: true },
  h: { name: 'Cinder hill', cost: 2, defense: 1, passable: true, high: true },
  '~': { name: 'Lava flow', cost: 99, defense: 0, passable: false },
  '#': { name: 'Ruined wall', cost: 99, defense: 0, passable: false, blocksSight: true },
  g: { name: 'Shrine gate', cost: 1, defense: 1, passable: true },
};

export const CLASSES = {
  knight: {
    label: 'Knight', glyph: 'K', hp: 42, move: 4, atk: 11, range: [1, 1],
    color: '#e8b34b', dark: '#8a5a1d',
    ability: { id: 'power', label: 'Power Strike', hint: '1.7x damage, cooldown 2' },
    blurb: 'Front line. Holds ground and breaks brutes.',
  },
  archer: {
    label: 'Archer', glyph: 'A', hp: 27, move: 4, atk: 9, range: [2, 3],
    color: '#7fc97f', dark: '#2f6b35',
    ability: { id: 'volley', label: 'Volley', hint: 'Hits target and neighbours for 60%' },
    blurb: 'Long bow. Deadly from hills and woods.',
  },
  mage: {
    label: 'Pyromancer', glyph: 'M', hp: 25, move: 3, atk: 10, range: [1, 3],
    color: '#e06c4f', dark: '#8c2f1a',
    ability: { id: 'fireball', label: 'Fireball', hint: 'Blast radius 1, full damage' },
    blurb: 'Fragile, but melts packed formations.',
  },
  cleric: {
    label: 'Cleric', glyph: 'C', hp: 29, move: 4, atk: 7, range: [1, 2],
    color: '#e8e3d5', dark: '#7a7260',
    ability: { id: 'heal', label: 'Mend', hint: 'Restore 14 HP to an ally' },
    blurb: 'Keeps the squad standing. Mends wounds.',
  },
  grunt: {
    label: 'Ash Grunt', glyph: 'g', hp: 18, move: 4, atk: 6, range: [1, 1],
    color: '#9a8fa8', dark: '#4c4358',
    blurb: 'Rank-and-file of the Ashen Host.',
  },
  brute: {
    label: 'Cinder Brute', glyph: 'B', hp: 38, move: 3, atk: 11, range: [1, 1],
    color: '#b0524a', dark: '#5e211c',
    blurb: 'Slow wall of muscle. Kite it or burn it.',
  },
  skirmisher: {
    label: 'Skirmisher', glyph: 's', hp: 17, move: 5, atk: 6, range: [1, 2],
    color: '#6f9bb3', dark: '#2e4a5c',
    blurb: 'Fast harasser that slips past the front.',
  },
  shaman: {
    label: 'Hex Shaman', glyph: 'x', hp: 18, move: 3, atk: 7, range: [2, 3],
    color: '#a86fc9', dark: '#4e2a66',
    blurb: 'Hexes from the back rank. Hunt it down.',
  },
  warlord: {
    label: 'Ash Warlord', glyph: 'W', hp: 46, move: 4, atk: 10, range: [1, 1],
    color: '#d43d2a', dark: '#571209',
    blurb: 'The host answers to him. End him.',
  },
};

export const BATTLES = [
  {
    name: 'Battle I — The Ashwood Road',
    intro: 'The Ashen Host ambushes your squad on the old shrine road. Hold the line.',
    map: [
      '...........',
      '..ff...ff..',
      '..f..#..f..',
      '....###....',
      '.h.......h.',
      '....~~~....',
      '..ff...ff..',
      '...........',
    ],
    heroes: [
      ['knight', 1, 3], ['archer', 0, 2], ['mage', 0, 5], ['cleric', 1, 4],
    ],
    foes: [
      ['grunt', 9, 2], ['grunt', 9, 5], ['skirmisher', 10, 3],
      ['grunt', 8, 4], ['shaman', 10, 6],
    ],
  },
  {
    name: 'Battle II — Cinder Crossing',
    intro: 'Lava cuts the field in two. Cross fast, or be picked apart from the hills.',
    map: [
      '..f.....f..',
      '....#h#....',
      '.h..~~~..h.',
      '....~~~....',
      '..f.~~~.f..',
      '....~~~....',
      '.h..#.#..h.',
      '..f.....f..',
    ],
    heroes: [
      ['knight', 1, 3], ['archer', 0, 1], ['mage', 0, 6], ['cleric', 1, 4],
    ],
    foes: [
      ['brute', 9, 3], ['grunt', 8, 2], ['grunt', 8, 5],
      ['skirmisher', 10, 1], ['shaman', 10, 6],
    ],
  },
  {
    name: 'Battle III — The Shrine Gate',
    intro: 'The Warlord himself bars the shrine gate. Break the host, save Emberfall.',
    map: [
      '....ggg....',
      '..f.ggg.f..',
      '..f..#..f..',
      '.h..###..h.',
      '...........',
      '..ff...ff..',
      '.h.......h.',
      '...........',
    ],
    heroes: [
      ['knight', 5, 6], ['archer', 3, 7], ['mage', 7, 7], ['cleric', 5, 7],
    ],
    foes: [
      ['warlord', 5, 1], ['brute', 3, 2], ['grunt', 7, 2],
      ['shaman', 2, 0], ['shaman', 8, 0], ['skirmisher', 9, 3],
    ],
  },
];
