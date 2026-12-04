const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const gameApi = require('../src/game.js');
const { Game, validateCustomLevel, snapWheel, brickEditRegions, COOLDOWNS, CONTACT_SURFACES, OBJECTS } = gameApi;

const blank = () => ({ version: 1, id: 'Fixed spawners', duration: 60, goal: 1000, heartCost: null, brickSet: 1, events: [] });
const region = { edge: 'top', start: 0, end: .1, kind: 'normal' };
const levelFor = spawner => ({ ...blank(), brickTypes: [{ ...region, spawner }] });
const point = item => ({ x: item.x, y: item.y });
const quad = (...vertices) => vertices.map(([x, y]) => ({ x, y }));

test('spawners default to active and inactive spawners spend a Battery even on first use', () => {
  const spawn = { kind: 'item', type: 'smiley-cookie', x: .35, y: .4 };
  assert.throws(() => validateCustomLevel(levelFor({ ...spawn, initiallyActive: 'false' })), /initiallyActive must be a boolean/);
  for (const setting of [{}, { initiallyActive: true }, { initiallyActive: false }]) {
    const level = levelFor({ ...spawn, ...setting });
    const inactive = setting.initiallyActive === false;
    assert.deepEqual(validateCustomLevel(level), level);
    const game = new Game(() => .5, { customLevel: level });
    game.start();
    const brick = game.bricks.find(brick => brick.spawner);
    assert.equal(brick.spawned, inactive);
    game.touchSpawner(brick);
    assert.equal(game.items.length, inactive ? 0 : 1);
    game.spawnerTouching.clear();
    game.batteries = 2;
    game.touchSpawner(brick);
    game.touchSpawner(brick);
    assert.equal(game.batteries, 1, 'continuous contact spends only one Battery');
    assert.equal(game.items.length, inactive ? 1 : 2);
    game.spawnerTouching.clear();
    game.touchSpawner(brick);
    assert.equal(game.batteries, 0);
    assert.equal(game.items.length, inactive ? 2 : 3);
    game.reset();
    assert.equal(game.bricks.find(brick => brick.spawner).spawned, inactive);
  }
});

test('spawner regions round-trip and reject malformed, crossed, degenerate, and fixed regions', () => {
  const region = quad([.1, .1], [.8, .1], [.3, .3], [.1, .8]);
  const spawn = { kind: 'item', type: 'smiley-cookie', region };
  assert.deepEqual(validateCustomLevel(levelFor(spawn)), levelFor(spawn));
  for (const invalid of [
    { region: region.slice(0, 3) }, { region: [region[0], , region[2], region[3]] },
    { region: quad([0, 0], [1, 1], [1, 0], [0, 1]) },
    { region: quad([0, 0], [.5, 0], [1, 0], [0, 1]) },
    { region: quad([0, 0], [1, 0], [1, 1.1], [0, 1]) }, { x: .2, y: .2 },
  ]) assert.throws(() => validateCustomLevel(levelFor({ ...spawn, ...invalid })), /spawn region/);
});

test('scheduled spawn regions round-trip and share quadrilateral validation with brick spawners', () => {
  const region = quad([.1, .1], [.8, .1], [.3, .3], [.1, .8]);
  const event = { kind: 'item', type: 'smiley-cookie', time: 5, random: true, region };
  assert.deepEqual(validateCustomLevel({ ...blank(), events: [event] }).events, [event]);
  for (const invalid of [
    { region: region.slice(0, 3) }, { region: quad([0, 0], [1, 1], [1, 0], [0, 1]) },
    { random: false, x: .2, y: .2 },
  ]) assert.throws(() => validateCustomLevel({ ...blank(), events: [{ ...event, ...invalid }] }), /spawn region/);
});

