const test = require('node:test');
const assert = require('node:assert/strict');
const { Game, LEVELS, SPAWN_SPACING } = require('../src/game.js');

const seeded = (seed = 7) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const blank = { version: 1, id: 'Spacing test', duration: 60, goal: 1000, heartCost: null, brickSet: 1, events: [] };
const closest = points => {
  let gap = Infinity;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) gap = Math.min(gap, Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y));
  }
  return gap;
};

test('random pickups retry until they are spaced from food, items, weapons, hearts and queued spawns', () => {
  for (const portrait of [false, true]) {
    for (let seed = 1; seed <= 20; seed++) {
      const game = new Game(seeded(seed), { customLevel: blank, portrait });
      game.start();
      for (let i = 0; i < 4; i++) game.weapons.push(game.createCollectible(0, 'bronze'));
      for (let i = 0; i < 4; i++) game.items.push(game.createCollectible(0, 'kitty-cape'));
      for (let i = 0; i < 3; i++) game.healing.push(game.randomPickupPoint());
      game.food.push(...game.createFood([0, 'S', 'H', 10]));
      game.food.push(...game.createFood([0, 'R3', 'B', 10]));
      game.pendingSpawns.set({}, { kind: 'item', time: 1, items: [game.createCollectible(1, 'battery')] });
      game.food.push(...game.createFood([0, 'S', 'C', 10]));
      const queued = [...game.pendingSpawns.values()].flatMap(spawn => spawn.items);
      assert.ok(closest([...game.weapons, ...game.items, ...game.healing, ...game.food, ...queued]) >= SPAWN_SPACING,
        `seed ${seed}, portrait ${portrait}`);
    }
  }
});

test('patterned food keeps its shape but the whole pattern avoids other pickups', () => {
  const game = new Game(seeded(3), { customLevel: blank });
  game.start();
  game.items.push(game.createCollectible(0, 'stopwatch'), game.createCollectible(0, 'eggplant'));
  const line = game.createFood([0, 'L3', 'S', 10]);
  assert.ok(Math.abs(Math.hypot(line[0].x - line[1].x, line[0].y - line[1].y) - 55) < 1e-9);
  for (const piece of line) {
    for (const item of game.items) assert.ok(Math.hypot(piece.x - item.x, piece.y - item.y) >= SPAWN_SPACING);
  }
});

const terrain = (type, left, top, right, bottom) => ({
  id: type, type, nodes: [[left, top], [right, top], [right, bottom], [left, bottom]].map(([x, y]) => ({ x, y })),
});

test('scheduled random pickups avoid water and lava without moving fixed placements', () => {
  for (const hazard of ['water', 'lava']) {
    const game = new Game(() => .5, { customLevel: { ...blank,
      terrains: [terrain(hazard, .3, .3, .7, .7)],
      events: [
        { time: 0, kind: 'item', type: 'battery', x: .5, y: .5 },
        { time: 1, kind: 'item', type: 'stopwatch', random: true },
        { time: 1, kind: 'item', type: 'eggplant', random: true, randomCount: 2 },
        { time: 1, kind: 'weapon', type: 'bronze', random: true, group: { shape: 'line', count: 2, size: .1 } },
      ],
    } });
    game.start();
    assert.deepEqual(game.items[0], { ...game.campaignEventPoint(.5, .5), type: 'battery' });
    assert.equal(game.spawnCues.length, 5);
    Object.assign(game.cat, game.campaignEventPoint(.85, .85));
    game.update(1);
    const pickups = [...game.items, ...game.weapons].filter(item => item.type !== 'battery');
    assert.equal(pickups.length, 5);
    assert.ok(pickups.every(item => game.terrainAt(item.x, item.y) === null));
  }
});

test('a random timed pickup is skipped when the whole playfield is hazardous', t => {
  const warn = t.mock.method(console, 'warn');
  const game = new Game(() => .5, { customLevel: { ...blank,
    terrains: [terrain('water', 0, 0, 1, 1)],
    events: [{ time: 1, kind: 'item', type: 'battery', random: true }],
  } });
  game.start();
  assert.equal(game.spawnCues.length, 0);
  game.elapsed = 1;
  game.spawnCustomEvents();
  assert.equal(game.items.length, 0);
  assert.equal(warn.mock.callCount(), 1);
});

test('a crowded or constant random source falls back to the roomiest spot without hanging', () => {
  const game = new Game(() => .5, { customLevel: blank });
  game.start();
  game.items.push(game.createCollectible(0, 'stopwatch'));
  const point = game.createCollectible(0, 'eggplant');
  assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
  assert.ok(closest([game.items[0], point]) >= SPAWN_SPACING);
  game.items.push(point);
  const scattered = game.createFood([0, 'R3', 'S', 10]);
  assert.equal(scattered.length, 3);
  assert.ok(closest([...game.items, ...scattered]) >= SPAWN_SPACING);
});

test('constant random pickups search unoccupied space before reducing spacing, including queued pickups', () => {
  for (const options of [{}, { portrait: true, scale: .3 }]) {
    const game = new Game(() => .5, { customLevel: blank, ...options });
    game.start();
    game.pendingSpawns.set({}, { kind: 'weapon', time: 1, items: [game.createCollectible(1, 'silver')] });
    for (let i = 0; i < 15; i++) game.items.push(game.createCollectible(0, 'battery'));
    assert.ok(closest(game.collectiblePoints()) >= SPAWN_SPACING);
  }
});

test('when preferred spacing is full, fallback uses remaining room instead of overlapping pickups', () => {
  const game = new Game(() => .5, { customLevel: blank });
  game.start();
  const bounds = game.bounds();
  for (let y = bounds.top; y <= bounds.bottom; y += 60) {
    for (let x = bounds.left; x <= bounds.right; x += 60) game.items.push({ x, y, type: 'battery' });
  }
  const point = game.randomPickupPoint();
  const gap = Math.min(...game.items.map(item => Math.hypot(point.x - item.x, point.y - item.y)));
  assert.ok(gap >= 32, `available non-overlapping space is used: ${gap}`);
});

test('campaign random spawns stay spaced during play; designer-placed spawns keep their positions', () => {
  for (const index of [0, 12, 30, 40, LEVELS.findIndex(level => level.name === 'Turret derby'), LEVELS.length - 1]) {
    const game = new Game(seeded(index + 1), { level: index });
    const placed = new WeakSet(), create = game.createCustomSpawn.bind(game);
    game.createCustomSpawn = event => { const spawned = create(event); spawned.forEach(entry => placed.add(entry)); return spawned; };
    game.start();
    let worst = Infinity;
    for (let t = 0; t < 40 && game.state === 'playing'; t += 1 / 30) {
      const before = new Set([...game.food, ...game.items, ...game.weapons, ...game.healing]);
      game.update(1 / 30);
      const live = [...game.food, ...game.items, ...game.weapons, ...game.healing];
      for (const fresh of live.filter(entry => !before.has(entry) && !placed.has(entry))) {
        const others = live.filter(entry => entry !== fresh && before.has(entry));
        for (const other of others) worst = Math.min(worst, Math.hypot(fresh.x - other.x, fresh.y - other.y));
      }
    }
    assert.ok(worst >= SPAWN_SPACING - 1e-6 || worst === Infinity, `${LEVELS[index].number}: ${worst}`);
  }
});
