(function () {
'use strict';

const WIDTH = 960;
const HEIGHT = 600;
const BRICK_INSET = 8;
const BRICK_THICKNESS = 45;
const PLAYABLE_CLEARANCE = 25;
const DURATION = 60;
const GOAL = 20;
const SPEED = 420;
const DAMAGE_DURATION = 1;
const MUSIC_STREAM_DURATION = 10;
const SUNGLASSES_DURATION = 10;
const CAPE_DURATION = 10;
const CAPE_SPEED_MULTIPLIER = 2;
const MASK_DURATION = 10;
const FEAR_SPEED = 64;
const COOKIE_FOOD_MARGIN = 12;
const COW_SPEED = 190;
const COW_EAT_DURATION = 5;
const SHARPSHOOTER_BOW = Object.freeze({ x: 18, y: 11, arrowTip: 31, projectileTip: 15 });
const CAT_LADY_POINTER = Object.freeze({ x: 23, y: 10, tip: 17, charge: 3 });
const OCTOPUS_SWIM_SPEED = 85;
const OCTOPUS_WATER_MARGIN = 36;
const OCTOPUS_FIREBALL = Object.freeze({ speed: 95, radius: 8 });
const OCTOPUS_TIMINGS = Object.freeze({ rise: .45, aim: 1, pause: 2, dive: .45 });
const TRASH_BIN_SPEED = 75;
const OBSTRUCTION_RADIUS = 48;
const OBSTRUCTION_PATTERNS = ['solid', 'polka-dots', 'stripes', 'checkered'];
const OBSTRUCTION_SCORE_TRIGGERS = {
  food: { score: 'score', icon: '🍗' },
  enemy: { score: 'enemies', icon: '👾' },
  soccer: { score: 'goals', icon: '⚽' },
};
const OBSTRUCTION_PRESETS = {
  circle: { small: [48, 48], medium: [96, 96], large: [192, 192], huge: [384, 384] },
  diamond: { small: [48, 48], medium: [96, 96], large: [192, 192], huge: [384, 384] },
  rectangle: { small: [96, 24], medium: [192, 48], large: [384, 96], huge: [768, 192] },
  pentagon: { small: [48, 48], medium: [96, 96], large: [192, 192], huge: [384, 384] },
  hexagon: { small: [48, 48], medium: [96, 96], large: [192, 192], huge: [384, 384] },
  octagon: { small: [48, 48], medium: [96, 96], large: [192, 192], huge: [384, 384] },
  v: { small: [96, 48], medium: [192, 96], large: [384, 192], huge: [768, 384] },
  oval: { small: [72, 48], medium: [144, 96], large: [288, 192], huge: [576, 384] },
};
const OBSTRUCTION_SIZES = ['small', 'medium', 'large', 'huge'];
const DITTO_STAMP_RADIUS = 27;
const COOLDOWNS = { slow: 15, normal: 8, fast: 3 };
const SLIMES = { blue: { duration: 5, color: '#287dcc' }, green: { duration: 3, color: '#399d24' }, red: { duration: 1, color: '#cd4136' } };
const FOODS = {
  S: { icon: '🍓', value: 1, name: 'Strawberry' },
  P: { icon: '🥨', value: 2, name: 'Pretzel' },
  B: { icon: '🍌', value: 3, name: 'Banana' },
  C: { icon: '🧀', value: 4, name: 'Cheese' },
  L: { icon: '🍗', value: 5, name: 'Chicken leg' },
  F: { icon: '🐟', value: 6, name: 'Fish' },
  H: { icon: '🍔', value: 7, name: 'Hamburger' },
  K: { icon: '🎂', value: 8, name: 'Birthday cake' },
};
const CAMPAIGN_FOOD_ORDER = ['S', 'P', 'B', 'C', 'L', 'F', 'H'];
const MITT_TYPES = ['mitt-red', 'mitt-green', 'mitt-blue'];
const ITEMS = {
  'smiley-cookie': { name: 'Smiley Cookie', icon: '🍪', color: '#fff2d6' },
  stopwatch: { name: 'Red Stopwatch (+10s)', icon: '⏱️', color: '#d94a4a', seconds: 10 },
  'stopwatch-green': { name: 'Green Stopwatch (+30s)', icon: '⏱️', color: '#399d4a', seconds: 30 },
  'stopwatch-blue': { name: 'Blue Stopwatch (+60s)', icon: '⏱️', color: '#287dcc', seconds: 60 },
  battery: { name: 'Battery', icon: '🔋', color: '#f0ce35' },
  anvil: { name: 'Anvil', icon: '⚒', color: '#526679' },
  'music-box': { name: 'Music Box', icon: '🎵', color: '#d989b8' },
  eggplant: { name: 'Eggplant (-10 food)', icon: '🍆', color: '#8956aa' },
  'saw-blade': { name: 'Saw Blade', icon: '⚙', color: '#c4cdd5' },
  chisel: { name: 'Chisel', icon: '⚒', color: '#c9955c' },
  'mitt-red': { name: 'Red Mitt', icon: '🧤', color: '#ed5555', mittThrows: 1, mittOutline: '#ffaaaa', mittWeb: '#922d2d' },
  'mitt-green': { name: 'Green Mitt', icon: '🧤', color: '#63d877', mittThrows: 2, mittOutline: '#b7f5bf', mittWeb: '#28743a' },
  'mitt-blue': { name: 'Blue Mitt', icon: '🧤', color: '#519eff', mittThrows: 3, mittOutline: '#b1d5ff', mittWeb: '#255391' },
  scrambler: { name: 'Scrambler', icon: '🥚', color: '#8f55bd' },
  'magic-sunglasses': { name: 'Magical Sunglasses', icon: '🕶', color: '#d989ff' },
  'kitty-cape': { name: 'Kitty Cape', icon: '⚡', color: '#b5d77c' },
  'surf-board-red': { name: 'Red Surf Board', icon: '🏄', color: '#ed5555', surfSeconds: 5 },
  'surf-board-green': { name: 'Green Surf Board', icon: '🏄', color: '#63d877', surfSeconds: 15 },
  'surf-board-blue': { name: 'Blue Surf Board', icon: '🏄', color: '#519eff', surfSeconds: 30 },
  'ice-skate-red': { name: 'Red Ice Skate', icon: '⛸️', color: '#ed5555', skateSeconds: 5 },
  'ice-skate-green': { name: 'Green Ice Skate', icon: '⛸️', color: '#63d877', skateSeconds: 15 },
  'ice-skate-blue': { name: 'Blue Ice Skate', icon: '⛸️', color: '#519eff', skateSeconds: 30 },
  'ditto-stamp': { name: 'Ditto Stamp', icon: '▣', color: '#f59a50' },
  'spooky-mask': { name: 'Spooky Mask', icon: '👹', color: '#d73642' },
  'cat-shield-red': { name: 'Red Cat Shield', icon: '🛡️', color: '#ed5555', catShield: 'red' },
  'cat-shield-green': { name: 'Green Cat Shield', icon: '🛡️', color: '#63d877', catShield: 'green' },
  'cat-shield-blue': { name: 'Blue Cat Shield', icon: '🛡️', color: '#519eff', catShield: 'blue' },
  'cat-block': { name: 'Cat Block', icon: '🐱', color: '#f5b52e' },
  key: { name: 'Key', icon: '🗝️', color: '#f0ce35' },
  'treasure-chest': { name: 'Treasure Chest', icon: '🧰', color: '#a66b36' },
  'boom-time-red': { name: 'Red Boom Time (+1)', icon: '💣', color: '#d94a4a', counts: 1 },
  'boom-time-green': { name: 'Green Boom Time (+3)', icon: '💣', color: '#399d4a', counts: 3 },
  'boom-time-blue': { name: 'Blue Boom Time (+8)', icon: '💣', color: '#287dcc', counts: 8 },
};
const CAT_BLOCK_MESSAGES = {
  item: 'Koshi found the Cat Block!',
  enemy: 'Koshi found a Cat Block carried by an enemy!',
  chest: 'Koshi opened the treasure chest and found the Cat Block!',
  achievement: 'Koshi earned the Cat Block!',
};
const CAT_BRICK_TYPES = {
  slow: 'Slow', normal: 'Normal', fast: 'Fast', cinder: 'Cinder', goal: 'Goal',
  crumbler: 'Crumbler', warped: 'Warped', slimed: 'Slimed', springs: 'Springs',
  spikes: 'Spikes', conveyor: 'Conveyor', portal: 'Portal', toggle: 'Toggle', power: 'Power',
  spawner: 'Spawning', boost: 'Boost', barrier: 'Barrier', turret: 'Turret', hazard: 'Hazard',
};
const CAT_BLOCK_TRIGGERS = {
  spawn: { text: 'Find during gameplay when it spawns.' },
  carrier: { text: 'Defeat the enemy carrying it then collect it.' },
  chest: { text: 'Collect enough keys to open the treasure chest containing it.' },
  time: { text: 'Complete the level in under [X] seconds.', amount: true },
  food: { text: 'Complete the level with at least [X] food points.', amount: true },
  enemyPoints: { text: 'Complete the level with at least [X] enemy points.', amount: true },
  goals: { text: 'Complete the level with at least [X] soccer goals.', amount: true },
  teamRace: { text: 'Have team Koshi score [X] goals before team Enemy.', amount: true },
  teamEnemyMax: { text: 'Hold team Enemy to no more than [X] goals.', amount: true },
  teamKoshiMin: { text: 'Have team Koshi score [X] goals.', amount: true },
  moves: { text: 'Complete the level in at most [X] moves.', amount: true },
  enemyMin: { text: 'Defeat at least [X] of enemy type [Y].', amount: true, enemy: true },
  enemyMax: { text: 'Defeat no more than [X] of enemy type [Y].', amount: true, enemy: true },
  enemiesMax: { text: 'Defeat no more than [X] enemies.', amount: true },
  noSwords: { text: 'Complete the level without collecting any weapons.' },
  noHearts: { text: 'Complete the level without collecting any hearts.' },
  bricksMin: { text: 'Complete the level with at least [X] distinct bricks of brick type [Y]', amount: true, brick: true },
  bricksMax: { text: 'Complete the level with at most [X] distinct bricks of brick type [Y]', amount: true, brick: true },
  noSelect: { text: 'Complete the level without selecting any brick of type [X].', brick: true },
  noTouch: { text: 'Complete the level without touching any brick of type [X].', brick: true },
};
function catBlockDescription(trigger) {
  const definition = CAT_BLOCK_TRIGGERS[trigger.type];
  const type = definition.enemy ? CHARACTERS[trigger.enemyType] : CAT_BRICK_TYPES[trigger.brickType];
  return `To earn Cat Block: ${definition.text.replace('[X]', definition.amount ? trigger.amount : type).replace('[Y]', type)}`;
}
function catBlockObjective(level) {
  if (!level.catBlock) return '';
  if (level.catBlock.trigger) return catBlockDescription(level.catBlock.trigger);
  const events = level.events ?? [];
  if ((level.enemies ?? []).some(event => event[4]?.carriesCatBlock)
    || events.some(event => event.kind === 'enemy' && carriedItemType(event) === 'cat-block')) {
    return catBlockDescription({ type: 'carrier' });
  }
  if (events.some(event => event.kind === 'item' && event.type === 'treasure-chest')) {
    return catBlockDescription({ type: 'chest' });
  }
  if ((level.items ?? []).some(event => event[1] === 'cat-block')
    || events.some(event => event.kind === 'item' && event.type === 'cat-block')) {
    return catBlockDescription({ type: 'spawn' });
  }
  return level.catBlock.description;
}
function matchesCatBrickType(brick, type) {
  return brick.kind === type || Boolean(brick[type]);
}
function carriedItemType(carrier) {
  return carriedItemTypes(carrier)[0] ?? null;
}
function carriedItemTypes(carrier) {
  if (carrier.carriesItem) return [carrier.carriesItem];
  return [
    ...(carrier.carriesCatBlock ? ['cat-block'] : []),
    ...(carrier.carriesKey ? ['key'] : []),
  ];
}
for (const [brush, name, paintUses] of [['pencil', 'Thin Paintbrush', 1], ['wide', 'Wide Paintbrush', 3], ['roller', 'Paint Roller', 5]]) {
  for (const [paintColor, paintKind, color] of [['red', 'fast', '#df8c81'], ['green', 'normal', '#83bca1'], ['blue', 'slow', '#7eacdb']]) {
    ITEMS[`paint-${brush}-${paintColor}`] = {
      name: `${paintColor[0].toUpperCase() + paintColor.slice(1)} ${name}`, icon: '🖌',
      color, brush, paintKind, paintUses,
    };
  }
}
const OBJECTS = {
  'soccer-ball': { name: 'Soccer Ball', icon: '⚽', color: '#f1f3f2', soccer: true, radius: 16 },
  'soccer-ball-blue': { name: 'Blue Explosive Soccer Ball', icon: '⚽', color: '#287dcc', soccer: true, radius: 16, fuse: 30 },
  'soccer-ball-green': { name: 'Green Explosive Soccer Ball', icon: '⚽', color: '#399d4a', soccer: true, radius: 16, fuse: 15 },
  'soccer-ball-red': { name: 'Red Explosive Soccer Ball', icon: '⚽', color: '#cd4136', soccer: true, radius: 16, fuse: 5 },
  'soccer-ball-jumbo': { name: 'Jumbo Soccer Ball', icon: '⚽', color: '#f1f3f2', soccer: true, radius: 32 },
  'soccer-ball-container': { name: 'Container Ball', icon: '⚽', color: '#bce8f4', soccer: true, holdsItem: true, radius: 32 },
  'soccer-ball-jumbo-blue': { name: 'Blue Explosive Jumbo Soccer Ball', icon: '⚽', color: '#287dcc', soccer: true, radius: 32, fuse: 30 },
  'soccer-ball-jumbo-green': { name: 'Green Explosive Jumbo Soccer Ball', icon: '⚽', color: '#399d4a', soccer: true, radius: 32, fuse: 15 },
  'soccer-ball-jumbo-red': { name: 'Red Explosive Jumbo Soccer Ball', icon: '⚽', color: '#cd4136', soccer: true, radius: 32, fuse: 5 },
  'soccer-ball-yarn-red': { name: 'Red Yarn Ball', icon: '🧶', color: '#cd4136', soccer: true, radius: 16, yarnHits: 5 },
  'soccer-ball-yarn-green': { name: 'Green Yarn Ball', icon: '🧶', color: '#399d4a', soccer: true, radius: 24, yarnHits: 10 },
  'soccer-ball-yarn-blue': { name: 'Blue Yarn Ball', icon: '🧶', color: '#287dcc', soccer: true, radius: 32, yarnHits: 15 },
  'item-case': { name: 'Item Case', icon: '\u25a1', color: '#bce8f4', itemCase: true, holdsItem: true, radius: 26 },
  'bumper-red': { name: 'Red Bumper', icon: '🔴', color: '#d94a4a', bumper: true, speedMultiplier: 1.25 },
  'bumper-green': { name: 'Green Bumper', icon: '🟢', color: '#399d4a', bumper: true, speedMultiplier: 1 },
  'bumper-blue': { name: 'Blue Bumper', icon: '🔵', color: '#287dcc', bumper: true, speedMultiplier: .75 },
  'bubble-blue': { name: 'Blue Bubble', icon: '🔵', color: '#287dcc', bubble: true, bubbleColor: 'blue' },
  'bubble-green': { name: 'Green Bubble', icon: '🟢', color: '#399d4a', bubble: true, bubbleColor: 'green' },
  'bubble-red': { name: 'Red Bubble', icon: '🔴', color: '#cd4136', bubble: true, bubbleColor: 'red' },
  'cat-circle': { name: 'Cat Circle', icon: '🐱', color: '#174f36', catCircle: true, radius: 24 },
  'obstruction-circle': { name: 'Circle Obstruction', icon: '\u25cf', color: '#718596', obstruction: 'circle', width: 96, height: 96 },
  'obstruction-diamond': { name: 'Diamond Obstruction', icon: '\u25c6', color: '#718596', obstruction: 'diamond', width: 96, height: 96 },
  'obstruction-rectangle': { name: 'Rectangle Obstruction', icon: '\u25ac', color: '#718596', obstruction: 'rectangle', width: 192, height: 48 },
  'obstruction-pentagon': { name: 'Pentagon Obstruction', icon: '\u2b20', color: '#718596', obstruction: 'pentagon', width: 96, height: 96 },
  'obstruction-hexagon': { name: 'Hexagon Obstruction', icon: '\u2b21', color: '#718596', obstruction: 'hexagon', width: 96, height: 96 },
  'obstruction-octagon': { name: 'Octagon Obstruction', icon: '\u2bc3', color: '#718596', obstruction: 'octagon', width: 96, height: 96 },
  'obstruction-v': { name: 'V Obstruction', icon: 'V', color: '#718596', obstruction: 'v', width: 192, height: 96 },
  'obstruction-oval': { name: 'Oval Obstruction', icon: '\u2b2d', color: '#718596', obstruction: 'oval', width: 144, height: 96 },
};
for (const [size, label, radius] of [['', '', 16], ['-jumbo', 'Jumbo ', 32]]) {
  for (const [id, name, color] of [
    ['red', 'Red', '#cd4136'], ['green', 'Green', '#399d4a'], ['blue', 'Blue', '#287dcc'],
  ]) {
    OBJECTS[`soccer-ball-paint${size}-${id}`] = { name: `${name} ${label}Paintball`, icon: '⚽',
      soccer: true, radius, color, paint: ITEMS[`paint-pencil-${id}`] };
  }
  OBJECTS[`soccer-ball-beanbag${size}`] = { name: `${label}Beanbag Ball`, icon: '⚽',
    soccer: true, radius, color: '#e7aa25', beanbag: true };
  OBJECTS[`soccer-ball-spike${size}`] = { name: `${label}Spike Soccer Ball`, icon: '⚽',
    soccer: true, radius, color: '#f1f3f2', spikeBall: true };
  OBJECTS[`soccer-ball-electro${size}`] = { name: `${label}Electro Soccer Ball`, icon: '⚽',
    soccer: true, radius, color: '#cfb534', electroBall: true };
  OBJECTS[`soccer-ball-eight${size}`] = { name: `${label}8-Ball`, icon: '🎱',
    soccer: true, radius, color: '#24262a', eightBall: true };
  OBJECTS[`soccer-ball-chaos${size}`] = { name: `${label}Chaos Ball`, icon: '⚽',
    soccer: true, radius, color: '#8a52d3', chaosBall: true };
  OBJECTS[`soccer-ball-replicant${size}`] = { name: `${label}Replicant Ball`, icon: '⚽',
    soccer: true, radius, color: '#f1f3f2', replicant: true };
}
function needsBrickSpawnClearance(type) {
  return type === 'ditto-stamp' || type === 'saw-blade' || type === 'chisel' || type === 'scrambler'
    || Boolean(ITEMS[type]?.paintUses);
}
const SOCCER_FRICTION = 100;
const SOCCER_MAX_SPEED = 650;
const BEANBAG_FRICTION = 400;
const BEANBAG_RESTITUTION = .12;
const BEANBAG_WALL_RESTITUTION = .7;
const SOCCER_SHOCK_DURATION = 10;
const EIGHT_BALL_BEAM_TRAVEL = 1;
function soccerFriction(ball) {
  const { chaosBall, beanbag } = OBJECTS[ball.type];
  return chaosBall ? 0 : beanbag ? BEANBAG_FRICTION : SOCCER_FRICTION;
}

function limitSoccerSpeed(ball, minimum, nx, ny) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < minimum) {
    // Restoring lost speed must not launch the ball back into the surface it just hit.
    if (speed < 1e-9) {
      ball.vx = nx * minimum; ball.vy = ny * minimum;
    } else {
      Object.assign(ball, reflectVelocity(ball.vx, ball.vy, { x: nx, y: ny }));
      ball.vx *= minimum / speed; ball.vy *= minimum / speed;
    }
  } else if (speed > SOCCER_MAX_SPEED) {
    ball.vx *= SOCCER_MAX_SPEED / speed; ball.vy *= SOCCER_MAX_SPEED / speed;
  }
}
const YARN_TRAIL_LENGTH = 192;
const YARN_TRAIL_SPACING = 4;
const YARN_HIT_COOLDOWN = .25;
const REPLICANT_TRANSITION_SECONDS = .35;
function replicantTransitionProgress(transition, time) {
  const t = Math.max(0, Math.min(1, (time - transition.startedAt) / REPLICANT_TRANSITION_SECONDS));
  return t * t * (3 - 2 * t);
}

function wearYarnBall(ball, time, effects) {
  if (ball.yarnHits === undefined || time + 1e-9 < ball.yarnReadyAt) return false;
  ball.yarnReadyAt = time + YARN_HIT_COOLDOWN;
  if (--ball.yarnHits === 0) {
    const { x, y, radius, angle } = ball;
    effects.push({ x, y, radius, angle, age: 0, duration: .45 });
    return true;
  }
  ball.radius = 8 + ball.yarnHits * 1.6;
  ball.yarnTrail ??= [yarnTrailSample(ball)];
  return false;
}

function yarnTrailSample({ x, y, radius, angle }) {
  return { x, y, radius, angle };
}

function recordYarnTrail(ball) {
  const points = ball.yarnTrail;
  if (!points) return;
  const last = points.at(-1);
  if (Math.hypot(ball.x - last.x, ball.y - last.y) < YARN_TRAIL_SPACING) return;
  points.push(yarnTrailSample(ball));
  if (points.length > YARN_TRAIL_LENGTH / YARN_TRAIL_SPACING + 1) points.shift();
}

function soccerMass(ball) {
  return ball.yarnHits === undefined && ball.radius === 32 ? 8 : 1;
}

// Minimum distance between randomly placed pickups (food, weapons, items and hearts).
const SPAWN_SPACING = 80;
function nearestGap(point, others) {
  let gap = Infinity;
  for (const other of others) gap = Math.min(gap, Math.hypot(point.x - other.x, point.y - other.y));
  return gap;
}
const GOALIE_SPEED = 67.5;
const GOALIE_MAX_SPEED = 135;
const TURRET_DURATION = 10;
const TURRET_SHOTS = 3;
const TURRET_ENTRY_DURATION = .24;
const TURRET_FIREBALL_SPEED = 520;
const TURRET_BLAST_RADIUS = 117;
const TURRET_DOME_RADIUS = 56;
const SCHEDULE = [
  [3, 'L3', 'S', 18], [11, 'L3', 'P', 18], [19, 'C3', 'B', 20],
  [27, 'L3', 'C', 20], [35, 'C3', 'L', 20], [43, 'R3', 'F', 17],
  [51, 'S', 'H', 9],
];
const SWORDS = {
  wood: { name: 'Wood Sword', color: '#b88b60', uses: 1 },
  bronze: { name: 'Bronze Sword', color: '#4f8067', uses: 3 },
  silver: { name: 'Silver Sword', color: '#d5e0ec', uses: 5 },
  gold: { name: 'Gold Sword', color: '#f3d16b', uses: 10 },
};
const HAMMERS = {
  'hammer-bronze': { name: 'Bronze Hammer', color: SWORDS.bronze.color, uses: 3, hammer: true },
  'hammer-silver': { name: 'Silver Hammer', color: SWORDS.silver.color, uses: 5, hammer: true },
  'hammer-gold': { name: 'Gold Hammer', color: SWORDS.gold.color, uses: 10, hammer: true },
};
const AXES = {
  'axe-silver': { name: 'Silver Axe', color: SWORDS.silver.color, seconds: 6, axe: true },
  'axe-gold': { name: 'Golden Axe', color: SWORDS.gold.color, seconds: 12, axe: true },
};
const ROPE_DARTS = Object.fromEntries(['bronze', 'silver', 'gold'].map(metal => [
  `rope-dart-${metal}`, { name: `${metal[0].toUpperCase() + metal.slice(1)} Rope Dart`,
    color: SWORDS[metal].color, uses: SWORDS[metal].uses, ropeDart: true },
]));
const ROPE_DART_SPEED = 900;
const ROPE_DART_RADIUS = 8;
const WEAPONS = { ...SWORDS, ...HAMMERS, ...AXES, ...ROPE_DARTS };
const SHIELDS = { red: { hits: 2, next: null, color: '#ed5555' }, green: { hits: 3, next: 'red', color: '#63d877' }, blue: { hits: 4, next: 'green', color: '#519eff' } };
const CAT_SHIELDS = {
  red: { hits: 1, next: null, color: '#ed5555' },
  green: { hits: 2, next: 'red', color: '#63d877' },
  blue: { hits: 3, next: 'green', color: '#519eff' },
};
const PORTALS = { red: '#ef655f', orange: '#ef9947', yellow: '#e8d25a', green: '#7dcc77', blue: '#55a7ee', purple: '#b18be5' };
const HAZARDS = {
  laser: { name: 'Laser' }, flame: { name: 'Flame' },
  missile: { name: 'Missile', interval: 10 },
  ...Object.fromEntries(['bubble', 'bumper'].flatMap(kind => ['red', 'green', 'blue'].map(color =>
    [`${kind}-${color}`, { name: `${color[0].toUpperCase() + color.slice(1)} ${kind === 'bubble' ? 'Bubble' : 'Bumper'} Gun`, interval: 3 }]))),
  obstructor: { name: 'Obstructor Gun', interval: 3, appearance: true },
};
const CONTACT_SURFACES = ['slimed', 'springs', 'spikes', 'conveyor', 'portal', 'spawner', 'boost', 'barrier', 'turret', 'hazard'];
const DITTO_PROPERTIES = ['kind', 'crumbler', 'warped', 'toggle', 'power', 'slimeColor', 'conveyorDirection', ...CONTACT_SURFACES];
const SCRAMBLER_FADE_DURATION = .72;

function dittoProperties(brick) {
  return Object.fromEntries(DITTO_PROPERTIES.map(key => [key,
    brick[key] && typeof brick[key] === 'object' ? { ...brick[key] } : brick[key]]));
}

function brickEnabled(brick) { return !brick.toggle || brick.toggleRemaining === 0; }
function hazardEnabled(brick, powerOn) {
  return Boolean(brick.hazard
    && (!brick.hazard.power || (brick.hazard.power === 'black') === powerOn));
}

function goalTiles(members) {
  const tiles = [];
  for (const part of members) {
    const merged = tiles.find(tile => tile.id === part.id && ((tile.y === part.y && tile.h === part.h
      && (tile.x + tile.w === part.x || part.x + part.w === tile.x))
      || (tile.x === part.x && tile.w === part.w && (tile.y + tile.h === part.y || part.y + part.h === tile.y))));
    if (!merged) tiles.push({ ...part });
    else {
      const right = Math.max(merged.x + merged.w, part.x + part.w), bottom = Math.max(merged.y + merged.h, part.y + part.h);
      merged.x = Math.min(merged.x, part.x); merged.y = Math.min(merged.y, part.y);
      merged.w = right - merged.x; merged.h = bottom - merged.y;
    }
  }
  // Gap fillers can arrive after both adjoining tiles; merge again until the whole mouth is continuous.
  return tiles.length < members.length ? goalTiles(tiles) : tiles;
}

function matchingBricks(bricks, entry, regions = brickEditRegions(bricks)) {
  const edgeBricks = bricks.filter(brick => regions.get(brick.id).edge === entry.edge);
  const center = brick => (regions.get(brick.id).start + regions.get(brick.id).end) / 2;
  const matching = edgeBricks.filter(brick => center(brick) >= entry.start && center(brick) < entry.end);
  if (!matching.length) matching.push(edgeBricks.reduce((best, brick) =>
    Math.abs(center(brick) - (entry.start + entry.end) / 2) < Math.abs(center(best) - (entry.start + entry.end) / 2) ? brick : best));
  return matching;
}

function applyBrickTypes(bricks, entries = []) {
  const regions = brickEditRegions(bricks);
  for (const entry of entries) {
    for (const brick of matchingBricks(bricks, entry, regions)) {
      brick.kind = entry.kind;
      brick.goalTeam = entry.kind === 'goal' ? entry.goalTeam ?? null : null;
      if (['cinder', 'goal'].includes(brick.kind)) {
        for (const attribute of ['crumbler', 'warped', 'toggle']) brick[attribute] = null;
        brick.power = false;
        for (const attribute of CONTACT_SURFACES) brick[attribute] = ['portal', 'spawner', 'turret', 'hazard'].includes(attribute) ? null : false;
        continue;
      }
      for (const attribute of ['crumbler', 'warped', 'slimeColor', 'conveyorDirection', 'toggle', 'power', ...CONTACT_SURFACES]) {
        if (entry[attribute] === undefined) continue;
        brick[attribute] = entry[attribute] && typeof entry[attribute] === 'object' ? { ...entry[attribute] } : entry[attribute];
        if (CONTACT_SURFACES.includes(attribute) && entry[attribute]) {
          for (const other of CONTACT_SURFACES) if (other !== attribute) brick[other] = ['portal', 'spawner', 'turret', 'hazard'].includes(other) ? null : false;
        }
      }
    }
  }
}
const CHARACTERS = { koshi: 'Koshi', mouse: 'Robo Mouse', wheel: 'Robo Wheel', ram: 'Robo Ram', bucket: 'Robo Bucket', ball: 'Robo Ball', jackolantern: 'Robo Jackolantern', snake: 'Robo Snake', goalie: 'Robo Goalie', striker: 'Robo Striker', 'robo-koshi': 'Robo Koshi', 'robo-snail': 'Robo Snail', 'robo-fly': 'Robo Fly', 'robo-cow': 'Robo Cow', 'robo-unicorn': 'Robo Unicorn', 'robo-crab': 'Robo Crab', 'robo-love-bug': 'Robo Love Bug', 'robo-trash-bin': 'Robo Trash Bin', 'robo-moon': 'Robo Moon', boss: 'Tom the Toaster', tom: 'Tom the Duck' };
CHARACTERS['tom-frog'] = 'Tom the Frog';
CHARACTERS['robo-sharpshooter'] = 'Robo Sharpshooter';
CHARACTERS['robo-cat-lady'] = 'Robo Cat Lady';
CHARACTERS['robo-octopus-red'] = 'Red Robo Octopus';
CHARACTERS['robo-octopus-blue'] = 'Blue Robo Octopus';
CHARACTERS['robo-star'] = 'Robo Star';
const ROBO_STAR_PHASES = ['float', 'implode', 'hole', 'reform'];
const ROBO_STAR_DURATIONS = { float: 4, implode: .45, hole: 5, reform: .55 };
const ROBO_STAR_PULL = 150_000;
const ROBO_STAR_MAX_SPEED = SPEED * 4.5;
const roboStarAnchored = enemy => enemy.type === 'robo-star' && !!enemy.starState && enemy.starState !== 'float';
const isBossType = type => type === 'boss' || type === 'tom-frog';
const isOctopusType = type => type === 'robo-octopus-red' || type === 'robo-octopus-blue';
const frogAirborne = enemy => enemy.type === 'tom-frog' && ['jump-up', 'jump-track', 'jump-fall'].includes(enemy.state);
const SCENE_THEMES = ['garden', 'workshop', 'foundry', 'happy-meadows', 'catnip-beach',
  'fuzzy-falls', 'mouser-mesa', 'alpine-litterbox', 'yarnball-moon',
  'hairball-swamp', 'meownt-vesuvius', 'robot-hq'];
const SCENE_ACCESSORY_GROUPS = {
  Other: {
    sunglasses: 'Sunglasses',
    'top-hat': 'Big black top hat',
    'magic-wand': 'Magic wand',
  },
  Weapons: Object.fromEntries(Object.entries(WEAPONS).map(([id, weapon]) => [`weapon:${id}`, weapon.name])),
  Items: Object.fromEntries(Object.entries(ITEMS).map(([id, item]) => [`item:${id}`, item.name])),
};
const SCENE_ACCESSORIES = Object.assign({}, ...Object.values(SCENE_ACCESSORY_GROUPS));

const INFO_GRAPHICS = {
  'heart:heart': 'Heart',
  'special:cat-block': 'Cat Block',
  ...Object.fromEntries(Object.entries(FOODS).map(([id, value]) => [`food:${id}`, value.name])),
  ...Object.fromEntries(Object.entries(ITEMS).map(([id, value]) => [`item:${id}`, value.name])),
  ...Object.fromEntries(Object.entries(OBJECTS).map(([id, value]) => [`object:${id}`, value.name])),
  'object:obstruction-circle:destructible': 'Destructible Obstruction',
  'object:obstruction-circle:keydoor': 'Keydoor Obstruction',
  'object:obstruction-circle:food': 'Trigger Obstruction (Food Points)',
  'object:obstruction-circle:enemy': 'Trigger Obstruction (Enemy Points)',
  'object:obstruction-circle:soccer': 'Trigger Obstruction (Soccer Goals)',
  ...Object.fromEntries(Object.entries(WEAPONS).map(([id, value]) => [`weapon:${id}`, value.name])),
  ...Object.fromEntries(Object.entries(CHARACTERS).filter(([id]) => !['koshi', 'tom'].includes(id) && !isBossType(id))
    .map(([id, name]) => [`enemy:${id}`, name])),
  ...Object.fromEntries(Object.keys(SLIMES).map(id => [`slime:${id}`, `${id[0].toUpperCase() + id.slice(1)} Slime`])),
  ...Object.fromEntries([['slow', 'Blue'], ['normal', 'Green'], ['fast', 'Red']]
    .map(([id, color]) => [`brick:${id}`, `${color} Steering Brick (${id}, ${COOLDOWNS[id]}s cooldown)`])),
  ...Object.fromEntries(['crumbler', 'warped', 'springs', 'spikes', 'conveyor']
    .map(id => [`brick:${id}`, `${id} brick`])),
  ...Object.fromEntries(['cinder', 'goal', 'portal', 'toggle', 'power', 'spawner', 'turret', 'hazard', 'boost', 'barrier', 'boom-helmet']
    .map(id => [`special:${id}`, id.replaceAll('-', ' ')])),
  'terrain:ice': 'Ice Terrain',
  'terrain:water': 'Water Terrain',
  'terrain:lava': 'Lava Terrain',
};

function validateLevelInfo(value) {
  const fail = message => { throw new TypeError(`Level information: ${message}`); };
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('expected an object.');
  if (!Array.isArray(value.pages) || value.pages.length < 1 || value.pages.length > 20) fail('provide 1-20 pages.');
  return { pages: value.pages.map((page, index) => {
    if (!page || typeof page !== 'object' || Array.isArray(page)) fail(`page ${index + 1} must be an object.`);
    for (const [field, maximum] of [['title', 80], ['text', 2000]]) {
      if (typeof page[field] !== 'string' || !page[field].trim() || Array.from(page[field]).length > maximum) {
        fail(`page ${index + 1} ${field} needs 1-${maximum} characters.`);
      }
    }
    const graphics = page.graphics ?? [];
    if (!Array.isArray(graphics) || graphics.length > 6 || graphics.some(id => typeof id !== 'string' || !Object.hasOwn(INFO_GRAPHICS, id))) {
      fail(`page ${index + 1} needs at most six known component graphics.`);
    }
    return { title: page.title.trim(), text: page.text.trim(), graphics: [...graphics] };
  }) };
}

function validateCutscene(value) {
  const fail = message => { throw new TypeError(`Cutscene: ${message}`); };
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('expected an object.');
  if (!SCENE_THEMES.includes(value.theme)) fail(`theme must be one of: ${SCENE_THEMES.join(', ')}.`);
  if (!Array.isArray(value.lines) || !value.lines.length || value.lines.length > 100) fail('provide 1–100 dialogue lines.');
  return {
    theme: value.theme,
    lines: value.lines.map((line, i) => {
      if (!line || typeof line.speaker !== 'string' || !Object.hasOwn(CHARACTERS, line.speaker)) fail(`line ${i + 1} has an unknown speaker.`);
      if (typeof line.text !== 'string' || !line.text.trim() || Array.from(line.text).length > 240) fail(`line ${i + 1} needs 1–240 characters of dialogue.`);
      if (!Array.isArray(line.actors) || !line.actors.length || line.actors.length > 6) fail(`line ${i + 1} needs 1–6 actors.`);
      const actors = line.actors.map(actor => {
        if (!actor || typeof actor.character !== 'string' || !Object.hasOwn(CHARACTERS, actor.character)) fail(`line ${i + 1} has an unknown actor.`);
        for (const axis of ['x', 'y']) {
          if (typeof actor[axis] !== 'number' || !Number.isFinite(actor[axis]) || actor[axis] < .1 || actor[axis] > .9) fail(`actor ${axis} must be between 0.1 and 0.9.`);
        }
        let accessories;
        if (actor.accessories !== undefined) {
          if (!Array.isArray(actor.accessories)
            || actor.accessories.some(accessory => typeof accessory !== 'string' || !Object.hasOwn(SCENE_ACCESSORIES, accessory))
            || new Set(actor.accessories).size !== actor.accessories.length) {
            fail(`actor ${actor.character} has invalid accessories.`);
          }
          accessories = [...actor.accessories];
        }
        return { character: actor.character, x: actor.x, y: actor.y,
          ...(accessories ? { accessories } : {}) };
      });
      if (!actors.some(actor => actor.character === line.speaker)) fail(`line ${i + 1} must include the speaking character on stage.`);
      return { speaker: line.speaker, text: line.text.trim(), actors };
    }),
  };
}

class Cutscene {
  constructor(value, reducedMotion = false) {
    this.scene = validateCutscene(value);
    this.reducedMotion = reducedMotion;
    this.index = 0;
    this.elapsed = 0;
    this.revealed = false;
    this.finished = false;
  }
  get line() { return this.scene.lines[this.index]; }
  get characters() { return Array.from(this.line.text); }
  get visibleCount() { return this.reducedMotion || this.revealed ? this.characters.length : Math.min(this.characters.length, Math.floor(this.elapsed * 30)); }
  get text() { return this.characters.slice(0, this.visibleCount).join(''); }
  get typing() { return !this.finished && this.visibleCount < this.characters.length; }
  update(seconds) {
    if (!this.finished && Number.isFinite(seconds) && seconds > 0) this.elapsed += seconds;
  }
  advance() {
    if (this.finished) return;
    if (this.typing) this.revealed = true;
    else if (this.index + 1 < this.scene.lines.length) { this.index++; this.elapsed = 0; this.revealed = false; }
    else this.finished = true;
  }
  skip() { this.finished = true; }
}

const story = (theme, dialogue, enemies) => ({
  theme, lines: dialogue.map(([speaker, text]) => ({
    speaker, text, actors: ['koshi', 'tom', ...enemies].map((character, index, cast) => ({
      character, x: .16 + index * .68 / (cast.length - 1), y: character === speaker ? .7 : .65,
    })),
  })),
});
const campaignRegions = brickEditRegions(makeBricks());
const campaignBrick = (id, attributes) => ({ ...campaignRegions.get(id), kind: 'normal', ...attributes });
const BASE_LEVEL_DATA = [
  {
    id: '1-1', name: 'Breakfast rebellion', concept: 'normal bricks', duration: 60, goal: 20, food: SCHEDULE,
    enemies: [], weapons: [], bricks: [],
    dialogue: [
      ['tom', 'I am Tom the Duck! My robots will seize the world and lock every meal in my Clockwork Pantry.'],
      ['koshi', 'Not while I have whiskers! I will save the world, starting with strawberries, pretzels, and a very large breakfast.'],
      ['tom', 'Click a brick to travel? Blue recharges in 15 seconds, green in 8, red in 3. You cannot outrun my plans!'],
      ['koshi', 'I can aim at any spot on a ready brick and redirect in flight. I stop when I touch a brick. Collect 20 food points? Delicious.'],
    ],
  },
  {
    id: '1-2', name: 'Mouse at the market', concept: 'robo mouse', duration: 45, survive: true,
    enemies: [[8,'mouse',2],[22,'mouse',1],[35,'mouse',1]], weapons: [], bricks: [],
    dialogue: [
      ['tom', 'My Robo Mouse patrol has occupied the market. Hold out until the evacuation bell rings!'],
      ['mouse', 'We patrol in curves and sometimes stop to bare our two front teeth. Touch us without protection and lose a heart!'],
      ['koshi', 'I will dodge your patrol for 45 seconds so everyone can escape. A banana and cheese detour sounds good, too.'],
    ],
  },
  {
    id: '1-3', name: 'Cutlery uprising', concept: 'swords', duration: 90, killGoal: 5,
    enemies: [[10,'mouse',3],[28,'mouse',3],[48,'mouse',2],[68,'mouse',3]], bricks: [],
    weapons: [[20,'wood'],[38,'bronze'],[58,'silver'],[76,'gold']],
    dialogue: [
      ['tom', 'The market is closed! My mice guard the road to the farms.'],
      ['mouse', 'Swords! Wood has 1 attack, bronze 3, silver 5; gold lasts 15 seconds. Stay out of the cat\'s reach!'],
      ['koshi', 'First I dodge, then strike! Every sword I collect replaces the old one and resets its attacks, even a weaker sword. Five enemy points, then lunch!'],
    ],
  },
  {
    id: '1-4', name: 'A hearty harvest', concept: 'hearts and heart cost', duration: 100, goal: 30, killGoal: 4,
    enemies: [[12,'mouse',3,null,{ carriesKey: true }],[35,'mouse',3,null,{ carriesKey: true }],[62,'mouse',2]], bricks: [],
    items: [[20,'key']],
    events: [{ time: 50, kind: 'item', type: 'treasure-chest', x: .5, y: .5, keysRequired: 3 }],
    catBlock: { description: 'Open the treasure chest that appears in the center at 50 seconds with 3 keys. One key appears at a random location at 20 seconds; defeat the key-marked mouse in each patrol at 12 and 35 seconds for the other two. The chest stays until opened or the level ends.' },
    dialogue: [
      ['tom', 'I have stolen the farms\' harvest. My patrol will wear down your three hearts.'],
      ['koshi', 'Food now earns healing hearts! The Next heart meter shows the food cost; each full meter creates a heart after a pink cloud.'],
      ['mouse', 'He still has to collect it! Each heart restores one, up to three.'],
      ['koshi', 'I will gather 30 food points and earn 4 enemy points to free the farms. Chicken, fish, burgers: I love every course!'],
    ],
  },
  {
    id: '1-5', name: 'Cracker causeway', concept: 'crumblers', duration: 100, goal: 35,
    enemies: [[15,'mouse',3],[45,'mouse',3],[75,'mouse',2]],
    bricks: [[4,{ crumbler: 5 }],[9,{ crumbler: 5 }],[16,{ crumbler: 5 }]],
    dialogue: [
      ['tom', 'The old causeway is made of Crumblers. Every time you select one, its remaining uses fall!'],
      ['mouse', 'At zero uses, you cannot aim at it again. It still stops you, though.'],
      ['koshi', 'Five uses per crumbly brick: I will save them for useful routes and use plain bricks too. Recover 35 food points, not just cracker crumbs!'],
    ],
  },
  {
    id: '1-6', name: 'Sticky jam depot', concept: 'slime', duration: 100, goal: 30, killGoal: 5,
    enemies: [[12,'mouse',3],[38,'mouse',3],[68,'mouse',3]],
    bricks: [[4,{ slimed: true, slimeColor: 'green' }],[16,{ slimed: true, slimeColor: 'green' }],[9,{ crumbler: 5 }]],
    dialogue: [
      ['tom', 'My jam depot has slime-coated bricks. Land on one and you are stuck before you can steer again!'],
      ['mouse', 'Green slime holds for 3 seconds. Blue holds for 5, red for 1. Our green batch should spoil your lunch!'],
      ['koshi', 'I will plan around the sticky pauses, save the jam, and earn 5 enemy points plus 30 food points. Even sticky toast deserves freedom.'],
    ],
  },
  {
    id: '1-7', name: 'Tin-foil picnic', concept: 'enemy shields', duration: 110, killGoal: 8,
    enemies: [[10,'mouse',4],[28,'mouse',2,'red'],[45,'mouse',3],[64,'mouse',3,'red'],[82,'mouse',2]],
    bricks: [[16,{ slimed: true, slimeColor: 'red' }],[9,{ crumbler: 5 }]],
    dialogue: [
      ['tom', 'My shielded patrol starts here! Red needs 2 hits, green 3, blue 4. Expect more and stronger shields as you approach my pantry.'],
      ['mouse', 'Each hit weakens the shield. We blink with one second of protection between accepted hits!'],
      ['koshi', 'Only a defeat earns points: 1 without a shield, or the original shield\'s hit count. Eight enemy points will rescue this picnic!'],
    ],
  },
  {
    id: '1-8', name: 'Skewered supper', concept: 'spikes', duration: 60, survive: true,
    enemies: [[10,'mouse',3],[30,'mouse',2],[48,'mouse',3,'red']],
    bricks: [[4,{ spikes: true }],[9,{ spikes: true }],[16,{ slimed: true, slimeColor: 'red' }]],
    dialogue: [
      ['tom', 'White spikes guard the supper station. Touching them costs a heart and stops you, even with a sword!'],
      ['koshi', 'Then I will redirect before landing on spikes. One second of damage protection is not a reason to linger.'],
      ['mouse', 'The rescue train leaves in 60 seconds. Stay alive until then, if you can!'],
      ['koshi', 'I will keep the train safe, and collect a few snacks for the passengers.'],
    ],
  },
  {
    id: '1-9', name: 'Meals on wheels', concept: 'robo wheels', duration: 110, goal: 35, killGoal: 7,
    enemies: [[12,'wheel',2],[25,'mouse',3],[43,'wheel',3,'red'],[62,'mouse',3],[82,'wheel',2,'red']],
    bricks: [[16,{ spikes: true }],[9,{ crumbler: 5 }]],
    dialogue: [
      ['tom', 'Robo Wheels, patrol the inside boundary! Stop Koshi from reaching the city kitchens.'],
      ['wheel', 'WE ROLL AROUND THE EDGES. INTERCEPT WITH A SWORD OR STEER CLEAR OF OUR ROUTE.'],
      ['koshi', 'Seven enemy points and 35 food points will free the kitchens. Your delivery route ends here; mine ends with fish and pretzels!'],
    ],
  },
  {
    id: '1-10', name: 'Pancake trampoline', concept: 'springs', duration: 110, goal: 40,
    weapons: [[28,'silver']],
    enemies: [[14,'mouse',3],[35,'wheel',3,'red'],[62,'mouse',3],[85,'wheel',2,'red']],
    bricks: [[4,{ springs: true }],[9,{ springs: true }],[16,{ spikes: true }]],
    dialogue: [
      ['tom', 'Spring platforms protect my pancake store. Land on one and it bounces you away automatically!'],
      ['wheel', 'BOUNCE TRAJECTORY ACTIVE. REDIRECT IN FLIGHT TO AVOID THE SPIKES.'],
      ['koshi', 'That is a shortcut, not a setback! I will bounce toward 40 food points and return pancakes to the hungry city.'],
    ],
  },
  {
    id: '1-11', name: 'Sushi assembly line', concept: 'conveyers', duration: 120, goal: 35, killGoal: 8,
    enemies: [[12,'mouse',3],[30,'wheel',3],[50,'mouse',3,'red'],[72,'wheel',3,'red'],[95,'mouse',2]],
    bricks: [[19,{ conveyor: true }],[10,{ conveyor: true, conveyorDirection: 'counterclockwise' }],[4,{ springs: true }]],
    dialogue: [
      ['tom', 'Conveyor belts carry supplies into my workshop. Land on the inner edge and the belt carries you along its arrows.'],
      ['wheel', 'THE BELT STOPS AT ITS END. YOU MAY STEER AWAY WHILE RIDING.'],
      ['koshi', 'A moving sushi buffet! I will use the belts and springs to recover 35 food points and earn 8 enemy points.'],
    ],
  },
  {
    id: '1-12', name: 'The folding pantry', concept: 'warped bricks', duration: 120, killGoal: 10,
    enemies: [[12,'mouse',4],[32,'wheel',3,'red'],[52,'mouse',3,'green'],[74,'mouse',3],[97,'wheel',2,'red']],
    bricks: [[4,{ warped: 12 }],[19,{ warped: 12, conveyor: true }],[16,{ springs: true }]],
    dialogue: [
      ['tom', 'Warped bricks absorb a neighboring brick each time you select them. My pantry walls will change beneath your plans!'],
      ['wheel', 'THE GROWING GROUP USES ITS OWNER\'S STYLE. IT RESTORES AFTER ITS WARP TIMER EXPIRES.'],
      ['koshi', 'I can grow a conveyor route, then redirect before it shrinks. Ten enemy points will unlock the pantry; save me some cheese!'],
    ],
  },
  {
    id: '1-13', name: 'Ram through the granary', concept: 'robo rams', duration: 120, goal: 40, killGoal: 9,
    enemies: [[12,'ram',2],[28,'mouse',4],[46,'wheel',3,'red'],[65,'ram',2,'green'],[83,'mouse',2,'green'],[100,'wheel',2]],
    bricks: [[4,{ warped: 12 }],[19,{ conveyor: true }],[16,{ springs: true }]],
    dialogue: [
      ['tom', 'Robo Rams, defend the granary! Aim those glowing eyes at the cat.'],
      ['ram', 'I wander, pause to aim, then charge straight ahead. My charge bounces off bricks and slows with each bounce!'],
      ['koshi', 'Move after the aim locks, then counter with a sword. Nine enemy points and 40 food points will save the grain, and tomorrow\'s pretzels!'],
    ],
  },
  {
    id: '1-14', name: 'Fast-food rescue', concept: 'boost', duration: 140, killGoal: 12,
    weapons: [],
    enemies: [[12,'ram',2],[28,'mouse',4],[45,'wheel',3,'red'],[62,'mouse',3,'green'],[80,'ram',3,'green'],[98,'wheel',2]],
    bricks: [[4,{ boost: true }],[9,{ boost: true }],[19,{ conveyor: true }],[16,{ springs: true }]],
    dialogue: [
      ['tom', 'Boost bricks store launch power. Surely you will overshoot the burger depot!'],
      ['ram', 'Launch while resting on a Boost brick and you travel at double speed, defeating robots on contact without using a sword.'],
      ['koshi', 'No swords here: I must use Boost bricks! Shielded robots still need spaced hits. Redirecting ends my boost. Twelve enemy points, then burgers for everyone!'],
    ],
  },
  {
    id: '1-15', name: 'Snack dispensary', concept: 'spawners', duration: 120, goal: 45, killGoal: 10,
    enemies: [[12,'mouse',4],[30,'wheel',3,'red'],[50,'ram',2,'green'],[70,'mouse',3,'green'],[92,'wheel',2]],
    bricks: [[4,{ spawner: { kind: 'food', type: 'H', lifetime: 25 } }],[9,{ spawner: { kind: 'food', type: 'H', lifetime: 25 } }],[16,{ spawner: { kind: 'weapon', type: 'silver' } }],[19,{ boost: true }]],
    dialogue: [
      ['tom', 'These Spawning bricks hide supplies. Touch one to release its item at a random spot, only once per attempt!'],
      ['ram', 'The symbol shows what is inside: food, swords, hearts, or even robots. Watch where the item appears.'],
      ['koshi', 'These hold burgers and a silver sword! I will visit each dispenser and recover 45 food points plus 10 enemy points for the relief kitchens.'],
    ],
  },
  {
    id: '1-16', name: 'Buckets at the bakery', concept: 'robo buckets', duration: 75, survive: true,
    enemies: [[12,'bucket',1],[27,'mouse',3],[43,'wheel',2,'green'],[56,'ram',1,'red'],[65,'bucket',2,'green']],
    bricks: [[4,{ boost: true }],[9,{ springs: true }],[16,{ spawner: { kind: 'weapon', type: 'silver' } }]],
    dialogue: [
      ['tom', 'Robo Buckets, bombard the bakery! Keep the rescue ovens cold.'],
      ['bucket', 'I wander slowly and throw bouncing bombs. Blue turns red over a three-second fuse; the blast hurts, the flying bomb does not!'],
      ['koshi', 'I will leave room for the explosion and protect the bakers for 75 seconds. Fresh bread belongs to the world, not your army!'],
    ],
  },
  {
    id: '1-17', name: 'Cinder soup factory', concept: 'cinder', duration: 130, goal: 45, killGoal: 12,
    weapons: [[24,'silver'],[48,'silver'],[65,'silver'],[82,'silver'],[105,'silver']],
    enemies: [[12,'bucket',2],[28,'mouse',4,'red'],[45,'wheel',3,'green'],[63,'ram',2],[80,'mouse',3,'green'],[98,'bucket',2,'green'],[115,'wheel',3]],
    bricks: [[4,{ kind: 'cinder' }],[9,{ kind: 'cinder' }],[16,{ boost: true }],[19,{ springs: true }]],
    dialogue: [
      ['tom', 'Cinder bricks darken the soup factory walls. You cannot select them to steer, and they never recharge.'],
      ['bucket', 'They still stop you! Choose a colored brick to leave, and do not wait there for a button to wake up.'],
      ['koshi', 'I will use boosts and springs around the dead routes. Forty-five food points and 12 enemy points will return hot meals to the world.'],
    ],
  },
  {
    id: '1-18', name: 'Switchboard supper', concept: 'toggles', duration: 130, killGoal: 14,
    enemies: [[12,'mouse',4],[28,'wheel',3,'green'],[44,'ram',3,'green'],[61,'bucket',2],[78,'mouse',3,'blue'],[96,'wheel',3,'red'],[114,'mouse',4]],
    bricks: [[4,{ toggle: 2 }],[9,{ toggle: 2 }],[16,{ boost: true }],[19,{ conveyor: true }]],
    dialogue: [
      ['tom', 'Toggle bricks start disabled. Every successful selection of another ready brick counts down their switch!'],
      ['bucket', 'At zero, they become usable. The next successful selection disables them and starts their count again. These switches need two clicks!'],
      ['koshi', 'I will time my routes around the switches, earn 14 enemy points, and shut down your world-hunger machine. Supper is almost served!'],
    ],
  },
  {
    id: '1-19', name: 'A feast for the world', concept: 'portals', duration: 140, goal: 50, killGoal: 15,
    enemies: [[12,'mouse',7],[28,'wheel',5,'red'],[44,'ram',4,'green'],[60,'bucket',3],[77,'mouse',3,'blue'],[93,'wheel',3,'green'],[108,'mouse',3,'red'],[123,'bucket',3]],
    bricks: [[4,{ portal: 'purple' }],[3,{ portal: 'purple' }],[16,{ boost: true }],[19,{ toggle: 2 }]],
    dialogue: [
      ['tom', 'My last defense: paired Portals! Touch one and you appear at the matching color on the other side.'],
      ['bucket', 'Koshi emerges moving straight into the arena at his current speed. Portal trips do not count as selections or spend brick uses.'],
      ['koshi', 'Purple to purple or orange to orange, then steer onward! Fifty food points and 15 enemy points will break your final blockade.'],
      ['tom', 'My robots cannot hold every kitchen against a cat who refuses to give up...'],
      ['koshi', 'Then this is our route to victory. Strawberries, pretzels, bananas, cheese, chicken, fish, burgers: a feast for the whole world, not just me!'],
    ],
  },
  {
    id: '1-20', name: 'Bouncing breakfast', concept: 'robo ball', duration: 90, killGoal: 4,
    enemies: [[8,'ball',3],[26,'ball',3,'red'],[48,'ball',4]], weapons: [[22,'silver'],[52,'silver']],
    bricks: [[2,{ crumbler: 4 }],[12,{ crumbler: 4 }],[19,{ springs: true }]],
    dialogue: [
      ['tom', 'The feast was only the beginning! My Robo Balls guard the breakfast reserves deeper in the pantry.'],
      ['ball', 'I bounce in straight lines at 120 units per second, off walls and robots. No pauses: touching me costs a heart!'],
      ['koshi', 'I will intercept with a sword and earn 4 enemy points. A robot basketball is not a breakfast snack!'],
    ],
  },
  {
    id: '1-21', name: 'Cookie calling', concept: 'smiley cookie', duration: 75, goal: 35,
    enemies: [[6,'mouse',3],[26,'wheel',2],[48,'mouse',3,'red']], weapons: [[20,'bronze'],[44,'silver']],
    bricks: [[2,{ conveyor: true }],[12,{ slimed: true, slimeColor: 'green' }]],
    items: [[12,'smiley-cookie'],[36,'smiley-cookie'],[57,'smiley-cookie']],
    dialogue: [
      ['tom', 'My mice and wheels patrol the scattered food reserves. Ride the conveyor, but beware the sticky slime!'],
      ['koshi', 'A Smiley Cookie draws all food currently on the board toward me! I can keep moving while I eat, until that batch is gone.'],
      ['tom', 'It does not collect future food. Wait for a tasty batch before taking the cookie!'],
      ['koshi', 'Three cookies, plenty of snacks: I will recover 35 food points for the breakfast club.'],
    ],
  },
  {
    id: '1-22', name: 'Lunch against the clock', concept: 'stopwatches', duration: 18, goal: 35, killGoal: 3,
    food: [[2,'L3','B',18],[5,'L3','C',25],[8,'C3','L',30],[11,'L3','F',35],[14,'C3','H',40]],
    enemies: [[2,'mouse',4],[6,'mouse',3,'red'],[12,'mouse',3]], weapons: [[12,'silver'],[16,'silver']],
    bricks: [[2,{ crumbler: 4 }],[12,{ springs: true }]],
    events: [
      { time: 0, kind: 'item', type: 'stopwatch', x: .5, y: .5 },
      { time: 6, kind: 'item', type: 'stopwatch-green', x: .3, y: .5 },
      { time: 12, kind: 'item', type: 'stopwatch-blue', x: .7, y: .5 },
    ],
    dialogue: [
      ['tom', 'Only 18 seconds to rescue lunch and defeat my mice! Your timer is almost empty already.'],
      ['koshi', 'Stopwatches add time: red gives 10 seconds, green 30, blue 60. Their bonuses stack! The red one starts right beside me.'],
      ['mouse', 'The clock keeps counting down. Collect the other stopwatches before it runs out!'],
      ['koshi', 'With extra time I can gather 35 food points and earn 3 enemy points. Lunch will not be late!'],
    ],
  },
  {
    id: '1-23', name: 'Recharge the cutlery', concept: 'battery', duration: 120, killGoal: 12,
    enemies: [[0,'mouse',6],[30,'mouse',6,'red'],[55,'mouse',6],[80,'mouse',6,'red']], weapons: [],
    bricks: [[2,{ spawner: { kind: 'weapon', type: 'silver' } }],[12,{ slimed: true, slimeColor: 'green' }]],
    items: [[3,'battery'],[25,'battery'],[50,'battery']],
    dialogue: [
      ['tom', 'My mice are already on guard! Reach the silver-sword dispenser past the slime. Its first sword has only 5 attacks, but you need 12 enemy points!'],
      ['koshi', 'Batteries recharge a spent spawner when I touch it again. Each new visit spends one battery and immediately releases another sword.'],
      ['mouse', 'Staying on the dispenser does not recharge it again. Leave, collect the sword, then return with a battery!'],
      ['koshi', 'No loose swords or Boost shortcuts here. I must reuse that dispenser for more weapons and rescue our cutlery!'],
    ],
  },
  {
    id: '1-24', name: 'Pantry lullaby', concept: 'music box', duration: 90, goal: 30, killGoal: 4,
    enemies: [[8,'mouse',4],[24,'bucket',2],[44,'mouse',4,'red'],[64,'bucket',2]], weapons: [[22,'silver'],[50,'silver']],
    bricks: [[2,{ slimed: true, slimeColor: 'green' }],[12,{ conveyor: true }]],
    items: [[12,'music-box'],[32,'music-box'],[56,'music-box']],
    dialogue: [
      ['tom', 'My mice and bomb-throwing bucket will keep you away from the supper shelves!'],
      ['bucket', 'That Music Box puts robots to sleep for 5 seconds. Our movement and attacks pause while its notes play!'],
      ['koshi', 'I can use the quiet moment to collect food or strike with a sword. The music does not last forever, so I will plan my route first.'],
      ['tom', 'Recover 30 food points and earn 4 enemy points if you can stay awake through my pantry lullaby!'],
    ],
  },
  {
    id: '1-25', name: 'Eggplant mix-up', concept: 'eggplant', duration: 80, goal: 35,
    enemies: [[6,'mouse',3],[28,'wheel',3],[50,'mouse',3,'red']], weapons: [[20,'bronze'],[46,'silver']],
    bricks: [[2,{ spikes: true }],[12,{ warped: 10 }]],
    items: [[10,'eggplant'],[30,'eggplant'],[50,'eggplant']],
    dialogue: [
      ['tom', 'My mice and wheels guard Warped walls and spikes. I have mixed purple Eggplants into the food supply: each removes 10 food points!'],
      ['koshi', 'My food score cannot fall below zero, but losing a meal still delays the rescue. I will redirect around those purple traps.'],
      ['tom', 'You must finish with 35 food points, not merely collect that much before the Eggplants subtract it.'],
      ['koshi', 'There is enough good food even after a mistake. This time I will leave the Eggplants for you!'],
    ],
  },
  {
    id: '1-26', name: 'Saw through the blockade', concept: 'saw blade', duration: 110, killGoal: 6,
    enemies: [[8,'mouse',5],[32,'mouse',5,'red'],[60,'mouse',5]], weapons: [],
    bricks: [[2,{ boost: true }],[12,{ boost: true }],[19,{ boost: true }],[16,{ crumbler: 4 }]],
    items: [[5,'saw-blade'],[40,'saw-blade']],
    dialogue: [
      ['tom', 'Saw Blades can destroy your routes! Carry one into a brick and the whole brick turns into unclickable Cinder, including a larger group.'],
      ['koshi', 'Each saw works once. Goals are immune, but an ordinary or Boost brick is not. I must not cut away every useful launch point!'],
      ['mouse', 'There are no swords or weapon spawners. Only launches from the remaining Boost bricks can defeat us!'],
      ['koshi', 'I will spend the saw on a plain brick, preserve my Boost routes, and earn 6 enemy points to reopen the food road.'],
    ],
  },
  {
    id: '1-27', name: 'Snake at the snack rack', concept: 'robo snake', duration: 100, killGoal: 3,
    enemies: [[8,'snake',2],[32,'snake',2],[58,'snake',2,'red'],[78,'snake',1]],
    weapons: [[22,'silver'],[52,'silver']],
    bricks: [[2,{ springs: true }],[12,{ crumbler: 4 }]],
    dialogue: [
      ['tom', 'Robo Snakes, coil around the snack rack! Your four segments should block every hungry cat.'],
      ['snake', 'I follow the inner perimeter at 95 units per second. Only my head accepts sword or Boost hits!'],
      ['koshi', 'The three spiked body segments still hurt even during sleep or fear. I will intercept the head with a sword, not chase the tail.'],
      ['tom', 'Earn 3 enemy points to free the snack rack. My snakes will not make that easy!'],
    ],
  },
  {
    id: '1-28', name: 'A brighter buffet', concept: 'magical sunglasses', duration: 85, goal: 40,
    enemies: [[6,'wheel',3],[28,'mouse',3],[50,'wheel',3,'red']], weapons: [[20,'bronze'],[48,'silver']],
    bricks: [[2,{ crumbler: 2 }],[12,{ toggle: 2 }],[19,{ crumbler: 2 }]],
    items: [[8,'magic-sunglasses'],[30,'magic-sunglasses'],[55,'magic-sunglasses']],
    dialogue: [
      ['tom', 'My mice and wheels patrol the buffet. Short-lived Crumblers and disabled Toggle routes will slow you down!'],
      ['koshi', 'Magical Sunglasses let me select recharging bricks, exhausted Crumblers, and disabled Toggles for 10 seconds!'],
      ['tom', 'They do not make Cinder or Goal bricks selectable, and they do not remove dangerous contact effects.'],
      ['koshi', 'Another pair refreshes the effect. I will use those bright routes to recover 40 food points before the glasses fade!'],
    ],
  },
  {
    id: '1-29', name: 'Three-course kickoff', concept: 'soccer goals and balls', duration: 110, goalsGoal: 3,
    food: [], enemies: [[6,'mouse',3],[30,'wheel',2],[56,'mouse',3,'red']], weapons: [[20,'bronze'],[48,'silver']],
    bricks: [[2,{ kind: 'goal' }],[4,{ kind: 'goal' }],[12,{ kind: 'goal' }],[14,{ kind: 'goal' }],
      [19,{ kind: 'goal' }],[21,{ kind: 'goal' }],[23,{ kind: 'goal' }],
      [16,{ springs: true }],[18,{ conveyor: true }],[0,{}],[8,{}],[17,{}]],
    events: [0,18,36,54,72].map(time => ({ time, kind: 'object', type: 'soccer-ball', x: .5, y: .4 })),
    dialogue: [
      ['tom', 'My mice and wheels patrol the picnic grounds! Dodge them and score 3 goals before time runs out. Food and enemy points are not required.'],
      ['koshi', 'I kick a Soccer Ball by bumping it while moving. Off-center bumps change its direction; friction slows it until it stops.'],
      ['tom', 'The net faces the arena. Balls must enter between the posts; wide shots bounce. Goal bricks cannot be selected!'],
      ['koshi', 'Three wide goals, a Spring bounce and a conveyor route! I will aim through each ball and redirect before landing. Five balls give me two spare shots for our three-course picnic!'],
    ],
  },
  {
    id: '1-30', name: 'Stamp a snack shortcut', concept: 'ditto stamp', duration: 90, goal: 35,
    enemies: [[6,'mouse',3],[28,'ball',3],[52,'mouse',3,'red']], weapons: [[20,'bronze'],[48,'silver']],
    bricks: [[2,{ boost: true }],[12,{ conveyor: true }]],
    items: [[5,'ditto-stamp'],[35,'ditto-stamp']],
    dialogue: [
      ['tom', 'My mice and balls guard the snack delivery. One Boost route and a conveyor? You will never cover the whole pantry!'],
      ['koshi', 'A Ditto Stamp captures the properties of the first brick I stop on, then copies them onto my next landing brick. Its size stays the same!'],
      ['tom', 'Portals cannot supply or receive copies, Goals are immune, and Spring bounces cannot capture a source because you do not stop.'],
      ['koshi', 'I will land on the Boost brick first, then stamp a plain brick into another fast route. Recover 35 food points with my new shortcut!'],
    ],
  },
  {
    id: '1-31', name: 'Scare up some supper', concept: 'spooky mask', duration: 90, goal: 30, killGoal: 4,
    enemies: [[8,'mouse',4],[28,'ram',4],[50,'mouse',5,'red']],
    weapons: [[22,'silver'],[50,'silver']],
    bricks: [[2,{ spikes: true }],[12,{ springs: true }]],
    items: [[12,'spooky-mask'],[32,'spooky-mask'],[56,'spooky-mask']],
    dialogue: [
      ['tom', 'My mice and rams will stand firm between you and supper!'],
      ['ram', 'That Spooky Mask makes us flee slowly for 10 seconds. We cannot attack or hurt him while afraid!'],
      ['koshi', 'New arrivals are scared too, and another mask refreshes the effect. I can collect food or fight, but I must be ready when fear ends.'],
      ['tom', 'Thirty food points and 4 enemy points will free supper. Stop making frightening faces at my robots!'],
    ],
  },
  {
    id: '1-32', name: 'Fence the food depot', concept: 'barrier blocks', duration: 100, goal: 35, killGoal: 4,
    enemies: [[8,'bucket',3],[32,'ball',4,'red'],[58,'bucket',3]],
    weapons: [[22,'silver'],[52,'silver']],
    bricks: [[2,{ barrier: true }],[12,{ barrier: true }],[19,{ barrier: true }],
      [16,{ crumbler: 4 }],[18,{ springs: true }],[0,{}],[8,{}],[17,{}]],
    dialogue: [
      ['tom', 'Robo Balls and Buckets, guard the food depot! Bounce and bombard your way past Koshi.'],
      ['bucket', 'Selecting a Barrier brick grows a fence straight into the arena until it reaches a wall or another fence. Robots and flying bombs bounce off it!'],
      ['koshi', 'I pass through freely. Selecting its brick again after cooldown retracts the fence, so I can change the protected routes.'],
      ['tom', 'Use your fences to recover 35 food points and earn 4 enemy points. That depot is still mine!'],
    ],
  },
  {
    id: '1-33', name: 'Pumpkin pantry patrol', concept: 'robo jackolantern', duration: 100, killGoal: 4,
    enemies: [[8,'jackolantern',2],[30,'jackolantern',2],[52,'jackolantern',2,'red'],[74,'jackolantern',2]],
    weapons: [[22,'silver'],[52,'silver']],
    bricks: [[2,{ barrier: true }],[12,{ barrier: true }],[19,{ barrier: true }],[16,{ toggle: 2 }]],
    dialogue: [
      ['tom', 'Robo Jackolanterns, light up the pumpkin pantry! Let no cat approach the food reserves.'],
      ['jackolantern', 'I wander slowly, warn for half a second, then stomp every 4 seconds. A square ring of fire grows outward from each stomp!'],
      ['koshi', 'Bricks and Barrier fences stop the fire, but other robots do not. Defeating the pumpkin extinguishes its waves. I will set fences and strike with a sword.'],
      ['tom', 'Earn 4 enemy points to clear the pumpkin pantry. Watch for that warning before you cross the fire!'],
    ],
  },
  {
    id: '1-34', name: 'The final countdown feast', concept: 'boom helmet and boom times', duration: 100, goal: 35,
    activationLimit: 6, enemies: [[6,'mouse',3],[28,'wheel',3],[52,'mouse',4,'red']],
    weapons: [[20,'bronze'],[48,'silver']],
    bricks: [[2,{ warped: 10 }],[12,{ conveyor: true }]],
    events: [
      { time: 0, kind: 'item', type: 'boom-time-blue', x: .5, y: .5 },
      { time: 12, kind: 'item', type: 'boom-time-green', x: .3, y: .5 },
      { time: 24, kind: 'item', type: 'boom-time-red', x: .7, y: .5 },
      { time: 42, kind: 'item', type: 'boom-time-blue', x: .5, y: .3 },
    ],
    dialogue: [
      ['tom', 'My mice and wheels guard Warped conveyors! A Boom Helmet begins with 6 charges when you press Start. Every successful brick selection spends one, even a midair redirect!'],
      ['koshi', 'At zero it explodes immediately. Hearts cannot save me, so I must collect Boom Times before I spend my last charge!'],
      ['tom', 'Red adds 1 charge, green 3, blue 8. Those bomb clocks do not add level time. Failed clicks and physical brick contacts cost no charges.'],
      ['koshi', 'The first blue clock is beside me. I will plan each route, collect more charges, and recover 35 food points for the world\'s final countdown feast!'],
    ],
  },
].map((entry, index) => {
  const food = entry.food ?? CAMPAIGN_FOOD_ORDER.map((type, i) => [
    3 + Math.floor(i * (entry.duration - 12) / 6),
    ['L3', 'L3', 'C3', 'L3', 'C3', 'R3', 'S'][i], type, Math.min(25, entry.duration - (3 + Math.floor(i * (entry.duration - 12) / 6))),
  ]);
  const introduced = {
    crumblers: 'crumbler', slime: 'slimed', spikes: 'spikes', springs: 'springs',
    conveyers: 'conveyor', 'warped bricks': 'warped', boost: 'boost',
    spawners: 'spawner', cinder: 'kind', toggles: 'toggle', portals: 'portal',
  }[entry.concept];
  let placements = entry.bricks;
  if (introduced) {
    const newTypes = entry.bricks.filter(([, attributes]) => attributes[introduced]);
    const returning = entry.bricks.filter(([, attributes]) => !attributes[introduced]);
    // Three interior groups showcase the new feature; the fourth stays ordinary.
    placements = [2, 12, 19].map((id, i) => [id, { ...newTypes[i % newTypes.length][1] }]);
    const returningIds = [16, 18, 20, 22];
    if (introduced === 'portal') {
      placements = [[2, { portal: 'purple' }], [19, { portal: 'purple' }],
        [12, { portal: 'orange' }], [16, { portal: 'orange' }]];
      returningIds.shift();
      placements.push([returningIds[0], Object.assign({}, ...returning.map(([, attributes]) => attributes))]);
    } else {
      placements.push(...returning.map(([, attributes], i) => [returningIds[i], attributes]));
    }
  }
  const members = index >= 19 ? [[2,4],[12,14], index % 2 ? [19,21] : [19,21,23]]
    : introduced ? [[2,4],[12,14],[17,19,21],[3,5]]
    : index % 2 ? [[4,6],[3,1],[20,22],[11,13,15]] : [[0,2],[7,5],[12,14],[19,21,23]];
  const brickGroups = members.map(members => ({
    owner: introduced && members[0] === 17 ? 19 : index === 0 && members[0] === 0 ? 2 : members[0], members,
  }));
  if (introduced === 'kind') {
    for (const group of brickGroups.slice(0, 3)) {
      placements.push(...group.members.filter(id => id !== group.owner).map(id => [id, { kind: 'cinder' }]));
    }
  }
  const brickTypes = placements.map(([id, attributes]) => campaignBrick(id, attributes));
  const foodPoints = food.reduce((sum, [, method, type]) => sum + (method === 'S' ? 1 : Number(method.slice(1))) * FOODS[type].value, 0)
    + brickTypes.reduce((sum, brick) => sum + (brick.spawner?.kind === 'food' ? FOODS[brick.spawner.type].value : 0), 0);
  const cast = [...new Set([
    ...entry.dialogue.map(([speaker]) => speaker).filter(speaker => !['koshi', 'tom'].includes(speaker)),
    ...entry.enemies.map(([, type]) => type),
  ])].slice(0, 2);
  const shieldedObjective = entry.killGoal > 0 && entry.enemies.some(([, , , shield]) => shield);
  const unfinishedShieldHits = Math.max(0, ...entry.enemies.map(([, , , shield]) => (SHIELDS[shield]?.hits ?? 1) - 1));
  // Leave 50% spare attacks (at least one sword), plus damage sunk into an unfinished shield.
  const attackBudget = (entry.killGoal ?? 0) + Math.max(5, Math.ceil((entry.killGoal ?? 0) / 2)) + unfinishedShieldHits;
  const swordCount = Math.ceil(attackBudget / SWORDS.silver.uses);
  const bufferedWeapons = shieldedObjective ? Array.from({ length: swordCount }, (_, i) => [
    Math.round(entry.enemies[0][0] + 12 + i * (entry.duration - 25 - entry.enemies[0][0] - 12) / (swordCount - 1)), 'silver',
  ]) : null;
  const weapons = entry.weapons ?? bufferedWeapons ?? (entry.survive || !entry.killGoal
    ? [[entry.enemies[0][0] + 14, 'bronze']]
    : [[entry.enemies[0][0] + 12, 'silver'], [Math.floor(entry.duration * .6), 'silver'],
      ...(entry.killGoal > 10 ? [[entry.duration - 22, 'silver']] : [])]);
  if (index >= 10 && index < 19 && entry.killGoal > 0 && !brickTypes.some(brick => brick.boost)) {
    weapons.push([Math.floor(entry.duration / 3), 'bronze'], [Math.floor(entry.duration * 2 / 3), 'bronze']);
    weapons.sort((a, b) => a[0] - b[0]);
  }
  const catBlockCarrier = [2, 5, 8].includes(index);
  return {
    id: entry.id,
    name: entry.name, concept: entry.concept, duration: entry.duration,
    goal: entry.goal ?? 0, killGoal: entry.killGoal ?? 0, survive: entry.survive ?? false,
    heartCost: index < 3 || foodPoints === 0 ? Infinity : Math.ceil(foodPoints / 5),
    brickSet: index === 0 ? 1 : 3, brickTypes, brickGroups, food, enemies: entry.enemies, items: entry.items ?? [],
    ...(index < 10 ? {
      items: catBlockCarrier || entry.catBlock ? entry.items ?? []
        : [...(entry.items ?? []), [Math.floor(entry.duration / 2), 'cat-block']].sort((a, b) => a[0] - b[0]),
      ...(catBlockCarrier ? {
        enemies: entry.enemies.map((event, wave) => wave === 0
          ? [event[0], event[1], event[2], event[3], { carriesCatBlock: true }] : event),
      } : {}),
      catBlock: entry.catBlock ?? { description: catBlockCarrier
        ? 'An enemy in the first patrol carries the Cat Block. Defeat the marked enemy, then collect the block it drops.'
        : 'A Cat Block appears at a random location halfway through the level. Collect it to keep it.' },
    } : {}),
    weapons,
    ...(entry.events ? { events: entry.events } : {}),
    ...(entry.goalsGoal ? { goalsGoal: entry.goalsGoal } : {}),
    ...(entry.activationLimit ? { activationLimit: entry.activationLimit } : {}),
    cutscene: story(index < 10 ? 'garden' : 'workshop', entry.dialogue, cast),
  };
});

// World 3 (Robot Foundry) uses its own builder so the generated World 1-2 layouts stay unchanged.
const FOUNDRY_KINDS = { 0: 'slow', 8: 'slow', 17: 'slow', 4: 'fast', 13: 'fast', 21: 'fast' };
// Each layout has 21 starting blocks: three doubles (14%) and one triple (5%).
const FOUNDRY_LAYOUTS = {
  x: [[2, 4], [12, 14], [19, 21], [16, 18, 20]],
  y: [[3, 5], [13, 15], [18, 20], [2, 4, 6]],
  z: [[5, 7], [20, 22], [2, 4], [13, 15, 17]],
};
// Fixed food spots stay clear of the quadrant objects and Koshi's starting point in every orientation.
const FOUNDRY_FOOD_SPOTS = [
  [[.35, .5], [.5, .35], [.65, .5]], [[.5, .2], [.15, .5], [.85, .5]], [[.5, .65], [.35, .5], [.5, .8]],
  [[.5, .35], [.85, .5], [.5, .8]], [[.15, .5], [.5, .2], [.65, .5]], [[.5, .65], [.5, .2], [.35, .5]],
];
const foundryTime = (duration, i) => 3 + Math.floor(i * (duration - 12) / 6);
const randomFood = duration => CAMPAIGN_FOOD_ORDER.map((type, i) => [foundryTime(duration, i),
  ['L3', 'L3', 'C3', 'L3', 'C3', 'R3', 'S'][i], type, Math.min(25, duration - foundryTime(duration, i))]);
const placedFood = duration => CAMPAIGN_FOOD_ORDER.flatMap((type, i) => {
  const time = foundryTime(duration, i);
  return (type === 'H' ? [[.5, .65]] : FOUNDRY_FOOD_SPOTS[i % FOUNDRY_FOOD_SPOTS.length]).map(([x, y]) =>
    ({ time, kind: 'food', type, x, y, lifetime: Math.min(25, duration - time) }));
});
const placed = (kind, entries) => entries.map(([time, type, x, y, extra]) => ({ time, kind, type, x, y, ...extra }));
const QUADRANTS = [[.22, .25], [.78, .25], [.22, .75], [.78, .75]];
const FOUNDRY_LEVEL_DATA = [
  {
    id: '1-35', name: 'Tom\'s foundry kickoff', concept: 'robo goalies', duration: 150, goalsGoal: 5, layout: 'x',
    enemies: [[1,'goalie',2],[20,'mouse',3],[40,'goalie',1],[60,'mouse',3],[80,'goalie',1,'red'],[100,'wheel',2]],
    weapons: [[16,'bronze'],[50,'silver'],[95,'bronze']],
    bricks: [[2,{ kind: 'goal' }],[12,{ kind: 'goal' }],[19,{ kind: 'goal' }],[16,{ springs: true }],[5,{ crumbler: 4 }]],
    items: [[30,'music-box'],[90,'music-box']],
    events: placed('object', [[6,'soccer-ball',.35,.35],[22,'soccer-ball',.65,.65],[38,'soccer-ball',.65,.35],
      [54,'soccer-ball',.35,.65],[70,'soccer-ball',.5,.25],[86,'soccer-ball',.5,.75],[102,'soccer-ball',.3,.5],[118,'soccer-ball',.7,.5]]),
    dialogue: [
      ['tom', 'Quack quack! Surprised, Koshi? I am Tom the Duck, master of the Robot Foundry. Every robot you have battled was built here, and soon my machines will rule the whole world!'],
      ['koshi', 'So you are behind it all! Your robots keep stealing the world\'s food. I will shut down your factory, save the world, and taste every snack you have hidden away.'],
      ['goalie', 'Robo Goalies guard the Goal bricks. We slide across each goal mouth to block soccer balls. We cannot hurt you, but we never stop defending!'],
      ['koshi', 'A sword can clear a goalie away, and a Music Box puts robots to sleep. I will score 5 goals before time runs out, then celebrate with a burger!'],
    ],
  },
  {
    id: '1-36', name: 'Painting the pancake path', concept: 'paint brushes', duration: 100, goal: 40, layout: 'y',
    enemies: [[6,'mouse',3],[26,'wheel',2],[48,'ram',2],[70,'mouse',1,'red']],
    weapons: [[20,'bronze'],[60,'bronze']],
    bricks: [[18,{ conveyor: true }],[23,{ crumbler: 3 }]],
    items: [[5,'paint-wide-blue'],[18,'paint-pencil-blue'],[32,'paint-roller-blue'],[40,'stopwatch'],
      [50,'paint-wide-red'],[64,'paint-pencil-red'],[80,'paint-roller-red']],
    dialogue: [
      ['tom', 'My Foundry painted these bricks for my robots! Robo Mice and Wheels, keep that hungry cat away from my pancake stash.'],
      ['koshi', 'I found Paintbrushes! The next bricks I touch change color: blue paint makes a brick Slow with a 15 second cooldown, and red paint makes it Fast at 3 seconds.'],
      ['tom', 'A thin brush paints 1 brick, a wide brush 3 and a roller 5. My workers are only delivering blue paint right now. Enjoy waiting, kitty!'],
      ['koshi', 'Then I will save blue for bricks I rarely need and grab the red brushes when they arrive later. Fast routes mean 40 food points of pancakes for me!'],
    ],
  },
  {
    id: '1-37', name: 'Caped cat cafe', concept: 'kitty cape', duration: 80, survive: true, layout: 'z',
    enemies: [[4,'mouse',4],[14,'wheel',3],[26,'ball',2],[36,'ram',2],[48,'mouse',3],[58,'snake',1],[62,'ball',1,'red']],
    weapons: [[18,'bronze'],[50,'silver']],
    bricks: [[20,{ springs: true }],[5,{ warped: 10 }]],
    items: [[8,'kitty-cape'],[22,'spooky-mask'],[30,'kitty-cape'],[40,'paint-roller-red'],[52,'kitty-cape'],[70,'kitty-cape']],
    dialogue: [
      ['tom', 'No more snacking! My robots will swarm this cafe until your ninth life runs out. Mice, wheels, balls and rams, attack!'],
      ['koshi', 'That is a lot of robots... but look, a Kitty Cape! Wearing it doubles my speed for 10 seconds, even while I am already flying across the arena.'],
      ['tom', 'Speed will not save you forever. Another cape only refreshes the 10 seconds. It never stacks!'],
      ['koshi', 'Then I will dash from cape to cape and dodge until the clock hits zero. Survive 80 seconds, then the cafe\'s cakes are all mine!'],
    ],
  },
  {
    id: '1-38', name: 'Laser light lunch', concept: 'laser turret', duration: 120, killGoal: 15, layout: 'x',
    enemies: [[4,'mouse',4],[12,'wheel',3],[24,'ram',3],[36,'ball',3],[50,'mouse',4],[62,'bucket',2],
      [74,'snake',2],[86,'mouse',3],[98,'ball',1,'red'],[104,'ram',1]],
    weapons: [[30,'bronze'],[80,'bronze']],
    bricks: [[2,{ turret: 'laser' }],[5,{ turret: 'laser' }],[22,{ turret: 'laser' }],[16,{ toggle: 2 }],
      [19,{ slimed: true, slimeColor: 'green' }]],
    items: [[20,'battery'],[45,'battery'],[55,'music-box'],[70,'battery'],[95,'battery']],
    dialogue: [
      ['tom', 'My assembly line never stops! Twenty-six robots will pour into the lunch hall. You cannot sword them all, Koshi.'],
      ['koshi', 'I do not need to. A blue Laser Turret brick puts me inside a protective dome. I click to aim, and the beam hits every robot along its line!'],
      ['tom', 'Each turret gives only 3 shots or 10 seconds, and it works once. Without a Battery, it stays empty!'],
      ['koshi', 'Batteries are rolling off your conveyor belts too. I will recharge the turrets, blast 15 enemy points of robots, then raid the lunch counter.'],
    ],
  },
  {
    id: '1-39', name: 'Blocked buffet', concept: 'obstructions', duration: 100, goal: 35, killGoal: 4, layout: 'y',
    enemies: [[6,'mouse',3],[20,'wheel',2],[40,'ball',2],[60,'mouse',2],[75,'ram',1,'red']],
    bricks: [[3,{ portal: 'purple' }],[18,{ portal: 'purple' }],[23,{ spikes: true }]],
    events: [
      ...placed('object', QUADRANTS.map(([x, y], i) => [0, i % 3 ? 'obstruction-diamond' : 'obstruction-circle', x, y])),
      ...placedFood(100),
      ...placed('weapon', [[14,'bronze',.5,.2],[50,'silver',.5,.8]]),
      ...placed('item', [[30,'kitty-cape',.15,.5],[70,'kitty-cape',.85,.5]]),
    ],
    dialogue: [
      ['tom', 'I have bolted steel Obstructions to the buffet floor. Nothing can break them! Let my mice and wheels corner you.'],
      ['koshi', 'Obstructions block me and the robots alike. When I hit one I slide along its edge, so I must aim around them to reach the food.'],
      ['tom', 'My wheels turn back when they bump into them too. Collect 35 food points and earn 4 enemy points... if you can find a path!'],
      ['koshi', 'A Kitty Cape will help me zip around the corners. Strawberries, cheese and fish, here I come!'],
    ],
  },
  {
    id: '1-40', name: 'Snail-paced soup', concept: 'robo snail', duration: 100, goal: 35, killGoal: 3, layout: 'z',
    enemies: [[4,'robo-snail',1],[10,'mouse',3],[30,'wheel',2],[40,'robo-snail',1],[55,'mouse',3],[70,'robo-snail',1]],
    weapons: [[22,'bronze'],[60,'bronze']],
    bricks: [[5,{ crumbler: 3 }],[20,{ conveyor: true }],[23,{ slimed: true, slimeColor: 'red' }]],
    items: [[35,'magic-sunglasses'],[75,'magic-sunglasses']],
    dialogue: [
      ['tom', 'Meet my slowest invention, the Robo Snail! Let it crawl around my soup kitchen while my mice guard the pots.'],
      ['robo-snail', 'Touch me and I hurt you. Defeat me and every brick cooldown freezes for 20 seconds. Bricks you use during the freeze wait until it ends to recharge!'],
      ['koshi', 'So beating a snail slows me down. I will earn 3 enemy points from the mice instead, and Magical Sunglasses let me select bricks even while they recharge.'],
      ['tom', 'You still need 35 food points of soup. Take your time... my snails certainly will!'],
    ],
  },
  {
    id: '1-41', name: 'Pinball pantry', concept: 'bumpers', duration: 100, goal: 40, layout: 'x',
    enemies: [[6,'mouse',3],[24,'ball',2],[44,'wheel',2],[60,'bucket',1],[75,'mouse',2],[85,'ball',1,'red']],
    bricks: [[16,{ springs: true }],[7,{ barrier: true }],[22,{ barrier: true }]],
    events: [
      ...placed('object', [[0,'bumper-red',.3,.3],[0,'bumper-blue',.7,.3],[0,'bumper-green',.3,.7],[0,'bumper-red',.7,.7]]),
      ...placedFood(100),
      ...placed('weapon', [[18,'bronze',.5,.2],[55,'silver',.5,.8]]),
      ...placed('item', [[35,'smiley-cookie',.15,.5],[72,'smiley-cookie',.85,.5]]),
    ],
    dialogue: [
      ['tom', 'Welcome to my pinball pantry! Bumpers are bolted across the floor, and my mice and balls are ready to play.'],
      ['koshi', 'When I hit a Bumper I bounce away. Red bumpers launch me 25% faster, green ones keep my speed, and blue ones slow me to 75%.'],
      ['tom', 'Bounce around wildly and you will never reach 40 food points of treats!'],
      ['koshi', 'Or I can plan bank shots and bounce straight into dinner. A Smiley Cookie will pull every snack on the board right to me.'],
    ],
  },
  {
    id: '1-42', name: 'Bubble tea trouble', concept: 'bubbles', duration: 110, goal: 25, killGoal: 5, layout: 'y',
    enemies: [[6,'mouse',3],[20,'ram',2],[36,'ball',2],[52,'mouse',3],[68,'wheel',2],[84,'ram',1,'green']],
    bricks: [[7,{ warped: 10 }],[18,{ boost: true }]],
    events: [
      ...placed('object', [[0,'bumper-green',.15,.25],[0,'bumper-green',.85,.75],[0,'bubble-green',.3,.3],
        [15,'bubble-blue',.7,.7],[30,'bubble-red',.7,.3],[50,'bubble-green',.3,.7],[70,'bubble-blue',.3,.3],[90,'bubble-red',.7,.7]]),
      ...placedFood(110),
      ...placed('weapon', [[16,'bronze',.5,.2],[45,'silver',.5,.8],[75,'bronze',.85,.5]]),
      ...placed('item', [[40,'music-box',.5,.65]]),
    ],
    dialogue: [
      ['tom', 'Bubbles float through my bottling plant! Trap that cat while my mice and rams close in.'],
      ['koshi', 'Touching a Bubble pulls me to its center and holds me: blue for 5 seconds, green for 3 and red for 1. Robots can still reach me, but I can still swing my sword.'],
      ['tom', 'Each bubble pops after one catch, and my Bumpers will bounce you right into them!'],
      ['koshi', 'Then I will pop them when the coast is clear. 25 food points and 5 enemy points, then bubble tea for everyone!'],
    ],
  },
  {
    id: '1-43', name: 'Fireball fry-up', concept: 'fireball turret', duration: 120, killGoal: 14, layout: 'z',
    enemies: [[4,'mouse',4],[14,'bucket',2],[26,'ram',3],[40,'ball',3],[54,'mouse',4],[66,'jackolantern',1],
      [78,'wheel',3],[90,'mouse',3],[100,'ram',1,'red']],
    weapons: [[25,'bronze'],[70,'bronze']],
    bricks: [[5,{ turret: 'fireball' }],[12,{ turret: 'fireball' }],[23,{ turret: 'fireball' }],[20,{ crumbler: 3 }],[3,{ springs: true }]],
    items: [[40,'battery'],[60,'spooky-mask'],[80,'battery']],
    dialogue: [
      ['tom', 'My mice and Robo Buckets are lining up for the grand assembly! Twenty-four robots, and nowhere for you to hide.'],
      ['koshi', 'A red Fireball Turret works like the laser dome: 3 shots or 10 seconds. Each fireball explodes and damages every robot near the blast.'],
      ['tom', 'Each turret fires once per attempt. Only a Battery recharges it, and I built just 2 of them!'],
      ['koshi', 'Then I will wait for crowds before I fire. 14 enemy points, then a fish fry-up for dinner!'],
    ],
  },
  {
    id: '1-44', name: 'Demolition dinner', concept: 'destructible obstructions', duration: 110, goal: 30, killGoal: 4, layout: 'x',
    enemies: [[6,'mouse',3],[18,'wheel',2],[34,'ball',2],[50,'mouse',3],[66,'ram',1,'red'],[80,'bucket',1]],
    bricks: [[7,{ turret: 'fireball' }],[2,{ toggle: 2 }],[16,{ slimed: true, slimeColor: 'green' }]],
    events: [
      ...placed('object', QUADRANTS.map(([x, y], i) => [0, i % 3 ? 'obstruction-diamond' : 'obstruction-circle', x, y,
        { destructible: i % 2 === 0 }])),
      ...placedFood(110),
      ...placed('weapon', [[16,'bronze',.5,.2],[55,'silver',.5,.8]]),
      ...placed('item', [[30,'battery',.15,.5],[45,'paint-wide-red',.5,.65],[70,'battery',.85,.5]]),
    ],
    dialogue: [
      ['tom', 'I rebuilt my dining hall walls! My mice and wheels will trap you between them.'],
      ['koshi', 'Some of these Obstructions are destructible. They carry a TNT sign, and any fireball blast that touches one breaks the whole wall instantly!'],
      ['tom', 'Walls without a TNT sign stay put. You have only 1 Fireball Turret, kitty, and just 2 Batteries will roll out!'],
      ['koshi', 'Then every shot must hit walls and robots together. 30 food points and 4 enemy points, and a red Paintbrush will speed up my routes!'],
    ],
  },
  {
    id: '1-45', name: 'Surprise wall supper', concept: 'appearing obstructions', duration: 90, survive: true, layout: 'y',
    enemies: [[4,'mouse',3],[14,'wheel',2],[30,'robo-snail',1],[40,'ram',2],[48,'ram',1,'blue'],[55,'ball',2],[70,'mouse',3]],
    bricks: [[13,{ springs: true }],[7,{ conveyor: true }]],
    events: [
      ...placed('object', [[10,'obstruction-circle',...QUADRANTS[0]],[25,'obstruction-diamond',...QUADRANTS[3]],
        [40,'obstruction-circle',...QUADRANTS[1]],[55,'obstruction-diamond',...QUADRANTS[2]]]),
      ...placedFood(90),
      ...placed('weapon', [[14,'bronze',.5,.2],[48,'silver',.5,.8]]),
      ...placed('item', [[30,'music-box',.5,.65],[60,'spooky-mask',.5,.35]]),
    ],
    dialogue: [
      ['tom', 'My crane can drop new Obstructions anywhere it likes! Stand underneath one and you are flattened instantly, hearts or not.'],
      ['koshi', 'A twinkling preview warns me 2 seconds before each wall lands. I just have to move out of the marked space in time!'],
      ['tom', 'Robots and snacks caught underneath are crushed too. Survive 90 seconds of my mice and wheels, if you can!'],
      ['koshi', 'Eyes open, paws moving. When the timer hits zero, supper is served!'],
    ],
  },
  {
    id: '1-46', name: 'Stampede steakhouse', concept: 'robo cows', duration: 120, killGoal: 8, layout: 'x',
    enemies: [[4,'robo-cow',1],[10,'mouse',2],[20,'robo-cow',1],[30,'ball',2],[45,'robo-cow',1,'red'],[55,'mouse',2],
      [70,'robo-cow',1],[85,'ball',1]],
    weapons: [[40,'wood']],
    bricks: [[2,{ boost: true }],[7,{ boost: true }],[22,{ boost: true }],[12,{ barrier: true }],[23,{ barrier: true }]],
    items: [[35,'music-box'],[60,'kitty-cape']],
    dialogue: [
      ['tom', 'Robo Cows, graze on Koshi\'s bricks! Every brick you munch turns to useless cinder.'],
      ['robo-cow', 'Moo. I walk the edge of the board, stop, and eat the brick under my hooves. After 5 seconds it becomes Cinder. Barrier fences turn me around!'],
      ['koshi', 'Only 1 wood sword here, so my 3 Boost bricks are my best weapons. A Boost launch smashes robots... if the cows do not eat those bricks first.'],
      ['tom', 'Earn 8 enemy points with your little rockets. My cows are hungry, and so am I!'],
    ],
  },
  {
    id: '1-47', name: 'Unicorn dessert dash', concept: 'robo unicorns', duration: 120, goal: 45, layout: 'z',
    enemies: [[2,'robo-unicorn',1],[12,'mouse',2],[30,'robo-unicorn',1],[55,'mouse',3],[62,'robo-unicorn',1,'green'],[80,'ball',2]],
    food: [5, 15, 25, 35, 45, 55, 65, 75, 85, 95].map((time, i) =>
      [time, i % 2 ? 'C3' : 'L3', ['S', 'P', 'B', 'C', 'L', 'F', 'H', 'L', 'C', 'F'][i], 20]),
    weapons: [[14,'bronze'],[50,'silver']],
    bricks: [[20,{ spawner: { kind: 'food', type: 'H', lifetime: 25 } }],[5,{ springs: true }],[23,{ crumbler: 4 }]],
    items: [[15,'eggplant'],[40,'eggplant'],[50,'smiley-cookie'],[65,'eggplant'],[90,'eggplant']],
    dialogue: [
      ['tom', 'Behold my finest invention, the Robo Unicorn! It eats every snack it can see. Your dessert will vanish before you can taste it!'],
      ['robo-unicorn', 'I pause to aim at the nearest food, then charge and gobble it up. When no food is left, I turn red and race around even faster!'],
      ['koshi', 'Hey, those desserts are mine! I must grab food before the unicorns do, and dodge the Eggplants. Each one takes away 10 food points.'],
      ['tom', 'Collect 45 food points if you can. My unicorns are already drooling!'],
      ['koshi', 'A Smiley Cookie pulls every snack on the board straight to me. Dessert first, then I save the world!'],
    ],
  },
  {
    id: '1-48', name: 'Copycat showdown', concept: 'robo koshi', duration: 110, goal: 30, killGoal: 4, layout: 'y',
    enemies: [[3,'robo-koshi',1],[10,'mouse',3],[25,'wheel',2],[40,'robo-koshi',1],[55,'mouse',1,'red'],[70,'ram',2],[85,'robo-koshi',1]],
    weapons: [[16,'bronze'],[50,'silver'],[80,'bronze']],
    bricks: [[3,{ portal: 'orange' }],[18,{ portal: 'orange' }],[13,{ springs: true }]],
    items: [[20,'kitty-cape'],[45,'music-box'],[65,'kitty-cape']],
    dialogue: [
      ['tom', 'You wrecked my whole foundry, Koshi! So I built my ultimate robot... a perfect copy of YOU!'],
      ['robo-koshi', 'Beep. I am Robo Koshi. One second after I arrive, I race to where you stood and then follow your exact path, a few seconds behind you. Touch me and you get hurt!'],
      ['koshi', 'A copycat that chases my own trail? Then I must never double back. Portals and Springs will send me somewhere new, and a Kitty Cape will pull me far ahead.'],
      ['tom', 'Collect 30 food points and earn 4 enemy points while your shadow hunts you down. Quack!'],
      ['koshi', 'A sword works on copies too. Once this foundry falls, the whole world gets a feast, and I get first helpings!'],
    ],
  },
].map(entry => {
  const groups = FOUNDRY_LAYOUTS[entry.layout];
  const brickTypes = entry.bricks.flatMap(([id, attributes]) =>
    (attributes.kind === 'goal' ? groups.find(group => group[0] === id) ?? [id] : [id])
      .map(member => campaignBrick(member, { kind: FOUNDRY_KINDS[member] ?? 'normal', ...attributes })));
  const events = entry.events ?? [];
  const food = entry.food ?? (events.some(event => event.kind === 'food') ? [] : randomFood(entry.duration));
  const foodPoints = food.reduce((sum, [, method, type]) => sum + (method === 'S' ? 1 : Number(method.slice(1))) * FOODS[type].value, 0)
    + events.reduce((sum, event) => sum + (event.kind === 'food' ? FOODS[event.type].value : 0), 0)
    + brickTypes.reduce((sum, brick) => sum + (brick.spawner?.kind === 'food' ? FOODS[brick.spawner.type].value : 0), 0);
  const cast = [...new Set([
    ...entry.dialogue.map(([speaker]) => speaker).filter(speaker => !['koshi', 'tom'].includes(speaker)),
    ...entry.enemies.map(([, type]) => type),
  ])].slice(0, 2);
  return {
    id: entry.id,
    name: entry.name, concept: entry.concept, duration: entry.duration,
    goal: entry.goal ?? 0, killGoal: entry.killGoal ?? 0, survive: entry.survive ?? false,
    // At most five hearts even if every food point is collected.
    heartCost: Math.ceil(foodPoints / 5),
    brickSet: 3, brickTypes, brickGroups: groups.map(members => ({ owner: members[0], members })),
    food, enemies: entry.enemies, items: entry.items ?? [], weapons: entry.weapons ?? [],
    ...(events.length ? { events } : {}),
    ...(entry.goalsGoal ? { goalsGoal: entry.goalsGoal } : {}),
    cutscene: story('foundry', entry.dialogue, cast),
  };
});

// World 3S (Tom's Gauntlet) is an optional challenge branch from World 2. Each level declares its own
// brick groups and slow/fast colors; static objects sit on QUADRANTS so placed spawns stay reachable.
const CHALLENGE_SPOTS = [[.5, .2], [.85, .5], [.5, .8], [.15, .5], [.5, .35], [.5, .65]];
const SOCCER_SPOTS = [[.35, .35], [.65, .65], [.65, .35], [.35, .65], [.5, .25], [.5, .75], [.3, .5], [.7, .5]];
const spread = (kind, entries, start = 0) => placed(kind, entries.map(([time, type], i) =>
  [time, type, ...CHALLENGE_SPOTS[(i + start) % CHALLENGE_SPOTS.length]]));
const soccerBalls = times => placed('object', times.map((time, i) => [time, 'soccer-ball', ...SOCCER_SPOTS[i % SOCCER_SPOTS.length]]));
const atQuadrants = entries => placed('object', entries.map(([time, type, quadrant, extra]) => [time, type, ...QUADRANTS[quadrant], extra]));
const CHALLENGE_LEVEL_DATA = [
  {
    id: '1-49', name: 'Goalie gauntlet', concept: 'goalie gauntlet', duration: 150, goalsGoal: 6,
    groups: [[18, 16, 14], [15, 17], [2, 4], [7, 5], [10, 0]],
    kinds: { 24: 'slow', 7: 'slow', 23: 'slow', 2: 'fast', 12: 'fast', 21: 'fast' },
    bricks: [[18,{ kind: 'goal' }],[15,{ kind: 'goal' }],[10,{ springs: true }],[2,{ conveyor: true, conveyorDirection: 'clockwise' }],[23,{ crumbler: 3 }]],
    enemies: [[1,'goalie',2],[3,'robo-cow',1],[12,'mouse',3],[30,'goalie',1,'red'],[45,'robo-cow',1],[60,'mouse',3],
      [80,'goalie',1],[95,'robo-cow',1,'green'],[110,'mouse',2]],
    events: [
      ...atQuadrants([[0,'bumper-red',1],[0,'bumper-blue',2]]),
      ...soccerBalls([6, 20, 34, 48, 62, 76, 90, 104, 118]),
      ...placedFood(150),
      ...spread('weapon', [[20,'bronze'],[45,'wood'],[70,'silver'],[95,'silver'],[115,'bronze']]),
      ...spread('item', [[35,'kitty-cape'],[90,'kitty-cape']], 3),
    ],
    dialogue: [
      ['tom', 'Quack! So you found my secret Gauntlet. I am Tom the Duck, ruler of every robot in the world, and no cat has ever left here with a single snack!'],
      ['koshi', 'Your robots have been stealing food all over the world. I took the hard road to stop you, so bring on your toughest machines!'],
      ['goalie', 'Robo Goalies guard both goal mouths, and Robo Cows graze the edges, turning bricks into cinder. Goal bricks never burn, so we defend forever!'],
      ['koshi', 'The red Bumper flings balls faster and the blue one slows them. I will bank shots off them, score 6 goals, then grab a hamburger!'],
    ],
  },
  {
    id: '1-50', name: 'Unicorn smorgasbord', concept: 'unicorn buffet', duration: 110, goal: 60,
    groups: [[22, 20], [0, 2, 4], [13, 15], [9, 7], [3, 1]],
    kinds: { 22: 'slow', 14: 'slow', 9: 'slow', 0: 'fast', 17: 'fast', 3: 'fast' },
    bricks: [[12,{ spawner: { kind: 'food', type: 'H', lifetime: 20 } }],[0,{ portal: 'blue' }],[19,{ portal: 'blue' }],[9,{ warped: 8 }],
      [24,{ slimed: true, slimeColor: 'green' }]],
    enemies: [[1,'robo-unicorn',1],[2,'snake',1],[15,'ball',2],[35,'robo-unicorn',1,'red'],[55,'ball',1],[70,'robo-unicorn',1],[85,'snake',1,'green']],
    food: [[3,'L3','P',18],[9,'C3','B',18],[15,'L3','C',18],[21,'R3','L',18],[27,'L3','F',18],[33,'S','H',12],[42,'C3','C',18],
      [51,'L3','L',18],[60,'R3','B',18],[69,'C3','F',18],[78,'L3','C',18],[87,'S','H',12],[94,'C3','L',15]],
    weapons: [[10,'bronze'],[30,'wood'],[50,'silver'],[75,'bronze'],[95,'silver']],
    items: [[8,'eggplant'],[22,'smiley-cookie'],[40,'eggplant'],[60,'stopwatch'],[75,'eggplant'],[95,'smiley-cookie']],
    dialogue: [
      ['tom', 'Welcome to my secret buffet, Koshi! My Robo Unicorns have fasted all week, and my Robo Snakes slither between the tables.'],
      ['robo-unicorn', 'I aim at the nearest snack, then charge and gobble it up. The snakes block your path, and Eggplants spoil your plate by 10 food points!'],
      ['koshi', 'Blue Portals zip me across the hall, and the Spawner brick serves a fresh hamburger. A Smiley Cookie pulls every snack to me before the unicorns bite.'],
      ['tom', 'Sixty food points, kitty, and Warped bricks will scramble your routes. Bon appetit... quack!'],
    ],
  },
  {
    id: '1-51', name: 'Laser lockdown', concept: 'turret crossfire', duration: 130, killGoal: 22,
    groups: [[16, 14, 12, 10], [8, 11], [19, 21], [5, 3]],
    kinds: { 16: 'slow', 13: 'slow', 22: 'slow', 6: 'fast', 23: 'fast', 1: 'fast' },
    bricks: [[16,{ turret: 'laser' }],[8,{ turret: 'fireball' }],[19,{ turret: 'laser' }],[2,{ toggle: 2 }],[25,{ spikes: true }],[5,{ toggle: 1 }]],
    enemies: [[1,'robo-snail',1],[3,'mouse',4],[10,'bucket',2],[20,'ram',3],[32,'mouse',4],[44,'robo-snail',1],[52,'ram',2,'red'],
      [64,'bucket',2],[76,'mouse',4],[88,'ram',2],[100,'bucket',1,'green'],[110,'mouse',3]],
    weapons: [[8,'wood'],[24,'bronze'],[50,'silver'],[80,'bronze'],[105,'bronze']],
    items: [[15,'battery'],[40,'music-box'],[60,'battery'],[90,'battery']],
    dialogue: [
      ['tom', 'This is my locked armory! Robo Snails, Mice, Buckets and Rams will flood in while my Toggle switches keep you guessing.'],
      ['robo-snail', 'Defeat me and every brick cooldown freezes for 20 seconds. Spikes wait on the bottom wall, and Toggles only wake after enough selections!'],
      ['koshi', 'Two Laser Turrets and a Fireball Turret are built into the walls. Each fires once until a Battery recharges it, so I will only shoot into a crowd.'],
      ['tom', 'Earn 22 enemy points before the clock runs out. A Music Box will not save you forever!'],
    ],
  },
  {
    id: '1-52', name: 'Bubble bend-it', concept: 'bubble bank shots', duration: 140, goal: 30, goalsGoal: 4,
    groups: [[2, 4, 6], [24, 22], [17, 19], [7, 5]],
    kinds: { 24: 'fast', 13: 'fast', 0: 'fast', 17: 'slow', 9: 'slow', 12: 'slow' },
    bricks: [[2,{ kind: 'goal' }],[24,{ boost: true }],[17,{ slimed: true, slimeColor: 'red' }],[7,{ warped: 10 }],[3,{ barrier: true }]],
    enemies: [[1,'jackolantern',1],[4,'wheel',2],[20,'mouse',3],[40,'jackolantern',1,'red'],[60,'wheel',2],[80,'mouse',3],[100,'jackolantern',1]],
    events: [
      ...atQuadrants([[0,'bumper-green',0],[0,'bumper-red',3],[0,'bubble-green',1],[20,'bubble-blue',2],[45,'bubble-red',1],
        [70,'bubble-green',2],[100,'bubble-blue',1]]),
      ...soccerBalls([6, 22, 38, 54, 70, 86, 102]),
      ...placedFood(140),
      ...spread('weapon', [[15,'bronze'],[35,'wood'],[60,'silver'],[85,'silver'],[105,'bronze']]),
      ...spread('item', [[30,'kitty-cape'],[85,'kitty-cape']], 2),
    ],
    dialogue: [
      ['tom', 'Bubbles drift beside my goal and Bumpers guard the corners. My Robo Jackolanterns and Wheels will make sure you never score!'],
      ['jackolantern', 'I stomp every 4 seconds, and a square ring of fire grows from each stomp. Get stuck in a Bubble and you cannot dodge it!'],
      ['koshi', 'A Barrier fence on the left wall stops their fire but lets me through. A Boost brick and a Kitty Cape help me score 4 goals on the side wall and gather 30 food points too.'],
      ['tom', 'Red Slime holds you for a second. Warped bricks grow and shrink. Every second counts, quack!'],
    ],
  },
  {
    id: '1-53', name: 'Copycat penalty kicks', concept: 'copycat penalties', duration: 130, killGoal: 8, goalsGoal: 4,
    groups: [[20, 18], [12, 10], [11, 13], [23, 25], [5, 3, 1]],
    kinds: { 22: 'slow', 23: 'slow', 4: 'slow', 12: 'fast', 5: 'fast', 15: 'fast' },
    bricks: [[20,{ kind: 'goal' }],[11,{ kind: 'goal' }],[12,{ portal: 'green' }],[23,{ portal: 'green' }],[5,{ crumbler: 3 }],[6,{ spikes: true }]],
    enemies: [[1,'goalie',2],[3,'robo-koshi',1],[14,'mouse',3],[28,'goalie',1],[40,'robo-koshi',1,'red'],[55,'mouse',3],[70,'wheel',2],
      [85,'robo-koshi',1],[100,'mouse',2]],
    weapons: [[16,'bronze'],[30,'wood'],[45,'silver'],[70,'silver'],[90,'bronze'],[110,'bronze']],
    items: [[25,'spooky-mask'],[35,'ditto-stamp'],[75,'spooky-mask']],
    events: soccerBalls([5, 20, 35, 50, 65, 80, 95]),
    dialogue: [
      ['tom', 'Penalty time! Two goal mouths, Robo Goalies in both, and my Robo Koshi copying every step you take.'],
      ['robo-koshi', 'Beep. I follow your exact path a few seconds behind you. Chase a ball, double back, and you run straight into me.'],
      ['koshi', 'Green Portals let me shoot from the far side. A Spooky Mask scares robots away, and a Ditto Stamp copies a brick, like a portal, onto another.'],
      ['tom', 'Score 4 goals AND earn 8 enemy points. My goalies never get tired, quack!'],
    ],
  },
  {
    id: '1-54', name: 'Cinder stampede', concept: 'cinder stampede', duration: 120, goal: 35, killGoal: 8,
    groups: [[24, 22, 20], [0, 2], [15, 17], [21, 23], [9, 7]],
    kinds: { 24: 'slow', 0: 'slow', 13: 'slow', 18: 'fast', 4: 'fast', 21: 'fast', 3: 'fast' },
    bricks: [[14,{ boost: true }],[21,{ boost: true }],[0,{ barrier: true }],[9,{ barrier: true }],[16,{ crumbler: 3 }],[5,{ springs: true }]],
    enemies: [[1,'robo-cow',2],[6,'mouse',3],[18,'bucket',1],[30,'robo-cow',1],[42,'mouse',3],[55,'bucket',1,'red'],[68,'robo-cow',1,'green'],
      [80,'mouse',3],[95,'bucket',1]],
    weapons: [[20,'wood'],[40,'wood'],[60,'bronze'],[85,'bronze']],
    items: [[12,'saw-blade'],[30,'paint-roller-red'],[70,'paint-wide-red']],
    dialogue: [
      ['tom', 'Stampede! My Robo Cows will chew your Boost bricks into cinder while my mice and Buckets keep you busy.'],
      ['robo-cow', 'Moo. We eat the brick beneath our hooves until it turns to Cinder. Barrier fences turn us around, and a Saw Blade makes cinder even faster!'],
      ['koshi', 'Only wood and bronze swords this time, so my two Boost bricks must do the heavy lifting. Red Paint will turn my favorite bricks Fast again.'],
      ['tom', 'Earn 8 enemy points and 35 food points before my herd finishes lunch!'],
    ],
  },
  {
    id: '1-55', name: 'Obstacle cup', concept: 'obstacle course', duration: 140, goalsGoal: 5,
    groups: [[14, 12], [4, 6, 8], [19, 21], [25, 9]],
    kinds: { 14: 'slow', 3: 'slow', 17: 'slow', 19: 'fast', 0: 'fast', 24: 'fast' },
    bricks: [[4,{ kind: 'goal' }],[25,{ turret: 'fireball' }],[19,{ toggle: 2 }],[1,{ conveyor: true, conveyorDirection: 'counterclockwise' }]],
    enemies: [[1,'goalie',1],[2,'wheel',2],[10,'snake',1],[25,'goalie',1,'red'],[35,'wheel',2],[50,'snake',1],[70,'mouse',3],
      [90,'goalie',1],[105,'wheel',2]],
    events: [
      ...atQuadrants([[0,'obstruction-diamond',0,{ destructible: true }],[0,'obstruction-circle',2],
        [40,'obstruction-circle',1,{ destructible: true }],[75,'obstruction-diamond',3,{ destructible: true }]]),
      ...soccerBalls([6, 20, 34, 48, 62, 76, 90, 104]),
      ...placedFood(140),
      ...spread('weapon', [[18,'bronze'],[40,'wood'],[65,'silver'],[90,'bronze'],[120,'silver']]),
      ...spread('item', [[15,'battery'],[55,'battery'],[95,'battery']], 2),
    ],
    dialogue: [
      ['tom', 'Welcome to the Obstacle Cup! Walls are bolted to my pitch, and my crane drops more mid-match. Robo Goalies and Wheels are warming up.'],
      ['snake', 'Hsss. I slither along the inner perimeter, and only my head takes hits. Walls with a TNT sign break in a fireball blast.'],
      ['koshi', 'The Fireball Turret clears those walls, and three Batteries will let me fire again. Then I need clean shots at the side goal.'],
      ['tom', 'Score 5 goals, and watch for the twinkle before a wall lands on you. Quack!'],
    ],
  },
  {
    id: '1-56', name: 'Boom helmet bakery', concept: 'boom bakery', duration: 120, goal: 50, activationLimit: 8,
    groups: [[22, 20, 18], [2, 4], [17, 19], [7, 5], [23, 25]],
    kinds: { 22: 'slow', 7: 'slow', 23: 'slow', 2: 'fast', 15: 'fast', 12: 'fast' },
    bricks: [[16,{ conveyor: true, conveyorDirection: 'clockwise' }],[2,{ springs: true }],[17,{ warped: 8 }],[7,{ toggle: 4 }],
      [12,{ spawner: { kind: 'food', type: 'L', lifetime: 20 } }]],
    enemies: [[1,'robo-snail',1],[3,'ram',2],[15,'ball',2],[35,'robo-snail',1],[45,'ram',1,'red'],[60,'ball',2],[80,'ram',2],[95,'robo-snail',1]],
    weapons: [[12,'bronze'],[35,'wood'],[60,'silver'],[85,'bronze'],[105,'silver']],
    items: [[30,'magic-sunglasses'],[70,'magic-sunglasses']],
    events: spread('item', [[4,'boom-time-blue'],[25,'boom-time-green'],[40,'boom-time-red'],[55,'boom-time-blue'],
      [75,'boom-time-green'],[95,'boom-time-red']], 4),
    dialogue: [
      ['tom', 'My bakery runs on Boom Helmets! You start with only 8 charges, and every brick selection spends one. At zero... kaboom!'],
      ['robo-snail', 'Defeat me and every cooldown freezes. Lucky for you, Magical Sunglasses let you select bricks while they recharge.'],
      ['koshi', 'Boom Times add charges, and Conveyors and Springs carry me without a click. The Spawner brick bakes chicken legs too.'],
      ['tom', 'Collect 50 food points while my Rams and Robo Balls crash through the ovens. Do not waste a click!'],
    ],
  },
  {
    id: '1-57', name: 'Jackolantern junkyard', concept: 'fire and fences', duration: 120, killGoal: 14,
    groups: [[18, 16], [0, 2, 4], [13, 15], [19, 21, 23], [3, 1]],
    kinds: { 18: 'slow', 11: 'slow', 7: 'slow', 12: 'fast', 0: 'fast', 25: 'fast' },
    bricks: [[18,{ spikes: true }],[0,{ portal: 'yellow' }],[19,{ portal: 'yellow' }],[7,{ slimed: true, slimeColor: 'blue' }],[10,{ barrier: true }],
      [5,{ barrier: true }]],
    enemies: [[1,'jackolantern',2],[5,'mouse',3],[18,'ball',2],[30,'jackolantern',1,'red'],[42,'mouse',3],[55,'ball',2],[68,'jackolantern',2],
      [80,'mouse',3],[92,'ball',1,'blue'],[102,'jackolantern',1]],
    events: [
      ...atQuadrants([[0,'obstruction-diamond',0,{ width: 192, height: 192 }],[0,'obstruction-circle',3,{ width: 192, height: 192 }]]),
      ...placedFood(120),
      ...spread('weapon', [[14,'gold'],[30,'wood'],[50,'bronze'],[85,'silver'],[105,'bronze']]),
      ...spread('item', [[25,'saw-blade'],[60,'stopwatch']], 3),
    ],
    dialogue: [
      ['tom', 'My junkyard is piled with giant scrap. Robo Jackolanterns will fill every gap with fire while my mice and Robo Balls close in!'],
      ['jackolantern', 'Each stomp sends a square ring of fire outward. Only bricks, Barrier fences and Obstructions stop the flames!'],
      ['koshi', 'Then I will build fences, warp through Yellow Portals, and keep clear of the Blue Slime. A Gold Sword strikes everything for 15 seconds!'],
      ['tom', 'Earn 14 enemy points. Watch for the Saw Blade, though. It turns bricks into cinder!'],
    ],
  },
  {
    id: '1-58', name: 'Grand slam', concept: 'triple threat', duration: 150, goal: 30, killGoal: 6, goalsGoal: 3,
    groups: [[24, 22], [12, 10], [2, 4], [15, 17, 19], [9, 7]],
    kinds: { 12: 'slow', 21: 'slow', 3: 'slow', 24: 'fast', 6: 'fast', 9: 'fast' },
    bricks: [[15,{ kind: 'goal' }],[2,{ spawner: { kind: 'weapon', type: 'bronze' } }],[24,{ springs: true }],
      [9,{ conveyor: true, conveyorDirection: 'counterclockwise' }]],
    enemies: [[1,'robo-unicorn',1],[2,'goalie',1],[8,'robo-koshi',1],[15,'mouse',3],[35,'robo-unicorn',1,'red'],[50,'mouse',3],[65,'goalie',1],
      [80,'robo-koshi',1],[95,'mouse',3],[110,'robo-unicorn',1]],
    events: [
      ...atQuadrants([[0,'bubble-red',0],[30,'bubble-green',3],[60,'bubble-red',1],[90,'bubble-blue',2]]),
      ...soccerBalls([5, 25, 45, 65, 85, 105]),
      ...placedFood(150),
      ...spread('weapon', [[18,'bronze'],[40,'wood'],[70,'silver'],[95,'silver'],[125,'bronze']]),
      ...spread('item', [[25,'kitty-cape'],[45,'smiley-cookie'],[100,'kitty-cape']], 2),
    ],
    dialogue: [
      ['tom', 'The Grand Slam! Food, robots AND goals. My Robo Unicorns eat, my Robo Goalies defend, and my Robo Koshi hunts you down.'],
      ['robo-unicorn', 'Every snack on this board is mine. Red bubbles hold you for one second, blue ones for five!'],
      ['koshi', 'The Weapon Spawner brick hands me a Bronze Sword. A Smiley Cookie pulls food out of the unicorns\' reach, and a Kitty Cape keeps me ahead of my copy.'],
      ['tom', 'Score 3 goals, earn 6 enemy points and collect 30 food points. All three, kitty!'],
    ],
  },
  {
    id: '1-59', name: 'Turret derby', concept: 'turret derby', duration: 140, killGoal: 12, goalsGoal: 4,
    groups: [[20, 18, 16], [0, 2], [6, 8], [11, 13], [21, 23, 25]],
    kinds: { 0: 'slow', 11: 'slow', 5: 'slow', 14: 'fast', 6: 'fast', 9: 'fast' },
    bricks: [[20,{ kind: 'goal' }],[0,{ turret: 'laser' }],[21,{ turret: 'laser' }],[6,{ toggle: 2 }],[11,{ toggle: 1 }],
      [7,{ slimed: true, slimeColor: 'green' }]],
    enemies: [[1,'robo-cow',1],[2,'goalie',2],[6,'mouse',4],[18,'ram',2],[30,'robo-cow',1,'red'],[42,'mouse',4],[55,'ram',2],
      [70,'goalie',1,'green'],[80,'mouse',4],[95,'robo-cow',1],[105,'ram',2]],
    events: [
      ...atQuadrants([[0,'bumper-red',2],[0,'bumper-blue',3]]),
      ...soccerBalls([5, 20, 35, 50, 65, 80, 95]),
      ...placedFood(140),
      ...spread('weapon', [[8,'wood'],[20,'bronze'],[45,'silver'],[75,'bronze'],[100,'silver'],[120,'bronze']]),
      ...spread('item', [[12,'battery'],[40,'spooky-mask'],[60,'battery'],[100,'battery']], 1),
    ],
    dialogue: [
      ['tom', 'Welcome to the derby! My Robo Cows graze the walls, my Robo Goalies guard the top goal, and my mice and rams swarm the pitch.'],
      ['robo-cow', 'Moo. Those Laser Turret bricks look tasty. Once I chew one into cinder, it never fires again!'],
      ['koshi', 'Then I fire before they arrive. Lasers blast robots in a line, and Batteries recharge them. The Toggle bricks need a few selections first.'],
      ['tom', 'Score 4 goals and earn 12 enemy points. Bumpers bounce the balls everywhere, quack quack!'],
    ],
  },
  {
    id: '1-60', name: 'The duck\'s last stand', concept: 'last stand', duration: 160, goal: 40, goalsGoal: 4,
    groups: [[22, 20], [14, 12, 10, 0], [4, 6], [13, 15, 17], [25, 9], [3, 1]],
    kinds: { 14: 'slow', 8: 'slow', 25: 'slow', 22: 'fast', 2: 'fast', 21: 'fast', 5: 'fast' },
    bricks: [[13,{ kind: 'goal' }],[14,{ boost: true }],[4,{ portal: 'red' }],[25,{ portal: 'red' }],[19,{ spikes: true }],
      [3,{ conveyor: true, conveyorDirection: 'clockwise' }],[16,{ barrier: true }]],
    enemies: [[1,'robo-koshi',1],[2,'robo-unicorn',1],[6,'jackolantern',1],[20,'robo-koshi',1],[35,'robo-unicorn',1,'green'],
      [50,'jackolantern',1,'red'],[65,'robo-koshi',1],[85,'robo-unicorn',1],[100,'jackolantern',1],[120,'robo-koshi',1,'red']],
    events: [
      ...atQuadrants([[0,'bubble-blue',0],[30,'obstruction-circle',1],[60,'bubble-red',0],[70,'obstruction-diamond',3],
        [110,'obstruction-circle',2]]),
      ...soccerBalls([5, 22, 39, 56, 73, 90, 107, 124]),
      ...placedFood(160),
      ...spread('weapon', [[15,'bronze'],[35,'wood'],[55,'silver'],[80,'silver'],[100,'bronze'],[130,'bronze']]),
      ...spread('item', [[10,'eggplant'],[25,'kitty-cape'],[40,'magic-sunglasses'],[60,'eggplant'],[90,'kitty-cape'],[115,'eggplant']], 3),
    ],
    dialogue: [
      ['tom', 'Enough! This is my last stand. My Robo Koshi, Robo Unicorns and Robo Jackolanterns will defend my gauntlet together!'],
      ['robo-koshi', 'Beep. I follow your path. The unicorns eat your food, and Tom\'s crane drops walls wherever it likes.'],
      ['koshi', 'Red Portals and a giant Boost brick get me across the field, and a Barrier fence blocks the jackolantern fire. Magical Sunglasses let me select bricks even while they recharge.'],
      ['tom', 'Collect 40 food points and score 4 goals in the bottom net. Dodge my Eggplants too!'],
      ['koshi', 'When this gauntlet falls, the whole world gets a feast, and I get the first bite!'],
    ],
  },
].map(entry => {
  const attributes = new Map([...campaignRegions.keys()].map(id => [id, { kind: entry.kinds[id] ?? 'normal' }]));
  for (const [id, brick] of entry.bricks) {
    for (const member of brick.kind === 'goal' ? entry.groups.find(group => group[0] === id) ?? [id] : [id]) {
      Object.assign(attributes.get(member), brick);
    }
  }
  const brickTypes = [...attributes].map(([id, brick]) => campaignBrick(id, brick));
  const events = entry.events ?? [];
  const food = entry.food ?? (events.some(event => event.kind === 'food') ? [] : randomFood(entry.duration));
  const foodPoints = food.reduce((sum, [, method, type]) => sum + (method === 'S' ? 1 : Number(method.slice(1))) * FOODS[type].value, 0)
    + events.reduce((sum, event) => sum + (event.kind === 'food' ? FOODS[event.type].value : 0), 0)
    + brickTypes.reduce((sum, brick) => sum + (brick.spawner?.kind === 'food' ? FOODS[brick.spawner.type].value : 0), 0);
  const cast = [...new Set([
    ...entry.dialogue.map(([speaker]) => speaker).filter(speaker => !['koshi', 'tom'].includes(speaker)),
    ...entry.enemies.map(([, type]) => type),
  ])].slice(0, 2);
  return {
    id: entry.id,
    name: entry.name, concept: entry.concept, duration: entry.duration,
    goal: entry.goal ?? 0, killGoal: entry.killGoal ?? 0, survive: false,
    // Challenge levels allow at most four hearts even if every food point is collected.
    heartCost: Math.ceil(foodPoints / 4),
    brickSet: 3, brickTypes, brickGroups: entry.groups.map(members => ({ owner: members[0], members })),
    food, enemies: entry.enemies, items: entry.items ?? [], weapons: entry.weapons ?? [],
    ...(events.length ? { events } : {}),
    ...(entry.goalsGoal ? { goalsGoal: entry.goalsGoal } : {}),
    ...(entry.activationLimit ? { activationLimit: entry.activationLimit } : {}),
    cutscene: story('foundry', entry.dialogue, cast),
  };
});
const SCROLLER_LEVEL_DATA = (() => {
  const duration = 180;
  // Three cycles each cover 4 slow + 12 fast bricks, with 24 seconds stopped.
  const autoscroll = { length: 56, speed: 2 / 9, events: [
    { time: 18, speed: 0 }, { time: 42, speed: 2 / 3 }, { time: 60, speed: 2 / 9 },
    { time: 78, speed: 0 }, { time: 102, speed: 2 / 3 }, { time: 120, speed: 2 / 9 },
    { time: 138, speed: 0 }, { time: 162, speed: 2 / 3 },
  ] };
  const bricks = makeBricks(true, 1, autoscroll.length);
  const brickGroups = [];
  for (let side = 0; side < 2; side++) {
    for (let group = 0; group < 12; group++) {
      const start = 10 + (group * 4 + Math.floor(group / 2)) * 2 + side;
      const members = Array.from({ length: group === 11 ? 3 : 2 }, (_, i) => start + i * 2);
      brickGroups.push({ owner: start, members });
    }
  }
  const owners = new Map(brickGroups.flatMap(group => group.members.map(id => [id, group.owner])));
  const activeBricks = bricks.filter(brick => !owners.has(brick.id) || owners.get(brick.id) === brick.id);
  const styles = [
    { crumbler: 12 }, { slimed: true, slimeColor: 'blue' }, { springs: true },
    { conveyor: true, conveyorDirection: 'clockwise' }, { boost: true },
    { toggle: 1 }, { barrier: true }, { turret: 'fireball' },
    { spawner: { kind: 'food', type: 'H', lifetime: 15 } }, { warped: 8 },
    { spikes: true }, { slimed: true, slimeColor: 'red' },
    { turret: 'laser' }, { conveyor: true, conveyorDirection: 'counterclockwise' },
    { spawner: { kind: 'weapon', type: 'silver', lifetime: 15 } },
    { portal: 'blue' },
  ];
  let special = 0;
  const attributes = new Map(activeBricks.map((brick, i) => [brick.id, {
    kind: ['normal', 'slow', 'fast'][i % 3],
    ...(i % 3 === Math.floor(i / 3) % 3 ? styles[special++ % styles.length] : {}),
  }]));
  const brickTypes = bricks.map(brick => ({ ...brick.region, ...attributes.get(owners.get(brick.id) ?? brick.id) }));
  const height = boardDimensions(true, 1, autoscroll.length).height;
  const inset = 8 + 45 + 25;
  const events = [];
  const place = (kind, type, time, across = .5, extra = {}) => {
    const camera = cameraAt(autoscroll, time, true);
    const y = (camera.y + camera.height * .55 - inset) / (height - 2 * inset);
    events.push({ time, kind, type, x: across, y,
      ...(['food', 'item', 'weapon'].includes(kind) ? { lifetime: Math.min(15, duration - time) } : {}), ...extra });
  };
  const foods = CAMPAIGN_FOOD_ORDER;
  for (let wave = 0; wave < 15; wave++) {
    for (let lane = 0; lane < 3; lane++) {
      place('food', foods[(wave + lane) % foods.length], 2 + wave * 12, .25 + lane * .25);
    }
  }
  const enemies = ['mouse', 'wheel', 'ram', 'bucket', 'ball', 'jackolantern',
    'snake', 'goalie', 'robo-snail', 'robo-cow', 'robo-unicorn', 'robo-koshi',
    'mouse', 'ram', 'jackolantern', 'ball', 'robo-unicorn', 'robo-koshi'];
  enemies.forEach((type, i) => place('enemy', type, 8 + i * 9.5,
    ['wheel', 'snake', 'robo-cow'].includes(type) ? i % 2 : i % 2 ? .8 : .2,
    type === 'ram' ? { shield: 'red' } : type === 'goalie' ? { shield: 'green' } : {}));
  const items = ['smiley-cookie', 'battery', 'music-box', 'paint-pencil-red', 'magic-sunglasses',
    'kitty-cape', 'spooky-mask', 'ditto-stamp'];
  items.forEach((type, i) => place('item', type, 4 + i * 23, i % 2 ? .35 : .65));
  for (const [i, time] of [0, 44, 104, 164].entries()) {
    place('weapon', ['wood', 'bronze', 'silver'][i % 3], time, .5);
  }
  const objects = ['bumper-red', 'bubble-blue', 'obstruction-circle', 'bumper-green',
    'soccer-ball', 'bubble-green', 'obstruction-diamond', 'bumper-blue', 'bubble-red'];
  objects.forEach((type, i) => place('object', type, 10 + i * 19, i % 2 ? .7 : .3));
  events.sort((a, b) => a.time - b.time);
  return [{
    id: '1-61', name: 'The rolling buffet', concept: 'autoscroll', duration,
    goal: 0, killGoal: 0, survive: true, heartCost: 40, brickSet: 3, autoscroll,
    brickTypes, brickGroups, food: [], enemies: [], items: [], weapons: [], events,
    cutscene: story('workshop', [
      ['tom', 'Welcome to the Rolling Road! My 56-brick buffet has room to roam. Survive the whole 180-second trip, if you can!'],
      ['koshi', 'Three stretches roll slowly, stop for a breather, then speed up. I will grab food and swords along the way!'],
      ['mouse', 'Green, blue and red bricks share the road, with bigger bricks and special tricks along the way. Watch for more robots and the linked blue Portals!'],
      ['koshi', 'Only the bricks on screen can steer me. I can keep moving while the camera stops, and Pause freezes everything. Time for a rolling feast!'],
    ], ['mouse', 'wheel']),
  }];
})();
const ROLLING_ROAD_LEVEL_DATA = [
  {
    name: 'Flame-grilled freedom', concept: 'fire hazard brick', goal: 35,
    bricks: [{ hazard: { type: 'flame' } }],
    dialogue: [
      ['tom', 'Quack! I am Tom the Duck, commander of the robots. I will conquer the world by stealing every meal! My Flame hazard bricks burn without being selected.'],
      ['koshi', 'Not while I am hungry! I will steer clear of the burning brick faces, rescue the food, and free the world. Strawberries, fish, burgers... I love them all!'],
    ],
  },
  {
    name: 'Missiles at the market', concept: 'missile hazard brick', survive: true,
    bricks: [{ hazard: { type: 'missile', interval: 8 } }],
    dialogue: [
      ['tom', 'My Missile hazard bricks launch homing missiles every 8 seconds. Your next course is an explosion!'],
      ['koshi', 'Those missiles turn slowly. I can dodge them into bricks or bumpers, but they will not hurt your robots. I will save the world, starting with this market full of snacks!'],
    ],
  },
  {
    name: 'Switch off the soup', concept: 'power brick', goal: 30, killGoal: 4,
    bricks: [{ power: true }, { hazard: { type: 'flame', power: 'yellow' } },
      { hazard: { type: 'missile', power: 'black', interval: 8 } }],
    dialogue: [
      ['tom', 'My Power bricks share one switch! Yellow-bordered fire burns while the switch is yellow; black-bordered missiles run while it is dark grey.'],
      ['koshi', 'Selecting any Power brick flips them all. I can trade fire for missiles and choose my route to the soup. Your world-stealing kitchen is closing, Tom!'],
    ],
  },
  {
    name: 'Shielded snack run', concept: 'cat shield', killGoal: 6,
    item: 'cat-shield-red',
    dialogue: [
      ['tom', 'You found a Red Cat Shield? That blocks just 1 hit. Green blocks 2 and blue blocks 3. My robots will wear it down!'],
      ['koshi', 'A shield absorbs damage, not hunger! I will collect another when mine runs out and fight my way to the pantry. Every rescued meal brings the world closer to freedom.'],
    ],
  },
  {
    name: 'Crab cake crossfire', concept: 'robo crab', goal: 30, killGoal: 4,
    enemy: 'robo-crab',
    dialogue: [
      ['tom', 'Robo Crabs, defend my seafood depot! Koshi must never reach the crab cakes.'],
      ['robo-crab', 'I scuttle horizontally or vertically, then turn at obstacles. My claws hurt, but a sword can still stop me!'],
      ['koshi', 'I will watch those straight paths and cross behind you. Nobody keeps me from saving the world, especially when seafood is on the menu!'],
    ],
  },
  {
    name: 'Laser lunch lines', concept: 'laser hazard', survive: true,
    bricks: [{ power: true }, { hazard: { type: 'laser', power: 'yellow' } }],
    dialogue: [
      ['tom', 'My yellow-bordered Laser hazards fire inward continuously. Crossing a beam hurts, but it does not stop you moving!'],
      ['koshi', 'Solid obstacles block the beam, and a Power brick switches it off. I will make a safe lunch line while the world waits for its meals.'],
    ],
  },
  {
    name: 'Circle of supper', concept: 'cat circles', goal: 20, goalsGoal: 3,
    object: 'cat-circle',
    dialogue: [
      ['tom', 'A Cat Circle in my stadium? Those little dark-green rest spots cannot save the world for you!'],
      ['koshi', 'Touching a Cat Circle stops me so I can plan my next launch, just like resting at a brick. A soccer feast needs a little thinking time between bites!'],
    ],
  },
  {
    name: 'Love bugs at the banquet', concept: 'robo love bugs', killGoal: 3,
    enemy: 'robo-love-bug', bricks: [{ barrier: true }],
    dialogue: [
      ['tom', 'Robo Love Bugs, stick together and guard my banquet! This dining room will stay still while you bounce around.'],
      ['robo-love-bug', 'Swords, hammers and Boost cannot defeat us. We only break down when a completed Barrier fence leaves us alone, away from every other Love Bug!'],
      ['koshi', 'There are at least 3 Barrier bricks here. I will split your group into separate rooms, then share this banquet with the world. No robot gets between me and dinner!'],
    ],
  },
  {
    name: 'Bubble gun bistro', concept: 'bubble gun hazard', goal: 35,
    bricks: [{ power: true }, { hazard: { type: 'bubble-blue', power: 'yellow', interval: 6 } }],
    dialogue: [
      ['tom', 'My Bubble Gun hazards shoot bubbles straight inward every 6 seconds. A bubble can trap you on the way to the bistro!'],
      ['koshi', 'Blue bubbles trap me for 5 seconds! I will dodge them and select a Power brick to stop the yellow-bordered gun before I get caught. The world needs saving, and my noodles are getting cold!'],
    ],
  },
  {
    name: 'Hammer time hibachi', concept: 'hammer weapon', killGoal: 20,
    dialogue: [
      ['tom', 'My hibachi guards have extra shields today! Red is commonest, green is tougher, and blue is toughest and rarest.'],
      ['koshi', 'A Hammer spends the hits needed to smash a shield and defeat its robot in one contact, if enough hits remain. I will collect spare hammers, save the world, and try every grilled snack!'],
    ],
  },
  {
    name: 'The bumper buffet loop', concept: 'cat tracks', survive: true,
    track: 'bumpers',
    dialogue: [
      ['tom', 'My bumpers follow one large, closed Cat Track around the buffet. This dark-green loop moves all the time, without a Power brick!'],
      ['koshi', 'I will watch the moving bumpers and time my crossings. One lap for pretzels, one for bananas, then I will take this feast back to the world!'],
    ],
  },
  {
    name: 'Bumper gun brunch', concept: 'bumper gun hazard', killGoal: 4, goalsGoal: 3,
    bricks: [{ power: true }, { hazard: { type: 'bumper-red', power: 'yellow', interval: 6 } }],
    dialogue: [
      ['tom', 'My Bumper Gun hazards fire bumpers straight inward every 6 seconds. Red bumpers speed you up when they bounce you!'],
      ['koshi', 'A Power brick stops those yellow-bordered guns, though shots already fired keep moving. I will line up my soccer shots and rescue brunch for the whole world!'],
    ],
  },
  {
    name: 'The last rolling roast', concept: 'powered cat tracks', goal: 35, goalsGoal: 2,
    bricks: [{ power: true }], track: 'obstructions',
    dialogue: [
      ['tom', 'My final convoy carries spiked obstructions on a yellow Cat Track! It moves while power is yellow and pauses when it turns dark grey.'],
      ['koshi', 'The Power bricks now control the track too! I can pause those spikes, slip through, and switch again. The robots will not rule this world, Tom. Everyone deserves a feast!'],
      ['tom', 'You may have saved this roast, but my robots are not finished yet. Quack!'],
    ],
  },
].map((entry, index) => {
  // Seed each authored lesson independently; reloads never reroll campaign content.
  let seed = (0x524f4144 ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const sample = (pool, count) => {
    const remaining = [...pool], result = [];
    while (result.length < count) result.push(remaining.splice(Math.floor(random() * remaining.length), 1)[0]);
    return result;
  };
  const scroll = random() < .25 && entry.enemy !== 'robo-love-bug';
  const duration = 110;
  const autoscroll = scroll ? { length: 16, speed: 8 / duration, events: [] } : null;
  const bricks = makeBricks(true, 1, autoscroll?.length);
  const groups = scroll ? [[2, 4], [3, 5], [12, 14], [13, 15], [24, 26, 28], [31, 33, 35]]
    : FOUNDRY_LAYOUTS[['x', 'y', 'z'][index % 3]];
  const brickGroups = groups.map(members => ({ owner: members[0], members }));
  const owners = new Map(groups.flatMap(members => members.map(id => [id, members[0]])));
  const active = bricks.filter(brick => !owners.has(brick.id) || owners.get(brick.id) === brick.id);
  const attributes = new Map(active.map((brick, i) => [brick.id, { kind: ['normal', 'slow', 'fast'][i % 3] }]));
  const palette = [
    { crumbler: 8 }, { warped: 6 }, { slimed: true, slimeColor: 'blue' }, { springs: true },
    { spikes: true }, { conveyor: true }, { boost: true }, { toggle: 2 }, { barrier: true },
    ...(index > 0 ? [{ hazard: { type: 'flame', ...(index >= 2 ? { power: 'yellow' } : {}) } }] : []),
    ...(index > 1 ? [{ hazard: { type: 'missile', interval: 8, power: 'yellow' } }] : []),
    ...(index > 2 ? [{ power: true }] : []),
    ...(index > 5 ? [{ hazard: { type: 'laser', power: 'yellow' } }] : []),
    ...(index > 8 ? [{ hazard: { type: 'bubble-blue', power: 'yellow', interval: 6 } }] : []),
    ...(index > 11 ? [{ hazard: { type: 'bumper-red', power: 'yellow', interval: 6 } }] : []),
  ];
  const featured = entry.bricks ?? [];
  const signature = brick => brick.hazard ? brick.hazard.type : Object.keys(brick)[0];
  const returning = sample(palette.filter(brick => !featured.some(feature => signature(feature) === signature(brick))),
    1 + Math.floor(random() * (entry.goalsGoal ? 3 : 4)));
  if (entry.goalsGoal) returning.push({ kind: 'goal' });
  // Powered returning hazards always come with a usable switch.
  if ([...returning, ...featured].some(brick => brick.hazard?.power)
    && ![...returning, ...featured].some(brick => brick.power)) {
    returning[0] = { power: true };
  }
  const candidates = active.filter(brick => brick.region.start > 0 && brick.region.end < 1)
    .sort((a, b) => a.region.start - b.region.start || a.id - b.id);
  const zones = scroll ? Array.from({ length: 3 }, (_, i) =>
    candidates.slice(Math.floor(i * candidates.length / 3), Math.floor((i + 1) * candidates.length / 3))) : [candidates];
  for (const zone of zones) {
    const available = sample(zone, zone.length);
    for (const feature of [...featured, ...returning]) {
      const copies = scroll ? 1 : featured.includes(feature) ? 3 : 1;
      for (let i = 0; i < copies; i++) Object.assign(attributes.get(available.shift().id), feature);
    }
  }
  const brickTypes = bricks.map(brick => ({
    ...brick.region, ...attributes.get(owners.get(brick.id) ?? brick.id),
  }));
  const events = [];
  const height = boardDimensions(true, 1, autoscroll?.length).height;
  const inset = 8 + 45 + 25;
  const place = (kind, type, time, x = .5, y = .5, extra = {}) => {
    if (autoscroll) {
      const camera = cameraAt(autoscroll, time, true);
      y = (camera.y + inset + y * (camera.height - inset * 2) - inset) / (height - inset * 2);
    }
    events.push({ time, kind, type, x, y,
      ...(['food', 'item', 'weapon'].includes(kind) ? { lifetime: Math.min(28, duration - time) } : {}), ...extra });
  };
  CAMPAIGN_FOOD_ORDER.forEach((type, wave) => {
    for (let i = 0; i < 4; i++) place('food', type, 3 + wave * 12, .2 + i * .2, .35 + (wave % 2) * .3);
  });
  const enemyTypes = ['mouse', 'ram', 'ball', ...(index >= 4 ? ['robo-crab'] : [])];
  const hammer = entry.concept === 'hammer weapon';
  const count = hammer ? 18 : 12;
  for (let i = 0; i < count; i++) {
    const type = entry.enemy ?? enemyTypes[i % enemyTypes.length];
    const shield = hammer ? i < 6 ? 'red' : i < 9 ? 'green' : i === 9 ? 'blue' : null
      : i === 9 ? 'red' : index % 3 === 0 && i === 10 ? 'green'
        : index % 6 === 0 && i === 11 ? 'blue' : null;
    place('enemy', type, entry.enemy === 'robo-love-bug' ? 2 + Math.floor(i / 4) * 32 : 4 + i * 5,
      .2 + (i % 4) * .2, entry.enemy === 'robo-love-bug' ? [.1, .35, .65, .9][i % 4] : .25 + (i % 2) * .5,
      { ...(shield ? { shield } : {}), ...(type === 'robo-crab' ? { crabDirection: i % 2 ? 'vertical' : 'horizontal' } : {}) });
  }
  for (const time of [0, 20, 40, 60, 80]) {
    place('weapon', hammer ? 'hammer-gold' : index > 9 ? 'hammer-silver' : 'silver', time, .5, .65);
  }
  const pickups = [
    ['item', 'smiley-cookie'], ['item', 'music-box'], ['item', 'magic-sunglasses'],
    ['item', 'kitty-cape'], ['item', 'paint-pencil-red'], ['object', 'bumper-green'],
    ['object', 'bubble-blue'], ['object', 'obstruction-circle'],
    ...(index > 3 ? [['item', 'cat-shield-red']] : []),
    ...(index > 6 ? [['object', 'cat-circle']] : []),
  ];
  for (const [i, [kind, type]] of sample(pickups, 1 + Math.floor(random() * 2)).entries()) {
    place(kind, type, 10 + i * 35, i ? .7 : .3, .5);
  }
  if (entry.item) for (const time of [0, 35, 70]) place('item', entry.item, time, .4, .4);
  if (entry.object) for (const x of [.3, .7]) place('object', entry.object, 0, x, .5);
  if (entry.goalsGoal) for (const time of [0, 16, 32, 48, 64, 80]) place('object', 'soccer-ball', time, .5, .35);
  const tracks = [];
  if (entry.track) {
    const nodes = [{ x: .2, y: .2 }, { x: .8, y: .2 }, { x: .8, y: .8 }, { x: .2, y: .8 }];
    tracks.push({ id: 'buffet-loop', nodes, closed: true, speed: 70,
      ...(entry.track === 'obstructions' ? { power: 'yellow' } : {}) });
    for (const [i, point] of nodes.entries()) {
      events.push({ time: 0, kind: 'object',
        type: entry.track === 'obstructions' ? 'obstruction-circle' : ['bumper-red', 'bumper-green', 'bumper-blue'][i % 3],
        ...point, track: 'buffet-loop', ...(entry.track === 'obstructions' ? { spiked: true, width: 65, height: 65 } : {}) });
    }
  }
  events.sort((a, b) => a.time - b.time);
  const foodPoints = events.reduce((sum, event) => sum + (event.kind === 'food' ? FOODS[event.type].value : 0), 0);
  const objective = entry.survive ? `survive for ${duration} seconds`
    : [entry.goal && `collect ${entry.goal} food points`, entry.killGoal && `earn ${entry.killGoal} enemy points`,
      entry.goalsGoal && `score ${entry.goalsGoal} soccer goals`].filter(Boolean).join(' and ');
  return {
    id: `1-${62 + index}`, name: entry.name, concept: entry.concept, duration,
    goal: entry.goal ?? 0, killGoal: entry.killGoal ?? 0, goalsGoal: entry.goalsGoal ?? 0,
    survive: entry.survive ?? false, heartCost: Math.ceil(foodPoints / 5), brickSet: 3,
    brickTypes, brickGroups, food: [], enemies: [], items: [], weapons: [], events,
    ...(autoscroll ? { autoscroll } : {}), ...(tracks.length ? { tracks } : {}),
    cutscene: story('workshop', [...entry.dialogue,
      ['koshi', `I must ${objective}${entry.survive ? '.' : ` within ${duration} seconds.`} Then it is time for another helping!`]],
    [entry.enemy ?? 'mouse']),
  };
});
const FRONTIER_LEVEL_DATA = [
  {
    name: 'Anvil appetizers', concept: 'anvil', survive: true, item: 'anvil',
    dialogue: [
      ['tom', 'Quack! I am Tom the Duck, mastermind of every robot and your greatest enemy. My army will conquer the world and lock up every last appetizer!'],
      ['koshi', 'Not while my tummy rumbles, Tom! I will fight your robots, save the world, and taste every snack along the way.'],
      ['tom', 'Your swords will wear out long before my robots do!'],
      ['koshi', 'Not with this Anvil! It refills my weapon to full strength: every strike for a sword or hammer, or a fresh timer for an axe. It never stacks, so I should use my strikes first.'],
    ],
  },
  {
    name: 'Trash bin takeout', concept: 'robo trash bin', killGoal: 6, enemy: 'robo-trash-bin',
    dialogue: [
      ['tom', 'My Robo Trash Bins will cover your bricks in slime. A sticky world makes a terrible picnic table!'],
      ['robo-trash-bin', 'I float to a brick, tip over and pour for three seconds. Then that whole brick group is coated in red, green or blue slime!'],
      ['koshi', 'I will knock those bins over before they finish pouring. Nobody spills rubbish on my takeout food!'],
    ],
  },
  {
    name: 'Chop suey showdown', concept: 'battle axe', goal: 30, killGoal: 4, weapon: 'axe',
    dialogue: [
      ['tom', 'My robots have seized the noodle shops of the world. You will never chop your way through them!'],
      ['koshi', 'Battle Axes! Silver swings for 6 seconds and gold for 12, with unlimited strikes until time runs out. Each contact deals one hit.'],
      ['koshi', 'Chop chop, it is time for chop suey!'],
    ],
  },
  {
    name: 'Chiseled cheese wheel', concept: 'chisel', survive: true, item: 'chisel', layout: 'chisel',
    dialogue: [
      ['tom', 'I built three giant four-brick walls around my cheese wheel: one blue, one green and one red. The world\'s cheese is mine!'],
      ['koshi', 'A Chisel floats beside me until I touch a merged brick. Then it splits the whole group into single bricks with the same type, so I have more places to aim.'],
    ],
  },
  {
    name: 'Scrambled egg surprise', concept: 'scrambler', goal: 40, item: 'scrambler', layout: 'scrambler',
    dialogue: [
      ['tom', 'Look at my giant five-brick Cinder wall! Cinder can never be selected, so that whole edge of the breakfast table is useless.'],
      ['koshi', 'A Scrambler shuffles brick types and modifiers among the brick groups while their sizes stay put. With luck, the Cinder moves onto a smaller brick!'],
      ['koshi', 'Scrambled eggs for the world, coming right up!'],
    ],
  },
  {
    name: 'Ice cream rink', concept: 'ice terrain', killGoal: 6, terrain: 'ice',
    dialogue: [
      ['tom', 'I froze the world\'s ice cream parlor into a skating rink! Let\'s see you steer on that.'],
      ['koshi', 'On ice I keep my direction until I leave it or stop. My next brick choice waits in line until then, so I will aim before I slide!'],
    ],
  },
  {
    name: 'Skating to the sundae bar', concept: 'ice skates', goal: 30, killGoal: 4,
    terrain: 'ice', item: 'ice-skate',
    dialogue: [
      ['tom', 'More ice around my sundae bar! You will slide right past every scoop.'],
      ['koshi', 'Not with Ice Skates! I can change direction on ice whenever I like: red skates last 5 seconds, green 15 and blue 30. The world deserves dessert!'],
    ],
  },
  {
    name: 'Noodle lasso lunch', concept: 'rope dart', killGoal: 8, weapon: 'rope-dart',
    dialogue: [
      ['tom', 'My robots guard the world\'s noodle bars from a safe distance. You cannot reach them!'],
      ['koshi', 'A Rope Dart flies along my chosen line when I pick a brick while resting. Every robot it crosses takes a hit, then it pulls me to where it stuck. Bronze has 3 shots, silver 5 and gold 10.'],
    ],
  },
  {
    name: 'Sharpshooter sushi stand', concept: 'robo sharpshooter', survive: true, enemy: 'robo-sharpshooter',
    dialogue: [
      ['tom', 'Robo Sharpshooters, guard my sushi stand! Nobody in the world gets a single roll.'],
      ['robo-sharpshooter', 'When my sunglasses flash, I fire three crossbow arrows at you. Bricks, barriers, obstructions and bumpers stop them.'],
      ['koshi', 'I will keep moving and duck behind something solid while I snack!'],
    ],
  },
  {
    name: 'Molten fondue', concept: 'lava terrain', goal: 40, terrain: 'lava',
    dialogue: [
      ['tom', 'I melted the world\'s cheese into a fondue of hot lava! One wrong move and you are toast.'],
      ['koshi', 'Lava is no bath for a cat! If I touch it, I lose right away, even with full hearts. I will plan each path around it and only dip bread in the fondue.'],
    ],
  },
  {
    name: 'Catnip cafe crossfire', concept: 'robo cat lady', goal: 30, killGoal: 4, enemy: 'robo-cat-lady',
    bricks: [{ slimed: true, slimeColor: 'green' }, { spikes: true }],
    dialogue: [
      ['tom', 'My Robo Cat Ladies have taken over the world\'s catnip cafe, with slime and spikes on the walls!'],
      ['robo-cat-lady', 'When my red laser dot appears, you must chase it until you stop! I often aim at spiked or slimed bricks, bubbles, or other robots.'],
      ['koshi', 'I cannot resist a laser dot, but I can watch the dotted line grow and plan ahead. Then it is back to my catnip latte!'],
    ],
  },
  {
    name: 'World Cupcake', concept: 'team goals', teamGoalsGoal: 7, layout: 'team',
    dialogue: [
      ['tom', 'Welcome to the World Cupcake final! The winning team takes every cupcake in the world.'],
      ['striker', 'Robo Strikers play for team Enemy. We kick balls into the goal with Koshi\'s face on it!'],
      ['goalie', 'And Robo Goalies guard team Enemy\'s goal. Two of us will take the field at different times.'],
      ['koshi', 'Then I kick balls into team Enemy\'s goal and keep yours out of mine. If time runs out first, I lose!'],
    ],
  },
  {
    name: 'Popcorn penalty kicks', concept: 'exploding soccer balls', goal: 25, goalsGoal: 3, balls: 'explosive',
    dialogue: [
      ['tom', 'My popcorn stand only serves exploding soccer balls! Pop, pop, boom!'],
      ['koshi', 'Explosive balls count down from 30 if blue, 15 if green and 5 if red. At zero they hurt Koshi and robots nearby, but a ball that scores never explodes. Popcorn for the world!'],
    ],
  },
  {
    name: 'Jumbo meatball match', concept: 'jumbo soccer balls', killGoal: 4, goalsGoal: 3, balls: 'jumbo',
    dialogue: [
      ['tom', 'My giant meatballs are jumbo soccer balls! Good luck moving them.'],
      ['koshi', 'Jumbo balls are twice as wide and push regular balls aside. I must aim carefully so they fit through the goal. Spaghetti and meatballs for the whole world!'],
    ],
  },
  {
    name: 'Moon pie high tide', concept: 'robo moon', killGoal: 6, enemy: 'robo-moon',
    dialogue: [
      ['tom', 'Robo Moons, raise the tides and wash the world\'s moon pies out to sea!'],
      ['robo-moon', 'I wander, then glow as a full moon. My purple tide creeps in from every border and hurts you until it drains away.'],
      ['koshi', 'When a moon turns full, I will rest away from the edges. Defeating a moon sends its tide straight back!'],
    ],
  },
  {
    name: 'Seafood splash', concept: 'water terrain', survive: true, terrain: 'water',
    dialogue: [
      ['tom', 'I flooded the world\'s seafood market! Cats hate getting wet.'],
      ['koshi', 'If I fall in the water, I sink, pop up where I went in, and lose 1 heart. It does not end the level like lava, but I will still keep my paws dry near the shrimp.'],
    ],
  },
  {
    name: 'Surf and turf', concept: 'surf board', goal: 40, killGoal: 4, terrain: 'water', item: 'surf-board',
    dialogue: [
      ['tom', 'My last feast sits beyond the deepest water in the world. You will never reach the surf and turf!'],
      ['koshi', 'With a Surf Board I glide over water without sinking: red lasts 5 seconds, green 15 and blue 30. It does not protect me from lava.'],
      ['tom', 'You saved this feast, but my robots will be back. Quack!'],
    ],
  },
].map((entry, index) => {
  // Seed each authored lesson independently; reloads never reroll campaign content.
  let seed = (0x46454153 ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const sample = (pool, count) => {
    const remaining = [...pool], result = [];
    while (result.length < count && remaining.length) result.push(remaining.splice(Math.floor(random() * remaining.length), 1)[0]);
    return result;
  };
  // Team goalies and strikers need both team goals on one stationary screen.
  const scroll = random() < .25 && entry.layout !== 'team';
  const duration = entry.layout === 'team' ? 180 : 110;
  const autoscroll = scroll ? { length: 16, speed: 8 / duration, events: [] } : null;
  const bricks = makeBricks(true, 1, autoscroll?.length);
  const special = {
    chisel: scroll ? [[12, 14, 16, 18], [23, 25, 27, 29], [32, 34, 36, 38]] : [[2, 4, 6, 8], [15, 17, 19, 21], [12, 14, 16, 18]],
    scrambler: [[0, 2, 4, 6, 8]],
    team: [[2, 4], [5, 7]],
  }[entry.layout] ?? [];
  const groups = [...special, ...(entry.layout === 'chisel' ? scroll ? [[3, 5]] : []
    : entry.layout === 'scrambler' ? scroll ? [[3, 5], [12, 14], [13, 15], [24, 26, 28], [31, 33, 35], [36, 38]]
      : [[12, 14], [19, 21], [16, 18, 20]]
      : entry.layout === 'team' ? [[19, 21], [16, 18, 20]]
        : scroll ? [[2, 4], [3, 5], [12, 14], [13, 15], [24, 26, 28], [31, 33, 35]]
          : FOUNDRY_LAYOUTS[['x', 'y', 'z'][index % 3]])];
  const brickGroups = groups.map(members => ({ owner: members[0], members }));
  const owners = new Map(groups.flatMap(members => members.map(id => [id, members[0]])));
  const active = bricks.filter(brick => !owners.has(brick.id) || owners.get(brick.id) === brick.id);
  const attributes = new Map(active.map((brick, i) => [brick.id, { kind: ['normal', 'slow', 'fast'][i % 3] }]));
  if (entry.layout === 'chisel') special.forEach(([owner], i) => { attributes.get(owner).kind = ['slow', 'normal', 'fast'][i]; });
  if (entry.layout === 'scrambler') attributes.get(0).kind = 'cinder';
  if (entry.layout === 'team') {
    Object.assign(attributes.get(2), { kind: 'goal', goalTeam: 'enemy' });
    Object.assign(attributes.get(5), { kind: 'goal', goalTeam: 'koshi' });
  }
  const palette = [
    { crumbler: 8 }, { warped: 6 }, { slimed: true, slimeColor: 'blue' }, { springs: true },
    { spikes: true }, { conveyor: true }, { boost: true }, { toggle: 2 }, { barrier: true },
    { turret: 'fireball' }, { turret: 'laser' }, { power: true },
    { hazard: { type: 'flame', power: 'yellow' } }, { hazard: { type: 'missile', interval: 8, power: 'yellow' } },
    { hazard: { type: 'laser', power: 'yellow' } }, { hazard: { type: 'bubble-blue', power: 'yellow', interval: 6 } },
    { hazard: { type: 'bumper-red', power: 'yellow', interval: 6 } },
  ];
  const featured = [...entry.bricks ?? [], ...(entry.balls ? [{ kind: 'goal' }] : [])];
  const signature = brick => brick.kind ?? (brick.hazard ? brick.hazard.type
    : brick.turret ? `turret-${brick.turret}` : Object.keys(brick)[0]);
  const returning = sample(palette.filter(brick => !featured.some(feature => signature(feature) === signature(brick))),
    1 + Math.floor(random() * 4));
  // Powered returning hazards always come with a usable switch.
  if (returning.some(brick => brick.hazard?.power) && !returning.some(brick => brick.power)) {
    const switchIndex = returning.findIndex(brick => !brick.hazard);
    if (switchIndex >= 0) returning[switchIndex] = { power: true };
    else if (returning.length < 4) returning.push({ power: true });
    else returning[0] = { power: true };
  }
  const reserved = new Set(special.map(members => members[0]));
  const candidates = active.filter(brick => !reserved.has(brick.id) && brick.region.start > 0 && brick.region.end < 1)
    .sort((a, b) => a.region.start - b.region.start || a.id - b.id);
  const zones = scroll ? Array.from({ length: 3 }, (_, i) =>
    candidates.slice(Math.floor(i * candidates.length / 3), Math.floor((i + 1) * candidates.length / 3))) : [candidates];
  for (const zone of zones) {
    const available = sample(zone, zone.length);
    for (const feature of [...featured, ...returning]) {
      const copies = scroll ? 1 : featured.includes(feature) ? 3 : 1;
      for (let i = 0; i < copies; i++) Object.assign(attributes.get(available.shift().id), feature);
    }
  }
  const brickTypes = bricks.map(brick => ({
    ...brick.region, ...attributes.get(owners.get(brick.id) ?? brick.id),
  }));
  const events = [];
  const height = boardDimensions(true, 1, autoscroll?.length).height;
  const inset = 8 + 45 + 25;
  const place = (kind, type, time, x = .5, y = .5, extra = {}) => {
    if (autoscroll) {
      const camera = cameraAt(autoscroll, time, true);
      y = (camera.y + inset + y * (camera.height - inset * 2) - inset) / (height - inset * 2);
    }
    events.push({ time, kind, type, x, y,
      ...(['food', 'item', 'weapon'].includes(kind) ? { lifetime: Math.min(28, duration - time) } : {}), ...extra });
  };
  CAMPAIGN_FOOD_ORDER.forEach((type, wave) => {
    for (let i = 0; i < 4; i++) place('food', type, 3 + wave * 12, .2 + i * .2, .35 + (wave % 2) * .3);
  });
  // Robots introduced in World 5 join the pool only after their lessons.
  const introductions = [['robo-trash-bin', 1], ['robo-sharpshooter', 8], ['robo-cat-lady', 10], ['robo-moon', 14]];
  const enemyPool = ['mouse', 'ram', 'bucket', 'ball', 'jackolantern', 'robo-snail', 'robo-unicorn', 'robo-koshi', 'robo-crab',
    ...introductions.filter(([, introduced]) => introduced < index).map(([type]) => type)];
  const supporting = sample(enemyPool.filter(type => type !== entry.enemy), entry.enemy ? 1 : 2);
  const enemyTypes = entry.enemy ? [entry.enemy, supporting[0]] : supporting;
  const team = entry.layout === 'team';
  const count = team ? 6 : 12;
  for (let i = 0; i < count; i++) {
    const type = enemyTypes[i % enemyTypes.length];
    const shield = i === 9 ? 'red' : index % 3 === 0 && i === 10 ? 'green'
      : index % 6 === 0 && i === 11 ? 'blue' : null;
    place('enemy', type, team ? 20 + i * 25 : 4 + i * 8, .2 + (i % 4) * .2, .25 + (i % 2) * .5,
      { ...(shield ? { shield } : {}), ...(type === 'robo-crab' ? { crabDirection: i % 2 ? 'vertical' : 'horizontal' } : {}) });
  }
  if (team) {
    for (const [time, type, x] of [[5, 'striker', .3], [10, 'goalie', .5], [60, 'striker', .7], [70, 'goalie', .5]]) {
      place('enemy', type, time, x, type === 'goalie' ? .3 : .6);
    }
  } else if (entry.balls) place('enemy', 'goalie', 30, .5, .5);
  const weaponPool = ['bronze', 'silver', 'gold', 'hammer-silver',
    ...(index > 2 ? ['axe-silver', 'axe-gold'] : []),
    ...(index > 7 ? ['rope-dart-bronze', 'rope-dart-silver', 'rope-dart-gold'] : [])];
  const featuredWeapons = { axe: ['axe-silver', 'axe-gold'], 'rope-dart': ['rope-dart-silver', 'rope-dart-gold', 'rope-dart-bronze'] }[entry.weapon];
  const weaponTimes = team ? [0, 30, 60, 90, 120, 150] : [0, 20, 40, 60, 80];
  for (const [i, time] of weaponTimes.entries()) {
    place('weapon', featuredWeapons ? featuredWeapons[i % featuredWeapons.length]
      : i < 2 ? 'silver' : weaponPool[Math.floor(random() * weaponPool.length)], time, .5, .65);
  }
  const goalLevel = team || entry.balls;
  const pickups = [
    ['item', 'smiley-cookie'], ['item', 'music-box'], ['item', 'magic-sunglasses'], ['item', 'kitty-cape'],
    ['item', 'spooky-mask'], ['item', 'battery'], ['item', 'paint-pencil-red'], ['item', 'saw-blade'],
    ['item', 'cat-shield-red'], ['object', 'bumper-green'], ['object', 'bumper-red'], ['object', 'bubble-blue'],
    ['object', 'obstruction-circle'], ['object', 'obstruction-diamond'], ['object', 'cat-circle'],
    ...(index > 0 ? [['item', 'anvil']] : []),
    ...(goalLevel ? [] : [['item', 'ditto-stamp'], ...(index > 3 ? [['item', 'chisel']] : []),
      ...(index > 4 ? [['item', 'scrambler']] : [])]),
  ].filter(([, type]) => type !== entry.item);
  for (const [i, [kind, type]] of sample(pickups, 1 + Math.floor(random() * 2)).entries()) {
    place(kind, type, 10 + i * 35, i ? .7 : .3, .5);
  }
  if (entry.item) {
    const colored = ['ice-skate', 'surf-board'].includes(entry.item);
    for (const [i, time] of [entry.item === 'scrambler' ? 5 : 0, 35, 70].entries()) {
      place('item', colored ? `${entry.item}-${['green', 'red', 'blue'][i]}` : entry.item, time, .4, .4);
    }
  }
  const SOCCER_SPOTS = [[.3, .4], [.7, .4], [.5, .5], [.3, .6], [.7, .6]];
  if (team) {
    for (let i = 0; i < 16; i++) place('object', 'soccer-ball', i * 10, ...SOCCER_SPOTS[i % SOCCER_SPOTS.length]);
  } else if (entry.balls === 'explosive') {
    for (let i = 0; i < 12; i++) {
      place('object', ['soccer-ball-blue', 'soccer-ball', 'soccer-ball-green', 'soccer-ball-red'][i % 4], i * 8,
        ...SOCCER_SPOTS[i % SOCCER_SPOTS.length]);
    }
  } else if (entry.balls === 'jumbo') {
    for (let i = 0; i < 10; i++) {
      place('object', i % 5 === 4 ? 'soccer-ball-jumbo-green' : 'soccer-ball-jumbo', i * 9,
        ...SOCCER_SPOTS[i % SOCCER_SPOTS.length]);
    }
  }
  const rectangle = (id, type, x1, y1, x2, y2) => ({ id, type,
    nodes: [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }] });
  const terrainArea = {
    ice: scroll ? [[.03, .15, .13, .45], [.87, .55, .97, .85]] : [[.05, .04, .95, .19], [.05, .81, .95, .96]],
    lava: scroll ? [[.03, .3, .13, .4], [.87, .6, .97, .7]] : [[.3, .06, .7, .17], [.3, .83, .7, .94]],
    water: scroll ? [[.03, .2, .14, .45], [.86, .55, .97, .8]] : [[.12, .04, .88, .19], [.12, .81, .88, .96]],
  }[entry.terrain] ?? [];
  const terrains = terrainArea.map((area, i) => rectangle(`${entry.terrain}-${i + 1}`, entry.terrain, ...area));
  events.sort((a, b) => a.time - b.time);
  const foodPoints = events.reduce((sum, event) => sum + (event.kind === 'food' ? FOODS[event.type].value : 0), 0);
  const objective = entry.survive ? `survive for ${duration} seconds`
    : entry.teamGoalsGoal ? `help team Koshi score ${entry.teamGoalsGoal} goals before team Enemy`
      : [entry.goal && `collect ${entry.goal} food points`, entry.killGoal && `earn ${entry.killGoal} enemy points`,
        entry.goalsGoal && `score ${entry.goalsGoal} soccer goals`].filter(Boolean).join(' and ');
  const cast = [...new Set(events.filter(event => event.kind === 'enemy').map(event => event.type))]
    .sort((a, b) => (b === entry.enemy) - (a === entry.enemy) || ['striker', 'goalie'].indexOf(b) - ['striker', 'goalie'].indexOf(a))
    .slice(0, 2);
  return {
    id: `1-${75 + index}`, name: entry.name, concept: entry.concept, duration,
    goal: entry.goal ?? 0, killGoal: entry.killGoal ?? 0, goalsGoal: entry.goalsGoal ?? 0,
    ...(entry.teamGoalsGoal ? { teamGoalsGoal: entry.teamGoalsGoal } : {}),
    survive: entry.survive ?? false, heartCost: Math.ceil(foodPoints / 5), brickSet: 3,
    brickTypes, brickGroups, food: [], enemies: [], items: [], weapons: [], events,
    ...(autoscroll ? { autoscroll } : {}), ...(terrains.length ? { terrains } : {}),
    cutscene: story('garden', [...entry.dialogue,
      ['koshi', `I must ${objective}${entry.survive || entry.teamGoalsGoal ? '.' : ` within ${duration} seconds.`} Then it is snack time!`]],
    cast),
  };
});
const LEVEL_DATA = {};
for (const level of [...BASE_LEVEL_DATA, ...FOUNDRY_LEVEL_DATA, ...CHALLENGE_LEVEL_DATA, ...SCROLLER_LEVEL_DATA, ...ROLLING_ROAD_LEVEL_DATA, ...FRONTIER_LEVEL_DATA]) {
  if (Object.hasOwn(LEVEL_DATA, level.name)) throw new Error(`Duplicate level name: ${level.name}`);
  LEVEL_DATA[level.name] = level;
}
LEVEL_DATA['Tom the Toaster'] = {
  id: '2-25', name: 'Tom the Toaster', bossLevel: true, duration: 240,
  goal: 0, killGoal: 0, heartCost: Infinity, brickSet: 1,
  brickTypes: [
    ...[4, 5, 16, 17].map(id => campaignBrick(id, { boost: true })),
    ...[2, 3, 10, 11].map(id => campaignBrick(id, { slimed: true, slimeColor: 'green' })),
  ],
  food: [], enemies: [[0, 'boss', 1]], weapons: [], items: [],
  cutscene: story('workshop', [
    ['tom', 'Meet Tom the Toaster! He spins and fires toast, charges around the arena, and burns your bricks.'],
    ['koshi', 'I will dodge the red warning paths and keep my four Boost bricks safe.'],
    ['tom', 'After one to four attacks, his eyes flash ERROR! That is your chance to strike.'],
    ['boss', 'Toast protocol activated. Boost attacks accepted only during ERROR mode!'],
    ['koshi', 'Six boosted hits while he is dizzy. Then breakfast is served!'],
  ], ['boss']),
};
const campaign = typeof module !== 'undefined' && module.exports ? require('./campaign.js') : globalThis.KoshiCampaign;
const LEVELS = campaign.assembleCampaign(
  globalThis.KoshiCampaignMode?.active.id === 'official' ? campaign.OFFICIAL_LEVEL_DATA : LEVEL_DATA);

function portalPairIssues(bricks) {
  return Object.keys(PORTALS).flatMap(color => {
    const count = bricks.filter(brick => brick.portal === color && brick.absorbedBy == null).length;
    return count === 0 || count === 2 ? [] : [`${color} portals: ${count} brick${count === 1 ? '' : 's'}; exactly two required.`];
  });
}

function catTrackPath(track, map = point => point) {
  const nodes = track.nodes.map(map), segments = [];
  let length = 0;
  for (let i = 0; i < nodes.length - (track.closed ? 0 : 1); i++) {
    const a = nodes[i], b = nodes[(i + 1) % nodes.length];
    const size = Math.hypot(b.x - a.x, b.y - a.y);
    segments.push({ a, b, start: length, length: size });
    length += size;
  }
  return { nodes, segments, length, closed: track.closed };
}

function catTrackPoint(path, distance) {
  const period = path.length * (path.closed ? 1 : 2);
  let along = ((distance % period) + period) % period;
  if (!path.closed && along > path.length) along = period - along;
  const segment = path.segments.find(segment => along <= segment.start + segment.length) ?? path.segments.at(-1);
  const t = (along - segment.start) / segment.length;
  return { x: segment.a.x + (segment.b.x - segment.a.x) * t,
    y: segment.a.y + (segment.b.y - segment.a.y) * t };
}

function catTrackProjection(path, point) {
  let closest, gap = Infinity;
  for (const segment of path.segments) {
    const dx = segment.b.x - segment.a.x, dy = segment.b.y - segment.a.y;
    const t = Math.max(0, Math.min(1, ((point.x - segment.a.x) * dx + (point.y - segment.a.y) * dy) / segment.length ** 2));
    const x = segment.a.x + dx * t, y = segment.a.y + dy * t;
    const nextGap = Math.hypot(point.x - x, point.y - y);
    if (nextGap < gap) {
      closest = { x, y, distance: segment.start + segment.length * t };
      gap = nextGap;
    }
  }
  return closest;
}

function validateCatTracks(tracks) {
  const fail = message => { throw new TypeError(`Cat Tracks: ${message}`); };
  if (!Array.isArray(tracks) || tracks.length > 100) fail('expected at most 100 tracks.');
  const ids = new Set();
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const on = (a, b, c) => Math.abs(cross(a, b, c)) <= 1e-12
    && c.x >= Math.min(a.x, b.x) - 1e-12 && c.x <= Math.max(a.x, b.x) + 1e-12
    && c.y >= Math.min(a.y, b.y) - 1e-12 && c.y <= Math.max(a.y, b.y) + 1e-12;
  return tracks.map(track => {
    if (!track || typeof track !== 'object' || Array.isArray(track)) fail('each track must be an object.');
    if (typeof track.id !== 'string' || !track.id.trim() || track.id.length > 60 || ids.has(track.id)) fail('track IDs must be unique, nonempty strings of at most 60 characters.');
    ids.add(track.id);
    if (typeof track.closed !== 'boolean') fail(`${track.id}: closed must be a boolean.`);
    if (!Number.isFinite(track.speed) || track.speed < 0 || track.speed > 1000) fail(`${track.id}: speed must be from 0 to 1000 pixels per second.`);
    if (track.power !== undefined && !['yellow', 'black'].includes(track.power)) fail(`${track.id}: power must be yellow or black.`);
    if (!Array.isArray(track.nodes) || track.nodes.length < (track.closed ? 3 : 2) || track.nodes.length > 100) fail(`${track.id}: use 2–100 nodes (at least 3 for a loop).`);
    const nodes = track.nodes.map(node => {
      if (!node || typeof node !== 'object' || Array.isArray(node)
        || !['x', 'y'].every(axis => typeof node[axis] === 'number' && Number.isFinite(node[axis]) && node[axis] >= 0 && node[axis] <= 1)) fail(`${track.id}: node coordinates must be from 0 to 1.`);
      return { x: node.x, y: node.y };
    });
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      if (Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) < 1e-6) fail(`${track.id}: nodes must be distinct; loops close automatically.`);
    }
    const { segments } = catTrackPath({ ...track, nodes });
    for (let i = 0; i < segments.length; i++) for (let j = i + 1; j < segments.length; j++) {
      const { a, b } = segments[i], { a: c, b: d } = segments[j];
      const adjacent = j === i + 1 || (track.closed && i === 0 && j === segments.length - 1);
      if (adjacent) {
        const shared = j === i + 1 ? b : a, first = j === i + 1 ? a : b, last = j === i + 1 ? d : c;
        if (on(shared, first, last) || on(shared, last, first)) fail(`${track.id}: segments cannot overlap.`);
      } else if (on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b)
        || (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0)) {
        fail(`${track.id}: a track cannot intersect itself.`);
      }
    }
    return { id: track.id, nodes, closed: track.closed, speed: track.speed,
      ...(track.power === undefined ? {} : { power: track.power }) };
  });
}

function spawnRegionTriangles(nodes) {
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  for (let i = 0; i < 4; i++) {
    if (Math.abs(cross(nodes[i], nodes[(i + 1) % 4], nodes[(i + 2) % 4])) <= 1e-10) return [];
  }
  for (const i of [0, 1]) {
    const [a, b, c, d] = [0, 1, 2, 3].map(offset => nodes[(i + offset) % 4]);
    if (cross(a, c, b) * cross(a, c, d) < 0) return [[a, b, c], [a, c, d]];
  }
  return [];
}

function terrainContains(terrain, point) {
  const nodes = terrain.path?.nodes ?? terrain.nodes;
  let inside = false;
  for (let i = 0, j = nodes.length - 1; i < nodes.length; j = i++) {
    const a = nodes[j], b = nodes[i];
    const cross = (point.x - a.x) * (b.y - a.y) - (point.y - a.y) * (b.x - a.x);
    if (Math.abs(cross) <= 1e-7 && point.x >= Math.min(a.x, b.x) - 1e-7
      && point.x <= Math.max(a.x, b.x) + 1e-7 && point.y >= Math.min(a.y, b.y) - 1e-7
      && point.y <= Math.max(a.y, b.y) + 1e-7) return true;
    if ((a.y > point.y) !== (b.y > point.y)
      && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function terrainEntry(terrain, start, end) {
  if (terrainContains(terrain, start)) return { t: 0 };
  const dx = end.x - start.x, dy = end.y - start.y;
  if (!dx && !dy) return null;
  const nodes = terrain.path?.nodes ?? terrain.nodes;
  let first = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i], b = nodes[(i + 1) % nodes.length];
    const ex = b.x - a.x, ey = b.y - a.y;
    const denominator = dx * ey - dy * ex;
    if (Math.abs(denominator) < 1e-12) continue;
    const ox = a.x - start.x, oy = a.y - start.y;
    const t = (ox * ey - oy * ex) / denominator;
    const u = (ox * dy - oy * dx) / denominator;
    if (t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) {
      first = Math.min(first, Math.max(0, t));
    }
  }
  if (terrainContains(terrain, end)) first = Math.min(first, 1);
  return Number.isFinite(first) ? { t: first } : null;
}

function terrainExitPoint(terrain, point, dx, dy, distance) {
  const speed = Math.hypot(dx, dy);
  if (speed > 1e-9) return { x: point.x - dx / speed * distance, y: point.y - dy / speed * distance };
  const nodes = terrain.path?.nodes ?? terrain.nodes;
  let nearest = null, gap = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i], b = nodes[(i + 1) % nodes.length], ex = b.x - a.x, ey = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * ex + (point.y - a.y) * ey) / (ex * ex + ey * ey)));
    const x = a.x + ex * t, y = a.y + ey * t, nextGap = Math.hypot(point.x - x, point.y - y);
    if (nextGap < gap) {
      const area = nodes.reduce((sum, node, index) => {
        const next = nodes[(index + 1) % nodes.length];
        return sum + node.x * next.y - next.x * node.y;
      }, 0);
      const side = area > 0 ? 1 : -1;
      const length = Math.hypot(ex, ey);
      nearest = { x: x + side * ey / length * distance, y: y - side * ex / length * distance };
      gap = nextGap;
    }
  }
  return nearest ?? point;
}

function allowsBoundaryPlacement({ kind, type, group, track }) {
  return !group && !track && (kind === 'item'
    || kind === 'enemy' && !['wheel', 'snake', 'robo-cow'].includes(type));
}

function boundaryPlacementMargins(length, portrait = false) {
  const { width, height } = boardDimensions(portrait, 1, length);
  const extension = BRICK_THICKNESS + PLAYABLE_CLEARANCE;
  const inset = BRICK_INSET + extension;
  return { x: extension / (width - 2 * inset), y: extension / (height - 2 * inset) };
}

function validateTerrainRegions(terrains, margins) {
  const fail = message => { throw new TypeError(`Terrain: ${message}`); };
  if (!Array.isArray(terrains) || terrains.length > 100) fail('expected at most 100 regions.');
  const ids = new Set();
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const on = (a, b, c) => Math.abs(cross(a, b, c)) <= 1e-12
    && c.x >= Math.min(a.x, b.x) - 1e-12 && c.x <= Math.max(a.x, b.x) + 1e-12
    && c.y >= Math.min(a.y, b.y) - 1e-12 && c.y <= Math.max(a.y, b.y) + 1e-12;
  const intersects = (a, b, c, d) => on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b)
    || cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
  const validated = terrains.map(terrain => {
    if (!terrain || typeof terrain !== 'object' || Array.isArray(terrain)) fail('each region must be an object.');
    if (typeof terrain.id !== 'string' || !terrain.id.trim() || terrain.id.length > 60 || ids.has(terrain.id)) {
      fail('region IDs must be unique, nonempty strings of at most 60 characters.');
    }
    ids.add(terrain.id);
    if (!['ice', 'water', 'lava'].includes(terrain.type)) fail(`${terrain.id}: type must be ice, water or lava.`);
    if (!Array.isArray(terrain.nodes) || terrain.nodes.length < 3 || terrain.nodes.length > 100) {
      fail(`${terrain.id}: use 3–100 vertices.`);
    }
    const nodes = terrain.nodes.map(node => {
      if (!node || typeof node !== 'object' || Array.isArray(node)
        || !['x', 'y'].every(axis => typeof node[axis] === 'number' && Number.isFinite(node[axis])
          && node[axis] >= -margins[axis] && node[axis] <= 1 + margins[axis])) {
        fail(`${terrain.id}: vertices must be inside the board's brick perimeter.`);
      }
      return { x: node.x, y: node.y };
    });
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      if (Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) < 1e-6) {
        fail(`${terrain.id}: vertices must be distinct; polygons close automatically.`);
      }
    }
    const area = nodes.reduce((sum, node, index) => {
      const next = nodes[(index + 1) % nodes.length];
      return sum + node.x * next.y - next.x * node.y;
    }, 0) / 2;
    if (Math.abs(area) < 1e-10) fail(`${terrain.id}: the region must enclose an area.`);
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[(i + 1) % nodes.length];
      const c = nodes[j], d = nodes[(j + 1) % nodes.length];
      const adjacent = j === i + 1 || i === 0 && j === nodes.length - 1;
      if (adjacent) {
        const shared = j === i + 1 ? b : a;
        const first = j === i + 1 ? a : b, last = j === i + 1 ? d : c;
        if (on(shared, first, last) || on(shared, last, first)) fail(`${terrain.id}: edges cannot overlap.`);
      } else if (intersects(a, b, c, d)) fail(`${terrain.id}: the boundary cannot intersect itself.`);
    }
    return { id: terrain.id, type: terrain.type, nodes };
  });
  for (let i = 0; i < validated.length; i++) for (let j = i + 1; j < validated.length; j++) {
    const first = validated[i].nodes, second = validated[j].nodes;
    const intersectsBoundary = first.some((a, index) => second.some((c, otherIndex) =>
      intersects(a, first[(index + 1) % first.length], c, second[(otherIndex + 1) % second.length])));
    if (intersectsBoundary || terrainContains(validated[i], second[0]) || terrainContains(validated[j], first[0])) {
      fail(`${validated[i].id} and ${validated[j].id}: regions cannot overlap or touch.`);
    }
  }
  return validated;
}

function validateCustomLevel(value, { allowUnpairedPortals = false, allowIncompleteBoss = false, requireCatBlockConsistency = false } = {}) {
  const fail = message => { throw new TypeError(message); };
  const number = (v, min, max, name) => {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) fail(`${name} must be a number from ${min} to ${max}.`);
    return v;
  };
  const spawnRegion = (region, label) => {
    if (!Array.isArray(region) || region.length !== 4) fail(`${label} needs four vertices.`);
    const nodes = Array.from(region, (node, index) => ({
      x: number(node?.x, 0, 1, `${label} vertex ${index + 1} X`),
      y: number(node?.y, 0, 1, `${label} vertex ${index + 1} Y`),
    }));
    if (!spawnRegionTriangles(nodes).length) fail(`${label} must be a nondegenerate, non-crossing quadrilateral.`);
    return nodes;
  };
  const shield = (item, result, name) => {
    if (item.shield === undefined) return;
    if (item.kind !== 'enemy' || (item.shield !== null && !Object.hasOwn(SHIELDS, item.shield))) fail(`${name} has an invalid enemy shield.`);
    result.shield = item.shield;
  };
  const crabDirection = (item, result, name) => {
    if (item.crabDirection === undefined) return;
    if (item.kind !== 'enemy' || item.type !== 'robo-crab'
      || !['horizontal', 'vertical'].includes(item.crabDirection)) fail(`${name} has an invalid Robo Crab direction.`);
    result.crabDirection = item.crabDirection;
  };
  const carriedItems = (event, result, name) => {
    if (event.carriesCatBlock !== undefined) {
      if (event.kind !== 'enemy' || typeof event.carriesCatBlock !== 'boolean') fail(`${name} has an invalid Cat Block carrier setting.`);
      if (event.carriesCatBlock) result.carriesCatBlock = true;
    }
    if (event.carriesKey !== undefined) {
      if (event.kind !== 'enemy' || typeof event.carriesKey !== 'boolean') fail(`${name} has an invalid key carrier setting.`);
      if (event.carriesKey) result.carriesKey = true;
    }
    if (event.carriesItem !== undefined) {
      if (event.kind !== 'enemy' || typeof event.carriesItem !== 'string'
        || (!Object.hasOwn(ITEMS, event.carriesItem) && !Object.hasOwn(WEAPONS, event.carriesItem))) {
        fail(`${name} has an invalid carried item.`);
      }
      if ((event.carriesCatBlock === true && event.carriesItem !== 'cat-block')
        || (event.carriesKey === true && event.carriesItem !== 'key')) fail(`${name} specifies conflicting carried items.`);
      result.carriesItem = event.carriesItem;
    }
  };
  const containedItem = (item, result, name) => {
    if (item.kind === 'object' && OBJECTS[item.type]?.holdsItem) {
      if (typeof item.containsItem !== 'string'
        || (!Object.hasOwn(ITEMS, item.containsItem) && !Object.hasOwn(WEAPONS, item.containsItem))) {
        fail(`${name} must select a valid item or weapon inside its ${OBJECTS[item.type].name}.`);
      }
      result.containsItem = item.containsItem;
    } else if (item.containsItem !== undefined) fail(`${name}: containsItem is only supported for Item Cases and Container Balls.`);
  };
  const obstructionAppearance = (item, result, name) => {
    const obstruction = item.kind === 'object' && OBJECTS[item.type]?.obstruction;
    for (const field of ['color', 'patternColor', 'pattern']) {
      if (item[field] === undefined) continue;
      if (!obstruction) fail(`${name}: ${field} is only supported for obstructions.`);
      if (field === 'pattern' ? !OBSTRUCTION_PATTERNS.includes(item[field])
        : typeof item[field] !== 'string' || !/^#[0-9a-f]{6}$/i.test(item[field])) {
        fail(`${name} has an invalid obstruction ${field}.`);
      }
      result[field] = item[field];
    }
    for (const field of ['width', 'height', 'rotation', 'destructible', 'spiked', 'keydoor']) {
      if (item[field] === undefined) continue;
      if (!obstruction) fail(`${name}: ${field} is only supported for obstructions.`);
      if (['destructible', 'spiked', 'keydoor'].includes(field) ? typeof item[field] !== 'boolean'
        : field === 'rotation' ? !Number.isInteger(item[field]) || item[field] < 0 || item[field] > 350 || item[field] % 5 !== 0
          : !Number.isFinite(item[field]) || item[field] < 1 || item[field] > 10000) {
        fail(`${name} has an invalid obstruction ${field}.`);
      }
      result[field] = item[field];
    }
    if (obstruction && item.keydoor && item.destructible) fail(`${name}: an obstruction cannot be both destructible and a keydoor.`);
    if (item.scoreTrigger !== undefined) {
      if (!obstruction) fail(`${name}: scoreTrigger is only supported for obstructions.`);
      if (item.keydoor || item.destructible) fail(`${name}: a Trigger Obstruction cannot be a keydoor or destructible.`);
      const { type, amount } = item.scoreTrigger ?? {};
      if (typeof type !== 'string' || !Object.hasOwn(OBSTRUCTION_SCORE_TRIGGERS, type)) {
        fail(`${name}: a Trigger Obstruction requires a food, enemy, or soccer trigger.`);
      }
      if (!Number.isInteger(amount) || amount < 1 || amount > 100000) {
        fail(`${name}: a Trigger Obstruction target must be a whole number from 1 to 100000.`);
      }
      result.scoreTrigger = { type, amount };
    }
    if (!obstruction && item.keysRequired !== undefined && !(item.kind === 'item' && item.type === 'treasure-chest')) {
      fail(`${name}: keysRequired is only supported for treasure chests and keydoor obstructions.`);
    }
    if (obstruction && item.keysRequired !== undefined) {
      if (!item.keydoor) fail(`${name}: obstruction keysRequired requires a keydoor.`);
      const keysRequired = number(item.keysRequired, 1, 100000, `${name} required keys`);
      if (!Number.isInteger(keysRequired)) fail(`${name} required keys must be a whole number.`);
      result.keysRequired = keysRequired;
    }
    if (obstruction && OBJECTS[item.type].obstruction === 'circle'
      && item.width !== undefined && item.height !== undefined && item.width !== item.height) {
      fail(`${name}: circles require equal width and height.`);
    }
  };
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('Level must be a JSON object.');
  if (value.version !== 1) fail('Unsupported level version. Expected version 1.');
  if (typeof value.id !== 'string' || !value.id.trim() || value.id.length > 60) fail('Level name must contain 1–60 characters.');
  const duration = number(value.duration, 1, 3600, 'Duration');
  const goal = number(value.goal, 0, 100000, 'Food goal');
  if (!Number.isInteger(goal)) fail('Food goal must be a whole number.');
  const killGoal = value.killGoal === undefined ? 0 : number(value.killGoal, 0, 100000, 'Enemy goal');
  if (!Number.isInteger(killGoal)) fail('Enemy goal must be a whole number.');
  const goalsGoal = value.goalsGoal === undefined ? 0 : number(value.goalsGoal, 0, 100000, 'Goals required');
  if (!Number.isInteger(goalsGoal)) fail('Goals required must be a whole number.');
  const teamGoalsGoal = value.teamGoalsGoal === undefined ? 0 : number(value.teamGoalsGoal, 0, 100000, 'Team goals required');
  if (!Number.isInteger(teamGoalsGoal)) fail('Team goals required must be a whole number.');
  if (value.activationLimit != null) {
    number(value.activationLimit, 1, 100000, 'Activation limit');
    if (!Number.isInteger(value.activationLimit)) fail('Activation limit must be a whole number.');
  }
  if (value.survive !== undefined && typeof value.survive !== 'boolean') fail('Survive must be a boolean.');
  if (value.powerOn !== undefined && typeof value.powerOn !== 'boolean') fail('Starting power must be a boolean.');
  if (value.survive && (goal || killGoal || goalsGoal || teamGoalsGoal)) fail('Survival cannot be combined with food, enemy or soccer goals.');
  if (value.bossLevel !== undefined && typeof value.bossLevel !== 'boolean') fail('Boss level must be a boolean.');
  if (value.bossLevel && value.survive) fail('Boss levels cannot use survival as their win condition.');
  if (teamGoalsGoal && (value.bossLevel || goal || killGoal || goalsGoal)) fail('A team soccer race cannot be combined with other win conditions.');
  if (!value.survive && !value.bossLevel && !goal && !killGoal && !goalsGoal && !teamGoalsGoal) fail('Food goal, enemy goal or soccer goals must be positive unless survival is selected.');
  const heartCost = value.heartCost === null ? null : number(value.heartCost, 1, 100000, 'Heart cost');
  if (heartCost !== null && !Number.isInteger(heartCost)) fail('Heart cost must be a whole number or null.');
  if (![1, 3].includes(value.brickSet)) fail('Brick set must be 1 or 3 (slow and fast bricks each).');
  const tracks = validateCatTracks(value.tracks === undefined ? [] : value.tracks);
  const length = value.autoscroll?.length;
  const margins = boundaryPlacementMargins(Number.isInteger(length) && length >= 8 && length <= 1000 ? length : 8);
  const terrains = validateTerrainRegions(value.terrains === undefined ? [] : value.terrains, margins);
  const fixedCoordinate = (entry, axis, name) => {
    const margin = allowsBoundaryPlacement(entry) ? margins[axis] : 0;
    return number(entry[axis], -margin, 1 + margin, name);
  };
  if (!Array.isArray(value.events) || value.events.length > 2000) fail('Events must be an array of at most 2000 placements.');
  const events = value.events.map((event, i) => {
    const name = `Event ${i + 1}`;
    if (!event || typeof event !== 'object' || Array.isArray(event)) fail(`${name} must be an object.`);
    event = normalizeLegacyObstruction(event);
    let spawnPercent;
    if (event.spawnPercent !== undefined) {
      if (!value.autoscroll) fail(`${name}: screen-position spawning requires an autoscrolling level.`);
      if (event.random) fail(`${name}: screen-position spawning requires a fixed center.`);
      spawnPercent = number(event.spawnPercent, 0, 100, `${name} screen crossing percentage`);
    }
    const time = spawnPercent === undefined ? number(event.time, 0, Number.MAX_SAFE_INTEGER, `${name} time`) : 0;
    if (event.random !== undefined && typeof event.random !== 'boolean') fail(`${name} random location must be a boolean.`);
    const random = event.random === true;
    const x = random ? undefined : fixedCoordinate(event, 'x', `${name} X`);
    const y = random ? undefined : fixedCoordinate(event, 'y', `${name} Y`);
    let group;
    if (event.group !== undefined) {
      const value = event.group;
      if (!value || typeof value !== 'object' || Array.isArray(value) || !['line', 'circle'].includes(value.shape)) fail(`${name} group must be a line or circle.`);
      const count = number(value.count, 2, 100, `${name} group count`);
      if (!Number.isInteger(count)) fail(`${name} group count must be a whole number.`);
      group = { shape: value.shape, count };
      if (value.size !== undefined) group.size = number(value.size, .001, 1, `${name} group size`);
      if (value.angle !== undefined) {
        if (value.shape !== 'line') fail(`${name}: only lines support an angle.`);
        group.angle = number(value.angle, 0, 360, `${name} line angle`);
      }
      const angle = (group.angle ?? 0) * Math.PI / 180;
      if (!random && (((x === 0 || x === 1) && (group.shape === 'circle' || Math.abs(Math.cos(angle)) > 1e-9))
        || ((y === 0 || y === 1) && (group.shape === 'circle' || Math.abs(Math.sin(angle)) > 1e-9)))) {
        fail(`${name} group center must leave room for its formation inside the playable area.`);
      }
    }
    const types = { food: FOODS, enemy: { mouse: true, wheel: true, ram: true, bucket: true, ball: true, jackolantern: true, snake: true, goalie: true, striker: true, 'robo-koshi': true, 'robo-snail': true, 'robo-fly': true, 'robo-cow': true, 'robo-unicorn': true, 'robo-crab': true, 'robo-love-bug': true,     'robo-trash-bin': true, 'robo-moon': true, 'robo-sharpshooter': true, 'robo-cat-lady': true, 'robo-octopus-red': true, 'robo-octopus-blue': true, 'robo-star': true, boss: true, 'tom-frog': true }, weapon: WEAPONS, item: ITEMS, object: OBJECTS };
    if (!Object.hasOwn(types, event.kind) || !Object.hasOwn(types[event.kind], event.type)) fail(`${name} has an unknown category or type.`);
        if (event.kind === 'enemy' && isOctopusType(event.type)) {
          const waters = terrains.filter(terrain => terrain.type === 'water');
          if (!waters.length) fail(`${name}: a Robo Octopus needs a water terrain region.`);
          if (!random && !waters.some(terrain => terrainContains(terrain, { x, y }))) {
            fail(`${name}: place the Robo Octopus inside a water terrain region.`);
          }
        }
    let randomCount;
    if (event.randomCount !== undefined) {
      if (!random || group) {
        fail(`${name} independent random placements require a random location without a formation.`);
      }
      randomCount = number(event.randomCount, 2, 100, `${name} independent random placement count`);
      if (!Number.isInteger(randomCount)) fail(`${name} independent random placement count must be a whole number.`);
    }
    if (!random && !group) {
      if (event.kind === 'enemy' && event.type === 'wheel' && x !== 0 && x !== 1 && y !== 0 && y !== 1) fail(`${name}: wheels must start on an edge of the playable area.`);
      if (event.kind === 'enemy' && event.type === 'snake' && x !== 0 && x !== 1 && y !== 0 && y !== 1) fail(`${name}: snakes must start on an edge of the playable area.`);
      if (event.kind === 'enemy' && event.type === 'robo-cow' && x !== 0 && x !== 1 && y !== 0 && y !== 1) fail(`${name}: Robo Cows must start on an edge of the playable area.`);
    }
    const result = { time, ...(spawnPercent === undefined ? {} : { spawnPercent }), kind: event.kind, type: event.type, ...(random ? { random: true } : { x, y }),
      ...(group ? { group } : {}), ...(randomCount === undefined ? {} : { randomCount }) };
    if (event.region !== undefined) {
      if (!random) fail(`${name} spawn region requires a random location.`);
      result.region = spawnRegion(event.region, `${name} spawn region`);
    }
    shield(event, result, name);
    crabDirection(event, result, name);
    if (isBossType(event.type) && (group || randomCount || event.shield)) fail(`${name}: a boss must be a single, unshielded enemy.`);
    obstructionAppearance(event, result, name);
    containedItem(event, result, name);
    if (event.track !== undefined) {
      if (event.kind !== 'object' || !(OBJECTS[event.type].bumper || OBJECTS[event.type].obstruction)
        || random || group) fail(`${name}: Cat Tracks require a single fixed obstruction or bumper.`);
      if (!tracks.some(track => track.id === event.track)) fail(`${name}: unknown Cat Track.`);
      result.track = event.track;
    }
    carriedItems(event, result, name);
    if (event.keysRequired !== undefined && !(event.kind === 'item' && event.type === 'treasure-chest')
      && !(event.kind === 'object' && OBJECTS[event.type]?.obstruction && event.keydoor)) {
      fail(`${name}: keysRequired is only supported for treasure chests and keydoor obstructions.`);
    }
    if (event.kind === 'item' && event.type === 'treasure-chest') {
      const keysRequired = number(event.keysRequired ?? 1, 1, 100000, `${name} required keys`);
      if (!Number.isInteger(keysRequired)) fail(`${name} required keys must be a whole number.`);
      result.keysRequired = keysRequired;
    }
    if (event.kind === 'object' && event.lifetime != null) fail(`${name}: objects cannot have a lifetime; soccer balls persist until scored and other objects until used or the level ends.`);
    if (event.kind === 'food') result.lifetime = number(event.lifetime, .1, 3600, `${name} food lifetime`);
    else if (['item', 'weapon'].includes(event.kind) && event.lifetime != null) {
      result.lifetime = number(event.lifetime, .1, 3600, `${name} object lifetime`);
    }
    return result;
  });
  if (events.reduce((sum, event) => sum + (event.group?.count ?? event.randomCount ?? 1), 0) > 2000) fail('Events must spawn at most 2000 game elements in total.');
  const result = { version: 1, id: value.id.trim(), duration, goal, heartCost, brickSet: value.brickSet, events };
  if (value.koshiStart !== undefined) {
    const start = value.koshiStart;
    if (!start || typeof start !== 'object' || Array.isArray(start)) fail('Koshi starting point must be an object.');
    result.koshiStart = { x: number(start.x, 0, 1, 'Koshi starting X'), y: number(start.y, 0, 1, 'Koshi starting Y') };
  }
  if (value.tracks !== undefined) result.tracks = tracks;
  if (value.terrains !== undefined) result.terrains = terrains;
  if (value.bossLevel !== undefined) result.bossLevel = value.bossLevel;
  const bosses = events.filter(event => event.kind === 'enemy' && isBossType(event.type));
  if (bosses.length && !value.bossLevel) fail('Enable Boss level before placing a boss.');
  if (bosses.length > 1 || (value.bossLevel && !allowIncompleteBoss && bosses.length !== 1)) {
    fail('A boss level must contain exactly one boss enemy.');
  }
  if (value.killGoal !== undefined) result.killGoal = killGoal;
  if (value.goalsGoal !== undefined) result.goalsGoal = goalsGoal;
  if (value.teamGoalsGoal !== undefined) result.teamGoalsGoal = teamGoalsGoal;
  if (value.activationLimit !== undefined) result.activationLimit = value.activationLimit;
  if (value.powerOn !== undefined) result.powerOn = value.powerOn;
  if (value.survive !== undefined) result.survive = value.survive;
  if (value.autoscroll !== undefined) {
    const scroll = value.autoscroll;
    if (!scroll || typeof scroll !== 'object' || Array.isArray(scroll)) fail('Autoscroll must be an object.');
    const length = number(scroll.length, 8, 1000, 'Autoscroll length');
    if (!Number.isInteger(length)) fail('Autoscroll length must be a whole brick count.');
    const speed = number(scroll.speed, 0, 100, 'Initial camera speed');
    if (!Array.isArray(scroll.events) || scroll.events.length > 2000) fail('Camera events must be an array of at most 2000 speed changes.');
    const times = new Set();
    result.autoscroll = { length, speed, events: scroll.events.map((event, i) => {
      if (!event || typeof event !== 'object' || Array.isArray(event)) fail(`Camera event ${i + 1} must be an object.`);
      const time = number(event.time, 0, duration, `Camera event ${i + 1} time`);
      if (time >= duration) fail(`Camera event ${i + 1} must occur before the level ends.`);
      if (times.has(time)) fail('Camera events must have distinct times.');
      times.add(time);
      return { time, speed: number(event.speed, 0, 100, `Camera event ${i + 1} speed`) };
    }).sort((a, b) => a.time - b.time) };
  }
  if (value.catBlock !== undefined) {
    const catBlock = value.catBlock;
    if (!catBlock || typeof catBlock !== 'object' || Array.isArray(catBlock)
      || typeof catBlock.description !== 'string' || !catBlock.description.trim() || catBlock.description.length > 500) {
      fail('Cat Block description must contain 1–500 characters.');
    }
    result.catBlock = { description: catBlock.description.trim(), messages: { ...CAT_BLOCK_MESSAGES } };
    if (catBlock.trigger !== undefined) {
      const trigger = catBlock.trigger;
      if (!trigger || typeof trigger !== 'object' || Array.isArray(trigger)
        || !Object.hasOwn(CAT_BLOCK_TRIGGERS, trigger.type)) fail('Cat Block has an invalid trigger type.');
      const definition = CAT_BLOCK_TRIGGERS[trigger.type];
      const saved = { type: trigger.type };
      if (definition.amount) {
        saved.amount = number(trigger.amount, trigger.type === 'time' ? .001 : 0, 100000, 'Cat Block trigger amount');
        if (trigger.type !== 'time' && !Number.isInteger(saved.amount)) fail('Cat Block trigger amount must be a whole number.');
      }
      if (definition.enemy) {
        if (!Object.hasOwn(CHARACTERS, trigger.enemyType) || ['koshi', 'tom'].includes(trigger.enemyType)) fail('Cat Block has an invalid enemy type.');
        saved.enemyType = trigger.enemyType;
      }
      if (definition.brick) {
        if (!Object.hasOwn(CAT_BRICK_TYPES, trigger.brickType)) fail('Cat Block has an invalid brick type.');
        saved.brickType = trigger.brickType;
      }
      result.catBlock.trigger = saved;
      result.catBlock.description = catBlockDescription(saved);
    }
  }
  if (value.cutscene !== undefined) result.cutscene = validateCutscene(value.cutscene);
  if (value.levelInfo !== undefined) result.levelInfo = validateLevelInfo(value.levelInfo);
  if (value.brickTypes !== undefined) {
    if (!Array.isArray(value.brickTypes) || value.brickTypes.length > 2000) fail('Brick types must be an array of at most 2000 edge overrides.');
    result.brickTypes = value.brickTypes.map((entry, i) => {
      if (!entry || !['top', 'bottom', 'left', 'right'].includes(entry.edge) || !(['cinder', 'goal'].includes(entry.kind) || Object.hasOwn(COOLDOWNS, entry.kind))) fail(`Brick override ${i + 1} has an unknown edge or type.`);
      const start = number(entry.start, 0, 1, `Brick override ${i + 1} start`);
      const end = number(entry.end, 0, 1, `Brick override ${i + 1} end`);
      if (end <= start) fail(`Brick override ${i + 1} must have an end greater than its start.`);
      const override = { edge: entry.edge, start, end, kind: entry.kind };
      if (entry.goalTeam !== undefined) {
        if (entry.kind !== 'goal' || !['koshi', 'enemy'].includes(entry.goalTeam)) fail(`Brick override ${i + 1} has an invalid goal team.`);
        if (value.bossLevel) fail('Boss levels cannot have team soccer goals.');
        override.goalTeam = entry.goalTeam;
      }
      if (entry.crumbler !== undefined) {
        override.crumbler = entry.crumbler === null ? null : number(entry.crumbler, 1, 100000, `Brick override ${i + 1} selections`);
        if (override.crumbler !== null && !Number.isInteger(override.crumbler)) fail(`Brick override ${i + 1} selections must be a whole number.`);
      }
      if (entry.warped !== undefined) override.warped = entry.warped === null ? null : number(entry.warped, .1, 3600, `Brick override ${i + 1} warped value`);
      if (entry.slimeColor !== undefined) {
        if (typeof entry.slimeColor !== 'string' || !Object.hasOwn(SLIMES, entry.slimeColor)) fail(`Brick override ${i + 1} has an unknown slime color.`);
        override.slimeColor = entry.slimeColor;
      }
      if (entry.conveyorDirection !== undefined) {
        if (!['clockwise', 'counterclockwise'].includes(entry.conveyorDirection)) fail(`Brick override ${i + 1} has an unknown conveyor direction.`);
        override.conveyorDirection = entry.conveyorDirection;
      }
      for (const attribute of ['slimed', 'springs', 'spikes', 'conveyor', 'barrier', 'power']) {
        if (entry[attribute] === undefined) continue;
        if (typeof entry[attribute] !== 'boolean') fail(`Brick override ${i + 1} ${attribute} must be a boolean.`);
        override[attribute] = entry[attribute];
      }
      if (entry.portal !== undefined) {
        if (entry.portal !== null && (typeof entry.portal !== 'string' || !Object.hasOwn(PORTALS, entry.portal))) fail(`Brick override ${i + 1} has an unknown portal color.`);
        override.portal = entry.portal;
      }
      if (entry.turret !== undefined) {
        if (entry.turret !== null && !['fireball', 'laser'].includes(entry.turret)) fail(`Brick override ${i + 1} has an unknown turret type.`);
        override.turret = entry.turret;
      }
      if (entry.hazard !== undefined) {
        const hazard = entry.hazard;
        if (hazard === null) override.hazard = null;
        else {
          if (!hazard || typeof hazard !== 'object' || Array.isArray(hazard) || typeof hazard.type !== 'string'
            || !Object.hasOwn(HAZARDS, hazard.type)) fail(`Brick override ${i + 1} has an unknown hazard type.`);
          override.hazard = { type: hazard.type };
          if (hazard.power !== undefined) {
            if (hazard.power !== null && !['black', 'yellow'].includes(hazard.power)) fail(`Brick override ${i + 1} has an unknown hazard power color.`);
            override.hazard.power = hazard.power;
          }
          if (hazard.interval !== undefined) {
            if (!HAZARDS[hazard.type].interval) fail(`Brick override ${i + 1}: continuous hazards cannot have a firing interval.`);
            override.hazard.interval = number(hazard.interval, .1, 3600, `Brick override ${i + 1} hazard interval`);
          }
          for (const field of ['color', 'pattern', 'patternColor']) {
            if (hazard[field] === undefined) continue;
            if (!HAZARDS[hazard.type].appearance) fail(`Brick override ${i + 1}: only Obstructor Guns have a ${field}.`);
            if (field === 'pattern' ? !OBSTRUCTION_PATTERNS.includes(hazard[field])
              : typeof hazard[field] !== 'string' || !/^#[0-9a-f]{6}$/i.test(hazard[field])) {
              fail(`Brick override ${i + 1} has an invalid obstructor ${field}.`);
            }
            override.hazard[field] = hazard[field];
          }
        }
      }
      if (entry.toggle !== undefined) {
        if (entry.toggle !== null && ![1, 2, 4].includes(entry.toggle)) fail(`Brick override ${i + 1} toggle must require 1, 2, or 4 clicks.`);
        override.toggle = entry.toggle;
      }
      if (entry.boost !== undefined) {
        if (typeof entry.boost !== 'boolean') fail(`Brick override ${i + 1} boost must be a boolean.`);
        override.boost = entry.boost;
      }
      if (entry.spawner !== undefined) {
        if (entry.spawner === null) override.spawner = null;
        else {
          const spawn = normalizeLegacyObstruction(entry.spawner), types = { food: FOODS, weapon: WEAPONS, enemy: { mouse: true, wheel: true, ram: true, bucket: true, ball: true, jackolantern: true, snake: true, goalie: true, striker: true, 'robo-koshi': true, 'robo-snail': true, 'robo-fly': true, 'robo-cow': true, 'robo-unicorn': true, 'robo-crab': true,           'robo-love-bug': true, 'robo-trash-bin': true, 'robo-moon': true, 'robo-sharpshooter': true, 'robo-cat-lady': true, 'robo-octopus-red': true, 'robo-octopus-blue': true, 'robo-star': true }, heart: { heart: true }, item: ITEMS, object: OBJECTS };
          if (!spawn || !Object.hasOwn(types, spawn.kind) || !Object.hasOwn(types[spawn.kind], spawn.type)) fail(`Brick override ${i + 1} has an unknown spawning item.`);
          override.spawner = { kind: spawn.kind, type: spawn.type };
          if (spawn.initiallyActive !== undefined) {
            if (typeof spawn.initiallyActive !== 'boolean') fail(`Brick override ${i + 1} spawner initiallyActive must be a boolean.`);
            override.spawner.initiallyActive = spawn.initiallyActive;
          }
                    if (spawn.kind === 'enemy' && isOctopusType(spawn.type)
                      && !terrains.some(terrain => terrain.type === 'water')) {
                      fail(`Brick override ${i + 1}: a Robo Octopus spawner needs a water terrain region.`);
                    }
          if (spawn.region !== undefined) {
            const label = `Brick override ${i + 1} spawn region`;
            if (spawn.x !== undefined || spawn.y !== undefined) fail(`${label} cannot be combined with a fixed location.`);
            override.spawner.region = spawnRegion(spawn.region, label);
          }
          if (spawn.x !== undefined || spawn.y !== undefined) {
            override.spawner.x = fixedCoordinate(spawn, 'x', `Brick override ${i + 1} spawn X`);
            override.spawner.y = fixedCoordinate(spawn, 'y', `Brick override ${i + 1} spawn Y`);
                      if (spawn.kind === 'enemy' && isOctopusType(spawn.type)
                        && !terrains.some(terrain => terrain.type === 'water' && terrainContains(terrain, { x: override.spawner.x, y: override.spawner.y }))) {
                        fail(`Brick override ${i + 1}: place the Robo Octopus spawn point inside a water terrain region.`);
                      }
            if (spawn.kind === 'enemy' && ['wheel', 'snake', 'robo-cow'].includes(spawn.type)) {
              Object.assign(override.spawner, snapWheel(override.spawner.x, override.spawner.y));
            }
          }
          shield(spawn, override.spawner, `Brick override ${i + 1}`);
          crabDirection(spawn, override.spawner, `Brick override ${i + 1}`);
          carriedItems(spawn, override.spawner, `Brick override ${i + 1}`);
          obstructionAppearance(spawn, override.spawner, `Brick override ${i + 1}`);
          containedItem(spawn, override.spawner, `Brick override ${i + 1}`);
          if (spawn.kind === 'object' && spawn.lifetime != null) fail(`Brick override ${i + 1}: objects cannot have a lifetime.`);
          if (spawn.kind === 'food') override.spawner.lifetime = number(spawn.lifetime, .1, 3600, `Brick override ${i + 1} spawn food lifetime`);
          else if (['item', 'weapon'].includes(spawn.kind) && spawn.lifetime != null) {
            override.spawner.lifetime = number(spawn.lifetime, .1, 3600, `Brick override ${i + 1} spawn object lifetime`);
          }
        }
      }
      if (override.slimed && override.springs) fail(`Brick override ${i + 1} cannot be both Slimed and Springs.`);
      if (override.spikes && (override.slimed || override.springs)) fail(`Brick override ${i + 1} cannot combine Spikes with Slimed or Springs.`);
      if (override.conveyor && (override.slimed || override.springs || override.spikes)) fail(`Brick override ${i + 1} cannot combine Conveyor with another surface.`);
      if (CONTACT_SURFACES.filter(attribute => override[attribute]).length > 1) fail(`Brick override ${i + 1} cannot combine contact surfaces.`);
      if (override.kind === 'cinder' && ['crumbler', 'warped', 'toggle', 'power', ...CONTACT_SURFACES].some(attribute => override[attribute])) fail(`Brick override ${i + 1}: Cinder bricks cannot have modifiers or contact surfaces.`);
      if (override.kind === 'goal' && ['crumbler', 'warped', 'toggle', 'power', ...CONTACT_SURFACES].some(attribute => override[attribute])) fail(`Brick override ${i + 1}: Goal bricks cannot have modifiers or contact surfaces.`);
      return override;
    });
  }
  const bricks = makeBricks(false, 1, result.autoscroll?.length);
  applyBrickTypes(bricks, result.brickTypes);
  if (value.brickGroups !== undefined) {
    if (!Array.isArray(value.brickGroups) || value.brickGroups.length > bricks.length / 2) fail(`Brick groups must be an array of at most ${Math.floor(bricks.length / 2)} groups.`);
    const dimensions = boardDimensions(false, 1, result.autoscroll?.length);
    const used = new Set(), perimeter = brickPerimeter(bricks, dimensions.width, dimensions.height);
    result.brickGroups = value.brickGroups.map((group, i) => {
      const name = `Brick group ${i + 1}`;
      if (!group || !Array.isArray(group.members) || group.members.length < 2 || group.members.length > bricks.length) fail(`${name} needs 2–${bricks.length} brick IDs.`);
      const members = group.members.map(id => {
        if (!Number.isInteger(id) || id < 0 || id >= bricks.length || used.has(id)) fail(`${name} has an invalid, duplicate, or overlapping brick ID.`);
        used.add(id); return id;
      });
      if (!Number.isInteger(group.owner) || !members.includes(group.owner)) fail(`${name} owner must be one of its members.`);
      const selected = new Set(members);
      const starts = perimeter.filter((id, index) => selected.has(id) && !selected.has(perimeter[(index + perimeter.length - 1) % perimeter.length]));
      if (members.length !== bricks.length && starts.length !== 1) fail(`${name} members must be adjacent along the perimeter.`);
      if (members.some(id => bricks[id].kind === 'cinder') && members.some(id => bricks[id].kind !== 'cinder')) fail(`${name} can combine Cinder only with other Cinder bricks.`);
      if (members.some(id => bricks[id].kind === 'goal') && members.some(id => bricks[id].kind !== 'goal')) fail(`${name} can combine Goal only with other Goal bricks.`);
      return { owner: group.owner, members };
    });
  }
  applyBrickGroups(bricks, result.brickGroups);
  const spawners = bricks.filter(brick => brick.absorbedBy == null && brick.spawner).map(brick => brick.spawner);
  const sources = [...result.events, ...spawners];
  const sourceType = source => source.kind === 'enemy' && carriedItemType(source) === 'cat-block' ? 'carrier'
    : source.kind === 'object' && OBJECTS[source.type]?.holdsItem
      ? source.containsItem === 'cat-block' ? 'spawn' : source.containsItem === 'treasure-chest' ? 'chest' : null
    : source.kind === 'item' && source.type === 'cat-block' ? 'spawn'
      : source.kind === 'item' && source.type === 'treasure-chest' ? 'chest' : null;
  const catSources = sources.filter(source => sourceType(source));
  const hasCatBlockSource = catSources.length > 0;
  if (hasCatBlockSource && !result.catBlock) fail('Enable Cat Block in level settings and add its collection description.');
  if (requireCatBlockConsistency && result.catBlock) {
    const type = result.catBlock.trigger?.type;
    if (['spawn', 'carrier', 'chest'].includes(type)) {
      if (!catSources.some(source => sourceType(source) === type)) {
        fail(`Cat Block trigger "${type}" requires a matching ${type === 'carrier' ? 'enemy carrying a Cat Block' : type === 'chest' ? 'treasure chest' : 'Cat Block pickup or spawner'}.`);
      }
      if (catSources.some(source => sourceType(source) !== type)) {
        fail(`Cat Block sources do not match the selected "${type}" trigger. Remove the conflicting pickups, carriers or chests.`);
      }
    } else if (type && hasCatBlockSource) {
      fail('Achievement Cat Block triggers cannot include Cat Block pickups, carriers or treasure chests.');
    } else if (!type && !hasCatBlockSource) {
      fail('Cat Block requires a collection trigger or a pickup, carrier or treasure chest.');
    }
    if (catSources.reduce((sum, source) => sum + (source.group?.count ?? source.randomCount ?? 1), 0) > 1) {
      fail('A level can include only one Cat Block source: one pickup, enemy carrier, treasure chest or spawner.');
    }
    const chests = catSources.filter(source => sourceType(source) === 'chest');
    if (chests.length) {
        const isKey = source => source.kind === 'item' && source.type === 'key'
          || source.kind === 'object' && OBJECTS[source.type]?.holdsItem && source.containsItem === 'key'
          || source.kind === 'enemy' && carriedItemTypes(source).includes('key');
      const isBattery = source => source.kind === 'item' && source.type === 'battery'
        || source.kind === 'object' && OBJECTS[source.type]?.holdsItem && source.containsItem === 'battery';
      const keySpawners = spawners.filter(isKey).length;
      const count = entries => entries.reduce((sum, source) => sum + (source.group?.count ?? source.randomCount ?? 1), 0);
      const batteries = count(sources.filter(isBattery));
      const keys = count(sources.filter(isKey)) + (keySpawners ? batteries : 0);
      if (!chests.some(chest => keys >= (chest.keysRequired ?? 1))) {
        fail('Cat Block treasure chests require more keys than the level provides. Add keys or key-carrying enemies, or reduce the required keys.');
      }
    }
  }
  const issues = portalPairIssues(bricks);
  if (!allowUnpairedPortals && issues.length) fail(issues.join(' '));
  return result;
}

function applyBrickGroups(bricks, groups = []) {
  for (const group of groups) {
    for (const id of group.members) {
      bricks[id].initialOwner = id === group.owner ? null : group.owner;
      bricks[id].absorbedBy = bricks[id].initialOwner;
    }
  }
}

function brickPerimeter(bricks, width, height) {
  const regions = brickRegions(bricks, width, height);
  return ['top', 'right', 'bottom', 'left'].flatMap(edge => {
    const group = bricks.filter(brick => regions.get(brick.id).edge === edge)
      .sort((a, b) => regions.get(a.id).start - regions.get(b.id).start);
    return (edge === 'bottom' || edge === 'left' ? group.reverse() : group).map(brick => brick.id);
  });
}

function brickRegions(bricks, width, height) {
  const groups = { top: [], bottom: [], left: [], right: [] };
  for (const brick of bricks) {
    if (brick.region) {
      const edge = width > height
        ? { top: 'right', right: 'bottom', bottom: 'left', left: 'top' }[brick.region.edge]
        : brick.region.edge;
      groups[edge].push(brick);
      continue;
    }
    const distances = [brick.y, height - brick.y - brick.h, brick.x, width - brick.x - brick.w].map(distance => Math.round(distance * 1e6) / 1e6);
    groups[Object.keys(groups)[distances.indexOf(Math.min(...distances))]].push(brick);
  }
  const regions = new Map();
  for (const [edge, group] of Object.entries(groups)) {
    group.sort((a, b) => edge === 'top' || edge === 'bottom' ? a.x - b.x : a.y - b.y);
    group.forEach((brick, i) => regions.set(brick.id, { edge, start: i / group.length, end: (i + 1) / group.length }));
  }
  return regions;
}

function snapWheel(x, y) {
  const distances = [x, 1 - x, y, 1 - y];
  const edge = distances.indexOf(Math.min(...distances));
  return { x: edge === 0 ? 0 : edge === 1 ? 1 : x, y: edge === 2 ? 0 : edge === 3 ? 1 : y };
}

function turretGeometry(brick, width, height, catRadius = 21) {
  const edge = brickRegions([brick], width, height).get(brick.id).edge;
  const direction = { top: { x: 0, y: 1 }, right: { x: -1, y: 0 },
    bottom: { x: 0, y: -1 }, left: { x: 1, y: 0 } }[edge];
  const anchor = edge === 'top' ? { x: brick.x + brick.w / 2, y: brick.y + brick.h }
    : edge === 'bottom' ? { x: brick.x + brick.w / 2, y: brick.y }
      : edge === 'left' ? { x: brick.x + brick.w, y: brick.y + brick.h / 2 }
        : { x: brick.x, y: brick.y + brick.h / 2 };
  const center = { x: anchor.x + direction.x * catRadius, y: anchor.y + direction.y * catRadius };
  return { edge, anchor, center, direction, domeRadius: TURRET_DOME_RADIUS };
}

function middleBrickInGroup(owner, bricks, perimeter, width = null, height = null, catRadius = 21) {
  const ids = new Set(bricks.filter(brick => brick.id === owner.id || brick.absorbedBy === owner.id).map(brick => brick.id));
  if (ids.size < 2) return owner;
  const n = perimeter.length;
  const first = perimeter.findIndex((id, i) => ids.has(id) && !ids.has(perimeter[(i + n - 1) % n]));
  const start = first < 0 ? perimeter.indexOf(owner.id) : first;
  const chain = Array.from({ length: n }, (_, k) => perimeter[(start + k) % n]).filter(id => ids.has(id));
  // The perimeter runs clockwise, so even-sized groups use the clockwise middle sub-brick.
  const middle = Math.floor(chain.length / 2);
  // A corner sub-brick whose face center is covered by the perpendicular wall cannot launch
  // shots or portal exits, so use the nearest clear sub-brick (clockwise first on ties).
  width ??= Math.max(...bricks.map(brick => brick.x + brick.w)) + Math.min(...bricks.map(brick => brick.x));
  height ??= Math.max(...bricks.map(brick => brick.y + brick.h)) + Math.min(...bricks.map(brick => brick.y));
  const clear = brick => {
    const { center } = turretGeometry(brick, width, height, catRadius);
    return !bricks.some(other => other.id !== brick.id && circleTouchesBrick(center.x, center.y, catRadius, other));
  };
  for (let distance = 0; distance < chain.length; distance++) {
    for (const index of distance ? [middle + distance, middle - distance] : [middle]) {
      if (index >= 0 && index < chain.length && clear(bricks[chain[index]])) return bricks[chain[index]];
    }
  }
  return bricks[chain[middle]];
}

function brickEditRegions(bricks) {
  return new Map(bricks.map(brick => [brick.id, brick.region]));
}

function brickShape(parts, crumbly = false, wear = 0, bounds = null) {
  wear = crumbly ? Math.max(0, Math.min(1, wear)) : 0;
  const coordinates = axis => [...new Set(parts.flatMap(part =>
    [part[axis], part[axis] + part[axis === 'x' ? 'w' : 'h']].map(value => Math.round(value * 1e6) / 1e6)))].sort((a, b) => a - b);
  const xs = coordinates('x'), ys = coordinates('y');
  const x = bounds?.x ?? xs[0], y = bounds?.y ?? ys[0];
  const w = bounds?.w ?? xs.at(-1) - x, h = bounds?.h ?? ys.at(-1) - y;
  const edges = new Map();
  const edge = (a, b) => {
    const reverse = `${b}:${a}`;
    if (edges.has(reverse)) edges.delete(reverse);
    else edges.set(`${a}:${b}`, { a, b });
  };
  // Cancel shared cell edges so the outline contains no seams between absorbed bricks.
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < ys.length - 1; j++) {
      const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
      if (!parts.some(part => cx >= part.x && cx <= part.x + part.w && cy >= part.y && cy <= part.y + part.h)) continue;
      const a = `${i},${j}`, b = `${i + 1},${j}`, c = `${i + 1},${j + 1}`, d = `${i},${j + 1}`;
      edge(a, b); edge(b, c); edge(c, d); edge(d, a);
    }
  }
  const outgoing = new Map([...edges.values()].map(item => [item.a, item.b]));
  const point = key => {
    const [i, j] = key.split(',').map(Number);
    return [xs[i] - x, ys[j] - y];
  };
  let path = '';
  const polygon = [];
  const loops = [];
  const normalized = ([px, py]) => `${px / w} ${py / h}`;
  while (outgoing.size) {
    const start = outgoing.keys().next().value;
    let current = start;
    const loop = [point(start)];
    do {
      const next = outgoing.get(current);
      outgoing.delete(current);
      if (crumbly) {
        const [ax, ay] = point(current), [bx, by] = point(next);
        const dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy);
        const mx = x + (ax + bx) / 2 - dy / length * .001;
        const my = y + (ay + by) / 2 + dx / length * .001;
        // A merged perimeter can be large while its solid rim stays thin.
        const thickness = Math.min(w, h, Math.max(...parts.filter(part =>
          mx >= part.x && mx <= part.x + part.w && my >= part.y && my <= part.y + part.h)
          .map(part => dx === 0 ? part.w : part.h)));
        const cuts = Math.max(1, Math.floor(length / 12));
        for (let i = 0; i < cuts; i++) {
          const variation = (Math.round(ax * 3 + ay * 5 + bx + by * 7) + i * 17) % 23;
          const depth = Math.min(
            (3.5 + variation % 7 * .85) * (1 + wear * (1.2 + variation % 4 * .6))
              + wear * thickness * (.12 + variation % 4 * .03),
            length / cuts * .48 + wear * thickness * .25,
            thickness * (.3 + wear * .14));
          const start = .04 + variation % 5 * .035;
          const tip = .3 + variation % 6 * .045;
          const end = .78 + variation % 4 * .05;
          const shoulder = depth * wear * (variation % 3) * .12;
          for (const [offset, inset] of [[start, shoulder], [tip, depth], [tip + .16, depth * (.2 + variation % 3 * .2)], [end, shoulder]]) {
            const t = (i + offset) / cuts;
            loop.push([ax + dx * t - dy / length * inset, ay + dy * t + dx / length * inset]);
          }
        }
      }
      loop.push(point(next));
      current = next;
    } while (current !== start);
    path += `M${loop.map(normalized).join('L')}Z`;
    loops.push(loop);
    // Double back along the bridge so even-odd clipping preserves holes in a full perimeter.
    if (polygon.length) polygon.push(loop[0]);
    polygon.push(...loop);
    if (polygon.length) polygon.push(polygon[0]);
  }
  let cracks = '';
  if (wear > 0) {
    for (const part of parts) {
      const vertical = part.h > part.w;
      const seed = Math.round(part.x * 3 + part.y * 7) % 11;
      const local = (along, across) => normalized([
        part.x - x + part.w * (vertical ? across : along),
        part.y - y + part.h * (vertical ? along : across),
      ]);
      for (let i = 0; i < 3; i++) {
        const along = Math.min(.73, .18 + i * .29 + seed * .003);
        const flip = i % 2 ? -1 : 1;
        const across = i % 2 ? 1 : 0;
        cracks += `M${local(along, across)}L${local(along - .06 * wear, across + flip * .28 * wear)}L${local(along + .07 * wear, across + flip * .54 * wear)}L${local(along - .03 * wear, across + flip * .92 * wear)}`;
        cracks += `M${local(along + .07 * wear, across + flip * .54 * wear)}L${local(along + .2 * wear, across + flip * .45 * wear)}L${local(along + .23 * wear, across + flip * .68 * wear)}`;
      }
    }
  }
  const clipPath = `polygon(evenodd, ${polygon.map(([px, py]) => `${px / w * 100}% ${py / h * 100}%`).join(', ')})`;
  let roundedPath = path, roundedClipPath = clipPath;
  // Crumbled loops include cut points, so only clean outlines expose their corner vertices.
  const corners = crumbly ? [] : loops.map(loop => loop.slice(0, -1).filter((point, i, all) => {
    const previous = all[(i + all.length - 1) % all.length], next = all[(i + 1) % all.length];
    return (point[0] - previous[0]) * (next[1] - point[1]) !== (point[1] - previous[1]) * (next[0] - point[0]);
  }));
  if (!crumbly) {
    const roundedLoops = corners.map(vertices => {
      const radius = Math.min(6, Math.max(...parts.map(part => Math.min(part.w, part.h) / 4)));
      return vertices.flatMap((point, i) => {
        const previous = vertices[(i + vertices.length - 1) % vertices.length], next = vertices[(i + 1) % vertices.length];
        const before = Math.hypot(previous[0] - point[0], previous[1] - point[1]);
        const after = Math.hypot(next[0] - point[0], next[1] - point[1]);
        const r = Math.min(radius, before / 2, after / 2);
        const a = point.map((value, axis) => value + (previous[axis] - value) * r / before);
        const b = point.map((value, axis) => value + (next[axis] - value) * r / after);
        return Array.from({ length: 5 }, (_, step) => {
          const t = step / 4;
          return point.map((value, axis) => (1 - t) ** 2 * a[axis] + 2 * t * (1 - t) * value + t ** 2 * b[axis]);
        });
      });
    });
    roundedPath = roundedLoops.map(loop => `M${loop.map(normalized).join('L')}Z`).join('');
    const points = [];
    for (const loop of roundedLoops) {
      if (points.length) points.push(loop[0]);
      points.push(...loop, loop[0]);
      if (points.length) points.push(points[0]);
    }
    roundedClipPath = `polygon(evenodd, ${points.map(([px, py]) => `${px / w * 100}% ${py / h * 100}%`).join(', ')})`;
  }
  return { x, y, w, h, path, clipPath, roundedPath, roundedClipPath, cracks, corners };
}

function brickInnerEdges(parts, width, height) {
  const shape = brickShape(parts);
  const { x, y, w, h } = shape;
  const edges = [];
  for (const loop of shape.path.split('M').slice(1)) {
    const vertices = loop.replace('Z', '').split('L').map(pair => pair.split(' ').map(Number))
      .map(([px, py]) => [px * w, py * h]);
    for (let i = 0; i < vertices.length - 1; i++) {
      const [ax, ay] = vertices[i], [bx, by] = vertices[i + 1];
      const dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy);
      if (!length) continue;
      const mx = x + (ax + bx) / 2 - dy / length * .001;
      const my = y + (ay + by) / 2 + dx / length * .001;
      const touching = parts.filter(part =>
        mx >= part.x - 1e-6 && mx <= part.x + part.w + 1e-6 && my >= part.y - 1e-6 && my <= part.y + part.h + 1e-6);
      const inner = touching.some(part => {
        const edge = brickRegions([part], width, height).get(part.id).edge;
        return { top: dx < 0 && dy === 0, bottom: dx > 0 && dy === 0,
          left: dy > 0 && dx === 0, right: dy < 0 && dx === 0 }[edge];
      });
      if (!inner) continue;
      const thickness = Math.max(...touching.map(part => dx === 0 ? part.w : part.h));
      edges.push({ ax, ay, dx, dy, length, thickness });
    }
  }
  return { ...shape, edges };
}

function brickSlime(parts, width, height) {
  const { x, y, w, h, edges } = brickInnerEdges(parts, width, height);
  const point = (px, py) => `${px / w} ${py / h}`;
  let path = '';
  for (const { ax, ay, dx, dy, length, thickness } of edges) {
    const at = (t, inset) => point(ax + dx * t - dy / length * inset, ay + dy * t + dx / length * inset);
    const lobes = Math.max(1, Math.round(length / 28));
    const band = thickness * .08;
    path += `M${at(0, 0)}L${at(1, 0)}L${at(1, band)}`;
    for (let j = lobes - 1; j >= 0; j--) {
      const variation = (Math.round(x + ax + y + ay) + j * 7) % 5;
      const depth = Math.min(thickness * (.22 + variation * .05), length / lobes * .9);
      path += `Q${at((j + .78) / lobes, band)} ${at((j + .65) / lobes, depth)}`;
      path += `Q${at((j + .38) / lobes, depth * 1.15)} ${at((j + .24) / lobes, band)}`;
      path += `Q${at((j + .12) / lobes, band * .6)} ${at(j / lobes, band)}`;
    }
    path += 'Z';
  }
  return path;
}

function brickSpring(parts, width, height, compression = 0, depthScale = 1) {
  const { w, h, edges } = brickInnerEdges(parts, width, height);
  let platform = '', coils = '', grain = '', highlight = '';
  for (const { ax, ay, dx, dy, length, thickness } of edges) {
    const depth = Math.min(10, thickness * .32) * depthScale;
    const overhang = 3;
    const travel = Math.min(5, thickness * .18) * compression;
    const at = (t, inset) => `${(ax + dx * t - dy / length * inset) / w} ${(ay + dy * t + dx / length * inset) / h}`;
    const face = travel - overhang;
    platform += `M${at(0, face)}L${at(1, face)}L${at(1, face + depth)}L${at(0, face + depth)}Z`;
    highlight += `M${at(.01, face + 1)}L${at(.99, face + 1)}`;
    const segments = Math.max(1, Math.round(length / 38));
    for (let i = 0; i < segments; i++) {
      for (const row of [.38, .72]) {
        const inset = face + depth * row;
        grain += `M${at((i + .08) / segments, inset)}Q${at((i + .32) / segments, inset - depth * .13)} ${at((i + .52) / segments, inset)}`;
        grain += `T${at((i + .92) / segments, inset)}`;
      }
    }
    if (compression <= 0) continue;
    const count = Math.max(1, Math.round(length / 16));
    for (let i = 0; i < count; i++) {
      const center = (i + .5) / count;
      coils += `M${at(center, 0)}`;
      for (let j = 1; j <= 6; j++) {
        const offset = j === 6 ? 0 : (j % 2 ? 2 : -2) / length;
        coils += `L${at(center + offset, travel * j / 6)}`;
      }
    }
  }
  return { platform, coils, grain, highlight };
}

function spikeBrickBody(part, width, height) {
  const edge = brickRegions([part], width, height).get(part.id).edge;
  const depth = Math.min(14, (['top', 'bottom'].includes(edge) ? part.h : part.w) * .6);
  const body = { ...part };
  if (edge === 'top') body.h -= depth;
  if (edge === 'bottom') { body.y += depth; body.h -= depth; }
  if (edge === 'left') body.w -= depth;
  if (edge === 'right') { body.x += depth; body.w -= depth; }
  return body;
}

function mergeCollinearEdges(edges) {
  const merged = [];
  const joins = (a, b) => {
    const connected = Math.hypot(a.ax + a.dx - b.ax, a.ay + a.dy - b.ay) < 1e-6;
    const parallel = Math.abs(a.dx * b.dy - a.dy * b.dx) < 1e-6;
    const sameDirection = a.dx * b.dx + a.dy * b.dy > 0;
    return connected && parallel && sameDirection && Math.abs(a.thickness - b.thickness) < 1e-6;
  };
  const extend = (a, b) => {
    const previousLength = a.length;
    a.dx += b.dx;
    a.dy += b.dy;
    a.length = Math.hypot(a.dx, a.dy);
    a.spikeAnchors.push(...b.spikeAnchors.map(anchor => previousLength + anchor));
  };
  for (const edge of edges) {
    const current = { ...edge, spikeAnchors: edge.length < 16 ? [edge.length / 2] : [] };
    if (merged.length && joins(merged.at(-1), current)) extend(merged.at(-1), current);
    else merged.push(current);
  }
  if (merged.length > 1 && joins(merged.at(-1), merged[0])) {
    const last = merged.pop();
    extend(last, merged[0]);
    merged[0] = last;
  }
  return merged;
}

function brickSpikes(parts, width, height, crumbly = false, wear = 0) {
  const { x, y, w, h, edges } = brickInnerEdges(parts, width, height);
  const triangles = [];
  for (const { ax, ay, dx, dy, length, thickness, spikeAnchors } of mergeCollinearEdges(edges)) {
    const count = Math.floor(length / 16);
    if (!count) continue;
    const depth = Math.min(14, thickness * .6);
    const at = (t, offset) => [x + ax + dx * t + dy / length * offset, y + ay + dy * t - dx / length * offset];
    const margin = (length - count * 16) / 2;
    const candidates = spikeAnchors.length
      ? [...new Set(spikeAnchors.flatMap(anchor => {
        const first = Math.ceil((8 - anchor) / 16);
        const last = Math.floor((length - 8 - anchor) / 16);
        return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => anchor + (first + index) * 16);
      }))].sort((a, b) => a - b)
      : Array.from({ length: count }, (_, index) => margin + 8 + index * 16);
    const centers = [];
    for (const center of candidates) {
      if (!centers.length || center - centers.at(-1) >= 16 - 1e-6) centers.push(center);
    }
    for (const center of centers) {
      const start = (center - 8) / length;
      const end = (center + 8) / length;
      triangles.push([at(start, -depth), at(center / length, 0), at(end, -depth)]);
    }
  }
  const path = triangles.map(triangle => `M${triangle.map(([px, py]) => `${(px - x) / w} ${(py - y) / h}`).join('L')}Z`).join('');
  const body = brickShape(parts.map(part => spikeBrickBody(part, width, height)), crumbly, wear, { x, y, w, h });
  return { path, triangles, body };
}

const CONVEYOR_SPEED = 85;

function conveyorSurface(parts, width, height) {
  const shape = brickInnerEdges(parts, width, height);
  const rim = [];
  // Keep corner steps between arena-facing edges, but never connect through the outer rim.
  for (const loop of shape.path.split('M').slice(1)) {
    const vertices = loop.replace('Z', '').split('L').map(pair => pair.split(' ').map(Number))
      .map(([x, y]) => [x * shape.w, y * shape.h]);
    const contour = vertices.slice(0, -1).map(([ax, ay], i) => {
      const [bx, by] = vertices[i + 1], dx = bx - ax, dy = by - ay;
      const length = Math.hypot(dx, dy);
      const inner = shape.edges.some(edge => Math.abs(edge.ax - ax) < 1e-6 && Math.abs(edge.ay - ay) < 1e-6);
      const outer = parts.some(part => {
        if (!part.region) return false;
        const x = shape.x + (ax + bx) / 2, y = shape.y + (ay + by) / 2;
        return { top: dy === 0 && dx > 0 && Math.abs(y - part.y) < 1e-6,
          bottom: dy === 0 && dx < 0 && Math.abs(y - part.y - part.h) < 1e-6,
          left: dx === 0 && dy < 0 && Math.abs(x - part.x) < 1e-6,
          right: dx === 0 && dy > 0 && Math.abs(x - part.x - part.w) < 1e-6 }[brickRegions([part], width, height).get(part.id).edge];
      });
      return { ax, ay, dx, dy, length, thickness: Math.max(...parts.map(part => Math.min(part.w, part.h))), inner, outer };
    });
    for (let i = 0; i < contour.length; i++) {
      const edge = contour[i];
      if (edge.inner) { rim.push(edge); continue; }
      if (edge.outer) continue;
      const reachesInner = sign => {
        for (let step = 1; step < contour.length; step++) {
          const next = contour[(i + sign * step + contour.length) % contour.length];
          if (next.outer) return false;
          if (next.inner) return true;
        }
        return false;
      };
      if (reachesInner(-1) && reachesInner(1)) rim.push(edge);
    }
  }
  const edges = [];
  const joins = (a, b) => Math.abs(a.ax + a.dx - b.ax) < 1e-6 && Math.abs(a.ay + a.dy - b.ay) < 1e-6
    && a.dx / a.length === b.dx / b.length && a.dy / a.length === b.dy / b.length;
  const extend = (a, b) => {
    a.dx += b.dx; a.dy += b.dy; a.length += b.length;
    a.thickness = Math.max(a.thickness, b.thickness);
  };
  // Union outlines retain collinear vertices at absorbed brick/gap boundaries.
  for (const edge of rim) {
    if (edges.length && joins(edges.at(-1), edge)) extend(edges.at(-1), edge);
    else edges.push({ ...edge });
  }
  if (edges.length > 1 && joins(edges.at(-1), edges[0])) {
    const last = edges.pop();
    extend(last, edges[0]);
    edges[0] = last;
  }
  return { ...shape, edges };
}

function brickConveyor(parts, width, height, travel = 0, direction = 'clockwise') {
  const shape = conveyorSurface(parts, width, height);
  const { w, h, edges } = shape;
  const sign = direction === 'counterclockwise' ? -1 : 1;
  const point = (x, y) => `${x / w} ${y / h}`;
  let teeth = '', arrows = '';
  for (const loop of shape.path.split('M').slice(1)) {
    const vertices = loop.replace('Z', '').split('L').map(pair => pair.split(' ').map(Number))
      .map(([x, y]) => [x * w, y * h]);
    const segments = vertices.slice(0, -1).map(([x, y], i) => {
      const [bx, by] = vertices[i + 1];
      return { x, y, dx: bx - x, dy: by - y, length: Math.hypot(bx - x, by - y) };
    });
    const perimeter = segments.reduce((sum, edge) => sum + edge.length, 0);
    const count = Math.max(1, Math.round(perimeter / 7)), pitch = perimeter / count;
    for (let i = 0; i < count; i++) {
      let distance = ((i * pitch + sign * travel) % perimeter + perimeter) % perimeter;
      const edge = segments.find(edge => {
        if (distance < edge.length) return true;
        distance -= edge.length;
        return false;
      }) ?? segments.at(-1);
      const { x, y, dx, dy, length } = edge;
      const at = (along, inset) => point(x + dx / length * (distance + along) - dy / length * inset,
        y + dy / length * (distance + along) + dx / length * inset);
      teeth += `M${at(-1.5, -2)}L${at(1.5, -2)}L${at(1.5, 3)}L${at(-1.5, 3)}Z`;
    }
  }
  const arrowEdge = edges.reduce((longest, edge) => !longest || edge.length > longest.length ? edge : longest, null)
    ?? { dx: 1, dy: 0, length: 1, thickness: Math.min(w, h) };
  const centerX = w / 2, centerY = h / 2;
  const arrowLength = Math.min(Math.min(w, h) * .9, arrowEdge.thickness * .9, arrowEdge.length * .75);
  const arrowHead = arrowLength * .36;
  const shaft = arrowLength * .14, head = arrowLength * .34;
  const directionX = arrowEdge.dx / arrowEdge.length * sign;
  const directionY = arrowEdge.dy / arrowEdge.length * sign;
  const arrowPoints = [[-arrowLength / 2, -shaft], [arrowLength / 2 - arrowHead, -shaft],
    [arrowLength / 2 - arrowHead, -head], [arrowLength / 2, 0],
    [arrowLength / 2 - arrowHead, head], [arrowLength / 2 - arrowHead, shaft],
    [-arrowLength / 2, shaft]];
  arrows = `M${arrowPoints.map(([along, across]) => point(
    centerX + directionX * along - directionY * across,
    centerY + directionY * along + directionX * across,
  )).join('L')}Z`;
  return { belt: shape.path, teeth, arrows };
}

function brickRecharge(parts, bricks, perimeter, width, height) {
  const regions = brickRegions(bricks, width, height);
  const ids = new Set(parts.filter(part => part.sourceId !== undefined).map(part => part.sourceId));
  const first = perimeter.findIndex((id, i) => ids.has(id) && !ids.has(perimeter[(i + perimeter.length - 1) % perimeter.length]));
  const start = first < 0 ? 0 : first;
  const position = part => {
    const index = perimeter.indexOf(part.sourceId ?? part.afterId);
    return (index - start + perimeter.length) % perimeter.length + (part.sourceId === undefined ? .5 : 0);
  };
  const segments = [...parts].sort((a, b) => position(a) - position(b)).map(part => {
    let edge;
    if (part.sourceId !== undefined) edge = regions.get(part.sourceId).edge;
    else {
      const before = bricks.find(brick => brick.id === part.afterId);
      // Corner connectors run along the side after a horizontal brick, or before it.
      const vertical = part.x >= before.x && part.x + part.w <= before.x + before.w + 1e-6;
      edge = vertical ? (part.x < width / 2 ? 'left' : 'right') : (part.y < height / 2 ? 'top' : 'bottom');
    }
    return { part, direction: { top: 'right', right: 'bottom', bottom: 'left', left: 'top' }[edge],
      length: edge === 'top' || edge === 'bottom' ? part.w : part.h };
  });
  const total = segments.reduce((sum, segment) => sum + segment.length, 0);
  let distance = 0;
  return segments.map(({ part, direction, length }) => {
    const segment = { part, direction, start: distance / total * 100, scale: total / length };
    distance += length;
    return segment;
  });
}

function boardDimensions(portrait = false, scale = 1, length = 8) {
  const thickness = portrait ? BRICK_THICKNESS / scale : BRICK_THICKNESS;
  const pitch = (WIDTH - 2 * (BRICK_INSET + thickness + 8) - 8 * 7) / 8 + 8;
  const long = WIDTH + (length - 8) * pitch;
  return { width: portrait ? HEIGHT : long, height: portrait ? long : HEIGHT, pitch };
}

function cameraAt(scroll, time, portrait = false, scale = 1) {
  const { width, height, pitch } = boardDimensions(portrait, scale, scroll?.length);
  const viewportWidth = portrait ? HEIGHT : WIDTH, viewportHeight = portrait ? WIDTH : HEIGHT;
  const end = portrait ? height - viewportHeight : width - viewportWidth;
  let distance = 0, previous = 0, speed = scroll?.speed ?? 0;
  for (const event of scroll?.events ?? []) {
    if (event.time > time) break;
    distance += (event.time - previous) * speed * pitch;
    previous = event.time;
    speed = event.speed;
  }
  distance = Math.min(end, Math.max(0, distance + (time - previous) * speed * pitch));
  return { x: portrait ? 0 : distance, y: portrait ? distance : 0,
    width: viewportWidth, height: viewportHeight, speed: distance >= end ? 0 : speed };
}

function makeBricks(portrait = false, scale = 1, length = 8) {
  const bricks = [];
  const add = (x, y, w, h, kind = 'normal') =>
    bricks.push({ id: bricks.length, x, y, w, h, kind, readyAt: 0 });
  const width = HEIGHT, height = boardDimensions(true, portrait ? scale : 1, length).height;
  const inset = BRICK_INSET, gap = 8, thickness = portrait ? BRICK_THICKNESS / scale : BRICK_THICKNESS;
  const columns = 5, rows = length;
  const sideStart = inset + thickness + gap;
  const horizontal = (width - inset * 2 - gap * (columns - 1)) / columns;
  const vertical = (height - sideStart * 2 - gap * (rows - 1)) / rows;
  for (let i = 0; i < columns; i++) {
    add(inset + i * (horizontal + gap), inset, horizontal, thickness, i === 1 ? 'slow' : 'normal');
    add(inset + i * (horizontal + gap), height - inset - thickness, horizontal, thickness);
  }
  for (let i = 0; i < rows; i++) {
    add(inset, sideStart + i * (vertical + gap), thickness, vertical);
    add(width - inset - thickness, sideStart + i * (vertical + gap), thickness, vertical, i === 4 ? 'fast' : 'normal');
  }
  const regions = brickRegions(bricks, width, height);
  for (const brick of bricks) {
    brick.region = regions.get(brick.id);
    if (!portrait) {
      const { x, y, w, h } = brick;
      brick.x = height - y - h;
      brick.y = x;
      brick.w = h;
      brick.h = w;
    }
  }
  return bricks;
}

// Exact swept circle/rectangle contact, including rounded corner contacts.
function clipFirePolygon(polygon, signedDistance) {
  const result = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    const da = signedDistance(a), db = signedDistance(b);
    if (da >= -1e-9) result.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      result.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return result;
}

function firePoint(wave, side, radius, along) {
  const [nx, ny] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side];
  return [wave.x + radius * (nx - ny * along), wave.y + radius * (ny + nx * along)];
}

function fireIntervals(wave, side) {
  let start = -1;
  const live = [];
  for (const [left, right] of wave.blocked[side]) {
    if (left > start + 1e-9) live.push([start, left]);
    start = Math.max(start, right);
  }
  if (start < 1 - 1e-9) live.push([start, 1]);
  return live;
}

const fireBlockerCache = new WeakMap();
function fireBlockerGeometry(blocker, object = false) {
  const { x, y, w, h, radius, width, height, type } = blocker;
  const cached = fireBlockerCache.get(blocker);
  if (cached && cached.x === x && cached.y === y && cached.w === w && cached.h === h
    && cached.radius === radius && cached.width === width && cached.height === height && cached.type === type
    && cached.rotation === blocker.rotation && cached.object === object) return cached;
  let polygon, left = x, top = y, right = x + w, bottom = y + h;
  if (object) {
    const shape = OBJECTS[type].bumper ? 'circle' : OBJECTS[type].obstruction;
    const vertices = shape === 'circle'
      ? Array.from({ length: 128 }, (_, i) => [Math.cos(i * Math.PI / 64) * radius, Math.sin(i * Math.PI / 64) * radius])
      : obstructionVertices(blocker);
    const angle = (blocker.rotation ?? 0) * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
    polygon = vertices.map(([vx, vy]) => [x + vx * cos - vy * sin, y + vx * sin + vy * cos]);
    left = Math.min(...polygon.map(point => point[0])); right = Math.max(...polygon.map(point => point[0]));
    top = Math.min(...polygon.map(point => point[1])); bottom = Math.max(...polygon.map(point => point[1]));
  } else polygon = [[x, y], [right, y], [right, bottom], [x, bottom]];
  const geometry = { x, y, w, h, radius, width, height, type, rotation: blocker.rotation, object, left, top, right, bottom, polygon };
  fireBlockerCache.set(blocker, geometry);
  return geometry;
}

function blockFireWave(wave, parts, previousRadius = 0, obstructions = []) {
  const inner = Math.max(0, previousRadius - 3), outer = wave.radius + 3;
  const polygons = [];
  for (const [blockers, object] of [[parts, false], [obstructions, true]]) {
    for (const blocker of blockers) {
      const geometry = object ? fireBlockerGeometry(blocker, true) : null;
      const left = object ? geometry.left : blocker.x, top = object ? geometry.top : blocker.y;
      const right = object ? geometry.right : blocker.x + blocker.w;
      const bottom = object ? geometry.bottom : blocker.y + blocker.h;
      if (left > wave.x + outer + 1e-9 || right < wave.x - outer - 1e-9
        || top > wave.y + outer + 1e-9 || bottom < wave.y - outer - 1e-9) continue;
      // The swept fire is a square annulus; obstacles strictly inside its hole are already behind it.
      if (left > wave.x - inner + 1e-9 && right < wave.x + inner - 1e-9
        && top > wave.y - inner + 1e-9 && bottom < wave.y + inner - 1e-9) continue;
      polygons.push(geometry ?? fireBlockerGeometry(blocker));
    }
  }
  for (let side = 0; side < 4; side++) {
    if (!fireIntervals(wave, side).length) continue;
    const [nx, ny] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side];
    const intervals = [...wave.blocked[side]];
    for (const { polygon: points, left, top, right, bottom } of polygons) {
      const near = nx > 0 ? left - wave.x : nx < 0 ? wave.x - right : ny > 0 ? top - wave.y : wave.y - bottom;
      const far = nx > 0 ? right - wave.x : nx < 0 ? wave.x - left : ny > 0 ? bottom - wave.y : wave.y - top;
      if (near > outer + 1e-9 || far < inner - 1e-9) continue;
      let polygon = points.map(([x, y]) => [(x - wave.x) * nx + (y - wave.y) * ny,
          -(x - wave.x) * ny + (y - wave.y) * nx]);
      for (const plane of [p => p[0] - p[1], p => p[0] + p[1],
        p => wave.radius + 3 - p[0], p => p[0] - Math.max(0, previousRadius - 3)]) {
        polygon = clipFirePolygon(polygon, plane);
      }
      if (!polygon.length) continue;
      if (polygon.some(([out, along]) => Math.abs(out) < 1e-9 && Math.abs(along) < 1e-9)) {
        intervals.push([-1, 1]); continue;
      }
      const angles = polygon.filter(([out]) => out > 1e-9).map(([out, along]) => along / out);
      if (angles.length) intervals.push([Math.max(-1, Math.min(...angles)), Math.min(1, Math.max(...angles))]);
    }
    const merged = [];
    for (const interval of intervals.sort((a, b) => a[0] - b[0])) {
      const last = merged[merged.length - 1];
      if (last && interval[0] <= last[1] + 1e-9) last[1] = Math.max(last[1], interval[1]);
      else merged.push([...interval]);
    }
    wave.blocked[side] = merged;
  }
}

function fireTouchesCat(wave, previousRadius, cat, startX, startY) {
  for (let side = 0; side < 4; side++) {
    for (const [left, right] of fireIntervals(wave, side)) {
      const inner = Math.max(0, previousRadius - 3), outer = wave.radius + 3;
      const polygon = [firePoint(wave, side, inner, left), firePoint(wave, side, outer, left),
        firePoint(wave, side, outer, right), firePoint(wave, side, inner, right)];
      for (const triangle of [[polygon[0], polygon[1], polygon[2]], [polygon[0], polygon[2], polygon[3]]]) {
        const cross = triangle.map(([x, y], i) => {
          const [endX, endY] = triangle[(i + 1) % 3];
          return (endX - x) * (cat.y - y) - (endY - y) * (cat.x - x);
        });
        const area = (triangle[1][0] - triangle[0][0]) * (triangle[2][1] - triangle[0][1])
          - (triangle[1][1] - triangle[0][1]) * (triangle[2][0] - triangle[0][0]);
        if (Math.abs(area) > 1e-9 && (cross.every(n => n >= 0) || cross.every(n => n <= 0))) return true;
        if (triangle.some(([x, y], i) => distanceToSegment(cat.x, cat.y, x, y,
          ...triangle[(i + 1) % 3]) <= cat.radius)) return true;
        if (Math.abs(area) > 1e-9 && spikeContact(startX, startY, cat.x - startX,
          cat.y - startY, cat.radius, triangle) <= 1) return true;
      }
    }
  }
  return false;
}

function brickContact(x, y, dx, dy, radius, brick) {
  const { x: left, y: top, w, h } = brick.collisionBody ?? brick;
  const right = left + w, bottom = top + h;
  const hits = [];
  const side = (t, position, min, max) => {
    if (t >= -1e-9 && t <= 1 && position >= min && position <= max) hits.push(Math.max(0, t));
  };
  if (dx > 0) { const t = (left - radius - x) / dx; side(t, y + dy * t, top, bottom); }
  if (dx < 0) { const t = (right + radius - x) / dx; side(t, y + dy * t, top, bottom); }
  if (dy > 0) { const t = (top - radius - y) / dy; side(t, x + dx * t, left, right); }
  if (dy < 0) { const t = (bottom + radius - y) / dy; side(t, x + dx * t, left, right); }
  const a = dx * dx + dy * dy;
  if (a > 0) {
    for (const [cx, cy, sx, sy] of [[left, top, -1, -1], [right, top, 1, -1], [left, bottom, -1, 1], [right, bottom, 1, 1]]) {
      const ox = x - cx, oy = y - cy;
      const b = 2 * (ox * dx + oy * dy);
      const c = ox * ox + oy * oy - radius * radius;
      const discriminant = b * b - 4 * a * c;
      // Tangential grazes (penetration under a thousandth of a pixel) must not
      // stop movement sliding along a face flush with the corner.
      if (discriminant <= 8 * a * radius * 1e-3 || b >= 0) continue;
      const t = (-b - Math.sqrt(discriminant)) / (2 * a);
      if (t >= -1e-9 && t <= 1 && (x + dx * t - cx) * sx >= -1e-9 && (y + dy * t - cy) * sy >= -1e-9) {
        hits.push(Math.max(0, t));
      }
    }
  }
  return hits.length ? Math.min(...hits) : Infinity;
}

function circleTouchesBrick(x, y, radius, brick) {
  const body = brick.collisionBody ?? brick;
  const closestX = Math.max(body.x, Math.min(body.x + body.w, x));
  const closestY = Math.max(body.y, Math.min(body.y + body.h, y));
  return Math.hypot(x - closestX, y - closestY) <= radius + 1e-6;
}

// Facing brick edges whose gap is too narrow for a mover form a sealed seam: the
// mover collides with the gap as solid wall instead of wedging onto the corners.
const seamSealedCache = new WeakMap();
function seamSealedParts(parts, radius) {
  let byRadius = seamSealedCache.get(parts);
  if (!byRadius) seamSealedCache.set(parts, byRadius = new Map());
  const cached = byRadius.get(radius);
  if (cached) return cached;
  const fillers = [];
  for (const a of parts) {
    if (a.id == null) continue;
    for (const b of parts) {
      if (b === a || b.id == null) continue;
      const gapY = b.y - (a.y + a.h);
      if (gapY > 0 && gapY < radius * 2) {
        const left = Math.max(a.x, b.x), right = Math.min(a.x + a.w, b.x + b.w);
        if (right > left) fillers.push({ id: null, x: left, y: a.y + a.h, w: right - left, h: gapY, seam: [a, b] });
      }
      const gapX = b.x - (a.x + a.w);
      if (gapX > 0 && gapX < radius * 2) {
        const top = Math.max(a.y, b.y), bottom = Math.min(a.y + a.h, b.y + b.h);
        if (bottom > top) fillers.push({ id: null, x: a.x + a.w, y: top, w: gapX, h: bottom - top, seam: [a, b] });
      }
    }
  }
  const sealed = fillers.length ? parts.concat(fillers) : parts;
  byRadius.set(radius, sealed);
  return sealed;
}

function seamContactParts(filler, x, y) {
  const distances = filler.seam.map(part => {
    const body = part.collisionBody ?? part;
    return Math.hypot(x - Math.max(body.x, Math.min(body.x + body.w, x)),
      y - Math.max(body.y, Math.min(body.y + body.h, y)));
  });
  const nearest = Math.min(...distances);
  return filler.seam.filter((part, i) => distances[i] <= nearest + 1e-6);
}

function distanceToSegment(px, py, x, y, endX, endY) {
  const dx = endX - x, dy = endY - y;
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((px - x) * dx + (py - y) * dy) / length)) : 0;
  return Math.hypot(px - x - t * dx, py - y - t * dy);
}

function circleContact(x, y, dx, dy, radius) {
  const speedSquared = dx * dx + dy * dy;
  if (speedSquared < 1e-18) return Infinity;
  if (x * x + y * y < 1e-18) return 0;
  const approaching = x * dx + y * dy;
  if (approaching >= -1e-9) return Infinity;
  const gap = x * x + y * y - radius * radius;
  if (gap <= 1e-9) return 0;
  const discriminant = approaching * approaching - speedSquared * gap;
  return discriminant < 0 ? Infinity : (-approaching - Math.sqrt(discriminant)) / speedSquared;
}

function obstructionGeometry(obstruction) {
  const definition = OBJECTS[obstruction.type];
  const width = definition.obstruction === 'circle'
    ? obstruction.width ?? obstruction.height ?? definition.width ?? OBSTRUCTION_RADIUS * 2
    : obstruction.width ?? definition.width ?? OBSTRUCTION_RADIUS * 2;
  const height = definition.obstruction === 'circle' ? width
    : obstruction.height ?? definition.height ?? OBSTRUCTION_RADIUS * 2;
  return { radius: Math.max(width, height) / 2, width, height };
}

function obstructionPresetGeometry(type, size) {
  const preset = OBSTRUCTION_PRESETS[OBJECTS[type]?.obstruction]?.[size];
  if (!preset) throw new TypeError(`Unknown obstruction size preset: ${size}.`);
  return { width: preset[0], height: preset[1] };
}

const obstructionPolygonCache = new WeakMap();
function obstructionPolygon(obstruction) {
  const { width, height } = obstructionGeometry(obstruction);
  const shape = OBJECTS[obstruction.type].obstruction;
  const cached = obstructionPolygonCache.get(obstruction);
  if (cached && cached.shape === shape && cached.width === width && cached.height === height) return cached;
  const vertices = buildObstructionVertices(width, height, shape);
  let area = 0;
  const edges = vertices.map(([ax, ay], i) => {
    const [bx, by] = vertices[(i + 1) % vertices.length];
    const ex = bx - ax, ey = by - ay, lengthSquared = ex * ex + ey * ey;
    area += ax * by - bx * ay;
    return { ax, ay, bx, by, ex, ey, lengthSquared, length: Math.sqrt(lengthSquared) };
  });
  const orientation = area >= 0 ? 1 : -1;
  for (const edge of edges) {
    edge.nx = orientation * edge.ey / edge.length;
    edge.ny = -orientation * edge.ex / edge.length;
  }
  const geometry = { shape, width, height, vertices, edges, orientation };
  obstructionPolygonCache.set(obstruction, geometry);
  return geometry;
}

function obstructionVertices(obstruction) {
  return obstructionPolygon(obstruction).vertices;
}

function buildObstructionVertices(width, height, shape) {
  let unit;
  if (shape === 'rectangle') unit = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]];
  else if (shape === 'diamond') unit = [[0, -.5], [.5, 0], [0, .5], [-.5, 0]];
  else if (shape === 'v') {
    unit = [[-.5, -.5], [-.3, -.5], [0, .12], [.3, -.5], [.5, -.5], [.16, .5], [-.16, .5]]
      .map(([x, y]) => [x * width, y * height]);
    const radius = Math.min(width, height) * .08;
    return unit.flatMap((point, i) => {
      const previous = unit[(i + unit.length - 1) % unit.length], next = unit[(i + 1) % unit.length];
      const incoming = Math.hypot(point[0] - previous[0], point[1] - previous[1]);
      const outgoing = Math.hypot(next[0] - point[0], next[1] - point[1]);
      const trim = Math.min(radius, incoming / 2, outgoing / 2);
      const start = [point[0] + (previous[0] - point[0]) * trim / incoming,
        point[1] + (previous[1] - point[1]) * trim / incoming];
      const end = [point[0] + (next[0] - point[0]) * trim / outgoing,
        point[1] + (next[1] - point[1]) * trim / outgoing];
      return Array.from({ length: 5 }, (_, step) => {
        const t = step / 4, inverse = 1 - t;
        return [inverse ** 2 * start[0] + 2 * inverse * t * point[0] + t ** 2 * end[0],
          inverse ** 2 * start[1] + 2 * inverse * t * point[1] + t ** 2 * end[1]];
      });
    });
  }
  else {
    const sides = { pentagon: 5, hexagon: 6, octagon: 8 }[shape];
    const count = sides ?? (shape === 'circle' ? 96 : 64);
    unit = Array.from({ length: count }, (_, i) => {
      const angle = -Math.PI / 2 + i * Math.PI * 2 / count;
      return [Math.cos(angle) / 2, Math.sin(angle) / 2];
    });
  }
  return unit.map(([x, y]) => [x * width, y * height]);
}

function normalizeLegacyObstruction(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item) || item.kind !== 'object') return item;
  const legacy = {
    'obstruction-circle-large': ['obstruction-circle', 192, 192],
    'obstruction-diamond-large': ['obstruction-diamond', 192, 192],
    'obstruction-rectangle-horizontal': ['obstruction-rectangle', 192, 48],
    'obstruction-rectangle-vertical': ['obstruction-rectangle', 48, 192],
    'obstruction-rectangle-horizontal-large': ['obstruction-rectangle', 384, 96],
    'obstruction-rectangle-vertical-large': ['obstruction-rectangle', 96, 384],
  }[item.type];
  if (!legacy) return item;
  const [type, defaultWidth, defaultHeight] = legacy;
  return { ...item, type, width: item.width ?? defaultWidth, height: item.height ?? defaultHeight };
}

function obstructionSurface(x, y, obstruction) {
  const definition = OBJECTS[obstruction.type], shape = definition.obstruction;
  const angle = (obstruction.rotation ?? 0) * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  let dx = x - obstruction.x, dy = y - obstruction.y;
  if (shape === 'circle' || definition.bumper) {
    const distance = Math.hypot(dx, dy), radius = obstruction.radius;
    return { gap: distance - radius, nx: distance ? dx / distance : -1, ny: distance ? dy / distance : 0 };
  }
  const localX = dx * cos + dy * sin, localY = -dx * sin + dy * cos;
  const surface = polygonSurface(localX, localY, obstructionPolygon(obstruction));
  return { ...surface, nx: surface.nx * cos - surface.ny * sin, ny: surface.nx * sin + surface.ny * cos };
}

function polygonSurface(x, y, { edges, orientation }) {
  let inside = false;
  for (let i = 0; i < edges.length; i++) {
    const { ax, ay, bx, by } = edges[i];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  let distance = Infinity, nx = -1, ny = 0;
  for (let i = 0; i < edges.length; i++) {
    const { ax, ay, ex, ey, lengthSquared, length } = edges[i];
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / lengthSquared));
    const px = ax + t * ex, py = ay + t * ey, gap = Math.hypot(x - px, y - py);
    if (gap < distance) {
      distance = gap;
      if (gap > 1e-9 && !inside) { nx = (x - px) / gap; ny = (y - py) / gap; }
      else {
        nx = orientation * ey / length; ny = -orientation * ex / length;
      }
    }
  }
  return { gap: inside ? -distance : distance, nx, ny };
}

function obstructionSpikes(obstruction) {
  if (!obstruction.spiked) return [];
  const { radius, width, height } = obstructionGeometry(obstruction);
  const shape = OBJECTS[obstruction.type].obstruction;
  const depth = Math.min(14, Math.min(width, height) * .6);
  const triangles = [];
  const vertices = obstructionVertices(obstruction);
  const orientation = Math.sign(vertices.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = vertices[(i + 1) % vertices.length];
    return sum + x * nextY - nextX * y;
  }, 0)) || 1;
  const angle = (obstruction.rotation ?? 0) * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
  const point = (x, y) => [obstruction.x + x * cos - y * sin, obstruction.y + x * sin + y * cos];
  for (const [i, [ax, ay]] of vertices.entries()) {
    const [bx, by] = vertices[(i + 1) % vertices.length];
    const dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy);
    const count = Math.max(1, Math.round(length / 16));
    for (let j = 0; j < count; j++) {
      triangles.push([point(ax + dx * j / count, ay + dy * j / count),
        point(ax + dx * (j + .5) / count + orientation * dy / length * depth,
          ay + dy * (j + .5) / count - orientation * dx / length * depth),
        point(ax + dx * (j + 1) / count, ay + dy * (j + 1) / count)]);
    }
  }
  return triangles;
}

function obstructionContact(x, y, dx, dy, radius, obstruction) {
  const shape = OBJECTS[obstruction.type].obstruction;
  if (shape === 'circle') {
    return circleContact(x - obstruction.x, y - obstruction.y, dx, dy, radius + obstruction.radius);
  }
  if (shape === 'rectangle' && !(obstruction.rotation ?? 0)) {
    return brickContact(x, y, dx, dy, radius, { x: obstruction.x - obstruction.width / 2,
      y: obstruction.y - obstruction.height / 2, w: obstruction.width, h: obstruction.height });
  }
  if (!dx && !dy) return Infinity;
  const angle = (obstruction.rotation ?? 0) * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const localX = (x - obstruction.x) * cos + (y - obstruction.y) * sin;
  const localY = -(x - obstruction.x) * sin + (y - obstruction.y) * cos;
  const localDX = dx * cos + dy * sin, localDY = -dx * sin + dy * cos;
  const polygon = obstructionPolygon(obstruction);
  const surface = polygonSurface(localX, localY, polygon);
  const contactTolerance = 1e-7;
  const initialGap = surface.gap - radius;
  if (initialGap < -contactTolerance) return 0;
  // Departing the nearest face can still hit another face of a concave polygon.
  if (initialGap <= contactTolerance && localDX * surface.nx + localDY * surface.ny < -1e-9) return 0;
  let contact = Infinity;
  // A swept circle first meets an offset edge or a radius-sized circle at a vertex.
  for (const { ax, ay, ex, ey, lengthSquared, nx, ny } of polygon.edges) {
    const speed = localDX * nx + localDY * ny;
    if (speed < 0) {
      const t = (radius - ((localX - ax) * nx + (localY - ay) * ny)) / speed;
      if (t >= 0 && t <= 1 && t < contact) {
        const along = ((localX + localDX * t - ax) * ex + (localY + localDY * t - ay) * ey) / lengthSquared;
        if (along >= 0 && along <= 1) contact = t;
      }
    }
    const t = circleContact(localX - ax, localY - ay, localDX, localDY, radius);
    if (t <= 1 && t < contact) contact = t;
  }
  return contact;
}

function spikeContact(x, y, dx, dy, radius, triangle) {
  let contact = Infinity;
  const orientation = Math.sign(triangle.reduce((sum, [ax, ay], i) => {
    const [bx, by] = triangle[(i + 1) % 3];
    return sum + ax * by - ay * bx;
  }, 0));
  for (let i = 0; i < 3; i++) {
    const [ax, ay] = triangle[i], [bx, by] = triangle[(i + 1) % 3];
    const ex = bx - ax, ey = by - ay, length = Math.hypot(ex, ey);
    const nx = orientation * ey / length, ny = -orientation * ex / length;
    const speed = dx * nx + dy * ny;
    if (speed < 0) {
      const t = (radius - ((x - ax) * nx + (y - ay) * ny)) / speed;
      const along = ((x + dx * t - ax) * ex + (y + dy * t - ay) * ey) / length;
      if (t >= -1e-9 && t <= 1 && along >= 0 && along <= length) contact = Math.min(contact, Math.max(0, t));
    }
    const a = dx * dx + dy * dy, ox = x - ax, oy = y - ay;
    const b = 2 * (ox * dx + oy * dy), c = ox * ox + oy * oy - radius * radius;
    const discriminant = b * b - 4 * a * c;
    // Grazing a tip along the normal brick boundary must not stop movement.
    if (a > 0 && b < 0 && discriminant > a * 1e-7) {
      const t = (-b - Math.sqrt(discriminant)) / (2 * a);
      if (t >= -1e-9 && t <= 1) contact = Math.min(contact, Math.max(0, t));
    }
  }
  return contact;
}

function brickNormal(x, y, brick) {
  const dx = x - Math.max(brick.x, Math.min(brick.x + brick.w, x));
  const dy = y - Math.max(brick.y, Math.min(brick.y + brick.h, y));
  const distance = Math.hypot(dx, dy);
  return distance ? { x: dx / distance, y: dy / distance } : null;
}

function reflectVelocity(vx, vy, normal, restitution = 1) {
  const incoming = vx * normal.x + vy * normal.y;
  const impulse = (1 + restitution) * incoming;
  return incoming < 0 ? { vx: vx - impulse * normal.x, vy: vy - impulse * normal.y } : { vx, vy };
}

function levelObjective(level) {
  const limit = level.activationLimit == null ? '' : `. Boom Helmet: ${level.activationLimit} activations; reaching zero is fatal`;
  if (level.bossLevel) return (level.events?.some(event => event.type === 'tom-frog')
    ? 'Defeat Tom the Frog: feed him flies with his tongue, then land 6 sword hits while he sleeps'
    : 'Defeat Tom the Toaster: land 6 Boost hits while he is dizzy') + limit;
  if (level.survive) return `Survive for ${level.duration} seconds until the timer reaches zero${limit}`;
  if (level.teamGoalsGoal > 0) return `Have team Koshi score ${level.teamGoalsGoal} goal${level.teamGoalsGoal === 1 ? '' : 's'} before team Enemy (${level.duration} seconds)${limit}`;
  const targets = [];
  if (level.goal > 0) targets.push(`Collect ${level.goal} food`);
  if (level.killGoal > 0) targets.push(`${targets.length ? 'earn' : 'Earn'} ${level.killGoal} enemy points`);
  if (level.goalsGoal > 0) targets.push(`${targets.length ? 'score' : 'Score'} ${level.goalsGoal} soccer goal${level.goalsGoal === 1 ? '' : 's'}`);
  return `${targets.join(' and ')} before time runs out (${level.duration} seconds)${limit}`;
}

function rotateToward(angle, target, maximum) {
  const difference = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
  return angle + Math.max(-maximum, Math.min(maximum, difference));
}

class Game {
  constructor(random = Math.random, { portrait = false, scale = 1, level = 0, levels = LEVELS, customLevel = null,
    customCoordinateOrientation = 'landscape', editorPreview = false, catBlockCollected = false, playtestStart = null } = {}) {
    if (customLevel) {
      if (!['landscape', 'viewport'].includes(customCoordinateOrientation)) {
        throw new RangeError(`Unknown custom coordinate orientation: ${customCoordinateOrientation}`);
      }
      this.customLevel = validateCustomLevel(customLevel, { allowUnpairedPortals: editorPreview, allowIncompleteBoss: editorPreview });
      this.levelIndex = -1;
      this.level = { ...this.customLevel, coordinateOrientation: customCoordinateOrientation,
        heartCost: this.customLevel.heartCost ?? Infinity, food: [], enemies: [], weapons: [], items: [] };
    } else {
      if (!levels[level]) throw new RangeError(`Unknown level: ${level}`);
      this.levelIndex = level;
      this.level = levels[level];
    }
    this.random = random;
    this.catBlockPreviouslyCollected = catBlockCollected;
    this.portrait = portrait;
    // Authored JSON geometry is only rotated; display scaling must not reshape the board.
    this.scale = this.level.coordinateOrientation === 'landscape' ? 1 : scale;
    const dimensions = boardDimensions(portrait, this.scale, this.level.autoscroll?.length);
    this.width = dimensions.width;
    this.height = dimensions.height;
    this.viewportWidth = portrait ? HEIGHT : WIDTH;
    this.viewportHeight = portrait ? WIDTH : HEIGHT;
    if (playtestStart !== null && (!this.customLevel || !Number.isFinite(playtestStart.time)
      || playtestStart.time < 0 || (!this.level.bossLevel && playtestStart.time >= this.level.duration)
      || !Number.isFinite(playtestStart.x) || playtestStart.x < 0 || playtestStart.x > 1
      || !Number.isFinite(playtestStart.y) || playtestStart.y < 0 || playtestStart.y > 1)) {
      throw new RangeError('Invalid playtest start time or spawn location.');
    }
    this.playtestStart = playtestStart && { ...playtestStart };
    this.reset();
  }

  get landscapePortrait() {
    return this.portrait && this.level.coordinateOrientation === 'landscape';
  }

  reset() {
    this.state = 'ready';
    this.offscreenDeath = false;
    this.elapsed = 0;
    this.timeBonus = 0;
    this.moves = 0;
    this.pendingMove = null;
    this.score = 0;
    this.enemies = 0;
    this.goals = 0;
    this.teamKoshiGoals = 0;
    this.teamEnemyGoals = 0;
    this.teamRaceWins = new Set();
    this.teamRaceWinner = null;
    this.soccerBalls = [];
    this.itemCases = [];
    this.glassBreaks = [];
    this.bubbles = [];
    this.catCircles = [];
    this.bubblePops = [];
    this.bumpers = [];
    this.obstructions = [];
    this.obstructionDestructions = [];
    this.goalEffects = [];
    this.mittDrops = [];
    this.eightBallBeams = [];
    this.yarnUnravels = [];
    this.activationsRemaining = this.level.activationLimit ?? null;
    this.boomHelmet = null;
    this.hearts = 3;
    this.keys = 0;
    this.catBlockCollected = this.catBlockPreviouslyCollected;
    this.catBlockEvents = [];
    this.catBlockProgress = { defeated: {}, weapons: 0, hearts: 0, selected: new Set(), touched: new Set() };
    this.tookDamage = false;
    this.invulnerableUntil = 0;
    this.terrainImpact = null;
    this.nextEvent = 0;
    this.food = [];
    this.items = [];
    this.bricks = makeBricks(this.portrait, this.scale, this.level.autoscroll?.length);
    this.brickRevision = 0;
    this.brickPartsCache = null;
    this.cat = { x: this.viewportWidth / 2, y: this.viewportHeight / 2, radius: 21, vx: 0, vy: 0 };
    if (this.landscapePortrait) {
      this.cat.y = this.height - this.viewportHeight / 2;
      if (this.level.bossLevel) this.cat.x += 110;
    } else if (this.level.bossLevel) this.cat.y += 110;
    if (this.level.koshiStart) Object.assign(this.cat, this.campaignEventPoint(this.level.koshiStart.x, this.level.koshiStart.y));
    this.catHistory = [{ time: 0, x: this.cat.x, y: this.cat.y }];
    this.tickStart = null;
    this.target = null;
    this.iceSteer = null;
    this.iceDirectionLocked = false;
    this.stuckUntil = 0;
    this.stuckColor = 'green';
    this.releasedAt = null;
    this.bubbleTrap = null;
    this.catCircleTrap = null;
    this.catCircleIgnore = null;
    this.pickups = [];
    this.foodId = 0;
    this.robots = [];
    this.moonTides = [];
    this.trashBinClaims = new Map();
    this.trashBinPrioritySequence = 0;
    this.enemyDeaths = [];
    this.weaponAttacks = [];
    this.weaponDrops = [];
    this.ropeDart = null;
    this.boss = null;
    this.bossDefeated = false;
    this.bossProjectiles = [];
    this.frogFlies = [];
    this.frogPendingFlies = [];
    this.frogEffects = [];
    this.weapons = [];
    this.batteries = 0;
    this.sawStartedAt = null;
    this.brickDestructions = [];
    this.equippedItem = null;
    this.mittBall = null;
    this.chisel = false;
    this.brickSplits = [];
    this.scramblerEffect = null;
    this.scrambleCount = 0;
    this.dittoStamp = false;
    this.dittoSource = null;
    this.brickStamps = [];
    this.paintBrush = null;
    this.paintEffects = [];
    this.paintTouching = new Set();
    this.barriers = [];
    this.spawnerTouching = new Set();
    this.activeTurret = null;
    this.turretFades = [];
    this.turretProjectiles = [];
    this.turretEffects = [];
    this.hazardTimers = new Map();
    this.hazardBeams = [];
    this.hazardFlames = [];
    this.hazardMissiles = [];
    this.sharpshooterArrows = [];
    this.octopusFireballs = [];
    this.catLadyShots = [];
    this.catLadyLaserOwner = null;
    this.hazardExplosions = [];
    this.cookieActive = false;
    this.cookieLickUntil = 0;
    this.enemiesSleepUntil = 0;
    this.musicStreamStart = null;
    this.musicStreamUntil = 0;
    this.musicPickup = null;
    this.snailCooldownFreezeUntil = 0;
    this.snailStreamStart = null;
    this.snailStreamUntil = 0;
    this.snailStreamAge = 0;
    this.sunglassesStart = null;
    this.sunglassesUntil = 0;
    this.sunglassesPickup = null;
    this.capeStart = null;
    this.capeUntil = 0;
    this.capePickup = null;
    this.capeFlightMultiplier = 1;
    this.surfBoard = null;
    this.iceSkate = null;
    this.maskUntil = 0;
    this.maskPickup = null;
    this.healing = [];
    this.spikeTouching = new Set();
    this.obstructionSpikeTouching = new Set();
    this.conveyorRide = null;
    this.boosted = false;
    this.portalUntil = 0;
    this.portalArrival = null;
    this.portalTrips = 0;
    this.weapon = null;
    this.catShield = null;
    this.nextEnemy = 0;
    this.nextWeapon = 0;
    this.nextItem = 0;
    this.nextCustom = 0;
    this.pendingSpawns = new Map();
    this.nextHeart = this.level.heartCost;
    if (this.level.brickSet === 3) {
      for (const brick of this.bricks) brick.kind = 'normal';
      for (let i = 0; i < 3; i++) {
        this.bricks[Math.floor(i * this.bricks.length / 3)].kind = 'slow';
        this.bricks[Math.floor((i + .5) * this.bricks.length / 3)].kind = 'fast';
      }
    }
    applyBrickTypes(this.bricks, this.level.brickTypes);
    this.powerOn = this.level.powerOn ?? false;
    for (const brick of this.bricks) {
      brick.usesLeft = brick.crumbler ?? null;
      brick.absorbedBy = null;
      brick.initialOwner = null;
      brick.hitAt = null;
      brick.hitNormal = null;
      brick.hitPoint = null;
      brick.toggleRemaining = brick.toggle ?? 0;
      brick.powerOn = this.powerOn;
      brick.spawned = brick.spawner?.initiallyActive === false;
    }
    applyBrickGroups(this.bricks, this.level.brickGroups);
    this.perimeter = brickPerimeter(this.bricks, this.width, this.height);
    this.catTracks = (this.level.tracks ?? []).map(track => ({ ...track,
      path: catTrackPath(track, node => this.campaignEventPoint(node.x, node.y)) }));
    this.catTracksById = new Map(this.catTracks.map(track => [track.id, track]));
    this.terrains = (this.level.terrains ?? []).map(terrain => ({ ...terrain,
      path: { nodes: terrain.nodes.map(node => this.campaignEventPoint(node.x, node.y)) } }));
    this.customEvents = (this.customLevel?.events ?? this.level.events ?? [])
      .map(event => event.spawnPercent === undefined ? event : { ...event, time: this.eventAppearanceTime(event) })
      .sort((a, b) => a.time - b.time);
    if (this.playtestStart) {
      this.elapsed = this.playtestStart.time;
      Object.assign(this.cat, this.campaignEventPoint(this.playtestStart.x, this.playtestStart.y));
      this.catHistory = [{ time: this.elapsed, x: this.cat.x, y: this.cat.y }];
      this.spawnCustomEvents({ initializing: true });
      if (this.elapsed > 0) this.updateCatTracks(this.elapsed);
    }
  }

  start() {
    if (this.state === 'ready') {
      this.state = 'playing';
      if (this.activationsRemaining !== null) this.boomHelmet = { age: 0, exploded: false };
      this.prepareSpawns();
      this.spawnCustomEvents();
    }
  }
  pause() { if (this.state === 'playing') this.state = 'paused'; }
  resume() { if (this.state === 'paused') this.state = 'playing'; }

  get invulnerable() { return this.invulnerableUntil > this.elapsed + 1e-9; }
  get timeLimit() { return this.level.bossLevel ? Infinity : this.level.duration + this.timeBonus; }
  get sunglassesActive() { return this.sunglassesStart !== null && this.elapsed < this.sunglassesUntil - 1e-9; }
  get maskActive() { return this.maskPickup !== null && this.elapsed < this.maskUntil - 1e-9; }
  get capeActive() { return this.capeStart !== null && this.elapsed < this.capeUntil - 1e-9; }
  get surfBoardActive() { return this.surfBoard !== null && this.elapsed < this.surfBoard.expires - 1e-9; }
  get iceSkateActive() { return this.iceSkate !== null && this.elapsed < this.iceSkate.expires - 1e-9; }

  terrainAt(x, y) {
    return this.terrains.find(terrain => terrainContains(terrain, { x, y })) ?? null;
  }

  firstHazardTerrainEntry(start, end) {
    let first = null;
    for (const terrain of this.terrains) {
      if (terrain.type === 'ice' || (terrain.type === 'water' && this.surfBoardActive)) continue;
      const entry = terrainEntry(terrain, start, end);
      if (entry && (!first || entry.t < first.t)) first = { ...entry, terrain };
    }
    return first;
  }

  resolveTerrainContact(terrain, x, y, dx, dy) {
    const cat = this.cat;
    cat.x = x; cat.y = y;
    cat.vx = 0; cat.vy = 0;
    this.target = null;
    this.iceSteer = null;
    this.iceDirectionLocked = false;
    this.conveyorRide = null;
    this.boosted = false;
    this.terrainImpact = {
      type: terrain.type,
      x,
      y,
      exit: terrain.type === 'water'
        ? terrainExitPoint(terrain, { x, y }, dx, dy, cat.radius + 2)
        : null,
      age: 0,
      sinkDuration: .42,
      riseDuration: .22,
      reappeared: false,
    };
  }

  updateTerrainImpact(dt) {
    const impact = this.terrainImpact;
    if (!impact) return;
    impact.age += dt;
    if (impact.type === 'water') {
      if (!impact.reappeared && impact.age >= impact.sinkDuration) {
        this.cat.x = impact.exit.x;
        this.cat.y = impact.exit.y;
        impact.reappeared = true;
        this.invulnerableUntil = this.elapsed;
        this.takeDamage();
        if (this.hearts <= 0) {
          this.terrainImpact = null;
          this.state = 'lost';
        }
      }
      if (impact.age >= impact.sinkDuration + impact.riseDuration) this.terrainImpact = null;
    } else if (impact.age >= impact.sinkDuration) {
      this.terrainImpact = null;
      this.hearts = 0;
      this.tookDamage = true;
      this.state = 'lost';
    }
  }

  setCapeSpeed(multiplier) {
    if (this.conveyorRide) {
      this.capeFlightMultiplier = 1;
      return;
    }
    const ratio = multiplier / this.capeFlightMultiplier;
    this.cat.vx *= ratio;
    this.cat.vy *= ratio;
    this.capeFlightMultiplier = multiplier;
  }

  brickSelectable(brick) {
    return !['cinder', 'goal'].includes(brick.kind) && brick.absorbedBy === null
      && (this.sunglassesActive || (brickEnabled(brick) && brick.usesLeft !== 0 && brick.readyAt <= this.elapsed + 1e-9));
  }

  get damageProgress() {
    return this.invulnerable ? 1 - (this.invulnerableUntil - this.elapsed) / DAMAGE_DURATION : null;
  }

  takeDamage() {
    if (this.state !== 'playing' || this.hearts <= 0) return false;
    this.popBubbleTrap();
    if (this.invulnerable || this.activeTurret) return false;
    if (this.catShield) this.catShield = CAT_SHIELDS[this.catShield].next;
    else this.hearts--;
    this.tookDamage = true;
    this.invulnerableUntil = this.elapsed + DAMAGE_DURATION;
    return true;
  }

  get boostReady() {
    return ['playing', 'paused'].includes(this.state) && !this.cat.vx && !this.cat.vy
      && this.brickParts().some(part =>
        this.bricks[part.id].boost && this.touchingPart(part));
  }

  get mittReady() {
    return this.mittBall !== null && this.state === 'playing' && !this.bossDefeated
      && this.brickParts().some(part => this.touchingPart(part));
  }

  throwMittBall(x, y) {
    if (!this.mittReady || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    const camera = this.camera();
    if (x < camera.x || x > camera.x + camera.width || y < camera.y || y > camera.y + camera.height) return false;
    const dx = x - this.cat.x, dy = y - this.cat.y, distance = Math.hypot(dx, dy);
    if (!distance) return false;
    this.releaseMittBall(dx / distance * SOCCER_MAX_SPEED, dy / distance * SOCCER_MAX_SPEED);
    const throws = ITEMS[this.equippedItem].mittThrows;
    if (throws > 1) this.equippedItem = MITT_TYPES[throws - 2];
    else {
      this.mittDrops.push({ type: this.equippedItem, x: this.cat.x - 34, y: this.cat.y - 18,
        age: 0, duration: 1.1, angle: -.3 });
      this.clearEquippedItem();
    }
    return true;
  }

  steer(id, x, y) {
    if (this.catLadyLaserOwner) return false;
    const brick = this.bricks.find(item => item.id === id);
    if (!this.canSteer() || !brick || !this.brickSelectable(brick) || !this.brickVisible(brick)) return false;
    if (this.level.autoscroll) {
      const camera = this.camera();
      if (x < camera.x || x > camera.x + camera.width || y < camera.y || y > camera.y + camera.height) return false;
    }
    const parts = this.brickParts();
    if (!Number.isFinite(x) || !Number.isFinite(y) || !parts.some(part =>
      part.id === id && x >= part.x && x <= part.x + part.w && y >= part.y && y <= part.y + part.h)) return false;
    const flight = this.steeringFlight(x, y, parts);
    if (!flight) return false;
    const fireDart = this.weapon && WEAPONS[this.weapon.type].ropeDart && !this.ropeDart && !this.cat.vx && !this.cat.vy;
    const onIce = !this.iceSkateActive && this.terrainAt(this.cat.x, this.cat.y)?.type === 'ice';
    if (onIce && this.iceDirectionLocked && (this.cat.vx || this.cat.vy)) {
      this.iceSteer = { id, x, y };
      return true;
    }
    this.iceSteer = null;
    this.iceDirectionLocked = onIce;
    this.recordCatBrickTypes(brick, this.catBlockProgress.selected);
    if (!this.sunglassesActive) {
      brick.readyAt = this.elapsed + COOLDOWNS[brick.kind]
        + Math.max(0, this.snailCooldownFreezeUntil - this.elapsed);
      if (brick.usesLeft !== null && !this.roguelike?.crumblerImmunity) brick.usesLeft--;
    }
    if (brick.warped) this.absorbNeighbor(brick);
    if (brick.power) {
      this.powerOn = !this.powerOn;
      for (const other of this.bricks) other.powerOn = this.powerOn;
    }
    if (brick.barrier) {
      const fence = this.barriers.find(fence => fence.id === brick.id);
      if (fence) fence.extending = !fence.extending;
      else this.barriers.push({ id: brick.id, length: 0, extending: true });
    }
    for (const other of this.bricks) {
      if (!this.sunglassesActive && other.toggle && other.absorbedBy === null && (other.usesLeft !== 0 || other.id === id)) {
        other.toggleRemaining = other.toggleRemaining === 0 ? other.toggle : other.toggleRemaining - 1;
      }
    }
    this.applySteeringFlight(flight);
    if (this.activationsRemaining !== null && --this.activationsRemaining === 0) {
      this.boomHelmet.exploded = true;
      this.boomHelmet.age = 0;
      this.hearts = 0;
      this.cat.vx = 0; this.cat.vy = 0;
      this.boosted = false; this.target = null;
      this.state = 'lost';
    }
    if (fireDart && this.state === 'playing') {
      this.weapon.uses--;
      this.ropeDart = { x: this.cat.x, y: this.cat.y, direction: flight.direction,
        type: this.weapon.type, phase: 'flying', hit: new Set(),
        launchContacts: new Set([...this.obstructions, ...this.bumpers].filter(object =>
          obstructionSurface(this.cat.x, this.cat.y, object).gap <= this.cat.radius + 1e-6)) };
      this.cat.vx = 0; this.cat.vy = 0;
      this.boosted = false;
    }
    this.pendingMove = this.state === 'playing' ? { target: this.target, dart: fireDart ? this.ropeDart : null } : null;
    return true;
  }

  canSteer() {
    return this.state === 'playing' && !this.terrainImpact && !this.activeTurret
      && (!this.ropeDart || this.ropeDart.phase === 'returning') && !this.bubbleTrap && !this.catCircleTrap
      && !(this.stuckUntil > this.elapsed + 1e-9);
  }

  steeringFlight(x, y, parts = this.brickParts()) {
    const cat = this.cat;
    const dx = x - cat.x, dy = y - cat.y, distance = Math.hypot(dx, dy);
    if (!distance) return null;
    const boost = this.boostReady;
    const speed = SPEED * (boost ? 2 : 1) * (this.capeActive ? CAPE_SPEED_MULTIPLIER : 1);
    const direction = { x: dx / distance, y: dy / distance };
    const vx = direction.x * speed, vy = direction.y * speed;
    if (parts.some(part => brickContact(cat.x, cat.y, vx / 120, vy / 120, cat.radius, part) <= 1e-9)
      || this.spikeParts(parts).some(({ triangle }) =>
        spikeContact(cat.x, cat.y, vx / 120, vy / 120, cat.radius, triangle) <= 1e-9)) return null;
    return { x, y, vx, vy, boost, direction };
  }

  applySteeringFlight({ x, y, vx, vy, boost }) {
    this.boosted = boost;
    this.cat.vx = vx;
    this.cat.vy = vy;
    this.capeFlightMultiplier = this.capeActive ? CAPE_SPEED_MULTIPLIER : 1;
    this.conveyorRide = null;
    this.target = { x, y };
  }

  brickParts() {
    const cache = this.brickPartsCache;
    const fields = ['id', 'x', 'y', 'w', 'h', 'absorbedBy', 'region', 'spikes'];
    if (cache && cache.width === this.width && cache.height === this.height
      && cache.bricks.length === this.bricks.length && cache.perimeter.length === this.perimeter.length) {
      let valid = true;
      for (let i = 0; valid && i < this.perimeter.length; i++) valid = this.perimeter[i] === cache.perimeter[i];
      for (let i = 0; valid && i < this.bricks.length; i++) {
        const brick = this.bricks[i], previous = cache.bricks[i];
        valid = brick.id === previous[0] && brick.x === previous[1] && brick.y === previous[2]
          && brick.w === previous[3] && brick.h === previous[4] && brick.absorbedBy === previous[5]
          && brick.region === previous[6] && brick.spikes === previous[7]
          && brick.region?.edge === previous[8] && brick.region?.start === previous[9] && brick.region?.end === previous[10];
      }
      if (valid) return cache.parts;
    }
    const owner = brick => brick.absorbedBy ?? brick.id;
    const parts = this.bricks.map(brick => ({ x: brick.x, y: brick.y, w: brick.w, h: brick.h, id: owner(brick), sourceId: brick.id, region: brick.region }));
    for (let i = 0; i < this.perimeter.length; i++) {
      const a = this.bricks[this.perimeter[i]], b = this.bricks[this.perimeter[(i + 1) % this.perimeter.length]];
      if (owner(a) !== owner(b)) continue;
      const left = Math.max(a.x, b.x), right = Math.min(a.x + a.w, b.x + b.w);
      const top = Math.max(a.y, b.y), bottom = Math.min(a.y + a.h, b.y + b.h);
      // Fill only the perimeter gap, preserving an L-shaped union around corners.
      if (right > left) parts.push({ id: owner(a), afterId: a.id, x: left, y: Math.min(a.y + a.h, b.y + b.h), w: right - left, h: top - Math.min(a.y + a.h, b.y + b.h) });
      else if (bottom > top) parts.push({ id: owner(a), afterId: a.id, x: Math.min(a.x + a.w, b.x + b.w), y: top, w: left - Math.min(a.x + a.w, b.x + b.w), h: bottom - top });
    }
    const result = parts.map(part => this.bricks[part.id].spikes
      ? { ...part, collisionBody: spikeBrickBody(part, this.width, this.height) } : part);
    this.brickPartsCache = { width: this.width, height: this.height, perimeter: [...this.perimeter],
      bricks: this.bricks.map(brick => [...fields.map(field => brick[field]),
        brick.region?.edge, brick.region?.start, brick.region?.end]), parts: result };
    return result;
  }

  touchingPart(part) {
    return circleTouchesBrick(this.cat.x, this.cat.y, this.cat.radius, part);
  }

  trajectory() {
    const points = this.predictedTrajectory();
    if (!this.level.autoscroll || points.length < 2) return points;
    const camera = this.camera(), result = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], dx = points[i][0] - x, dy = points[i][1] - y;
      const fraction = Math.max(0, Math.min(1,
        dx > 0 ? (camera.x + camera.width - x) / dx : dx < 0 ? (camera.x - x) / dx : Infinity,
        dy > 0 ? (camera.y + camera.height - y) / dy : dy < 0 ? (camera.y - y) / dy : Infinity));
      result.push([x + dx * fraction, y + dy * fraction]);
      if (fraction < 1) break;
    }
    return result;
  }

  predictedTrajectory() {
    const { x, y, vx, vy, radius } = this.cat;
    if (this.ropeDart) {
      if (this.ropeDart.phase !== 'pulling') return [];
      const dx = this.ropeDart.x - x, dy = this.ropeDart.y - y;
      const contact = Math.max(0, Math.min(1,
        this.hazardObstacleTime(this.cat, dx, dy, radius, this.brickParts(), null, true)));
      return [[x, y], [x + dx * contact, y + dy * contact]];
    }
    const speed = Math.hypot(vx, vy);
    if (!speed || this.conveyorRide) return this.target ? [[x, y], [this.target.x, this.target.y]] : [];
    const parts = this.brickParts(), spikes = this.spikeParts(parts);
    if (this.obstructions.length) return this.obstructionTrajectory(parts, spikes);
    const distance = Math.hypot(this.width, this.height) * 2;
    const sealed = seamSealedParts(parts, radius);
    const cast = (x, y, vx, vy) => {
      const length = Math.hypot(vx, vy);
      const dx = vx / length * distance, dy = vy / length * distance;
      let contact = Math.min(1,
        dx > 0 ? (this.width - radius - x) / dx : dx < 0 ? (radius - x) / dx : Infinity,
        dy > 0 ? (this.height - radius - y) / dy : dy < 0 ? (radius - y) / dy : Infinity);
      if (this.level.autoscroll) {
        const camera = this.camera();
        contact = Math.min(contact,
          dx > 0 ? (camera.x + camera.width - x) / dx : dx < 0 ? (camera.x - x) / dx : Infinity,
          dy > 0 ? (camera.y + camera.height - y) / dy : dy < 0 ? (camera.y - y) / dy : Infinity);
      }
      let contacts = [], bumpers = [];
      for (const part of sealed) {
        const t = brickContact(x, y, dx, dy, radius, part);
        if (t < contact - 1e-9) { contact = t; contacts = [part]; }
        else if (t <= contact + 1e-9) contacts.push(part);
      }
      for (const spike of spikes) {
        const t = spikeContact(x, y, dx, dy, radius, spike.triangle);
        if (t < contact - 1e-9) { contact = t; contacts = [spike]; }
        else if (t <= contact + 1e-9) contacts.push(spike);
      }
      for (const bumper of this.bumpers) {
        const t = circleContact(x - bumper.x, y - bumper.y, dx, dy, radius + bumper.radius);
        if (t < contact - 1e-9) { contact = t; contacts = []; bumpers = [bumper]; }
        else if (t <= contact + 1e-9) bumpers.push(bumper);
      }
      const endX = x + dx * contact, endY = y + dy * contact;
      contacts = contacts.flatMap(part => part.seam ? seamContactParts(part, endX, endY) : [part]);
      return { x: endX, y: endY, contacts, bumpers };
    };
    const hit = cast(x, y, vx, vy);
    const points = [[x, y], [hit.x, hit.y]];
    // Springs and bumpers count equally: forecast only the first bounce from either.
    if ((!hit.contacts.length && !hit.bumpers.length)
      || !hit.contacts.every(part => this.bricks[part.id].springs)) {
      return this.target ? [[x, y], [this.target.x, this.target.y]] : points;
    }
    let reflected = { vx, vy }, start = { x: hit.x, y: hit.y };
    for (const part of hit.contacts) {
      const normal = brickNormal(hit.x, hit.y, part);
      if (normal) reflected = reflectVelocity(reflected.vx, reflected.vy, normal);
    }
    for (const bumper of hit.bumpers) {
      const gap = Math.hypot(start.x - bumper.x, start.y - bumper.y), length = Math.hypot(reflected.vx, reflected.vy);
      const normal = gap ? { x: (start.x - bumper.x) / gap, y: (start.y - bumper.y) / gap }
        : { x: -reflected.vx / length, y: -reflected.vy / length };
      if (reflected.vx * normal.x + reflected.vy * normal.y >= -1e-9) continue;
      reflected = reflectVelocity(reflected.vx, reflected.vy, normal);
      start = { x: bumper.x + normal.x * (radius + bumper.radius + .01), y: bumper.y + normal.y * (radius + bumper.radius + .01) };
    }
    if (start.x !== hit.x || start.y !== hit.y) points.push([start.x, start.y]);
    const end = cast(start.x, start.y, reflected.vx, reflected.vy);
    points.push([end.x, end.y]);
    return points;
  }

  obstructionTrajectory(parts, spikes) {
    const actor = { ...this.cat }, points = [[actor.x, actor.y]];
    const sealedParts = seamSealedParts(parts, actor.radius);
    const maxDistance = Math.hypot(this.width, this.height) * 2;
    const visited = new Set();
    // Conservative bounding boxes let each substep skip unreachable obstructions.
    const bounded = this.obstructions.map(obstruction => {
      const { width, height } = obstructionGeometry(obstruction);
      const angle = (obstruction.rotation ?? 0) * Math.PI / 180;
      const cos = Math.abs(Math.cos(angle)), sin = Math.abs(Math.sin(angle));
      return { obstruction, halfX: (cos * width + sin * height) / 2, halfY: (sin * width + cos * height) / 2 };
    });
    let traveled = 0, reflections = 0, culled = false;
    const nearby = [];
    const append = () => {
      const point = [actor.x, actor.y], last = points.at(-1), before = points.at(-2);
      if (Math.hypot(point[0] - last[0], point[1] - last[1]) < 1e-5) return;
      if (before) {
        const ax = last[0] - before[0], ay = last[1] - before[1];
        const bx = point[0] - last[0], by = point[1] - last[1];
        if (ax * bx + ay * by > 0 && Math.abs(ax * by - ay * bx) < 1e-8) {
          points[points.length - 1] = point;
          return;
        }
      }
      points.push(point);
    };
    // Match gameplay's fixed substeps and position-only sliding, without ticking the live game.
    for (let step = 0; step < 4096 && traveled < maxDistance; step++) {
      // Contact nudges can create a repeating loop between adjacent obstructions.
      const state = `${Math.round(actor.x * 1e5)},${Math.round(actor.y * 1e5)},${actor.vx},${actor.vy},${reflections}`;
      if (visited.has(state)) break;
      visited.add(state);
      const old = { x: actor.x, y: actor.y };
      const speed = Math.hypot(actor.vx, actor.vy);
      if (!speed) break;
      const fine = speed / 120;
      // Overlap pushes from an obstruction spawned over the cat can exceed the culling
      // margin, so cull only once the actor is verified clear of penetration.
      let jump = culled, candidates = this.obstructions;
      if (culled) {
        nearby.length = 0;
        const reach = fine + actor.radius, near = reach + actor.radius;
        for (const { obstruction, halfX, halfY } of bounded) {
          const offsetX = Math.max(0, Math.abs(actor.x - obstruction.x) - halfX);
          const offsetY = Math.max(0, Math.abs(actor.y - obstruction.y) - halfY);
          const squared = offsetX * offsetX + offsetY * offsetY;
          if (squared <= reach * reach) jump = false;
          if (squared <= near * near) nearby.push(obstruction);
        }
        candidates = nearby;
      }
      let dt = Math.min(1 / 120, (maxDistance - traveled) / speed);
      if (jump) {
        // Sphere-trace across open space; gameplay's fixed substeps resume near obstructions.
        let clear = maxDistance - traveled;
        for (const { obstruction, halfX, halfY } of bounded) {
          const offsetX = Math.max(0, Math.abs(actor.x - obstruction.x) - halfX);
          const offsetY = Math.max(0, Math.abs(actor.y - obstruction.y) - halfY);
          clear = Math.min(clear, Math.hypot(offsetX, offsetY) - actor.radius);
        }
        dt = clear / speed;
      }
      actor.x += actor.vx * dt; actor.y += actor.vy * dt;
      if (!jump) this.moveAroundObstructions(actor, old, true, candidates);
      if (!culled) {
        culled = !this.obstructions.some(obstruction =>
          obstructionSurface(actor.x, actor.y, obstruction).gap < actor.radius - 1e-6);
      }
      const dx = actor.x - old.x, dy = actor.y - old.y;
      let contact = Math.min(1,
        dx > 0 ? (this.width - actor.radius - old.x) / dx : dx < 0 ? (actor.radius - old.x) / dx : Infinity,
        dy > 0 ? (this.height - actor.radius - old.y) / dy : dy < 0 ? (actor.radius - old.y) / dy : Infinity);
      let contacts = [], bumpers = [];
      const left = Math.min(old.x, actor.x) - actor.radius - 1e-7;
      const right = Math.max(old.x, actor.x) + actor.radius + 1e-7;
      const top = Math.min(old.y, actor.y) - actor.radius - 1e-7;
      const bottom = Math.max(old.y, actor.y) + actor.radius + 1e-7;
      for (const part of sealedParts) {
        const body = part.collisionBody ?? part;
        if (body.x > right || body.x + body.w < left || body.y > bottom || body.y + body.h < top) continue;
        const time = brickContact(old.x, old.y, dx, dy, actor.radius, part);
        if (time < contact - 1e-9) { contact = time; contacts = [part]; }
        else if (time <= contact + 1e-9 && time <= 1) contacts.push(part);
      }
      for (const spike of spikes) {
        const time = spikeContact(old.x, old.y, dx, dy, actor.radius, spike.triangle);
        if (time < contact - 1e-9) { contact = time; contacts = [spike]; }
        else if (time <= contact + 1e-9 && time <= 1) contacts.push(spike);
      }
      for (const bumper of this.bumpers) {
        const time = circleContact(old.x - bumper.x, old.y - bumper.y, dx, dy, actor.radius + bumper.radius);
        if (time < contact - 1e-9) { contact = time; contacts = []; bumpers = [bumper]; }
        else if (time <= contact + 1e-9 && time <= 1) bumpers.push(bumper);
      }
      actor.x = old.x + dx * contact; actor.y = old.y + dy * contact;
      contacts = contacts.flatMap(part => part.seam ? seamContactParts(part, actor.x, actor.y) : [part]);
      const door = (jump ? [] : this.keydoorContacts(actor, old.x, old.y, candidates))
        .find(({ obstruction }) => this.keys >= obstruction.keysRequired);
      if (door) {
        actor.x = old.x + (actor.x - old.x) * door.time;
        actor.y = old.y + (actor.y - old.y) * door.time;
      }
      traveled += speed * dt;
      append();
      if (door) break;
      if (this.level.autoscroll) {
        const camera = this.camera();
        if (actor.x <= camera.x || actor.x >= camera.x + camera.width
          || actor.y <= camera.y || actor.y >= camera.y + camera.height) break;
      }
      if (contacts.length) {
        if (reflections++ || !contacts.every(part => this.bricks[part.id].springs)) break;
        for (const part of contacts) {
          const normal = brickNormal(actor.x, actor.y, part);
          if (normal && actor.vx * normal.x + actor.vy * normal.y < 0) {
            Object.assign(actor, reflectVelocity(actor.vx, actor.vy, normal));
          }
        }
      } else if (bumpers.length) {
        if (reflections++) break;
        for (const bumper of bumpers) {
          const distance = Math.hypot(actor.x - bumper.x, actor.y - bumper.y);
          const normal = distance ? { x: (actor.x - bumper.x) / distance, y: (actor.y - bumper.y) / distance }
            : { x: -actor.vx / speed, y: -actor.vy / speed };
          if (actor.vx * normal.x + actor.vy * normal.y >= -1e-9) continue;
          Object.assign(actor, reflectVelocity(actor.vx, actor.vy, normal));
          actor.vx *= OBJECTS[bumper.type].speedMultiplier;
          actor.vy *= OBJECTS[bumper.type].speedMultiplier;
          actor.x = bumper.x + normal.x * (actor.radius + bumper.radius + .01);
          actor.y = bumper.y + normal.y * (actor.radius + bumper.radius + .01);
          // The repositioned actor may penetrate an obstruction beyond the culling margin.
          culled = false;
        }
        append();
      } else if (contact < 1 || Math.hypot(actor.x - old.x, actor.y - old.y) < 1e-5) break;
    }
    return points;
  }

  spawnFromBrick(brick) {
    const spawn = brick.spawner;
    if (this.catBlockCollected && spawn.kind === 'item' && this.isCatBlockSource(spawn)) {
      brick.spawned = true;
      return;
    }
    const time = this.elapsed;
    const delayed = spawn.kind === 'object' && (OBJECTS[spawn.type].obstruction || OBJECTS[spawn.type].bumper);
    const regionPoint = spawn.region ? this.randomRegionPoint(spawn, time + (delayed ? 2 : 0)) : null;
    if (spawn.region && !regionPoint) {
      console.warn(`Brick ${brick.id + 1}: no valid location in its spawn region for ${spawn.type}.`);
      return false;
    }
    if (!regionPoint && spawn.x === undefined && ['food', 'weapon', 'item', 'heart'].includes(spawn.kind)) {
      const pickup = spawn.kind === 'weapon' || spawn.kind === 'item'
        ? this.createCollectible(time, spawn.type, spawn.lifetime) : this.randomPickupPoint();
      if (!pickup) return false;
      if (spawn.kind === 'weapon') this.weapons.push(pickup);
      else if (spawn.kind === 'item') this.items.push(pickup);
      else if (spawn.kind === 'heart') this.healing.push(pickup);
      else this.food.push({ ...pickup, id: this.foodId++, type: spawn.type,
        born: time, lifetime: spawn.lifetime, expires: time + spawn.lifetime });
      brick.spawned = true;
      this.clearBlockedPickups();
      return;
    }
    brick.spawned = true;
    if (regionPoint || (spawn.x !== undefined && spawn.y !== undefined)) {
      const event = { ...spawn, time };
      const items = spawn.kind === 'heart' ? [regionPoint ?? this.campaignEventPoint(spawn.x, spawn.y)]
        : regionPoint ? this.createCustomEntity(event, regionPoint) : this.createCustomSpawn(event);
      if (delayed) {
        this.pendingSpawns.set({}, { kind: OBJECTS[spawn.type].bumper ? 'bumper' : 'obstruction', time: time + 2, duration: 2, items });
      } else {
        const target = spawn.kind === 'enemy' ? this.robots : spawn.kind === 'food' ? this.food
          : spawn.kind === 'weapon' ? this.weapons : spawn.kind === 'item' ? this.items : spawn.kind === 'heart' ? this.healing
            : OBJECTS[spawn.type].bubble ? this.bubbles
              : OBJECTS[spawn.type].catCircle ? this.catCircles
                : OBJECTS[spawn.type].itemCase ? this.itemCases : this.soccerBalls;
        target.push(...items);
        this.clearBlockedPickups();
      }
      return;
    }
    if (spawn.kind === 'enemy') {
      const enemies = this.createEnemies([this.elapsed, spawn.type, 1, spawn.shield, spawn]);
      for (const enemy of enemies) this.initializeRoboKoshi(enemy, this.elapsed, this.cat);
      this.robots.push(...enemies);
    }
    else if (spawn.kind === 'object') {
      const point = this.randomSpawnPoint(this.elapsed + (delayed ? 2 : 0), this.spawnRadius(spawn));
      if (OBJECTS[spawn.type].bumper) {
        this.pendingSpawns.set({}, { kind: 'bumper', time: this.elapsed + 2, duration: 2,
          items: [this.createBumper(point, spawn.type)] });
      }
      else if (OBJECTS[spawn.type].bubble) this.bubbles.push(this.createBubble(point, spawn.type));
      else if (OBJECTS[spawn.type].catCircle) this.catCircles.push(this.createCatCircle(point, spawn.type));
      else if (OBJECTS[spawn.type].itemCase) this.itemCases.push(this.createItemCase(point, spawn));
      else if (OBJECTS[spawn.type].obstruction) {
        const obstruction = this.createObstruction(point, this.campaignEventAppearance(spawn));
        this.pendingSpawns.set({}, { kind: 'obstruction', time: this.elapsed + 2, duration: 2, items: [obstruction] });
      }
      else this.soccerBalls.push(this.createSoccerBall(point, spawn.type, spawn.containsItem));
    }
    this.clearBlockedPickups();
  }

  touchSpawner(brick) {
    if (this.spawnerTouching.has(brick.id)) return;
    this.spawnerTouching.add(brick.id);
    if (!brick.spawned) this.spawnFromBrick(brick);
    else if (this.batteries > 0 && this.spawnFromBrick(brick) !== false) this.batteries--;
  }

  touchTurret(brick) {
    if (this.activeTurret || this.spawnerTouching.has(brick.id)) return;
    this.spawnerTouching.add(brick.id);
    if (brick.spawned && this.batteries > 0) {
      brick.spawned = false;
      this.batteries--;
    }
    if (brick.spawned) return;
    brick.spawned = true;
    const geometry = turretGeometry(this.groupSource(brick), this.width, this.height, this.cat.radius);
    this.activeTurret = {
      brickId: brick.id, type: brick.turret, ...geometry,
      aim: geometry.direction, remaining: TURRET_DURATION, shotsRemaining: TURRET_SHOTS,
      entry: { from: { x: this.cat.x, y: this.cat.y }, elapsed: 0 },
    };
    this.cat.vx = 0;
    this.cat.vy = 0;
    this.target = null;
    this.boosted = false;
    this.conveyorRide = null;
  }

  exitTurret() {
    if (!this.activeTurret) return;
    const turret = this.activeTurret;
    this.turretFades.push({ ...turret, age: 0 });
    this.cat.vx = 0;
    this.cat.vy = 0;
    this.target = null;
    this.activeTurret = null;
    for (const enemy of this.robots) enemy.touching = false;
  }

  fireTurretAt(x, y) {
    const turret = this.activeTurret;
    if (this.state !== 'playing' || !turret || !Number.isFinite(x) || !Number.isFinite(y)
      || turret.entry || turret.shotsRemaining <= 0) return false;
    const pivot = {
      x: turret.anchor.x + turret.direction.x * turret.domeRadius,
      y: turret.anchor.y + turret.direction.y * turret.domeRadius,
    };
    const dx = x - pivot.x, dy = y - pivot.y, distance = Math.hypot(dx, dy);
    const direction = distance > 1e-9 ? { x: dx / distance, y: dy / distance } : turret.direction;
    turret.aim = direction;
    turret.shotsRemaining--;
    const start = {
      x: pivot.x + direction.x * Math.min(34, distance),
      y: pivot.y + direction.y * Math.min(34, distance),
    };
    if (turret.type === 'laser') {
      const distances = [
        direction.x > 0 ? (this.width - start.x) / direction.x : direction.x < 0 ? -start.x / direction.x : Infinity,
        direction.y > 0 ? (this.height - start.y) / direction.y : direction.y < 0 ? -start.y / direction.y : Infinity,
      ];
      const range = Math.max(0, Math.min(...distances));
      const end = { x: start.x + direction.x * range, y: start.y + direction.y * range };
      for (const enemy of [...this.robots]) {
        if (distanceToSegment(enemy.x, enemy.y, start.x, start.y, end.x, end.y) <= enemy.radius + 3) {
          this.damageTurretEnemy(enemy);
        }
      }
      this.turretEffects.push({ type: 'laser', start, end, age: 0 });
    } else {
      const target = { x, y };
      const travel = Math.hypot(target.x - start.x, target.y - start.y);
      if (travel < 1e-9) this.detonateTurretFireball(start);
      else this.turretProjectiles.push({ x: start.x, y: start.y, target,
        direction, remaining: travel, age: 0 });
    }
    if (turret.shotsRemaining === 0) this.exitTurret();
    return true;
  }

  damageTurretEnemy(enemy) {
    this.damageRangedEnemy(enemy);
  }

  damageRangedEnemy(enemy, explosion = false) {
    if (isBossType(enemy.type) || (enemy.type === 'robo-love-bug' && !explosion)) return;
    if (this.octopusSubmerged(enemy)) return;
    if (this.enemyDamageProgress(enemy) !== null || !this.robots.includes(enemy)) return;
    if (enemy.shield) {
      enemy.shield = SHIELDS[enemy.shield].next;
      enemy.invulnerableUntil = this.elapsed + DAMAGE_DURATION;
    } else {
      this.defeatEnemy(enemy, true, explosion ? 'explosion' : null);
      this.robots = this.robots.filter(candidate => candidate !== enemy);
    }
  }

  detonateTurretFireball(point) {
    this.turretEffects.push({ type: 'fireball', x: point.x, y: point.y, age: 0 });
    for (const enemy of [...this.robots]) {
      if (Math.hypot(enemy.x - point.x, enemy.y - point.y) <= TURRET_BLAST_RADIUS + enemy.radius) {
        this.damageTurretEnemy(enemy);
      }
    }
    this.obstructions = this.obstructions.filter(obstruction => {
      if (!obstruction.destructible || obstructionSurface(point.x, point.y, obstruction).gap > TURRET_BLAST_RADIUS + 1e-9) return true;
      this.obstructionDestructions.push({ ...obstruction, age: 0, duration: 1.2 });
      return false;
    });
  }

  updateObstructionDestructions(seconds) {
    this.obstructionDestructions = this.obstructionDestructions.filter(effect => {
      effect.age += seconds;
      return effect.age < effect.duration - 1e-9;
    });
  }

  hazardObstacleTime(point, dx, dy, radius, parts, ignore = null, allowDeparture = false) {
    const ignored = object => object === ignore || (ignore instanceof Set && ignore.has(object));
    let time = Infinity;
    for (const part of this.collisionCandidates(parts, point.x, point.y, dx, dy, radius)) {
      if (Math.hypot(point.x - Math.max(part.x, Math.min(part.x + part.w, point.x)),
        point.y - Math.max(part.y, Math.min(part.y + part.h, point.y))) <= radius && !allowDeparture) return 0;
      time = Math.min(time, brickContact(point.x, point.y, dx, dy, radius, { ...part, collisionBody: null }));
    }
    for (const obstruction of this.obstructions) if (!ignored(obstruction)) {
      if (obstructionSurface(point.x, point.y, obstruction).gap <= radius && !allowDeparture) return 0;
      time = Math.min(time, obstructionContact(point.x, point.y, dx, dy, radius, obstruction));
    }
    for (const bumper of this.bumpers) if (!ignored(bumper)) {
      if (Math.hypot(point.x - bumper.x, point.y - bumper.y) <= radius + bumper.radius && !allowDeparture) return 0;
      time = Math.min(time, circleContact(point.x - bumper.x, point.y - bumper.y, dx, dy, radius + bumper.radius));
    }
    return time;
  }

  updateHazardEmitters(dt, parts) {
    this.hazardBeams = [];
    this.hazardFlames = [];
    this.hazardExplosions = this.hazardExplosions.filter(effect => (effect.age += dt) < .42);
    for (const brick of this.bricks) {
      if (!brick.hazard || brick.absorbedBy !== null || !parts.some(part => part.id === brick.id)) {
        this.hazardTimers.delete(brick.id);
        continue;
      }
      const visible = this.brickVisible(brick, parts.filter(part => part.id === brick.id));
      if (!visible) { this.hazardTimers.delete(brick.id); continue; }
      const { type } = brick.hazard, definition = HAZARDS[type];
      let timer = this.hazardTimers.get(brick.id);
      if (!timer || timer.hazard !== brick.hazard) {
        timer = { hazard: brick.hazard, remaining: brick.hazard.interval ?? definition.interval };
        this.hazardTimers.set(brick.id, timer);
      }
      if (!hazardEnabled(brick, this.powerOn)) continue;
      const source = this.groupSource(brick);
      const { anchor, direction } = turretGeometry(source, this.width, this.height);
      if (type === 'flame') {
        this.hazardFlames.push(...parts.filter(part => part.id === brick.id));
      } else if (type === 'laser') {
        const start = { x: anchor.x + direction.x * .1, y: anchor.y + direction.y * .1 };
        const length = Math.hypot(this.width, this.height);
        const dx = direction.x * length, dy = direction.y * length;
        const contact = Math.min(1, this.hazardObstacleTime(start, dx, dy, 0, parts));
        this.hazardBeams.push({ start, end: { x: start.x + dx * contact, y: start.y + dy * contact } });
      } else {
        if (type.startsWith('bubble-') && this.bubbleTrap) {
          timer.remaining = brick.hazard.interval ?? definition.interval;
          continue;
        }
        timer.remaining -= dt;
        if (timer.remaining > 1e-9) continue;
        timer.remaining += brick.hazard.interval ?? definition.interval;
        const radius = type === 'missile' ? 9 : type.startsWith('bubble-') ? 24 : 48;
        const spawn = { x: anchor.x + direction.x * (radius + .1), y: anchor.y + direction.y * (radius + .1) };
        // In a corner pocket the shot slides along the face until the perpendicular wall clears it.
        const { tangent, offset } = this.wallClearance(spawn, direction, radius, parts);
        const point = { x: spawn.x + tangent.x * offset, y: spawn.y + tangent.y * offset };
        const speed = type === 'missile' ? 150 : 120;
        const motion = { vx: direction.x * speed, vy: direction.y * speed, hazardShot: true };
        // Render-only launch state lets the shot visibly push out of the brick face.
        const emerge = { x: anchor.x + tangent.x * offset, y: anchor.y + tangent.y * offset, dx: direction.x, dy: direction.y, age: 0 };
        if (type === 'missile') this.hazardMissiles.push({ ...point, ...motion, radius, angle: Math.atan2(direction.y, direction.x) });
        else if (type.startsWith('bubble-')) this.bubbles.push({ ...this.createBubble(point, type), ...motion, emerge });
        else if (type === 'obstructor') {
          const { color, pattern, patternColor } = brick.hazard;
          this.obstructions.push({ ...this.createObstruction(point, { type: 'obstruction-circle', color, pattern, patternColor }), ...motion, emerge });
        } else this.bumpers.push({ ...this.createBumper(point, type), ...motion, emerge });
      }
    }
    for (const field of ['bubbles', 'bumpers', 'obstructions']) {
      this[field] = this[field].filter(shot => {
        if (!shot.hazardShot) return true;
        if (field === 'bumpers') {
          // A new shot can surround Koshi behind its center; launch him outward, not into the gun.
          shot.launchNormal = shot.emerge?.age === 0
            && Math.hypot(this.cat.x - shot.x, this.cat.y - shot.y) <= this.cat.radius + shot.radius
            ? { x: shot.emerge.dx, y: shot.emerge.dy } : null;
        }
        if (shot.emerge) shot.emerge.age += dt;
        shot.previousX = shot.x; shot.previousY = shot.y;
        const dx = shot.vx * dt, dy = shot.vy * dt;
        if (field === 'bubbles') {
          const contact = this.hazardObstacleTime(shot, dx, dy, shot.radius, parts, shot);
          if (contact <= 1) {
            this.bubblePops.push({ x: shot.x + dx * contact, y: shot.y + dy * contact, color: shot.color, age: 0 });
            return false;
          }
        }
        shot.x += dx; shot.y += dy;
        if (field === 'bubbles' && this.bubbleTrap
          && Math.hypot(shot.x - this.bubbleTrap.x, shot.y - this.bubbleTrap.y) <= shot.radius + this.cat.radius) {
          this.bubblePops.push({ x: shot.x, y: shot.y, color: shot.color, age: 0 });
          return false;
        }
        if (field === 'bubbles') return this.entityIntersectsBounds(shot, this.simulationBounds(), 100);
        // Bumper and obstructor shots pass through everything until wholly off the board.
        const radius = shot.radius ?? obstructionGeometry(shot).radius;
        return this.entityIntersectsBounds({ x: shot.x, y: shot.y, radius }, this.simulationBounds());
      });
    }
  }

  hazardObjectContact(object, dx, dy, dt) {
    if (object.launchNormal) return 0;
    if (object.track) {
      const x = object.previousX ?? object.x, y = object.previousY ?? object.y;
      if (!OBJECTS[object.type]?.bumper
        && Math.hypot(this.cat.x - x, this.cat.y - y) <= this.cat.radius + object.radius) return 0;
      return circleContact(this.cat.x - x, this.cat.y - y,
        dx - (object.x - x), dy - (object.y - y), this.cat.radius + object.radius);
    }
    if (!object.hazardShot) return dx || dy
      ? circleContact(this.cat.x - object.x, this.cat.y - object.y, dx, dy, this.cat.radius + object.radius)
      : Math.hypot(this.cat.x - object.x, this.cat.y - object.y) <= this.cat.radius + object.radius ? 0 : Infinity;
    const x = object.hazardShot ? object.previousX : object.x;
    const y = object.hazardShot ? object.previousY : object.y;
    if (!OBJECTS[object.type]?.bumper
      && Math.hypot(this.cat.x - x, this.cat.y - y) <= this.cat.radius + object.radius) return 0;
    return circleContact(this.cat.x - x, this.cat.y - y,
      dx - (object.hazardShot ? object.vx * dt : 0), dy - (object.hazardShot ? object.vy * dt : 0), this.cat.radius + object.radius);
  }

  catInsideBrick(parts, tolerance = 1e-3) {
    const cat = this.cat;
    return parts.some(part => Math.hypot(cat.x - Math.max(part.x, Math.min(part.x + part.w, cat.x)),
      cat.y - Math.max(part.y, Math.min(part.y + part.h, cat.y))) < cat.radius - tolerance);
  }

  // Resolve a moving solid's shove against every solid; an unresolved pinch crushes Koshi.
  resolveCatSolidOverlaps(parts, afterMovement = false) {
    const shots = this.obstructions.filter(shot => shot.hazardShot || shot.track);
    const solids = [...this.obstructions, ...this.bumpers];
    const cat = this.cat, depth = shot => cat.radius - obstructionSurface(cat.x, cat.y, shot).gap;
    if (!(afterMovement ? solids : shots).some(solid => depth(solid) > 1e-7)) return;
    const startX = cat.x, startY = cat.y;
    for (let pass = 0; pass < 12; pass++) {
      let moved = false;
      for (const shot of solids) {
        const overlap = depth(shot);
        if (overlap <= 1e-7) continue;
        const { nx, ny } = obstructionSurface(cat.x, cat.y, shot);
        cat.x += nx * (overlap + 1e-6); cat.y += ny * (overlap + 1e-6);
        moved = true;
      }
      for (const part of parts) {
        const px = Math.max(part.x, Math.min(part.x + part.w, cat.x)), py = Math.max(part.y, Math.min(part.y + part.h, cat.y));
        const gap = Math.hypot(cat.x - px, cat.y - py), overlap = cat.radius - gap;
        if (overlap <= 1e-7 || gap < 1e-9) continue;
        cat.x += (cat.x - px) / gap * (overlap + 1e-6); cat.y += (cat.y - py) / gap * (overlap + 1e-6);
        moved = true;
      }
      if (!moved) break;
    }
    if (this.bubbleTrap) {
      for (const key of ['x', 'fromX']) this.bubbleTrap[key] += cat.x - startX;
      for (const key of ['y', 'fromY']) this.bubbleTrap[key] += cat.y - startY;
    }
    if (this.catCircleTrap) {
      this.catCircleIgnore = this.catCircleTrap.circle;
      this.catCircleTrap = null;
    }
    this.conveyorRide = null;
    if (solids.some(solid => depth(solid) > .25) || this.catInsideBrick(parts, .25)) {
      this.popBubbleTrap();
      this.hearts = 0;
      this.tookDamage = true;
      cat.vx = 0; cat.vy = 0;
      this.boosted = false; this.target = null;
      this.state = 'lost';
    }
  }

  updateHazardDamage(dt, parts, startX, startY) {
    const cat = this.cat, dx = cat.x - startX, dy = cat.y - startY;
    for (const beam of this.hazardBeams) {
      const body = { x: Math.min(beam.start.x, beam.end.x) - 5, y: Math.min(beam.start.y, beam.end.y) - 5,
        w: Math.abs(beam.end.x - beam.start.x) + 10, h: Math.abs(beam.end.y - beam.start.y) + 10 };
      if (distanceToSegment(cat.x, cat.y, beam.start.x, beam.start.y, beam.end.x, beam.end.y) <= cat.radius + 5
        || brickContact(startX, startY, dx, dy, cat.radius, body) <= 1) this.takeDamage();
    }
    for (const part of this.hazardFlames) {
      const gap = Math.hypot(cat.x - Math.max(part.x, Math.min(part.x + part.w, cat.x)),
        cat.y - Math.max(part.y, Math.min(part.y + part.h, cat.y)));
      if (gap <= cat.radius + 8 || brickContact(startX, startY, dx, dy, cat.radius + 8, { ...part, collisionBody: null }) <= 1) this.takeDamage();
    }
    this.hazardMissiles = this.hazardMissiles.filter(missile => {
      const desired = Math.atan2(cat.y - missile.y, cat.x - missile.x);
      const difference = Math.atan2(Math.sin(desired - missile.angle), Math.cos(desired - missile.angle));
      missile.angle += Math.max(-.65 * dt, Math.min(.65 * dt, difference));
      missile.vx = Math.cos(missile.angle) * 150; missile.vy = Math.sin(missile.angle) * 150;
      const mx = missile.vx * dt, my = missile.vy * dt;
      const catTime = Math.hypot(missile.x - startX, missile.y - startY) <= missile.radius + cat.radius ? 0
        : circleContact(missile.x - startX, missile.y - startY, mx - dx, my - dy, missile.radius + cat.radius);
      const obstacleTime = this.hazardObstacleTime(missile, mx, my, missile.radius, parts);
      const contact = Math.min(1, catTime, obstacleTime);
      missile.x += mx * contact; missile.y += my * contact;
      if (catTime <= 1 || obstacleTime <= 1) {
        if (catTime <= obstacleTime + 1e-9) this.takeDamage();
        this.hazardExplosions.push({ x: missile.x, y: missile.y, age: 0 });
        return false;
      }
      return this.entityIntersectsBounds(missile, this.simulationBounds(), 100);
    });
    this.sharpshooterArrows = this.sharpshooterArrows.filter(arrow => {
      const step = Math.min(dt, arrow.stepRemaining ?? dt);
      delete arrow.stepRemaining;
      const fraction = dt ? step / dt : 0;
      const catX = cat.x - dx * fraction, catY = cat.y - dy * fraction;
      if (arrow.launchX !== undefined) {
        const lx = arrow.x - arrow.launchX, ly = arrow.y - arrow.launchY;
        const catTime = Math.hypot(arrow.launchX - catX, arrow.launchY - catY) <= arrow.radius + cat.radius ? 0
          : circleContact(arrow.launchX - catX, arrow.launchY - catY, lx, ly, arrow.radius + cat.radius);
        const obstacleTime = this.hazardObstacleTime({ x: arrow.launchX, y: arrow.launchY }, lx, ly, arrow.radius,
          [...parts, ...this.barrierParts()]);
        delete arrow.launchX; delete arrow.launchY;
        if (catTime <= 1 || obstacleTime <= 1) {
          if (catTime <= obstacleTime + 1e-9) this.takeDamage();
          return false;
        }
      }
      const mx = arrow.vx * step, my = arrow.vy * step;
      const catTime = Math.hypot(arrow.x - catX, arrow.y - catY) <= arrow.radius + cat.radius ? 0
        : circleContact(arrow.x - catX, arrow.y - catY, mx - dx * fraction, my - dy * fraction, arrow.radius + cat.radius);
      const obstacleTime = this.hazardObstacleTime(arrow, mx, my, arrow.radius, [...parts, ...this.barrierParts()]);
      if (catTime <= 1 || obstacleTime <= 1) {
        if (catTime <= obstacleTime + 1e-9) this.takeDamage();
        return false;
      }
      arrow.x += mx; arrow.y += my;
      return this.entityIntersectsBounds(arrow, this.simulationBounds(), 100);
    });
    this.octopusFireballs = this.octopusFireballs.filter(fireball => {
      fireball.age += dt;
      const mx = fireball.vx * dt, my = fireball.vy * dt;
      const catTime = Math.hypot(fireball.x - startX, fireball.y - startY) <= fireball.radius + cat.radius ? 0
        : circleContact(fireball.x - startX, fireball.y - startY, mx - dx, my - dy, fireball.radius + cat.radius);
      // Fireballs stop only at bricks, obstructions and Koshi; bumpers and fences let them pass.
      const obstacleTime = this.hazardObstacleTime(fireball, mx, my, fireball.radius, parts, new Set(this.bumpers));
      if (catTime <= 1 || obstacleTime <= 1) {
        if (catTime <= obstacleTime + 1e-9) this.takeDamage();
        const contact = Math.max(0, Math.min(catTime, obstacleTime, 1));
        this.hazardExplosions.push({ x: fireball.x + mx * contact, y: fireball.y + my * contact, age: 0 });
        return false;
      }
      fireball.x += mx; fireball.y += my;
      return this.entityIntersectsBounds(fireball, this.simulationBounds(), 100);
    });
  }

  updateTurrets(seconds) {
    this.turretFades = this.turretFades.filter(turret => {
      turret.age += seconds;
      return turret.age < .4;
    });
    this.turretEffects = this.turretEffects.filter(effect => {
      effect.age += seconds;
      return effect.age < (effect.type === 'laser' ? .18 : .42);
    });
    this.turretProjectiles = this.turretProjectiles.filter(projectile => {
      projectile.age += seconds;
      const distance = Math.min(projectile.remaining, TURRET_FIREBALL_SPEED * seconds);
      const end = { x: projectile.x + projectile.direction.x * distance,
        y: projectile.y + projectile.direction.y * distance };
      let hit = null, hitDistance = Infinity;
      for (const enemy of this.robots) {
        if (distanceToSegment(enemy.x, enemy.y, projectile.x, projectile.y, end.x, end.y) > enemy.radius + 6) continue;
        const along = Math.max(0, (enemy.x - projectile.x) * projectile.direction.x
          + (enemy.y - projectile.y) * projectile.direction.y);
        if (along < hitDistance) { hit = enemy; hitDistance = along; }
      }
      if (hit) {
        const impact = { x: projectile.x + projectile.direction.x * Math.min(distance, hitDistance),
          y: projectile.y + projectile.direction.y * Math.min(distance, hitDistance) };
        this.detonateTurretFireball(impact);
        return false;
      }
      projectile.x = end.x;
      projectile.y = end.y;
      projectile.remaining -= distance;
      if (projectile.remaining <= 1e-9) {
        this.detonateTurretFireball(projectile.target);
        return false;
      }
      return true;
    });
    if (this.activeTurret) {
      const turret = this.activeTurret;
      let activeSeconds = seconds;
      if (turret.entry) {
        const remainingEntry = TURRET_ENTRY_DURATION - turret.entry.elapsed;
        const entryStep = Math.min(seconds, remainingEntry);
        turret.entry.elapsed += entryStep;
        const progress = Math.min(1, turret.entry.elapsed / TURRET_ENTRY_DURATION);
        this.cat.x = turret.entry.from.x + (turret.center.x - turret.entry.from.x) * progress;
        this.cat.y = turret.entry.from.y + (turret.center.y - turret.entry.from.y) * progress;
        activeSeconds -= entryStep;
        if (progress >= 1) delete turret.entry;
      }
      if (!turret.entry) turret.remaining = Math.max(0, turret.remaining - activeSeconds);
      if (!turret.entry && turret.remaining <= 1e-9) this.exitTurret();
    }
  }

  groupSource(brick) {
    return middleBrickInGroup(brick, this.bricks, this.perimeter, this.width, this.height, this.cat.radius);
  }

  // Distance along a wall, toward the board center, to the first spot where a circle of
  // `radius` in front of `point` clears every brick; 0 when already clear or nowhere clear.
  wallClearance(point, direction, radius, parts) {
    const tangent = direction.x ? { x: 0, y: Math.sign(this.height / 2 - point.y) }
      : { x: Math.sign(this.width / 2 - point.x), y: 0 };
    const maxDistance = Math.abs(tangent.x ? this.width / 2 - point.x : this.height / 2 - point.y);
    const blocked = distance => parts.some(part => circleTouchesBrick(
      point.x + tangent.x * distance, point.y + tangent.y * distance, radius, part));
    if (!blocked(0) || !maxDistance) return { tangent, offset: 0 };
    let clearDistance = null;
    for (let distance = 1; distance <= maxDistance; distance++) {
      if (!blocked(distance)) { clearDistance = distance; break; }
    }
    if (clearDistance === null) return { tangent, offset: 0 };
    let low = clearDistance - 1, high = clearDistance;
    for (let i = 0; i < 20; i++) {
      const middle = (low + high) / 2;
      if (blocked(middle)) low = middle;
      else high = middle;
    }
    return { tangent, offset: high + .001 };
  }

  portalExit(brick, parts = this.brickParts()) {
    const exitBrick = this.groupSource(brick);
    const edge = brickRegions(this.bricks, this.width, this.height).get(exitBrick.id).edge;
    const direction = { top: [0, 1], right: [-1, 0], bottom: [0, -1], left: [1, 0] }[edge];
    const markerX = exitBrick.x + exitBrick.w / 2;
    const markerY = exitBrick.y + exitBrick.h / 2;
    const normalOffset = (direction[0] ? exitBrick.w : exitBrick.h) / 2 + this.cat.radius + .01;
    const exit = {
      x: markerX + direction[0] * normalOffset,
      y: markerY + direction[1] * normalOffset,
      nx: direction[0], ny: direction[1], markerX, markerY,
    };
    const { tangent, offset } = this.wallClearance(exit, { x: direction[0], y: direction[1] }, this.cat.radius, parts);
    if (!offset) return exit;
    exit.x += tangent.x * offset;
    exit.y += tangent.y * offset;
    exit.markerX += tangent.x * offset;
    exit.markerY += tangent.y * offset;
    return exit;
  }

  travelPortal(brick, parts) {
    if (this.elapsed < this.portalUntil || this.portalArrival === brick.id) return false;
    const destination = this.bricks.find(other => other.id !== brick.id && other.portal === brick.portal && other.absorbedBy === null);
    if (!destination) return false;
    const exit = this.portalExit(destination, parts);
    const speed = Math.hypot(this.cat.vx, this.cat.vy) || SPEED * this.capeFlightMultiplier;
    this.cat.x = exit.x; this.cat.y = exit.y;
    this.cat.vx = exit.nx * speed;
    this.cat.vy = exit.ny * speed;
    this.portalUntil = this.elapsed + .2;
    this.portalArrival = destination.id;
    this.portalTrips++;
    this.conveyorRide = null;
    this.setCapeSpeed(this.capeActive ? CAPE_SPEED_MULTIPLIER : 1);
    this.target = null;
    return true;
  }

  spikeParts(parts) {
    return this.bricks.filter(brick => brick.spikes && brick.absorbedBy === null).flatMap(brick =>
      brickSpikes(parts.filter(part => part.id === brick.id), this.width, this.height).triangles
        .map(triangle => ({ id: brick.id, triangle })));
  }

  conveyorEdge(id, parts) {
    const brick = this.bricks[id];
    if (!brick?.conveyor || brick.absorbedBy !== null) return null;
    const members = parts.filter(part => part.id === id);
    const radius = this.cat.radius;
    // Offset the union before tracing it so concave corners and unequal brick thicknesses stay clear.
    const shape = conveyorSurface(members.map(part => ({ ...part, x: part.x - radius, y: part.y - radius,
      w: part.w + radius * 2, h: part.h + radius * 2 })), this.width, this.height);
    const sign = brick.conveyorDirection === 'counterclockwise' ? -1 : 1;
    const connected = (a, b) => Math.abs(a.ax + a.dx - b.ax) < 1e-5 && Math.abs(a.ay + a.dy - b.ay) < 1e-5;
    for (const edge of shape.edges) {
      const tx = edge.dx / edge.length, ty = edge.dy / edge.length;
      const start = shape.edges.some(other => other !== edge && connected(other, edge)) ? 0 : radius;
      const end = shape.edges.some(other => other !== edge && connected(edge, other)) ? edge.length : edge.length - radius;
      const ax = shape.x + edge.ax + tx * start, ay = shape.y + edge.ay + ty * start;
      const length = end - start;
      const along = (this.cat.x - ax) * tx + (this.cat.y - ay) * ty;
      const outside = (this.cat.x - ax) * ty - (this.cat.y - ay) * tx;
      if (Math.abs(outside) < 1e-5 && along >= -1e-6 && along <= length + 1e-6
        && (sign > 0 ? length - along : along) > 1e-6) {
        return { ax, ay, tx, ty, length, along };
      }
    }
    return null;
  }

  absorbNeighbor(brick) {
    const candidates = new Set();
    for (let i = 0; i < this.perimeter.length; i++) {
      const member = this.bricks[this.perimeter[i]];
      if (member.id !== brick.id && member.absorbedBy !== brick.id) continue;
      for (const offset of [-1, 1]) {
        const neighbor = this.bricks[this.perimeter[(i + offset + this.perimeter.length) % this.perimeter.length]];
        const owner = neighbor.absorbedBy ?? neighbor.id;
        if (owner !== brick.id && !['cinder', 'goal'].includes(this.bricks[owner].kind)) candidates.add(owner);
      }
    }
    if (!candidates.size) return;
    const ids = [...candidates];
    const neighbor = this.bricks[ids[Math.floor(this.random() * ids.length)]];
    for (const member of this.bricks) {
      if (member.id === neighbor.id || member.absorbedBy === neighbor.id) member.absorbedBy = brick.id;
    }
    this.brickRevision++;
  }

  prepareSpawns() {
    const prepare = (events, index, kind, create, timeOf = event => event[0]) => {
      for (let i = index; i < events.length; i++) {
        const event = events[i], time = timeOf(event);
        if (time > this.elapsed + 2 + 1e-9) break;
        const duration = event.kind === 'object' && (OBJECTS[event.type]?.obstruction || OBJECTS[event.type]?.bumper) ? 2 : 1;
        if (time > this.elapsed + duration + 1e-9) continue;
        if (!this.pendingSpawns.has(event)) this.pendingSpawns.set(event, { kind: kind ?? event.kind, time, duration, items: this.availableSpawns(create(event)) });
      }
    };
    prepare(this.customEvents, this.nextCustom, null, event => this.createCustomSpawn(event), event => event.time);
    prepare(this.level.food, this.nextEvent, 'food', event => this.createFood(event));
    prepare(this.level.enemies, this.nextEnemy, 'enemy', event => this.createEnemies(event));
    prepare(this.level.weapons, this.nextWeapon, 'weapon', event => this.createScheduledCollectible(event));
    prepare(this.level.items ?? [], this.nextItem, 'item', event => this.createScheduledCollectible(event));
    this.clearBlockedPickups();
  }

  get spawnCues() {
    return [...this.pendingSpawns.values()].flatMap(({ kind, time, duration = 1, items }) => {
      if (time <= this.elapsed + 1e-9) return [];
      const progress = Math.max(0, Math.min(1, (this.elapsed - (time - duration)) / duration));
      return items.map(item => ({ kind, x: item.x, y: item.y, progress,
        ...(OBJECTS[item.type]?.obstruction ? { obstruction: item } : {}),
        ...(OBJECTS[item.type]?.bumper ? { bumper: item } : {}) }));
    }).concat((this.frogPendingFlies ?? []).filter(fly => fly.time > this.elapsed + 1e-9).map(fly => ({
      kind: 'enemy', x: fly.x, y: fly.y, progress: Math.max(0, Math.min(1, this.elapsed - (fly.time - 1))) })));
  }

  takeSpawn(event, create) {
    const pending = this.pendingSpawns.get(event);
    this.pendingSpawns.delete(event);
    const items = this.availableSpawns(pending ? pending.items : create(event));
    return items.filter(item => {
      if (Array.isArray(event) && needsBrickSpawnClearance(item.type) && !this.stampSpawnClear(item)) {
        const point = this.randomStampPoint(SPAWN_SPACING, this.elapsed);
        if (!point) return false;
        Object.assign(item, point);
      }
      return !(Object.hasOwn(FOODS, item.type) || Object.hasOwn(ITEMS, item.type)
        || Object.hasOwn(WEAPONS, item.type)) || this.pickupClear(item);
    });
  }

  spawn(event) {
    this.food.push(...this.takeSpawn(event, entry => this.createFood(entry)));
  }

  createFood([time, method, type, lifetime]) {
    const count = method === 'S' ? 1 : Number(method.slice(1));
    const margin = 8 + 45 / this.scale + 35;
    const crowd = this.collectiblePoints();
    if (method === 'S' || method.startsWith('R')) {
      const points = [];
      const bounds = this.level.autoscroll ? this.randomSpawnBounds(time, 18)
        : { left: margin, top: margin, right: this.width - margin, bottom: this.height - margin };
      for (let i = 0; i < count; i++) {
        const point = this.findRandomSpawnPoint(bounds, [...crowd, ...points], SPAWN_SPACING,
          point => this.randomPickupClear(point), { skipIfBlocked: true });
        if (!point) break;
        points.push(point);
      }
      return points.map(point => ({ ...point, id: this.foodId++, type, born: time, expires: time + lifetime, lifetime }));
    }
    // Line and circle patterns stay whole within the wider fallback area.
    const reach = method.startsWith('L') ? (count - 1) / 2 * 55 : method.startsWith('C') ? 88 : 0;
    const layout = wide => {
      const angle = this.random() * Math.PI * 2;
      const b = this.level.autoscroll ? this.randomSpawnBounds(time, reach + 18) : this.bounds();
      const center = this.level.autoscroll
        ? { x: b.left + this.random() * (b.right - b.left), y: b.top + this.random() * (b.bottom - b.top) }
        : wide
        ? { x: b.left + reach + this.random() * Math.max(0, b.right - b.left - 2 * reach),
          y: b.top + reach + this.random() * Math.max(0, b.bottom - b.top - 2 * reach) }
        : this.portrait
          ? { x: margin + 88 + this.random() * (this.width - 2 * (margin + 88)), y: margin + 88 + this.random() * (this.height - 2 * (margin + 88)) }
          : { x: 240 + this.random() * 480, y: 205 + this.random() * 190 };
      const points = [];
      for (let i = 0; i < count; i++) {
        let x = center.x, y = center.y;
        if (method.startsWith('L')) {
          const offset = (i - (count - 1) / 2) * 55;
          x += Math.cos(angle) * offset;
          y += Math.sin(angle) * offset;
        } else if (method.startsWith('C')) {
          const theta = angle + i * Math.PI * 2 / count;
          x += Math.cos(theta) * 88;
          y += Math.sin(theta) * 88;
        }
        points.push({ x, y });
      }
      return points;
    };
    // Patterned food keeps its shape but moves the whole pattern away from other pickups,
    // widening from the central zone to the full play area when the center is crowded.
    let points = null, bestGap = -Infinity;
    for (let attempt = 0; attempt < 160; attempt++) {
      const candidate = layout(attempt >= 32);
      if (!candidate.every(point => this.randomPickupClear(point))) continue;
      const gap = Math.min(...candidate.map(point => nearestGap(point, crowd)));
      if (gap > bestGap) { points = candidate; bestGap = gap; }
      if (gap >= SPAWN_SPACING) break;
    }
    if (!points) {
      console.warn('No safe food pattern location is available.');
      return [];
    }
    return points.map(({ x, y }) => ({ id: this.foodId++, x, y, type, born: time, expires: time + lifetime, lifetime }));
  }

  // Live and queued pickups that new random pickup spawns keep their distance from.
  collectiblePoints() {
    const pending = [...this.pendingSpawns.values()]
      .filter(spawn => ['food', 'item', 'weapon', 'heart'].includes(spawn.kind)).flatMap(spawn => spawn.items);
    return [...this.food, ...this.items, ...this.weapons, ...this.healing, ...pending];
  }

  bounds() {
    const inset = BRICK_INSET + BRICK_THICKNESS / this.scale + PLAYABLE_CLEARANCE;
    return {
      left: inset, top: inset, right: this.width - inset, bottom: this.height - inset,
    };
  }

  camera(time = this.elapsed) {
    const camera = cameraAt(this.level.autoscroll, time, this.portrait, this.scale);
    if (this.landscapePortrait) camera.y = this.height - camera.height - camera.y;
    return camera;
  }

  eventAppearanceTime(event) {
    if (event.spawnPercent === undefined) return event.time;
    const scroll = this.level.autoscroll;
    const point = event.track
      ? this.trackEventPoint({ ...event, time: 0 }, 0) : this.campaignEventPoint(event.x, event.y);
    const length = this.portrait ? this.viewportHeight : this.viewportWidth;
    const boardLength = this.portrait ? this.height : this.width;
    const center = this.landscapePortrait ? this.height - point.y : this.portrait ? point.y : point.x;
    const target = center - length * (1 - event.spawnPercent / 100);
    if (target <= 0) return 0;
    if (target > boardLength - length + 1e-9) return Infinity;
    const { pitch } = boardDimensions(this.portrait, this.scale, scroll.length);
    let distance = 0, previous = 0, speed = scroll.speed;
    for (const change of [...scroll.events, { time: Infinity, speed: 0 }]) {
      const velocity = speed * pitch;
      if (velocity > 0 && target <= distance + (change.time - previous) * velocity + 1e-9) {
        return previous + Math.max(0, target - distance) / velocity;
      }
      if (Number.isFinite(change.time)) distance += (change.time - previous) * velocity;
      previous = change.time;
      speed = change.speed;
    }
    return Infinity;
  }

  simulationBounds() {
    if (!this.level.autoscroll) return { x: 0, y: 0, width: this.width, height: this.height };
    const camera = this.camera();
    return this.portrait
      ? { x: camera.x, y: camera.y - camera.height * (this.landscapePortrait ? 1 : .5),
        width: camera.width, height: camera.height * 2.5 }
      : { x: camera.x - camera.width / 2, y: camera.y, width: camera.width * 2.5, height: camera.height };
  }

  entityVisible(entity, margin = 0) {
    if (!this.level.autoscroll) return true;
    return this.entityIntersectsBounds(entity, this.camera(), margin);
  }

  entityIntersectsBounds(entity, bounds, margin = 0) {
    const radius = (entity.radius ?? 0) + margin;
    return entity.x + (entity.w ?? radius) >= bounds.x && entity.x - radius <= bounds.x + bounds.width
      && entity.y + (entity.h ?? radius) >= bounds.y && entity.y - radius <= bounds.y + bounds.height;
  }

  collisionCandidates(parts, x, y, dx, dy, radius) {
    const sealed = seamSealedParts(parts, radius);
    if (!this.level.autoscroll) return sealed;
    const margin = radius + 1e-6;
    const left = Math.min(x, x + dx) - margin, right = Math.max(x, x + dx) + margin;
    const top = Math.min(y, y + dy) - margin, bottom = Math.max(y, y + dy) + margin;
    return sealed.filter(part => part.x <= right && part.x + part.w >= left
      && part.y <= bottom && part.y + part.h >= top);
  }

  brickVisible(brick, members = null) {
    if (!this.level.autoscroll) return true;
    const camera = this.camera();
    return (members ?? this.bricks).some(part => (part.id === brick.id || part.absorbedBy === brick.id)
      && part.x < camera.x + camera.width && part.x + part.w > camera.x
      && part.y < camera.y + camera.height && part.y + part.h > camera.y);
  }

  checkOffscreenDeath() {
    if (!this.level.autoscroll || this.state !== 'playing') return false;
    const camera = this.camera(), cat = this.cat;
    if (cat.x + cat.radius > camera.x && cat.x - cat.radius < camera.x + camera.width
      && cat.y + cat.radius > camera.y && cat.y - cat.radius < camera.y + camera.height) return false;
    this.offscreenDeath = true;
    this.hearts = 0; this.tookDamage = true;
    cat.vx = 0; cat.vy = 0;
    this.boosted = false; this.target = null;
    this.state = 'lost';
    return true;
  }

  randomPoint(isSafe = null, spacing = 0) {
    return this.findRandomSpawnPoint(this.bounds(), spacing ? this.collectiblePoints() : [], spacing, isSafe);
  }

  spawnRadius(event) {
    if (event.kind === 'enemy') {
      if (isBossType(event.type)) return 48;
      if (event.type === 'robo-cow') return 26;
      return ['goalie', 'striker'].includes(event.type) ? 23 : 19;
    }
    if (event.kind !== 'object') return event.type === 'ditto-stamp' ? DITTO_STAMP_RADIUS : 18;
    if (OBJECTS[event.type].bumper) return 48;
    if (OBJECTS[event.type].soccer) return Math.max(20, OBJECTS[event.type].radius);
    if (OBJECTS[event.type].catCircle) return OBJECTS[event.type].radius;
    if (OBJECTS[event.type].itemCase) return OBJECTS[event.type].radius;
    if (OBJECTS[event.type].obstruction) {
      const geometry = obstructionGeometry(event);
      return Math.hypot(geometry.width, geometry.height) / 2;
    }
    return OBJECTS[event.type].bubble ? 24 : 20;
  }

  randomSpawnBounds(time = this.elapsed, radius = 18, visibilityDuration = 1, allowEmpty = false) {
    const bounds = this.bounds();
    if (!this.level.autoscroll) return bounds;
    const camera = this.camera(time), next = this.camera(time + visibilityDuration);
    const result = {
      left: Math.max(bounds.left, camera.x + radius, next.x + radius),
      top: Math.max(bounds.top, camera.y + radius, next.y + radius),
      right: Math.min(bounds.right, camera.x + camera.width - radius, next.x + next.width - radius),
      bottom: Math.min(bounds.bottom, camera.y + camera.height - radius, next.y + next.height - radius),
    };
    if (!allowEmpty && (result.left > result.right || result.top > result.bottom)) {
      throw new RangeError('No random spawn can remain on screen for one second at this camera speed.');
    }
    return result;
  }

  randomSpawnPoint(time = this.elapsed, radius = 18, isSafe = null, spacing = SPAWN_SPACING, options) {
    return this.findRandomSpawnPoint(this.randomSpawnBounds(time, radius),
      spacing ? this.collectiblePoints() : [], spacing, isSafe, options);
  }

  randomRegionPoint(spawn, time, { offsets, points = [], spacing } = {}) {
    const enemy = spawn.kind === 'enemy';
    const perimeter = enemy && ['wheel', 'snake', 'robo-cow'].includes(spawn.type);
    const water = enemy && isOctopusType(spawn.type);
    const pickup = ['food', 'weapon', 'item', 'heart'].includes(spawn.kind);
    const stamp = spawn.kind === 'item' && needsBrickSpawnClearance(spawn.type);
    const radius = stamp ? DITTO_STAMP_RADIUS : this.spawnRadius(spawn);
    const nodes = spawn.region.map(({ x, y }) => this.campaignEventPoint(x, y));
    const triangles = spawnRegionTriangles(nodes).map(triangle => triangle.map(({ x, y }) => [x, y]));
    const b = this.randomSpawnBounds(time, radius, 1, true), board = this.bounds();
    const bounds = {
      left: Math.max(b.left, Math.min(...nodes.map(node => node.x))),
      right: Math.min(b.right, Math.max(...nodes.map(node => node.x))),
      top: Math.max(b.top, Math.min(...nodes.map(node => node.y))),
      bottom: Math.min(b.bottom, Math.max(...nodes.map(node => node.y))),
    };
    if (bounds.left > bounds.right || bounds.top > bounds.bottom) return null;
    const { left, right, top, bottom } = bounds;
    const clipped = triangles.map(triangle => [
      ([x]) => x - left, ([x]) => right - x, ([, y]) => y - top, ([, y]) => bottom - y,
    ].reduce(clipFirePolygon, triangle)).filter(polygon => polygon.length);
    const pieces = [];
    for (const polygon of clipped) {
      if (perimeter) {
        for (const [axis, edge] of [[0, board.left], [0, board.right], [1, board.top], [1, board.bottom]]) {
          const points = polygon.filter(point => Math.abs(point[axis] - edge) <= 1e-9)
            .sort((a, b) => a[1 - axis] - b[1 - axis]);
          if (!points.length) continue;
          const first = points[0], last = points.at(-1), ends = [first, last].map(point =>
            axis === 0 ? [edge, point[1]] : [point[0], edge]);
          pieces.push({ points: ends, weight: last[1 - axis] - first[1 - axis] });
        }
      } else {
        const [a] = polygon;
        for (let i = 1; i + 1 < polygon.length; i++) {
          const [p, q] = [polygon[i], polygon[i + 1]];
          pieces.push({ points: [a, p, q], weight: Math.abs((p[0] - a[0]) * (q[1] - a[1]) - (p[1] - a[1]) * (q[0] - a[0])) });
        }
        if (polygon.length < 3) pieces.push({ points: polygon, weight: 0 });
      }
    }
    if (!pieces.length) return null;
    const total = pieces.reduce((sum, piece) => sum + piece.weight, 0);
    const pointAt = ([[x, y], [px, py] = [x, y], [qx, qy] = [x, y]], u, v = 0) =>
      ({ x: x + (px - x) * u + (qx - x) * v, y: y + (py - y) * u + (qy - y) * v });
    const sample = () => {
      let roll = this.random() * total;
      const { points } = pieces.find(piece => (roll -= piece.weight) < 0) ?? pieces[0];
      let u = this.random(), v = points.length === 3 ? this.random() : 0;
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      return pointAt(points, u, v);
    };
    const parts = stamp ? this.brickParts() : null;
    const safeMember = point => {
      if (point.x < left || point.x > right || point.y < top || point.y > bottom || !terrainContains({ nodes }, point)) return false;
      if (perimeter && point.x !== board.left && point.x !== board.right && point.y !== board.top && point.y !== board.bottom) return false;
      if (water && !this.inWater(point)) return false;
      if (enemy) return this.enemySpawnClear({ ...point, type: spawn.type, radius,
        ...(perimeter ? { distance: this.perimeterPosition(point) } : {}) });
      return (!pickup || this.randomPickupClear(point)) && (!stamp || this.stampSpawnClear(point, parts));
    };
    const safe = point => (!enemy || !points.length || nearestGap(point, points) > 1)
      && (offsets ? offsets.every(offset => safeMember({ x: point.x + offset.x, y: point.y + offset.y })) : safeMember(point));
    const anchors = pieces.flatMap(({ points }) => [
      ...points.map(([x, y]) => ({ x, y })),
      pointAt(points, points.length === 2 ? .5 : 1 / 3, 1 / 3),
    ]);
    if (water) for (const terrain of this.waterTerrains()) anchors.push(...terrain.path.nodes);
    const crowd = enemy ? [] : [...this.collectiblePoints(), ...points];
    return this.findRandomSpawnPoint(bounds, crowd, spacing ?? (enemy ? 0 : SPAWN_SPACING),
      safe, { sample, anchors });
  }

  spawnRegionPreviewPoint(region) {
    const triangle = spawnRegionTriangles(region)[0];
    return this.campaignEventPoint(triangle.reduce((sum, node) => sum + node.x, 0) / 3,
      triangle.reduce((sum, node) => sum + node.y, 0) / 3);
  }

  findRandomSpawnPoint(b, crowd, spacing, isSafe = null, { sample, anchors = [], skipIfBlocked = false } = {}) {
    if (b.left > b.right || b.top > b.bottom) throw new RangeError('No space is available for this random spawn formation.');
    let best = null, bestGap = -Infinity;
    const consider = point => {
      if (isSafe && !isSafe(point)) return false;
      const gap = nearestGap(point, crowd);
      if (best === null || gap > bestGap) { best = point; bestGap = gap; }
      return gap >= spacing;
    };
    for (let attempt = 0; attempt < (spacing ? 160 : 64); attempt++) {
      const point = sample ? sample()
        : { x: b.left + this.random() * (b.right - b.left), y: b.top + this.random() * (b.bottom - b.top) };
      if (consider(point)) return point;
    }
    for (const point of anchors) if (consider(point)) return point;
    // Search the whole area before accepting reduced spacing, even with repeated random values.
    const columns = Math.max(1, Math.ceil((b.right - b.left) / 8));
    const rows = Math.max(1, Math.ceil((b.bottom - b.top) / 8));
    for (let row = 0; row <= rows; row++) {
      for (let column = 0; column <= columns; column++) {
        const point = { x: b.left + column / columns * (b.right - b.left),
          y: b.top + row / rows * (b.bottom - b.top) };
        if (consider(point)) return point;
      }
    }
    if (best) {
      // Refine the roomiest grid candidate rather than stacking on a failed random sample.
      for (let step = 4; step >= .125; step /= 2) {
        const center = best;
        for (const dx of [-step, 0, step]) for (const dy of [-step, 0, step]) {
          consider({ x: Math.max(b.left, Math.min(b.right, center.x + dx)),
            y: Math.max(b.top, Math.min(b.bottom, center.y + dy)) });
        }
      }
      return best;
    }
    if (sample) return null;
    if (skipIfBlocked) {
      console.warn('No safe random pickup spawn location is available.');
      return null;
    }
    throw new RangeError('No safe random spawn location is available.');
  }

  stampSpawnClear(point, parts = this.brickParts()) {
    const clearance = DITTO_STAMP_RADIUS + this.cat.radius * 4;
    return parts.every(part => Math.hypot(
      point.x - Math.max(part.x, Math.min(part.x + part.w, point.x)),
      point.y - Math.max(part.y, Math.min(part.y + part.h, point.y))) >= clearance);
  }

  randomStampPoint(spacing = SPAWN_SPACING, time = this.elapsed) {
    const parts = this.brickParts();
    return this.randomSpawnPoint(time, DITTO_STAMP_RADIUS,
      point => this.stampSpawnClear(point, parts) && this.randomPickupClear(point), spacing, { skipIfBlocked: true });
  }

  randomPickupPoint(time = this.elapsed) {
    return this.randomSpawnPoint(time, 18, point => this.randomPickupClear(point), SPAWN_SPACING, { skipIfBlocked: true });
  }

  pointFromRelative(x, y) {
    const b = this.bounds();
    return { x: b.left + x * (b.right - b.left), y: b.top + y * (b.bottom - b.top) };
  }

  campaignEventCoordinates(x, y) {
    if (this.level.coordinateOrientation === 'landscape') {
      return this.portrait ? { x: y, y: 1 - x } : { x, y };
    }
    if (this.levelIndex < 0 || this.portrait) return { x, y };
    // Scrolling campaign placements keep forward progress from the top/left start in both layouts.
    return this.level.autoscroll ? { x: y, y: 1 - x } : { x: 1 - y, y: x };
  }

  campaignEventPoint(x, y) {
    const position = this.campaignEventCoordinates(x, y);
    return this.pointFromRelative(position.x, position.y);
  }

  campaignSourceCoordinates(x, y) {
    if (this.level.coordinateOrientation === 'landscape') {
      return this.portrait ? { x: 1 - y, y: x } : { x, y };
    }
    if (this.levelIndex < 0 || this.portrait) return { x, y };
    return this.level.autoscroll ? { x: 1 - y, y: x } : { x: y, y: 1 - x };
  }

  campaignEventAppearance(event) {
    if (this.level.coordinateOrientation !== 'landscape' || !this.portrait) return event;
    if (event.kind === 'object' && OBJECTS[event.type].obstruction) {
      return { ...event, rotation: ((event.rotation ?? 0) + 270) % 360 };
    }
    if (event.type === 'robo-crab' && event.crabDirection) {
      return { ...event, crabDirection: event.crabDirection === 'horizontal' ? 'vertical' : 'horizontal' };
    }
    return event;
  }

  catTrackEnabled(track) {
    return !track.power || (track.power === 'black') === this.powerOn;
  }

  trackEventPoint(event, time = event.time) {
    const track = this.catTracksById.get(event.track);
    const start = catTrackProjection(track.path, this.campaignEventPoint(event.x, event.y));
    return catTrackPoint(track.path, start.distance
      + (this.catTrackEnabled(track) && time > event.time ? (time - event.time) * track.speed : 0));
  }

  updateCatTracks(dt) {
    if (!this.catTracks.length) return;
    for (const object of [...this.obstructions, ...this.bumpers]) {
      if (!object.track) continue;
      const track = this.catTracksById.get(object.track);
      object.previousX = object.x; object.previousY = object.y;
      if (this.catTrackEnabled(track)) {
        object.trackDistance += track.speed * Math.max(0, Math.min(dt, this.elapsed - object.trackBorn));
        Object.assign(object, catTrackPoint(track.path, object.trackDistance));
      }
      object.vx = (object.x - object.previousX) / dt;
      object.vy = (object.y - object.previousY) / dt;
    }
  }

  spawnCustomEvents({ initializing = false } = {}) {
    const appearing = [];
    while (this.nextCustom < this.customEvents.length && this.customEvents[this.nextCustom].time <= this.elapsed + 1e-9) {
      const event = this.customEvents[this.nextCustom++];
      if (initializing && ['food', 'item', 'weapon'].includes(event.kind)
        && event.lifetime != null && event.time + event.lifetime <= this.elapsed + 1e-9) continue;
      const target = event.kind === 'food' ? this.food : event.kind === 'weapon' ? this.weapons : event.kind === 'item' ? this.items
        : event.kind === 'object' ? OBJECTS[event.type].bumper ? this.bumpers
          : OBJECTS[event.type].bubble ? this.bubbles : OBJECTS[event.type].catCircle ? this.catCircles
            : OBJECTS[event.type].itemCase ? this.itemCases
              : OBJECTS[event.type].obstruction ? this.obstructions : this.soccerBalls : this.robots;
      const items = this.takeSpawn(event, entry => this.createCustomSpawn(entry));
      if (event.kind === 'enemy') {
        const spawn = this.tickStart ?? { time: this.elapsed, x: this.cat.x, y: this.cat.y };
        for (const enemy of items) this.initializeRoboKoshi(enemy, spawn.time, spawn);
      }
      if (target === this.obstructions && !initializing) for (const obstruction of items) obstruction.fadeInAt = this.elapsed;
      target.push(...items);
      if (target === this.obstructions || target === this.bumpers) appearing.push(...items);
    }
    if (!initializing) for (const obstruction of appearing) this.clearAppearingObstruction(obstruction);
    this.clearBlockedPickups();
  }

  customEventPoints(event, { preview = false } = {}) {
    if (event.track) return [this.trackEventPoint(event)];
    const b = this.bounds(), width = b.right - b.left, height = b.bottom - b.top;
    const randomBounds = event.random && !event.region
      ? this.randomSpawnBounds(event.time, needsBrickSpawnClearance(event.type) ? DITTO_STAMP_RADIUS : this.spawnRadius(event), preview ? 0 : 1)
      : b;
    const camera = preview && event.random ? this.camera(event.time) : null;
    const previewCenter = preview && event.region ? this.spawnRegionPreviewPoint(event.region)
      : camera ? { x: camera.x + camera.width / 2, y: camera.y + camera.height / 2 } : null;
    const edge = event.kind === 'enemy' && ['wheel', 'snake', 'robo-cow'].includes(event.type);
    const snap = point => {
      if (!edge || (preview && event.random)) return point;
      if (event.random && this.level.autoscroll) {
        const candidates = [];
        for (const x of [b.left, b.right]) {
          if (x >= randomBounds.left && x <= randomBounds.right) {
            candidates.push({ x, y: Math.max(randomBounds.top, Math.min(randomBounds.bottom, point.y)) });
          }
        }
        for (const y of [b.top, b.bottom]) {
          if (y >= randomBounds.top && y <= randomBounds.bottom) {
            candidates.push({ x: Math.max(randomBounds.left, Math.min(randomBounds.right, point.x)), y });
          }
        }
        if (!candidates.length) throw new RangeError('No visible perimeter enemy spawn location is available.');
        return candidates.reduce((nearest, candidate) => Math.hypot(candidate.x - point.x, candidate.y - point.y)
          < Math.hypot(nearest.x - point.x, nearest.y - point.y) ? candidate : nearest);
      }
      const relative = snapWheel((point.x - b.left) / width, (point.y - b.top) / height);
      return this.pointFromRelative(relative.x, relative.y);
    };
    const enemyClear = point => {
      const position = snap(point);
      return this.enemySpawnClear({ type: event.type, radius: this.spawnRadius(event), ...position,
        ...(edge ? { distance: this.perimeterPosition(position) } : {}) });
    };
    const pickup = ['food', 'item', 'weapon'].includes(event.kind);
    if (event.region && !event.group && !preview) {
      const points = [];
      const count = event.randomCount ?? 1;
      const existing = event.kind === 'enemy' && count > 1 ? this.robots : [];
      for (let i = 0; i < count; i++) {
        const point = this.randomRegionPoint(event, event.time, { points: [...existing, ...points] });
        if (!point) break;
        points.push(point);
      }
      return points;
    }
    if (event.randomCount > 1) {
      if (preview) {
        return Array.from({ length: event.randomCount }, () => ({ ...previewCenter }));
      }
      const points = [], existing = event.kind === 'enemy' ? this.robots : this.collectiblePoints();
      for (let index = 0; index < event.randomCount; index++) {
        if (event.kind !== 'enemy') {
          const radius = needsBrickSpawnClearance(event.type) ? DITTO_STAMP_RADIUS : this.spawnRadius(event);
          const bounds = this.randomSpawnBounds(event.time, radius);
          const point = this.findRandomSpawnPoint(bounds, [...existing, ...points], SPAWN_SPACING,
            point => (!pickup || this.randomPickupClear(point))
              && (!needsBrickSpawnClearance(event.type) || this.stampSpawnClear(point)), { skipIfBlocked: pickup });
          if (!point) break;
          points.push(point);
        } else {
          const occupied = [...existing, ...points];
          points.push(this.findRandomSpawnPoint(randomBounds, occupied, 0,
            point => nearestGap(snap(point), occupied) > 1
              && enemyClear(point)));
        }
      }
      return points.map(snap);
    }
    if (!event.group) {
      const point = event.random
        ? preview ? previewCenter
          : needsBrickSpawnClearance(event.type) ? this.randomStampPoint(SPAWN_SPACING, event.time)
            : pickup ? this.randomPickupPoint(event.time)
              : event.kind === 'object' ? this.randomSpawnPoint(event.time, this.spawnRadius(event))
                : this.level.autoscroll ? this.findRandomSpawnPoint(randomBounds, [], 0, enemyClear) : this.randomPoint()
        : this.campaignEventPoint(event.x, event.y);
      return point ? [snap(point)] : [];
    }
    const { shape, count, angle = 0 } = event.group;
    const short = Math.min(width, height, this.viewportWidth - 2 * b.left, this.viewportHeight - 2 * b.top);
    const areaBounds = { ...randomBounds };
    if (event.random && needsBrickSpawnClearance(event.type)) {
      const clearance = DITTO_STAMP_RADIUS + this.cat.radius * 4;
      for (const part of this.brickParts()) {
        if (part.x + part.w <= b.left) areaBounds.left = Math.max(areaBounds.left, part.x + part.w + clearance);
        if (part.x >= b.right) areaBounds.right = Math.min(areaBounds.right, part.x - clearance);
        if (part.y + part.h <= b.top) areaBounds.top = Math.max(areaBounds.top, part.y + part.h + clearance);
        if (part.y >= b.bottom) areaBounds.bottom = Math.min(areaBounds.bottom, part.y - clearance);
      }
    }
    const requestedSize = event.group.size === undefined
      ? Math.min(short, shape === 'line' ? (count - 1) * 55 : 176) : event.group.size * short;
    const size = Math.min(requestedSize, areaBounds.right - areaBounds.left, areaBounds.bottom - areaBounds.top);
    const rotation = this.level.coordinateOrientation === 'landscape' && this.portrait ? -Math.PI / 2 : 0;
    const offsets = Array.from({ length: count }, (_, i) => {
      const theta = (shape === 'line' ? angle * Math.PI / 180 : i * Math.PI * 2 / count) + rotation;
      const radius = shape === 'line' ? size * (i / (count - 1) - .5) : size / 2;
      return { x: Math.cos(theta) * radius, y: Math.sin(theta) * radius };
    });
    const reachX = Math.max(...offsets.map(point => Math.abs(point.x)));
    const reachY = Math.max(...offsets.map(point => Math.abs(point.y)));
    if (event.region && !preview) {
      const center = this.randomRegionPoint(event, event.time, { offsets,
        spacing: event.kind === 'enemy' ? 0 : SPAWN_SPACING + size / 2 });
      return center ? offsets.map(offset => ({ x: center.x + offset.x, y: center.y + offset.y })) : [];
    }
    let center;
    if (event.random && !preview) {
      const area = { left: areaBounds.left + reachX, right: areaBounds.right - reachX,
        top: areaBounds.top + reachY, bottom: areaBounds.bottom - reachY };
      const safe = pickup
        ? point => offsets.every(offset => {
          const position = { x: point.x + offset.x, y: point.y + offset.y };
          return this.randomPickupClear(position) && (!needsBrickSpawnClearance(event.type) || this.stampSpawnClear(position));
        }) : event.kind === 'enemy' && this.level.autoscroll
          ? point => offsets.every(offset => enemyClear({ x: point.x + offset.x, y: point.y + offset.y })) : null;
      center = this.findRandomSpawnPoint(area, this.collectiblePoints(), SPAWN_SPACING + size / 2, safe, { skipIfBlocked: pickup });
      if (!center) return [];
    } else center = previewCenter ?? (event.random ? { x: (areaBounds.left + areaBounds.right) / 2,
      y: (areaBounds.top + areaBounds.bottom) / 2 } : this.campaignEventPoint(event.x, event.y));
    // Keep an explicitly centered formation intact when space near an edge is limited.
    const fit = Math.max(0, Math.min(1,
      reachX > 1e-9 ? Math.min(center.x - areaBounds.left, areaBounds.right - center.x) / reachX : 1,
      reachY > 1e-9 ? Math.min(center.y - areaBounds.top, areaBounds.bottom - center.y) / reachY : 1));
    return offsets.map(offset => snap({ x: center.x + offset.x * fit, y: center.y + offset.y * fit }));
  }

  createCustomSpawn(event) {
    if (this.catBlockCollected && event.kind === 'item' && this.isCatBlockSource(event)) return [];
    const points = this.customEventPoints(event);
    if (event.region && points.length < (event.group?.count ?? event.randomCount ?? 1)) {
      console.warn(`Event at ${event.time}s: not enough valid locations in its spawn region for ${event.type}.`);
    }
    return points.flatMap(point => this.createCustomEntity(event, point));
  }

  createCustomEntity(event, point) {
    event = this.campaignEventAppearance(event);
    if (event.kind === 'food') return [{ ...point, id: this.foodId++, type: event.type, born: event.time, expires: event.time + event.lifetime, lifetime: event.lifetime }];
    if (event.kind === 'weapon' || event.kind === 'item') {
      const collectible = this.createCollectible(event.time, event.type, event.lifetime, point);
      if (event.type === 'treasure-chest') collectible.keysRequired = event.keysRequired ?? 1;
      return [collectible];
    }
    if (event.kind === 'object') {
      const object = OBJECTS[event.type].bumper
        ? this.createBumper(point, event.type) : OBJECTS[event.type].bubble
          ? this.createBubble(point, event.type) : OBJECTS[event.type].catCircle
            ? this.createCatCircle(point, event.type) : OBJECTS[event.type].itemCase
              ? this.createItemCase(point, event) : OBJECTS[event.type].obstruction
                ? this.createObstruction(point, event) : this.createSoccerBall(point, event.type, event.containsItem);
      if (event.track) {
        Object.assign(object, { track: event.track, trackBorn: event.time,
          trackDistance: catTrackProjection(this.catTracksById.get(event.track).path, point).distance });
      }
      return [object];
    }
    const carriedItems = carriedItemTypes(event).filter(type => !this.catBlockCollected || type !== 'cat-block');
    if (isOctopusType(event.type) && !this.waterTerrains().length) return [];
    const carriedItem = event.carriesItem && carriedItems.includes(event.carriesItem)
      ? event.carriesItem : carriedItems.length === 1 ? carriedItems[0] : null;
    const enemy = { ...point, type: event.type, radius: event.type === 'robo-cow' ? 26 : event.type === 'robo-fly' ? 15 : 19,
      ...(carriedItem ? { carriesItem: carriedItem } : {}),
      carriesCatBlock: carriedItems.includes('cat-block'),
      ...(carriedItems.includes('key') ? { carriesKey: true } : {}),
      phase: this.random() * Math.PI * 2, age: 0, touching: false, distance: 0 };
    this.initializeShield(enemy, event.shield);
    this.initializeRoboKoshi(enemy, this.elapsed, this.cat);
    if (event.type === 'ram') this.initializeRam(enemy);
    if (event.type === 'bucket') this.initializeBucket(enemy);
    if (event.type === 'jackolantern') this.initializeJackolantern(enemy);
    if (event.type === 'goalie') this.initializeGoalie(enemy);
    if (event.type === 'striker') this.initializeStriker(enemy);
    if (event.type === 'robo-crab') this.initializeRoboCrab(enemy, event.crabDirection);
    if (isOctopusType(event.type)) this.initializeOctopus(enemy);
    if (['wheel', 'snake', 'robo-cow'].includes(event.type)) {
      const b = this.bounds(), w = b.right - b.left, h = b.bottom - b.top;
      const x = (point.x - b.left) / w, y = (point.y - b.top) / h;
      if (event.type === 'robo-cow') enemy.distance = this.perimeterPosition(point);
      else if (y === 0) enemy.distance = x * w;
      else if (x === 1) enemy.distance = w + y * h;
      else if (y === 1) enemy.distance = w + h + (1 - x) * w;
      else enemy.distance = 2 * w + h + (1 - y) * h;
      this.placeWheel(enemy);
    }
    if (event.type === 'robo-cow') this.initializeRoboCow(enemy);
    if (event.type === 'robo-unicorn') this.initializeRoboUnicorn(enemy);
    if (event.type === 'robo-trash-bin') this.initializeTrashBin(enemy);
    if (event.type === 'robo-moon') this.initializeRoboMoon(enemy);
    if (event.type === 'robo-sharpshooter') this.initializeSharpshooter(enemy);
    if (event.type === 'robo-cat-lady') this.initializeCatLady(enemy);
    if (isBossType(event.type)) {
      if (event.type === 'tom-frog') this.initializeFrog(enemy);
      else this.initializeBoss(enemy);
      if (event.region || (event.random && this.level.autoscroll)) Object.assign(enemy, point);
    }
    return [enemy];
  }

  createCollectible(time, type, lifetime, point = needsBrickSpawnClearance(type) ? this.randomStampPoint(SPAWN_SPACING, time) : this.randomPickupPoint(time)) {
    return point ? { ...point, type, ...(lifetime == null ? {} : { born: time, lifetime, expires: time + lifetime }) } : null;
  }

  createScheduledCollectible([time, type, lifetime]) {
    const item = this.createCollectible(time, type, lifetime);
    return item ? [item] : [];
  }

  createSoccerBall(point, type = 'soccer-ball', containsItem) {
    const object = OBJECTS[type];
    return { ...point, type, radius: object.radius, vx: 0, vy: 0, angle: 0,
      ...(object.holdsItem ? { containsItem } : {}),
      ...(object.fuse ? { fuse: object.fuse, bornAt: this.elapsed } : {}),
      ...(object.yarnHits ? { yarnHits: object.yarnHits, yarnReadyAt: -Infinity } : {}) };
  }

  createItemCase(point, event) {
    return { ...point, type: 'item-case', radius: OBJECTS['item-case'].radius, containsItem: event.containsItem };
  }

  breakItemCase(itemCase) {
    this.itemCases = this.itemCases.filter(item => item !== itemCase);
    this.shatterItemContainer(itemCase);
  }

  shatterItemContainer({ x, y, containsItem: type }) {
    this.glassBreaks.push({ x, y, age: 0, duration: .8 });
    if (this.catBlockCollected && this.isCatBlockSource({ type })) return;
    const item = this.createCollectible(this.elapsed, type, undefined, { x, y });
    if (type === 'treasure-chest') item.keysRequired = 1;
    (Object.hasOwn(WEAPONS, type) ? this.weapons : this.items).push(item);
  }

  strikeItemCases(startX, startY) {
    for (const item of [...this.itemCases]) {
      if (!this.weapon || WEAPONS[this.weapon.type].ropeDart || this.activeTurret) return;
      const distance = distanceToSegment(item.x, item.y, startX, startY, this.cat.x, this.cat.y);
      if (distance > this.cat.radius + item.radius + 18) continue;
      this.weaponAttacks.push({ x: item.x, y: item.y, type: this.weapon.type, age: 0 });
      if (!WEAPONS[this.weapon.type].seconds && --this.weapon.uses === 0) this.dropWeapon(true);
      this.breakItemCase(item);
    }
  }

  createBubble(point, type) {
    return { ...point, type, color: OBJECTS[type].bubbleColor, radius: 24 };
  }

  createCatCircle(point, type) {
    return { ...point, type, radius: OBJECTS[type].radius };
  }

  createBumper(point, type) {
    return { ...point, type, radius: 48, hitAt: -Infinity, hitNormal: null };
  }

  createObstruction(point, appearance) {
    return { ...point, type: appearance.type, ...obstructionGeometry(appearance),
      color: appearance.color ?? OBJECTS[appearance.type].color,
      pattern: appearance.pattern ?? 'solid', patternColor: appearance.patternColor ?? '#dbe6ed',
      rotation: appearance.rotation ?? 0, destructible: appearance.destructible ?? false, spiked: appearance.spiked ?? false,
      keydoor: appearance.keydoor ?? false, keysRequired: appearance.keysRequired ?? 1,
      ...(appearance.scoreTrigger ? { scoreTrigger: appearance.scoreTrigger } : {}) };
  }

  keydoorContacts(cat, startX, startY, obstructions = this.obstructions, movingTracks = false) {
    const contacts = [];
    for (const obstruction of obstructions) {
      if (!obstruction.keydoor || (movingTracks && !obstruction.track)) continue;
      const moveX = movingTracks ? obstruction.x - (obstruction.previousX ?? obstruction.x) : 0;
      const moveY = movingTracks ? obstruction.y - (obstruction.previousY ?? obstruction.y) : 0;
      const x = startX + moveX, y = startY + moveY;
      const dx = cat.x - x, dy = cat.y - y;
      const time = obstructionSurface(x, y, obstruction).gap <= cat.radius + 1.01e-5 ? 0
        : obstructionContact(x, y, dx, dy, cat.radius + 1e-5, obstruction);
      if (time <= 1) contacts.push({ obstruction, time });
    }
    contacts.sort((a, b) => a.time - b.time);
    return contacts;
  }

  animateObstructionOpening(obstruction) {
    this.obstructionDestructions.push({ ...obstruction, opening: true, age: 0, duration: .8 });
  }

  scoreTriggerMet(trigger) {
    return trigger && this[OBSTRUCTION_SCORE_TRIGGERS[trigger.type].score] >= trigger.amount;
  }

  openTriggeredObstructions(type) {
    const meetsTarget = obstruction => obstruction.scoreTrigger?.type === type
      && this.scoreTriggerMet(obstruction.scoreTrigger);
    if (!this.obstructions.some(meetsTarget)) return;
    this.obstructions = this.obstructions.filter(obstruction => {
      if (meetsTarget(obstruction)) {
        this.animateObstructionOpening(obstruction);
        return false;
      }
      return true;
    });
  }

  openKeydoor(obstruction) {
    if (!obstruction.keydoor || this.keys < obstruction.keysRequired) return false;
    this.keys -= obstruction.keysRequired;
    this.obstructions = this.obstructions.filter(candidate => candidate !== obstruction);
    this.animateObstructionOpening(obstruction);
    this.cat.vx = 0; this.cat.vy = 0;
    this.target = null; this.pendingMove = null; this.conveyorRide = null;
    this.iceSteer = null; this.boosted = false;
    if (this.ropeDart?.phase === 'pulling') this.ropeDart.phase = 'returning';
    return true;
  }

  openKeydoors(startX, startY, movingTracks = false) {
    let opened = false;
    for (const { obstruction } of this.keydoorContacts(this.cat, startX, startY, this.obstructions, movingTracks)) {
      opened = this.openKeydoor(obstruction) || opened;
    }
    return opened;
  }

  updateObstructionSpikeDamage(startX, startY) {
    const cat = this.cat, touching = new Set();
    for (const obstruction of this.obstructions) {
      if (!obstruction.spiked) continue;
      const moveX = obstruction.track ? obstruction.x - (obstruction.previousX ?? obstruction.x) : 0;
      const moveY = obstruction.track ? obstruction.y - (obstruction.previousY ?? obstruction.y) : 0;
      const x = startX + moveX, y = startY + moveY;
      const dx = cat.x - x, dy = cat.y - y;
      if (distanceToSegment(obstruction.x, obstruction.y, x, y, cat.x, cat.y)
        > Math.hypot(obstruction.width, obstruction.height) / 2 + cat.radius + 14) continue;
      const contact = obstructionSurface(cat.x, cat.y, obstruction).gap <= cat.radius + 1e-5
        || obstructionSpikes(obstruction).some(triangle =>
          spikeContact(x, y, dx, dy, cat.radius, triangle) <= 1
          || triangle.some(([ax, ay], i) =>
            distanceToSegment(cat.x, cat.y, ax, ay, ...triangle[(i + 1) % 3]) <= cat.radius + 1e-5));
      if (!contact) continue;
      touching.add(obstruction);
      if (!this.obstructionSpikeTouching.has(obstruction) && !this.roguelike?.spikeImmunity) this.takeDamage();
    }
    this.obstructionSpikeTouching = touching;
  }

  clearAppearingObstruction(obstruction) {
    if (this.scoreTriggerMet(obstruction.scoreTrigger)) {
      if (this.obstructions.includes(obstruction)) {
        this.obstructions = this.obstructions.filter(candidate => candidate !== obstruction);
        this.animateObstructionOpening(obstruction);
      }
      return;
    }
    const overlaps = (actor, radius = actor.radius ?? 14) =>
      (OBJECTS[obstruction.type].bumper
        ? Math.hypot(actor.x - obstruction.x, actor.y - obstruction.y) - obstruction.radius
        : obstructionSurface(actor.x, actor.y, obstruction).gap) < radius - 1e-7;
    if (overlaps(this.cat)) {
      if (this.openKeydoor(obstruction)) return;
      this.popBubbleTrap();
      this.hearts = 0;
      this.tookDamage = true;
      this.cat.vx = 0; this.cat.vy = 0;
      this.boosted = false; this.target = null;
      this.state = 'lost';
    }

    this.robots = this.robots.filter(enemy => {
      if (enemy.type === 'robo-koshi' || isBossType(enemy.type)) return true;
      const parts = enemy.type === 'snake' ? this.snakeSegments(enemy) : [enemy];
      if (!parts.some(part => overlaps(part, part.radius + (part.index ? 5 : 0)))) return true;
      if (enemy.type === 'robo-love-bug') {
        const { gap, nx, ny } = obstructionSurface(enemy.x, enemy.y, obstruction);
        enemy.x += nx * (enemy.radius - gap + .01);
        enemy.y += ny * (enemy.radius - gap + .01);
        return true;
      }
      this.defeatEnemy(enemy, true, null,
        this.level.autoscroll && OBJECTS[obstruction.type].obstruction ? obstruction : null);
      return false;
    });
    if (this.level.autoscroll) for (const item of this.items) {
      if (item.keyDrop?.time === this.elapsed && overlaps(item)) {
        Object.assign(item, this.keyDropPosition(item.keyDrop.origin, item.keyDrop.obstruction));
      }
    }
    for (const field of ['food', 'items', 'weapons', 'healing', 'soccerBalls', 'bubbles', 'bumpers']) {
      this[field] = this[field].filter(item => item === obstruction || !overlaps(item));
    }
  }

  pickupClear(item) {
    const radius = item.radius ?? 14;
    return this.bumpers.every(bumper => Math.hypot(item.x - bumper.x, item.y - bumper.y) >= bumper.radius + radius - 1e-7)
      && this.obstructions.every(obstruction => obstructionSurface(item.x, item.y, obstruction).gap >= radius - 1e-7);
  }

  randomPickupClear(point) {
    return !this.terrains.some(terrain => (terrain.type === 'water' || terrain.type === 'lava') && terrainContains(terrain, point))
      && this.pickupClear(point);
  }

  keyDropPosition(origin, obstruction) {
    const radius = 14, bounds = this.bounds();
    const clear = point => point.x >= bounds.left && point.x <= bounds.right
      && point.y >= bounds.top && point.y <= bounds.bottom && this.pickupClear({ ...point, radius });
    const surface = obstructionSurface(origin.x, origin.y, obstruction);
    const distance = radius + .01 - surface.gap;
    const nearest = { x: origin.x + surface.nx * distance, y: origin.y + surface.ny * distance };
    if (clear(nearest)) return nearest;
    let best = null, bestDistance = Infinity;
    const consider = point => {
      const gap = Math.hypot(point.x - origin.x, point.y - origin.y);
      if (gap < bestDistance && clear(point)) { best = point; bestDistance = gap; }
    };
    const shape = OBJECTS[obstruction.type].obstruction;
    if (shape === 'circle') {
      for (let i = 0; i < 128; i++) {
        const angle = i * Math.PI * 2 / 128, reach = obstruction.radius + radius + .01;
        consider({ x: obstruction.x + Math.cos(angle) * reach, y: obstruction.y + Math.sin(angle) * reach });
      }
    } else {
      const angle = (obstruction.rotation ?? 0) * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
      const vertices = obstructionVertices(obstruction).map(([x, y]) =>
        ({ x: obstruction.x + x * cos - y * sin, y: obstruction.y + x * sin + y * cos }));
      for (const [i, start] of vertices.entries()) {
        const end = vertices[(i + 1) % vertices.length];
        const length = Math.hypot(end.x - start.x, end.y - start.y);
        const steps = Math.max(1, Math.ceil(length / 8));
        for (let step = 0; step <= steps; step++) {
          const x = start.x + (end.x - start.x) * step / steps;
          const y = start.y + (end.y - start.y) * step / steps;
          const normal = obstructionSurface(x, y, obstruction);
          consider({ x: x + normal.nx * (radius + .01), y: y + normal.ny * (radius + .01) });
        }
      }
    }
    return best ?? this.findRandomSpawnPoint(bounds, [], 0, clear);
  }

  clearBlockedPickups() {
    for (const item of this.items) {
      if (item.keyDrop && item.keyDrop.time < this.elapsed - 1e-9) delete item.keyDrop;
    }
    if (!this.bumpers.length && !this.obstructions.length) return;
    for (const field of ['food', 'items', 'weapons', 'healing']) {
      this[field] = this[field].filter(item => (field === 'food' && item.cookieAttracted) || this.pickupClear(item));
    }
    for (const pending of this.pendingSpawns.values()) {
      if (['food', 'item', 'weapon', 'heart'].includes(pending.kind)) {
        pending.items = pending.items.filter(item => this.pickupClear(item));
      }
    }
  }

  moveAroundObstructions(actor, old, singleSegment = false, obstructions = this.obstructions) {
    if (!obstructions.length) return;
    let x = old.x, y = old.y, dx = actor.x - x, dy = actor.y - y;
    // Scheduled obstructions may appear underneath an actor.
    for (let pass = 0; pass < 8; pass++) {
      let overlap = false;
      for (const obstruction of obstructions) {
        const { gap, nx, ny } = obstructionSurface(x, y, obstruction);
        const depth = actor.radius - gap;
        if (depth <= 1e-7) continue;
        x += nx * (depth + 1e-6); y += ny * (depth + 1e-6);
        overlap = true;
      }
      if (!overlap) break;
    }
    for (let pass = 0; pass < 8 && Math.hypot(dx, dy) > 1e-9; pass++) {
      let time = 1, hit = null;
      for (const obstruction of obstructions) {
        const contact = obstructionContact(x, y, dx, dy, actor.radius, obstruction);
        if (contact <= time) { time = contact; hit = obstruction; }
      }
      x += dx * time; y += dy * time;
      if (!hit || (singleSegment && time > 1e-5)) break;
      const { nx, ny } = obstructionSurface(x, y, hit);
      x += nx * 1e-6; y += ny * 1e-6;
      dx *= 1 - time; dy *= 1 - time;
      const incoming = Math.min(0, dx * nx + dy * ny);
      dx -= incoming * nx; dy -= incoming * ny;
    }
    actor.x = x; actor.y = y;
  }

  blockEnemyWithObstructions(enemy, old) {
    if (!this.obstructions.length) return;
    if (['wheel', 'snake', 'robo-cow'].includes(enemy.type)) {
      const bounds = this.bounds(), perimeter = 2 * (bounds.right - bounds.left + bounds.bottom - bounds.top);
      const segmentsAt = distance => {
        if (enemy.type === 'snake') return this.snakeSegmentsAtDistance(enemy, distance);
        const segment = { distance, radius: enemy.radius };
        this.placeWheel(segment);
        return [segment];
      };
      const clear = distance => segmentsAt(distance).every((segment, index) => this.obstructions.every(obstruction =>
        obstructionSurface(segment.x, segment.y, obstruction).gap >= segment.radius + (index ? 5 : 0) - 1e-7));
      if (!clear(old.distance)) {
        // Keep the entire robot on its route if a new solid appears underneath it.
        for (let offset = 8; offset <= perimeter / 2 + 8; offset += 8) for (const sign of [1, -1]) {
          if (!clear(old.distance + sign * offset)) continue;
          let low = offset - 8, high = offset;
          for (let iteration = 0; iteration < 16; iteration++) {
            const middle = (low + high) / 2;
            if (clear(old.distance + sign * middle)) high = middle; else low = middle;
          }
          if (enemy.type === 'snake') {
            this.updateSnakeTrail(enemy);
            this.translateSnakeTrail(enemy, old.distance + sign * high - enemy.distance);
          }
          else {
            enemy.distance = old.distance + sign * high;
            this.placeWheel(enemy);
          }
          return;
        }
        enemy.distance = old.distance;
        this.placeWheel(enemy);
        return;
      }
      const before = enemy.type === 'snake' ? old.segments ?? this.snakeSegments({ ...enemy, distance: old.distance }) : [{ ...old, radius: enemy.radius }];
      const after = enemy.type === 'snake' ? this.snakeSegments(enemy) : [enemy];
      let contact = 1;
      for (const [index, segment] of before.entries()) {
        for (const obstruction of this.obstructions) {
          const radius = segment.radius + (index ? 5 : 0);
          contact = Math.min(contact, obstructionContact(segment.x, segment.y,
            after[index].x - segment.x, after[index].y - segment.y, radius, obstruction));
        }
      }
      const travel = ((enemy.distance - old.distance + perimeter / 2) % perimeter + perimeter) % perimeter - perimeter / 2;
      enemy.distance = old.distance + travel * contact;
      this.placeWheel(enemy);
      const direction = enemy.afraid ? enemy.fleeDirection ?? 1
        : enemy.type === 'robo-cow' ? enemy.cowDirection : enemy.barrierDirection ?? 1;
      // Collision passes can revisit the same step after it has already reversed.
      if (contact < 1 - 1e-9 && Math.sign(travel) === direction) {
        if (enemy.type === 'robo-cow') enemy.cowDirection = -direction;
        else enemy.barrierDirection = -direction;
        enemy.fleeDirection = -direction;
      }
    } else if (enemy.type === 'robo-crab' && !enemy.afraid) {
      const dx = enemy.x - old.x, dy = enemy.y - old.y;
      this.moveAroundObstructions(enemy, old, true);
      if (Math.hypot(enemy.x - old.x - dx, enemy.y - old.y - dy) > 1e-7) {
        this.turnEnemyFromContact(enemy, -dx, -dy);
      }
    } else {
      this.moveAroundObstructions(enemy, old);
    }
  }

  goalEntry(ball, dx, dy, part, edge) {
    const vertical = edge === 'left' || edge === 'right';
    const outward = edge === 'left' || edge === 'top' ? -1 : 1;
    const position = vertical ? ball.x : ball.y, delta = vertical ? dx : dy;
    const face = vertical ? part.x + (outward < 0 ? part.w : 0) : part.y + (outward < 0 ? part.h : 0);
    if (delta * outward <= 1e-9 || (position - face) * outward > 1e-6) return Infinity;
    const time = (face - position) / delta;
    const along = vertical ? ball.y + dy * time : ball.x + dx * time;
    const start = vertical ? part.y : part.x, length = vertical ? part.h : part.w;
    return time >= -1e-9 && along >= start + ball.radius && along <= start + length - ball.radius
      ? Math.max(0, time) : Infinity;
  }

  updateSoccerBalls(dt, startX, startY, previousEnemies) {
    if (!this.soccerBalls.length || dt <= 0) return;
    const fences = this.barrierParts(), parts = this.brickParts();
    const bricks = [...parts.filter(part => this.bricks[part.id].kind !== 'goal'),
      ...goalTiles(parts.filter(part => this.bricks[part.id].kind === 'goal'))];
    const regions = brickRegions(this.bricks, this.width, this.height);
    const faces = { left: 0, right: this.width, top: 0, bottom: this.height };
    for (const part of parts) {
      const edge = regions.get(part.sourceId ?? part.afterId ?? part.id).edge;
      if (edge === 'left') faces.left = Math.max(faces.left, part.x + part.w);
      if (edge === 'right') faces.right = Math.min(faces.right, part.x);
      if (edge === 'top') faces.top = Math.max(faces.top, part.y + part.h);
      if (edge === 'bottom') faces.bottom = Math.min(faces.bottom, part.y);
    }
    const walls = [
      { edge: 'left', x: faces.left - 1, y: 0, w: 1, h: this.height },
      { edge: 'right', x: faces.right, y: 0, w: 1, h: this.height },
      { edge: 'top', x: 0, y: faces.top - 1, w: this.width, h: 1 },
      { edge: 'bottom', x: 0, y: faces.bottom, w: this.width, h: 1 },
    ];
    const goals = bricks.filter(part => this.bricks[part.id].kind === 'goal');
    const goalEdge = part => regions.get(part.sourceId ?? part.afterId ?? part.id).edge;
    const contain = (ball, restitution) => {
      const limits = { left: faces.left + ball.radius, right: faces.right - ball.radius,
        top: faces.top + ball.radius, bottom: faces.bottom - ball.radius };
      for (const part of goals) {
        const edge = goalEdge(part), vertical = edge === 'left' || edge === 'right';
        const along = vertical ? ball.y : ball.x, start = vertical ? part.y : part.x;
        const length = vertical ? part.h : part.w;
        if (along >= start + ball.radius && along <= start + length - ball.radius) limits[edge] = faces[edge];
      }
      if (ball.x < limits.left) { ball.x = limits.left; if (ball.vx < 0) ball.vx *= -restitution; }
      if (ball.x > limits.right) { ball.x = limits.right; if (ball.vx > 0) ball.vx *= -restitution; }
      if (ball.y < limits.top) { ball.y = limits.top; if (ball.vy < 0) ball.vy *= -restitution; }
      if (ball.y > limits.bottom) { ball.y = limits.bottom; if (ball.vy > 0) ball.vy *= -restitution; }
      return limits;
    };
    const actors = [{ ...this.cat, oldX: startX, oldY: startY, kick: true },
      ...this.robots.flatMap(enemy => {
        const old = previousEnemies.get(enemy);
        if (enemy.type !== 'snake') return [{ ...enemy, source: enemy,
          oldX: old?.x ?? enemy.x, oldY: old?.y ?? enemy.y }];
        const before = old?.segments ?? this.snakeSegments(enemy);
        return this.snakeSegments(enemy).map((segment, index) => ({
          ...segment, source: enemy, radius: segment.radius + (index ? 5 : 0), oldX: before[index].x, oldY: before[index].y,
        }));
      })];
    const removed = new Set(), detonations = [], teamScorings = [];
    const solids = ball => [
      ...this.obstructions.map(target => ({ kind: 'obstruction', target })),
      ...this.bumpers.map(target => ({ kind: 'bumper', target })),
      ...this.bubbles.map(target => ({ kind: 'bubble', target })),
      ...this.soccerBalls.filter(other => other !== ball && !removed.has(other)).map(target => ({ kind: 'ball', target })),
    ];
    const surface = (ball, { kind, target }) => {
      if (kind === 'obstruction') {
        const { gap, nx, ny } = obstructionSurface(ball.x, ball.y, target);
        return { gap: gap - ball.radius, normal: { x: nx, y: ny } };
      }
      const distance = Math.hypot(ball.x - target.x, ball.y - target.y);
      return { gap: distance - ball.radius - target.radius,
        normal: distance > 1e-9 ? { x: (ball.x - target.x) / distance, y: (ball.y - target.y) / distance } : { x: 1, y: 0 } };
    };
    const tickTime = this.tickStart?.time ?? this.elapsed - dt;
    const fuseEnds = new Map(), copiedAt = new Map();
    const fuseEnd = ball => fuseEnds.get(ball) ?? ball.fuse
      + (this.tickStart ? Math.max(tickTime, ball.bornAt) : tickTime);
    const snapshot = ball => ({ ...ball, fuseEnd: ball.fuse === undefined ? undefined : fuseEnd(ball) });
    const copyTraits = (ball, source, hitTime) => {
      const { type, radius, containsItem, yarnHits, yarnReadyAt, fuseEnd: end } = source;
      if (type !== ball.type) {
        const previous = ball.replicantTransition;
        const fromRadius = previous
          ? previous.fromRadius + (ball.radius - previous.fromRadius) * replicantTransitionProgress(previous, hitTime)
          : ball.radius;
        ball.replicantTransition = { fromType: ball.type, fromRadius, startedAt: hitTime };
      }
      Object.assign(ball, { type, radius });
      if (containsItem !== undefined) ball.containsItem = containsItem;
      if (yarnHits !== undefined) {
        Object.assign(ball, { yarnHits, yarnReadyAt });
        if (source.yarnTrail) ball.yarnTrail = [yarnTrailSample(ball)];
      }
      if (end !== undefined) {
        fuseEnds.set(ball, end);
        ball.fuse = Math.max(0, end - hitTime);
        ball.bornAt = hitTime;
      }
      copiedAt.set(ball, hitTime);
    };
    const wallBounce = ball => OBJECTS[ball.type].beanbag ? BEANBAG_WALL_RESTITUTION : 1;
    this.soccerBalls = this.soccerBalls.filter(ball => {
      if (removed.has(ball)) return false;
      if (ball.replicantTransition && replicantTransitionProgress(ball.replicantTransition, tickTime) === 1) {
        delete ball.replicantTransition;
      }
      if (OBJECTS[ball.type].chaosBall) limitSoccerSpeed(ball, 0, 0, 0);
      contain(ball, wallBounce(ball));
      // Growing fences move a ball clear before its next swept movement.
      this.clearBarrierOverlap(ball, fences);
      // Spawned or nudged balls never start a step inside an object or another ball.
      for (let pass = 0; pass < 4; pass++) {
        let overlap = false;
        for (const solid of solids(ball)) {
          const { gap, normal } = surface(ball, solid);
          if (gap >= -1e-7) continue;
          ball.x -= normal.x * (gap - .01); ball.y -= normal.y * (gap - .01);
          overlap = true;
        }
        if (!overlap) break;
      }
      contain(ball, wallBounce(ball));
      const copyTime = copiedAt.get(ball);
      if (ball.fuse !== undefined) fuseEnds.set(ball, fuseEnd(ball));
      let activeTime = ball.fuse === undefined ? dt : copyTime !== undefined
        ? Math.min(dt, fuseEnd(ball) - tickTime)
        : Math.min(dt, ball.fuse, this.tickStart ? Math.max(0, this.elapsed - ball.bornAt) : dt);
      let remaining = activeTime - (copyTime === undefined ? 0 : copyTime - tickTime);
      for (let bounce = 0; remaining > 1e-9 && bounce < 12; bounce++) {
        const { paint, beanbag, spikeBall, electroBall, eightBall, chaosBall, holdsItem, replicant } = OBJECTS[ball.type];
        const shattersOnContact = holdsItem && this.weapon && this.weapon.expires > this.elapsed + 1e-9;
        const friction = soccerFriction(ball), restitution = beanbag ? BEANBAG_RESTITUTION : 1;
        const wallRestitution = wallBounce(ball);
        const speed = Math.hypot(ball.vx, ball.vy);
        const movingTime = friction ? Math.min(remaining, speed / friction) : remaining;
        const travel = Math.max(0, speed * movingTime - friction * movingTime * movingTime / 2);
        const dx = speed ? ball.vx / speed * travel : 0, dy = speed ? ball.vy / speed * travel : 0;
        let contact = 1, obstacle = null, actorHit = null, objectHit = null, goal = false;
        const closedWalls = walls.filter(wall => !goals.some(part => goalEdge(part) === wall.edge
          && Number.isFinite(this.goalEntry(ball, dx, dy, part, wall.edge))));
        // Backstop walls can share a face with a brick; paint needs the actual contact.
        for (const part of paint ? [...closedWalls, ...bricks, ...fences] : [...bricks, ...fences, ...closedWalls]) {
          const edge = regions.get(part.sourceId ?? part.afterId ?? part.id)?.edge;
          const isGoal = this.bricks[part.id]?.kind === 'goal';
          const entry = isGoal ? this.goalEntry(ball, dx, dy, part, edge) : Infinity;
          if (Number.isFinite(entry) && entry > 1) continue;
          // An open mouth admits the ball's center instead of reflecting its outer edge.
          const time = Number.isFinite(entry) ? entry : brickContact(ball.x, ball.y, dx, dy, ball.radius, part);
          if (time <= contact) { contact = time; obstacle = part; actorHit = null; goal = Number.isFinite(entry); }
        }
        for (const solid of solids(ball)) {
          const { kind, target } = solid;
          const time = kind === 'obstruction' ? obstructionContact(ball.x, ball.y, dx, dy, ball.radius, target)
            : circleContact(ball.x - target.x, ball.y - target.y, dx, dy, ball.radius + target.radius);
          if (time < contact) { contact = time; objectHit = solid; obstacle = null; goal = false; }
        }
        const elapsed = activeTime - remaining;
        const canCatch = ITEMS[this.equippedItem]?.mittThrows && !this.mittBall;
        for (const actor of actors) {
          if (actor.type === 'robo-koshi' && !electroBall) continue;
          const avx = (actor.x - actor.oldX) / dt, avy = (actor.y - actor.oldY) / dt;
          const ax = actor.oldX + avx * elapsed, ay = actor.oldY + avy * elapsed;
          // Shrinkage alone must not turn a sustained push into a new kick.
          if (actor.kick && ball.yarnCatContact && Math.hypot(ball.x - ax, ball.y - ay) > ball.radius + actor.radius + 3) {
            ball.yarnCatContact = false;
          }
          const radius = ball.radius + actor.radius;
          // A released ball can hit Koshi again once it has cleared him.
          if (actor.kick && ball.mittReleased) {
            if (Math.hypot(ball.x - ax, ball.y - ay) <= radius) continue;
            delete ball.mittReleased;
          }
          const time = actor.kick && (canCatch || shattersOnContact) && Math.hypot(ball.x - ax, ball.y - ay) <= radius ? 0
            : circleContact(ball.x - ax, ball.y - ay, dx - avx * remaining, dy - avy * remaining, radius);
          if (time < contact) { contact = time; actorHit = { actor, ax, ay, avx, avy }; obstacle = null; objectHit = null; goal = false; }
        }
        ball.x += dx * contact; ball.y += dy * contact;
        ball.angle += travel * contact / ball.radius;
        if (travel * contact > 0) recordYarnTrail(ball);
        const spent = remaining * contact;
        const nextSpeed = Math.max(0, speed - friction * spent);
        if (speed) { ball.vx *= nextSpeed / speed; ball.vy *= nextSpeed / speed; }
        remaining -= spent;
        if (goal) {
          this.goals += 1 + (this.roguelike?.goalBonus ?? 0);
          this.openTriggeredObstructions('soccer');
          const team = this.bricks[obstacle.id].goalTeam;
          if (team) teamScorings.push({ team, time: activeTime - remaining });
          this.goalEffects.push({ x: ball.x, y: ball.y, age: 0, duration: .65 });
          if (eightBall) this.eightBallBeams.push({ x: ball.x, y: ball.y, age: 0, travel: EIGHT_BALL_BEAM_TRAVEL });
          removed.add(ball);
          return false;
        }
        if (!obstacle && !actorHit && !objectHit) break;
        const hitTime = tickTime + activeTime - remaining;
        let normal;
        if (objectHit) {
          const { kind, target } = objectHit;
          ({ normal } = surface(ball, objectHit));
          if (kind === 'ball') {
            const targetMinimum = OBJECTS[target.type].chaosBall ? Math.hypot(target.vx, target.vy) : 0;
            const incoming = (ball.vx - target.vx) * normal.x + (ball.vy - target.vy) * normal.y;
            if (incoming < 0) {
              const targetReplicant = OBJECTS[target.type].replicant;
              // Capture both sides before collision wear or either transformation changes the source.
              const targetTraits = replicant ? snapshot(target) : null;
              const ballTraits = targetReplicant ? snapshot(ball) : null;
              if (wearYarnBall(target, hitTime, this.yarnUnravels)) removed.add(target);
              if (wearYarnBall(ball, hitTime, this.yarnUnravels)) {
                if (ballTraits) copyTraits(target, ballTraits, hitTime);
                removed.add(ball);
                return false;
              }
              if (!removed.has(target)) {
                const mass = soccerMass(ball), targetMass = soccerMass(target);
                const bounceFactor = beanbag || OBJECTS[target.type].beanbag ? BEANBAG_RESTITUTION : .9;
                const impulse = -(1 + bounceFactor) * incoming / (1 / mass + 1 / targetMass);
                ball.vx += impulse / mass * normal.x; ball.vy += impulse / mass * normal.y;
                target.vx -= impulse / targetMass * normal.x; target.vy -= impulse / targetMass * normal.y;
              }
              if (ballTraits) {
                copyTraits(target, ballTraits, hitTime);
                contain(target, wallBounce(target));
              }
              if (targetTraits) {
                copyTraits(ball, targetTraits, hitTime);
                if (ball.fuse !== undefined) {
                  activeTime = Math.min(dt, fuseEnd(ball) - tickTime);
                  remaining = activeTime - (hitTime - tickTime);
                }
              }
              if (!removed.has(target) && (ballTraits || targetTraits)) {
                const overlap = Math.max(0, -surface(ball, objectHit).gap);
                ball.x += normal.x * overlap; ball.y += normal.y * overlap;
              }
              if (removed.has(target) && !targetTraits) continue;
            }
            limitSoccerSpeed(target, targetMinimum, -normal.x, -normal.y);
          } else {
            Object.assign(ball, reflectVelocity(ball.vx, ball.vy, normal, restitution));
            if (kind === 'bumper') {
              ball.vx *= OBJECTS[target.type].speedMultiplier; ball.vy *= OBJECTS[target.type].speedMultiplier;
              target.hitAt = this.elapsed;
              target.hitNormal = normal;
            }
          }
        } else if (actorHit) {
          const { actor, ax, ay, avx, avy } = actorHit;
          if (actor.kick && canCatch) {
            if (ball.fuse !== undefined) {
              ball.fuse = fuseEnd(ball) - (tickTime + dt);
              ball.bornAt = tickTime + dt;
            }
            if (ball.fuse !== undefined && ball.fuse <= 1e-9) detonations.push(ball);
            else {
              ball.mittCaughtAt = hitTime;
              this.mittBall = ball;
            }
            removed.add(ball);
            return false;
          }
          if (shattersOnContact && actor.kick) {
            this.shatterItemContainer(ball);
            removed.add(ball);
            return false;
          }
          const x = ax + avx * spent, y = ay + avy * spent;
          const distance = Math.hypot(ball.x - x, ball.y - y);
          const relativeSpeed = Math.hypot(avx - ball.vx, avy - ball.vy);
          normal = distance > 1e-9 ? { x: (ball.x - x) / distance, y: (ball.y - y) / distance }
            : relativeSpeed > 1e-9 ? { x: (avx - ball.vx) / relativeSpeed, y: (avy - ball.vy) / relativeSpeed }
              : { x: 1, y: 0 };
          const incoming = (ball.vx - avx) * normal.x + (ball.vy - avy) * normal.y;
          if (incoming < 0) {
            if (actor.kick && spikeBall && !this.roguelike?.spikeImmunity) this.takeDamage();
            if (electroBall && actor.source) {
              actor.source.shockedUntil = hitTime + SOCCER_SHOCK_DURATION;
              if (actor.source === this.catLadyLaserOwner) this.endCatLadyLaser();
            }
            if (actor.kick && ball.yarnHits !== undefined && !ball.yarnCatContact) {
              if (wearYarnBall(ball, hitTime, this.yarnUnravels)) {
                removed.add(ball);
                return false;
              }
              ball.yarnCatContact = true;
            }
            if (actor.type === 'striker' && !actor.asleep && !actor.afraid && !this.enemyShocked(actor.source)) {
              actor.source.strikerState = 'hit-pause';
              actor.source.strikerTimer = 1.2;
              actor.source.strikerBall = null;
              actor.source.strikerSpeed = 0;
            }
            const bounceFactor = beanbag ? restitution : actor.kick ? .5 : .8;
            ball.vx -= (1 + bounceFactor) * incoming * normal.x;
            ball.vy -= (1 + bounceFactor) * incoming * normal.y;
            if (actor.kick) {
              const limits = contain(ball, wallRestitution);
              const nx = limits.left > faces.left && ball.x - limits.left <= actor.radius ? 1
                : limits.right < faces.right && limits.right - ball.x <= actor.radius ? -1 : 0;
              const ny = limits.top > faces.top && ball.y - limits.top <= actor.radius ? 1
                : limits.bottom < faces.bottom && limits.bottom - ball.y <= actor.radius ? -1 : 0;
              // Koshi's larger radius cannot get behind a ball wedged between two walls.
              if (nx && ny) {
                ball.vx = nx * Math.abs(ball.vx); ball.vy = ny * Math.abs(ball.vy);
                normal = { x: nx * Math.abs(normal.x), y: ny * Math.abs(normal.y) };
              }
            }
          }
          const overlap = Math.max(0, ball.radius + actor.radius - distance);
          ball.x += normal.x * overlap; ball.y += normal.y * overlap;
        } else {
          normal = brickNormal(ball.x, ball.y, obstacle);
          if (!normal) break;
          if (paint && !obstacle.barrier && obstacle.id !== undefined && ball.vx * normal.x + ball.vy * normal.y < 0) {
            this.repaintBrick(obstacle.id, paint, ball, { color: paint.color });
          }
          Object.assign(ball, reflectVelocity(ball.vx, ball.vy, normal, obstacle.barrier ? restitution : wallRestitution));
        }
        if (chaosBall || actorHit || objectHit) limitSoccerSpeed(ball, chaosBall ? nextSpeed : 0, normal.x, normal.y);
        ball.x += normal.x * .01; ball.y += normal.y * .01;
        contain(ball, wallBounce(ball));
      }
      contain(ball, wallBounce(ball));
      if (ball.fuse !== undefined && !copiedAt.has(ball)) {
        ball.fuse -= activeTime;
        if (ball.fuse <= 1e-9) {
          removed.add(ball);
          detonations.push(ball);
          return false;
        }
      }
      return true;
    });
    for (const ball of copiedAt.keys()) {
      if (removed.has(ball) || ball.fuse === undefined) continue;
      ball.fuse = fuseEnd(ball) - (tickTime + dt);
      if (ball.fuse <= 1e-9) {
        removed.add(ball);
        detonations.push(ball);
      }
    }
    if (removed.size) this.soccerBalls = this.soccerBalls.filter(ball => !removed.has(ball));
    for (const { team } of teamScorings.sort((a, b) => a.time - b.time)) {
      if (team === 'koshi') this.teamEnemyGoals++;
      else {
        this.teamKoshiGoals++;
        if (this.teamKoshiGoals > this.teamEnemyGoals) this.teamRaceWins.add(this.teamKoshiGoals);
      }
      if (this.level.teamGoalsGoal && !this.teamRaceWinner) {
        if (this.teamKoshiGoals >= this.level.teamGoalsGoal) this.teamRaceWinner = 'koshi';
        else if (this.teamEnemyGoals >= this.level.teamGoalsGoal) this.teamRaceWinner = 'enemy';
      }
    }
    for (const ball of detonations) this.detonateSoccerBall(ball);
  }

  detonateSoccerBall(ball) {
    const radius = TURRET_BLAST_RADIUS * ball.radius / 16;
    this.turretEffects.push({ type: 'fireball', x: ball.x, y: ball.y, age: 0, radius });
    if (Math.hypot(this.cat.x - ball.x, this.cat.y - ball.y) <= radius + this.cat.radius) this.takeDamage();
    for (const enemy of [...this.robots]) {
      if (Math.hypot(enemy.x - ball.x, enemy.y - ball.y) > radius + enemy.radius) continue;
      if (enemy.type === 'tom-frog') this.hitFrog(enemy, this.cat.x, this.cat.y, true);
      else if (isBossType(enemy.type)) this.hitBoss(enemy, true);
      else this.damageRangedEnemy(enemy, true);
    }
  }

  updateSoccerEffects(seconds) {
    for (const field of ['goalEffects', 'yarnUnravels', 'mittDrops']) {
      this[field] = this[field].filter(effect => {
        effect.age += seconds;
        return effect.age < effect.duration - 1e-9;
      });
    }
    this.eightBallBeams = this.eightBallBeams.filter(beam => {
      const previous = beam.age;
      beam.age += seconds;
      if (previous < beam.travel - 1e-9 && beam.age >= beam.travel - 1e-9
        && (this.state === 'playing' || this.state === 'won') && this.hearts > 0) {
        this.hearts--;
        this.tookDamage = true;
        if (this.state === 'playing') {
          this.popBubbleTrap();
          this.invulnerableUntil = Math.max(this.invulnerableUntil, this.elapsed + DAMAGE_DURATION);
        }
      }
      return beam.age < beam.travel + .18;
    });
  }

  enemyShocked(enemy) {
    return enemy.shockedUntil > this.elapsed + 1e-9;
  }

  spawnEnemies(event) {
    const enemies = this.takeSpawn(event, entry => this.createEnemies(entry));
    for (const enemy of enemies) {
      const perimeterDistance = enemy.distance;
      this.ensureEnemySpawnClear(enemy);
      if (enemy.type === 'robo-cow' && enemy.distance !== perimeterDistance) this.initializeRoboCow(enemy);
      const spawn = this.tickStart ?? { time: this.elapsed, x: this.cat.x, y: this.cat.y };
      this.initializeRoboKoshi(enemy, spawn.time, spawn);
    }
    this.robots.push(...enemies);
  }

  enemySpawnClear(enemy) {
    const parts = enemy.type === 'snake' ? this.snakeSegments(enemy) : [enemy];
    return parts.every(part => Math.hypot(part.x - this.cat.x, part.y - this.cat.y)
      > this.cat.radius + part.radius + (part.index ? 5 : 0));
  }

  ensureEnemySpawnClear(enemy) {
    if (this.enemySpawnClear(enemy)) return;
    if (isOctopusType(enemy.type)) {
      for (let attempt = 0; attempt < 64; attempt++) {
        const point = this.randomWaterPoint();
        if (point && this.enemySpawnClear({ ...enemy, ...point })) {
          Object.assign(enemy, point);
          enemy.octopusHome = { ...point };
          return;
        }
      }
      // Underwater spawns stay harmless, so a crowded pool may keep the placement.
      return;
    }
    if (this.level.autoscroll) {
      Object.assign(enemy, this.customEventPoints({ kind: 'enemy', type: enemy.type, random: true, time: this.elapsed })[0]);
      if (['wheel', 'snake', 'robo-cow'].includes(enemy.type)) {
        enemy.distance = this.perimeterPosition(enemy);
        this.placeWheel(enemy);
      }
      if (enemy.type === 'goalie') enemy.goaliePushPriority = enemy.y;
      return;
    }
    if (!['wheel', 'snake', 'robo-cow'].includes(enemy.type)) {
      Object.assign(enemy, this.randomPoint(point => this.enemySpawnClear({ ...enemy, ...point })));
      if (enemy.type === 'goalie') enemy.goaliePushPriority = enemy.y;
      return;
    }
    const b = this.bounds(), perimeter = 2 * (b.right - b.left + b.bottom - b.top);
    for (let attempt = 0; attempt < 128; attempt++) {
      enemy.distance = (attempt < 64 ? this.random() : (attempt - 64) / 64) * perimeter;
      this.placeWheel(enemy);
      if (this.enemySpawnClear(enemy)) return;
    }
    throw new RangeError('No safe perimeter enemy spawn location is available.');
  }

  createEnemies([time, type, count, shield, options]) {
    const items = [];
    const b = this.bounds(), w = b.right - b.left, h = b.bottom - b.top;
    for (let i = 0; i < count; i++) {
      if (isOctopusType(type) && !this.waterTerrains().length) continue;
      const carriedItems = i === 0 && options ? carriedItemTypes(options)
        .filter(item => !this.catBlockCollected || item !== 'cat-block') : [];
      const carriedItem = options?.carriesItem && carriedItems.includes(options.carriesItem)
        ? options.carriesItem : carriedItems.length === 1 ? carriedItems[0] : null;
      const point = this.level.autoscroll
        ? this.customEventPoints({ kind: 'enemy', type, random: true, time })[0] : this.randomPoint();
      const enemy = { ...point, type, radius: type === 'robo-cow' ? 26 : 19,
        ...(carriedItem ? { carriesItem: carriedItem } : {}),
        carriesCatBlock: carriedItems.includes('cat-block'),
        ...(carriedItems.includes('key') ? { carriesKey: true } : {}),
        phase: this.random() * Math.PI * 2, age: 0, touching: false, distance: this.random() * 2 * (w + h) };
      this.initializeShield(enemy, shield);
      if (type === 'ram') this.initializeRam(enemy);
      if (type === 'bucket') this.initializeBucket(enemy);
      if (type === 'jackolantern') this.initializeJackolantern(enemy);
      if (type === 'goalie') this.initializeGoalie(enemy);
      if (type === 'striker') this.initializeStriker(enemy);
      if (type === 'robo-crab') this.initializeRoboCrab(enemy,
        this.campaignEventAppearance({ type, crabDirection: options?.crabDirection }).crabDirection);
      if (isOctopusType(type)) this.initializeOctopus(enemy);
      if (['wheel', 'snake', 'robo-cow'].includes(type)) {
        if (this.level.autoscroll) enemy.distance = this.perimeterPosition(point);
        this.placeWheel(enemy);
      }
      this.ensureEnemySpawnClear(enemy);
      if (type === 'robo-cow') this.initializeRoboCow(enemy);
      if (type === 'robo-unicorn') this.initializeRoboUnicorn(enemy);
      if (type === 'robo-trash-bin') this.initializeTrashBin(enemy);
      if (type === 'robo-moon') this.initializeRoboMoon(enemy);
      if (type === 'robo-sharpshooter') this.initializeSharpshooter(enemy);
      if (type === 'robo-cat-lady') this.initializeCatLady(enemy);
      this.initializeRoboKoshi(enemy, this.elapsed, this.cat);
      if (isBossType(type)) {
        if (type === 'tom-frog') this.initializeFrog(enemy);
        else this.initializeBoss(enemy);
        if (this.level.autoscroll) Object.assign(enemy, point);
      }
      items.push(enemy);
    }
    return items;
  }

  initializeBoss(enemy) {
    const bounds = this.bounds();
    Object.assign(enemy, {
      x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2,
      radius: 48, name: CHARACTERS.boss, health: 6, maxHealth: 6,
      shield: null, state: 'rest', stateTime: 0, angle: 0,
      cyclesRemaining: 1 + Math.floor(this.random() * 4),
      attack: null, target: null, shots: 0,
    });
    this.boss = enemy;
  }

  initializeFrog(enemy) {
    Object.assign(enemy, {
      radius: 48, name: CHARACTERS['tom-frog'], health: 6, maxHealth: 6,
      shield: null, state: 'rest', stateTime: 0, fliesEaten: 0, tongue: null, attacksSinceTongue: 0,
      nextFlyAt: this.elapsed + 5 + this.random() * 10,
      nextSwordAt: this.elapsed + 10 + this.random() * 10,
    });
    this.boss = enemy;
  }

  startFrogAttack(enemy) {
    enemy.stateTime = 0; enemy.walking = false; enemy.walkTarget = null;
    // The tongue is how Tom eats flies, so he only uses it while one is on the board.
    const attacks = this.frogFlies.length ? ['jump-up', 'tongue-blink', 'slime-charge'] : ['jump-up', 'slime-charge'];
    enemy.state = this.frogFlies.length && enemy.attacksSinceTongue >= 3
      ? 'tongue-blink' : attacks[Math.floor(this.random() * attacks.length)];
    enemy.attacksSinceTongue = enemy.state === 'tongue-blink' ? 0 : Math.min(3, enemy.attacksSinceTongue + 1);
    if (enemy.state === 'jump-up') enemy.jumpOrigin = { x: enemy.x, y: enemy.y };
  }

  updateFrogFlies(enemy, dt, startX, startY) {
    if (this.elapsed >= enemy.nextFlyAt) {
      if (this.frogFlies.length + this.frogPendingFlies.length + (enemy.tongue?.caught.length ?? 0) < 3) {
        // Leave at least one body width of open space between Tom's body and a new fly.
        const farFromTom = point => Math.hypot(point.x - enemy.x, point.y - enemy.y) >= enemy.radius * 3 + 13;
        let point;
        try {
          point = this.randomPoint(point => Math.hypot(point.x - this.cat.x, point.y - this.cat.y) > 90
            && farFromTom(point) && this.pickupClear(point));
        } catch {
          point = this.randomPoint(farFromTom);
        }
        this.frogPendingFlies.push({ ...point, time: this.elapsed + 1, carriesHeart: this.random() < 1 / 5 });
      }
      enemy.nextFlyAt = this.elapsed + 5 + this.random() * 10;
    }
    this.frogPendingFlies = this.frogPendingFlies.filter(({ x, y, time, carriesHeart }) => {
      if (time > this.elapsed + 1e-9) return true;
      this.frogFlies.push({ x, y, radius: 13, age: 0, phase: this.random() * Math.PI * 2, carriesHeart });
      return false;
    });
    if (this.weapons.filter(item => item.frogSupply).length + (this.weapon ? 1 : 0) >= 3) {
      enemy.nextSwordAt = null;
    } else {
      if (enemy.nextSwordAt === null) enemy.nextSwordAt = this.elapsed + 10 + this.random() * 10;
      if (this.elapsed >= enemy.nextSwordAt) {
        const sword = this.createCollectible(this.elapsed, 'bronze', null);
        if (sword) this.weapons.push({ ...sword, frogSupply: true });
        enemy.nextSwordAt = null;
      }
    }
    const bounds = this.bounds();
    const parts = this.brickParts(), clearance = this.cat.radius * 4;
    this.frogFlies = this.frogFlies.filter(fly => {
      const oldX = fly.x, oldY = fly.y;
      fly.age += dt;
      fly.phase += Math.sin(fly.age * 1.3 + fly.phase) * dt * .7;
      let awayX = 0, awayY = 0;
      for (const part of parts) {
        const body = part.collisionBody ?? part;
        const dx = fly.x - Math.max(body.x, Math.min(body.x + body.w, fly.x));
        const dy = fly.y - Math.max(body.y, Math.min(body.y + body.h, fly.y));
        const distance = Math.hypot(dx, dy);
        if (distance >= clearance + fly.radius) continue;
        const weight = 1 - Math.max(0, distance - fly.radius) / clearance;
        const normal = distance ? { x: dx / distance, y: dy / distance }
          : [{ gap: fly.x - body.x, x: -1, y: 0 }, { gap: body.x + body.w - fly.x, x: 1, y: 0 },
            { gap: fly.y - body.y, x: 0, y: -1 }, { gap: body.y + body.h - fly.y, x: 0, y: 1 }]
            .sort((a, b) => a.gap - b.gap)[0];
        awayX += normal.x * weight; awayY += normal.y * weight;
      }
      if (Math.hypot(awayX, awayY) > 1e-9) fly.phase = Math.atan2(awayY, awayX);
      fly.x += Math.cos(fly.phase) * 32 * dt;
      fly.y += Math.sin(fly.phase) * 32 * dt;
      if (fly.x < bounds.left || fly.x > bounds.right) fly.phase = Math.PI - fly.phase;
      if (fly.y < bounds.top || fly.y > bounds.bottom) fly.phase = -fly.phase;
      fly.x = Math.max(bounds.left, Math.min(bounds.right, fly.x));
      fly.y = Math.max(bounds.top, Math.min(bounds.bottom, fly.y));
      const distance = distanceToSegment(0, 0, oldX - startX, oldY - startY,
        fly.x - this.cat.x, fly.y - this.cat.y);
      if (!this.activeTurret && (this.boosted || this.weapon && !WEAPONS[this.weapon.type].ropeDart)
        && distance <= this.cat.radius + fly.radius + 18) {
        if (!this.boosted) {
          this.weaponAttacks.push({ x: fly.x, y: fly.y, type: this.weapon.type, age: 0 });
          if (!WEAPONS[this.weapon.type].seconds && --this.weapon.uses === 0) this.dropWeapon(true);
        }
        if (fly.carriesHeart) this.healing.push({ x: fly.x, y: fly.y });
        return false;
      }
      if (distance <= this.cat.radius + fly.radius) this.takeDamage();
      return true;
    });
  }

  shootFrogTongue(enemy) {
    const x = enemy.x, y = enemy.y + 12;
    const angle = Math.atan2(this.cat.y - y, this.cat.x - x);
    const reach = Math.hypot(this.width, this.height) * 2;
    let contact = 1;
    for (const part of this.brickParts()) {
      contact = Math.min(contact, brickContact(x, y, Math.cos(angle) * reach, Math.sin(angle) * reach, 5, part));
    }
    enemy.tongue = { x, y, angle, length: 0, limit: reach * contact,
      brickHit: contact < 1, swept: 0, caught: [], hitCat: false };
    enemy.state = 'tongue-extend'; enemy.stateTime = 0;
  }

  updateFrogTongue(enemy, dt, startX, startY) {
    const tongue = enemy.tongue;
    const oldLength = tongue.length, oldAngle = tongue.angle, state = enemy.state;
    if (state === 'tongue-extend') tongue.length = Math.min(tongue.limit, tongue.length + 1100 * dt);
    if (state === 'tongue-swing') {
      const step = Math.min(Math.PI / 2 - tongue.swept, dt * 1.8);
      tongue.angle += tongue.direction * step; tongue.swept += step;
    }
    if (state === 'tongue-retract') tongue.length = Math.max(0, tongue.length - 1300 * dt);
    // Sample the swept shaft, not just its tip, so flies and Koshi cannot slip through a swing.
    const steps = Math.max(1, Math.ceil(Math.abs(tongue.angle - oldAngle) * Math.max(oldLength, tongue.length) / 6),
      Math.ceil(Math.abs(tongue.length - oldLength) / 10));
    for (let i = 1; i <= steps; i++) {
      const fraction = i / steps;
      const angle = oldAngle + (tongue.angle - oldAngle) * fraction;
      const length = oldLength + (tongue.length - oldLength) * fraction;
      const x = tongue.x + Math.cos(angle) * length, y = tongue.y + Math.sin(angle) * length;
      this.frogFlies = this.frogFlies.filter(fly => {
        if (distanceToSegment(fly.x, fly.y, tongue.x, tongue.y, x, y) > fly.radius + 5) return true;
        const along = Math.max(0, Math.min(length,
          (fly.x - tongue.x) * Math.cos(angle) + (fly.y - tongue.y) * Math.sin(angle)));
        tongue.caught.push({ ...fly, along });
        enemy.state = 'tongue-retract';
        return false;
      });
      const catX = startX + (this.cat.x - startX) * fraction;
      const catY = startY + (this.cat.y - startY) * fraction;
      if (!tongue.hitCat && distanceToSegment(catX, catY, tongue.x, tongue.y, x, y) <= this.cat.radius + 5) {
        tongue.hitCat = true;
        this.takeDamage();
        this.frogEffects.push({ type: 'saliva', x: catX, y: catY, age: 0, duration: .7 });
        if (state === 'tongue-extend') {
          enemy.state = 'tongue-retract';
          tongue.length = Math.min(length, Math.hypot(catX - tongue.x, catY - tongue.y));
          break;
        }
      }
    }
    if (enemy.state === 'tongue-extend' && tongue.length >= tongue.limit) {
      if (tongue.brickHit) { enemy.state = 'tongue-hold'; enemy.stateTime = 0; }
      else enemy.state = 'tongue-retract';
    } else if (state === 'tongue-hold' && enemy.state === 'tongue-hold' && enemy.stateTime >= 1 - 1e-9) {
      const target = Math.atan2(this.cat.y - tongue.y, this.cat.x - tongue.x);
      tongue.direction = Math.atan2(Math.sin(target - tongue.angle), Math.cos(target - tongue.angle)) < 0 ? -1 : 1;
      enemy.state = 'tongue-swing';
    } else if (enemy.state === 'tongue-swing' && tongue.swept >= Math.PI / 2 - 1e-9) {
      enemy.state = 'tongue-retract';
    } else if (state === 'tongue-retract' && tongue.length === 0) {
      enemy.fliesEaten += tongue.caught.length;
      enemy.state = tongue.caught.length ? 'lick' : 'rest';
      enemy.stateTime = 0; enemy.tongue = null;
    }
  }

  shootFrogSlime(enemy) {
    const parts = this.brickParts();
    const x = enemy.x, y = enemy.y + 12;
    const candidates = parts.filter(part => !['cinder', 'goal'].includes(this.bricks[part.id].kind)
      && this.brickVisible(this.bricks[part.id]))
      .filter(target => {
        const dx = target.x + target.w / 2 - x, dy = target.y + target.h / 2 - y;
        const contact = brickContact(x, y, dx, dy, 10, target);
        return parts.every(part => part.id === target.id || brickContact(x, y, dx, dy, 10, part) >= contact);
      });
    if (!candidates.length) return;
    const target = candidates[Math.floor(this.random() * candidates.length)];
    const angle = Math.atan2(target.y + target.h / 2 - y, target.x + target.w / 2 - x);
    this.bossProjectiles.push({ type: 'frog-slime', x, y,
      vx: Math.cos(angle) * 380, vy: Math.sin(angle) * 380, radius: 10, angle,
      color: ['red', 'green', 'blue'][Math.floor(this.random() * 3)], targetId: target.id });
  }

  updateFrog(enemy, dt, startX = this.cat.x, startY = this.cat.y) {
    this.updateFrogFlies(enemy, dt, startX, startY);
    enemy.stateTime += dt;
    enemy.asleep = enemy.state === 'sleep';
    enemy.afraid = false;
    if (enemy.state === 'rest') {
      this.walkFrog(enemy, dt);
      if (enemy.stateTime >= 2 - 1e-9) this.startFrogAttack(enemy);
    } else if (enemy.state === 'jump-up' && enemy.stateTime >= .45) {
      enemy.state = 'jump-track'; enemy.stateTime = 0;
      enemy.shadow = { x: this.cat.x, y: this.cat.y };
    } else if (enemy.state === 'jump-track') {
      enemy.shadow = { x: this.cat.x, y: this.cat.y };
      if (enemy.stateTime >= 2 - 1e-9) { enemy.state = 'jump-fall'; enemy.stateTime = 0; }
    } else if (enemy.state === 'jump-fall' && enemy.stateTime >= .325 - 1e-9) {
      enemy.x = enemy.shadow.x; enemy.y = enemy.shadow.y; enemy.shadow = null;
      enemy.state = 'slam'; enemy.stateTime = 0;
      this.frogEffects.push({ type: 'smoke', x: enemy.x, y: enemy.y, age: 0, duration: .85 });
      if (Math.hypot(this.cat.x - enemy.x, this.cat.y - enemy.y) <= this.cat.radius + enemy.radius) this.takeDamage();
    } else if (enemy.state === 'slam' && enemy.stateTime >= .65) {
      enemy.state = 'rest'; enemy.stateTime = 0;
    } else if (enemy.state === 'tongue-blink' && enemy.stateTime >= 1 - 1e-9) this.shootFrogTongue(enemy);
    else if (enemy.tongue) this.updateFrogTongue(enemy, dt, startX, startY);
    else if (enemy.state === 'slime-charge' && enemy.stateTime >= .8) {
      this.shootFrogSlime(enemy);
      enemy.state = 'rest'; enemy.stateTime = 0;
    } else if (enemy.state === 'lick' && enemy.stateTime >= .65) {
      enemy.state = enemy.fliesEaten > 0 ? 'sleep' : 'rest';
      enemy.stateTime = 0;
    } else if (enemy.state === 'hurt') {
      if (enemy.bounceTarget) {
        const progress = Math.min(1, enemy.stateTime / .55);
        enemy.x = enemy.bounceOrigin.x + (enemy.bounceTarget.x - enemy.bounceOrigin.x) * progress;
        enemy.y = enemy.bounceOrigin.y + (enemy.bounceTarget.y - enemy.bounceOrigin.y) * progress;
      }
      if (enemy.stateTime >= .9) {
        enemy.fliesEaten = 0; enemy.asleep = false;
        enemy.state = 'rest'; enemy.stateTime = 0; enemy.bounceTarget = null;
      }
    } else if (enemy.state === 'sleep' && enemy.stateTime >= 8 - 1e-9) {
      enemy.fliesEaten = 0; enemy.asleep = false;
      enemy.state = 'rest'; enemy.stateTime = 0;
    }
    enemy.asleep = enemy.state === 'sleep';
    if (enemy.state !== 'rest') enemy.walking = false;
  }

  walkFrog(enemy, dt) {
    enemy.walking = false;
    const bounds = this.bounds(), margin = 30;
    const area = { left: bounds.left + margin, right: bounds.right - margin,
      top: bounds.top + margin, bottom: bounds.bottom - margin };
    if (area.left > area.right || area.top > area.bottom) return;
    if (!enemy.walkTarget) {
      enemy.walkTarget = { x: area.left + this.random() * (area.right - area.left),
        y: area.top + this.random() * (area.bottom - area.top) };
    }
    const dx = enemy.walkTarget.x - enemy.x, dy = enemy.walkTarget.y - enemy.y, distance = Math.hypot(dx, dy);
    const step = Math.min(distance, 32 * dt);
    if (distance < 1) { enemy.walkTarget = null; return; }
    const x = enemy.x + dx / distance * step, y = enemy.y + dy / distance * step;
    // Tom only strolls through open floor; he never walks into Koshi or through bricks.
    const blocked = Math.hypot(this.cat.x - x, this.cat.y - y) <= this.cat.radius + enemy.radius + 6
      || this.brickParts().some(part => Math.hypot(x - Math.max(part.x, Math.min(part.x + part.w, x)),
        y - Math.max(part.y, Math.min(part.y + part.h, y))) < enemy.radius * .75);
    if (blocked) { enemy.walkTarget = null; return; }
    enemy.x = x; enemy.y = y;
    enemy.walkDistance = (enemy.walkDistance ?? 0) + step;
    enemy.walking = step > 0;
  }

  hitFrog(enemy, startX = this.cat.x, startY = this.cat.y, explosion = false) {
    if ((!explosion && (enemy.state !== 'sleep' || !this.weapon || !Object.hasOwn(SWORDS, this.weapon.type)))
      || this.enemyDamageProgress(enemy) !== null) return false;
    if (!explosion) {
      this.weaponAttacks.push({ x: enemy.x, y: enemy.y, type: this.weapon.type, age: 0 });
      if (--this.weapon.uses === 0) this.dropWeapon(true);
    }
    enemy.health--; enemy.fliesEaten = 0; enemy.asleep = false;
    enemy.invulnerableUntil = this.elapsed + DAMAGE_DURATION * 2;
    enemy.state = 'hurt'; enemy.stateTime = 0;
    if (enemy.health === 0) this.finishBossBattle(enemy);
    else {
      const camera = this.camera(), radius = enemy.radius;
      // Include the artwork's wide hind legs and the height of the bounce.
      const area = { left: camera.x + 75, right: camera.x + camera.width - 75,
        top: camera.y + 72, bottom: camera.y + camera.height - 54 };
      const origin = { x: enemy.x, y: enemy.y }, cat = this.cat;
      const clearance = radius + cat.radius + 12, travel = clearance * 2;
      const moveX = cat.x - startX, moveY = cat.y - startY;
      const vx = moveX || moveY ? moveX : cat.vx, vy = moveX || moveY ? moveY : cat.vy;
      const moving = Math.hypot(vx, vy) > 1e-9;
      const awayX = moving ? -vx : origin.x - cat.x, awayY = moving ? -vy : origin.y - cat.y;
      const angle = moving ? Math.atan2(awayY, awayX) + (this.random() - .5) * Math.PI * .8
        : this.random() * Math.PI * 2;
      const candidates = [];
      for (let i = 0; i < 64; i++) {
        const direction = angle + i * Math.PI / 32;
        const x = Math.max(area.left, Math.min(area.right, origin.x + Math.cos(direction) * travel));
        const y = Math.max(area.top, Math.min(area.bottom, origin.y + Math.sin(direction) * travel));
        candidates.push({ x, y });
      }
      const corners = [
        { x: area.left, y: area.top }, { x: area.right, y: area.top },
        { x: area.left, y: area.bottom }, { x: area.right, y: area.bottom },
      ].sort((a, b) => Math.min(Math.hypot(b.x - origin.x, b.y - origin.y), Math.hypot(b.x - cat.x, b.y - cat.y))
        - Math.min(Math.hypot(a.x - origin.x, a.y - origin.y), Math.hypot(a.x - cat.x, a.y - cat.y)));
      candidates.push(...corners);
      const safe = point => Math.hypot(point.x - origin.x, point.y - origin.y) >= clearance
        && Math.hypot(point.x - cat.x, point.y - cat.y) >= clearance;
      const away = point => {
        const dot = (point.x - origin.x) * awayX + (point.y - origin.y) * awayY;
        return moving ? dot > 1e-9 : dot >= 0;
      };
      // Screen bounds and separation take priority if there is no room to bounce opposite Koshi.
      const target = candidates.find(point => safe(point) && away(point)) ?? candidates.find(safe) ?? corners[0];
      enemy.bounceOrigin = origin; enemy.bounceTarget = target;
    }
    return true;
  }

  finishBossBattle(enemy) {
    this.bossDefeated = true;
    this.bossProjectiles = []; this.frogFlies = []; this.frogPendingFlies = []; this.frogEffects = [];
    enemy.tongue = null; enemy.shadow = null;
    this.cat.vx = 0; this.cat.vy = 0; this.boosted = false; this.target = null;
    this.defeatEnemy(enemy);
  }

  bossBrickTarget(destructive = false) {
    const parts = this.brickParts().filter(part => this.bricks[part.id].kind !== 'cinder'
      && (!destructive || (!this.bricks[part.id].boost && this.bricks[part.id].kind !== 'goal')));
    if (!parts.length) return null;
    const part = parts[Math.floor(this.random() * parts.length)];
    return { id: part.id };
  }

  startBossAttack(enemy) {
    enemy.attack = 1 + Math.floor(this.random() * 3);
    enemy.direction = this.random() < .5 ? -1 : 1;
    enemy.stateTime = 0; enemy.shots = 0;
    if (enemy.attack === 1) enemy.state = 'spin-up';
    else if (enemy.attack === 2) {
      enemy.target = null;
      enemy.phase = this.random() * Math.PI * 2;
      enemy.state = 'bounce';
    } else {
      enemy.target = this.bossBrickTarget();
      enemy.state = 'burn-charge';
    }
  }

  finishBossAttack(enemy) {
    enemy.cyclesRemaining--;
    enemy.target = null;
    enemy.state = 'return';
    enemy.stateTime = 0;
  }

  shootBossToast(enemy, angle, burnt = false, blue = false) {
    const speed = burnt || blue ? 330 : 210;
    this.bossProjectiles.push({ x: enemy.x + Math.cos(angle) * 38, y: enemy.y + Math.sin(angle) * 38,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius: 12,
      burnt, blue, targetId: burnt || blue ? enemy.target?.id : null, angle });
  }

  updateBoss(enemy, dt) {
    enemy.stateTime += dt;
    const move = (target, speed) => {
      const dx = target.x - enemy.x, dy = target.y - enemy.y, distance = Math.hypot(dx, dy);
      const travel = Math.min(distance, speed * dt);
      if (distance > 1e-9) { enemy.x += dx / distance * travel; enemy.y += dy / distance * travel; }
      return distance <= travel + 1e-9;
    };
    if (enemy.state === 'rest' && enemy.stateTime >= .8) this.startBossAttack(enemy);
    else if (enemy.state === 'spin-up' || enemy.state === 'spin') {
      enemy.angle += enemy.direction * dt * (enemy.state === 'spin' ? 7 : 3);
      if (enemy.state === 'spin-up' && enemy.stateTime >= 1) {
        enemy.state = 'spin'; enemy.stateTime = 0;
      } else if (enemy.state === 'spin') {
        while (enemy.shots < 16 && enemy.stateTime >= enemy.shots * .18) {
          this.shootBossToast(enemy, enemy.angle + (enemy.shots % 2 ? Math.PI : 0));
          enemy.shots++;
        }
        if (enemy.stateTime >= 3) this.finishBossAttack(enemy);
      }
    } else if (enemy.state === 'bounce') {
      const movement = Math.min(dt, Math.max(0, 4 - (enemy.stateTime - dt)));
      this.moveBall(enemy, movement, [...this.brickParts(), ...this.barrierParts()], 520);
      if (enemy.stateTime >= 4) this.finishBossAttack(enemy);
    } else if (enemy.state === 'burn-charge' && enemy.stateTime >= 1.3) {
      while (enemy.shots < 2 && enemy.stateTime >= 1.3 + enemy.shots * .35) {
        const burnt = enemy.shots === 1;
        if (burnt || !enemy.target || this.bricks[enemy.target.id].kind === 'cinder') {
          enemy.target = this.bossBrickTarget(burnt);
        }
        if (enemy.target) {
          const part = this.brickParts().find(part => part.id === enemy.target.id);
          if (part) this.shootBossToast(enemy, Math.atan2(part.y + part.h / 2 - enemy.y, part.x + part.w / 2 - enemy.x), burnt, !burnt);
        }
        enemy.shots++;
      }
      if (enemy.shots === 2) this.finishBossAttack(enemy);
    } else if (enemy.state === 'return') {
      const b = this.bounds();
      if (move({ x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 }, 230)) {
        enemy.angle = 0; enemy.stateTime = 0;
        enemy.state = enemy.cyclesRemaining <= 0 ? 'dizzy' : 'rest';
      }
    } else if ((enemy.state === 'dizzy' && enemy.stateTime >= 5) || (enemy.state === 'hurt' && enemy.stateTime >= .9)) {
      enemy.cyclesRemaining = 1 + Math.floor(this.random() * 4);
      enemy.state = 'rest'; enemy.stateTime = 0;
    }
  }

  updateBossProjectiles(dt, startX, startY) {
    const parts = this.brickParts();
    this.bossProjectiles = this.bossProjectiles.filter(toast => {
      const oldX = toast.x, oldY = toast.y, dx = toast.vx * dt, dy = toast.vy * dt;
      let contact = Infinity, hitId = null;
      if (toast.burnt || toast.blue || toast.type === 'frog-slime') {
        for (const part of parts.filter(part => toast.blue || toast.type === 'frog-slime' || part.id === toast.targetId)) {
          const time = brickContact(oldX, oldY, dx, dy, toast.radius, part);
          if (time < contact) { contact = time; hitId = part.id; }
        }
      }
      const travel = Math.min(1, contact);
      toast.x += dx * travel; toast.y += dy * travel;
      if (toast.type !== 'frog-slime' && distanceToSegment(0, 0, oldX - startX, oldY - startY,
        toast.x - this.cat.x, toast.y - this.cat.y) <= toast.radius + this.cat.radius) this.takeDamage();
      if (contact <= 1) {
        const brick = this.bricks[hitId];
        if (toast.type === 'frog-slime') {
          if (!['cinder', 'goal'].includes(brick.kind)) this.slimeBrick(brick, toast.color);
          const speed = Math.hypot(toast.vx, toast.vy);
          this.paintEffects.push({ color: SLIMES[toast.color].color, scale: .45, age: 0, duration: .8,
            x: toast.x, y: toast.y, nx: -toast.vx / speed, ny: -toast.vy / speed,
            members: parts.filter(part => part.id === hitId).map(part => ({ ...part })) });
        } else if (toast.blue) {
          if (brick.kind !== 'cinder') {
            for (const member of this.bricks) {
              if (member.id !== brick.id && member.absorbedBy !== brick.id) continue;
              member.kind = 'slow'; member.readyAt = 0;
            }
            this.brickRevision++;
          }
        } else if (!brick.boost) this.convertBrickToCinder(brick, parts);
        return false;
      }
      return toast.x >= -20 && toast.x <= this.width + 20 && toast.y >= -20 && toast.y <= this.height + 20;
    });
  }

  hitBoss(enemy, explosion = false) {
    if ((!explosion && (!this.boosted || enemy.state !== 'dizzy')) || this.enemyDamageProgress(enemy) !== null) return false;
    enemy.health--;
    enemy.invulnerableUntil = this.elapsed + DAMAGE_DURATION;
    enemy.state = 'hurt'; enemy.stateTime = 0;
    if (enemy.health === 0) this.finishBossBattle(enemy);
    return true;
  }

  initializeRoboKoshi(enemy, time, point) {
    if (enemy.type !== 'robo-koshi') return;
    enemy.roboSpawnTime = time;
    enemy.roboOrigin = { x: point.x, y: point.y };
    enemy.roboPhase = 'waiting';
    enemy.roboDelay = null;
    enemy.roboPathTarget = null;
  }

  catPositionAt(time) {
    const history = this.catHistory;
    if (time <= history[0].time) return history[0];
    for (let i = 1; i < history.length; i++) {
      const after = history[i];
      if (time > after.time) continue;
      const before = history[i - 1], span = after.time - before.time;
      const progress = span ? (time - before.time) / span : 1;
      return {
        x: before.x + (after.x - before.x) * progress,
        y: before.y + (after.y - before.y) * progress,
      };
    }
    return history[history.length - 1];
  }

  recordCatPosition() {
    const latest = this.catHistory[this.catHistory.length - 1];
    if (latest.time === this.elapsed) Object.assign(latest, { x: this.cat.x, y: this.cat.y });
    else this.catHistory.push({ time: this.elapsed, x: this.cat.x, y: this.cat.y });
    const needed = this.robots.filter(enemy => enemy.type === 'robo-koshi').map(enemy =>
      enemy.roboPhase === 'following' ? this.elapsed - enemy.roboDelay : enemy.roboSpawnTime);
    const cutoff = needed.length ? Math.min(...needed) : this.elapsed - 10;
    while (this.catHistory.length > 2 && this.catHistory[1].time < cutoff) this.catHistory.shift();
  }

  moveRoboKoshi(enemy, dt) {
    const now = this.elapsed, stepStart = now - dt, waitUntil = enemy.roboSpawnTime + 1;
    if (now < waitUntil - 1e-9) return;
    const movementStart = Math.max(stepStart, waitUntil);
    const movementTime = Math.max(0, now - movementStart);
    if (enemy.roboPhase !== 'following') {
      const dx = enemy.roboOrigin.x - enemy.x, dy = enemy.roboOrigin.y - enemy.y;
      const distance = Math.hypot(dx, dy), travel = SPEED * movementTime;
      if (distance > travel + 1e-9) {
        if (distance) {
          enemy.x += dx / distance * travel;
          enemy.y += dy / distance * travel;
        }
        enemy.roboPhase = 'approaching';
        return;
      }
      enemy.x = enemy.roboOrigin.x;
      enemy.y = enemy.roboOrigin.y;
      enemy.roboPhase = 'following';
      enemy.roboDelay = movementStart + (distance ? distance / SPEED : 0) - enemy.roboSpawnTime;
    }
    const target = this.catPositionAt(now - enemy.roboDelay);
    enemy.x = target.x;
    enemy.y = target.y;
    enemy.roboPathTarget = { x: target.x, y: target.y };
  }

  initializeShield(enemy, shield) {
    enemy.shield = shield ?? null;
    enemy.defeatPoints = shield ? SHIELDS[shield].hits : 1;
    enemy.invulnerableUntil = 0;
  }

  goalieArea(enemy) {
    const regions = brickRegions(this.bricks, this.width, this.height);
    const goals = goalTiles(this.brickParts().filter(part =>
      this.bricks[part.id].kind === 'goal' && this.bricks[part.id].goalTeam !== 'koshi'));
    const areas = goals.map(part => {
      const edge = regions.get(part.sourceId ?? part.afterId ?? part.id).edge;
      const vertical = edge === 'left' || edge === 'right';
      const inward = edge === 'left' || edge === 'top' ? 1 : -1;
      const face = vertical ? part.x + (inward > 0 ? part.w : 0) : part.y + (inward > 0 ? part.h : 0);
      const start = vertical ? part.y : part.x, length = vertical ? part.h : part.w;
      const margin = Math.min(enemy.radius, length / 2);
      return { id: part.id, vertical, inward, face, normal: face + inward * (enemy.radius + 3),
        start: start + margin, end: start + length - margin };
    });
    const distance = area => {
      const along = Math.max(area.start, Math.min(area.end, area.vertical ? enemy.y : enemy.x));
      return Math.hypot(enemy.x - (area.vertical ? area.normal : along),
        enemy.y - (area.vertical ? along : area.normal));
    };
    return areas.find(area => area.id === enemy.goalId)
      ?? areas.reduce((best, area) => !best || distance(area) < distance(best) ? area : best, null);
  }

  placeGoalie(enemy, area, along) {
    along = Math.max(area.start, Math.min(area.end, along));
    enemy.goalId = area.id;
    enemy.x = area.vertical ? area.normal : along;
    enemy.y = area.vertical ? along : area.normal;
  }

  initializeGoalie(enemy) {
    enemy.radius = 23;
    enemy.goaliePushPriority = enemy.y;
  }

  moveGoalie(enemy, dt) {
    const area = this.goalieArea(enemy);
    if (!area) return;
    const along = area.vertical ? enemy.y : enemy.x;
    let target = (area.start + area.end) / 2, earliest = Infinity;
    let nearbyTarget = target, nearest = 240;
    for (const ball of this.soccerBalls) {
      const ballAlong = area.vertical ? ball.y : ball.x;
      const ballNormal = area.vertical ? ball.x : ball.y;
      const friction = soccerFriction(ball);
      const distance = Math.hypot(ballNormal - area.normal,
        ballAlong - Math.max(area.start, Math.min(area.end, ballAlong)));
      if (distance < nearest && (ballNormal - area.face) * area.inward >= 0) {
        const speed = Math.hypot(ball.vx, ball.vy);
        const lookahead = friction ? Math.min(.6, speed / friction) : .6;
        const travelTime = speed ? lookahead - friction * lookahead * lookahead / (2 * speed) : 0;
        nearbyTarget = ballAlong + (area.vertical ? ball.vy : ball.vx) * travelTime;
        nearest = distance;
      }
      const velocity = area.vertical ? ball.vx : ball.vy;
      if (velocity * area.inward >= -1e-9) continue;
      const normal = area.vertical ? ball.x : ball.y;
      const time = (area.normal - normal) / velocity;
      const stoppingTime = friction ? Math.hypot(ball.vx, ball.vy) / friction : Infinity;
      const intercept = (area.vertical ? ball.y : ball.x) + (area.vertical ? ball.vy : ball.vx) * time;
      if (time < 0 || time > stoppingTime / 2 || time >= earliest
        || intercept < area.start - enemy.radius || intercept > area.end + enemy.radius) continue;
      target = Math.max(area.start, Math.min(area.end, intercept));
      earliest = time;
    }
    if (earliest === Infinity && nearest < 240) target = nearbyTarget;
    if (enemy.afraid) {
      const catAlong = area.vertical ? this.cat.y : this.cat.x;
      target = catAlong <= along ? area.end : area.start;
    }
    const sway = Math.min(5, (area.end - area.start) / 2);
    target = Math.max(area.start + sway, Math.min(area.end - sway, target))
      + Math.sin((enemy.age + dt) * 3) * sway;
    const speed = enemy.afraid ? FEAR_SPEED : GOALIE_SPEED;
    const targetX = area.vertical ? area.normal : target;
    const targetY = area.vertical ? target : area.normal;
    const dx = targetX - enemy.x, dy = targetY - enemy.y;
    const distance = Math.hypot(dx, dy);
    const step = distance ? Math.min(1, speed * dt / distance) : 0;
    enemy.goalId = area.id;
    enemy.x += dx * step;
    enemy.y += dy * step;
  }

  strikerGoals() {
    return goalTiles(this.brickParts().filter(part =>
      this.bricks[part.id].kind === 'goal' && this.bricks[part.id].goalTeam === 'koshi'));
  }

  initializeStriker(enemy) {
    enemy.radius = 23;
    enemy.strikerState = 'pause';
    enemy.strikerTimer = .6;
    enemy.strikerSpeed = 0;
    enemy.strikerBall = null;
  }

  moveStriker(enemy, dt, goals) {
    if (enemy.strikerState === 'hit-pause') {
      enemy.strikerTimer -= dt;
      if (enemy.strikerTimer <= 1e-9) {
        enemy.strikerState = 'wander';
        enemy.strikerTimer = 5;
      }
      return;
    }
    if (enemy.strikerState === 'wander' || !this.soccerBalls.length) {
      if (enemy.strikerState === 'wander') {
        enemy.strikerTimer -= dt;
        if (enemy.strikerTimer <= 1e-9) {
          enemy.strikerState = this.soccerBalls.length ? 'position' : 'pause';
          enemy.strikerTimer = this.soccerBalls.length ? 8 : .6;
        }
      } else {
        enemy.strikerState = 'pause';
        enemy.strikerTimer = .6;
        enemy.strikerBall = null;
      }
      enemy.phase += Math.sin(enemy.age * 1.7 + enemy.phase) * dt;
      const bounds = this.bounds();
      enemy.x += Math.cos(enemy.phase) * 75 * dt;
      enemy.y += Math.sin(enemy.phase) * 75 * dt;
      if (enemy.x < bounds.left || enemy.x > bounds.right) enemy.phase = Math.PI - enemy.phase;
      if (enemy.y < bounds.top || enemy.y > bounds.bottom) enemy.phase = -enemy.phase;
      enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
      enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
      return;
    }
    if (enemy.strikerState === 'pause') {
      enemy.strikerTimer -= dt;
      if (enemy.strikerTimer > 0) return;
      enemy.strikerState = 'position';
      enemy.strikerTimer = 8;
    } else {
      enemy.strikerTimer -= dt;
      if (enemy.strikerTimer <= 0) {
        enemy.strikerState = 'pause';
        enemy.strikerTimer = .6;
        enemy.strikerBall = null;
        return;
      }
    }
    if (!this.soccerBalls.includes(enemy.strikerBall)) {
      enemy.strikerBall = this.soccerBalls.reduce((best, ball) =>
        !best || Math.hypot(ball.x - enemy.x, ball.y - enemy.y) < Math.hypot(best.x - enemy.x, best.y - enemy.y) ? ball : best, null);
      enemy.strikerState = 'position';
    }
    const ball = enemy.strikerBall;
    const goal = goals.reduce((best, part) => {
      const distance = Math.hypot(part.x + part.w / 2 - ball.x, part.y + part.h / 2 - ball.y);
      return !best || distance < best.distance ? { part, distance } : best;
    }, null).part;
    const dx = goal.x + goal.w / 2 - ball.x, dy = goal.y + goal.h / 2 - ball.y;
    const length = Math.hypot(dx, dy) || 1, nx = dx / length, ny = dy / length;
    const clearance = enemy.radius + ball.radius;
    const bounds = this.bounds();
    let targetX = ball.x - nx * (clearance + 45), targetY = ball.y - ny * (clearance + 45);
    targetX = Math.max(bounds.left, Math.min(bounds.right, targetX));
    targetY = Math.max(bounds.top, Math.min(bounds.bottom, targetY));
    if (enemy.strikerState === 'position') {
      const gap = Math.hypot(targetX - enemy.x, targetY - enemy.y);
      if (gap < 5) {
        enemy.strikerState = 'charge';
        enemy.strikerSpeed = 80;
        enemy.strikerTimer = 3;
      } else if (distanceToSegment(ball.x, ball.y, enemy.x, enemy.y, targetX, targetY) < clearance + 8) {
        // Go around the ball rather than pushing it away from the goal while lining up.
        const angle = Math.atan2(enemy.y - ball.y, enemy.x - ball.x);
        const desired = Math.atan2(targetY - ball.y, targetX - ball.x);
        const turn = Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle));
        const next = angle + Math.sign(turn || 1) * .5;
        const radius = Math.max(clearance + 16, Math.hypot(enemy.x - ball.x, enemy.y - ball.y));
        targetX = ball.x + Math.cos(next) * radius;
        targetY = ball.y + Math.sin(next) * radius;
      }
    }
    if (enemy.strikerState === 'charge') {
      enemy.strikerSpeed = Math.min(230, enemy.strikerSpeed + 300 * dt);
      targetX = ball.x;
      targetY = ball.y;
    }
    const mx = targetX - enemy.x, my = targetY - enemy.y, distance = Math.hypot(mx, my);
    const step = distance ? Math.min(distance, (enemy.strikerState === 'charge' ? enemy.strikerSpeed : 105) * dt) / distance : 0;
    enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x + mx * step));
    enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y + my * step));
  }

  defeatEnemy(enemy, awardPoints = true, cause = null, dropObstruction = null) {
    if (enemy.type === 'robo-love-bug' && cause !== 'isolation' && cause !== 'explosion') return;
    if (isBossType(enemy.type) && enemy.health > 0) return;
    if (enemy === this.catLadyLaserOwner) this.endCatLadyLaser();
    if (enemy.type === 'robo-trash-bin') this.releaseTrashBinTarget(enemy);
    if (enemy.type === 'robo-moon') {
      enemy.moonGlow = 0;
      if (enemy.moonTide) {
        enemy.moonTide.state = 'retreat';
        enemy.moonTide.owner = null;
        enemy.moonTide = null;
      }
    }
    if (awardPoints) {
      this.enemies += enemy.defeatPoints ?? 1;
      this.openTriggeredObstructions('enemy');
      this.catBlockProgress.defeated[enemy.type] = (this.catBlockProgress.defeated[enemy.type] ?? 0) + 1;
    }
    for (const type of carriedItemTypes(enemy)) {
      if (type === 'cat-block' && this.catBlockCollected) continue;
      const item = this.createCollectible(this.elapsed, type, null, { x: enemy.x, y: enemy.y });
      if (type === 'cat-block') item.source = 'enemy';
      if (type === 'treasure-chest') item.keysRequired = 1;
      if (type === 'key' && dropObstruction) {
        const origin = { x: enemy.x, y: enemy.y };
        Object.assign(item, this.keyDropPosition(origin, dropObstruction));
        item.keyDrop = { time: this.elapsed, origin, obstruction: dropObstruction };
      }
      if (this.pickupClear(item)) (Object.hasOwn(WEAPONS, type) ? this.weapons : this.items).push(item);
    }
    enemy.carriesItem = null;
    enemy.carriesKey = false;
    enemy.carriesCatBlock = false;
    this.enemyDeaths.push({ ...enemy, ...(enemy.type === 'snake' ? { segments: this.snakeSegments(enemy) } : {}),
      ...(enemy.type === 'robo-trash-bin' ? { trashPieces: Array.from({ length: 7 }, () => ({
        angle: this.random() * Math.PI * 2, speed: 20 + this.random() * 35,
        size: 3 + this.random() * 4, shape: Math.floor(this.random() * 3),
      })) } : {}),
      bombs: enemy.bombs?.map(bomb => ({ ...bomb })) ?? [], deathProgress: 0 });
    if (enemy.type === 'robo-snail') this.freezeBrickCooldowns();
    this.checkCatBlockAchievement();
  }

  freezeBrickCooldowns() {
    const freezeUntil = Math.max(this.elapsed, this.snailCooldownFreezeUntil) + 20;
    for (const brick of this.bricks) {
      if (brick.readyAt > this.elapsed + 1e-9) brick.readyAt += 20;
    }
    this.snailCooldownFreezeUntil = freezeUntil;
    this.snailStreamStart = this.elapsed;
    this.snailStreamUntil = freezeUntil;
    this.snailStreamAge = 0;
  }

  enemyDamageProgress(enemy) {
    return enemy.invulnerableUntil > this.elapsed + 1e-9
      ? 1 - (enemy.invulnerableUntil - this.elapsed) / (DAMAGE_DURATION * (enemy.type === 'tom-frog' ? 2 : 1)) : null;
  }

  initializeRoboMoon(enemy) {
    enemy.moonState = 'wander';
    enemy.moonTime = 0;
    enemy.moonFullness = 0;
    enemy.moonGlow = 0;
    enemy.moonTide = null;
  }

  createMoonTide(enemy) {
    const depths = { left: 0, right: 0, top: 0, bottom: 0 };
    const regions = brickRegions(this.bricks, this.width, this.height);
    for (const part of this.brickParts()) {
      const edge = regions.get(part.sourceId ?? part.id)?.edge;
      const depth = edge === 'left' ? part.x + part.w : edge === 'right' ? this.width - part.x
        : edge === 'top' ? part.y + part.h : this.height - part.y;
      if (edge) depths[edge] = Math.max(depths[edge], depth);
    }
    for (const edge of Object.keys(depths)) depths[edge] += 12;
    const tide = { owner: enemy, depths, progress: 0, state: 'rise', time: 0 };
    this.moonTides.push(tide);
    return tide;
  }

  moonWaterRects(tide, progress = tide.progress) {
    if (progress <= 0) return [];
    const { left, right, top, bottom } = tide.depths;
    const t = top * progress, b = bottom * progress, l = left * progress, r = right * progress;
    return [
      { x: 0, y: 0, w: this.width, h: t },
      { x: 0, y: this.height - b, w: this.width, h: b },
      { x: 0, y: t, w: l, h: this.height - t - b },
      { x: this.width - r, y: t, w: r, h: this.height - t - b },
    ];
  }

  updateMoonTides(seconds, startX, startY) {
    this.moonTides = this.moonTides.filter(tide => {
      const owner = tide.owner;
      if (owner?.afraid || owner && this.maskActive) {
        tide.state = 'retreat';
        owner.moonGlow = 0;
      }
      const previous = tide.progress;
      let remaining = owner && this.enemiesSleepUntil > this.elapsed + 1e-9 ? 0 : seconds;
      while (remaining > 1e-9) {
        if (tide.state === 'rise') {
          const step = Math.min(remaining, (1 - tide.progress) * 2);
          tide.progress = Math.min(1, tide.progress + step / 2);
          remaining -= step;
          if (tide.progress >= 1 - 1e-9) {
            tide.progress = 1;
            tide.state = 'hold';
          }
        } else if (tide.state === 'hold') {
          const step = Math.min(remaining, 1 - tide.time);
          tide.time += step;
          remaining -= step;
          if (tide.time >= 1 - 1e-9) {
            tide.state = 'retreat';
            if (owner) owner.moonGlow = 0;
          }
        } else {
          tide.progress = Math.max(0, tide.progress - remaining / 1.5);
          remaining = 0;
        }
      }
      // Sweep Koshi against the largest occupied band this step, including a receding tide.
      for (const rect of this.moonWaterRects(tide, Math.max(previous, tide.progress))) {
        if (circleTouchesBrick(startX, startY, this.cat.radius, rect)
          || circleTouchesBrick(this.cat.x, this.cat.y, this.cat.radius, rect)
          || brickContact(startX, startY, this.cat.x - startX, this.cat.y - startY, this.cat.radius, rect) <= 1) {
          this.takeDamage();
          break;
        }
      }
      if (tide.state !== 'retreat' || tide.progress > 0) return true;
      if (owner) {
        owner.moonTide = null;
        owner.moonState = 'wane';
        owner.moonTime = 0;
      }
      return false;
    });
  }

  updateRoboMoon(enemy, seconds, bounds) {
    if (enemy.moonState === 'tide') return;
    enemy.moonTime += seconds;
    enemy.resting = enemy.moonState !== 'wander';
    if (enemy.moonState === 'wander') {
      enemy.phase += Math.sin(enemy.age * 1.3 + enemy.phase) * seconds * .7;
      enemy.x += Math.cos(enemy.phase) * 65 * seconds;
      enemy.y += Math.sin(enemy.phase) * 65 * seconds;
      if (enemy.x < bounds.left || enemy.x > bounds.right) enemy.phase = Math.PI - enemy.phase;
      if (enemy.y < bounds.top || enemy.y > bounds.bottom) enemy.phase = -enemy.phase;
      enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
      enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
      if (enemy.moonTime >= 4) {
        enemy.moonState = 'wax';
        enemy.moonTime = 0;
        enemy.resting = true;
      }
    } else {
      const fraction = Math.min(1, enemy.moonTime / .8);
      const smooth = fraction * fraction * (3 - 2 * fraction);
      enemy.moonFullness = enemy.moonState === 'wax' ? smooth : 1 - smooth;
      enemy.moonGlow = enemy.moonState === 'wax' ? smooth : 0;
      if (fraction < 1) return;
      enemy.moonTime = 0;
      if (enemy.moonState === 'wax') {
        enemy.moonState = 'tide';
        enemy.moonTide = this.createMoonTide(enemy);
      } else {
        enemy.moonState = 'wander';
        enemy.resting = false;
      }
    }
  }

  initializeRam(enemy) {
    enemy.state = 'wander';
    enemy.stateTime = 0;
    enemy.wanderDuration = 2.5 + this.random() * 1.5;
    enemy.turnTime = .6 + this.random() * 1.4;
    enemy.angle = this.random() * Math.PI * 2;
    enemy.facingAngle = enemy.angle - Math.PI / 2;
    enemy.speed = 520;
  }

  nextBucketShot() {
    return Math.max(.25, -2 * Math.log(1 - Math.min(this.random(), 1 - Number.EPSILON)));
  }

  initializeJackolantern(enemy) {
    enemy.stompTimer = 4;
    enemy.stompAge = null;
    enemy.waves = [];
  }

  updateJackolantern(enemy, seconds, parts, startX, startY) {
    this.updateJackolanternWaves(enemy, seconds, parts, startX, startY);
    if (enemy.afraid) return;
    if (enemy.stompAge !== null) {
      enemy.stompAge += seconds;
      if (enemy.stompAge >= .35) enemy.stompAge = null;
    }
    const movingTime = Math.min(seconds, Math.max(0, enemy.stompTimer - .5));
    if (movingTime > 0) {
      enemy.phase += Math.sin(enemy.age * 1.7 + enemy.phase) * movingTime;
      const bounds = this.bounds();
      enemy.x += Math.cos(enemy.phase) * 32 * movingTime;
      enemy.y += Math.sin(enemy.phase) * 32 * movingTime;
      if (enemy.x < bounds.left || enemy.x > bounds.right) enemy.phase = Math.PI - enemy.phase;
      if (enemy.y < bounds.top || enemy.y > bounds.bottom) enemy.phase = -enemy.phase;
      enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
      enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
    }
    enemy.stompTimer -= seconds;
  }

  updateJackolanternWaves(enemy, seconds, parts, startX, startY) {
    enemy.waves = enemy.waves.filter(wave => {
      const previousRadius = wave.radius;
      wave.radius += 120 * seconds;
      blockFireWave(wave, parts, previousRadius, [...this.obstructions, ...this.bumpers]);
      if (!enemy.afraid && fireTouchesCat(wave, previousRadius, this.cat, startX, startY)) this.takeDamage();
      return wave.radius <= Math.hypot(this.width, this.height)
        && wave.blocked.some((_, side) => fireIntervals(wave, side).length);
    });
  }

  releaseJackolanternStomp(enemy, parts) {
    if (enemy.asleep || enemy.afraid || enemy.stompTimer > 1e-9) return;
    const wave = { x: enemy.x, y: enemy.y, radius: 0, blocked: [[], [], [], []] };
    blockFireWave(wave, parts, 0, [...this.obstructions, ...this.bumpers]);
    enemy.waves.push(wave);
    enemy.stompTimer += 4;
    enemy.stompAge = 0;
  }

  fireWaveSegments(wave) {
    return wave.blocked.flatMap((_, side) => fireIntervals(wave, side).map(([left, right]) => ({
      from: firePoint(wave, side, wave.radius, left), to: firePoint(wave, side, wave.radius, right),
    })));
  }

  initializeSharpshooter(enemy) {
    enemy.sharpshooterState = 'wander';
    enemy.sharpshooterTime = 0;
    enemy.sharpshooterShots = 0;
    enemy.phase = Math.atan2(enemy.y - this.cat.y, enemy.x - this.cat.x) + (this.random() - .5) * 1.2;
    if (enemy.bowX === undefined) enemy.bowX = (this.cat.x < enemy.x ? -1 : 1) * SHARPSHOOTER_BOW.x;
    enemy.aimAngle = this.sharpshooterAim(enemy);
  }

  sharpshooterAim(enemy) {
    return Math.atan2(this.cat.y - enemy.y - SHARPSHOOTER_BOW.y, this.cat.x - enemy.x - enemy.bowX);
  }

  updateSharpshooter(enemy, seconds) {
    let remaining = seconds;
    while (remaining > 1e-9) {
      const duration = enemy.sharpshooterState === 'wander' ? 2 : enemy.sharpshooterState === 'pause' ? .5
        : enemy.sharpshooterState === 'glimmer' ? 1 : .3;
      const step = Math.min(remaining, duration - enemy.sharpshooterTime);
      if (enemy.sharpshooterState === 'wander') {
        const bounds = this.bounds();
        enemy.x += Math.cos(enemy.phase) * 65 * step;
        enemy.y += Math.sin(enemy.phase) * 65 * step;
        if (enemy.x < bounds.left || enemy.x > bounds.right) enemy.phase = Math.PI - enemy.phase;
        if (enemy.y < bounds.top || enemy.y > bounds.bottom) enemy.phase = -enemy.phase;
        enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
        enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
      }
      const direction = enemy.sharpshooterState === 'wander' ? Math.cos(enemy.aimAngle) : this.cat.x - enemy.x;
      const targetX = direction < -1e-9 ? -SHARPSHOOTER_BOW.x : direction > 1e-9 ? SHARPSHOOTER_BOW.x : enemy.bowX;
      enemy.bowX += Math.max(-144 * step, Math.min(144 * step, targetX - enemy.bowX));
      if (enemy.sharpshooterState !== 'wander') enemy.aimAngle = this.sharpshooterAim(enemy);
      enemy.sharpshooterTime += step;
      remaining -= step;
      if (enemy.sharpshooterTime < duration - 1e-9) break;
      enemy.sharpshooterTime = 0;
      if (enemy.sharpshooterState === 'wander') enemy.sharpshooterState = 'pause';
      else if (enemy.sharpshooterState === 'pause') enemy.sharpshooterState = 'glimmer';
      else {
        const angle = this.sharpshooterAim(enemy) + (this.random() - .5) * .16;
        const launchX = enemy.x + enemy.bowX, launchY = enemy.y + SHARPSHOOTER_BOW.y;
        const offset = SHARPSHOOTER_BOW.arrowTip - SHARPSHOOTER_BOW.projectileTip;
        enemy.aimAngle = angle;
        this.sharpshooterArrows.push({ x: launchX + Math.cos(angle) * offset, y: launchY + Math.sin(angle) * offset,
          launchX, launchY, vx: Math.cos(angle) * 260,
          vy: Math.sin(angle) * 260, angle, radius: 3, stepRemaining: remaining });
        enemy.sharpshooterShots++;
        if (enemy.sharpshooterShots === 3) {
          this.initializeSharpshooter(enemy);
          enemy.aimAngle = angle;
        }
        else enemy.sharpshooterState = 'shoot';
      }
    }
  }

  initializeOctopus(enemy) {
    if (!this.inWater(enemy)) {
      const point = this.randomWaterPoint();
      if (point) Object.assign(enemy, point);
    }
    enemy.octopusHome = { x: enemy.x, y: enemy.y };
    enemy.octopusState = 'swim';
    enemy.octopusTime = 0;
    enemy.octopusSwimDuration = 2.5 + this.random() * 2.5;
    enemy.aimAngle = Math.atan2(this.cat.y - enemy.y, this.cat.x - enemy.x);
  }

  waterTerrains() {
    return this.terrains.filter(terrain => terrain.type === 'water');
  }

  inWater(point) {
    return this.terrains.some(terrain => terrain.type === 'water' && terrainContains(terrain, point));
  }

  randomWaterPoint() {
    const waters = this.waterTerrains();
    if (!waters.length) return null;
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const terrain of waters) for (const node of terrain.path.nodes) {
      left = Math.min(left, node.x); right = Math.max(right, node.x);
      top = Math.min(top, node.y); bottom = Math.max(bottom, node.y);
    }
    for (let attempt = 0; attempt < 256; attempt++) {
      const point = { x: left + this.random() * (right - left), y: top + this.random() * (bottom - top) };
      if (this.inWater(point)) return point;
    }
    const nodes = waters[0].path.nodes;
    return { x: nodes.reduce((sum, node) => sum + node.x, 0) / nodes.length,
      y: nodes.reduce((sum, node) => sum + node.y, 0) / nodes.length };
  }

  octopusSubmerged(enemy) {
    return isOctopusType(enemy.type) && enemy.octopusState === 'swim';
  }

  octopusWaterClearance(terrain, point) {
    if (!terrainContains(terrain, point)) return { distance: -Infinity, tangent: 0 };
    const nodes = terrain.path.nodes;
    let distance = Infinity, tangent = 0;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i], b = nodes[(i + 1) % nodes.length];
      const gap = distanceToSegment(point.x, point.y, a.x, a.y, b.x, b.y);
      if (gap < distance) {
        distance = gap;
        tangent = Math.atan2(b.y - a.y, b.x - a.x);
      }
    }
    return { distance, tangent };
  }

  octopusSwimPathClear(terrain, start, end) {
    const dx = end.x - start.x, dy = end.y - start.y;
    const nodes = terrain.path.nodes;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i], b = nodes[(i + 1) % nodes.length];
      const ex = b.x - a.x, ey = b.y - a.y;
      const denominator = dx * ey - dy * ex;
      if (Math.abs(denominator) < 1e-12) continue;
      const ox = a.x - start.x, oy = a.y - start.y;
      const t = (ox * ey - oy * ex) / denominator;
      const u = (ox * dy - oy * dx) / denominator;
      if (t > 1e-9 && t < 1 - 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) return false;
    }
    return true;
  }

  swimOctopus(enemy, step) {
    let remaining = step;
    while (remaining > 1e-9) {
      const dt = Math.min(remaining, .05);
      remaining -= dt;
      const terrain = this.terrains.find(region => region.type === 'water' && terrainContains(region, enemy));
      if (!terrain) {
        const home = enemy.octopusHome ?? this.randomWaterPoint() ?? enemy;
        const distance = Math.hypot(home.x - enemy.x, home.y - enemy.y);
        const travel = Math.min(distance, OCTOPUS_SWIM_SPEED * dt);
        if (distance > 1e-9) {
          enemy.phase = Math.atan2(home.y - enemy.y, home.x - enemy.x);
          enemy.x += (home.x - enemy.x) / distance * travel;
          enemy.y += (home.y - enemy.y) / distance * travel;
        }
        continue;
      }
      enemy.octopusHome = { x: enemy.x, y: enemy.y };
      enemy.phase += Math.sin(enemy.age * 1.7 + enemy.phase) * dt;
      const clearance = this.octopusWaterClearance(terrain, enemy);
      const phases = [enemy.phase, Math.PI - enemy.phase, -enemy.phase, enemy.phase + Math.PI,
        clearance.tangent, clearance.tangent + Math.PI];
      for (let i = 0; i < 8; i++) phases.push(i * Math.PI / 4);
      let best = null;
      for (const phase of phases) {
        const x = enemy.x + Math.cos(phase) * OCTOPUS_SWIM_SPEED * dt;
        const y = enemy.y + Math.sin(phase) * OCTOPUS_SWIM_SPEED * dt;
        if (clearance.distance <= OCTOPUS_SWIM_SPEED * dt
          && !this.octopusSwimPathClear(terrain, enemy, { x, y })) continue;
        const distance = this.octopusWaterClearance(terrain, { x, y }).distance;
        if (!best || distance > best.distance + 1e-9) best = { x, y, phase, distance };
        if (clearance.distance >= OCTOPUS_WATER_MARGIN && distance >= OCTOPUS_WATER_MARGIN) break;
      }
      if (best && best.distance >= 0) {
        enemy.phase = best.phase;
        enemy.x = best.x; enemy.y = best.y;
        enemy.octopusHome = { x: enemy.x, y: enemy.y };
      } else {
        enemy.phase = this.random() * Math.PI * 2;
      }
    }
  }

  shootOctopus(enemy) {
    const angle = Math.atan2(this.cat.y - enemy.y, this.cat.x - enemy.x);
    enemy.aimAngle = angle;
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    if (enemy.type === 'robo-octopus-red') {
      const offset = enemy.radius + OCTOPUS_FIREBALL.radius + .1;
      this.octopusFireballs.push({ x: enemy.x + direction.x * offset, y: enemy.y + direction.y * offset,
        vx: direction.x * OCTOPUS_FIREBALL.speed, vy: direction.y * OCTOPUS_FIREBALL.speed,
        radius: OCTOPUS_FIREBALL.radius, age: 0 });
      return;
    }
    if (this.bubbleTrap) return;
    const color = ['green', 'red', 'blue'][Math.min(2, Math.floor(this.random() * 3))];
    const bubble = this.createBubble({ x: 0, y: 0 }, `bubble-${color}`);
    const offset = enemy.radius + bubble.radius + .1;
    bubble.x = enemy.x + direction.x * offset;
    bubble.y = enemy.y + direction.y * offset;
    this.bubbles.push({ ...bubble, vx: direction.x * 120, vy: direction.y * 120, hazardShot: true });
  }

  updateOctopus(enemy, seconds) {
    let remaining = seconds;
    while (remaining > 1e-9) {
      if (enemy.afraid && enemy.octopusState !== 'swim' && enemy.octopusState !== 'dive') {
        enemy.octopusState = 'dive';
        enemy.octopusTime = 0;
      }
      const duration = enemy.octopusState === 'swim' ? enemy.octopusSwimDuration : OCTOPUS_TIMINGS[enemy.octopusState];
      const step = Math.min(remaining, duration - enemy.octopusTime);
      if (enemy.octopusState === 'swim') this.swimOctopus(enemy, step);
      if (enemy.octopusState === 'rise' || enemy.octopusState === 'aim') {
        enemy.aimAngle = Math.atan2(this.cat.y - enemy.y, this.cat.x - enemy.x);
      }
      enemy.octopusTime += step;
      remaining -= step;
      if (enemy.octopusTime < duration - 1e-9) break;
      enemy.octopusTime = 0;
      if (enemy.octopusState === 'swim') {
        if (enemy.afraid || !this.inWater(enemy)) {
          enemy.octopusSwimDuration = 1 + this.random() * 1.5;
          continue;
        }
        enemy.octopusState = 'rise';
      } else if (enemy.octopusState === 'rise') {
        enemy.octopusState = 'aim';
      } else if (enemy.octopusState === 'aim') {
        this.shootOctopus(enemy);
        enemy.octopusState = 'pause';
      } else if (enemy.octopusState === 'pause') {
        enemy.octopusState = 'dive';
      } else {
        enemy.octopusState = 'swim';
        enemy.octopusSwimDuration = 2.5 + this.random() * 2.5;
      }
    }
  }

  initializeCatLady(enemy) {
    enemy.catLadyState = 'wander';
    enemy.catLadyTime = 0;
    enemy.catLadyTarget = null;
    enemy.catLadyBeam = null;
    enemy.aimAngle ??= enemy.phase;
    enemy.pointerX ??= Math.sign(Math.cos(enemy.aimAngle)) * CAT_LADY_POINTER.x;
  }

  catLadyTarget(enemy, robots) {
    if (this.random() < .5) return null;
    // Autoscroll shots push Koshi to the target, so only point at bricks that stay fully on screen through the shot.
    const cameras = this.level.autoscroll
      ? [this.camera(), this.camera(this.elapsed + CAT_LADY_POINTER.charge)] : [];
    const fullyOnScreen = part => cameras.every(camera =>
      part.x >= camera.x && part.x + part.w <= camera.x + camera.width
      && part.y >= camera.y && part.y + part.h <= camera.y + camera.height);
    const targets = [
      ...this.brickParts().filter(part => (this.bricks[part.id].spikes || this.bricks[part.id].slimed)
        && fullyOnScreen(part))
        .map(part => ({ x: part.x + part.w / 2, y: part.y + part.h / 2 })),
      ...this.bubbles.filter(bubble => !bubble.hazardShot && !bubble.track),
      ...robots.filter(other => other !== enemy),
    ];
    const target = targets.length ? targets[Math.floor(this.random() * targets.length)] : null;
    return target ? { x: target.x, y: target.y } : null;
  }

  catLadyLaser(enemy) {
    const ux = Math.cos(enemy.aimAngle), uy = Math.sin(enemy.aimAngle);
    const pivot = { x: enemy.x + enemy.pointerX, y: enemy.y + CAT_LADY_POINTER.y };
    const range = Math.max(0, Math.min(
      ux ? ((ux > 0 ? this.width : 0) - pivot.x) / ux : Infinity,
      uy ? ((uy > 0 ? this.height : 0) - pivot.y) / uy : Infinity,
    ));
    const dx = ux * range, dy = uy * range;
    const contact = Math.min(1, this.hazardObstacleTime(pivot, dx, dy, 0, this.brickParts()));
    return {
      start: { x: pivot.x + ux * CAT_LADY_POINTER.tip, y: pivot.y + uy * CAT_LADY_POINTER.tip },
      end: { x: pivot.x + dx * contact, y: pivot.y + dy * contact },
      extendsPastTip: range * contact > CAT_LADY_POINTER.tip,
    };
  }

  updateCatLady(enemy, dt, bounds, robots) {
    const pointer = CAT_LADY_POINTER;
    enemy.catLadyTime += dt;
    if (enemy.catLadyState === 'wander') {
      enemy.phase += Math.sin(enemy.age * 2.1 + enemy.phase) * 1.8 * dt;
      enemy.x += Math.cos(enemy.phase) * 42 * dt;
      enemy.y += Math.sin(enemy.phase) * 42 * dt;
      if (enemy.x < bounds.left || enemy.x > bounds.right) enemy.phase = Math.PI - enemy.phase;
      if (enemy.y < bounds.top || enemy.y > bounds.bottom) enemy.phase = -enemy.phase;
      enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
      enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
      enemy.aimAngle = enemy.phase;
      if (enemy.catLadyTime >= 2.5 - 1e-9) {
        enemy.catLadyState = 'aim';
        enemy.catLadyTime = Math.max(0, enemy.catLadyTime - 2.5);
        enemy.catLadyTarget = this.catLadyTarget(enemy, robots);
        if (!enemy.catLadyTarget) enemy.aimAngle = this.random() * Math.PI * 2;
      }
    }
    const target = enemy.catLadyTarget;
    const direction = target ? target.x - enemy.x : Math.cos(enemy.aimAngle);
    const side = Math.abs(direction) < 1e-9 ? enemy.pointerX : Math.sign(direction) * pointer.x;
    enemy.pointerX += Math.max(-144 * dt, Math.min(144 * dt, side - enemy.pointerX));
    if (target) enemy.aimAngle = Math.atan2(target.y - enemy.y - pointer.y, target.x - enemy.x - enemy.pointerX);
    if (enemy.catLadyState === 'aim' && enemy.catLadyTime >= pointer.charge - 1e-9) this.catLadyShots.push(enemy);
  }

  resolveCatLadyShots() {
    if (!this.catLadyShots.length) return;
    const shots = this.catLadyShots;
    this.catLadyShots = [];
    if (this.state !== 'playing') return;
    for (const enemy of shots) {
      if (enemy === this.catLadyLaserOwner || !this.robots.includes(enemy) || this.enemyShocked(enemy)) continue;
      const beam = this.catLadyLaser(enemy);
      const { x, y } = beam.end;
      if (this.level.autoscroll) {
        // An off-screen endpoint would push Koshi off the map, so abandon the shot instead.
        const camera = this.camera();
        if (x < camera.x || x > camera.x + camera.width || y < camera.y || y > camera.y + camera.height) {
          this.initializeCatLady(enemy);
          continue;
        }
      }
      const flight = this.canSteer() && this.steeringFlight(x, y);
      if (!flight) {
        this.initializeCatLady(enemy);
        continue;
      }
      this.iceSteer = null;
      this.endCatLadyLaser();
      this.applySteeringFlight(flight);
      this.pendingMove = { target: this.target, dart: null };
      enemy.catLadyBeam = beam;
      enemy.catLadyState = 'lit';
      this.catLadyLaserOwner = enemy;
    }
  }

  endCatLadyLaser() {
    if (!this.catLadyLaserOwner) return;
    this.initializeCatLady(this.catLadyLaserOwner);
    this.catLadyLaserOwner = null;
  }

  initializeBucket(enemy) {
    enemy.bombs = [];
    enemy.shotTimer = this.nextBucketShot();
  }

  fireBucketBomb(enemy) {
    const angle = this.random() * Math.PI * 2;
    enemy.bombs.push({
      x: enemy.x, y: enemy.y + 13, vx: Math.cos(angle) * 150, vy: Math.sin(angle) * 150,
      radius: 8, fuse: 3, state: 'flying', blastAge: 0, blastRadius: 0, touching: false,
    });
  }

  updateBucket(enemy, seconds, parts) {
    if (!enemy.afraid) {
      enemy.phase += Math.sin(enemy.age * 1.7 + enemy.phase) * seconds;
      enemy.x += Math.cos(enemy.phase) * 32 * seconds;
      enemy.y += Math.sin(enemy.phase) * 32 * seconds;
      const bounds = this.bounds();
      if (enemy.x < bounds.left || enemy.x > bounds.right) {
        enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
        enemy.phase = Math.PI - enemy.phase;
      }
      if (enemy.y < bounds.top || enemy.y > bounds.bottom) {
        enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
        enemy.phase = -enemy.phase;
      }
    }
    if (!enemy.afraid) {
      enemy.shotTimer -= seconds;
      if (enemy.shotTimer <= 1e-9) {
        this.fireBucketBomb(enemy);
        enemy.shotTimer += this.nextBucketShot();
      }
    }
    this.updateBucketBombs(enemy, seconds, parts);
  }

  updateBucketBombs(enemy, seconds, parts) {
    enemy.bombs = enemy.bombs.filter(bomb => {
      if (bomb.state === 'flying') {
        this.clearBarrierOverlap(bomb, parts.filter(part => part.barrier));
        let remaining = seconds, bounces = 0;
        while (remaining > 1e-9 && bounces < 4) {
          const dx = bomb.vx * remaining, dy = bomb.vy * remaining;
          let contact = Infinity, obstacle = null;
          for (const part of this.collisionCandidates(parts, bomb.x, bomb.y, dx, dy, bomb.radius)) {
            const time = brickContact(bomb.x, bomb.y, dx, dy, bomb.radius, part);
            if (time < contact) { contact = time; obstacle = part; }
          }
          if (!obstacle || contact > 1) {
            bomb.x += dx; bomb.y += dy;
            break;
          }
          bomb.x += dx * contact; bomb.y += dy * contact;
          const normal = brickNormal(bomb.x, bomb.y, obstacle);
          if (!normal) break;
          bomb.x += normal.x * .01; bomb.y += normal.y * .01;
          const incoming = bomb.vx * normal.x + bomb.vy * normal.y;
          bomb.vx = (bomb.vx - 2 * incoming * normal.x) * .88;
          bomb.vy = (bomb.vy - 2 * incoming * normal.y) * .88;
          remaining *= 1 - contact;
          bounces++;
        }
        bomb.fuse -= seconds;
        if (bomb.fuse <= 1e-9) {
          bomb.state = 'exploding';
          bomb.blastAge = 0;
          bomb.blastRadius = 0;
        }
      } else {
        bomb.blastAge += seconds;
        bomb.blastRadius = 58 * Math.min(1, bomb.blastAge / .45);
        const touching = Math.hypot(this.cat.x - bomb.x, this.cat.y - bomb.y) <= this.cat.radius + bomb.blastRadius;
        if (!enemy.afraid && touching && !bomb.touching && this.enemyDamageProgress(enemy) === null) this.takeDamage();
        bomb.touching = touching;
        if (bomb.blastAge >= .9) return false;
      }
      return true;
    });
  }

  placeWheel(enemy) {
    const b = this.bounds(), w = b.right - b.left, h = b.bottom - b.top;
    const perimeter = 2 * (w + h);
    const d = ((enemy.distance % perimeter) + perimeter) % perimeter;
    if (d < w) { enemy.x = b.left + d; enemy.y = b.top; }
    else if (d < w + h) { enemy.x = b.right; enemy.y = b.top + d - w; }
    else if (d < 2 * w + h) { enemy.x = b.right - (d - w - h); enemy.y = b.bottom; }
    else { enemy.x = b.left; enemy.y = b.bottom - (d - 2 * w - h); }
  }

  perimeterPosition(point) {
    const b = this.bounds(), w = b.right - b.left, h = b.bottom - b.top;
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const sides = [point.x - b.left, b.right - point.x, point.y - b.top, b.bottom - point.y];
    const side = sides.indexOf(Math.min(...sides));
    if (side === 0) return 2 * w + h + b.bottom - clamp(point.y, b.top, b.bottom);
    if (side === 1) return w + clamp(point.y - b.top, 0, h);
    if (side === 2) return clamp(point.x - b.left, 0, w);
    return w + h + b.right - clamp(point.x, b.left, b.right);
  }

  perimeterBrickDistance(id) {
    const brick = this.bricks[id], edge = brickRegions(this.bricks, this.width, this.height).get(id).edge;
    const b = this.bounds(), w = b.right - b.left, h = b.bottom - b.top;
    if (edge === 'top') return Math.max(0, Math.min(w, brick.x + brick.w / 2 - b.left));
    if (edge === 'right') return w + Math.max(0, Math.min(h, brick.y + brick.h / 2 - b.top));
    if (edge === 'bottom') return w + h + b.right - Math.max(b.left, Math.min(b.right, brick.x + brick.w / 2));
    return 2 * w + h + b.bottom - Math.max(b.top, Math.min(b.bottom, brick.y + brick.h / 2));
  }

  initializeRoboCow(enemy) {
    enemy.cowDirection = 1;
    enemy.cowEating = false;
    enemy.cowEatTime = 0;
    this.chooseCowWalkDistance(enemy);
    this.placeWheel(enemy);
    this.updateRoboCowFacing(enemy);
  }

  releaseTrashBinTarget(enemy) {
    if (this.trashBinClaims.get(enemy.binTarget) === enemy) this.trashBinClaims.delete(enemy.binTarget);
  }

  trashBinBounds(enemy) {
    const bounds = this.bounds();
    const inset = 8 + (this.portrait ? 45 / this.scale : 45) + enemy.radius;
    return { left: Math.max(bounds.left, inset), right: Math.min(bounds.right, this.width - inset),
      top: Math.max(bounds.top, inset), bottom: Math.min(bounds.bottom, this.height - inset) };
  }

  containTrashBin(enemy, old) {
    const bounds = this.trashBinBounds(enemy);
    const x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
    const y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
    if ((x !== enemy.x || y !== enemy.y) && old
      && old.x >= bounds.left && old.x <= bounds.right && old.y >= bounds.top && old.y <= bounds.bottom
      && this.obstructions.some(obstruction => obstructionSurface(x, y, obstruction).gap < enemy.radius - 1e-6)
      && this.obstructions.every(obstruction => obstructionSurface(old.x, old.y, obstruction).gap >= enemy.radius - 1e-6)) {
      enemy.x = old.x; enemy.y = old.y;
    } else {
      enemy.x = x; enemy.y = y;
    }
  }

  trashBinNavigation(enemy, fences = this.barrierParts()) {
    const bounds = this.trashBinBounds(enemy);
    if (this.level.autoscroll) {
      const area = this.simulationBounds();
      bounds.left = Math.max(bounds.left, Math.floor(area.x / 24) * 24);
      bounds.right = Math.min(bounds.right, Math.ceil((area.x + area.width) / 24) * 24);
      bounds.top = Math.max(bounds.top, Math.floor(area.y / 24) * 24);
      bounds.bottom = Math.min(bounds.bottom, Math.ceil((area.y + area.height) / 24) * 24);
    }
    const obstacles = [...this.obstructions, ...this.bumpers];
    const key = [enemy.radius, ...Object.values(bounds),
      ...obstacles.flatMap(object => [object.type, object.x, object.y, object.radius,
        object.width, object.height, object.rotation]),
      ...fences.flatMap(part => [part.x, part.y, part.w, part.h])].join(',');
    if (this.binNavigation?.key === key) return this.binNavigation;
    this.binNavigation = { key, bounds, obstacles, fences, radius: enemy.radius, grid: null };
    return this.binNavigation;
  }

  trashBinRouteClear(start, end, navigation, blockers = [], margin = 2) {
    const { bounds, obstacles, fences } = navigation, radius = navigation.radius + margin;
    if (end.x < bounds.left || end.x > bounds.right || end.y < bounds.top || end.y > bounds.bottom) return false;
    const dx = end.x - start.x, dy = end.y - start.y;
    for (const obstacle of obstacles) {
      const reach = obstacle.width ? Math.hypot(obstacle.width, obstacle.height) / 2 : obstacle.radius;
      if (distanceToSegment(obstacle.x, obstacle.y, start.x, start.y, end.x, end.y) > reach + radius) continue;
      if (obstructionSurface(end.x, end.y, obstacle).gap < radius - 1e-7) return false;
      const contact = OBJECTS[obstacle.type].bumper
        ? circleContact(start.x - obstacle.x, start.y - obstacle.y, dx, dy, radius + obstacle.radius)
        : obstructionContact(start.x, start.y, dx, dy, radius, obstacle);
      if (contact < 1 - 1e-7) return false;
    }
    for (const part of fences) {
      if (circleTouchesBrick(end.x, end.y, radius, part)
        || brickContact(start.x, start.y, dx, dy, radius, part) < 1 - 1e-7) return false;
    }
    for (const other of blockers) {
      const clearance = radius + other.radius + 6;
      if (Math.hypot(end.x - other.x, end.y - other.y) < clearance
        || circleContact(start.x - other.x, start.y - other.y, dx, dy, clearance) < 1 - 1e-7) return false;
    }
    return true;
  }

  findTrashBinPath(enemy, destination, navigation, blockers = []) {
    if (this.trashBinRouteClear(enemy, destination, navigation, blockers)) return [{ ...destination }];
    if (!this.trashBinRouteClear(destination, destination, navigation, blockers)) return null;
    // Defer additional A* work rather than clustering many searches in one combat step.
    if (navigation.remainingSearches === 0) return undefined;
    if (navigation.remainingSearches !== undefined) navigation.remainingSearches--;
    if (!navigation.grid) {
      const { left, right, top, bottom } = navigation.bounds;
      const spacing = Math.max(navigation.refined ? 12 : 24, Math.sqrt((right - left) * (bottom - top) / 4096));
      const columns = Math.ceil((right - left) / spacing) + 1, rows = Math.ceil((bottom - top) / spacing) + 1;
      navigation.grid = { columns, rows, dx: (right - left) / (columns - 1), dy: (bottom - top) / (rows - 1),
        points: new Int8Array(columns * rows), edges: new Int8Array(columns * rows * 8) };
    }
    const { columns, rows, dx, dy, points, edges } = navigation.grid, { left, top } = navigation.bounds;
    const point = index => ({ x: left + index % columns * dx, y: top + Math.floor(index / columns) * dy });
    const clear = index => {
      if (!points[index]) points[index] = this.trashBinRouteClear(point(index), point(index), navigation) ? 1 : -1;
      return points[index] === 1;
    };
    const costs = new Float64Array(points.length).fill(Infinity);
    const parents = new Int32Array(points.length).fill(-1), closed = new Uint8Array(points.length), heap = [];
    const push = (index, cost) => {
      const entry = { index, cost, score: cost + Math.hypot(point(index).x - destination.x, point(index).y - destination.y) };
      let i = heap.length;
      heap.push(entry);
      while (i && heap[(i - 1) >> 1].score > entry.score) {
        heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1;
      }
      heap[i] = entry;
    };
    const pop = () => {
      const first = heap[0], last = heap.pop();
      if (heap.length) {
        let i = 0;
        while (i * 2 + 1 < heap.length) {
          let child = i * 2 + 1;
          if (child + 1 < heap.length && heap[child + 1].score < heap[child].score) child++;
          if (heap[child].score >= last.score) break;
          heap[i] = heap[child]; i = child;
        }
        heap[i] = last;
      }
      return first;
    };
    const cx = Math.round((enemy.x - left) / dx), cy = Math.round((enemy.y - top) / dy);
    for (let y = Math.max(0, cy - 2); y <= Math.min(rows - 1, cy + 2); y++) {
      for (let x = Math.max(0, cx - 2); x <= Math.min(columns - 1, cx + 2); x++) {
        const index = y * columns + x, next = point(index);
        // A bin touching a solid may depart without the routing safety margin.
        if (!clear(index) || !this.trashBinRouteClear(enemy, next, navigation, blockers, 0)) continue;
        costs[index] = Math.hypot(enemy.x - next.x, enemy.y - next.y);
        push(index, costs[index]);
      }
    }
    const directions = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
    while (heap.length) {
      const { index, cost } = pop();
      if (closed[index] || cost > costs[index]) continue;
      closed[index] = 1;
      const current = point(index);
      if (Math.hypot(current.x - destination.x, current.y - destination.y) <= Math.hypot(dx, dy) * 2
        && this.trashBinRouteClear(current, destination, navigation, blockers)) {
        const path = [{ ...destination }];
        for (let i = index; i !== -1; i = parents[i]) path.push(point(i));
        path.reverse();
        const result = [];
        let start = enemy;
        for (let i = 0; i < path.length;) {
          let next = i;
          while (next + 1 < path.length && this.trashBinRouteClear(start, path[next + 1], navigation, blockers)) next++;
          result.push(path[next]); start = path[next]; i = next + 1;
        }
        return result;
      }
      for (let direction = 0; direction < directions.length; direction++) {
        const [sx, sy] = directions[direction], x = index % columns + sx, y = Math.floor(index / columns) + sy;
        if (x < 0 || x >= columns || y < 0 || y >= rows) continue;
        const next = y * columns + x, edge = index * 8 + direction;
        if (closed[next] || !clear(next)) continue;
        if (!edges[edge]) edges[edge] = this.trashBinRouteClear(current, point(next), navigation) ? 1 : -1;
        if (edges[edge] < 0 || (blockers.length && !this.trashBinRouteClear(current, point(next), navigation, blockers))) continue;
        const candidate = cost + Math.hypot(sx * dx, sy * dy);
        if (candidate >= costs[next]) continue;
        costs[next] = candidate; parents[next] = index; push(next, candidate);
      }
    }
    if (!navigation.refined) {
      navigation.refined = true;
      navigation.grid = null;
      return this.findTrashBinPath(enemy, destination, navigation, blockers);
    }
    return null;
  }

  trashBinHasPriority(a, b) {
    const stationary = enemy => enemy.asleep || ['prepare', 'pour', 'recover'].includes(enemy.binState);
    if (stationary(a) !== stationary(b)) return stationary(a);
    return a.binPriority > b.binPriority || (a.binPriority === b.binPriority && a.binPriorityOrder < b.binPriorityOrder);
  }

  moveTrashBinAlongPath(enemy, path, seconds) {
    while (path.length) {
      const next = path[0], dx = next.x - enemy.x, dy = next.y - enemy.y, distance = Math.hypot(dx, dy);
      enemy.binMoveGoal = next;
      const step = Math.min(distance, TRASH_BIN_SPEED * seconds);
      if (distance > 1e-9) { enemy.x += dx / distance * step; enemy.y += dy / distance * step; }
      seconds -= step / TRASH_BIN_SPEED;
      if (step < distance) break;
      path.shift();
    }
    return seconds;
  }

  yieldTrashBin(enemy, leader, navigation) {
    const target = leader.binRoute?.[0] ?? leader.binDestination
      ?? { x: leader.x + Math.cos(leader.phase), y: leader.y + Math.sin(leader.phase) };
    const distance = Math.hypot(target.x - leader.x, target.y - leader.y);
    const ux = distance > 1e-6 ? (target.x - leader.x) / distance : Math.cos(leader.phase);
    const uy = distance > 1e-6 ? (target.y - leader.y) / distance : Math.sin(leader.phase);
    const clearance = enemy.radius + leader.radius + 12;
    const blockers = this.robots.filter(other => other !== enemy && other.type === 'robo-trash-bin' && !other.binYield);
    let search = enemy.binYieldSearch;
    if (!search || search.leader !== leader || search.key !== navigation.key
      || Math.hypot(enemy.x - search.x, enemy.y - search.y) > 24) {
      const candidates = [];
      for (const back of [0, 64, -64, 128, -128, 256, -256]) for (const side of [1, -1]) {
        const destination = { x: enemy.x + ux * back - uy * clearance * side,
          y: enemy.y + uy * back + ux * clearance * side };
        if (distanceToSegment(destination.x, destination.y, leader.x, leader.y,
          leader.x + ux * 160, leader.y + uy * 160) >= clearance) candidates.push(destination);
      }
      search = enemy.binYieldSearch = { leader, key: navigation.key, x: enemy.x, y: enemy.y, candidates, index: 0 };
    }
    const accept = (destination, path) => {
      enemy.binYield = { leader, path, destination, time: 0 };
      enemy.binYieldSearch = null;
      enemy.binRoute = null;
      return true;
    };
    for (const destination of search.candidates) {
      if (this.trashBinRouteClear(enemy, destination, navigation, blockers)) return accept(destination, [destination]);
    }
    while (search.index < search.candidates.length) {
      const destination = search.candidates[search.index];
      const path = this.findTrashBinPath(enemy, destination, navigation, blockers);
      if (path === undefined) return undefined;
      search.index++;
      if (path) return accept(destination, path);
    }
    enemy.binYieldSearch = null;
    return false;
  }

  updateTrashBinYield(enemy, seconds, navigation) {
    if (enemy.binYield) {
      const yielding = enemy.binYield;
      yielding.time += seconds;
      if (!this.robots.includes(yielding.leader) || yielding.time >= 4
        || (yielding.time > .3 && !yielding.path.length
          && Math.hypot(enemy.x - yielding.leader.x, enemy.y - yielding.leader.y) > enemy.radius + yielding.leader.radius + 65)) {
        enemy.binYield = null;
        enemy.binRoute = null;
      } else {
        if (yielding.path.length && this.trashBinRouteClear(enemy, yielding.path[0], navigation, [yielding.leader], 0)) {
          this.moveTrashBinAlongPath(enemy, yielding.path, seconds);
        }
        enemy.binTrafficWait = yielding.time;
        return true;
      }
    }
    return false;
  }

  moveTrashBin(enemy, seconds, navigation) {
    if (this.updateTrashBinYield(enemy, seconds, navigation)) return null;
    const stationary = this.robots.filter(other => other !== enemy && other.type === 'robo-trash-bin'
      && (other.asleep || ['prepare', 'pour', 'recover'].includes(other.binState)));
    if (enemy.binRouteDestination !== enemy.binDestination
      || (enemy.binRoute?.length === 0 && Math.hypot(enemy.x - enemy.binDestination.x, enemy.y - enemy.binDestination.y) > 1e-6)
      || (enemy.binRouteKey !== navigation.key && enemy.binRoute?.length
        && !this.trashBinRouteClear(enemy, enemy.binRoute[0], navigation, [], 0))) enemy.binRoute = null;
    enemy.binRouteKey = navigation.key;
    if (!enemy.binRoute) {
      if (enemy.binRouteRetry > 0) return null;
      enemy.binRoute = this.findTrashBinPath(enemy, enemy.binDestination, navigation, stationary);
      if (enemy.binRoute === undefined) { enemy.binTrafficWait = seconds; return null; }
      enemy.binRouteKey = navigation.key;
      enemy.binRouteDestination = enemy.binDestination;
      enemy.binRouteRetry = .5;
      if (!enemy.binRoute) { this.startTrashBinEscape(enemy); return null; }
    }
    const next = enemy.binRoute[0] ?? enemy.binDestination;
    const distance = Math.hypot(next.x - enemy.x, next.y - enemy.y);
    const look = Math.min(distance, 65);
    const end = { x: enemy.x + (next.x - enemy.x) * (distance ? look / distance : 0),
      y: enemy.y + (next.y - enemy.y) * (distance ? look / distance : 0) };
    const conflict = this.robots.find(other => other !== enemy && other.type === 'robo-trash-bin'
      && distanceToSegment(other.x, other.y, enemy.x, enemy.y, end.x, end.y) < enemy.radius + other.radius + 6
      && Math.hypot(end.x - other.x, end.y - other.y) < Math.hypot(enemy.x - other.x, enemy.y - other.y));
    if (conflict) {
      enemy.binTrafficTime += seconds;
      enemy.binTrafficWait = enemy.binTrafficTime;
      if (enemy.binTrafficTime >= 4) { this.startTrashBinEscape(enemy); return null; }
      if (stationary.includes(conflict)) {
        if (enemy.binRouteRetry <= 0) enemy.binRoute = null;
      } else if (!enemy.binRouteRetry && !this.trashBinHasPriority(enemy, conflict)) {
        if (this.yieldTrashBin(enemy, conflict, navigation) !== undefined) enemy.binRouteRetry = .5;
      }
      return null;
    }
    enemy.binTrafficTime = 0;
    if (!this.trashBinRouteClear(enemy, next, navigation, [], 0)) {
      enemy.binRoute = null;
      return null;
    }
    const remaining = this.moveTrashBinAlongPath(enemy, enemy.binRoute, seconds);
    return enemy.binRoute.length || Math.hypot(enemy.x - enemy.binDestination.x, enemy.y - enemy.binDestination.y) > 1e-6
      ? null : remaining;
  }

  chooseTrashBinEscapeDirection(enemy) {
    const nearby = [], reach = 40, bounds = this.trashBinBounds(enemy);
    const add = (gap, nx, ny) => {
      if (gap < reach) nearby.push({ gap: Math.max(0, gap), nx, ny });
    };
    add(enemy.x - bounds.left, 1, 0);
    add(bounds.right - enemy.x, -1, 0);
    add(enemy.y - bounds.top, 0, 1);
    add(bounds.bottom - enemy.y, 0, -1);
    for (const obstacle of [...this.obstructions, ...this.bumpers]) {
      const { gap, nx, ny } = obstructionSurface(enemy.x, enemy.y, obstacle);
      add(gap - enemy.radius, nx, ny);
    }
    for (const part of this.barrierParts()) {
      const x = enemy.x - Math.max(part.x, Math.min(part.x + part.w, enemy.x));
      const y = enemy.y - Math.max(part.y, Math.min(part.y + part.h, enemy.y));
      const distance = Math.hypot(x, y);
      if (distance > 1e-9) add(distance - enemy.radius, x / distance, y / distance);
    }
    for (const other of this.robots) {
      if (other === enemy) continue;
      const x = enemy.x - other.x, y = enemy.y - other.y, distance = Math.hypot(x, y);
      if (distance > 1e-9) add(distance - enemy.radius - other.radius, x / distance, y / distance);
    }
    const start = this.random() * Math.PI * 2;
    let best = -Infinity, angle = start;
    // Favor the direction with the best worst-case clearance from nearby surfaces.
    for (let i = 0; i < 32; i++) {
      const candidate = start + i * Math.PI * 2 / 32;
      const x = Math.cos(candidate), y = Math.sin(candidate);
      const score = Math.min(1, ...nearby.map(surface =>
        x * surface.nx + y * surface.ny + surface.gap / reach));
      if (score > best) { best = score; angle = candidate; }
    }
    enemy.phase = angle;
  }

  startTrashBinEscape(enemy) {
    if (enemy.binTarget !== null) {
      enemy.binBlockedTargets.add(enemy.binTarget);
      enemy.binBlockedUntil.set(enemy.binTarget, enemy.age + 5);
      enemy.binLastBlockedTarget = enemy.binTarget;
      this.releaseTrashBinTarget(enemy);
      enemy.binTarget = null;
    }
    enemy.binState = 'escape';
    enemy.binEscapeTime = 2;
    enemy.binProgressTime = 0;
    enemy.binProgress = 0;
    enemy.binRoute = null;
    enemy.binYield = null;
    enemy.binYieldSearch = null;
    enemy.binTrafficTime = 0;
    enemy.binTrafficWait = 0;
    this.chooseTrashBinEscapeDirection(enemy);
  }

  initializeTrashBin(enemy) {
    this.releaseTrashBinTarget(enemy);
    if (enemy.binPriority === undefined) {
      enemy.binPriority = this.random();
      enemy.binPriorityOrder = this.trashBinPrioritySequence++;
    }
    enemy.binState = 'roam';
    enemy.binWait = 3 + this.random() * 2;
    enemy.binTarget = null;
    enemy.binPourTime = 0;
    enemy.binPhaseTime = 0;
    enemy.binTilt = 0;
    enemy.binBlockedTargets = new Set();
    enemy.binBlockedUntil = new Map();
    enemy.binLastBlockedTarget = null;
    enemy.binProgressTime = 0;
    enemy.binProgress = 0;
    enemy.binEscapeTime = 0;
    enemy.binRoute = null;
    enemy.binRouteRetry = 0;
    enemy.binYield = null;
    enemy.binYieldSearch = null;
    enemy.binMoveGoal = null;
    enemy.binTrafficTime = 0;
    enemy.binTrafficWait = 0;
  }

  slimeBrick(brick, color) {
    const portal = brick.portal;
    this.barriers = this.barriers.filter(fence => fence.id !== brick.id);
    if (this.activeTurret?.brickId === brick.id) this.exitTurret();
    if (this.conveyorRide?.id === brick.id) this.conveyorRide = null;
    for (const member of this.bricks) {
      if (member.id === brick.id || member.absorbedBy === brick.id) {
        for (const surface of CONTACT_SURFACES) member[surface] = ['portal', 'spawner', 'turret', 'hazard'].includes(surface) ? null : false;
        member.slimed = true;
        member.slimeColor = color;
        member.slimeAppliedAt = this.elapsed;
      } else if (portal && member.portal === portal) member.portal = null;
    }
    this.spawnerTouching.delete(brick.id);
    this.spikeTouching.delete(brick.id);
    this.brickRevision++;
  }

  updateTrashBin(enemy, seconds, bounds, navigation) {
    const transitionDuration = .6;
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const hasNonSlimeSurface = brick => CONTACT_SURFACES.some(surface => surface !== 'slimed' && brick[surface]);
    const eligible = brick => brick && brick.absorbedBy === null && !brick.slimed
      && !['cinder', 'goal'].includes(brick.kind) && !hasNonSlimeSurface(brick) && this.brickVisible(brick);
    if (!['roam', 'escape', 'recover'].includes(enemy.binState)) {
      const target = this.bricks[enemy.binTarget];
      if (!eligible(target) || this.bricks.some(member => member.absorbedBy === target.id && hasNonSlimeSurface(member))) {
        this.initializeTrashBin(enemy);
      }
    }
    enemy.binRouteRetry = Math.max(0, enemy.binRouteRetry - seconds);
    enemy.binTrafficWait = 0;
    if (enemy.binState === 'roam') {
      if (enemy.binYield && this.updateTrashBinYield(enemy, seconds, navigation ?? this.trashBinNavigation(enemy))) return;
      const leader = this.robots.find(other => other !== enemy && other.type === 'robo-trash-bin'
        && other.binState === 'travel' && !other.binYield && this.trashBinHasPriority(other, enemy)
        && Math.hypot(enemy.x - other.x, enemy.y - other.y) > 1
        && Math.hypot(enemy.x - other.x, enemy.y - other.y) < enemy.radius + other.radius + 65
        && distanceToSegment(enemy.x, enemy.y, other.x, other.y,
          (other.binRoute?.[0] ?? other.binDestination).x,
          (other.binRoute?.[0] ?? other.binDestination).y) < enemy.radius + other.radius + 6);
      if (leader && enemy.binRouteRetry <= 0) {
        const yielded = this.yieldTrashBin(enemy, leader, navigation ?? this.trashBinNavigation(enemy));
        if (yielded !== undefined) enemy.binRouteRetry = .5;
        if (yielded !== false) { enemy.binTrafficWait = seconds; return; }
      }
    }
    if (enemy.binState === 'escape') {
      const step = Math.min(seconds, enemy.binEscapeTime);
      enemy.x += Math.cos(enemy.phase) * TRASH_BIN_SPEED * step;
      enemy.y += Math.sin(enemy.phase) * TRASH_BIN_SPEED * step;
      if (enemy.x < bounds.left || enemy.x > bounds.right) enemy.phase = Math.PI - enemy.phase;
      if (enemy.y < bounds.top || enemy.y > bounds.bottom) enemy.phase = -enemy.phase;
      enemy.x = clamp(enemy.x, bounds.left, bounds.right);
      enemy.y = clamp(enemy.y, bounds.top, bounds.bottom);
      enemy.binEscapeTime -= step;
      if (enemy.binEscapeTime > 1e-9) return;
      seconds -= step;
      enemy.binState = 'roam';
      enemy.binWait = 0;
      enemy.binProgressTime = 0;
      enemy.binProgress = 0;
    }
    if (enemy.binState === 'roam') {
      enemy.binWait -= seconds;
      enemy.phase += Math.sin(enemy.age * 1.7 + enemy.phase) * seconds;
      enemy.x += Math.cos(enemy.phase) * TRASH_BIN_SPEED * seconds;
      enemy.y += Math.sin(enemy.phase) * TRASH_BIN_SPEED * seconds;
      if (enemy.x < bounds.left || enemy.x > bounds.right) enemy.phase = Math.PI - enemy.phase;
      if (enemy.y < bounds.top || enemy.y > bounds.bottom) enemy.phase = -enemy.phase;
      enemy.x = clamp(enemy.x, bounds.left, bounds.right);
      enemy.y = clamp(enemy.y, bounds.top, bounds.bottom);
      if (enemy.binWait > 1e-9) return;
      const claimed = new Set([...this.trashBinClaims.keys()].map(id => {
        const brick = this.bricks[id];
        return brick.absorbedBy ?? brick.id;
      }));
      const protectedGroups = new Set();
      for (const member of this.bricks) {
        if (member.absorbedBy !== null && hasNonSlimeSurface(member)) protectedGroups.add(member.absorbedBy);
      }
      const candidates = this.bricks.filter(brick => eligible(brick) && !claimed.has(brick.id) && !protectedGroups.has(brick.id));
      if (!candidates.length) { enemy.binWait = 3 + this.random() * 2; return; }
      const ready = candidates.filter(brick => !(enemy.binBlockedUntil.get(brick.id) > enemy.age));
      if (!ready.length) { enemy.binWait = .5; return; }
      let available = ready.filter(brick => !enemy.binBlockedTargets.has(brick.id));
      if (!available.length) {
        enemy.binBlockedTargets.clear();
        available = ready.filter(brick => brick.id !== enemy.binLastBlockedTarget);
        if (!available.length) available = ready;
      }
      const brick = available[Math.floor(this.random() * available.length)];
      const camera = this.camera();
      const part = this.brickParts().find(part => part.id === brick.id && part.sourceId !== undefined
        && (!this.level.autoscroll || this.entityIntersectsBounds(part, camera)));
      const edge = brickRegions(this.bricks, this.width, this.height).get(part.sourceId).edge;
      const outward = { top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 },
        left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[edge];
      const point = {
        x: outward.x ? part.x + part.w / 2 - outward.x * part.w / 2
          : clamp(part.x + part.w / 2, bounds.left, bounds.right),
        y: outward.y ? part.y + part.h / 2 - outward.y * part.h / 2
          : clamp(part.y + part.h / 2, bounds.top, bounds.bottom),
      };
      enemy.binTarget = brick.id;
      enemy.binColor = ['red', 'green', 'blue'][Math.floor(this.random() * 3)];
      enemy.binAngle = Math.atan2(-outward.x, outward.y);
      enemy.binTurnDistance = boardDimensions(this.portrait, this.scale).pitch;
      const opening = { x: 21 * outward.y, y: -21 * outward.x };
      enemy.binDestination = {
        x: clamp(point.x - outward.x * 26 - opening.x, bounds.left, bounds.right),
        y: clamp(point.y - outward.y * 26 - opening.y, bounds.top, bounds.bottom),
      };
      enemy.binPourPoint = {
        x: outward.x ? point.x : enemy.binDestination.x + opening.x,
        y: outward.y ? point.y : enemy.binDestination.y + opening.y,
      };
      this.trashBinClaims.set(brick.id, enemy);
      enemy.binState = 'travel';
      enemy.binRoute = null;
      enemy.binRouteRetry = 0;
      enemy.binProgressTime = 0;
      enemy.binProgress = 0;
      return;
    }
    if (enemy.binState !== 'recover') {
      const destination = enemy.binDestination;
      const dx = destination.x - enemy.x, dy = destination.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 1e-6) {
        if (enemy.binState !== 'travel') {
          enemy.binState = 'travel';
          enemy.binPhaseTime = 0;
          enemy.binPourTime = 0;
          enemy.binTilt = 0;
        }
        const remaining = this.moveTrashBin(enemy, seconds, navigation ?? this.trashBinNavigation(enemy));
        if (remaining === null) return;
        seconds = remaining;
      }
      if (enemy.binState === 'travel') {
        enemy.binState = 'prepare';
        enemy.binPhaseTime = 0;
      }
    }
    if (enemy.binState === 'prepare') {
      const step = Math.min(seconds, transitionDuration - enemy.binPhaseTime);
      enemy.binPhaseTime += step;
      seconds -= step;
      enemy.binTilt = Math.min(1, enemy.binPhaseTime / transitionDuration);
      if (enemy.binPhaseTime < transitionDuration - 1e-9) return;
      enemy.binState = 'pour';
      enemy.binTilt = 1;
    }
    if (enemy.binState === 'pour') {
      const step = Math.min(seconds, 3 - enemy.binPourTime);
      enemy.binPourTime += step;
      seconds -= step;
      if (enemy.binPourTime < 3 - 1e-9) return;
      this.slimeBrick(this.bricks[enemy.binTarget], enemy.binColor);
      this.releaseTrashBinTarget(enemy);
      enemy.binState = 'recover';
      enemy.binPhaseTime = 0;
    }
    if (enemy.binState === 'recover') {
      enemy.binPhaseTime += seconds;
      enemy.binTilt = Math.max(0, 1 - enemy.binPhaseTime / transitionDuration);
      if (enemy.binPhaseTime >= transitionDuration - 1e-9) this.initializeTrashBin(enemy);
    }
  }

  updateRoboCowFacing(enemy, seconds) {
    const b = this.bounds(), w = b.right - b.left, h = b.bottom - b.top;
    const perimeter = 2 * (w + h), d = ((enemy.distance % perimeter) + perimeter) % perimeter;
    const target = d < w ? Math.PI : d < w + h ? -Math.PI / 2 : d < 2 * w + h ? 0 : Math.PI / 2;
    if (seconds === undefined || !Number.isFinite(enemy.facingAngle)) {
      enemy.facingAngle = target;
      return;
    }
    const delta = Math.atan2(Math.sin(target - enemy.facingAngle), Math.cos(target - enemy.facingAngle));
    const step = Math.PI / 2 / .12 * seconds;
    enemy.facingAngle += Math.max(-step, Math.min(step, delta));
  }

  chooseCowWalkDistance(enemy) {
    const stepsByRoll = [2, 3, 3, 4, 4, 4, 4, 5, 5, 6];
    const steps = stepsByRoll[Math.min(9, Math.floor(this.random() * stepsByRoll.length))];
    const b = this.bounds(), perimeter = 2 * (b.right - b.left + b.bottom - b.top);
    enemy.cowWalkRemaining = steps * perimeter / this.perimeter.length;
    enemy.cowTargetIndex = null;
    enemy.cowTargetId = null;
  }

  updateRoboCowFear(enemy) {
    const afraid = this.maskActive;
    if (afraid && !enemy.afraid) {
      enemy.cowEating = false;
      enemy.cowEatTime = 0;
      enemy.cowTargetIndex = null;
      enemy.cowTargetId = null;
      enemy.cowWalkRemaining = 0;
    } else if (!afraid && enemy.afraid) {
      this.chooseCowWalkDistance(enemy);
    }
    enemy.afraid = afraid;
  }

  updateRoboCow(enemy, seconds) {
    if (enemy.cowEating) {
      enemy.cowEatTime += seconds;
      if (enemy.cowEatTime >= COW_EAT_DURATION - 1e-9) {
        const brick = this.bricks[enemy.cowTargetId];
        if (brick && !['cinder', 'goal'].includes(brick.kind)) this.convertBrickToCinder(brick, this.brickParts());
        enemy.cowEating = false;
        enemy.cowEatTime = 0;
        this.chooseCowWalkDistance(enemy);
      }
      this.placeWheel(enemy);
      return;
    }
    const b = this.bounds(), w = b.right - b.left, h = b.bottom - b.top, perimeter = 2 * (w + h);
    const corners = [0, w, w + h, 2 * w + h];
    const fences = this.barrierParts();
    const centers = this.perimeter.map(id => this.perimeterBrickDistance(id));
    let remaining = COW_SPEED * seconds;
    this.placeWheel(enemy);
    while (remaining > 1e-9) {
      const direction = enemy.cowDirection;
      const d = ((enemy.distance % perimeter) + perimeter) % perimeter;
      const cornerDistance = Math.min(...corners.map(corner => {
        const gap = ((corner - d) * direction % perimeter + perimeter) % perimeter;
        return gap > 1e-9 ? gap : perimeter;
      }));
      const centerDistance = enemy.cowWalkRemaining > 1e-9 ? Infinity : Math.min(...centers.map(center => {
        const gap = ((center - d) * direction % perimeter + perimeter) % perimeter;
        return Math.min(gap, perimeter - gap) < 1e-9 ? 0 : gap;
      }));
      if (centerDistance === 0) break;
      const step = Math.min(remaining, cornerDistance,
        enemy.cowWalkRemaining > 1e-9 ? enemy.cowWalkRemaining : centerDistance);
      const old = { x: enemy.x, y: enemy.y, distance: enemy.distance };
      enemy.distance += direction * step;
      this.placeWheel(enemy);
      this.blockEnemyWithBarriers(enemy, old, fences);
      if (enemy.type !== 'robo-koshi') this.blockEnemyWithObstructions(enemy, old);
      const traveled = Math.min(step, Math.max(0, direction * (enemy.distance - old.distance)));
      enemy.cowWalkRemaining = Math.max(0, enemy.cowWalkRemaining - traveled);
      remaining -= traveled;
      if (enemy.cowDirection !== direction || traveled < step - 1e-9) break;
      if (step === centerDistance) break;
    }
    if (enemy.cowWalkRemaining > 1e-9) return;
    const d = ((enemy.distance % perimeter) + perimeter) % perimeter;
    const index = centers.findIndex(center => {
      const gap = Math.abs(center - d);
      return Math.min(gap, perimeter - gap) < 1e-9;
    });
    if (index === -1) return;
    const section = this.bricks[this.perimeter[index]];
    const brick = this.bricks[section.absorbedBy ?? section.id];
    if (['cinder', 'goal'].includes(brick.kind)) this.chooseCowWalkDistance(enemy);
    else {
      enemy.cowTargetIndex = index;
      enemy.cowTargetId = brick.id;
      enemy.cowEating = true;
      enemy.cowEatTime = 0;
    }
  }

  initializeRoboUnicorn(enemy) {
    enemy.unicornState = 'roam';
    enemy.unicornStateTime = 0;
    enemy.nextRestAt = enemy.age + 2 + this.random() * 2;
    enemy.angry = false;
    enemy.mouthOpen = false;
    enemy.facingAngle = enemy.phase ?? 0;
  }

  nearestFood(enemy) {
    return this.food.reduce((nearest, food) => !nearest
      || Math.hypot(food.x - enemy.x, food.y - enemy.y) < Math.hypot(nearest.x - enemy.x, nearest.y - enemy.y) ? food : nearest, null);
  }

  updateRoboUnicorn(enemy, seconds, bounds) {
    this.moveRoboUnicorn(enemy, seconds, bounds);
    enemy.facingAngle = rotateToward(enemy.facingAngle ?? enemy.phase ?? 0, enemy.phase ?? 0, 10 * seconds);
  }

  moveRoboUnicorn(enemy, seconds, bounds) {
    enemy.angry = this.food.length === 0;
    enemy.resting = false;
    enemy.mouthOpen = false;
    if (enemy.angry) {
      enemy.unicornState = 'roam';
      enemy.unicornStateTime = 0;
    } else if (enemy.unicornState === 'rest') {
      enemy.resting = true;
      enemy.unicornStateTime += seconds;
      const target = this.nearestFood(enemy);
      if (target) enemy.phase = rotateToward(enemy.phase, Math.atan2(target.y - enemy.y, target.x - enemy.x), 6 * seconds);
      if (enemy.unicornStateTime >= 1) {
        enemy.unicornState = 'charge';
        enemy.unicornStateTime = 0;
      }
    }
    if (!enemy.angry && enemy.unicornState === 'roam' && enemy.age >= enemy.nextRestAt) {
      enemy.unicornState = 'rest';
      enemy.unicornStateTime = 0;
      enemy.resting = true;
    }
    if (!enemy.resting) {
      let speed = enemy.angry ? 150 : 95;
      if (!enemy.angry && enemy.unicornState === 'charge') {
        const target = this.nearestFood(enemy);
        if (target) {
          enemy.mouthOpen = true;
          const heading = Math.atan2(target.y - enemy.y, target.x - enemy.x);
          enemy.phase = rotateToward(enemy.phase, heading, 9 * seconds);
          // Ease off while the food is well off-heading so the turning circle cannot orbit it.
          const offHeading = Math.abs(Math.atan2(Math.sin(heading - enemy.phase), Math.cos(heading - enemy.phase)));
          speed = 230 * Math.max(.3, Math.cos(Math.min(Math.PI / 2, offHeading)));
        } else {
          enemy.unicornState = 'roam';
          enemy.nextRestAt = enemy.age + 2 + this.random() * 2;
        }
      }
      if (!enemy.angry && enemy.unicornState !== 'charge') enemy.phase += Math.sin(enemy.age * 1.7 + enemy.phase) * seconds;
      enemy.x += Math.cos(enemy.phase) * speed * seconds;
      enemy.y += Math.sin(enemy.phase) * speed * seconds;
      if (enemy.x < bounds.left || enemy.x > bounds.right) enemy.phase = Math.PI - enemy.phase;
      if (enemy.y < bounds.top || enemy.y > bounds.bottom) enemy.phase = -enemy.phase;
      enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
      enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
    }
  }

  initializeSnakeTrail(enemy) {
    if (enemy.snakeTrail?.length) return;
    const direction = enemy.afraid ? enemy.fleeDirection ?? 1 : enemy.barrierDirection ?? 1;
    enemy.snakeTrail = Array.from({ length: 4 }, (_, index) => ({
      distance: enemy.distance - (3 - index) * 38 * direction,
      progress: -(3 - index) * 38,
    }));
    enemy.snakeProgress = 0;
  }

  snakeTrailPoint(enemy, progress) {
    const trail = enemy.snakeTrail;
    if (progress <= trail[0].progress) return trail[0].distance;
    let low = 1, high = trail.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (trail[middle].progress < progress) low = middle + 1;
      else high = middle;
    }
    const next = trail[low], previous = trail[low - 1], span = next.progress - previous.progress;
    return span > 0
      ? previous.distance + (next.distance - previous.distance) * ((progress - previous.progress) / span)
      : next.distance;
  }

  currentSnakeTrail(enemy) {
    this.initializeSnakeTrail(enemy);
    const trail = enemy.snakeTrail;
    const last = trail[trail.length - 1], delta = enemy.distance - last.distance;
    if (Math.abs(delta) <= 1e-9) return { trail, progress: enemy.snakeProgress, distance: enemy.distance };
    const progress = enemy.snakeProgress + Math.abs(delta);
    return { trail: [...trail, { distance: enemy.distance, progress }], progress, distance: enemy.distance };
  }

  translateSnakeTrail(enemy, distance) {
    if (Math.abs(distance) <= 1e-9) return;
    this.initializeSnakeTrail(enemy);
    for (const point of enemy.snakeTrail) point.distance += distance;
    enemy.distance += distance;
    this.placeWheel(enemy);
  }

  updateSnakeTrail(enemy) {
    this.initializeSnakeTrail(enemy);
    const trail = enemy.snakeTrail, last = trail[trail.length - 1];
    if (Math.abs(enemy.distance - last.distance) <= 1e-9) return;
    const delta = enemy.distance - last.distance;
    enemy.snakeProgress += Math.abs(delta);
    trail.push({ distance: enemy.distance, progress: enemy.snakeProgress });
    const cutoff = enemy.snakeProgress - 114;
    while (trail.length > 2 && trail[1].progress < cutoff) trail.shift();
  }

  snakeSegmentsAtDistance(enemy, distance) {
    const shift = distance - enemy.distance;
    return this.snakeSegments(enemy).map(segment => {
      if (Math.abs(shift) <= 1e-9) return segment;
      const moved = { ...segment, distance: segment.distance + shift };
      this.placeWheel(moved);
      return moved;
    });
  }

  snakeSegments(enemy) {
    return this.calculateSnakeSegments(enemy);
  }

  calculateSnakeSegments(enemy) {
    if (!Number.isFinite(enemy.distance)) return Array.from({ length: 4 }, (_, index) => ({
      x: enemy.x - index * 38, y: enemy.y, radius: 19, angle: 0, index,
    }));
    const current = this.currentSnakeTrail(enemy);
    const at = progress => {
      const segment = { distance: this.snakeTrailPoint({ ...enemy, snakeTrail: current.trail }, progress), radius: 19 };
      this.placeWheel(segment);
      return segment;
    };
    return Array.from({ length: 4 }, (_, index) => {
      const progress = current.progress - index * 38;
      const segment = { ...at(progress), index };
      const ahead = index === 0
        ? { distance: enemy.distance + (enemy.afraid ? enemy.fleeDirection ?? 1 : enemy.barrierDirection ?? 1) }
        : at(progress + 1);
      const behind = index === 0 ? segment : at(progress - 1);
      this.placeWheel(ahead);
      segment.angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);
      return segment;
    });
  }

  blockSnakeWithBarriers(enemy, old, fences) {
    if (!fences.length) return;
    const before = old.segments ?? this.snakeSegments({ ...enemy, distance: old.distance });
    const after = this.snakeSegments(enemy);
    if (after.some((segment, index) => fences.some(part => brickContact(before[index].x, before[index].y,
      segment.x - before[index].x, segment.y - before[index].y, segment.radius + (index ? 5 : 0), part) <= 1))) {
      enemy.distance = old.distance;
      enemy.barrierDirection = -(enemy.barrierDirection ?? 1);
      enemy.fleeDirection = -(enemy.fleeDirection ?? 1);
      this.placeWheel(enemy);
    }
    const clear = distance => this.snakeSegmentsAtDistance(enemy, distance).every(segment => fences.every(part => {
      const x = Math.max(part.x, Math.min(part.x + part.w, segment.x));
      const y = Math.max(part.y, Math.min(part.y + part.h, segment.y));
      return Math.hypot(segment.x - x, segment.y - y) >= segment.radius + (segment.index ? 5 : 0) - 1e-7;
    }));
    if (clear(enemy.distance)) return;
    // Find the nearest free placement of the entire body along the perimeter.
    const bounds = this.bounds(), w = bounds.right - bounds.left, h = bounds.bottom - bounds.top;
    const perimeter = 2 * (w + h), candidates = [];
    for (let index = 0; index < 4; index++) {
      const radius = 19 + (index ? 5 : 0), offset = index * 38;
      for (const part of fences) {
        const edges = [
          { fixed: bounds.top, min: bounds.left, max: bounds.right, start: 0, sign: 1, horizontal: true },
          { fixed: bounds.right, min: bounds.top, max: bounds.bottom, start: w, sign: 1, horizontal: false },
          { fixed: bounds.bottom, min: bounds.left, max: bounds.right, start: w + h, sign: -1, horizontal: true },
          { fixed: bounds.left, min: bounds.top, max: bounds.bottom, start: 2 * w + h, sign: -1, horizontal: false },
        ];
        for (const edge of edges) {
          const near = edge.horizontal ? part.y : part.x, far = near + (edge.horizontal ? part.h : part.w);
          const separation = Math.abs(edge.fixed - Math.max(near, Math.min(far, edge.fixed)));
          if (separation >= radius) continue;
          const extent = Math.sqrt(radius * radius - separation * separation);
          const low = (edge.horizontal ? part.x : part.y) - extent;
          const high = (edge.horizontal ? part.x + part.w : part.y + part.h) + extent;
          if (high < edge.min || low > edge.max) continue;
          for (const point of [Math.max(edge.min, low), Math.min(edge.max, high)]) {
            const distance = edge.start + (edge.sign > 0 ? point - edge.min : edge.max - point) + offset;
            candidates.push(distance - .01, distance + .01);
          }
        }
      }
    }
    const shifts = candidates.map(distance => ((distance - enemy.distance + perimeter / 2) % perimeter + perimeter) % perimeter - perimeter / 2)
      .sort((a, b) => Math.abs(a) - Math.abs(b));
    let shift = shifts.find(delta => clear(enemy.distance + delta));
    if (shift === undefined) {
      for (let offset = 4; offset <= perimeter / 2 + 4 && shift === undefined; offset += 4) {
        for (const direction of [1, -1]) if (clear(enemy.distance + direction * offset)) {
          shift = direction * offset;
          break;
        }
      }
    }
    if (shift !== undefined) {
      this.updateSnakeTrail(enemy);
      this.translateSnakeTrail(enemy, shift);
    }
  }

  isolatedLoveBugs(fences) {
    const bugs = this.robots.filter(enemy => enemy.type === 'robo-love-bug' && this.entityVisible(enemy));
    if (bugs.length < 2) return new Set(bugs);
    if (!fences.length) return new Set();
    const bounds = this.bounds();
    const walls = fences.map(part => ({
      left: Math.max(bounds.left, part.x), right: Math.min(bounds.right, part.x + part.w),
      top: Math.max(bounds.top, part.y), bottom: Math.min(bounds.bottom, part.y + part.h),
    })).filter(part => part.left < part.right && part.top < part.bottom);
    const key = JSON.stringify([bounds, walls]);
    let regions = this.loveBugRegions;
    if (regions?.key !== key) {
      // Coordinate compression preserves routes around fence ends, unlike a line-of-sight check.
      const xs = [...new Set([bounds.left, bounds.right, ...walls.flatMap(part => [part.left, part.right])])].sort((a, b) => a - b);
      const ys = [...new Set([bounds.top, bounds.bottom, ...walls.flatMap(part => [part.top, part.bottom])])].sort((a, b) => a - b);
      const width = xs.length - 1, height = ys.length - 1;
      const cells = new Int32Array(width * height);
      for (const wall of walls) {
        const right = xs.indexOf(wall.right), bottom = ys.indexOf(wall.bottom);
        for (let y = ys.indexOf(wall.top); y < bottom; y++) {
          cells.fill(-1, y * width + xs.indexOf(wall.left), y * width + right);
        }
      }
      let label = 0;
      for (let start = 0; start < cells.length; start++) {
        if (cells[start]) continue;
        const queue = [start];
        cells[start] = ++label;
        for (let index = 0; index < queue.length; index++) {
          const cell = queue[index], x = cell % width, y = Math.floor(cell / width);
          const neighbors = [];
          if (x > 0) neighbors.push(cell - 1);
          if (x + 1 < width) neighbors.push(cell + 1);
          if (y > 0) neighbors.push(cell - width);
          if (y + 1 < height) neighbors.push(cell + width);
          for (const next of neighbors) if (!cells[next]) {
            cells[next] = label;
            queue.push(next);
          }
        }
      }
      regions = this.loveBugRegions = { key, xs, ys, width, cells };
    }
    const regionFor = enemy => {
      const x = Math.max(0, regions.xs.findIndex((value, index) => index > 0 && enemy.x <= value) - 1);
      const y = Math.max(0, regions.ys.findIndex((value, index) => index > 0 && enemy.y <= value) - 1);
      return regions.cells[y * regions.width + x];
    };
    const counts = new Map(), labels = new Map();
    for (const bug of bugs) {
      const region = regionFor(bug);
      labels.set(bug, region);
      counts.set(region, (counts.get(region) ?? 0) + 1);
    }
    return new Set(bugs.filter(bug => labels.get(bug) > 0 && counts.get(labels.get(bug)) === 1));
  }

  initializeRoboCrab(enemy, direction) {
    const randomAxis = this.random() < .5 ? 'x' : 'y';
    enemy.crabAxis = direction === 'horizontal' ? 'x' : direction === 'vertical' ? 'y' : randomAxis;
    enemy.phase = (enemy.crabAxis === 'x' ? 0 : Math.PI / 2) + (this.random() < .5 ? 0 : Math.PI);
    enemy.crabFast = false;
    enemy.crabSpeedTime = 3 + this.random() * 12;
    enemy.crabStride = 0;
  }

  updateRoboCrab(enemy, seconds, fences) {
    const direction = (enemy.crabAxis === 'x' ? Math.cos(enemy.phase) : Math.sin(enemy.phase)) < 0 ? -1 : 1;
    enemy.phase = (enemy.crabAxis === 'x' ? 0 : Math.PI / 2) + (direction < 0 ? Math.PI : 0);
    enemy.resting = false;
    let remaining = seconds;
    while (remaining > 1e-9) {
      const step = Math.min(remaining, enemy.crabSpeedTime);
      const speed = enemy.crabFast ? 150 : 45;
      this.moveBall(enemy, step, fences, speed);
      enemy.crabStride += step * speed * .12;
      enemy.crabSpeedTime -= step;
      remaining -= step;
      if (enemy.crabSpeedTime <= 1e-9) {
        enemy.crabFast = !enemy.crabFast;
        enemy.crabSpeedTime = 3 + this.random() * 12;
      }
    }
  }

  moveBall(enemy, seconds, parts, speed = 120) {
    let remaining = seconds;
    const bounds = this.bounds();
    const obstacles = [...parts,
      { x: bounds.left - enemy.radius - 1, y: 0, w: 1, h: this.height },
      { x: bounds.right + enemy.radius, y: 0, w: 1, h: this.height },
      { x: 0, y: bounds.top - enemy.radius - 1, w: this.width, h: 1 },
      { x: 0, y: bounds.bottom + enemy.radius, w: this.width, h: 1 }];
    for (let bounce = 0; remaining > 1e-9 && bounce < 8; bounce++) {
      const dx = Math.cos(enemy.phase) * speed * remaining, dy = Math.sin(enemy.phase) * speed * remaining;
      let contact = Infinity, obstacle = null;
      for (const part of this.collisionCandidates(obstacles, enemy.x, enemy.y, dx, dy, enemy.radius)) {
        const time = brickContact(enemy.x, enemy.y, dx, dy, enemy.radius, part);
        if (time < contact) { contact = time; obstacle = part; }
      }
      if (!obstacle || contact > 1) { enemy.x += dx; enemy.y += dy; break; }
      enemy.x += dx * contact; enemy.y += dy * contact;
      const normal = brickNormal(enemy.x, enemy.y, obstacle);
      if (!normal) break;
      this.turnEnemyFromContact(enemy, normal.x, normal.y);
      enemy.x += normal.x * .01; enemy.y += normal.y * .01;
      remaining *= 1 - contact;
    }
    enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
    enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
  }

  moveAfraidEnemy(enemy, seconds) {
    const bounds = this.bounds();
    const angle = Math.hypot(enemy.x - this.cat.x, enemy.y - this.cat.y) < 1e-9
      ? enemy.phase : Math.atan2(enemy.y - this.cat.y, enemy.x - this.cat.x);
    enemy.phase = angle;
    enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x + Math.cos(angle) * FEAR_SPEED * seconds));
    enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y + Math.sin(angle) * FEAR_SPEED * seconds));
    if (enemy.type === 'ram') enemy.facingAngle = rotateToward(enemy.facingAngle, angle - Math.PI / 2, 4.5 * seconds);
  }

  steerKeyCarrierOnScreen(enemy, seconds) {
    if (!this.level.autoscroll || !carriedItemTypes(enemy).includes('key')) return false;
    if (this.entityVisible(enemy)) enemy.keyCarrierSeenOnScreen = true;
    if (!enemy.keyCarrierSeenOnScreen || enemy.asleep || enemy.afraid || enemy.catLadyBeam
      || ['wheel', 'snake', 'robo-cow', 'goalie', 'striker', 'robo-koshi', 'robo-crab',
        'ball', 'robo-love-bug', 'boss', 'tom-frog'].includes(enemy.type)) return false;
    if ((enemy.type === 'ram' && enemy.state !== 'wander')
      || (enemy.type === 'robo-unicorn' && !enemy.angry && enemy.unicornState !== 'roam')
      || (enemy.type === 'robo-moon' && enemy.moonState !== 'wander')
      || (enemy.type === 'robo-sharpshooter' && enemy.sharpshooterState !== 'wander')
      || (enemy.type === 'robo-cat-lady' && enemy.catLadyState !== 'wander')
      || (enemy.type === 'robo-trash-bin' && (enemy.binState !== 'roam' || enemy.binYield))
      || (enemy.type === 'jackolantern' && enemy.stompTimer <= .5)) return false;
    const camera = this.camera();
    const marginX = camera.width * .2, marginY = camera.height * .2;
    const x = Math.max(camera.x + marginX, Math.min(camera.x + camera.width - marginX, enemy.x));
    const y = Math.max(camera.y + marginY, Math.min(camera.y + camera.height - marginY, enemy.y));
    if (Math.hypot(x - enemy.x, y - enemy.y) < 1e-9) return false;
    const field = enemy.type === 'ram' ? 'angle' : 'phase';
    enemy[field] = rotateToward(enemy[field], Math.atan2(y - enemy.y, x - enemy.x), 10 * seconds);
    return true;
  }

  moveAfraidWheel(enemy, seconds) {
    const distance = enemy.distance;
    const candidates = [-1, 1].map(direction => {
      const probe = { ...enemy, distance: distance + direction * FEAR_SPEED * Math.max(seconds, .05) };
      this.placeWheel(probe);
      return { direction, separation: Math.hypot(probe.x - this.cat.x, probe.y - this.cat.y) };
    });
    if (Math.abs(candidates[0].separation - candidates[1].separation) > 1e-6) {
      enemy.fleeDirection = candidates[0].separation > candidates[1].separation ? -1 : 1;
    }
    enemy.distance += (enemy.fleeDirection ?? 1) * FEAR_SPEED * seconds;
    this.placeWheel(enemy);
  }

  moveRam(enemy, seconds, parts) {
    let remaining = seconds, bounces = 0;
    while (remaining > 1e-9 && bounces < 4) {
      const dx = Math.cos(enemy.angle) * enemy.speed * remaining;
      const dy = Math.sin(enemy.angle) * enemy.speed * remaining;
      let contact = Infinity, obstacle = null;
      for (const part of this.collisionCandidates(parts, enemy.x, enemy.y, dx, dy, enemy.radius)) {
        const time = brickContact(enemy.x, enemy.y, dx, dy, enemy.radius, part);
        if (time < contact) { contact = time; obstacle = part; }
      }

      if (!obstacle || contact > 1) {
        enemy.x += dx; enemy.y += dy;
        break;
      }
      enemy.x += dx * contact;
      enemy.y += dy * contact;
      const normal = brickNormal(enemy.x, enemy.y, obstacle);
      if (!normal) break;
      enemy.x += normal.x * .01;
      enemy.y += normal.y * .01;
      const vx = Math.cos(enemy.angle), vy = Math.sin(enemy.angle);
      const incoming = vx * normal.x + vy * normal.y;
      enemy.angle = Math.atan2(vy - 2 * incoming * normal.y, vx - 2 * incoming * normal.x);
      enemy.speed *= .78;
      remaining *= 1 - contact;
      bounces++;
    }
  }

  barrierSegments() {
    if (!this.barriers.length) return [];
    const parts = this.brickParts();
    const regions = brickRegions(this.bricks, this.width, this.height);
    return this.barriers.filter(fence => this.bricks[fence.id].barrier
      && this.bricks[fence.id].absorbedBy === null).map(fence => {
      const members = parts.filter(part => part.id === fence.id);
      const left = Math.min(...members.map(part => part.x)), right = Math.max(...members.map(part => part.x + part.w));
      const top = Math.min(...members.map(part => part.y)), bottom = Math.max(...members.map(part => part.y + part.h));
      const edge = regions.get(fence.id).edge;
      const nx = edge === 'left' ? 1 : edge === 'right' ? -1 : 0;
      const ny = edge === 'top' ? 1 : edge === 'bottom' ? -1 : 0;
      const x = nx ? nx > 0 ? right : left : (left + right) / 2;
      const y = ny ? ny > 0 ? bottom : top : (top + bottom) / 2;
      return { ...fence, x, y, nx, ny, endX: x + nx * fence.length, endY: y + ny * fence.length };
    });
  }

  barrierParts() {
    return this.barrierSegments().filter(fence => fence.length > 1e-9).map(fence => ({
      id: fence.id, barrier: true,
      x: Math.min(fence.x, fence.endX) - (fence.ny ? 2 : 0),
      y: Math.min(fence.y, fence.endY) - (fence.nx ? 2 : 0),
      w: fence.nx ? fence.length : 4, h: fence.ny ? fence.length : 4,
    }));
  }

  updateBarriers(seconds) {
    if (!this.barriers.length) return;
    this.barriers = this.barriers.filter(fence => this.bricks[fence.id].barrier
      && this.bricks[fence.id].absorbedBy === null);
    const parts = this.brickParts();
    for (const fence of this.barriers) {
      if (!fence.extending) { fence.length = Math.max(0, fence.length - 180 * seconds); continue; }
      const segment = this.barrierSegments().find(segment => segment.id === fence.id);
      const distance = Math.hypot(this.width, this.height);
      let limit = Math.max(0, segment.nx > 0 ? this.width - segment.x
        : segment.nx < 0 ? segment.x : segment.ny > 0 ? this.height - segment.y : segment.y);
      for (const part of [...parts, ...this.barrierParts()]) {
        if (part.id === fence.id) continue;
        if (segment.x >= part.x && segment.x <= part.x + part.w
          && segment.y >= part.y && segment.y <= part.y + part.h) {
          limit = 0;
          continue;
        }
        const contact = brickContact(segment.x, segment.y, segment.nx * distance,
          segment.ny * distance, 0, part);
        if (contact <= 1) limit = Math.min(limit, contact * distance);
      }
      fence.length = Math.min(limit, fence.length + 180 * seconds);
    }
  }

  blockEnemyWithBarriers(enemy, old, parts) {
    const dx = enemy.x - old.x, dy = enemy.y - old.y;
    if (!dx && !dy) return;
    let contact = Infinity, obstacle = null;
    for (const part of this.collisionCandidates(parts, old.x, old.y, dx, dy, enemy.radius)) {
      const time = brickContact(old.x, old.y, dx, dy, enemy.radius, part);
      if (time < contact) { contact = time; obstacle = part; }
    }

    if (!obstacle || contact > 1) return;
    enemy.x = old.x + dx * contact; enemy.y = old.y + dy * contact;
    const normal = brickNormal(enemy.x, enemy.y, obstacle);
    if (!normal) return;
    enemy.x += normal.x * .01; enemy.y += normal.y * .01;
    const angle = Math.atan2(dy, dx);
    const incoming = Math.cos(angle) * normal.x + Math.sin(angle) * normal.y;
    const reflected = Math.atan2(Math.sin(angle) - 2 * incoming * normal.y,
      Math.cos(angle) - 2 * incoming * normal.x);
    if (enemy.type === 'robo-cow') {
      enemy.distance = old.distance + (enemy.distance - old.distance) * contact;
      enemy.cowDirection = -(enemy.cowDirection ?? 1);
      enemy.fleeDirection = -(enemy.fleeDirection ?? 1);
      this.placeWheel(enemy);
    } else if (enemy.type === 'wheel') {
      enemy.distance = old.distance;
      this.placeWheel(enemy);
      enemy.barrierDirection = -(enemy.barrierDirection ?? 1);
      enemy.fleeDirection = -(enemy.fleeDirection ?? 1);
    } else if (enemy.type === 'robo-crab' && !enemy.afraid) this.turnEnemyFromContact(enemy, normal.x, normal.y);
    else if (enemy.type === 'ram' && !enemy.afraid) enemy.angle = reflected;
    else enemy.phase = reflected;
  }

  blockEnemyWithBumpers(enemy, old) {
    const dx = enemy.x - old.x, dy = enemy.y - old.y;
    if (!dx && !dy) return;
    let contact = Infinity, bumper = null;
    for (const obstacle of this.bumpers) {
      const time = circleContact(old.x - obstacle.x, old.y - obstacle.y, dx, dy,
        enemy.radius + obstacle.radius);
      if (time < contact) { contact = time; bumper = obstacle; }
    }
    if (!bumper || contact > 1) return;
    const x = old.x + dx * contact, y = old.y + dy * contact;
    const distance = Math.hypot(x - bumper.x, y - bumper.y);
    const normal = distance > 1e-9 ? { x: (x - bumper.x) / distance, y: (y - bumper.y) / distance }
      : { x: -dx / Math.hypot(dx, dy), y: -dy / Math.hypot(dx, dy) };
    const angle = enemy.type === 'ram' && !enemy.afraid ? enemy.angle : enemy.phase;
    const incoming = Math.cos(angle) * normal.x + Math.sin(angle) * normal.y;
    if (incoming >= -1e-9) return;
    enemy.x = bumper.x + normal.x * (enemy.radius + bumper.radius + .01);
    enemy.y = bumper.y + normal.y * (enemy.radius + bumper.radius + .01);
    const reflected = Math.atan2(Math.sin(angle) - 2 * incoming * normal.y,
      Math.cos(angle) - 2 * incoming * normal.x);
    if (enemy.type === 'robo-crab' && !enemy.afraid) this.turnEnemyFromContact(enemy, normal.x, normal.y);
    else if (enemy.type === 'ram' && !enemy.afraid) enemy.angle = reflected;
    else enemy.phase = reflected;
  }

  clearBarrierOverlap(actor, parts) {
    const bounds = actor.type && !Object.hasOwn(OBJECTS, actor.type) && parts.length ? this.bounds() : null;
    for (const part of parts) {
      const x = Math.max(part.x, Math.min(part.x + part.w, actor.x));
      const y = Math.max(part.y, Math.min(part.y + part.h, actor.y));
      const dx = actor.x - x, dy = actor.y - y, distance = Math.hypot(dx, dy);
      if (distance >= actor.radius) continue;
      let nx, ny, depth;
      if (distance > 1e-9 && (!bounds
        || (actor.x + dx / distance * (actor.radius - distance + .01) >= bounds.left
          && actor.x + dx / distance * (actor.radius - distance + .01) <= bounds.right
          && actor.y + dy / distance * (actor.radius - distance + .01) >= bounds.top
          && actor.y + dy / distance * (actor.radius - distance + .01) <= bounds.bottom))) {
        nx = dx / distance; ny = dy / distance; depth = actor.radius - distance;
      } else {
        const sides = [
          { nx: -1, ny: 0, depth: actor.x - part.x + actor.radius },
          { nx: 1, ny: 0, depth: part.x + part.w - actor.x + actor.radius },
          { nx: 0, ny: -1, depth: actor.y - part.y + actor.radius },
          { nx: 0, ny: 1, depth: part.y + part.h - actor.y + actor.radius },
        ].filter(side => !bounds
          || (actor.x + side.nx * (side.depth + .01) >= bounds.left
            && actor.x + side.nx * (side.depth + .01) <= bounds.right
            && actor.y + side.ny * (side.depth + .01) >= bounds.top
            && actor.y + side.ny * (side.depth + .01) <= bounds.bottom))
          .sort((a, b) => a.depth - b.depth);
        // In a fully enclosed pocket, containment takes priority over separation.
        if (!sides.length) continue;
        ({ nx, ny, depth } = sides[0]);
      }
      actor.x += nx * (depth + .01); actor.y += ny * (depth + .01);
      if (['wheel', 'robo-cow'].includes(actor.type)) {
        const bounds = this.bounds(), w = bounds.right - bounds.left, h = bounds.bottom - bounds.top;
        if (Math.abs(nx) > Math.abs(ny)) {
          actor.x = Math.max(bounds.left, Math.min(bounds.right, actor.x));
          const top = Math.abs(actor.y - bounds.top) < Math.abs(actor.y - bounds.bottom);
          actor.distance = top ? actor.x - bounds.left : w + h + bounds.right - actor.x;
        } else {
          actor.y = Math.max(bounds.top, Math.min(bounds.bottom, actor.y));
          const left = Math.abs(actor.x - bounds.left) < Math.abs(actor.x - bounds.right);
          actor.distance = left ? 2 * w + h + bounds.bottom - actor.y : w + actor.y - bounds.top;
        }
        this.placeWheel(actor);
      }
      if (Number.isFinite(actor.vx) && Number.isFinite(actor.vy)) {
        const incoming = actor.vx * nx + actor.vy * ny;
        if (incoming < 0) { actor.vx -= 2 * incoming * nx; actor.vy -= 2 * incoming * ny; }
      }
    }
    if (bounds) {
      actor.x = Math.max(bounds.left, Math.min(bounds.right, actor.x));
      actor.y = Math.max(bounds.top, Math.min(bounds.bottom, actor.y));
    }
  }

  updateRam(enemy, seconds, parts) {
    if (enemy.state === 'targeting') {
      enemy.stateTime += seconds;
      enemy.facingAngle = rotateToward(enemy.facingAngle, enemy.angle - Math.PI / 2, 4.5 * seconds);
      if (enemy.stateTime >= 1.05) {
        enemy.state = 'charging';
        enemy.stateTime = 0;
        enemy.speed = 520;
      }
      return;
    }
    if (enemy.state === 'charging') {
      const chargeTime = Math.min(seconds, Math.max(0, 1.5 - enemy.stateTime));
      this.moveRam(enemy, chargeTime, parts);
      enemy.facingAngle = rotateToward(enemy.facingAngle, enemy.angle - Math.PI / 2, 4.5 * seconds);
      enemy.stateTime += seconds;
      if (enemy.stateTime >= 1.5) {
        enemy.state = 'wander';
        enemy.stateTime = 0;
        enemy.wanderDuration = 2.5 + this.random() * 1.5;
        enemy.turnTime = .6 + this.random() * 1.4;
      }
      return;
    }
    enemy.stateTime += seconds;
    enemy.turnTime -= seconds;
    if (enemy.turnTime <= 0) {
      enemy.angle += (this.random() - .5) * Math.PI;
      enemy.turnTime = .7 + this.random() * 1.3;
    }
    enemy.angle += Math.sin(enemy.age * 1.7 + enemy.phase) * .2 * seconds;
    const bounds = this.bounds(), speed = 42;
    enemy.x += Math.cos(enemy.angle) * speed * seconds;
    enemy.y += Math.sin(enemy.angle) * speed * seconds;
    if (enemy.x < bounds.left || enemy.x > bounds.right) {
      enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
      enemy.angle = Math.PI - enemy.angle;
    }
    if (enemy.y < bounds.top || enemy.y > bounds.bottom) {
      enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
      enemy.angle = -enemy.angle;
    }
    if (enemy.stateTime >= enemy.wanderDuration) {
      enemy.state = 'targeting';
      enemy.stateTime = 0;
      enemy.targetX = this.cat.x;
      enemy.targetY = this.cat.y;
      enemy.angle = Math.atan2(enemy.targetY - enemy.y, enemy.targetX - enemy.x);
    }
    enemy.facingAngle = rotateToward(enemy.facingAngle, enemy.angle - Math.PI / 2, 4.5 * seconds);
  }

  updateRoboStar(enemy, dt, bounds) {
    let state = enemy.starState ?? 'float';
    let time = enemy.starTime ?? 0;
    while (dt > 1e-9) {
      const step = Math.min(dt, ROBO_STAR_DURATIONS[state] - time);
      if (state === 'float') {
        if (enemy.asleep) break;
        if (enemy.afraid) { this.moveAfraidEnemy(enemy, dt); break; }
        enemy.phase += Math.sin(time * 2) * step;
        enemy.x += Math.cos(enemy.phase) * 62 * step;
        enemy.y += Math.sin(enemy.phase) * 62 * step;
        if (enemy.x < bounds.left || enemy.x > bounds.right) enemy.phase = Math.PI - enemy.phase;
        if (enemy.y < bounds.top || enemy.y > bounds.bottom) enemy.phase = -enemy.phase;
        enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
        enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
      }
      dt -= step;
      time += step;
      if (time >= ROBO_STAR_DURATIONS[state] - 1e-9) {
        state = ROBO_STAR_PHASES[(ROBO_STAR_PHASES.indexOf(state) + 1) % ROBO_STAR_PHASES.length];
        time = 0;
      }
    }
    enemy.starState = state;
    enemy.starTime = time;
    enemy.starProgress = time / ROBO_STAR_DURATIONS[state];
  }

  applyRoboStarGravity(dt) {
    const cat = this.cat;
    if ((!cat.vx && !cat.vy) || this.bubbleTrap || this.catCircleTrap) return;
    let vx = 0, vy = 0;
    let bounds;
    for (const enemy of this.robots) {
      if (enemy.type !== 'robo-star' || this.enemyShocked(enemy)) continue;
      const time = enemy.starState === 'hole' ? Math.min(dt, ROBO_STAR_DURATIONS.hole - enemy.starTime)
        : enemy.starState === 'implode' ? Math.max(0, dt - (ROBO_STAR_DURATIONS.implode - enemy.starTime)) : 0;
      if (time <= 0) continue;
      if (this.level.autoscroll && !this.entityIntersectsBounds(enemy, bounds ??= this.simulationBounds())) continue;
      const dx = enemy.x - cat.x, dy = enemy.y - cat.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= cat.radius + enemy.radius) continue;
      const impulse = ROBO_STAR_PULL * time / (distance ** 2);
      vx += dx * impulse;
      vy += dy * impulse;
    }
    if (!vx && !vy) return;
    cat.vx += vx;
    cat.vy += vy;
    const speed = Math.hypot(cat.vx, cat.vy);
    if (speed > ROBO_STAR_MAX_SPEED) {
      cat.vx *= ROBO_STAR_MAX_SPEED / speed;
      cat.vy *= ROBO_STAR_MAX_SPEED / speed;
    }
  }

  turnEnemyFromContact(enemy, nx, ny) {
    if (this.enemyShocked(enemy) || enemy.catLadyBeam || ['wheel', 'snake', 'robo-cow'].includes(enemy.type) || (enemy.type === 'mouse' && enemy.resting)
      || (!enemy.afraid && enemy.type === 'ram' && enemy.state === 'targeting')) return;
    const angle = enemy.type === 'ram' && !enemy.afraid ? enemy.angle : enemy.phase;
    const vx = Math.cos(angle), vy = Math.sin(angle);
    const incoming = vx * nx + vy * ny;
    if (incoming >= -1e-9) return;
    if (enemy.type === 'robo-crab' && !enemy.afraid) {
      enemy.phase += Math.PI;
      return;
    }
    const reflected = Math.atan2(vy - 2 * incoming * ny, vx - 2 * incoming * nx);
    if (enemy.type === 'ram' && !enemy.afraid) {
      enemy.angle = reflected;
      if (enemy.state === 'charging') enemy.speed *= .78;
    } else enemy.phase = reflected;
  }

  separateEnemyPair(a, b, nx, ny, overlap) {
    const bounds = this.bounds();
    const clamp = enemy => {
      enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
      enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
    };
    const shockedA = this.enemyShocked(a.owner ?? a), shockedB = this.enemyShocked(b.owner ?? b);
    const fixedA = shockedA || a.catLadyBeam || isBossType(a.type), fixedB = shockedB || b.catLadyBeam || isBossType(b.type);
    if (fixedA || fixedB) {
      if ((shockedA || shockedB || a.catLadyBeam || b.catLadyBeam) && fixedA && fixedB) return;
      const other = fixedA ? b : a, sign = fixedA ? -1 : 1;
      other.x += sign * nx * overlap; other.y += sign * ny * overlap;
      clamp(other);
      return;
    }
    const aPerimeter = ['wheel', 'snake', 'robo-cow'].includes(a.type), bPerimeter = ['wheel', 'snake', 'robo-cow'].includes(b.type);
    const aEating = a.type === 'robo-cow' && a.cowEating, bEating = b.type === 'robo-cow' && b.cowEating;
    if (aEating && bEating) return;
    if ((aEating || bEating) && !(aPerimeter && bPerimeter)) {
      const other = aEating ? b : a, sign = aEating ? -1 : 1;
      other.x += sign * nx * overlap; other.y += sign * ny * overlap;
      clamp(other);
      if (Math.hypot(a.x - b.x, a.y - b.y) < a.radius + b.radius) {
        const radius = a.radius + b.radius + 1e-7;
        other.x = Math.max(bounds.left + radius, Math.min(bounds.right - radius, other.x));
        other.y = Math.max(bounds.top + radius, Math.min(bounds.bottom - radius, other.y));
      }
      return;
    }
    if (a.type === 'robo-trash-bin' && b.type === 'robo-trash-bin') {
      const leader = this.trashBinHasPriority(a, b) ? a : b;
      const yielding = leader === a ? b : a, sign = yielding === a ? 1 : -1;
      const old = { x: yielding.x, y: yielding.y };
      const navigation = this.binCollisionNavigation ?? this.trashBinNavigation(yielding);
      const move = { x: yielding.x + nx * overlap * sign, y: yielding.y + ny * overlap * sign };
      if (this.trashBinRouteClear(old, move, navigation, [], 0)) { yielding.x = move.x; yielding.y = move.y; }
      const radius = a.radius + b.radius + 1e-7;
      if (Math.hypot(a.x - b.x, a.y - b.y) < radius) {
        let best = null;
        for (let i = 0; i < 32; i++) {
          const angle = i * Math.PI * 2 / 32;
          const x = leader.x + Math.cos(angle) * radius, y = leader.y + Math.sin(angle) * radius;
          if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) continue;
          if (!this.trashBinRouteClear(old, { x, y }, navigation, [], 0)) continue;
          const distance = Math.hypot(x - yielding.x, y - yielding.y);
          if (!best || distance < best.distance) best = { x, y, distance };
        }
        if (best) { yielding.x = best.x; yielding.y = best.y; }
      }
      return;
    }
    if (a.type === 'goalie' && b.type === 'goalie') {
      const leader = (a.goaliePushPriority ?? a.y) >= (b.goaliePushPriority ?? b.y) ? a : b;
      const yielding = leader === a ? b : a;
      const sign = yielding === a ? 1 : -1;
      yielding.x += nx * overlap * sign;
      yielding.y += ny * overlap * sign;
      clamp(yielding);
      const radius = a.radius + b.radius + 1e-7;
      if (Math.hypot(a.x - b.x, a.y - b.y) < radius) {
        const area = this.goalieArea(yielding);
        if (area) {
          const tangent = area.vertical ? yielding.y - leader.y : yielding.x - leader.x;
          const clearance = Math.sqrt(Math.max(0, radius * radius - tangent * tangent));
          if (area.vertical) yielding.x = leader.x + area.inward * clearance;
          else yielding.y = leader.y + area.inward * clearance;
          clamp(yielding);
        }
      }
      return;
    } else if (aPerimeter && bPerimeter) {
      const perimeter = 2 * (bounds.right - bounds.left + bounds.bottom - bounds.top);
      const ahead = ((b.distance - a.distance) % perimeter + perimeter) % perimeter;
      const behind = aEating ? b : bEating ? a : ahead > 0 && ahead < perimeter / 2 ? a : b;
      const distance = behind.distance;
      if (a.type === 'snake' || b.type === 'snake' || a.owner?.type === 'snake' || b.owner?.type === 'snake') {
        const other = behind === a ? b : a, radius = a.radius + b.radius + 1e-7;
        const w = bounds.right - bounds.left, h = bounds.bottom - bounds.top;
        // Solve separation along each straight edge instead of probing the route forty times.
        for (let edge = 0; edge < 5; edge++) {
          const d = ((behind.distance % perimeter) + perimeter) % perimeter;
          let tx, ty, remaining;
          if (d > 2 * w + h || d === 0) { tx = 0; ty = 1; remaining = d === 0 ? h : d - 2 * w - h; }
          else if (d > w + h) { tx = 1; ty = 0; remaining = d - w - h; }
          else if (d > w) { tx = 0; ty = -1; remaining = d - w; }
          else { tx = -1; ty = 0; remaining = d; }
          const x = behind.x - other.x, y = behind.y - other.y;
          const projection = x * tx + y * ty;
          const exit = -projection + Math.sqrt(Math.max(0, projection * projection - (x * x + y * y - radius * radius)));
          const offset = Math.min(remaining, Math.max(0, exit));
          behind.distance -= offset;
          this.placeWheel(behind);
          if (exit <= remaining) return;
        }
        return;
      }
      let low = 0, high = (a.radius + b.radius) * 2;
      for (let i = 0; i < 40; i++) {
        const offset = (low + high) / 2;
        behind.distance = distance - offset;
        this.placeWheel(behind);
        if (Math.hypot(a.x - b.x, a.y - b.y) < a.radius + b.radius + 1e-7) low = offset;
        else high = offset;
      }
      behind.distance = distance - high;
      this.placeWheel(behind);
      return;
    }
    if (aPerimeter || bPerimeter) {
      const wheel = aPerimeter ? a : b, other = wheel === a ? b : a;
      const radius = a.radius + b.radius + 1e-7;
      // Nudge inward, rather than trapping a roaming enemy between wheels at a corner.
      other.x = Math.max(bounds.left + radius, Math.min(bounds.right - radius, other.x));
      other.y = Math.max(bounds.top + radius, Math.min(bounds.bottom - radius, other.y));
    } else {
      a.x += nx * overlap / 2; a.y += ny * overlap / 2;
      b.x -= nx * overlap / 2; b.y -= ny * overlap / 2;
      clamp(a); clamp(b);
      const remaining = a.radius + b.radius - Math.hypot(a.x - b.x, a.y - b.y);
      if (remaining > 0) {
        a.x += nx * remaining; a.y += ny * remaining; clamp(a);
        const residual = a.radius + b.radius - Math.hypot(a.x - b.x, a.y - b.y);
        if (residual > 0) { b.x -= nx * residual; b.y -= ny * residual; clamp(b); }
      }
    }
  }

  resolveEnemyCollisions(previous) {
    const reacted = new Set();
    const binPositions = new Map();
    const react = (a, b, nx, ny, key) => {
      if (reacted.has(key)) return;
      reacted.add(key);
      this.turnEnemyFromContact(a, nx, ny);
      this.turnEnemyFromContact(b, -nx, -ny);
    };
    for (let i = 0; i < this.robots.length; i++) {
      for (let j = i + 1; j < this.robots.length; j++) {
        const a = this.robots[i], b = this.robots[j], oldA = previous.get(a), oldB = previous.get(b);
        if (a.type === 'robo-koshi' || b.type === 'robo-koshi' || frogAirborne(a) || frogAirborne(b)
          || roboStarAnchored(a) || roboStarAnchored(b)) continue;
        if (this.octopusSubmerged(a) || this.octopusSubmerged(b)) continue;
        // Goalie priority preserves the leader's full step; overlap resolution moves only the yielding guard.
        if (a.type === b.type && ['goalie', 'robo-trash-bin'].includes(a.type)) continue;
        const x = oldA.x - oldB.x, y = oldA.y - oldB.y, radius = a.radius + b.radius;
        const dx = a.x - b.x - x, dy = a.y - b.y - y;
        const length = dx * dx + dy * dy, incoming = x * dx + y * dy;
        const gap = x * x + y * y - radius * radius;
        const discriminant = incoming * incoming - length * gap;
        if (gap < -1e-7 || length < 1e-12 || incoming >= 0 || discriminant < 0) continue;
        const contact = (-incoming - Math.sqrt(discriminant)) / length;
        if (contact < -1e-9 || contact > 1) continue;
        const time = Math.max(0, contact);
        const nx = (x + dx * time) / radius, ny = (y + dy * time) / radius;
        react(a, b, nx, ny, i * this.robots.length + j);
        for (const [enemy, old] of [[a, oldA], [b, oldB]]) {
          if (['wheel', 'snake', 'robo-cow'].includes(enemy.type)) continue;
          enemy.x = old.x + (enemy.x - old.x) * time;
          enemy.y = old.y + (enemy.y - old.y) * time;
        }
      }
    }
    // Repeat separation so nudges also settle chains and coincident spawns.
    for (let pass = 0; pass < Math.max(64, this.robots.length * 32); pass++) {
      let overlaps = false;
      for (let i = 0; i < this.robots.length; i++) {
        for (let j = i + 1; j < this.robots.length; j++) {
          const a = this.robots[i], b = this.robots[j];
          if (this.enemyShocked(a) && this.enemyShocked(b)) continue;
          if (a.type === 'robo-koshi' || b.type === 'robo-koshi' || frogAirborne(a) || frogAirborne(b)
            || roboStarAnchored(a) || roboStarAnchored(b)) continue;
          if (this.octopusSubmerged(a) || this.octopusSubmerged(b)) continue;
          const x = a.x - b.x, y = a.y - b.y, distance = Math.hypot(x, y);
          const overlap = a.radius + b.radius - distance;
          if (overlap <= 1e-7) continue;
          const binPair = a.type === 'robo-trash-bin' && b.type === 'robo-trash-bin';
          if (binPair) {
            const key = i * this.robots.length + j;
            const position = [a.x, a.y, b.x, b.y].map(value => Math.round(value * 1e6)).join(',');
            const seen = binPositions.get(key) ?? new Set();
            // Stop both immovable pairs and chains cycling through the same positions.
            if (seen.has(position)) continue;
            seen.add(position);
            binPositions.set(key, seen);
          }
          overlaps = true;
          const angle = (i + j * this.robots.length) * 2.399963229728653;
          const nx = distance > 1e-9 ? x / distance : Math.cos(angle);
          const ny = distance > 1e-9 ? y / distance : Math.sin(angle);
          react(a, b, nx, ny, i * this.robots.length + j);
          this.separateEnemyPair(a, b, nx, ny, overlap + 1e-7);
        }
      }
      if (!overlaps) break;
    }
  }

  resolveSnakeBodyCollisions(previous) {
    const snakes = this.robots.filter(enemy => enemy.type === 'snake');
    if (!snakes.length || this.robots.length < 2) return;
    const geometry = new Map();
    const segmentsFor = enemy => {
      const cached = geometry.get(enemy);
      if (cached?.distance === enemy.distance) return cached.segments;
      if (cached) {
        const fresh = this.calculateSnakeSegments(enemy);
        for (const part of cached.segments) Object.assign(part, fresh[part.index], {
          radius: 19 + (part.index ? 5 : 0), type: 'wheel', owner: enemy,
        });
        cached.distance = enemy.distance;
        return cached.segments;
      }
      const segments = this.snakeSegments(enemy);
      for (const part of segments) {
        part.radius += part.index ? 5 : 0;
        part.type = 'wheel';
        part.owner = enemy;
      }
      geometry.set(enemy, { distance: enemy.distance, segments });
      return segments;
    };
    const nearby = (snake, other) => {
      const reach = 114 + 24 + (other.type === 'snake' ? 114 + 24 : other.radius);
      return (snake.x - other.x) ** 2 + (snake.y - other.y) ** 2 <= reach * reach;
    };
    const roaming = this.robots.filter(enemy => !['wheel', 'snake', 'robo-koshi'].includes(enemy.type)
      && !frogAirborne(enemy) && !roboStarAnchored(enemy));
    for (const snake of snakes) {
      if (!roaming.length) break;
      const before = previous.get(snake).segments ?? this.snakeSegments({ ...snake, distance: previous.get(snake).distance });
      for (const segment of segmentsFor(snake).slice(1)) {
        for (const other of roaming) {
          if (this.enemyShocked(other) || (other.type === 'robo-cow' && other.cowEating)) continue;
          const old = previous.get(other), oldSegment = before[segment.index];
          const x = old.x - oldSegment.x, y = old.y - oldSegment.y;
          const dx = other.x - segment.x - x, dy = other.y - segment.y - y;
          const radius = other.radius + segment.radius, contact = circleContact(x, y, dx, dy, radius);
          if (contact > 1) continue;
          const nx = (x + dx * contact) / radius, ny = (y + dy * contact) / radius;
          this.turnEnemyFromContact(other, nx, ny);
          other.x = old.x + (other.x - old.x) * contact;
          other.y = old.y + (other.y - old.y) * contact;
        }
      }
    }
    for (let pass = 0; pass < 8; pass++) {
      let overlaps = false;
      for (const snake of snakes) {
        const others = this.robots.filter(enemy => enemy !== snake && enemy.type !== 'robo-koshi' && !frogAirborne(enemy) && nearby(snake, enemy));
        if (!others.length) continue;
        for (const segment of segmentsFor(snake).slice(1)) {
          for (const actor of others) for (const other of actor.type === 'snake' ? segmentsFor(actor) : [actor]) {
            const x = segment.x - other.x, y = segment.y - other.y, distance = Math.hypot(x, y);
            const radius = segment.radius, overlap = radius + other.radius - distance;
            if (overlap <= 1e-7) continue;
            overlaps = true;
            const nx = distance > 1e-9 ? x / distance : Math.cos(segment.angle + Math.PI / 2);
            const ny = distance > 1e-9 ? y / distance : Math.sin(segment.angle + Math.PI / 2);
            const probe = { ...segment, radius, type: 'wheel' };
            const oldOtherDistance = other.distance;
            this.turnEnemyFromContact(other, -nx, -ny);
            this.separateEnemyPair(probe, other, nx, ny, overlap);
            snake.distance += probe.distance - segment.distance;
            this.placeWheel(snake);
            if (other.owner) {
              other.owner.distance += other.distance - oldOtherDistance;
              this.placeWheel(other.owner);
            }
          }
        }
      }
      if (!overlaps) break;
    }
  }

  dropWeapon(expired = false) {
    const swing = [...this.weaponAttacks].reverse().find(attack => attack.age < .18 && !attack.weaponExpired);
    const age = swing?.type === this.weapon.type ? swing.age : null;
    this.weaponDrops.push({
      x: this.cat.x + 30, y: this.cat.y - 20, type: this.weapon.type, age: 0,
      angle: age === null ? 0 : Math.sin(age / .18 * Math.PI) * Math.PI / 4,
      ...(expired ? { expired: true } : {}),
      ...(WEAPONS[this.weapon.type].axe ? {
        handleRemaining: expired ? 0 : Math.max(0, Math.min(1,
          (this.weapon.expires - this.elapsed) / WEAPONS[this.weapon.type].seconds)),
      } : {}),
    });
    if (expired && age !== null) swing.weaponExpired = true;
    this.weapon = null;
    this.ropeDart = null;
  }

  updateRopeDart(dt, previous) {
    const dart = this.ropeDart;
    if (!dart) return;
    if (dart.phase === 'returning') {
      const dx = this.cat.x - dart.x, dy = this.cat.y - dart.y;
      const distance = Math.hypot(dx, dy);
      const travel = Math.min(distance, ROPE_DART_SPEED * dt);
      if (distance > 0) {
        dart.x += dx / distance * travel; dart.y += dy / distance * travel;
      }
      if (distance - travel <= this.cat.radius + ROPE_DART_RADIUS) this.collectRopeDart();
      return;
    }
    if (dart.phase !== 'flying') return;
    const launchContacts = dart.launchContacts ?? new Set();
    for (const object of launchContacts) {
      if (obstructionSurface(dart.x, dart.y, object).gap > this.cat.radius + 1e-6) launchContacts.delete(object);
    }
    const dx = dart.direction.x * ROPE_DART_SPEED * dt, dy = dart.direction.y * ROPE_DART_SPEED * dt;
    const edge = Math.min(
      dx > 0 ? (this.width - ROPE_DART_RADIUS - dart.x) / dx : dx < 0 ? (ROPE_DART_RADIUS - dart.x) / dx : Infinity,
      dy > 0 ? (this.height - ROPE_DART_RADIUS - dart.y) / dy : dy < 0 ? (ROPE_DART_RADIUS - dart.y) / dy : Infinity);
    const stop = Math.max(0, Math.min(edge,
      this.hazardObstacleTime(dart, dx, dy, ROPE_DART_RADIUS, this.brickParts(), launchContacts)));
    const fraction = Math.min(1, stop);
    for (const item of [...this.itemCases]) {
      const time = circleContact(dart.x - item.x, dart.y - item.y, dx, dy, ROPE_DART_RADIUS + item.radius);
      if (time <= fraction) this.breakItemCase(item);
    }
    for (const enemy of [...this.robots]) {
      const old = previous.get(enemy) ?? enemy;
      const time = circleContact(dart.x - old.x, dart.y - old.y,
        dx - (enemy.x - old.x), dy - (enemy.y - old.y), ROPE_DART_RADIUS + enemy.radius);
      if (time > fraction || dart.hit.has(enemy)) continue;
      dart.hit.add(enemy);
      this.damageRangedEnemy(enemy);
    }
    dart.x += dx * fraction; dart.y += dy * fraction;
    if (stop <= 1) {
      dart.phase = 'pulling';
      const object = this.obstructions.find(obstruction => !launchContacts.has(obstruction)
        && obstructionSurface(dart.x, dart.y, obstruction).gap <= ROPE_DART_RADIUS + 1e-6)
        ?? this.bumpers.find(bumper => !launchContacts.has(bumper)
          && Math.hypot(dart.x - bumper.x, dart.y - bumper.y) <= ROPE_DART_RADIUS + bumper.radius + 1e-6);
      if (object) dart.attachment = { object, x: object.x, y: object.y };
    }
  }

  moveAttachedRopeDart() {
    const dart = this.ropeDart, attachment = dart?.attachment;
    if (!attachment) return;
    const { object } = attachment;
    if (!this.obstructions.includes(object) && !this.bumpers.includes(object)) {
      delete dart.attachment;
      dart.phase = 'returning';
      return;
    }
    dart.x += object.x - attachment.x;
    dart.y += object.y - attachment.y;
    attachment.x = object.x; attachment.y = object.y;
  }

  collectRopeDart() {
    const returning = this.ropeDart?.phase === 'returning';
    this.ropeDart = null;
    if (!returning) {
      this.cat.vx = 0; this.cat.vy = 0;
      this.target = null;
      this.conveyorRide = null;
    }
    if (this.weapon && WEAPONS[this.weapon.type].ropeDart && this.weapon.uses === 0) this.dropWeapon(true);
  }

  combat(dt, startX, startY) {
    this.clearBlockedPickups();
    this.updateMoonTides(dt, startX, startY);
    if (this.weapon && this.weapon.expires <= this.elapsed + 1e-9) this.dropWeapon(true);
    this.strikeItemCases(startX, startY);
    const collected = [];
    const dx = this.cat.x - startX, dy = this.cat.y - startY, length = Math.hypot(dx, dy);
    const reach = this.cat.radius + 14;
    this.weapons = this.weapons.filter(item => {
      if (item.expires != null && item.expires <= this.elapsed + 1e-9) return false;
      if (distanceToSegment(item.x, item.y, startX, startY, this.cat.x, this.cat.y) > reach) return true;
      const x = item.x - startX, y = item.y - startY;
      const along = length ? (x * dx + y * dy) / length : 0;
      const across = length ? (x * dy - y * dx) / length : 0;
      collected.push({ item, entry: Math.max(0, along - Math.sqrt(Math.max(0, reach ** 2 - across ** 2))) });
      return false;
    });
    // Swept pickups replace the weapon in encounter order, not spawn-array order.
    for (const { item } of collected.sort((a, b) => a.entry - b.entry)) {
      const weapon = WEAPONS[item.type];
      this.catBlockProgress.weapons++;
      if (this.weapon) this.dropWeapon();
      this.weapon = { type: item.type, uses: weapon.uses,
        expires: weapon.seconds ? this.elapsed + weapon.seconds : Infinity };
      this.recordPickup(item, 'weapon');
    }
    const collectedItems = [];
    this.items = this.items.filter(item => {
      if (item.expires != null && item.expires <= this.elapsed + 1e-9) return false;
      if (distanceToSegment(item.x, item.y, startX, startY, this.cat.x, this.cat.y) > reach) return true;
      if (item.type === 'treasure-chest' && this.keys < (item.keysRequired ?? 1)) return true;
      const x = item.x - startX, y = item.y - startY;
      const along = length ? (x * dx + y * dy) / length : 0;
      const across = length ? (x * dy - y * dx) / length : 0;
      collectedItems.push({ item, entry: Math.max(0, along - Math.sqrt(Math.max(0, reach ** 2 - across ** 2))) });
      return false;
    });
    for (const { item } of collectedItems.sort((a, b) => a.entry - b.entry)) {
      if (this.catBlockCollected && this.isCatBlockSource(item)) continue;
      if (this.collectItem(item) === false) continue;
      this.recordPickup(item, 'item');
    }
    if (!this.level.autoscroll) {
      this.combatEnemies(dt, startX, startY);
      return;
    }
    const all = this.robots, bounds = this.simulationBounds();
    const dormant = [], active = [];
    for (const enemy of all) {
      // Include a snake's whole trailing body, not just its head.
      enemy.dormant = !this.entityIntersectsBounds(enemy, bounds, enemy.type === 'snake' ? 114 : 0);
      (enemy.dormant ? dormant : active).push(enemy);
    }
    if (dormant.some(enemy => enemy.type === 'jackolantern' && enemy.waves.length
      || enemy.type === 'bucket' && enemy.bombs.length)) {
      const parts = [...this.brickParts(), ...this.barrierParts()];
      for (const enemy of dormant) {
        if (enemy.type !== 'jackolantern' && enemy.type !== 'bucket') continue;
        enemy.asleep = this.enemiesSleepUntil > this.elapsed + 1e-9;
        enemy.afraid = this.maskActive;
        if (enemy.asleep || this.enemyShocked(enemy)) continue;
        if (enemy.type === 'jackolantern') this.updateJackolanternWaves(enemy, dt, parts, startX, startY);
        else this.updateBucketBombs(enemy, dt, parts);
      }
    }
    this.robots = active;
    try {
      this.combatEnemies(dt, startX, startY, all);
    } finally {
      const survivors = new Set([...this.robots, ...dormant]);
      const original = new Set(all);
      this.robots = [...all.filter(enemy => survivors.has(enemy)), ...this.robots.filter(enemy => !original.has(enemy))];
      if (this.catBlockCollected) for (const enemy of dormant) {
        if (carriedItemTypes(enemy).includes('cat-block')) enemy.carriesItem = null;
        enemy.carriesCatBlock = false;
      }
    }
  }

  combatEnemies(dt, startX, startY, robots = this.robots) {
    const strikerGoals = this.robots.some(enemy => enemy.type === 'striker') ? this.strikerGoals() : [];
    this.robots = this.robots.filter(enemy => {
      if (enemy.type === 'goalie' ? this.goalieArea(enemy) : enemy.type === 'striker' ? strikerGoals.length : true) return true;
      this.defeatEnemy(enemy, false);
      return false;
    });
    const fences = this.barrierParts();
    const bin = this.robots.find(enemy => enemy.type === 'robo-trash-bin');
    const binNavigation = bin ? this.trashBinNavigation(bin, fences) : null;
    if (binNavigation) binNavigation.remainingSearches = 1;
    const bounds = this.bounds(), parts = this.robots.some(enemy => ['ram', 'bucket', 'ball', 'robo-love-bug', 'jackolantern'].includes(enemy.type))
      ? [...this.brickParts(), ...fences] : [];
    const snapshot = enemy => ({ x: enemy.x, y: enemy.y, distance: enemy.distance,
      ...(enemy.type === 'robo-trash-bin' ? { binState: enemy.binState, binTarget: enemy.binTarget } : {}),
      ...(isOctopusType(enemy.type) ? { octopusState: enemy.octopusState } : {}),
      ...(enemy.type === 'snake' ? { segments: this.snakeSegments(enemy) } : {}) });
    const previous = new Map(this.robots.map(enemy => [enemy, snapshot(enemy)]));
    for (const enemy of this.robots) {
      if (this.enemyShocked(enemy)) continue;
      if (!enemy.catLadyBeam && enemy.type !== 'snake' && enemy.type !== 'robo-koshi' && enemy.type !== 'tom-frog'
        && !roboStarAnchored(enemy)) this.clearBarrierOverlap(enemy, fences);
      if (enemy.type === 'robo-trash-bin') this.containTrashBin(enemy);
      if (enemy.type !== 'goalie') previous.set(enemy, snapshot(enemy));
    }
    for (const enemy of this.robots) {
      if (this.enemyShocked(enemy)) { enemy.fleeMoving = false; continue; }
      enemy.age += dt;
      if (enemy.type === 'tom-frog') {
        const airborne = frogAirborne(enemy);
        this.updateFrog(enemy, dt, startX, startY);
        if (airborne && !frogAirborne(enemy)) previous.set(enemy, snapshot(enemy));
        continue;
      }
      if (enemy.type === 'boss') {
        enemy.asleep = false; enemy.afraid = false;
        this.updateBoss(enemy, dt);
        continue;
      }
      enemy.asleep = this.enemiesSleepUntil > this.elapsed + 1e-9;
      if (enemy.type === 'robo-cow') this.updateRoboCowFear(enemy);
      if (enemy.type === 'robo-trash-bin' && this.maskActive && !enemy.afraid) this.initializeTrashBin(enemy);
      enemy.afraid = this.maskActive;
      enemy.fleeMoving = false;
      if (roboStarAnchored(enemy)) { this.updateRoboStar(enemy, dt, bounds); continue; }
      const keepKeyVisible = this.steerKeyCarrierOnScreen(enemy, dt);
      if (enemy.asleep) { enemy.touching = false; continue; }
      if (enemy.catLadyBeam) continue;
      if (enemy.type === 'robo-koshi') {
        this.moveRoboKoshi(enemy, dt);
      } else if (enemy.type === 'goalie') {
        this.moveGoalie(enemy, dt);
      } else if (isOctopusType(enemy.type)) {
        this.updateOctopus(enemy, dt);
      } else if (enemy.type === 'robo-star') {
        this.updateRoboStar(enemy, dt, bounds);
      } else if (enemy.afraid) {
        enemy.resting = false;
        if (enemy.type === 'striker') this.initializeStriker(enemy);
        if (enemy.type === 'robo-cat-lady') this.initializeCatLady(enemy);
        if (['wheel', 'snake', 'robo-cow'].includes(enemy.type)) this.moveAfraidWheel(enemy, dt);
        else this.moveAfraidEnemy(enemy, dt);
        if (enemy.type === 'robo-crab') enemy.crabStride += FEAR_SPEED * dt * .12;
        if (enemy.type === 'robo-love-bug') enemy.loveBugStride = (enemy.loveBugStride ?? 0) + dt * 7;
        if (enemy.type === 'bucket') this.updateBucket(enemy, dt, parts);
        if (enemy.type === 'jackolantern') this.updateJackolantern(enemy, dt, parts, startX, startY);
      } else if (enemy.type === 'striker') {
        this.moveStriker(enemy, dt, strikerGoals);
      } else if (['wheel', 'snake'].includes(enemy.type)) {
        enemy.distance += (enemy.barrierDirection ?? 1) * 95 * dt; this.placeWheel(enemy);
      } else if (enemy.type === 'robo-cow') {
        this.updateRoboCow(enemy, dt);
      } else if (enemy.type === 'robo-trash-bin') {
        this.updateTrashBin(enemy, dt, this.trashBinBounds(enemy), binNavigation);
      } else if (enemy.type === 'robo-moon') {
        this.updateRoboMoon(enemy, dt, bounds);
      } else if (enemy.type === 'robo-sharpshooter') {
        this.updateSharpshooter(enemy, dt);
      } else if (enemy.type === 'robo-cat-lady') {
        this.updateCatLady(enemy, dt, bounds, robots);
      } else if (enemy.type === 'robo-unicorn') {
        this.updateRoboUnicorn(enemy, dt, bounds);
      } else if (enemy.type === 'robo-crab') {
        this.updateRoboCrab(enemy, dt, fences);
      } else if (enemy.type === 'ram') {
        this.updateRam(enemy, dt, parts);
      } else if (enemy.type === 'bucket') {
        this.updateBucket(enemy, dt, parts);
      } else if (enemy.type === 'ball' || enemy.type === 'robo-love-bug') {
        this.moveBall(enemy, dt, parts);
        if (enemy.type === 'robo-love-bug') enemy.loveBugStride = (enemy.loveBugStride ?? 0) + dt * 14;
      } else if (enemy.type === 'jackolantern') {
        this.updateJackolantern(enemy, dt, parts, startX, startY);
      } else if (['robo-snail', 'robo-fly'].includes(enemy.type)) {
        enemy.resting = false;
        enemy.phase += Math.sin(enemy.age * 1.7 + enemy.phase) * dt;
        const speed = enemy.type === 'robo-fly' ? 105 : 85;
        enemy.x += Math.cos(enemy.phase) * speed * dt;
        enemy.y += Math.sin(enemy.phase) * speed * dt;
        if (enemy.x < bounds.left || enemy.x > bounds.right) enemy.phase = Math.PI - enemy.phase;
        if (enemy.y < bounds.top || enemy.y > bounds.bottom) enemy.phase = -enemy.phase;
        enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
        enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
      } else {
        enemy.resting = !keepKeyVisible && enemy.age % 6 >= 4.5;
        if (!enemy.resting) {
          enemy.phase += Math.sin(enemy.age * 1.7 + enemy.phase) * dt;
          enemy.x += Math.cos(enemy.phase) * 75 * dt;
          enemy.y += Math.sin(enemy.phase) * 75 * dt;
          if (enemy.x < bounds.left || enemy.x > bounds.right) enemy.phase = Math.PI - enemy.phase;
          if (enemy.y < bounds.top || enemy.y > bounds.bottom) enemy.phase = -enemy.phase;
          enemy.x = Math.max(bounds.left, Math.min(bounds.right, enemy.x));
          enemy.y = Math.max(bounds.top, Math.min(bounds.bottom, enemy.y));
        }
      }
    }
    if (binNavigation) binNavigation.remainingSearches = undefined;
    for (const enemy of this.robots) {
      if (!this.enemyShocked(enemy) && !enemy.catLadyBeam && enemy.type !== 'robo-koshi' && enemy.type !== 'tom-frog'
        && !roboStarAnchored(enemy)) this.blockEnemyWithObstructions(enemy, previous.get(enemy));
    }
    this.binCollisionNavigation = binNavigation;
    this.resolveEnemyCollisions(previous);
    this.binCollisionNavigation = null;
    this.resolveSnakeBodyCollisions(previous);
    for (const enemy of this.robots) {
      if (this.enemyShocked(enemy) || enemy.catLadyBeam || enemy.type === 'robo-koshi' || enemy.type === 'tom-frog' || roboStarAnchored(enemy)) continue;
      if (enemy.type === 'snake') this.blockSnakeWithBarriers(enemy, previous.get(enemy), fences);
      else {
        if (enemy.type !== 'robo-cow' || enemy.afraid) this.blockEnemyWithBarriers(enemy, previous.get(enemy), fences);
        this.clearBarrierOverlap(enemy, fences);
      }
      if (enemy.type === 'jackolantern') this.releaseJackolanternStomp(enemy, parts);
    }
    for (const enemy of this.robots) {
      const old = previous.get(enemy);
      if (this.enemyShocked(enemy) || enemy.catLadyBeam || enemy.type === 'tom-frog' || roboStarAnchored(enemy)) continue;
      if (enemy.roboPathTarget) {
        enemy.x = enemy.roboPathTarget.x;
        enemy.y = enemy.roboPathTarget.y;
      }
      if (enemy.type === 'goalie') {
        const dx = enemy.x - old.x, dy = enemy.y - old.y;
        const distance = Math.hypot(dx, dy);
        const limit = enemy.asleep ? 0 : GOALIE_MAX_SPEED * dt;
        // Bound the complete step, including every collision and barrier push-out.
        if (distance > limit) {
          enemy.x = old.x + dx * limit / distance;
          enemy.y = old.y + dy * limit / distance;
        }
      }
      if (enemy.type !== 'robo-koshi') this.blockEnemyWithBumpers(enemy, old);
      enemy.fleeMoving = enemy.afraid && !enemy.asleep && Math.hypot(enemy.x - old.x, enemy.y - old.y) > 1e-8;
      if (enemy.fleeMoving) enemy.fleeTrailAngle = Math.atan2(old.y - enemy.y, old.x - enemy.x);
      if (enemy.type === 'robo-cow') {
        this.placeWheel(enemy);
        if (!enemy.asleep) this.updateRoboCowFacing(enemy, dt);
      }
      if (enemy.type !== 'robo-koshi') this.blockEnemyWithObstructions(enemy, old);
      if (isOctopusType(enemy.type) && old.octopusState === 'swim'
        && enemy.octopusState === 'rise' && !this.inWater(enemy)) {
        enemy.octopusState = 'swim';
        enemy.octopusTime = 0;
        enemy.octopusSwimDuration = 1 + this.random() * 1.5;
      }
      if (enemy.type === 'robo-trash-bin') this.containTrashBin(enemy, old);
      if (enemy.type === 'robo-trash-bin' && !enemy.asleep && !enemy.afraid
        && old.binState === 'travel' && old.binTarget === enemy.binTarget
        && ['travel', 'prepare'].includes(enemy.binState) && !enemy.binTrafficWait) {
        const destination = enemy.binDestination;
        const remaining = Math.hypot(destination.x - enemy.x, destination.y - enemy.y);
        if (remaining > 1e-5) {
          if (enemy.binState === 'prepare') {
            enemy.binState = 'travel';
            enemy.binPhaseTime = 0;
            enemy.binPourTime = 0;
            enemy.binTilt = 0;
          }
          enemy.binProgressTime += dt;
          const waypoint = enemy.binMoveGoal ?? destination;
          enemy.binProgress += Math.max(0, Math.hypot(waypoint.x - old.x, waypoint.y - old.y)
            - Math.hypot(waypoint.x - enemy.x, waypoint.y - enemy.y));
          if (enemy.binProgressTime >= 1 - 1e-9) {
            if (enemy.binProgress < TRASH_BIN_SPEED * .15 * enemy.binProgressTime) {
              this.startTrashBinEscape(enemy);
            } else {
              enemy.binBlockedTargets.clear();
            }
            enemy.binProgressTime = 0;
            enemy.binProgress = 0;
          }
        }
      }
      if (enemy.type === 'robo-trash-bin' && !enemy.asleep && !enemy.afraid
        && old.binState === 'roam' && enemy.binState === 'roam' && !enemy.binTrafficWait && !enemy.binYield) {
        enemy.binProgressTime += dt;
        enemy.binProgress += Math.hypot(enemy.x - old.x, enemy.y - old.y);
        if (enemy.binProgressTime >= 1 - 1e-9) {
          if (enemy.binProgress < TRASH_BIN_SPEED * .15 * enemy.binProgressTime) {
            this.startTrashBinEscape(enemy);
          } else {
            enemy.binProgressTime = 0;
            enemy.binProgress = 0;
          }
        }
      }
      if (enemy.type === 'robo-trash-bin' && !enemy.asleep && !enemy.afraid
        && old.binState === 'escape' && enemy.binState === 'escape') {
        enemy.binProgressTime += dt;
        enemy.binProgress += Math.hypot(enemy.x - old.x, enemy.y - old.y);
        if (enemy.binProgressTime >= .25 - 1e-9) {
          if (enemy.binProgress < TRASH_BIN_SPEED * .15 * enemy.binProgressTime) {
            this.chooseTrashBinEscapeDirection(enemy);
          }
          enemy.binProgressTime = 0;
          enemy.binProgress = 0;
        }
      }
      if (enemy.type === 'robo-unicorn' && enemy.unicornState === 'charge' && enemy.mouthOpen) {
        let ateFood = false;
        this.food = this.food.filter(food => {
          if (distanceToSegment(food.x, food.y, old.x, old.y, enemy.x, enemy.y) > enemy.radius + 12) return true;
          ateFood = true;
          return false;
        });
        if (ateFood) {
          enemy.unicornState = 'roam';
          enemy.unicornStateTime = 0;
          enemy.nextRestAt = enemy.age + 2 + this.random() * 2;
          enemy.mouthOpen = false;
        }
      }
    }
    this.updateSoccerBalls(dt, startX, startY, previous);
    this.updateBossProjectiles(dt, startX, startY);
    for (const enemy of this.robots) if (enemy.type === 'snake' && !this.enemyShocked(enemy)) this.updateSnakeTrail(enemy);
    this.updateRopeDart(dt, previous);
    const isolated = this.isolatedLoveBugs(fences);
    this.robots = this.robots.filter(enemy => {
      if (!isolated.has(enemy)) return true;
      this.defeatEnemy(enemy, true, 'isolation');
      return false;
    });
    this.robots = this.robots.filter(enemy => {
      const old = previous.get(enemy);
      const shocked = this.enemyShocked(enemy);
      if (enemy.type === 'snake' && !shocked) {
        const oldSegments = old.segments;
        const segments = this.snakeSegments(enemy);
        for (let index = 1; index < 4; index++) {
          if (distanceToSegment(0, 0, startX - oldSegments[index].x, startY - oldSegments[index].y,
            this.cat.x - segments[index].x, this.cat.y - segments[index].y) <= this.cat.radius + segments[index].radius + 5) this.takeDamage();
        }
      }
      const distance = distanceToSegment(0, 0, startX - old.x, startY - old.y, this.cat.x - enemy.x, this.cat.y - enemy.y);
      if (roboStarAnchored(enemy)) {
        if (!shocked && enemy.starState === 'hole' && distance <= this.cat.radius + enemy.radius) {
          enemy.starState = 'reform';
          enemy.starTime = enemy.starProgress = 0;
        }
        enemy.touching = Math.hypot(this.cat.x - enemy.x, this.cat.y - enemy.y) <= this.cat.radius + enemy.radius;
        return true;
      }
      if (isBossType(enemy.type)) {
        if (frogAirborne(enemy)) return true;
        const hit = () => enemy.type === 'tom-frog' ? this.hitFrog(enemy, startX, startY) : this.hitBoss(enemy);
        if (!this.activeTurret && distance <= this.cat.radius + enemy.radius + 18 && hit()) return enemy.health > 0;
        // A landing is a ground impact, not a damaging path from the frog's old location.
        const contactDistance = enemy.type === 'tom-frog'
          ? Math.hypot(this.cat.x - enemy.x, this.cat.y - enemy.y) : distance;
        if (!shocked && enemy.state !== 'sleep' && contactDistance <= this.cat.radius + enemy.radius && this.enemyDamageProgress(enemy) === null) this.takeDamage();
        return true;
      }
      if (enemy.type !== 'robo-love-bug' && !this.octopusSubmerged(enemy) && !this.activeTurret
        && (this.weapon && !WEAPONS[this.weapon.type].ropeDart || this.boosted)
        && distance <= this.cat.radius + enemy.radius + 18) {
        if (this.enemyDamageProgress(enemy) === null) {
          if (!this.boosted) {
            this.weaponAttacks = this.weaponAttacks.filter(attack => attack.age < .55);
            this.weaponAttacks.push({ x: enemy.x, y: enemy.y, type: this.weapon.type, age: 0 });
          }
          const hammer = !this.boosted && WEAPONS[this.weapon.type].hammer;
          const hits = hammer ? Math.min(this.weapon.uses, enemy.shield ? SHIELDS[enemy.shield].hits : 1) : 1;
          if (!this.boosted && !WEAPONS[this.weapon.type].seconds) {
            this.weapon.uses -= hits;
            if (this.weapon.uses === 0) this.dropWeapon(true);
          }
          for (let hit = 0; hit < hits; hit++) {
            if (enemy.shield) enemy.shield = SHIELDS[enemy.shield].next;
            else {
              this.defeatEnemy(enemy);
              return false;
            }
          }
          enemy.invulnerableUntil = this.elapsed + DAMAGE_DURATION;
        }
        enemy.touching = Math.hypot(this.cat.x - enemy.x, this.cat.y - enemy.y) <= this.cat.radius + enemy.radius;
        return true;
      }
      if (!shocked && !['goalie', 'striker'].includes(enemy.type) && !this.octopusSubmerged(enemy) && !enemy.asleep && !enemy.afraid && distance <= this.cat.radius + enemy.radius
        && (!enemy.touching || enemy.type === 'robo-koshi') && this.enemyDamageProgress(enemy) === null) this.takeDamage();
      enemy.touching = Math.hypot(this.cat.x - enemy.x, this.cat.y - enemy.y) <= this.cat.radius + enemy.radius;
      return true;
    });
    if (this.hearts <= 0) return;
    this.healing = this.healing.filter(item => {
      if (distanceToSegment(item.x, item.y, startX, startY, this.cat.x, this.cat.y) > this.cat.radius + 13) return true;
      this.hearts = Math.min(this.roguelike?.maxHearts ?? 3, this.hearts + 1);
      this.catBlockProgress.hearts++;
      return false;
    });
  }

  isCatBlockSource(item) {
    return item.type === 'cat-block' || item.type === 'treasure-chest';
  }

  availableSpawns(items) {
    if (!this.catBlockCollected) return items;
    return items.filter(item => {
      if (carriedItemTypes(item).includes('cat-block')) {
        item.carriesItem = null;
        item.carriesCatBlock = false;
      }
      return !this.isCatBlockSource(item);
    });
  }

  collectCatBlock(source) {
    if (this.catBlockCollected) return false;
    const type = this.level.catBlock?.trigger?.type;
    if (type && source !== 'achievement'
      && source !== ({ spawn: 'item', carrier: 'enemy', chest: 'chest' })[type]) return false;
    this.catBlockCollected = true;
    this.catBlockEvents.push(source);
    this.items = this.availableSpawns(this.items);
    for (const enemy of this.robots) {
      if (carriedItemTypes(enemy).includes('cat-block')) enemy.carriesItem = null;
      enemy.carriesCatBlock = false;
    }
    for (const pending of this.pendingSpawns.values()) pending.items = this.availableSpawns(pending.items);
    return true;
  }

  recordCatBrickTypes(brick, types) {
    if (!this.level.catBlock?.trigger) return;
    for (const type of Object.keys(CAT_BRICK_TYPES)) {
      if (matchesCatBrickType(brick, type)) types.add(type);
    }
  }

  get catBlockAchievementSatisfied() {
    const trigger = this.level.catBlock?.trigger;
    if (!trigger || ['spawn', 'carrier', 'chest'].includes(trigger.type)) return false;
    const progress = this.catBlockProgress;
    const defeats = progress.defeated[trigger.enemyType] ?? 0;
    const bricks = () => this.bricks.filter(brick => brick.absorbedBy === null && matchesCatBrickType(brick, trigger.brickType)).length;
    let earned = false;
    switch (trigger.type) {
      case 'time': earned = this.elapsed < trigger.amount - 1e-9; break;
      case 'food': earned = this.score >= trigger.amount; break;
      case 'enemyPoints': earned = this.enemies >= trigger.amount; break;
      case 'goals': earned = this.goals >= trigger.amount; break;
      case 'teamRace': earned = this.teamRaceWins.has(trigger.amount); break;
      case 'teamEnemyMax': earned = this.teamEnemyGoals <= trigger.amount; break;
      case 'teamKoshiMin': earned = this.teamKoshiGoals >= trigger.amount; break;
      case 'moves': earned = this.moves <= trigger.amount; break;
      case 'enemyMin': earned = defeats >= trigger.amount; break;
      case 'enemyMax': earned = defeats <= trigger.amount; break;
      case 'enemiesMax': earned = Object.values(progress.defeated).reduce((sum, count) => sum + count, 0) <= trigger.amount; break;
      case 'noSwords': earned = progress.weapons === 0; break;
      case 'noHearts': earned = progress.hearts === 0; break;
      case 'bricksMin': earned = bricks() >= trigger.amount; break;
      case 'bricksMax': earned = bricks() <= trigger.amount; break;
      case 'noSelect': earned = !progress.selected.has(trigger.brickType); break;
      case 'noTouch': earned = !progress.touched.has(trigger.brickType); break;
    }
    return earned;
  }

  checkCatBlockAchievement() {
    if (this.catBlockCollected) return;
    if (this.state !== 'won' && (this.level.catBlock?.trigger?.type !== 'enemyMin' || this.state !== 'playing')) return;
    if (this.catBlockAchievementSatisfied) this.collectCatBlock('achievement');
  }

  clearEquippedItem() {
    if (this.mittBall) this.releaseMittBall();
    this.equippedItem = null;
    this.chisel = false;
    this.dittoStamp = false;
    this.dittoSource = null;
    this.paintBrush = null;
    this.brickStamps = this.brickStamps.filter(effect => !effect.capturing);
  }

  releaseMittBall(vx = 0, vy = 0) {
    const ball = this.mittBall;
    delete ball.mittCaughtAt;
    Object.assign(ball, { x: this.cat.x, y: this.cat.y, vx, vy, mittReleased: true });
    if (ball.yarnTrail) ball.yarnTrail = [yarnTrailSample(ball)];
    ball.yarnCatContact = false;
    this.soccerBalls.push(ball);
    this.mittBall = null;
  }

  equipItem(type) {
    if (type === 'ditto-stamp' && this.dittoStamp) return;
    this.clearEquippedItem();
    this.equippedItem = type;
    if (type === 'chisel') this.chisel = true;
    else if (type === 'ditto-stamp') this.dittoStamp = true;
    else if (ITEMS[type].paintUses) this.paintBrush = { type, uses: ITEMS[type].paintUses };
  }

  collectItem(item) {
    if (item.type === 'cat-block') {
      return this.collectCatBlock(item.source ?? 'item');
    }
    if (item.type === 'treasure-chest') {
      if (this.catBlockCollected) return false;
      const keysRequired = item.keysRequired ?? 1;
      if (this.keys < keysRequired) return false;
      if (!this.collectCatBlock('chest')) return false;
      this.keys -= keysRequired;
    }
    if (item.type === 'chisel' || item.type === 'ditto-stamp' || ITEMS[item.type]?.paintUses || ITEMS[item.type]?.mittThrows) {
      this.equipItem(item.type);
      return;
    }
    if (item.type === 'key') this.keys++;
    else if (item.type === 'smiley-cookie') {
      this.cookieActive = true;
      this.cookieLickUntil = 0;
    } else if (ITEMS[item.type]?.catShield) {
      this.catShield = ITEMS[item.type].catShield;
    } else if (ITEMS[item.type]?.surfSeconds) {
      this.iceSkate = null;
      this.surfBoard = { type: item.type, expires: this.elapsed + ITEMS[item.type].surfSeconds };
    } else if (ITEMS[item.type]?.skateSeconds) {
      this.surfBoard = null;
      this.iceSkate = { type: item.type, expires: this.elapsed + ITEMS[item.type].skateSeconds };
      this.iceDirectionLocked = false;
    } else if (ITEMS[item.type]?.seconds) this.timeBonus += ITEMS[item.type].seconds;
    else if (ITEMS[item.type]?.counts && this.activationsRemaining !== null && this.state === 'playing') {
      this.activationsRemaining += ITEMS[item.type].counts;
    }
    else if (item.type === 'battery') this.batteries++;
    else if (item.type === 'anvil') {
      if (this.weapon && this.weapon.expires > this.elapsed + 1e-9) {
        const weapon = WEAPONS[this.weapon.type];
        this.weapon.uses = weapon.uses;
        this.weapon.expires = weapon.seconds ? this.elapsed + weapon.seconds : Infinity;
      }
    }
    else if (item.type === 'music-box') {
      this.musicStreamStart = this.elapsed;
      this.musicStreamUntil = this.elapsed + MUSIC_STREAM_DURATION;
      this.musicPickup = { age: 0 };
      this.enemiesSleepUntil = this.musicStreamUntil;
    }
    else if (item.type === 'eggplant') this.score = Math.max(0, this.score - 10);
    else if (item.type === 'saw-blade' && this.sawStartedAt === null) this.sawStartedAt = this.elapsed;
    else if (item.type === 'scrambler') this.startScramblerEffect();
    else if (item.type === 'spooky-mask') {
      this.maskUntil = this.elapsed + MASK_DURATION;
      this.maskPickup = { x: item.x ?? this.cat.x, y: item.y ?? this.cat.y, age: 0 };
      for (const enemy of this.robots) if (enemy.type === 'robo-cow') this.updateRoboCowFear(enemy);
    }
    else if (item.type === 'magic-sunglasses') {
      this.sunglassesStart = this.elapsed;
      this.sunglassesUntil = this.elapsed + SUNGLASSES_DURATION;
      this.sunglassesPickup = { x: item.x ?? this.cat.x, y: item.y ?? this.cat.y, age: 0 };
    }
    else if (item.type === 'kitty-cape') {
      this.setCapeSpeed(CAPE_SPEED_MULTIPLIER);
      this.capeStart = this.elapsed;
      this.capeUntil = this.elapsed + CAPE_DURATION;
      this.capePickup = { age: 0 };
    }
  }

  sawBrick(brick, parts) {
    if (this.sawStartedAt === null || ['cinder', 'goal'].includes(brick.kind)) return false;
    this.convertBrickToCinder(brick, parts);
    this.sawStartedAt = null;
    return true;
  }

  convertBrickToCinder(brick, parts) {
    if (!brick || ['cinder', 'goal'].includes(brick.kind)) return false;
    const members = parts.filter(part => part.id === brick.id).map(part => ({ ...part }));
    this.brickDestructions.push({ id: brick.id, members, age: 0 });
    const portal = brick.portal;
    for (const member of this.bricks) {
      if (member.id === brick.id || member.absorbedBy === brick.id) {
        member.kind = 'cinder';
        member.crumbler = null; member.warped = null;
        member.usesLeft = null; member.readyAt = 0;
        member.toggle = null; member.toggleRemaining = 0;
        member.power = false; member.powerOn = false;
        member.slimed = false; member.springs = false; member.spikes = false;
        member.conveyor = false; member.portal = null; member.spawner = null; member.boost = false; member.barrier = false;
        member.hitAt = null; member.hitNormal = null; member.hitPoint = null;
        member.initialOwner = member.id === brick.id ? null : brick.id;
        member.absorbedBy = member.initialOwner;
      } else if (portal && member.portal === portal) member.portal = null;
    }
    this.brickRevision++;
    return true;
  }

  paintBricks(contacts, sawed) {
    for (const id of new Set(contacts.map(part => part.id))) {
      if (this.paintTouching.has(id)) continue;
      this.paintTouching.add(id);
      if (!this.paintBrush || sawed) continue;
      const type = this.paintBrush.type;
      if (this.repaintBrick(id, ITEMS[type], this.cat, { type }) && --this.paintBrush.uses === 0) this.clearEquippedItem();
    }
  }

  repaintBrick(id, paint, point, effect) {
    const brick = this.bricks[id];
    if (brick.kind === paint.paintKind || brick.kind === 'cinder' || brick.kind === 'goal') return false;
    for (const member of this.bricks) {
      if (member.id !== id && member.absorbedBy !== id) continue;
      member.kind = paint.paintKind;
      member.readyAt = 0;
    }
    this.brickRevision++;
    const members = this.brickParts().filter(part => part.id === id).map(part => ({ ...part }));
    const contact = members.reduce((closest, part) => {
      const x = Math.max(part.x, Math.min(part.x + part.w, point.x));
      const y = Math.max(part.y, Math.min(part.y + part.h, point.y));
      const distance = Math.hypot(x - point.x, y - point.y);
      if (closest && distance >= closest.distance) return closest;
      if (distance > 0) return { x, y, distance, nx: (point.x - x) / distance, ny: (point.y - y) / distance };
      const face = [
        { x: part.x, y, nx: -1, ny: 0, depth: x - part.x },
        { x: part.x + part.w, y, nx: 1, ny: 0, depth: part.x + part.w - x },
        { x, y: part.y, nx: 0, ny: -1, depth: y - part.y },
        { x, y: part.y + part.h, nx: 0, ny: 1, depth: part.y + part.h - y },
      ].reduce((nearest, face) => face.depth < nearest.depth ? face : nearest);
      return { ...face, distance };
    }, null);
    this.paintEffects.push({ ...effect, age: 0, duration: 1.05,
      x: contact.x, y: contact.y, nx: contact.nx, ny: contact.ny, members });
    return true;
  }

  stampBrick(brick, parts) {
    if (!this.dittoStamp || brick.portal || brick.kind === 'goal') return false;
    const capturing = !this.dittoSource;
    if (capturing && brick.springs) return false;
    const members = parts.filter(part => part.id === brick.id).map(part => ({ ...part }));
    const left = Math.min(...members.map(part => part.x));
    const right = Math.max(...members.map(part => part.x + part.w));
    const top = Math.min(...members.map(part => part.y));
    const bottom = Math.max(...members.map(part => part.y + part.h));
    const edge = brickRegions(this.bricks, this.width, this.height).get(brick.id).edge;
    if (capturing) this.dittoSource = dittoProperties(brick);
    const properties = this.dittoSource;
    if (!capturing) this.brickStamps = this.brickStamps.filter(effect => !effect.capturing);
    this.brickStamps.push({ id: brick.id, members, kind: properties.kind, capturing,
      x: (left + right) / 2, y: (top + bottom) / 2,
      angle: { top: Math.PI, bottom: 0, left: Math.PI / 2, right: -Math.PI / 2 }[edge],
      fromX: this.cat.x - 33, fromY: this.cat.y - 22, age: 0 });
    if (capturing) return true;
    this.barriers = this.barriers.filter(fence => fence.id !== brick.id);
    for (const member of this.bricks) {
      if (member.id !== brick.id && member.absorbedBy !== brick.id) continue;
      Object.assign(member, dittoProperties(properties));
      member.readyAt = 0;
      member.usesLeft = member.crumbler ?? null;
      member.toggleRemaining = member.toggle ?? 0;
      member.powerOn = this.powerOn;
      member.spawned = member.spawner?.initiallyActive === false;
      member.hitAt = null; member.hitNormal = null; member.hitPoint = null;
      member.initialOwner = member.id === brick.id ? null : brick.id;
      member.absorbedBy = member.initialOwner;
    }
    this.spawnerTouching.delete(brick.id);
    this.spikeTouching.delete(brick.id);
    this.clearEquippedItem();
    this.brickRevision++;
    return true;
  }

  splitBrick(brick) {
    if (!this.chisel) return false;
    const members = this.bricks.filter(member => member.id === brick.id || member.absorbedBy === brick.id);
    if (members.length < 2) return false;
    const properties = dittoProperties(brick);
    const state = {
      readyAt: brick.readyAt, usesLeft: brick.usesLeft,
      toggleRemaining: brick.toggleRemaining, powerOn: brick.powerOn, spawned: brick.spawned,
    };
    const seams = [];
    const gapLimit = 8 + 1e-6;
    for (let i = 0; i < members.length; i++) {
      const a = members[i];
      for (let j = i + 1; j < members.length; j++) {
        const b = members[j];
        const verticalStart = Math.max(a.y, b.y), verticalEnd = Math.min(a.y + a.h, b.y + b.h);
        const horizontalStart = Math.max(a.x, b.x), horizontalEnd = Math.min(a.x + a.w, b.x + b.w);
        const horizontalGap = Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w);
        const verticalGap = Math.max(0, a.y - b.y - b.h, b.y - a.y - a.h);
        if (horizontalGap <= gapLimit && verticalEnd > verticalStart) {
          const x = (Math.min(a.x + a.w, b.x + b.w) + Math.max(a.x, b.x)) / 2;
          seams.push({ x1: x, y1: verticalStart, x2: x, y2: verticalEnd });
        } else if (verticalGap <= gapLimit && horizontalEnd > horizontalStart) {
          const y = (Math.min(a.y + a.h, b.y + b.h) + Math.max(a.y, b.y)) / 2;
          seams.push({ x1: horizontalStart, y1: y, x2: horizontalEnd, y2: y });
        }
      }
    }
    this.brickSplits.push({ seams, age: 0 });
    const ids = new Set(members.map(member => member.id));
    this.barriers = this.barriers.filter(fence => !ids.has(fence.id));
    if (this.conveyorRide && ids.has(this.conveyorRide.id)) this.conveyorRide = null;
    for (const member of members) {
      Object.assign(member, dittoProperties(properties), state);
      member.hitAt = null; member.hitNormal = null; member.hitPoint = null;
      member.initialOwner = null;
      member.absorbedBy = null;
      this.spawnerTouching.delete(member.id);
      this.spikeTouching.delete(member.id);
      this.paintTouching.delete(member.id);
    }
    this.clearEquippedItem();
    this.brickRevision++;
    return true;
  }

  updateBrickDestructions(seconds) {
    this.brickDestructions = this.brickDestructions.filter(effect => {
      effect.age += seconds;
      return effect.age < 1 - 1e-9;
    });
    this.brickStamps = this.brickStamps.filter(effect => {
      effect.age += seconds;
      return effect.age < .65 - 1e-9;
    });
    this.brickSplits = this.brickSplits.filter(effect => {
      effect.age += seconds;
      return effect.age < .65 - 1e-9;
    });
  }

  startScramblerEffect() {
    if (this.scramblerEffect && !this.scramblerEffect.applied) {
      this.applyScramblerEffect(this.scramblerEffect);
    }
    const groups = this.bricks.filter(brick => brick.absorbedBy === null).map(brick => ({
      id: brick.id,
      members: this.bricks.filter(member => member.id === brick.id || member.absorbedBy === brick.id)
        .map(member => member.id),
    }));
    const attributes = groups.map(group => dittoProperties(this.bricks[group.id]));
    const order = groups.map((_, index) => index);
    for (let index = order.length - 1; index > 0; index--) {
      const swap = Math.floor(this.random() * (index + 1));
      [order[index], order[swap]] = [order[swap], order[index]];
    }
    if (order.length > 1 && order.every((source, index) => source === index)) {
      order.push(order.shift());
    }
    this.scramblerEffect = {
      age: 0, opacity: 0, duration: SCRAMBLER_FADE_DURATION, applied: false,
      assignments: groups.map((group, index) => ({
        members: group.members, attributes: attributes[order[index]],
      })),
    };
  }

  applyScramblerEffect(effect) {
    for (const assignment of effect.assignments) {
      for (const id of assignment.members) {
        const brick = this.bricks[id];
        Object.assign(brick, dittoProperties(assignment.attributes));
        brick.readyAt = this.elapsed;
        brick.usesLeft = brick.crumbler ?? null;
        brick.toggleRemaining = brick.toggle ?? 0;
        brick.powerOn = this.powerOn;
        brick.spawned = brick.spawner?.initiallyActive === false;
        brick.slimeAppliedAt = brick.slimed ? this.elapsed : undefined;
        brick.hitAt = null; brick.hitNormal = null; brick.hitPoint = null;
      }
    }
    this.barriers = [];
    this.conveyorRide = null;
    this.activeTurret = null;
    this.hazardTimers.clear();
    this.spawnerTouching.clear();
    this.spikeTouching.clear();
    this.paintTouching.clear();
    this.stuckUntil = 0;
    this.releasedAt = null;
    this.brickPartsCache = null;
    this.brickRevision++;
    this.scrambleCount++;
    const camera = this.camera();
    const variation = seed => {
      const value = Math.sin((this.scrambleCount + seed) * 127.1) * 43758.5453;
      return value - Math.floor(value);
    };
    const particlePoint = (columns, rows, index) => ({
      x: camera.x + ((index % columns) + .5 + (variation(index * 2) - .5) * .35) * camera.width / columns,
      y: camera.y + (Math.floor(index / columns) + .5 + (variation(index * 2 + 1) - .5) * .35)
        * camera.height / rows,
    });
    effect.smoke = Array.from({ length: 8 }, (_, index) => ({
      ...particlePoint(4, 2, index), radius: 11 + variation(index + 32) * 12,
      delay: variation(index + 40) * .05,
    }));
    effect.sparkles = Array.from({ length: 24 }, (_, index) => ({
      ...particlePoint(6, 4, index), size: 2 + variation(index + 64) * 2.5,
      phase: variation(index + 88) * Math.PI * 2, delay: variation(index + 112) * .08,
    }));
    effect.applied = true;
  }

  updateScramblerEffect(seconds) {
    const effect = this.scramblerEffect;
    if (!effect) return;
    effect.age = Math.min(effect.duration, effect.age + seconds);
    const midpoint = effect.duration / 2;
    if (!effect.applied && effect.age >= midpoint) this.applyScramblerEffect(effect);
    const progress = effect.age / effect.duration;
    effect.opacity = progress < .5 ? progress * 2 : (1 - progress) * 2;
    if (effect.age >= effect.duration - 1e-9) this.scramblerEffect = null;
  }

  attractFoodToCat(seconds, x, y) {
    if (!this.cookieActive) return;
    const speed = 520;
    let hasVisibleFood = false;
    for (const food of this.food) {
      if (!this.entityVisible(food, COOKIE_FOOD_MARGIN)) continue;
      hasVisibleFood = true;
      food.cookieAttracted = true;
      const dx = x - food.x, dy = y - food.y, distance = Math.hypot(dx, dy);
      if (distance <= speed * seconds) {
        food.x = x; food.y = y;
      } else {
        food.x += dx / distance * speed * seconds;
        food.y += dy / distance * speed * seconds;
      }
    }
    if (!hasVisibleFood) {
      this.cookieActive = false;
      this.cookieLickUntil = this.elapsed + 1.2;
    }
  }

  updateEnemyDeaths(seconds) {
    this.enemyDeaths = this.enemyDeaths.filter(enemy => {
      enemy.deathProgress += seconds / (isBossType(enemy.type) ? 2.4 : enemy.type === 'robo-cow' ? 2.1 : ['robo-unicorn', 'robo-trash-bin', 'robo-cat-lady'].includes(enemy.type) ? 2 : ['goalie', 'striker'].includes(enemy.type) ? 1.8 : ['robo-crab', 'robo-love-bug', 'robo-sharpshooter', 'robo-octopus-red', 'robo-octopus-blue'].includes(enemy.type) ? 1.5 : ['jackolantern', 'snake'].includes(enemy.type) ? 1.2 : ['ball', 'mouse', 'robo-koshi'].includes(enemy.type) ? 1.1 : ['ram', 'bucket', 'robo-snail'].includes(enemy.type) ? .9 : .7);
      return enemy.deathProgress < 1 - 1e-9;
    });
  }

  recordPickup(item, kind, value = null) {
    this.pickups.push({ x: item.x, y: item.y, type: item.type, kind, value, time: this.elapsed, age: 0 });
  }

  updatePickups(seconds) {
    if (this.snailStreamStart !== null) this.snailStreamAge += seconds;
    if (this.musicPickup) {
      this.musicPickup.age += seconds;
      if (this.musicPickup.age >= MUSIC_STREAM_DURATION - 1e-9) this.musicPickup = null;
    }
    if (this.boomHelmet) this.boomHelmet.age += seconds;
    if (this.maskPickup) {
      this.maskPickup.age += seconds;
      if (this.maskPickup.age >= MASK_DURATION + .5 - 1e-9) this.maskPickup = null;
    }
    if (this.sunglassesPickup) {
      this.sunglassesPickup.age += seconds;
      if (this.sunglassesPickup.age >= SUNGLASSES_DURATION + .5) this.sunglassesPickup = null;
    }
    if (this.capePickup) {
      this.capePickup.age += seconds;
      if (this.capePickup.age >= CAPE_DURATION - 1e-9) this.capePickup = null;
    }
    this.pickups = this.pickups.filter(pickup => {
      pickup.age += seconds;
      return pickup.age < (pickup.type === 'treasure-chest' ? 1.6 : .8) - 1e-9;
    });
  }

  popBubbleTrap() {
    if (!this.bubbleTrap) return;
    this.bubblePops.push({ x: this.cat.x, y: this.cat.y, color: this.bubbleTrap.color, age: 0 });
    this.bubbleTrap = null;
  }

  updateBubbleTrap(seconds) {
    const trap = this.bubbleTrap;
    if (!trap) return;
    trap.age += seconds;
    if (trap.age >= trap.transition + trap.duration - 1e-9) {
      this.cat.x = trap.x;
      this.cat.y = trap.y;
      this.popBubbleTrap();
      return;
    }
    const progress = Math.min(1, trap.age / trap.transition);
    const smooth = progress * progress * (3 - 2 * progress);
    this.cat.x = trap.fromX + (trap.x - trap.fromX) * smooth;
    this.cat.y = trap.fromY + (trap.y - trap.fromY) * smooth;
  }

  updateCatCircleTrap(seconds) {
    const trap = this.catCircleTrap;
    if (!trap) return;
    trap.age += seconds;
    if (trap.age >= trap.transition - 1e-9) {
      this.cat.x = trap.x;
      this.cat.y = trap.y;
      this.catCircleIgnore = trap.circle;
      this.catCircleTrap = null;
      return;
    }
    const progress = Math.min(1, trap.age / trap.transition);
    const smooth = progress * progress * (3 - 2 * progress);
    this.cat.x = trap.fromX + (trap.x - trap.fromX) * smooth;
    this.cat.y = trap.fromY + (trap.y - trap.fromY) * smooth;
  }

  updateBubblePops(seconds) {
    this.bubblePops = this.bubblePops.filter(pop => {
      pop.age += seconds;
      return pop.age < .55 - 1e-9;
    });
  }

  updateWeaponAttacks(seconds) {
    this.weaponAttacks = this.weaponAttacks.filter(attack => {
      attack.age += seconds;
      return attack.age < .55 - 1e-9;
    });
  }

  updateGlassBreaks(seconds) {
    this.glassBreaks = this.glassBreaks.filter(effect => {
      effect.age += seconds;
      return effect.age < effect.duration - 1e-9;
    });
  }

  updateWeaponDrops(seconds) {
    this.weaponDrops = this.weaponDrops.filter(drop => {
      drop.age += seconds;
      return drop.age < (drop.expired ? .55 : 1.1) - 1e-9;
    });
  }

  updatePaintEffects(seconds) {
    this.paintEffects = this.paintEffects.filter(effect => {
      effect.age += seconds;
      return effect.age < effect.duration - 1e-9;
    });
    this.frogEffects = this.frogEffects.filter(effect => {
      effect.age += seconds;
      return effect.age < effect.duration - 1e-9;
    });
  }

  update(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    if (this.state === 'playing' && this.bossDefeated) {
      this.updateEnemyDeaths(seconds);
      this.updateSoccerEffects(seconds);
      this.updateWeaponAttacks(seconds);
      this.updateGlassBreaks(seconds);
      this.updateWeaponDrops(seconds);
      this.updatePaintEffects(seconds);
      this.updateScramblerEffect(seconds);
      this.updateBrickDestructions(seconds);
      if (!this.enemyDeaths.some(enemy => isBossType(enemy.type))) {
        this.state = 'won';
        this.checkCatBlockAchievement();
      }
      return;
    }
    if (this.state === 'won' || this.state === 'lost') {
      this.updateEnemyDeaths(seconds);
      this.updateSoccerEffects(seconds);
      this.updateWeaponAttacks(seconds);
      this.updateGlassBreaks(seconds);
      this.updateWeaponDrops(seconds);
      this.updatePaintEffects(seconds);
      this.updateScramblerEffect(seconds);
      this.updatePickups(seconds);
      this.updateBrickDestructions(seconds);
      this.updateObstructionDestructions(seconds);
      this.updateBubblePops(seconds);
    }
    if (this.state !== 'playing') return;
    let remaining = Math.min(seconds, this.timeLimit - this.elapsed);
    while (remaining > 1e-9 && this.state === 'playing' && !this.bossDefeated) {
      let dt = Math.min(remaining, 1 / 120);
      if (this.conveyorRide) {
        const edge = this.conveyorEdge(this.conveyorRide.id, this.brickParts());
        if (edge) {
          const sign = this.bricks[this.conveyorRide.id].conveyorDirection === 'counterclockwise' ? -1 : 1;
          dt = Math.min(dt, Math.max(0, sign > 0 ? edge.length - edge.along : edge.along) / CONVEYOR_SPEED);
        }
      }
      this.tick(dt);
      if (this.catLadyLaserOwner && (this.state !== 'playing' || this.bossDefeated
        || (!this.cat.vx && !this.cat.vy) || !this.robots.includes(this.catLadyLaserOwner))) this.endCatLadyLaser();
      remaining -= dt;
    }
  }

  tick(dt) {
    this.tickStart = { time: this.elapsed, x: this.cat.x, y: this.cat.y };
    if (this.checkOffscreenDeath()) { this.tickStart = null; return; }
    this.updateEnemyDeaths(dt);
    this.updateSoccerEffects(dt);
    this.updateWeaponAttacks(dt);
    this.updateGlassBreaks(dt);
    this.updateWeaponDrops(dt);
    this.updatePaintEffects(dt);
    this.updateScramblerEffect(dt);
    this.updatePickups(dt);
    this.updateBrickDestructions(dt);
    this.updateObstructionDestructions(dt);
    this.updateBubblePops(dt);
    const sunglassesWereActive = this.sunglassesActive;
    const capeWasActive = this.capeActive;
    this.elapsed = Math.min(this.timeLimit, this.elapsed + dt);
    if (capeWasActive && !this.capeActive) this.setCapeSpeed(1);
    if (sunglassesWereActive && !this.sunglassesActive) {
      if (this.snailCooldownFreezeUntil <= this.elapsed + 1e-9) {
        for (const brick of this.bricks) brick.readyAt = Math.min(brick.readyAt, this.sunglassesUntil);
      }
    }
    if (this.stuckUntil && this.stuckUntil <= this.elapsed + 1e-9) {
      this.releasedAt = this.stuckUntil;
      this.stuckUntil = 0;
    }
    this.updateBubbleTrap(dt);
    this.updateCatCircleTrap(dt);
    if (this.checkOffscreenDeath()) { this.tickStart = null; return; }
    const heldBall = this.mittBall;
    if (heldBall?.fuse !== undefined) {
      heldBall.fuse -= this.elapsed - heldBall.bornAt;
      heldBall.bornAt = this.elapsed;
      if (heldBall.fuse <= 1e-9) {
        this.mittBall = null;
        this.detonateSoccerBall({ ...heldBall, x: this.cat.x, y: this.cat.y });
      }
    }
    this.updateBarriers(dt);
    this.prepareSpawns();
    this.spawnCustomEvents();
    if (this.state !== 'playing') { this.tickStart = null; return; }
    if (this.terrainImpact) {
      this.updateTerrainImpact(dt);
      if (this.state === 'playing') {
        const detonations = [];
        this.soccerBalls = this.soccerBalls.filter(ball => {
          if (ball.fuse === undefined) return true;
          ball.fuse -= Math.min(dt, Math.max(0, this.elapsed - ball.bornAt));
          if (ball.fuse > 1e-9) return true;
          detonations.push(ball);
          return false;
        });
        for (const ball of detonations) this.detonateSoccerBall(ball);
        if (this.hearts <= 0) this.state = 'lost';
      }
      this.tickStart = null;
      return;
    }
    while (this.nextEvent < this.level.food.length && this.level.food[this.nextEvent][0] <= this.elapsed + 1e-9) {
      this.spawn(this.level.food[this.nextEvent++]);
    }
    while (this.nextEnemy < this.level.enemies.length && this.level.enemies[this.nextEnemy][0] <= this.elapsed + 1e-9) this.spawnEnemies(this.level.enemies[this.nextEnemy++]);
    while (this.nextWeapon < this.level.weapons.length && this.level.weapons[this.nextWeapon][0] <= this.elapsed + 1e-9) {
      const event = this.level.weapons[this.nextWeapon++];
      this.weapons.push(...this.takeSpawn(event, entry => this.createScheduledCollectible(entry)));
    }
    const itemEvents = this.level.items ?? [];
    while (this.nextItem < itemEvents.length && itemEvents[this.nextItem][0] <= this.elapsed + 1e-9) {
      const event = itemEvents[this.nextItem++];
      this.items.push(...this.takeSpawn(event, entry => this.createScheduledCollectible(entry)));
    }
    for (const [event, pending] of this.pendingSpawns) {
      if (pending.kind === 'heart' && pending.time <= this.elapsed + 1e-9) {
        this.healing.push(...pending.items);
        this.pendingSpawns.delete(event);
      }
      if (['obstruction', 'bumper'].includes(pending.kind) && pending.time <= this.elapsed + 1e-9) {
        (pending.kind === 'bumper' ? this.bumpers : this.obstructions).push(...pending.items);
        if (pending.kind === 'obstruction') for (const obstruction of pending.items) obstruction.fadeInAt = this.elapsed;
        for (const obstruction of pending.items) this.clearAppearingObstruction(obstruction);
        this.pendingSpawns.delete(event);
      }
    }
    if (this.state !== 'playing') { this.tickStart = null; return; }
    this.updateCatTracks(dt);
    this.openKeydoors(this.tickStart.x, this.tickStart.y, true);
    this.moveAttachedRopeDart();
    this.clearBlockedPickups();
    this.food = this.food.filter(item => (this.cookieActive && this.entityVisible(item, COOKIE_FOOD_MARGIN))
      || item.expires > this.elapsed + 1e-9);
    const cat = this.cat;
    const parts = this.brickParts();
    this.updateHazardEmitters(dt, parts);
    this.resolveCatSolidOverlaps(parts);
    if (this.state !== 'playing') { this.tickStart = null; return; }
    for (const part of parts) {
      if (this.touchingPart(part)) this.recordCatBrickTypes(this.bricks[part.id], this.catBlockProgress.touched);
    }
    if (this.portalArrival !== null && !parts.some(part => part.id === this.portalArrival && this.touchingPart(part))) this.portalArrival = null;
    for (const id of this.spawnerTouching) {
      if (!parts.some(part => part.id === id && this.touchingPart(part))) this.spawnerTouching.delete(id);
    }
    for (const brick of this.bricks) {
      if (brick.spawner && brick.absorbedBy === null
        && parts.some(part => part.id === brick.id && this.touchingPart(part))) this.touchSpawner(brick);
      if (brick.turret && brick.absorbedBy === null
        && parts.some(part => part.id === brick.id && this.touchingPart(part))) this.touchTurret(brick);
    }
    const ride = this.conveyorRide;
    if (this.ropeDart) {
      const dart = this.ropeDart;
      const distance = Math.hypot(dart.x - cat.x, dart.y - cat.y);
      if (dart.phase === 'pulling' && distance > 1e-9) {
        const speed = SPEED * (this.capeActive ? CAPE_SPEED_MULTIPLIER : 1);
        cat.vx = (dart.x - cat.x) / distance * speed;
        cat.vy = (dart.y - cat.y) / distance * speed;
      } else if (dart.phase !== 'returning') {
        this.conveyorRide = null;
        cat.vx = 0; cat.vy = 0;
      }
    }
    let rideEnd = false;
    if (ride && !this.ropeDart) {
      const edge = this.conveyorEdge(ride.id, parts);
      if (!edge) {
        this.conveyorRide = null;
        cat.vx = 0; cat.vy = 0;
      } else {
        const sign = this.bricks[ride.id].conveyorDirection === 'counterclockwise' ? -1 : 1;
        const remaining = Math.max(0, sign > 0 ? edge.length - edge.along : edge.along);
        const speed = Math.min(CONVEYOR_SPEED, remaining / dt);
        cat.vx = edge.tx * sign * speed; cat.vy = edge.ty * sign * speed;
        this.capeFlightMultiplier = 1;
        rideEnd = remaining <= CONVEYOR_SPEED * dt + 1e-9;
      }
    }
    this.applyRoboStarGravity(dt);
    let dx = this.bubbleTrap || this.catCircleTrap ? 0 : cat.vx * dt;
    let dy = this.bubbleTrap || this.catCircleTrap ? 0 : cat.vy * dt;
    let ropeObstruction = false;
    if (this.ropeDart?.phase === 'pulling') {
      const distance = Math.hypot(this.ropeDart.x - cat.x, this.ropeDart.y - cat.y);
      const fraction = Math.min(1, distance / (Math.hypot(dx, dy) || 1));
      dx *= fraction; dy *= fraction;
      const contact = Math.min(1, ...this.obstructions.map(obstruction =>
        obstructionContact(cat.x, cat.y, dx, dy, cat.radius, obstruction)));
      ropeObstruction = contact < 1;
      dx *= contact; dy *= contact;
    } else if (this.obstructions.length) {
      const motion = { x: cat.x + dx, y: cat.y + dy, radius: cat.radius };
      this.moveAroundObstructions(motion, cat, true);
      dx = motion.x - cat.x; dy = motion.y - cat.y;
      if (Math.hypot(dx, dy) < 1e-5 && this.terrainAt(cat.x, cat.y)?.type === 'ice') {
        cat.vx = 0; cat.vy = 0;
      }
    }
    for (const id of this.paintTouching) {
      if (!parts.some(part => part.id === id && Math.hypot(
        cat.x - Math.max(part.x, Math.min(part.x + part.w, cat.x)),
        cat.y - Math.max(part.y, Math.min(part.y + part.h, cat.y))) <= cat.radius + 1e-6)) {
        this.paintTouching.delete(id);
      }
    }
    const originalSpikes = this.sawStartedAt === null && (dx || dy || this.spikeTouching.size) ? this.spikeParts(parts) : [];
    const stampAvailable = Boolean(this.dittoSource && this.dittoStamp);
    let spikes = originalSpikes;
    if (stampAvailable && this.sawStartedAt === null) {
      const margin = cat.radius + 14;
      spikes = this.bricks.filter(brick => brick.absorbedBy === null
        && (brick.portal ? brick.spikes : this.dittoSource.spikes)
        && parts.some(part => part.id === brick.id
          && part.x <= Math.max(cat.x, cat.x + dx) + margin && part.x + part.w >= Math.min(cat.x, cat.x + dx) - margin
          && part.y <= Math.max(cat.y, cat.y + dy) + margin && part.y + part.h >= Math.min(cat.y, cat.y + dy) - margin))
        .flatMap(brick => brickSpikes(parts.filter(part => part.id === brick.id), this.width, this.height).triangles
          .map(triangle => ({ id: brick.id, triangle })));
    }
    for (const id of this.spikeTouching) {
      const touching = parts.some(part => part.id === id &&
        Math.hypot(cat.x - Math.max(part.x, Math.min(part.x + part.w, cat.x)),
          cat.y - Math.max(part.y, Math.min(part.y + part.h, cat.y))) <= cat.radius + 1e-6)
        || spikes.some(spike => spike.id === id && spike.triangle.some(([x, y], i, triangle) =>
          distanceToSegment(cat.x, cat.y, x, y, ...triangle[(i + 1) % 3]) <= cat.radius + 1e-6));
      if (!touching) this.spikeTouching.delete(id);
    }
    let contact = 1;
    let contacts = [];
    let bumperContacts = [];
    let collectingSaw = false;
    let bumperTime = Infinity;
    let bubbleHit = null, bubbleTime = Infinity;
    if (dx || dy) {
      const candidates = this.collisionCandidates(parts, cat.x, cat.y, dx, dy, cat.radius);
      for (const brick of candidates) {
        if (this.conveyorRide?.id === brick.id) {
          // The center follows the union's radius-expanded rim, including corner clearance.
          continue;
        }
        const effectiveSpikes = this.sawStartedAt === null && !brick.seam && (stampAvailable && !this.bricks[brick.id].portal
          ? this.dittoSource.spikes : this.bricks[brick.id].spikes);
        const body = effectiveSpikes ? spikeBrickBody(brick, this.width, this.height) : brick;
        const t = brickContact(cat.x, cat.y, dx, dy, cat.radius, { ...brick, collisionBody: body });
        if (t < contact - 1e-9) { contact = t; contacts = [brick]; }
        else if (t <= contact + 1e-9 && t <= 1) contacts.push(brick);
      }
      for (const spike of spikes) {
        const t = spikeContact(cat.x, cat.y, dx, dy, cat.radius, spike.triangle);
        if (t < contact - 1e-9) { contact = t; contacts = [spike]; }
        else if (t <= contact + 1e-9 && t <= 1) contacts.push(spike);
      }
      bumperTime = Infinity;
      for (const bumper of this.bumpers) {
        const time = this.hazardObjectContact(bumper, dx, dy, dt);
        if (time < bumperTime) bumperTime = time;
      }
      if (bumperTime < contact - 1e-9) { contact = bumperTime; contacts = []; }
      if (bumperTime <= contact + 1e-9 && bumperTime <= 1) {
        bumperContacts = this.bumpers.filter(bumper =>
          Math.abs(this.hazardObjectContact(bumper, dx, dy, dt) - bumperTime) <= 1e-9);
      }
      collectingSaw = this.items.some(item => item.type === 'saw-blade'
        && (item.expires == null || item.expires > this.elapsed + 1e-9)
        && distanceToSegment(item.x, item.y, cat.x, cat.y, cat.x + dx * contact, cat.y + dy * contact) <= cat.radius + 14);
      if (collectingSaw) {
        contact = 1;
        contacts = [];
        for (const brick of candidates) {
          if (this.conveyorRide?.id === brick.id) continue;
          const t = brickContact(cat.x, cat.y, dx, dy, cat.radius, { ...brick, collisionBody: null });
          if (t < contact - 1e-9) { contact = t; contacts = [brick]; }
          else if (t <= contact + 1e-9 && t <= 1) contacts.push(brick);
        }
      }
      if (collectingSaw || bumperTime < contact - 1e-9) {
        bumperContacts = [];
        bumperTime = Infinity;
        for (const bumper of this.bumpers) {
          const time = this.hazardObjectContact(bumper, dx, dy, dt);
          if (time < bumperTime) bumperTime = time;
        }
        if (bumperTime < contact - 1e-9) { contact = bumperTime; contacts = []; }
        if (bumperTime <= contact + 1e-9 && bumperTime <= 1) {
          bumperContacts = this.bumpers.filter(bumper =>
            Math.abs(this.hazardObjectContact(bumper, dx, dy, dt) - bumperTime) <= 1e-9);
        }
      }
    }
    if (!dx && !dy && !this.bubbleTrap && !this.catCircleTrap) {
      bumperTime = Math.min(Infinity, ...this.bumpers.filter(bumper => bumper.hazardShot || bumper.track)
        .map(bumper => this.hazardObjectContact(bumper, 0, 0, dt)));
      if (bumperTime <= 1) {
        contact = bumperTime;
        bumperContacts = this.bumpers.filter(bumper => (bumper.hazardShot || bumper.track)
          && Math.abs(this.hazardObjectContact(bumper, 0, 0, dt) - bumperTime) <= 1e-9);
      }
    }
    if (!this.bubbleTrap && !this.catCircleTrap) for (const bubble of this.bubbles) {
      const time = this.hazardObjectContact(bubble, dx, dy, dt);
      if (time < bubbleTime) { bubbleTime = time; bubbleHit = bubble; }
    }
    let circleHit = null, circleTime = Infinity;
    if (!this.bubbleTrap && !this.catCircleTrap) for (const circle of this.catCircles) {
      if (circle === this.catCircleIgnore) continue;
      const time = this.hazardObjectContact(circle, dx, dy, dt);
      if (time < circleTime) { circleTime = time; circleHit = circle; }
    }
    if (bubbleHit && bubbleTime <= contact + 1e-9 && bubbleTime <= 1
      && bubbleTime <= bumperTime + 1e-9 && bubbleTime <= circleTime + 1e-9) {
      contact = bubbleTime;
      contacts = [];
      bumperContacts = [];
      bumperTime = Infinity;
    }
    if (circleHit && circleTime < contact - 1e-9 && circleTime < bumperTime - 1e-9
      && circleTime < bubbleTime - 1e-9) {
      contact = circleTime;
      contacts = [];
      bumperContacts = [];
      bumperTime = Infinity;
      bubbleHit = null;
    }
    const terrainContact = this.firstHazardTerrainEntry(
      { x: cat.x, y: cat.y }, { x: cat.x + dx, y: cat.y + dy });
    let terrainHit = null;
    if (terrainContact && terrainContact.t <= contact + 1e-9) {
      contact = terrainContact.t;
      contacts = [];
      bumperContacts = [];
      bubbleHit = null;
      collectingSaw = false;
      terrainHit = terrainContact;
    }
    const door = this.keydoorContacts({ ...cat, x: cat.x + dx * contact, y: cat.y + dy * contact }, cat.x, cat.y)
      .find(({ obstruction }) => this.keys >= obstruction.keysRequired);
    if (door && door.time < 1 - 1e-9) {
      contact *= door.time;
      contacts = []; bumperContacts = []; bubbleHit = null; circleHit = null;
      collectingSaw = false; terrainHit = null;
    }
    const endX = cat.x + dx * contact, endY = cat.y + dy * contact;
    // A sealed seam contact belongs to the nearest brick beside the gap.
    contacts = contacts.flatMap(part => part.seam ? seamContactParts(part, endX, endY) : [part]);
    if (this.pendingMove) {
      const { target, dart } = this.pendingMove;
      if (this.target !== target || (dart && this.ropeDart !== dart)) this.pendingMove = null;
      else if ((!dart || dart.phase === 'pulling') && (endX !== cat.x || endY !== cat.y)) {
        this.moves++;
        this.pendingMove = null;
      }
    }
    for (const part of contacts) this.recordCatBrickTypes(this.bricks[part.id], this.catBlockProgress.touched);
    this.attractFoodToCat(dt * contact, endX, endY);
    this.food = this.food.filter(item => {
      if (distanceToSegment(item.x, item.y, cat.x, cat.y, endX, endY) > cat.radius + 12) return true;
      const value = FOODS[item.type].value;
      this.score += value;
      this.openTriggeredObstructions('food');
      this.recordPickup(item, 'food', value);
      return false;
    });
    while (this.score >= this.nextHeart) {
      const event = { time: this.elapsed + 1 };
      const point = this.randomPickupPoint(event.time);
      if (point) this.pendingSpawns.set(event, { kind: 'heart', time: event.time, items: [point] });
      this.nextHeart += this.level.heartCost;
    }
    if (terrainHit) {
      this.resolveTerrainContact(terrainHit.terrain, endX, endY, dx, dy);
      this.checkCatBlockAchievement();
      this.recordCatPosition();
      this.tickStart = null;
      return;
    }
    const startX = cat.x, startY = cat.y;
    cat.x = endX; cat.y = endY;
    if (this.ropeDart?.phase === 'pulling') {
      const blocked = contacts.length || bumperContacts.length || ropeObstruction;
      const reach = blocked ? cat.radius + ROPE_DART_RADIUS : 1e-6;
      if (Math.hypot(this.ropeDart.x - endX, this.ropeDart.y - endY) <= reach) {
        const vx = cat.vx, vy = cat.vy;
        this.collectRopeDart();
        if (bumperContacts.length || contacts.some(part => {
          const brick = this.bricks[part.id];
          return brick.springs || brick.portal;
        })) {
          // Surface responses use the incoming pull velocity, not leftover momentum.
          cat.vx = vx; cat.vy = vy;
        }
      } else if (blocked) {
        // Koshi's larger collision body may stop short of the dart on angled approaches.
        this.ropeDart.phase = 'returning';
      }
      if (ropeObstruction) { cat.vx = 0; cat.vy = 0; this.target = null; }
    }
    if (bubbleHit && bubbleTime <= contact + 1e-9 && bubbleTime <= 1) {
      this.bubbles = this.bubbles.filter(bubble => bubble !== bubbleHit);
      if (this.roguelike?.bubbleImmunity) {
        this.bubblePops.push({ x: bubbleHit.x, y: bubbleHit.y, color: bubbleHit.color, age: 0 });
      } else {
        cat.vx = 0; cat.vy = 0;
        this.bubbleTrap = { color: bubbleHit.color, fromX: endX, fromY: endY,
          x: bubbleHit.x, y: bubbleHit.y, age: 0, transition: .18, duration: SLIMES[bubbleHit.color].duration };
      }
    }
    if (circleHit && circleTime <= contact + 1e-9 && circleTime <= 1 && !bubbleHit) {
      this.catCircleTrap = { circle: circleHit, fromX: endX, fromY: endY,
        x: circleHit.x, y: circleHit.y, age: 0, transition: .18 };
      cat.vx = 0; cat.vy = 0;
      this.target = null;
    }
    const spikeIds = new Set(contacts.filter(part => this.bricks[part.id].spikes).map(part => part.id));
    const sawing = this.sawStartedAt !== null || collectingSaw;
    const stamping = stampAvailable && contacts.some(part => !this.bricks[part.id].portal);
    this.updateObstructionSpikeDamage(this.tickStart?.x ?? startX, this.tickStart?.y ?? startY);
    const keydoorOpened = this.openKeydoors(startX, startY);
    if (!sawing && !stamping) {
      if (!this.roguelike?.spikeImmunity && [...spikeIds].some(id => !this.spikeTouching.has(id))) this.takeDamage();
      for (const id of spikeIds) this.spikeTouching.add(id);
    }
    this.combat(dt, startX, startY);
    if (this.bossDefeated) {
      if (this.hearts <= 0) this.state = 'lost';
      this.tickStart = null; return;
    }
    this.updateTurrets(dt);
    this.updateHazardDamage(dt, parts, startX, startY);
    const sawTarget = contacts.map(part => this.bricks[part.id]).find(brick => !['cinder', 'goal'].includes(brick.kind));
    const sawed = sawTarget && this.sawBrick(sawTarget, parts);
    if (!sawed) {
      const stampTarget = contacts.map(part => this.bricks[part.id]).find(brick => !brick.portal && brick.kind !== 'goal');
      if (stampTarget) this.stampBrick(stampTarget, parts);
    }
    this.paintBricks(contacts, sawed);
    if (!sawed && this.chisel) {
      for (const part of contacts) {
        if (this.splitBrick(this.bricks[part.id])) break;
      }
    }
    for (const part of contacts) this.recordCatBrickTypes(this.bricks[part.id], this.catBlockProgress.touched);
    if (sawing || stamping) {
      for (const part of contacts) if (this.bricks[part.id].spikes) spikeIds.add(part.id);
      for (const id of spikeIds) if (!this.bricks[id].spikes) spikeIds.delete(id);
      if ([...spikeIds].some(id => !this.spikeTouching.has(id)) && !this.roguelike?.spikeImmunity) this.takeDamage();
      for (const id of spikeIds) this.spikeTouching.add(id);
    }
    for (const id of new Set(contacts.map(part => part.id))) {
      const brick = this.bricks[id];
      if (brick.spawner) this.touchSpawner(brick);
      if (brick.turret) this.touchTurret(brick);
    }
    const portal = contacts.map(part => this.bricks[part.id]).find(brick => brick.portal);
    const teleported = portal && this.travelPortal(portal, parts);
    if (contacts.length && !teleported) {
      this.conveyorRide = null;
      const solid = contacts.filter(part => !this.bricks[part.id].springs);
      if (solid.length || ride) {
        cat.vx = 0; cat.vy = 0;
        const slimes = this.roguelike?.slimeImmunity ? []
          : solid.map(part => this.bricks[part.id]).filter(brick => brick.slimed)
            .sort((a, b) => SLIMES[b.slimeColor ?? 'green'].duration - SLIMES[a.slimeColor ?? 'green'].duration);
        if (slimes.length) {
          this.stuckColor = slimes[0].slimeColor ?? 'green';
          this.stuckUntil = this.elapsed - dt + dt * contact + SLIMES[this.stuckColor].duration;
          this.releasedAt = null;
        } else if (!ride && !spikeIds.size) {
          const conveyor = solid.find(part => this.conveyorEdge(part.id, parts));
          if (conveyor && contacts.every(part => part.id === conveyor.id)) this.conveyorRide = { id: conveyor.id };
        }
      } else {
        for (const part of contacts) {
          const brick = this.bricks[part.id];
          const normal = brickNormal(cat.x, cat.y, part);
          if (!normal) continue;
          if (cat.vx * normal.x + cat.vy * normal.y >= 0) continue;
          Object.assign(cat, reflectVelocity(cat.vx, cat.vy, normal));
          brick.hitAt = this.elapsed;
          brick.hitNormal = normal;
          brick.hitPoint = { x: cat.x - normal.x * cat.radius, y: cat.y - normal.y * cat.radius };
        }
      }
      this.target = null;
    }
    if (bumperContacts.length && !teleported) {
      let launchBlocked = false;
      for (const bumper of bumperContacts) {
        const moving = bumper.hazardShot || bumper.track;
        let nx = bumper.launchNormal?.x ?? cat.x - bumper.x;
        let ny = bumper.launchNormal?.y ?? cat.y - bumper.y;
        let distance = Math.hypot(nx, ny);
        if (distance < 1e-9) {
          const speed = Math.hypot(cat.vx, cat.vy) || 1;
          nx = -cat.vx / speed; ny = -cat.vy / speed;
          distance = 1;
        }
        nx /= distance; ny /= distance;
        const incoming = (cat.vx - (moving ? bumper.vx : 0)) * nx
          + (cat.vy - (moving ? bumper.vy : 0)) * ny;
        if (incoming >= -1e-9 && !bumper.launchNormal) continue;
        if (moving) {
          if (incoming < -1e-9) {
            const speed = Math.hypot(cat.vx, cat.vy) || SPEED;
            const reflected = reflectVelocity(cat.vx - bumper.vx, cat.vy - bumper.vy, { x: nx, y: ny });
            const length = Math.hypot(reflected.vx, reflected.vy);
            cat.vx = reflected.vx / length * speed; cat.vy = reflected.vy / length * speed;
          }
          this.conveyorRide = null;
        } else Object.assign(cat, reflectVelocity(cat.vx, cat.vy, { x: nx, y: ny }));
        const multiplier = OBJECTS[bumper.type].speedMultiplier;
        cat.vx *= multiplier; cat.vy *= multiplier;
        if (bumper.launchNormal) {
          const along = (cat.x - bumper.x) * nx + (cat.y - bumper.y) * ny;
          const across = (cat.x - bumper.x) * ny - (cat.y - bumper.y) * nx;
          const radius = cat.radius + bumper.radius + .01;
          const shove = Math.max(0, Math.sqrt(Math.max(0, radius * radius - across * across)) - along);
          let time = 1;
          for (const part of this.collisionCandidates(parts, cat.x, cat.y, nx * shove, ny * shove, cat.radius)) {
            time = Math.min(time, brickContact(cat.x, cat.y, nx * shove, ny * shove, cat.radius, part));
          }
          cat.x += nx * shove * time; cat.y += ny * shove * time;
          launchBlocked ||= time < 1;
        } else {
          cat.x = bumper.x + nx * (cat.radius + bumper.radius + .01);
          cat.y = bumper.y + ny * (cat.radius + bumper.radius + .01);
        }
        if (this.catCircleTrap) this.catCircleTrap = null;
        bumper.hitAt = this.elapsed;
        bumper.hitNormal = { x: nx, y: ny };
        this.target = null;
      }
      if (launchBlocked || this.catInsideBrick(parts)) {
        this.popBubbleTrap();
        this.hearts = 0;
        this.tookDamage = true;
        cat.vx = 0; cat.vy = 0;
        this.boosted = false;
        this.conveyorRide = null;
      }
    }
    this.resolveCatSolidOverlaps(parts, true);
    if (keydoorOpened) {
      cat.vx = 0; cat.vy = 0;
      this.target = null; this.conveyorRide = null;
    }
    if (rideEnd && !this.conveyorEdge(ride.id, parts)) {
      this.conveyorRide = null;
      cat.vx = 0; cat.vy = 0;
    }
    if (this.catCircleIgnore
      && Math.hypot(cat.x - this.catCircleIgnore.x, cat.y - this.catCircleIgnore.y)
        > this.catCircleIgnore.radius + cat.radius + 1e-6) this.catCircleIgnore = null;
    if (!cat.vx && !cat.vy) this.boosted = false;
    if (this.state === 'playing' && this.hearts > 0) {
      const onIce = !this.iceSkateActive && this.terrainAt(cat.x, cat.y)?.type === 'ice';
      if (onIce && (cat.vx || cat.vy)) this.iceDirectionLocked = true;
      else {
        this.iceDirectionLocked = false;
        if (this.iceSteer) {
          const queued = this.iceSteer;
          this.iceSteer = null;
          this.steer(queued.id, queued.x, queued.y);
        }
      }
    }
    this.clearBlockedPickups();
    if (this.checkOffscreenDeath()) {
      this.checkCatBlockAchievement();
      this.recordCatPosition();
      this.tickStart = null;
      return;
    }
    if (cat.x - cat.radius < 0 || cat.x + cat.radius > this.width || cat.y - cat.radius < 0 || cat.y + cat.radius > this.height || this.hearts <= 0) {
      this.state = 'lost';
    } else if (this.level.teamGoalsGoal && this.teamRaceWinner) {
      this.state = this.teamRaceWinner === 'koshi' ? 'won' : 'lost';
    } else if (!this.level.bossLevel && !this.level.survive && !this.level.teamGoalsGoal && this.score >= this.level.goal && this.enemies >= (this.level.killGoal ?? 0)
      && this.goals >= (this.level.goalsGoal ?? 0)) {
      this.state = 'won';
    } else if (this.elapsed >= this.timeLimit - 1e-9) {
      this.elapsed = this.timeLimit;
      this.state = this.level.survive ? 'won' : 'lost';
    }
    this.resolveCatLadyShots();
    this.checkCatBlockAchievement();
    this.recordCatPosition();
    this.tickStart = null;
  }
}

// Classic scripts work over file:// as well as HTTP; Node uses the same engine.
const api = { Game, Cutscene, cameraAt, boardDimensions, CHARACTERS, SCENE_THEMES, SCENE_ACCESSORIES, SCENE_ACCESSORY_GROUPS, validateCutscene, INFO_GRAPHICS, validateLevelInfo, levelObjective, WIDTH, HEIGHT, DURATION, GOAL, SPEED, CONVEYOR_SPEED, SPAWN_SPACING, SOCCER_FRICTION, COW_SPEED, COW_EAT_DURATION, SHARPSHOOTER_BOW, OBSTRUCTION_RADIUS, OBSTRUCTION_PATTERNS, OBSTRUCTION_PRESETS, OBSTRUCTION_SIZES, obstructionGeometry, obstructionPresetGeometry, obstructionVertices, obstructionSurface, obstructionSpikes, COOLDOWNS, SLIMES, SHIELDS, CAT_SHIELDS, FOODS, ITEMS, CAT_BLOCK_MESSAGES, CAT_BLOCK_TRIGGERS, CAT_BRICK_TYPES, catBlockDescription, catBlockObjective, OBJECTS, SCHEDULE, LEVEL_DATA, LEVELS, SWORDS, HAMMERS, AXES, WEAPONS, PORTALS, CONTACT_SURFACES, brickEnabled, goalTiles, portalPairIssues, makeBricks, matchingBricks, brickContact, seamSealedParts, validateCustomLevel, snapWheel, turretGeometry, middleBrickInGroup, brickPerimeter, brickRegions, brickEditRegions, brickShape, brickRecharge, brickSlime, brickSpring, brickSpikes, brickConveyor };
Object.assign(api, { allowsBoundaryPlacement, boundaryPlacementMargins });
api.HAZARDS = HAZARDS;
api.CAT_LADY_POINTER = CAT_LADY_POINTER;
api.ROPE_DARTS = ROPE_DARTS;
api.hazardEnabled = hazardEnabled;
Object.assign(api, { catTrackPath, catTrackPoint, catTrackProjection, validateCatTracks, terrainContains, validateTerrainRegions });
Object.assign(api, { YARN_TRAIL_LENGTH, SOCCER_SHOCK_DURATION, replicantTransitionProgress });
api.OBSTRUCTION_SCORE_TRIGGERS = OBSTRUCTION_SCORE_TRIGGERS;
api.isBossType = isBossType;
api.isOctopusType = isOctopusType;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
} else {
  globalThis.KoshiGame = api;
}
})();