test('scheduled items, enemies and object formations spawn inside a concave region in both orientations', () => {
  const region = quad([.1, .1], [.8, .1], [.3, .3], [.1, .8]);
  const events = [
    { kind: 'item', type: 'smiley-cookie', randomCount: 3 },
    { kind: 'enemy', type: 'mouse', randomCount: 3 },
    { kind: 'object', type: 'soccer-ball', group: { shape: 'line', count: 3, size: .15 } },
  ].map(event => ({ ...event, time: 2, random: true, region }));
  for (const portrait of [false, true]) {
    let seed = 137;
    const game = new Game(() => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32), {
      portrait, customLevel: { ...blank(), events, coordinateOrientation: 'landscape' },
    });
    game.start();
    game.elapsed = 1;
    game.prepareSpawns();
    const cues = game.spawnCues;
    assert.equal(cues.length, 9);
    game.elapsed = 2;
    game.spawnCustomEvents();
    let index = 0;
    const b = game.bounds();
    for (const placements of [game.items, game.robots, game.soccerBalls]) {
      assert.equal(placements.length, 3);
      assert.equal(new Set(placements.map(item => `${item.x}:${item.y}`)).size, 3);
      for (const item of placements) {
        assert.deepEqual(point(item), point(cues[index++]));
        const { x, y } = game.campaignSourceCoordinates((item.x - b.left) / (b.right - b.left), (item.y - b.top) / (b.bottom - b.top));
        assert.ok(x >= .1 - 1e-8 && y >= .1 - 1e-8 && (.4 * x + y <= .42 + 1e-8 || x + .4 * y <= .42 + 1e-8), `${x}, ${y}`);
      }
    }
  }
});

test('scheduled region spawns skip offscreen and oversized placements instead of falling back', t => {
  const warn = t.mock.method(console, 'warn');
  const offscreen = quad([.9, .2], [1, .2], [1, .4], [.9, .4]);
  const small = quad([.1, .1], [.11, .1], [.11, .11], [.1, .11]);
  const events = [
    { kind: 'item', type: 'smiley-cookie', region: offscreen },
    { kind: 'object', type: 'soccer-ball', region: small, group: { shape: 'line', count: 2, size: .5 } },
  ].map(event => ({ ...event, random: true, time: 0 }));
  const game = new Game(() => .37, { customLevel: { ...blank(), events, coordinateOrientation: 'landscape',
    autoscroll: { length: 60, speed: 10, events: [] } } });
  game.start();
  assert.equal(game.items.length, 0);
  assert.equal(game.soccerBalls.length, 0);
  assert.equal(warn.mock.callCount(), 2);
});

test('each activation rolls within the concave region in landscape and rotated portrait', () => {
  const region = quad([.1, .1], [.8, .1], [.3, .3], [.1, .8]);
  for (const portrait of [false, true]) {
    let seed = 137;
    const game = new Game(() => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32), {
      portrait, customLevel: { ...levelFor({ kind: 'item', type: 'smiley-cookie', region, lifetime: 10 }), coordinateOrientation: 'landscape' },
    });
    game.start();
    const brick = game.bricks.find(brick => brick.spawner);
    game.batteries = 31;
    for (let i = 0; i < 32; i++) {
      game.spawnerTouching.clear(); game.elapsed = i;
      game.touchSpawner(brick);
      assert.equal(game.items.at(-1).expires, i + 10);
    }
    assert.equal(game.items.length, 32);
    assert.ok(new Set(game.items.map(item => `${item.x}:${item.y}`)).size > 10);
    const b = game.bounds();
    for (const item of game.items) {
      const { x, y } = game.campaignSourceCoordinates((item.x - b.left) / (b.right - b.left), (item.y - b.top) / (b.bottom - b.top));
      assert.ok(x >= .1 - 1e-8 && y >= .1 - 1e-8 && (.4 * x + y <= .42 + 1e-8 || x + .4 * y <= .42 + 1e-8), `${x}, ${y}`);
    }
  }
});

test('region spawns respect perimeter, water, delayed objects and scrolling visibility', t => {
  const run = (spawn, extras = {}) => {
    const game = new Game(() => .37, { customLevel: { ...levelFor(spawn), ...extras }, portrait: true, scale: .5 });
    game.start();
    const brick = game.bricks.find(brick => brick.spawner);
    game.touchSpawner(brick);
    return { game, brick };
  };
  const edge = quad([.08, 0], [.2, 0], [.2, .15], [.08, .15]);
  const { game: wheel } = run({ kind: 'enemy', type: 'wheel', region: edge });
  assert.equal(wheel.robots[0].x, wheel.bounds().left);
  assert.ok(wheel.robots[0].y >= wheel.campaignEventPoint(.2, 0).y && wheel.robots[0].y <= wheel.campaignEventPoint(.08, 0).y);

  const region = quad([.2, .2], [.4, .2], [.4, .4], [.2, .4]);
  const water = quad([.1, .1], [.3, .1], [.3, .3], [.1, .3]);
  const { game: octopus } = run({ kind: 'enemy', type: 'robo-octopus-red', region }, { terrains: [{ id: 'pool', type: 'water', nodes: water }] });
  assert.equal(octopus.inWater(octopus.robots[0]), true);
  const corner = octopus.campaignEventPoint(.2, .2);
  assert.ok(octopus.robots[0].x >= corner.x && octopus.robots[0].y <= corner.y);

  const { game: bumper } = run({ kind: 'object', type: 'bumper-red', region });
  assert.equal(bumper.bumpers.length, 0);
  assert.equal(bumper.spawnCues.length, 1);
  assert.ok(bumper.spawnCues[0].x > corner.x && bumper.spawnCues[0].y < corner.y);
  bumper.update(2);
  assert.equal(bumper.bumpers.length, 1);

  t.mock.method(console, 'warn');
  const offscreen = quad([.9, .2], [1, .2], [1, .4], [.9, .4]);
  const { game, brick } = run({ kind: 'heart', type: 'heart', region: offscreen },
    { coordinateOrientation: 'landscape', autoscroll: { length: 60, speed: 10, events: [] } });
  assert.equal(game.healing.length, 0);
  assert.equal(brick.spawned, false);
  brick.spawned = true; game.batteries = 1; game.spawnerTouching.clear();
  game.touchSpawner(brick);
  assert.equal(game.batteries, 1);
  assert.equal(console.warn.mock.callCount(), 2);
});

test('fixed spawn positions validate, round-trip, and snap boundary enemies without changing random spawners', () => {
  const spawn = { kind: 'item', type: 'smiley-cookie', x: .35, y: .4 };
  assert.deepEqual(validateCustomLevel(levelFor(spawn)), levelFor(spawn));
  const boundary = levelFor({ ...spawn, x: -.06, y: 1.1 });
  assert.deepEqual(validateCustomLevel(boundary), boundary);
  for (const invalid of [{ x: .2 }, { y: .2 }, { x: -1, y: .2 }, { x: .2, y: 1.2 },
    { x: '0.2', y: .2 }, { x: NaN, y: .2 }, { x: .2, y: Infinity }]) {
    assert.throws(() => validateCustomLevel(levelFor({ kind: 'item', type: 'smiley-cookie', ...invalid })), /spawn [XY]/);
  }
  for (const type of ['wheel', 'snake', 'robo-cow']) {
    const spawner = validateCustomLevel(levelFor({ kind: 'enemy', type, x: .35, y: .4 })).brickTypes[0].spawner;
    assert.deepEqual(point(spawner), snapWheel(.35, .4));
  }
  const random = { kind: 'item', type: 'smiley-cookie' };
  assert.deepEqual(validateCustomLevel(levelFor(random)).brickTypes[0].spawner, random);
});

test('pickup spawners avoid hazards in both layouts and do not spend a Battery on a blocked region', t => {
  const warn = t.mock.method(console, 'warn');
  const region = quad([.2, .2], [.8, .2], [.8, .8], [.2, .8]);
  const hazard = quad([.2, .2], [.6, .2], [.6, .8], [.2, .8]);
  for (const portrait of [false, true]) {
    for (const [type, spawnRegion] of [['water', region], ['water', undefined], ['lava', hazard]]) {
      const spawn = { kind: 'item', type: 'smiley-cookie', region: spawnRegion, initiallyActive: false };
      const game = new Game(() => .5, { portrait, customLevel: { ...levelFor(spawn),
        coordinateOrientation: 'landscape', terrains: [{ id: type, type, nodes: hazard }],
      } });
      game.start();
      game.batteries = 1;
      game.touchSpawner(game.bricks.find(brick => brick.spawner));
      if (type === 'water') {
        assert.equal(game.items.length, 1);
        const { x, y } = game.items[0];
        assert.equal(game.terrainAt(x, y), null);
        if (spawnRegion) {
          const b = game.bounds();
          const source = game.campaignSourceCoordinates((x - b.left) / (b.right - b.left), (y - b.top) / (b.bottom - b.top));
          assert.ok(source.x > .6 && source.x <= .8 + 1e-8 && source.y >= .2 - 1e-8 && source.y <= .8 + 1e-8);
        }
        assert.equal(game.batteries, 0);
      } else {
        assert.equal(game.items.length, 0);
        assert.equal(game.batteries, 1);
      }
    }
  }
  assert.equal(warn.mock.callCount(), 2);
});

test('every fixed-location spawn uses the chosen position and initializes attributes at activation time in both layouts', () => {
  const cases = [
    ['food', 'H', 'food', { lifetime: 15 }],
    ['weapon', 'silver', 'weapons', { lifetime: 10 }],
    ['item', 'smiley-cookie', 'items', {}],
    ['heart', 'heart', 'healing', {}],
    ['enemy', 'mouse', 'robots', { shield: 'blue' }],
    ['enemy', 'wheel', 'robots', {}],
    ['enemy', 'snake', 'robots', {}],
    ['enemy', 'robo-cow', 'robots', {}],
    ['enemy', 'robo-koshi', 'robots', {}],
    ['object', 'soccer-ball', 'soccerBalls', {}],
    ['object', 'bumper-red', 'bumpers', {}],
    ['object', 'bubble-blue', 'bubbles', {}],
    ['object', 'obstruction-diamond', 'obstructions', { width: 140, height: 140, destructible: true }],
  ];
  for (const options of [{}, { portrait: true, scale: .3 }]) for (const [kind, type, field, attributes] of cases) {
    const spawn = { kind, type, x: .35, y: .4, ...attributes };
    const game = new Game(() => .5, { ...options, customLevel: levelFor(spawn) });
    game.start(); game.elapsed = 5;
    const brick = game.bricks.find(brick => brick.spawner);
    const expected = game.campaignEventPoint(brick.spawner.x, brick.spawner.y);
    game.spawnFromBrick(brick);
    assert.equal(brick.spawned, true);
    if (field === 'obstructions' || field === 'bumpers') {
      assert.equal(game[field].length, 0);
      assert.deepEqual(point(game.spawnCues[0]), expected);
      game.update(2);
    }
    assert.equal(game[field].length, 1, `${type} ${JSON.stringify(options)}`);
    const item = game[field][0];
    assert.ok(Math.hypot(item.x - expected.x, item.y - expected.y) < 1e-8);
    if (attributes.lifetime) {
      assert.equal(item.born, 5); assert.equal(item.expires, 5 + attributes.lifetime);
    }
    if (attributes.shield) assert.equal(item.shield, attributes.shield);
    if (attributes.width) assert.equal(item.width, attributes.width);
    if (attributes.destructible) assert.equal(item.destructible, true);
    if (type === 'robo-cow') assert.ok(item.cowWalkRemaining > 0);
    game.reset();
    assert.equal(game[field].length, 0);
    assert.deepEqual(point(game.bricks.find(brick => brick.spawner).spawner), point(brick.spawner));
  }
});

test('fixed spawners preserve exact occupied locations and battery reactivation repeats there', () => {
  const game = new Game(() => .5, { customLevel: levelFor({ kind: 'item', type: 'smiley-cookie', x: .5, y: .5, lifetime: 10 }) });
  game.start();
  const brick = game.bricks.find(brick => brick.spawner);
  game.touchSpawner(brick);
  assert.deepEqual(point(game.items[0]), point(game.cat));
  game.spawnerTouching.clear();
  game.batteries = 1; game.elapsed = 7;
  game.touchSpawner(brick);
  assert.equal(game.items.length, 2);
  assert.deepEqual(point(game.items[0]), point(game.items[1]));
  assert.equal(game.items[1].expires, 17);
  assert.equal(game.batteries, 0);
});

function editorFixture(level = levelFor({ kind: 'food', type: 'S', lifetime: 15 })) {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { value: '', checked: false, dataset: {},
      children: [], setAttribute(name, value) { this[name] = String(value); },
      append(child) { this.children.push(child); }, replaceChildren() { this.children = []; }, querySelector() { return null; },
    });
    return nodes.get(selector);
  };
  const regionKey = region => `${region.edge}:${region.start}:${region.end}`;
  let changed = 0;
  const context = vm.createContext({ $, Game, OBJECTS, COOLDOWNS, CONTACT_SURFACES, brickEditRegions, snapWheel,
    regionKey, level, connectingSpawn: null, selectedEvents: new Set(), selectedBricks: new Set(), MIXED: '',
    immutableBrick: kind => ['cinder', 'goal'].includes(kind),
    readOnly: () => false, validateDraft: validateCustomLevel, markChanged: () => changed++,
    attempt: action => action(), message() {}, renderBoard() {},
    document: { createElementNS: (_namespace, tag) => ({ tag, attributes: {}, addEventListener() {},
      setAttribute(name, value) { this.attributes[name] = String(value); } }) },
    setSelection(events, bricks) { context.selectedEvents = new Set(events); context.selectedBricks = new Set(bricks); },
    resetObstructionSize() {},
  });
  context.previewGame = new Game(() => .5, { customLevel: level, editorPreview: true });
  vm.runInContext(source.slice(source.indexOf('function spawnTemplates('), source.indexOf('function moveEvent(')), context);
  vm.runInContext(source.slice(source.indexOf('function brickEntry('), source.indexOf('function combineBricks(')), context);
  const brick = context.previewGame.bricks.find(brick => brick.spawner && brick.absorbedBy === null);
  const key = regionKey(brickEditRegions(context.previewGame.bricks).get(brick.id));
  context.selectedBricks = new Set([key]);
  const refresh = () => { context.previewGame = new Game(() => .5, { customLevel: context.level, editorPreview: true }); };
  const savedSpawn = () => new Game(() => .5, { customLevel: context.level, editorPreview: true }).bricks[brick.id].spawner;
  return { context, $, key, refresh, savedSpawn, source, changed: () => changed };
}

test('editor shows only selected event regions and commits vertex edits to just that event', () => {
  const region = quad([.1, .1], [.4, .1], [.4, .4], [.1, .4]);
  const events = ['smiley-cookie', 'battery'].map(type => ({ kind: 'item', type, time: 0, random: true, region }));
  const { context, $, changed } = editorFixture({ ...levelFor({ kind: 'heart', type: 'heart' }), events });
  const svg = $('#spawn-regions');
  context.renderSpawnRegions();
  assert.equal(svg.children.length, 0);

  context.selectedEvents.add(1);
  context.renderSpawnRegions();
  assert.deepEqual(svg.children.map(node => node.tag), ['polygon', 'circle', 'circle', 'circle', 'circle']);
  assert.equal(svg.children[1].attributes['aria-label'], 'Event 2 spawn region vertex 1');
  const draft = context.moveSpawnRegionVertex(events[1], 0, { x: .1, y: .1 });
  context.finishSpawnRegionEdit('event:1', 0, draft);
  assert.deepEqual(context.level.events[0], events[0]);
  assert.deepEqual(context.level.events[1].region, quad([.2, .2], [.4, .1], [.4, .4], [.1, .4]));
  assert.equal(changed(), 1);

  context.selectedEvents.clear();
  context.renderSpawnRegions();
  assert.equal(svg.children.length, 0);
});

test('switching a food spawner to an item or weapon does not inherit the food lifetime', () => {
  for (const [kind, type] of [['item', 'battery'], ['weapon', 'silver']]) {
    const { context, $, refresh, savedSpawn } = editorFixture();
    $('#brick-spawn-item').value = `${kind}:${type}`;
    $('#brick-spawn-lifetime').value = '15';
    context.saveBrick({ target: { id: 'brick-spawn-item' } });
    assert.deepEqual({ ...savedSpawn() }, { kind, type });
    refresh();
    $('#brick-spawn-lifetime').value = '7';
    context.saveBrick({ target: { id: 'brick-spawn-lifetime' } });
    assert.equal(savedSpawn().lifetime, 7);
    refresh();
    $('#brick-spawn-lifetime').value = '';
    context.saveBrick({ target: { id: 'brick-spawn-lifetime' } });
    assert.equal(savedSpawn().lifetime, undefined);
  }
});

test('editor persists the initial spawning state independently of the spawned item', () => {
  const { context, $, refresh, savedSpawn } = editorFixture();
  const setState = value => {
    $('#brick-spawn-initial-state').value = value;
    context.saveBrick({ target: { id: 'brick-spawn-initial-state' } });
    refresh();
  };
  setState('inactive');
  assert.equal(savedSpawn().initiallyActive, false);
  $('#brick-spawn-item').value = 'weapon:silver';
  context.saveBrick({ target: { id: 'brick-spawn-item' } });
  refresh();
  assert.deepEqual({ ...savedSpawn() }, { kind: 'weapon', type: 'silver', initiallyActive: false });
  setState('active');
  assert.deepEqual({ ...savedSpawn() }, { kind: 'weapon', type: 'silver' });
});

test('switching between item and weapon spawners preserves each selected lifetime', () => {
  const base = new Game(() => .5, { customLevel: blank(), editorPreview: true });
  const regions = brickEditRegions(base.bricks);
  const ids = base.perimeter.slice(0, 3);
  const source = { ...blank(), brickTypes: ids.map((id, index) => ({
    ...regions.get(id), kind: 'normal',
    spawner: { kind: 'item', type: 'battery', ...(index === 0 ? { lifetime: 7 } : index === 1 ? { lifetime: 12 } : {}) },
  })) };
  const { context, $, refresh } = editorFixture(source);
  context.selectedBricks = new Set(ids.map(id => {
    const region = regions.get(id);
    return `${region.edge}:${region.start}:${region.end}`;
  }));
  $('#brick-spawn-item').value = 'weapon:silver';
  context.saveBrick({ target: { id: 'brick-spawn-item' } });
  refresh();
  assert.deepEqual(ids.map(id => context.previewGame.bricks[id].spawner.lifetime), [7, 12, undefined]);
  $('#brick-spawn-item').value = 'item:smiley-cookie';
  context.saveBrick({ target: { id: 'brick-spawn-item' } });
  refresh();
  assert.deepEqual(ids.map(id => context.previewGame.bricks[id].spawner.lifetime), [7, 12, undefined]);
  assert.ok(ids.every(id => context.previewGame.bricks[id].spawner.type === 'smiley-cookie'));
});

test('untimed item and weapon brick spawns persist for random and fixed positions, including reactivation', () => {
  for (const [kind, type, collection] of [['item', 'battery', 'items'], ['weapon', 'silver', 'weapons']]) {
    for (const location of [{}, { x: .1, y: .1 }]) {
      const game = new Game(() => .1, { customLevel: levelFor({ kind, type, ...location }) });
      game.start();
      const brick = game.bricks.find(brick => brick.spawner);
      game.touchSpawner(brick);
      assert.equal(game[collection][0].expires, undefined);
      game.spawnerTouching.clear(); game.batteries = 1;
      game.touchSpawner(brick);
      assert.equal(game[collection].length, 2);
      assert.equal(game[collection][1].expires, undefined);
      game.update(20);
      assert.ok(Math.abs(game.elapsed - 20) < 1e-8);
      assert.equal(game[collection].length, 2);
    }
  }
});

test('crab spawner direction saves, survives unrelated edits and connections, and clears back to random', () => {
  const { context, $, refresh, savedSpawn, key } = editorFixture(levelFor({ kind: 'enemy', type: 'robo-crab' }));
  for (const direction of ['horizontal', 'vertical']) {
    $('#brick-spawn-crab-direction').value = direction;
    context.saveBrick({ target: { id: 'brick-spawn-crab-direction' } });
    assert.equal(savedSpawn().crabDirection, direction);
    refresh();
    $('#brick-spawn-shield').value = 'blue';
    context.saveBrick({ target: { id: 'brick-spawn-shield' } });
    assert.equal(savedSpawn().crabDirection, direction);
    refresh();
  }
  $('#brick-spawn-crab-direction').value = 'random';
  context.saveBrick({ target: { id: 'brick-spawn-crab-direction' } });
  assert.equal(Object.hasOwn(savedSpawn(), 'crabDirection'), false);
  refresh();
  context.level.events = [{ time: 0, kind: 'enemy', type: 'robo-crab', x: .3, y: .4, crabDirection: 'horizontal' }];
  context.connectingSpawn = key;
  context.connectSpawn(0);
  assert.equal(savedSpawn().crabDirection, 'horizontal');
  refresh();
  assert.equal(context.spawnTemplates()[0].event.crabDirection, 'horizontal');
});

test('connecting converts a placed event into a spawn-only template with every attribute intact', () => {
  const event = { time: 12, kind: 'object', type: 'obstruction-circle', x: .7, y: .6,
    width: 140, height: 140, destructible: true, color: '#123456', pattern: 'stripes', patternColor: '#abcdef' };
  const fixture = editorFixture({ ...levelFor({ kind: 'food', type: 'S', lifetime: 15 }), events: [event] });
  const { context, key, refresh, savedSpawn } = fixture;
  context.connectingSpawn = key;
  context.connectSpawn(0);
  assert.equal(context.level.events.length, 0);
  const { time, ...expected } = event;
  assert.deepEqual({ ...savedSpawn() }, expected);
  assert.equal(context.connectingSpawn, null);
  assert.deepEqual([...context.selectedBricks], [key]);
  refresh();
  const templates = context.spawnTemplates();
  assert.equal(templates.length, 1);
  assert.deepEqual({ ...templates[0].event }, expected);
  const game = new Game(() => .5, { customLevel: JSON.parse(JSON.stringify(context.level)) });
  game.start(); game.update(15);
  assert.equal(game.obstructions.length, 0, 'old event schedule cannot spawn the template');
  game.spawnFromBrick(game.bricks.find(brick => brick.spawner));
  assert.deepEqual(point(game.spawnCues[0]), game.pointFromRelative(.7, .6));
  assert.equal(fixture.changed(), 1);
});

test('fixed coordinates update independently, clear to random, and survive type changes', () => {
  const { context, $, refresh, savedSpawn } = editorFixture();
  $('#brick-spawn-fixed').checked = true;
  $('#brick-spawn-x').value = '30'; $('#brick-spawn-y').value = '70';
  context.saveBrick({ target: { id: 'brick-spawn-fixed' } });
  assert.deepEqual(point(savedSpawn()), { x: .3, y: .7 });
  refresh();
  $('#brick-spawn-x').value = '55';
  context.saveBrick({ target: { id: 'brick-spawn-x' } });
  assert.deepEqual(point(savedSpawn()), { x: .55, y: .7 });
  refresh();
  $('#brick-spawn-item').value = 'enemy:wheel';
  context.saveBrick({ target: { id: 'brick-spawn-item' } });
  assert.deepEqual(point(savedSpawn()), snapWheel(.55, .7));
  refresh();
  $('#brick-spawn-fixed').checked = false;
  context.saveBrick({ target: { id: 'brick-spawn-fixed' } });
  assert.equal(savedSpawn().x, undefined);
  assert.equal(savedSpawn().y, undefined);
});

test('spawn template drafts move and restore without saving, and selected spawners alone display links', () => {
  const { context, $, key, refresh, changed } = editorFixture(levelFor({ kind: 'item', type: 'smiley-cookie', x: .2, y: .3 }));
  const origin = context.spawnTemplate(key).event;
  context.updateSpawnTemplateDraft(key, { ...origin, x: .8, y: .7 });
  refresh();
  assert.deepEqual(point(context.spawnTemplate(key).event), { x: .8, y: .7 });
  assert.equal(changed(), 0);
  context.updateSpawnTemplateDraft(key, origin);
  refresh();
  assert.deepEqual(point(context.spawnTemplate(key).event), { x: .2, y: .3 });
  context.renderSpawnLinks(context.spawnTemplates());
  assert.equal($('#spawn-links').children.length, 1);
  const line = $('#spawn-links').children[0], pointAt = context.previewGame.pointFromRelative(.2, .3);
  assert.equal(Number(line.attributes.x2), pointAt.x);
  assert.equal(Number(line.attributes.y2), pointAt.y);
  context.selectedBricks.clear();
  context.renderSpawnLinks(context.spawnTemplates());
  assert.equal($('#spawn-links').children.length, 0);
});

test('spawn template dragging and resizing commit valid attributes but cancellation restores the entire unsaved draft', () => {
  const { context, key, refresh, savedSpawn, source, changed } = editorFixture(levelFor({
    kind: 'object', type: 'obstruction-circle', x: .5, y: .5, width: 100, height: 100, destructible: true,
  }));
  const listeners = new Map();
  Object.assign(context, {
    gesture: null, isAdditive: () => false,
    allowsBoundaryPlacement: gameApi.allowsBoundaryPlacement,
    pointerPosition: event => ({ x: event.clientX / 960, y: event.clientY / 600 }),
    board: { addEventListener(type, handler) { listeners.set(type, handler); },
      setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {} },
    renderBoard: refresh, render: refresh, focusSpawnTemplate() {},
    obstructionGeometry: gameApi.obstructionGeometry,
  });
  vm.runInContext(source.slice(source.indexOf('function sourcePlacementBounds('), source.indexOf('function boxBounds(')), context);
  vm.runInContext(source.slice(source.indexOf("board.addEventListener('pointermove'"), source.indexOf("board.addEventListener('keydown'")), context);
  const original = JSON.stringify(context.level);
  const down = { pointerId: 1, clientX: 100, clientY: 100 };
  context.startGesture(down, { type: 'spawn-template', spawnKey: key });
  listeners.get('pointermove')({ pointerId: 1, clientX: 180, clientY: 140 });
  assert.ok(savedSpawn().x > .5);
  listeners.get('pointercancel')({});
  assert.equal(JSON.stringify(context.level), original);
  assert.equal(changed(), 0);
  context.startGesture(down, { type: 'spawn-template', spawnKey: key });
  listeners.get('pointermove')({ pointerId: 1, clientX: 180, clientY: 140 });
  listeners.get('pointerup')({ pointerId: 1 });
  assert.ok(Math.abs(savedSpawn().x - (.5 + 80 / 960)) < 1e-8);
  assert.equal(savedSpawn().destructible, true);
  assert.equal(changed(), 1);
  refresh();
  context.startGesture(down, { type: 'resize', spawnKey: key, handle: 'se' });
  listeners.get('pointermove')({ pointerId: 1, clientX: 180, clientY: 140 });
  listeners.get('pointerup')({ pointerId: 1 });
  assert.equal(savedSpawn().width, savedSpawn().height);
  assert.ok(savedSpawn().width > 100);
  assert.equal(savedSpawn().destructible, true);
  assert.equal(changed(), 2);
});

test('merged spawning bricks share one connected template and render only one link', () => {
  const initial = new Game(() => .5, { customLevel: blank(), editorPreview: true });
  const members = initial.perimeter.slice(0, 2), owner = members[0];
  const regions = brickEditRegions(initial.bricks);
  const level = { ...blank(), brickGroups: [{ owner, members }],
    brickTypes: members.map(id => ({ ...regions.get(id), kind: 'normal', spawner: { kind: 'item', type: 'smiley-cookie', initiallyActive: false } })),
    events: [{ time: 5, kind: 'enemy', type: 'mouse', x: .4, y: .6, shield: 'green' }],
  };
  const { context, key, refresh, $ } = editorFixture(level);
  context.connectingSpawn = key;
  context.connectSpawn(0); refresh();
  assert.equal(context.level.events.length, 0);
  assert.equal(context.spawnTemplates().length, 1);
  for (const id of members) {
    assert.equal(context.previewGame.bricks[id].spawner.type, 'mouse');
    assert.equal(context.previewGame.bricks[id].spawner.shield, 'green');
    assert.equal(context.previewGame.bricks[id].spawner.x, .4);
    assert.equal(context.previewGame.bricks[id].spawner.initiallyActive, false);
  }
  context.renderSpawnLinks(context.spawnTemplates());
  assert.equal($('#spawn-links').children.length, 1);
});

test('invalid template connections are atomic and read-only templates cannot be changed', () => {
  const { context, key, changed } = editorFixture({ ...levelFor({ kind: 'item', type: 'smiley-cookie' }),
    events: [{ time: 1, kind: 'item', type: 'smiley-cookie', x: .5, y: .5 }],
  });
  const before = JSON.stringify(context.level);
  context.connectingSpawn = 'missing';
  assert.throws(() => context.connectSpawn(0), /editable spawning brick/);
  assert.equal(JSON.stringify(context.level), before);
  assert.equal(changed(), 0);
  context.readOnly = () => true;
  context.saveSpawnTemplate(key, { kind: 'item', type: 'smiley-cookie', x: .2, y: .2 });
  assert.equal(JSON.stringify(context.level), before);
  assert.equal(changed(), 0);
});
