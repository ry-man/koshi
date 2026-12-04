const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { Game, LEVELS, OBJECTS, OBSTRUCTION_RADIUS, OBSTRUCTION_PATTERNS, OBSTRUCTION_SIZES, obstructionGeometry,
  obstructionPresetGeometry, obstructionSpikes, obstructionSurface, obstructionVertices, validateCustomLevel,
  snapWheel, brickRegions, brickEditRegions, COOLDOWNS, allowsBoundaryPlacement } = require('../src/game.js');
const { drawObstruction, spawnSymbol, spawnColor } = require('../src/brick-visuals.js');

const blank = () => ({ version: 1, id: 'Obstruction tests', duration: 60, goal: 1000, heartCost: null, brickSet: 1, events: [] });
const placement = (shape = 'circle', extra = {}) => ({ time: 0, kind: 'object', type: `obstruction-${shape}`, x: .5, y: .5, ...extra });
const shapes = ['circle', 'diamond', 'rectangle', 'pentagon', 'hexagon', 'octagon', 'v', 'oval'];
function arena(level = blank()) {
  const game = new Game(() => .5, { customLevel: level });
  game.cat.x = 100; game.cat.y = 100;
  game.start();
  return game;
}

function gap(actor, obstruction) {
  return obstructionSurface(actor.x, actor.y, obstruction).gap - actor.radius;
}

test('one object per shape supports every texture, schedules, spawners, persistence and restart', () => {
  assert.deepEqual(Object.keys(OBJECTS).filter(type => OBJECTS[type].obstruction), shapes.map(shape => `obstruction-${shape}`));
  for (const shape of shapes) for (const pattern of OBSTRUCTION_PATTERNS) {
    const appearance = { color: '#fe107e', patternColor: '#15ffe2', pattern };
    const level = { ...blank(), events: [placement(shape, appearance)],
      brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal', spawner: { kind: 'object', type: `obstruction-${shape}`, ...appearance } }] };
    assert.deepEqual(validateCustomLevel(JSON.parse(JSON.stringify(level))), level);
    const game = arena(level);
    game.update(.01);
    assert.equal(game.obstructions.length, 1);
    assert.equal(game.soccerBalls.length, 0);
    assert.deepEqual(obstructionGeometry(game.obstructions[0]), obstructionGeometry(placement(shape)));
    for (const field of Object.keys(appearance)) assert.equal(game.obstructions[0][field], appearance[field]);
    game.spawnFromBrick(game.bricks.find(brick => brick.spawner));
    game.update(2);
    assert.equal(game.obstructions.length, 2);
    assert.equal(game.obstructions[1].pattern, pattern);
    assert.equal(game.obstructions[1].color, appearance.color);
    game.pause(); game.update(5);
    assert.equal(game.obstructions.length, 2);
    game.reset();
    assert.equal(game.obstructions.length, 0);
    assert.ok(spawnSymbol(placement(shape)));
    assert.equal(spawnColor(placement(shape, appearance)), appearance.color);
  }
  assert.ok(LEVELS.filter(level => ['1', '2'].includes(level.worldId)).every(level => !(level.events ?? []).some(event => OBJECTS[event.type]?.obstruction)));
});

test('all obstruction shapes offer consistent size presets and independent dimensions except circles', () => {
  assert.deepEqual(Object.keys(OBJECTS).filter(type => OBJECTS[type].obstruction),
    shapes.map(shape => `obstruction-${shape}`));
  for (const shape of shapes) {
    const type = `obstruction-${shape}`;
    const geometry = obstructionGeometry({ type }), preset = obstructionPresetGeometry(type, 'medium');
    assert.deepEqual({ width: geometry.width, height: geometry.height }, preset);
    for (const size of OBSTRUCTION_SIZES) {
      const { width, height } = obstructionPresetGeometry(type, size);
      assert.ok(width > 0 && height > 0);
      if (shape === 'circle') assert.equal(width, height);
    }
    const resized = obstructionGeometry(placement(shape, { width: 231, height: 83 }));
    assert.equal(resized.width, 231);
    assert.equal(resized.height, shape === 'circle' ? 231 : 83);
  }
});

test('new obstruction shapes collide as solid geometry and rotation changes world-space bounds', () => {
  for (const shape of shapes) {
    const game = arena();
    const obstruction = game.createObstruction({ x: 480, y: 300 },
      placement(shape, { width: 140, height: shape === 'circle' ? 140 : 90, rotation: 30 }));
    if (shape === 'v') assert.ok(obstructionVertices(obstruction).length > 7, 'V corners are rounded');
    const point = shape === 'v' ? { x: 480, y: 335 } : { x: 480, y: 300 };
    assert.ok(obstructionSurface(point.x, point.y, obstruction).gap < 0, `${shape} contains its test point`);
  }
  const game = arena();
  const obstruction = game.createObstruction({ x: 480, y: 300 },
    placement('rectangle', { width: 200, height: 40, rotation: 90 }));
  const side = obstructionSurface(510, 300, obstruction);
  assert.equal(side.gap, 10);
  assert.ok(Math.abs(side.nx - 1) < 1e-8);
  assert.ok(Math.abs(side.ny) < 1e-8);
});

test('obstruction geometry cache reuses local vertices and invalidates on shape or dimension changes', () => {
  for (const shape of shapes) {
    const game = arena(), obstruction = game.createObstruction({ x: 480, y: 300 }, placement(shape));
    const vertices = obstructionVertices(obstruction);
    assert.strictEqual(obstructionVertices(obstruction), vertices);
    obstruction.x += 20;
    obstruction.y -= 30;
    obstruction.rotation = 37;
    obstruction.color = '#123456';
    assert.strictEqual(obstructionVertices(obstruction), vertices, 'world transform and appearance reuse local geometry');
    for (const change of [{ width: 231 }, { height: 83 }, { type: 'obstruction-v' },
      { type: 'obstruction-oval' }, { width: undefined, height: undefined }]) {
      const previous = obstructionVertices(obstruction);
      const before = obstructionGeometry(obstruction), previousType = obstruction.type;
      Object.assign(obstruction, change);
      const next = obstructionVertices(obstruction), after = obstructionGeometry(obstruction);
      if (before.width !== after.width || before.height !== after.height || previousType !== obstruction.type) {
        assert.notStrictEqual(next, previous, 'changed geometry is rebuilt');
      } else assert.strictEqual(next, previous, 'unchanged effective dimensions reuse geometry');
      assert.deepEqual(next, obstructionVertices({ ...obstruction }), 'matches a fresh object after mutation');
      for (const [dx, dy] of [[0, 0], [120, 25], [-70, -35]]) {
        const x = obstruction.x + dx, y = obstruction.y + dy;
        assert.deepEqual(obstructionSurface(x, y, obstruction), obstructionSurface(x, y, { ...obstruction }),
          'collision edge data is refreshed with the vertices');
      }
    }
    assert.deepEqual(vertices, obstructionVertices({ type: `obstruction-${shape}` }), 'old cached arrays remain intact');
  }
});

test('legacy obstruction IDs normalize to the new shape types with explicit dimensions', () => {
  const legacy = [
    ['obstruction-circle-large', 'obstruction-circle', 192, 192],
    ['obstruction-diamond-large', 'obstruction-diamond', 192, 192],
    ['obstruction-rectangle-horizontal', 'obstruction-rectangle', 192, 48],
    ['obstruction-rectangle-vertical', 'obstruction-rectangle', 48, 192],
    ['obstruction-rectangle-horizontal-large', 'obstruction-rectangle', 384, 96],
    ['obstruction-rectangle-vertical-large', 'obstruction-rectangle', 96, 384],
  ];
  for (const [oldType, type, width, height] of legacy) {
    const source = { ...blank(), events: [{ ...placement(), type: oldType }],
      brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal',
        spawner: { kind: 'object', type: oldType } }] };
    const normalized = validateCustomLevel(source);
    assert.deepEqual(normalized.events[0], { ...placement(), type, width, height });
    assert.deepEqual(normalized.brickTypes[0].spawner, { kind: 'object', type, width, height });
  }
});

test('custom obstruction dimensions and destructibility round-trip in events and spawners without changing defaults', () => {
  for (const shape of shapes) {
    const rectangle = shape.includes('rectangle');
    const attributes = { width: 150.5, height: rectangle ? 47.25 : 150.5, rotation: 5, destructible: true, spiked: true };
    const source = { ...blank(), events: [placement(shape, attributes)],
      brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal', spawner: { kind: 'object', type: `obstruction-${shape}`, ...attributes } }] };
    const validated = validateCustomLevel(JSON.parse(JSON.stringify(source)));
    assert.deepEqual(validated, source);
    const game = arena(validated);
    game.update(.01);
    game.spawnFromBrick(game.bricks.find(brick => brick.spawner));
    game.update(2);
    assert.equal(game.obstructions.length, 2);
    for (const obstruction of game.obstructions) {
      assert.equal(obstruction.width, 150.5);
      assert.equal(obstruction.height, attributes.height);
      assert.equal(obstruction.destructible, true);
      assert.equal(obstruction.spiked, true);
    }
  }
  assert.deepEqual(obstructionGeometry(placement('diamond', { height: 70 })), { radius: 48, width: 96, height: 70 });
  for (const field of ['width', 'height']) for (const invalid of [0, -1, Infinity, '40', 10001]) {
    assert.throws(() => validateCustomLevel({ ...blank(), events: [placement('circle', { [field]: invalid })] }), /invalid obstruction/);
  }
  assert.throws(() => validateCustomLevel({ ...blank(), events: [placement('circle', { width: 50, height: 60 })] }), /equal width/);
  for (const rotation of [0, 5, 10, 15, 350]) {
    assert.equal(validateCustomLevel({ ...blank(), events: [placement('rectangle', { rotation })] }).events[0].rotation, rotation);
  }
  for (const rotation of [-10, 16, 360, '10']) {
    assert.throws(() => validateCustomLevel({ ...blank(), events: [placement('rectangle', { rotation })] }), /invalid obstruction rotation/);
  }
  assert.throws(() => validateCustomLevel({ ...blank(), events: [placement('circle', { destructible: 'true' })] }), /invalid obstruction/);
  assert.throws(() => validateCustomLevel({ ...blank(), events: [{ ...placement(), type: 'soccer-ball', width: 50 }] }), /only supported/);
  assert.equal(arena().createObstruction({ x: 300, y: 300 }, placement()).destructible, false);
});

test('spiked flags validate strictly for obstruction placements and spawners and default off', () => {
  for (const spiked of [true, false]) {
    const source = { ...blank(), events: [placement('circle', { spiked })],
      brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal',
        spawner: { kind: 'object', type: 'obstruction-diamond', spiked } }] };
    assert.deepEqual(validateCustomLevel(JSON.parse(JSON.stringify(source))), source);
  }
  for (const spiked of ['true', 1, null, {}]) {
    assert.throws(() => validateCustomLevel({ ...blank(), events: [placement('circle', { spiked })] }), /invalid obstruction spiked/);
    assert.throws(() => validateCustomLevel({ ...blank(), brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal',
      spawner: { kind: 'object', type: 'obstruction-circle', spiked } }] }), /invalid obstruction spiked/);
  }
  assert.throws(() => validateCustomLevel({ ...blank(), events: [{ ...placement(), type: 'soccer-ball', spiked: true }] }), /only supported for obstructions/);
  assert.equal(arena().createObstruction({ x: 300, y: 300 }, placement()).spiked, false);
  assert.deepEqual(obstructionSpikes(placement()), []);
});

test('keydoor settings round-trip on placements and spawners and reject invalid combinations', () => {
  const attributes = { keydoor: true, keysRequired: 3, spiked: true };
  const source = { ...blank(), events: [placement('circle', attributes)],
    brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal',
      spawner: { kind: 'object', type: 'obstruction-diamond', ...attributes } }] };
  assert.deepEqual(validateCustomLevel(source), source);
  const game = arena(source);
  game.update(.01);
  game.spawnFromBrick(game.bricks.find(brick => brick.spawner));
  game.update(2);
  assert.equal(game.obstructions.length, 2);
  for (const obstruction of game.obstructions) {
    assert.equal(obstruction.keydoor, true);
    assert.equal(obstruction.keysRequired, 3);
    assert.equal(obstruction.spiked, true);
  }
  for (const attributes of [{ keydoor: true, destructible: true }, { keydoor: 'true' },
    { keydoor: true, keysRequired: 0 }, { keydoor: true, keysRequired: 1.5 },
    { keydoor: true, keysRequired: '2' }, { keysRequired: 2 }]) {
    assert.throws(() => validateCustomLevel({ ...blank(), events: [placement('circle', attributes)] }));
    assert.throws(() => validateCustomLevel({ ...blank(), brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal',
      spawner: { kind: 'object', type: 'obstruction-circle', ...attributes } }] }));
  }
});

test('Trigger Obstructions round-trip and reject invalid targets and conflicting modes', () => {
  const levelWith = attributes => ({ ...blank(), events: [placement('circle', attributes)] });
  const spawnerWith = attributes => ({ ...blank(), brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal',
    spawner: { kind: 'object', type: 'obstruction-circle', ...attributes } }] });
  for (const type of ['food', 'enemy', 'soccer']) {
    const attributes = { scoreTrigger: { type, amount: 10 }, spiked: true };
    for (const level of [levelWith(attributes), spawnerWith(attributes)]) assert.deepEqual(validateCustomLevel(level), level);
  }
  const scoreTrigger = { type: 'food', amount: 2 };
  for (const attributes of [{ scoreTrigger, keydoor: true }, { scoreTrigger, destructible: true },
    { scoreTrigger: [scoreTrigger, { type: 'enemy', amount: 2 }] }, { scoreTrigger: { ...scoreTrigger, type: 'keys' } },
    ...[0, 100001, 1.5, '2'].map(amount => ({ scoreTrigger: { ...scoreTrigger, amount } }))]) {
    assert.throws(() => validateCustomLevel(levelWith(attributes)), /Trigger Obstruction/);
    assert.throws(() => validateCustomLevel(spawnerWith(attributes)), /Trigger Obstruction/);
  }
});

test('food and enemy triggers open independently without touching them, including after a delayed spawn', () => {
  const events = [
    placement('circle', { scoreTrigger: { type: 'food', amount: 2 } }),
    placement('circle', { x: .7, scoreTrigger: { type: 'enemy', amount: 3 } }),
  ];
  const game = arena({ ...blank(), events, brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal',
    spawner: { ...placement('circle', { x: .8, scoreTrigger: { type: 'food', amount: 2 } }) } }] });
  game.update(.01);
  const [foodDoor, enemyDoor] = game.obstructions;
  game.spawnFromBrick(game.bricks.find(brick => brick.spawner));
  const collect = () => {
    game.food.push({ x: game.cat.x, y: game.cat.y, type: 'S', expires: 10 });
    game.update(.01);
  };
  collect();
  assert.ok(game.obstructions.includes(foodDoor));
  collect();
  assert.deepEqual(game.obstructions, [enemyDoor]);
  assert.equal(game.score, 2);
  assert.deepEqual(game.obstructionDestructions.map(({ opening, duration }) => [opening, duration]), [[true, .8]]);
  game.defeatEnemy({ type: 'mouse', defeatPoints: 3 }, false);
  assert.ok(game.obstructions.includes(enemyDoor));
  game.defeatEnemy({ type: 'mouse', defeatPoints: 3 });
  assert.equal(game.enemies, 3);
  assert.equal(game.obstructions.length, 0);
  game.update(2);
  assert.equal(game.obstructions.length, 0);
  assert.deepEqual(game.obstructionDestructions.map(effect => effect.scoreTrigger.type), ['food']);
});

test('Trigger Obstructions draw the matching HUD emoji above a centered target', () => {
  for (const [type, icon] of [['food', '🍗'], ['enemy', '👾'], ['soccer', '⚽']]) {
    const text = [];
    const ctx = new Proxy({ fillText: (...args) => text.push(args), createLinearGradient: () => ({ addColorStop() {} }) },
      { get: (target, key) => target[key] ?? (() => {}) });
    drawObstruction(ctx, { ...placement('diamond', { rotation: 40, scoreTrigger: { type, amount: 100000 } }), x: 80, y: 80 });
    assert.deepEqual(text.map(([label, x]) => [label, x]), [[icon, 0], ['100000', 0]]);
    assert.ok(text[0][2] < text[1][2]);
  }
});

test('keydoors open only on Koshi contact with enough keys, consuming keys once and removing collision', () => {
  for (const shape of shapes) {
    const game = arena();
    const door = game.createObstruction({ x: 480, y: 300 }, placement(shape, { keydoor: true, keysRequired: 2 }));
    game.obstructions.push(door);
    Object.assign(game.cat, { x: 300, y: 300, vx: 500, vy: 0 });
    game.keys = 1;
    game.update(.5);
    assert.equal(game.obstructions.length, 1, shape);
    assert.equal(game.keys, 1);
    game.keys = 3;
    game.update(.02);
    assert.equal(game.obstructions.length, 0, shape);
    assert.equal(game.keys, 1);
    assert.equal(game.obstructionDestructions.length, 1);
    assert.equal(game.obstructionDestructions[0].opening, true);
    assert.ok(Math.abs(gap(game.cat, door)) < .001, `${shape}: Koshi stops at the surface`);
    assert.equal(game.cat.vx, 0); assert.equal(game.cat.vy, 0);
    const position = { x: game.cat.x, y: game.cat.y };
    game.update(1);
    assert.deepEqual({ x: game.cat.x, y: game.cat.y }, position, 'Koshi stays stopped after the opening animation');
    assert.equal(game.keys, 1);
    game.reset(); assert.equal(game.obstructionDestructions.length, 0);
  }
});

test('keydoor stops Koshi at first contact, including diagonal and already-touching motion', () => {
  for (const alreadyTouching of [false, true]) {
    const game = arena();
    const door = game.createObstruction({ x: 480, y: 300 }, placement('rectangle', {
      width: 100, height: 200, keydoor: true,
    }));
    game.obstructions.push(door); game.keys = 1;
    Object.assign(game.cat, { x: alreadyTouching ? 430 - game.cat.radius : 300, y: 250, vx: 500, vy: 160 });
    const startY = game.cat.y;
    game.target = { x: 900, y: 400 };
    game.update(.5);
    assert.equal(game.obstructions.length, 0);
    assert.ok(Math.abs(gap(game.cat, door)) < .001);
    if (alreadyTouching) assert.ok(Math.abs(game.cat.y - startY) < .001, 'no sliding along the keydoor');
    assert.equal(game.target, null);
    assert.equal(game.cat.vx, 0); assert.equal(game.cat.vy, 0);
    const position = { x: game.cat.x, y: game.cat.y };
    game.update(1);
    assert.deepEqual({ x: game.cat.x, y: game.cat.y }, position);
    const target = game.brickParts().find(part => part.edge === 'right')
      ?? game.brickParts().find(part => part.x > game.cat.x);
    assert.ok(target);
    assert.equal(game.steer(target.id, target.x + target.w / 2, target.y + target.h / 2), true);
    game.update(.05);
    assert.notDeepEqual({ x: game.cat.x, y: game.cat.y }, position, 'new steering moves Koshi again');
  }
});

test('an affordable keydoor stops Koshi on the first approach even during a long update', () => {
  for (const shape of shapes) {
    const game = arena();
    const door = game.createObstruction({ x: 480, y: 300 }, placement(shape, { keydoor: true }));
    game.obstructions.push(door); game.keys = 1;
    Object.assign(game.cat, { x: 300, y: 300, vx: 500, vy: 0 });
    game.update(1);
    assert.equal(game.obstructions.length, 0, shape);
    assert.ok(Math.abs(gap(game.cat, door)) < .001, shape);
    assert.equal(game.cat.vx, 0); assert.equal(game.cat.vy, 0);
  }
});

test('keydoor opening draws a centered lock, shrinking shape and translucent colored stars', () => {
  const { drawObstructionDestruction } = require('../src/brick-visuals.js');
  const calls = [], stack = [];
  const ctx = new Proxy({ fillStyle: '', globalAlpha: 1 }, {
    get(target, name) {
      if (name in target) return target[name];
      if (name === 'save') return () => stack.push({ ...target });
      if (name === 'restore') return () => Object.assign(target, stack.pop());
      if (name === 'createLinearGradient') return () => ({ addColorStop() {} });
      return (...args) => calls.push({ name, args, color: target.fillStyle, alpha: target.globalAlpha });
    },
  });
  const door = { ...placement('circle', { keydoor: true, keysRequired: 12 }), x: 123, y: 234 };
  drawObstruction(ctx, door);
  assert.deepEqual(calls.find(call => call.name === 'translate').args, [123, 234]);
  assert.ok(calls.some(call => call.name === 'fillText' && call.args[0] === '12'));
  calls.length = 0;
  drawObstructionDestruction(ctx, { ...door, opening: true, age: .2, duration: .8 });
  assert.ok(calls.some(call => call.name === 'scale' && call.args[0] > 0 && call.args[0] < 1));
  calls.length = 0;
  drawObstructionDestruction(ctx, { ...door, opening: true, age: .5, duration: .8 });
  assert.ok(new Set(calls.filter(call => call.name === 'fill' && call.alpha < 1).map(call => call.color)).size >= 3);
  assert.equal(stack.length, 0);
});

test('keydoor lock displays its key count prominently without a keyhole', () => {
  for (const keysRequired of [undefined, 12, 100000]) {
    const calls = [];
    const ctx = new Proxy({}, {
      get(target, name) {
        if (name in target) return target[name];
        if (name === 'createLinearGradient') return () => ({ addColorStop() {} });
        return (...args) => calls.push({ name, args, font: target.font, fillStyle: target.fillStyle,
          textAlign: target.textAlign, textBaseline: target.textBaseline });
      },
    });
    drawObstruction(ctx, { ...placement('circle', { keydoor: true, keysRequired }), x: 0, y: 0 });
    const labels = calls.filter(call => call.name === 'fillText');
    assert.equal(labels.length, 1);
    assert.deepEqual(labels[0].args, [String(keysRequired ?? 1), 0, 7, 26]);
    assert.equal(labels[0].font, 'bold 16px sans-serif');
    assert.equal(labels[0].fillStyle, '#25303b');
    assert.equal(labels[0].textAlign, 'center');
    assert.equal(labels[0].textBaseline, 'middle');
    assert.deepEqual(calls.filter(call => call.name === 'arc').map(call => call.args), [[0, -6, 9, Math.PI, 0]]);
  }
});

test('obstruction signs and opening locks remain upright across authored and phone rotations', () => {
  const { drawObstructionDestruction } = require('../src/brick-visuals.js');
  for (const portrait of [false, true]) for (const rotation of [0, 35, 90, 270]) {
    const game = new Game(() => .5, { customLevel: blank(), portrait });
    for (const attribute of ['destructible', 'keydoor']) {
      const event = placement('rectangle', { rotation, [attribute]: true, keysRequired: 3, pattern: 'stripes' });
      const obstruction = { ...game.campaignEventAppearance(event), x: 123, y: 234 };
      const calls = [], stack = [];
      const ctx = new Proxy({ angle: 0, globalAlpha: 1 }, {
        get(target, name) {
          if (name in target) return target[name];
          if (name === 'save') return () => stack.push({ ...target });
          if (name === 'restore') return () => Object.assign(target, stack.pop());
          if (name === 'rotate') return angle => { target.angle += angle; };
          if (name === 'createLinearGradient') return () => ({ addColorStop() {} });
          return (...args) => calls.push({ name, args, angle: target.angle, stroke: target.strokeStyle });
        },
      });
      const verify = opening => {
        calls.length = 0;
        if (opening) drawObstructionDestruction(ctx, { ...obstruction, opening: true, age: .2, duration: .8 });
        else drawObstruction(ctx, obstruction);
        const label = calls.find(call => call.name === 'fillText');
        assert.equal(label.args[0], attribute === 'keydoor' ? '3' : 'TNT');
        assert.ok(Math.abs(label.angle) < 1e-10, `${attribute}, portrait ${portrait}, rotation ${rotation}`);
        const shape = calls.find(call => call.name === 'stroke' && call.stroke === '#17232c');
        assert.ok(Math.abs(shape.angle - obstruction.rotation * Math.PI / 180) < 1e-10, 'shape retains its rotation');
        if (attribute === 'keydoor') {
          const shackle = calls.find(call => call.name === 'arc' && call.args[2] === 9);
          assert.ok(Math.abs(shackle.angle) < 1e-10, 'the entire lock is upright');
        } else {
          const border = calls.find(call => call.name === 'strokeRect');
          assert.ok(Math.abs(border.angle) < 1e-10, 'the entire TNT sign is upright');
        }
        assert.equal(stack.length, 0);
      };
      verify(false);
      if (attribute === 'keydoor') verify(true);
    }
  }
});

test('keydoor contact handles moving and appearing doors without opening doors behind another solid', () => {
  const game = arena();
  const door = game.createObstruction({ x: 480, y: 300 }, placement('circle', { keydoor: true }));
  door.track = 'track'; door.previousX = 380; door.previousY = 300;
  game.obstructions.push(door);
  Object.assign(game.cat, { x: 380, y: 300, vx: 0, vy: 0 });
  game.keys = 1;
  game.openKeydoors(game.cat.x, game.cat.y, true);
  assert.equal(game.obstructions.length, 0);
  assert.equal(game.keys, 0);
  const appearing = game.createObstruction({ x: 380, y: 300 }, placement('circle', { keydoor: true }));
  game.obstructions.push(appearing); game.keys = 1;
  game.clearAppearingObstruction(appearing);
  assert.equal(game.obstructions.length, 0);
  assert.equal(game.state, 'playing');
  const blocker = game.createObstruction({ x: 480, y: 300 }, placement('circle'));
  const hidden = game.createObstruction({ x: 600, y: 300 }, placement('circle', { keydoor: true }));
  game.obstructions.push(blocker, hidden); game.keys = 1;
  Object.assign(game.cat, { x: 300, y: 300, vx: 900, vy: 0 });
  game.update(.5);
  assert.ok(game.obstructions.includes(hidden));
  assert.equal(game.keys, 1);
});

test('trajectory ends at an affordable keydoor without consuming live keys', () => {
  const game = arena();
  game.obstructions.push(game.createObstruction({ x: 480, y: 300 }, placement('circle', { keydoor: true, keysRequired: 2 })));
  Object.assign(game.cat, { x: 300, y: 300, vx: 500, vy: 0 });
  game.keys = 1;
  const blocked = game.trajectory();
  game.keys = 2;
  const opened = game.trajectory();
  assert.ok(Math.abs(opened.at(-1)[0] - blocked.at(-1)[0]) < .001);
  assert.ok(opened.at(-1)[0] < 480);
  assert.equal(game.keys, 2);
  assert.equal(game.obstructions.length, 1);
});

test('spikes cover every obstruction exterior and damage only on new contact, including resized shapes', () => {
  for (const shape of shapes) for (const size of [undefined, 80]) {
    const game = arena(), obstruction = game.createObstruction({ x: 480, y: 300 },
      placement(shape, { spiked: true, ...(size ? { width: size, height: size } : {}) }));
    game.obstructions.push(obstruction);
    const triangles = obstructionSpikes(obstruction);
    assert.ok(triangles.length >= 3);
    for (const triangle of triangles) {
      game.hearts = 100;
      const [[ax, ay], [tx, ty], [bx, by]] = triangle;
      const mx = (ax + bx) / 2, my = (ay + by) / 2, length = Math.hypot(tx - mx, ty - my);
      assert.ok(length > 0 && length < 16);
      const nx = (tx - mx) / length, ny = (ty - my) / length;
      const far = { x: tx + nx * (game.cat.radius + 40), y: ty + ny * (game.cat.radius + 40) };
      Object.assign(game.cat, far);
      game.obstructionSpikeTouching.clear();
      game.updateObstructionSpikeDamage(far.x, far.y);
      const before = game.hearts;
      Object.assign(game.cat, { x: tx + nx * (game.cat.radius - 1), y: ty + ny * (game.cat.radius - 1) });
      game.obstructionSpikeTouching.clear();
      game.invulnerableUntil = -Infinity;
      game.updateObstructionSpikeDamage(far.x, far.y);
      assert.equal(game.hearts, before - 1, `${shape} exterior tip hurts Koshi`);
      game.hearts = before;
      game.invulnerableUntil = -Infinity;
      game.updateObstructionSpikeDamage(game.cat.x, game.cat.y);
      assert.equal(game.hearts, before, 'resting contact never drains extra hearts');
    }
    game.reset();
    assert.equal(game.obstructionSpikeTouching.size, 0);
  }
});

test('spiked obstructions deal contact damage during gameplay without changing solid movement', () => {
  for (const shape of shapes) for (const spiked of [false, true]) {
    const game = arena();
    const obstruction = game.createObstruction({ x: 480, y: 300 }, placement(shape, { spiked }));
    game.obstructions.push(obstruction);
    Object.assign(game.cat, { x: 100, y: 300, vx: 900, vy: 0 });
    const before = game.hearts;
    for (let frame = 0; frame < 60; frame++) game.update(1 / 120);
    assert.equal(game.hearts, before - Number(spiked), shape);
    assert.equal(game.cat.vx, 900, 'solid contact preserves intended velocity');
    assert.ok(gap(game.cat, obstruction) >= -1e-5);
    game.invulnerableUntil = -Infinity;
    game.update(1 / 120);
    assert.equal(game.hearts, before - Number(spiked));
  }
});

test('spike damage respects shields, invulnerability, pauses and moving obstruction contact', () => {
  const game = arena();
  const obstruction = game.createObstruction({ x: 480, y: 300 }, placement('circle', { spiked: true }));
  game.obstructions.push(obstruction);
  Object.assign(game.cat, { x: 480 - obstruction.radius - game.cat.radius, y: 300 });
  const before = game.hearts;
  game.catShield = 'red';
  game.updateObstructionSpikeDamage(game.cat.x, game.cat.y);
  assert.equal(game.hearts, before); assert.equal(game.catShield, null);
  game.obstructionSpikeTouching.clear();
  game.updateObstructionSpikeDamage(game.cat.x, game.cat.y);
  assert.equal(game.hearts, before, 'invulnerability protects');
  game.invulnerableUntil = -Infinity;
  game.obstructionSpikeTouching.clear();
  game.pause(); game.update(2);
  assert.equal(game.hearts, before, 'pause does not damage');
  game.resume();
  Object.assign(game.cat, { x: 480, y: 200 });
  Object.assign(obstruction, { x: 700, y: 200, previousX: 250, previousY: 200, track: 'moving' });
  game.updateObstructionSpikeDamage(game.cat.x, game.cat.y);
  assert.equal(game.hearts, before - 1, 'a moving spiked solid cannot sweep through Koshi harmlessly');
});

test('resized circle, diamond and rectangle collisions use their exact new dimensions', () => {
  for (const shape of ['circle', 'diamond', 'rectangle']) {
    const game = arena(), rectangle = shape.includes('rectangle');
    const obstruction = game.createObstruction({ x: 480, y: 300 }, placement(shape, { width: 200, height: rectangle ? 60 : 200 }));
    game.obstructions.push(obstruction);
    for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const old = { x: 480 + nx * 250, y: 300 + ny * 250 };
      const actor = { x: 480 - nx * 250, y: 300 - ny * 250, radius: 21, vx: -nx * 1000, vy: -ny * 1000 };
      game.moveAroundObstructions(actor, old);
      assert.ok(Math.abs(gap(actor, obstruction)) < 1e-4);
      assert.equal(actor.vx, -nx * 1000);
      assert.equal(actor.vy, -ny * 1000);
    }
  }
});

test('appearing solids destroy overlapping enemies and collectibles and instantly kill protected Koshi', () => {
  for (const shape of ['circle', 'diamond', 'rectangle']) {
    const game = arena();
    const obstruction = game.createObstruction({ x: 480, y: 300 }, placement(shape, { width: 200, height: shape.includes('rectangle') ? 60 : 200 }));
    const actor = () => ({ x: 490, y: 305, radius: 14, vx: 123, vy: -40, expires: 25 });
    Object.assign(game.cat, actor(), { radius: 21 });
    game.invulnerableUntil = 100;
    game.activeTurret = { type: 'laser' };
    const enemy = { ...actor(), type: 'mouse', radius: 19 };
    game.initializeShield(enemy, 'blue');
    game.robots = [enemy];
    const safe = { ...actor(), x: 800, y: 500 };
    for (const field of ['food', 'weapons', 'items', 'healing', 'soccerBalls', 'bubbles', 'bumpers']) game[field] = [actor(), safe];
    game.obstructions.push(obstruction);
    game.clearAppearingObstruction(obstruction);
    assert.equal(game.hearts, 0); assert.equal(game.state, 'lost');
    assert.equal(game.tookDamage, true);
    assert.equal(game.cat.x, 490); assert.equal(game.cat.y, 305);
    assert.equal(game.cat.vx, 0); assert.equal(game.cat.vy, 0);
    assert.equal(game.robots.length, 0); assert.equal(game.enemyDeaths.length, 1);
    assert.equal(game.enemies, 4);
    for (const field of ['food', 'weapons', 'items', 'healing', 'soccerBalls', 'bubbles', 'bumpers']) assert.deepEqual(game[field], [safe]);
    game.clearAppearingObstruction(obstruction);
    assert.equal(game.enemyDeaths.length, 1, 'destroyed enemies are processed only once');
    assert.equal(game.enemies, 4, 'destroyed enemies award points only once');
  }
});

test('arrival destruction includes simultaneous custom collectibles and whole boundary enemies', () => {
  for (const shape of ['circle', 'diamond', 'rectangle']) {
    const events = [placement(shape, { time: 1, x: .5, y: 0, width: 200, height: shape.includes('rectangle') ? 60 : 200 }),
      { time: 1, kind: 'item', type: 'smiley-cookie', x: .5, y: 0 }];
    const game = arena({ ...blank(), events });
    for (const type of ['wheel', 'snake', 'robo-cow']) game.robots.push(game.createCustomSpawn({ kind: 'enemy', type, x: .5, y: 0 })[0]);
    game.elapsed = 1; game.spawnCustomEvents();
    assert.equal(game.items.length, 0);
    assert.equal(game.robots.length, 0);
    assert.equal(game.enemyDeaths.length, 3);
    assert.equal(game.state, 'playing');
  }
});

test('scheduled and spawner arrivals end play immediately before movement, healing, or objective checks', () => {
  for (const spawner of [false, true]) for (const options of [{}, { portrait: true, scale: .3 }]) {
    const level = { ...blank(), events: spawner ? [] : [placement('circle', { time: 2 })] };
    const game = new Game(() => .5, { ...options, customLevel: level });
    game.start();
    if (spawner) {
      game.bricks[0].spawner = { kind: 'object', type: 'obstruction-circle' };
      game.spawnFromBrick(game.bricks[0]);
    }
    const cue = game.spawnCues.find(cue => cue.obstruction);
    Object.assign(game.cat, { x: cue.x, y: cue.y });
    game.invulnerableUntil = 100;
    game.score = 0;
    game.update(1.99);
    assert.equal(game.state, 'playing');
    game.elapsed = 2 - 1 / 120;
    Object.assign(game.cat, { vx: 100, vy: 100 });
    game.score = 1000;
    game.healing.push({ x: cue.x, y: cue.y });
    game.update(.02);
    assert.equal(game.hearts, 0);
    assert.equal(game.state, 'lost', 'loss takes priority over completed objectives and nearby healing');
    assert.equal(game.cat.x, cue.x); assert.equal(game.cat.y, cue.y);
    assert.equal(game.tickStart, null);
    game.update(1);
    assert.equal(game.hearts, 0);
    game.reset();
    assert.equal(game.hearts, 3); assert.equal(game.state, 'ready');
  }
});

test('arrival hits use exact shapes and destroy a whole snake when only its tail overlaps', () => {
  const game = arena();
  const snake = game.createCustomSpawn({ kind: 'enemy', type: 'snake', x: .7, y: 0 })[0];
  game.robots.push(snake);
  const tail = game.snakeSegments(snake).at(-1);
  const obstruction = game.createObstruction(tail, placement('circle', { width: 10 }));
  game.obstructions.push(obstruction);
  assert.ok(gap(snake, obstruction) > 0);
  game.clearAppearingObstruction(obstruction);
  assert.equal(game.robots.length, 0); assert.equal(game.enemyDeaths[0].type, 'snake');
  assert.equal(game.enemyDeaths[0].segments.length, 4);
  const diamond = game.createObstruction({ x: 480, y: 300 }, placement('diamond', { width: 200 }));
  const safe = { x: 575, y: 395, radius: 14 };
  game.items.push(safe);
  game.clearAppearingObstruction(diamond);
  assert.ok(game.items.includes(safe), 'empty diamond bounding-box corners do not destroy items');
});
test('fireball damage intersects the full obstruction shape, including tangency, but skips diamond empty corners', () => {
  for (const shape of ['circle', 'diamond', 'rectangle']) {
    const game = arena();
    const obstruction = game.createObstruction({ x: 480, y: 300 }, placement(shape, { width: 240, height: shape.includes('rectangle') ? 60 : 240, destructible: true }));
    game.obstructions.push(obstruction);
    game.detonateTurretFireball({ x: 480 + 120 + 117 + .01, y: 300 });
    assert.equal(game.obstructions.length, 1);
    game.detonateTurretFireball({ x: 480 + 120 + 117, y: 300 });
    assert.equal(game.obstructions.length, 0);
    assert.equal(game.obstructionDestructions.length, 1);
    assert.equal(game.obstructionDestructions[0].width, 240);
    game.detonateTurretFireball({ x: 480, y: 300 });
    assert.equal(game.obstructionDestructions.length, 1, 'never destroy twice');
  }
  const game = arena();
  game.obstructions.push(game.createObstruction({ x: 480, y: 300 }, placement('diamond', { width: 400, destructible: true })));
  game.detonateTurretFireball({ x: 680, y: 500 });
  assert.equal(game.obstructions.length, 1, 'empty bounding-box corners are not diamond material');
  game.detonateTurretFireball({ x: 480, y: 300 });
  assert.equal(game.obstructions.length, 0);
  game.obstructions.push(game.createObstruction({ x: 480, y: 300 }, placement()));
  game.detonateTurretFireball({ x: 480, y: 300 });
  assert.equal(game.obstructions.length, 1, 'default obstructions remain indestructible');
});

test('obstruction destruction animations freeze on pause, finish after victory and clear on reset', () => {
  const game = arena({ ...blank(), events: [placement('circle', { destructible: true })] });
  game.update(.01);
  const obstruction = game.obstructions[0];
  game.detonateTurretFireball(obstruction);
  game.update(.2);
  const effect = game.obstructionDestructions[0], age = effect.age;
  game.pause(); game.update(2);
  assert.equal(effect.age, age);
  game.resume(); game.state = 'won'; game.update(.3);
  assert.ok(effect.age > age);
  game.update(1);
  assert.equal(game.obstructionDestructions.length, 0);
  game.reset(); game.start(); game.update(.01);
  assert.equal(game.obstructions.length, 1);
  game.detonateTurretFireball(game.obstructions[0]);
  game.reset();
  assert.equal(game.obstructionDestructions.length, 0);
});

test('every obstruction variant blocks swept motion from all four sides without altering velocity', () => {
  for (const shape of shapes) for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const game = arena(), obstruction = game.createObstruction({ x: 480, y: 300 }, placement(shape));
    game.obstructions.push(obstruction);
    const old = { x: 480 + nx * 280, y: 300 + ny * 280 };
    const actor = { x: 480 - nx * 280, y: 300 - ny * 280, radius: 21, vx: -nx * 5000, vy: -ny * 5000 };
    game.moveAroundObstructions(actor, old, true);
    assert.ok(Math.abs(gap(actor, obstruction)) < 1e-4, `${shape} stops at its actual surface`);
    assert.equal(actor.vx, -nx * 5000); assert.equal(actor.vy, -ny * 5000);
    assert.ok((actor.x - 480) * nx + (actor.y - 300) * ny > 0, 'does not tunnel to the opposite side');
  }
});

test('direct polygon sweeps match independently sampled surface entry for rotated, resized and concave shapes', () => {
  for (const shape of shapes.filter(shape => shape !== 'circle')) for (const rotation of [0, 37, 90]) {
    const game = arena(), obstruction = game.createObstruction({ x: 480, y: 300 },
      placement(shape, { width: 231, height: 83, rotation }));
    game.obstructions.push(obstruction);
    for (let offset = -160; offset <= 160; offset += 20) for (const direction of [-1, 1]) {
      const old = { x: 480 - direction * 220, y: 300 + offset };
      const dx = direction * 440, dy = -offset * .3, radius = 21;
      const clearance = t => obstructionSurface(old.x + dx * t, old.y + dy * t, obstruction).gap - radius;
      let expected = 1;
      for (let sample = 1; sample <= 512; sample++) {
        if (clearance(sample / 512) > 0) continue;
        let low = (sample - 1) / 512, high = sample / 512;
        for (let iteration = 0; iteration < 40; iteration++) {
          const middle = (low + high) / 2;
          if (clearance(middle) <= 0) high = middle; else low = middle;
        }
        expected = high;
        break;
      }
      const actor = { x: old.x + dx, y: old.y + dy, radius, vx: dx, vy: dy };
      game.moveAroundObstructions(actor, old, true);
      assert.ok(Math.hypot(actor.x - old.x - dx * expected, actor.y - old.y - dy * expected) < 1e-5,
        `${shape}, rotation ${rotation}, offset ${offset}, direction ${direction}: first surface entry`);
      assert.ok(gap(actor, obstruction) >= -1e-5, 'does not tunnel through faces or rounded vertices');
      assert.equal(actor.vx, dx);
      assert.equal(actor.vy, dy);
    }
  }
});

test('polygon sweeps allow departure from contact and stop inward motion at rotated faces', () => {
  for (const shape of shapes.filter(shape => shape !== 'circle')) for (const rotation of [0, 37, 90]) {
    const game = arena(), obstruction = game.createObstruction({ x: 480, y: 300 },
      placement(shape, { width: 231, height: 83, rotation }));
    game.obstructions.push(obstruction);
    const [[ax, ay], [bx, by]] = obstructionVertices(obstruction);
    const length = Math.hypot(bx - ax, by - ay);
    const angle = rotation * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
    const localNX = (by - ay) / length, localNY = -(bx - ax) / length;
    const nx = localNX * cos - localNY * sin, ny = localNX * sin + localNY * cos;
    const radius = 21, localX = (ax + bx) / 2 + localNX * radius, localY = (ay + by) / 2 + localNY * radius;
    const old = { x: obstruction.x + localX * cos - localY * sin,
      y: obstruction.y + localX * sin + localY * cos };
    for (const direction of [-1, 1]) {
      const actor = { x: old.x + nx * direction * 10, y: old.y + ny * direction * 10, radius };
      const expected = direction > 0 ? { ...actor } : old;
      game.moveAroundObstructions(actor, old, true);
      assert.ok(Math.hypot(actor.x - expected.x, actor.y - expected.y) < 1e-5,
        `${shape}, rotation ${rotation}: ${direction > 0 ? 'departs' : 'stops'}`);
    }
  }
});

test('Koshi cannot enter the opposite face of a V while sliding at its narrow tip', () => {
  for (const rotation of [90, 270]) for (const [vx, vy] of [[-390, -150], [-840, -315]]) {
    const game = arena(), obstruction = game.createObstruction({ x: 480, y: 300 },
      placement('v', { width: 199.1111111111111, height: 369.77777777777777, rotation }));
    game.obstructions.push(obstruction);
    const sign = rotation === 90 ? 1 : -1;
    Object.assign(game.cat, { x: 480 + sign * 38.9174845, y: 300 + sign * .0000005,
      vx: sign * vx, vy: sign * vy });
    for (let frame = 0; frame < 60; frame++) {
      game.update(1 / 120);
      assert.equal(game.state, 'playing', `rotation ${rotation}, frame ${frame}`);
      assert.equal(game.hearts, 3);
      assert.ok(gap(game.cat, obstruction) >= -1e-5, `rotation ${rotation}, frame ${frame}`);
    }
    game.cat.vx = sign * 180;
    game.cat.vy = 0;
    const start = game.cat.x;
    game.update(.1);
    assert.ok(sign * (game.cat.x - start) > 10, 'Koshi can leave the V');
  }
});

test('rectangles slide along faces, collide with rounded actor corners and separate initial overlaps', () => {
  for (const shape of shapes.filter(shape => shape === 'rectangle')) {
    const game = arena(), obstruction = game.createObstruction({ x: 480, y: 300 }, placement(shape));
    game.obstructions.push(obstruction);
    const left = 480 - obstruction.width / 2, top = 300 - obstruction.height / 2;
    const actor = { x: left + 10, y: top + 60, radius: 10, vx: 30, vy: 60 };
    game.moveAroundObstructions(actor, { x: left - 10, y: top + 20 });
    assert.ok(Math.abs(actor.x - (left - 10)) < 1e-4);
    assert.ok(actor.y > top + 20, 'tangential motion continues');
    const corner = { x: left + 10, y: top + 10, radius: 10 };
    game.moveAroundObstructions(corner, { x: left - 30, y: top - 30 }, true);
    assert.ok(Math.abs(gap(corner, obstruction)) < 1e-4);
    assert.ok(corner.x < left && corner.y < top, 'uses the rounded actor corner rather than an enlarged bounding box');
    const overlap = { x: 480, y: 300, radius: 21, vx: 0, vy: 0 };
    game.moveAroundObstructions(overlap, { x: 480, y: 300 });
    assert.ok(gap(overlap, obstruction) >= -1e-5, 'scheduled overlapping rectangles push to the nearest free face');
    assert.equal(overlap.vx, 0); assert.equal(overlap.vy, 0);
  }
});

function distanceToPath(x, y, points) {
  let distance = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    distance = Math.min(distance, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return distance;
}

test('obstruction trajectory follows actual no-click motion for every variant without mutating game state', () => {
  for (const shape of shapes) {
    const game = arena(), obstruction = game.createObstruction({ x: 480, y: 300 }, placement(shape));
    game.obstructions.push(obstruction);
    Object.assign(game.cat, { x: 200, y: 270, vx: 420, vy: 0 });
    game.target = { x: 900, y: 270 };
    const snapshot = structuredClone({ cat: game.cat, target: game.target, bricks: game.bricks,
      obstructions: game.obstructions, elapsed: game.elapsed });
    const points = game.trajectory();
    assert.deepEqual({ cat: game.cat, target: game.target, bricks: game.bricks,
      obstructions: game.obstructions, elapsed: game.elapsed }, snapshot);
    assert.deepEqual(game.trajectory(), points, 'forecast is deterministic');
    assert.deepEqual(points[0], [200, 270]);
    for (let frame = 0; frame < 1000; frame++) {
      const old = { ...game.cat };
      game.update(1 / 120);
      assert.ok(distanceToPath(game.cat.x, game.cat.y, points) < .6, `${shape} frame ${frame} follows the forecast`);
      if ((!game.cat.vx && !game.cat.vy) || Math.hypot(game.cat.x - old.x, game.cat.y - old.y) < 1e-5) break;
    }
    const end = points.at(-1);
    assert.ok(Math.hypot(end[0] - game.cat.x, end[1] - game.cat.y) < .02, `${shape} ends where Koshi actually stops`);
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i], [beforeX, beforeY] = points[i - 1];
      assert.ok(gap({ x: (x + beforeX) / 2, y: (y + beforeY) / 2, radius: game.cat.radius }, obstruction) >= -.3,
        'forecast segments do not cut through the obstruction');
    }
  }
});

test('clustered forecasts sphere-trace open corridors and slide across adjacent obstructions like live motion', () => {
  const corridor = arena();
  for (const y of [130, 470]) {
    corridor.obstructions.push(corridor.createObstruction({ x: 480, y }, placement('rectangle', { width: 300, height: 200 })));
  }
  Object.assign(corridor.cat, { x: 60, y: 300, vx: 420, vy: 0 });
  corridor.target = { x: 930, y: 300 };
  let substeps = 0;
  const move = corridor.moveAroundObstructions;
  corridor.moveAroundObstructions = function (...args) { substeps++; return move.apply(this, args); };
  const corridorPoints = corridor.trajectory();
  assert.ok(substeps <= 20, `threading a clear corridor used ${substeps} forecast substeps`);
  assert.ok(corridorPoints.at(-1)[0] > 850, 'the forecast crosses the corridor to the far wall');

  const cluster = arena();
  cluster.obstructions.push(...[[440, 180], [640, 180]].map(([x, y]) =>
    cluster.createObstruction({ x, y }, placement('rectangle', { width: 200, height: 120 }))));
  Object.assign(cluster.cat, { x: 300, y: 330, vx: 300, vy: -200 });
  cluster.target = { x: 930, y: 60 };
  const points = cluster.trajectory();
  for (let frame = 0; frame < 1000; frame++) {
    const old = { ...cluster.cat };
    cluster.update(1 / 120);
    assert.ok(distanceToPath(cluster.cat.x, cluster.cat.y, points) < .6, `frame ${frame} follows the forecast`);
    if ((!cluster.cat.vx && !cluster.cat.vy) || Math.hypot(cluster.cat.x - old.x, cluster.cat.y - old.y) < 1e-5) break;
  }
  const end = points.at(-1);
  assert.ok(Math.hypot(end[0] - cluster.cat.x, end[1] - cluster.cat.y) < .02, 'forecast ends where Koshi actually stops');
});

test('resized and rotated polygon forecasts follow live sliding through faces and vertices', () => {
  for (const shape of shapes.filter(shape => shape !== 'circle')) for (const rotation of [0, 37, 90]) {
    const game = arena(), obstruction = game.createObstruction({ x: 480, y: 300 },
      placement(shape, { width: 231, height: 83, rotation }));
    game.obstructions.push(obstruction);
    Object.assign(game.cat, { x: 200, y: 270, vx: 420, vy: 0 });
    game.target = { x: 900, y: 270 };
    const points = game.trajectory();
    for (let frame = 0; frame < 1000; frame++) {
      const old = { ...game.cat };
      game.update(1 / 120);
      assert.ok(distanceToPath(game.cat.x, game.cat.y, points) < .6,
        `${shape}, rotation ${rotation}, frame ${frame}: follows forecast`);
      assert.ok(gap(game.cat, obstruction) >= -1e-5, 'live motion stays outside the obstruction');
      if ((!game.cat.vx && !game.cat.vy) || Math.hypot(game.cat.x - old.x, game.cat.y - old.y) < 1e-5) break;
    }
    const end = points.at(-1);
    assert.ok(Math.hypot(end[0] - game.cat.x, end[1] - game.cat.y) < .02,
      `${shape}, rotation ${rotation}: forecast endpoint matches live motion`);
  }
});

test('head-on forecasts end at the obstruction, not at the original clicked target', () => {
  const game = arena();
  game.obstructions.push(game.createObstruction({ x: 480, y: 300 }, placement()));
  Object.assign(game.cat, { x: 200, y: 300, vx: 420, vy: 0 });
  game.target = { x: 900, y: 300 };
  const points = game.trajectory();
  assert.equal(points.length, 2, 'straight segments stay compact');
  assert.ok(Math.abs(points.at(-1)[0] - (480 - 48 - game.cat.radius)) < 1e-4);
  assert.equal(points.at(-1)[1], 300);
  game.update(1);
  assert.equal(game.cat.vx, 420, 'forecast does not change intended velocity');
  assert.ok(Math.hypot(...points.at(-1).map((value, i) => value - [game.cat.x, game.cat.y][i])) < 1e-4);
});

test('forecast handles a spring bounce followed by an obstruction without drawing through it', () => {
  const game = arena();
  for (const brick of game.bricks) brick.springs = true;
  game.obstructions.push(game.createObstruction({ x: 400, y: 300 }, placement()));
  Object.assign(game.cat, { x: 600, y: 300, vx: 420, vy: 0 });
  game.target = { x: 930, y: 300 };
  const points = game.trajectory();
  assert.equal(points.length, 3);
  assert.ok(points[1][0] > 600);
  assert.ok(Math.abs(points[2][0] - (400 + 48 + game.cat.radius)) < 1e-4);
  for (let frame = 0; frame < 300; frame++) {
    game.update(1 / 120);
    assert.ok(distanceToPath(game.cat.x, game.cat.y, points) < .02);
  }
});

test('diagonal sliding forecasts agree with live motion', () => {
  for (const shape of ['circle', 'diamond', 'rectangle']) {
    const game = arena();
    game.obstructions.push(game.createObstruction({ x: 480, y: 300 }, placement(shape)));
    Object.assign(game.cat, { x: 300, y: 230, vx: 350, vy: 100 });
    const points = game.trajectory();
    assert.ok(points.length > 2, 'the obstruction changes the forecast direction');
    for (let frame = 0; frame < 900; frame++) {
      const old = { ...game.cat };
      game.update(1 / 120);
      assert.ok(distanceToPath(game.cat.x, game.cat.y, points) < .6, `${shape} frame ${frame} follows its diagonal forecast`);
      if ((!game.cat.vx && !game.cat.vy) || Math.hypot(game.cat.x - old.x, game.cat.y - old.y) < 1e-5) break;
    }
    assert.ok(Math.hypot(points.at(-1)[0] - game.cat.x, points.at(-1)[1] - game.cat.y) < .02);
  }
});

test('bumper deflection forecasts continue to the obstruction with the correct no-click endpoint', () => {
  const game = arena();
  game.obstructions.push(game.createObstruction({ x: 400, y: 300 }, placement()));
  game.bumpers.push(game.createBumper({ x: 700, y: 300 }, 'bumper-red'));
  Object.assign(game.cat, { x: 600, y: 300, vx: 420, vy: 0 });
  const snapshot = structuredClone(game.bumpers), points = game.trajectory();
  assert.deepEqual(game.bumpers, snapshot, 'forecast never marks a real bumper as hit');
  for (let frame = 0; frame < 300; frame++) {
    game.update(1 / 120);
    assert.ok(distanceToPath(game.cat.x, game.cat.y, points) < .02);
  }
  assert.ok(Number.isFinite(game.bumpers[0].hitAt), 'actual movement hits the bumper');
  assert.ok(game.cat.vx < 0);
  assert.ok(Math.hypot(points.at(-1)[0] - game.cat.x, points.at(-1)[1] - game.cat.y) < .02);
});

test('bumper forecasts predict one bounce and end at the next spring or bumper, with or without obstructions', () => {
  for (const withObstruction of [false, true]) {
    const game = arena();
    for (const brick of game.bricks) brick.springs = true;
    if (withObstruction) game.obstructions.push(game.createObstruction({ x: 480, y: 120 }, placement()));
    game.bumpers.push(game.createBumper({ x: 700, y: 300 }, 'bumper-red'), game.createBumper({ x: 300, y: 300 }, 'bumper-red'));
    Object.assign(game.cat, { x: 600, y: 300, vx: 420, vy: 0 });
    game.target = { x: 900, y: 300 };
    const points = game.trajectory(), end = points.at(-1);
    assert.ok(points[1][0] < 700 && points[1][0] > 600, 'first segment ends at the bumper');
    assert.ok(Math.abs(end[0] - (300 + game.bumpers[1].radius + game.cat.radius)) < .1, `stops at the second bumper (${withObstruction})`);
    assert.ok(Math.abs(end[1] - 300) < 1e-6);

    // Spring first: forecast ends at the bumper after one reflected segment.
    const spring = arena();
    for (const brick of spring.bricks) brick.springs = true;
    if (withObstruction) spring.obstructions.push(spring.createObstruction({ x: 480, y: 120 }, placement()));
    spring.bumpers.push(spring.createBumper({ x: 300, y: 300 }, 'bumper-red'));
    Object.assign(spring.cat, { x: 600, y: 300, vx: 420, vy: 0 });
    const route = spring.trajectory();
    assert.ok(route[1][0] > 800, 'first segment reaches the right spring');
    assert.ok(Math.abs(route.at(-1)[0] - (300 + spring.bumpers[0].radius + spring.cat.radius)) < .1, 'ends at the bumper');
  }
});

test('invalid obstruction textures fail explicitly instead of being silently dropped', () => {
  for (const extra of [{ color: 'red' }, { color: '#123' }, { patternColor: 10 }, { pattern: 'unknown' }]) {
    assert.throws(() => validateCustomLevel({ ...blank(), events: [placement('circle', extra)] }), /invalid obstruction/);
    assert.throws(() => validateCustomLevel({ ...blank(), brickTypes: [
      { edge: 'top', start: 0, end: .1, kind: 'normal', spawner: { kind: 'object', type: 'obstruction-circle', ...extra } },
    ] }), /invalid obstruction/);
  }
  assert.throws(() => validateCustomLevel({ ...blank(), events: [placement('circle', { type: 'soccer-ball', pattern: 'solid' })] }), /only supported for obstructions/);
});

test('head-on obstruction contact stops position but preserves Koshi velocity, target and speed', () => {
  for (const shape of ['circle', 'diamond']) {
    const game = arena(), obstruction = game.createObstruction({ x: 400, y: 300 }, placement(shape));
    game.obstructions.push(obstruction);
    Object.assign(game.cat, { x: 200, y: 300, vx: 420, vy: 0 });
    const target = game.target = { x: 800, y: 300 };
    game.update(1);
    assert.ok(Math.abs(game.cat.x - (400 - OBSTRUCTION_RADIUS - game.cat.radius)) < 1e-4);
    assert.ok(gap(game.cat, obstruction) >= -1e-5);
    assert.equal(game.cat.vx, 420); assert.equal(game.cat.vy, 0);
    assert.equal(game.target, target);
    const x = game.cat.x;
    game.update(.5);
    assert.ok(Math.abs(game.cat.x - x) < 1e-5, 'head-on contact can remain stuck');
    assert.equal(game.cat.vx, 420); assert.equal(game.cat.vy, 0);
    assert.deepEqual({ x: obstruction.x, y: obstruction.y }, { x: 400, y: 300 });
  }
});

test('off-center contact slides around either shape while retaining the exact intended velocity', () => {
  for (const shape of ['circle', 'diamond']) {
    const game = arena(), obstruction = game.createObstruction({ x: 400, y: 300 }, placement(shape));
    game.obstructions.push(obstruction);
    Object.assign(game.cat, { x: 250, y: 270, vx: 180, vy: 0 });
    for (let frame = 0; frame < 240; frame++) {
      game.update(1 / 120);
      assert.equal(game.cat.vx, 180); assert.equal(game.cat.vy, 0);
      assert.ok(gap(game.cat, obstruction) >= -1e-5, `${shape} frame ${frame} is outside`);
    }
    assert.ok(game.cat.x > obstruction.x + obstruction.radius, 'Koshi passes the obstacle by sliding');
    assert.ok(game.cat.y < 270, 'actual movement is deflected');
  }
});

test('swept collisions prevent tunneling through circles, diamond faces and tips at high speeds', () => {
  for (const shape of ['circle', 'diamond']) for (const y of [300, 270, 245]) {
    const game = arena(), obstruction = game.createObstruction({ x: 400, y: 300 }, placement(shape));
    game.obstructions.push(obstruction);
    const actor = { x: 750, y, radius: 21, vx: 5000, vy: 0 };
    game.moveAroundObstructions(actor, { x: 150, y });
    assert.ok(gap(actor, obstruction) >= -1e-5);
    assert.equal(actor.vx, 5000); assert.equal(actor.vy, 0);
    if (y === 300) assert.ok(actor.x < 400);
  }
});

test('diagonal contact preserves both velocity components and the original steering target', () => {
  for (const shape of ['circle', 'diamond']) for (const sign of [-1, 1]) {
    const game = arena(), obstruction = game.createObstruction({ x: 450, y: 300 }, placement(shape));
    game.obstructions.push(obstruction);
    Object.assign(game.cat, { x: 450 - sign * 100, y: 200, vx: sign * 150, vy: 150 });
    const target = game.target = { x: 450 + sign * 200, y: 500 };
    for (let frame = 0; frame < 60; frame++) {
      game.update(1 / 120);
      assert.equal(game.cat.vx, sign * 150); assert.equal(game.cat.vy, 150);
      assert.ok(gap(game.cat, obstruction) >= -1e-5);
      assert.equal(game.target, target);
    }
  }
});

test('diamond empty corners do not act like its bounding box', () => {
  const game = arena(), obstruction = game.createObstruction({ x: 400, y: 300 }, placement('diamond'));
  game.obstructions.push(obstruction);
  const actor = { x: 446, y: 346, radius: 10 };
  game.moveAroundObstructions(actor, { x: 446, y: 380 });
  assert.deepEqual(actor, { x: 446, y: 346, radius: 10 });
});

test('existing obstructions separate an overlapping Koshi without changing his velocity', () => {
  for (const shape of ['circle', 'diamond']) {
    const game = arena({ ...blank(), events: [placement(shape)] });
    game.update(.01);
    assert.equal(game.cat.vx, 0); assert.equal(game.cat.vy, 0);
    assert.ok(gap(game.cat, game.obstructions[0]) >= -1e-5);
    assert.equal(game.hearts, 3);
  }
});

test('all roaming enemy types are blocked, including charging, sleeping and frightened enemies', () => {
  for (const shape of shapes) for (const type of ['mouse', 'ram', 'bucket', 'ball', 'jackolantern', 'goalie', 'robo-koshi', 'robo-snail', 'robo-unicorn']) {
    const game = arena(), obstruction = game.createObstruction({ x: 400, y: 300 }, placement(shape));
    game.obstructions.push(obstruction);
    const enemy = game.createCustomSpawn({ kind: 'enemy', type, x: .2, y: .4 })[0];
    for (const mode of ['moving', 'sleeping', 'afraid']) {
      enemy.x = 460; enemy.y = 300; enemy.asleep = mode === 'sleeping'; enemy.afraid = mode === 'afraid';
      game.blockEnemyWithObstructions(enemy, { x: 300, y: 300 });
      assert.ok(enemy.x < 400, `${type} ${mode} stays on the incoming side`);
      assert.ok(gap(enemy, obstruction) >= -1e-5);
    }
  }
});

test('real combat motion cannot move any roaming robot through an obstruction', () => {
  for (const shape of ['circle', 'diamond']) for (const type of ['mouse', 'ram', 'bucket', 'ball', 'jackolantern', 'robo-koshi', 'robo-snail', 'robo-unicorn']) {
    const game = arena(), obstruction = game.createObstruction({ x: 400, y: 300 }, placement(shape));
    game.obstructions.push(obstruction);
    const enemy = game.createCustomSpawn({ kind: 'enemy', type, x: .2, y: .5 })[0];
    Object.assign(enemy, { x: 330, y: 300, phase: 0, vx: 180, vy: 0, angle: 0 });
    if (type === 'ram') { enemy.state = 'charging'; enemy.speed = 450; }
    if (type === 'robo-unicorn') {
      enemy.unicornState = 'charge'; enemy.chargeAngle = 0; enemy.mouthOpen = true;
      game.food.push({ x: 600, y: 300, type: 'S', expires: 20, lifetime: 20 });
    }
    game.robots = [enemy];
    for (let frame = 0; frame < 12; frame++) {
      game.combat(1 / 120, game.cat.x, game.cat.y);
      assert.ok(gap(enemy, obstruction) >= -1e-5, `${type} remains outside ${shape}`);
    }
  }
});

test('perimeter enemies reverse at obstructions without leaving their boundary routes', () => {
  for (const shape of shapes) for (const type of ['wheel', 'snake', 'robo-cow']) {
    const game = arena(), bounds = game.bounds();
    const obstruction = game.createObstruction({ x: 450, y: bounds.top }, placement(shape));
    game.obstructions.push(obstruction);
    const enemy = game.createCustomSpawn({ kind: 'enemy', type, x: .2, y: 0 })[0];
    game.robots = [enemy];
    let reversed = false;
    for (let frame = 0; frame < 360; frame++) {
      game.combat(1 / 120, game.cat.x, game.cat.y);
      reversed ||= (type === 'robo-cow' ? enemy.cowDirection : enemy.barrierDirection) === -1;
      assert.ok(enemy.x === bounds.left || enemy.x === bounds.right || enemy.y === bounds.top || enemy.y === bounds.bottom);
      assert.ok(gap(enemy, obstruction) >= -1e-5);
      if (type === 'snake') for (const segment of game.snakeSegments(enemy)) {
        assert.ok(gap({ ...segment, radius: segment.radius + (segment.index ? 5 : 0) }, obstruction) >= -1e-5);
      }
    }
    assert.equal(reversed, true, `${type} must reverse at ${shape}`);
  }
});

test('perimeter obstruction reversals work in both directions, including fear, without double-reversing a step', () => {
  for (const type of ['wheel', 'snake', 'robo-cow']) for (const direction of [-1, 1]) for (const afraid of [false, true]) {
    const game = arena(), bounds = game.bounds(), w = bounds.right - bounds.left;
    game.obstructions.push(game.createObstruction({ x: bounds.left + w / 2, y: bounds.top }, placement()));
    const enemy = game.createCustomSpawn({ kind: 'enemy', type, x: .2, y: 0 })[0];
    enemy.afraid = afraid;
    enemy.distance = w / 2 - direction * 200;
    enemy.cowDirection = enemy.barrierDirection = enemy.fleeDirection = direction;
    game.placeWheel(enemy);
    const old = { x: enemy.x, y: enemy.y, distance: enemy.distance };
    enemy.distance += direction * 190;
    game.placeWheel(enemy);
    game.blockEnemyWithObstructions(enemy, old);
    const activeDirection = () => afraid ? enemy.fleeDirection : type === 'robo-cow' ? enemy.cowDirection : enemy.barrierDirection;
    assert.equal(activeDirection(), -direction, `${type} fear=${afraid}`);
    game.blockEnemyWithObstructions(enemy, old);
    assert.equal(activeDirection(), -direction, 'another collision pass must not cancel the reversal');
    const contact = { x: enemy.x, y: enemy.y, distance: enemy.distance };
    enemy.distance -= direction * 2;
    game.placeWheel(enemy);
    game.blockEnemyWithObstructions(enemy, contact);
    assert.equal(activeDirection(), -direction, 'moving away must not reverse again');
    if (type === 'snake') {
      for (const [index, segment] of game.snakeSegments(enemy).entries()) {
        assert.ok(gap({ ...segment, radius: segment.radius + (index ? 5 : 0) },
          game.obstructions[0]) >= -1e-5);
      }
    } else assert.ok(Math.abs(enemy.distance - contact.distance + direction * 2) < 1e-6);
  }
});

test('perimeter robots and the whole snake body separate from newly overlapping obstructions', () => {
  for (const type of ['wheel', 'snake', 'robo-cow']) {
    const game = arena(), bounds = game.bounds();
    const enemy = game.createCustomSpawn({ kind: 'enemy', type, x: .5, y: 0 })[0];
    const obstruction = game.createObstruction({ x: enemy.x, y: bounds.top }, placement());
    game.obstructions.push(obstruction);
    game.blockEnemyWithObstructions(enemy, { x: enemy.x, y: enemy.y, distance: enemy.distance });
    assert.equal(enemy.y, bounds.top);
    const segments = type === 'snake' ? game.snakeSegments(enemy) : [enemy];
    for (const [index, segment] of segments.entries()) {
      assert.ok(gap({ ...segment, radius: segment.radius + (index ? 5 : 0) }, obstruction) >= -1e-5);
    }
  }
});

test('obstructions do not disable real boundary-brick or bumper collision responses', () => {
  const game = arena();
  game.obstructions.push(game.createObstruction({ x: 400, y: 300 }, placement('diamond')));
  Object.assign(game.cat, { x: 150, y: 180, vx: 0, vy: -200 });
  game.update(1);
  assert.equal(game.cat.vx, 0); assert.equal(game.cat.vy, 0, 'bricks still stop Koshi');
  game.bumpers.push(game.createBumper({ x: 300, y: 400 }, 'bumper-red'));
  Object.assign(game.cat, { x: 240, y: 400, vx: 100, vy: 0 });
  game.update(.3);
  assert.equal(game.cat.vx, -125, 'bumpers still reflect and multiply speed');
});

test('obstruction graphics clip every pattern to its shape and use both chosen colors', () => {
  for (const shape of shapes) for (const pattern of OBSTRUCTION_PATTERNS) {
    const calls = [], stack = [], stops = [];
    const gradient = { addColorStop: (...args) => stops.push(args) };
    const ctx = new Proxy({ fillStyle: '', globalAlpha: 1 }, {
      get(target, name) {
        if (name in target) return target[name];
        if (name === 'save') return () => stack.push({ ...target });
        if (name === 'restore') return () => Object.assign(target, stack.pop());
        if (name === 'createLinearGradient') return () => gradient;
        return (...args) => calls.push({ name, args, color: target.fillStyle, stroke: target.strokeStyle, width: target.lineWidth });
      },
    });
    drawObstruction(ctx, { ...placement(shape), x: 100, y: 100, color: '#123456', patternColor: '#abcdef', pattern });
    assert.ok(calls.some(call => call.name === 'fill' && call.color === '#123456'));
    assert.equal(calls.filter(call => call.name === 'clip').length, 1);
    assert.equal(calls.filter(call => call.name === 'stroke').length, 2);
    assert.ok(calls.some(call => call.name === 'stroke' && call.stroke === gradient && call.width === 12), 'clipped boundary shading adds depth');
    assert.equal(stops[0][1], '#ffffff99');
    assert.equal(stops.at(-1)[1], '#00000099');
    assert.equal(stack.length, 0);
    if (pattern !== 'solid') assert.ok(calls.some(call => ['fill', 'fillRect'].includes(call.name) && call.color === '#abcdef'));
  }
});

test('spiked obstruction rendering draws shared collision triangles in the Spikes Brick colors', () => {
  for (const shape of shapes) {
    const calls = [], gradient = { addColorStop() {} };
    const ctx = new Proxy({}, {
      get(target, name) {
        if (name in target) return target[name];
        if (name === 'createLinearGradient') return () => gradient;
        return (...args) => calls.push({ name, args, fill: target.fillStyle, stroke: target.strokeStyle });
      },
    });
    const obstruction = { ...placement(shape, { rotation: 30 }), x: 100, y: 100, spiked: true };
    drawObstruction(ctx, obstruction);
    const firstFill = calls.findIndex(call => call.name === 'fill');
    const vertices = calls.slice(0, firstFill).filter(call => ['moveTo', 'lineTo'].includes(call.name));
    assert.deepEqual(vertices.map(call => call.args), obstructionSpikes({ ...obstruction, x: 0, y: 0, rotation: 0 }).flat());
    assert.equal(calls[firstFill].fill, '#fff');
    assert.equal(calls.find(call => call.name === 'stroke').stroke, '#aab9c5');
  }
});

test('the editor provides the same 100 unique color presets for both colors in placements, spawners, and obstructor guns', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const makeNode = () => ({
    children: [], style: {}, attributes: {}, listeners: {},
    append(...items) { this.children.push(...items); },
    setAttribute(key, value) { this.attributes[key] = value; },
    addEventListener(name, callback) { this.listeners[name] = callback; },
  });
  const inputs = new Map(), menus = [];
  for (const prefix of ['event', 'brick-spawn', 'brick-hazard']) for (const field of ['color', 'patternColor']) {
    inputs.set(`#${prefix}-${field}`, { value: '#123456', events: [],
      parentElement: { after: node => menus.push(node) },
      dispatchEvent(event) { this.events.push(event.type); },
    });
  }
  const context = vm.createContext({ $: selector => inputs.get(selector), document: { createElement: makeNode },
    Event: class { constructor(type) { this.type = type; } } });
  const start = source.indexOf('const OBSTRUCTION_COLORS =');
  vm.runInContext(source.slice(start, source.indexOf('\n];', start) + 3), context);
  const setup = source.indexOf('function setupObstructionColors(');
  vm.runInContext(source.slice(setup, source.indexOf('\nfunction ', setup + 1)), context);
  context.setupObstructionColors();
  assert.equal(menus.length, 6);
  const colors = menus[0].children[1].children.map(button => button.style.backgroundColor);
  assert.equal(colors.length, 100);
  assert.equal(new Set(colors).size, 100);
  assert.ok(colors.every(color => /^#[0-9a-f]{6}$/.test(color)));
  assert.ok(colors.includes('#000000') && colors.includes('#ffffff'));
  const saturation = color => {
    const rgb = color.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255);
    return Math.max(...rgb) - Math.min(...rgb);
  };
  assert.ok(colors.filter(color => saturation(color) > .6).length >= 25, 'includes bold colors');
  assert.ok(colors.filter(color => saturation(color) > 0 && saturation(color) < .3).length >= 25, 'includes muted colors');
  for (const [index, input] of [...inputs.values()].entries()) {
    const buttons = menus[index].children[1].children;
    assert.deepEqual(buttons.map(button => button.style.backgroundColor), colors);
    assert.ok(buttons.every(button => button.type === 'button' && button.attributes['aria-label'].includes(button.style.backgroundColor)));
    buttons[27].listeners.click();
    assert.equal(input.value, colors[27]);
    assert.deepEqual(input.events, ['input', 'change'], 'uses existing placement and spawner saving behavior');
    input.value = '#012345';
    assert.equal(input.value, '#012345', 'custom colors are not limited to presets');
  }
});

test('TNT signs are centered fixed-size red rectangles with black-on-white text and disappear during destruction', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'brick-visuals.js'), 'utf8');
  const context = vm.createContext({ KoshiGame: require('../src/game.js') });
  vm.runInContext(source, context);
  const visuals = context.KoshiBrickVisuals;
  for (const shape of shapes) for (const width of [1, 96, 600]) {
    const calls = [], stack = [], gradients = [];
    const ctx = new Proxy({ fillStyle: '', globalAlpha: 1 }, {
      get(target, name) {
        if (name in target) return target[name];
        if (name === 'save') return () => stack.push({ ...target });
        if (name === 'restore') return () => Object.assign(target, stack.pop());
        if (name === 'createLinearGradient') return () => {
          const gradient = { stops: [], addColorStop(offset, color) { this.stops.push([offset, color]); } };
          gradients.push(gradient); return gradient;
        };
        return (...args) => calls.push({ name, args, color: target.fillStyle, stroke: target.strokeStyle, width: target.lineWidth, font: target.font,
          shadow: target.shadowColor, blur: target.shadowBlur, offsetY: target.shadowOffsetY });
      },
    });
    const obstruction = { ...placement(shape, { width, height: shape.includes('rectangle') ? 50 : width, destructible: true }), x: 123, y: 234 };
    visuals.drawObstruction(ctx, obstruction);
    assert.deepEqual(calls.find(call => call.name === 'translate').args, [123, 234]);
    const face = calls.find(call => call.name === 'fillRect' && call.color === gradients[1]);
    assert.deepEqual(face.args, [-18, -13, 36, 26]);
    assert.deepEqual(gradients[1].stops, [[0, '#fff'], [.45, '#f8fafc'], [1, '#b8c1cb']]);
    assert.equal(face.shadow, '#0009'); assert.equal(face.blur, 3); assert.equal(face.offsetY, 2);
    const border = calls.find(call => call.name === 'strokeRect');
    assert.deepEqual(border.args, [-18, -13, 36, 26]);
    assert.equal(border.stroke, gradients[2]); assert.equal(border.width, 3);
    assert.deepEqual(gradients[2].stops, [[0, '#ff8880'], [.35, '#e53632'], [1, '#891e25']]);
    assert.ok(calls.some(call => call.name === 'stroke' && call.stroke === '#ffffffb3'), 'raised top and left edges');
    const text = calls.find(call => call.name === 'fillText');
    assert.deepEqual(text.args, ['TNT', 0, 1, 30]);
    assert.equal(text.color, '#000'); assert.equal(text.font, 'bold 16px sans-serif');
    assert.ok(!calls.some(call => call.name === 'drawImage'));
    assert.equal(stack.length, 0);
    calls.length = 0;
    visuals.drawObstructionDestruction(ctx, { ...obstruction, age: .35, duration: 1.2 });
    assert.ok(calls.some(call => call.name === 'rect'), 'crumbling shape fragments');
    for (const color of ['#92979b', '#ef5633', '#ffb543']) {
      assert.ok(calls.some(call => call.name === 'fill' && call.color === color), color);
    }
    assert.ok(!calls.some(call => call.name === 'fillText'), 'the sign disappears with the destroyed obstruction');
    assert.equal(stack.length, 0);
    assert.equal(ctx.globalAlpha, 1);
  }
});

test('editor marker bounds and hit regions follow upright obstruction icons', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const start = source.indexOf('      const appearance = previewGame.campaignEventAppearance(event);');
  const end = source.indexOf('      marker.obstructionHitTest =', start);
  assert.ok(start >= 0 && end > start);
  const node = () => ({
    children: [], attributes: {}, style: {}, classList: { add() {} },
    append(...children) { this.children.push(...children); },
    setAttribute(name, value) { this.attributes[name] = value; },
    getContext() { return { scale() {} }; },
  });
  for (const portrait of [false, true]) for (const attribute of ['destructible', 'keydoor']) {
    const previewGame = new Game(() => .5, { customLevel: blank(), portrait, editorPreview: true });
    const event = placement('rectangle', { width: 1, height: 1, rotation: 35, [attribute]: true });
    const marker = node();
    const context = vm.createContext({ previewGame, event, marker, label: node(), obstructionGeometry,
      obstructionVertices, obstructionSpikes, drawObstruction() {},
      document: { createElement: node, createElementNS: node } });
    vm.runInContext(source.slice(start, end), context);
    const [image, , svg] = marker.children;
    assert.ok(image.width >= 40);
    assert.ok(image.height >= (attribute === 'keydoor' ? 40 : 30));
    const group = svg.children[0], hit = group.children.at(-1);
    const angle = previewGame.campaignEventAppearance(event).rotation;
    assert.match(group.attributes.transform, new RegExp(`rotate\\(${angle}\\)$`));
    assert.equal(hit.attributes.transform, `rotate(${-angle})`);
    assert.equal(hit.attributes.d, attribute === 'keydoor'
      ? 'M-16 -18 L16 -18 L16 18 L-16 18 Z' : 'M-18 -13 L18 -13 L18 13 L-18 13 Z');
  }
});

function editorFixture() {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const nodes = new Map(), $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { value: '', checked: false, parentElement: {}, dataset: {}, querySelector: () => null,
      replaceChildren() {}, prepend() {}, setAttribute() {} });
    return nodes.get(selector);
  };
  const context = vm.createContext({ $, OBJECTS, Game, obstructionGeometry, snapWheel, brickRegions, brickEditRegions, COOLDOWNS,
    OBSTRUCTION_SIZES, obstructionPresetGeometry,
    level: blank(), selectedEvents: new Set(), selectedBricks: new Set(), placing: false, touched: new Set(), MIXED: '',
    common: values => values.every(value => value === values[0]) ? values[0] : '',
    mixedOption: input => { input.value = ''; },
    document: { createElement: () => ({}) }, selectedList: () => [...context.selectedEvents],
    readOnly: () => false, validateDraft: validateCustomLevel, markChanged() {}, setSelection() {},
    syncPalettes() {}, message() {}, plural: (count, word) => `${count} ${word}s`,
  });
  vm.runInContext(source.slice(source.indexOf('function typeOptions('), source.indexOf('function description(')), context);
  vm.runInContext(source.slice(source.indexOf('function readEvent('), source.indexOf('function setSelection(')), context);
  vm.runInContext(source.slice(source.indexOf('function applyToSelected('), source.indexOf('function applyEventChanges(')), context);
  return { $, context, source };
}

test('editor edits keydoor counts and mutually exclusive attributes for placements and spawners', () => {
  const { $, context, source } = editorFixture();
  context.level.events = [placement('circle', { destructible: true }), placement('diamond', { keydoor: true, keysRequired: 3 })];
  context.selectedEvents = new Set([0, 1]);
  context.populateObstructionFields('event', context.level.events);
  assert.equal($('#event-keydoor').indeterminate, true);
  assert.equal($('#event-keydoor-keys').value, 3);
  $('#event-keydoor').checked = true; $('#event-destructible').checked = false;
  context.touched.add('#event-keydoor'); context.touched.add('#event-destructible');
  context.applyToSelected();
  assert.ok(context.level.events.every(event => event.keydoor && !event.destructible));
  $('#event-keydoor-keys').value = '5'; context.touched.clear(); context.touched.add('#event-keydoor-keys');
  context.applyToSelected();
  assert.ok(context.level.events.every(event => event.keysRequired === 5));
  $('#event-keydoor').checked = false; $('#event-destructible').checked = true;
  context.touched.clear(); context.touched.add('#event-keydoor'); context.touched.add('#event-destructible');
  context.applyToSelected();
  assert.ok(context.level.events.every(event => event.destructible && !event.keydoor && !Object.hasOwn(event, 'keysRequired')));

  const { CONTACT_SURFACES } = require('../src/game.js');
  Object.assign(context, { CONTACT_SURFACES, immutableBrick: kind => ['cinder', 'goal'].includes(kind),
    regionKey: region => `${region.edge}:${region.start}:${region.end}`, attempt: action => action(), renderBoard() {} });
  context.level = blank();
  context.previewGame = new Game(() => .5, { customLevel: context.level, editorPreview: true });
  const brick = context.previewGame.bricks[context.previewGame.perimeter[0]];
  context.selectedBricks = new Set([context.regionKey(brick.region)]);
  vm.runInContext(source.slice(source.indexOf('function brickEntry('), source.indexOf('function combineBricks(')), context);
  $('#brick-spawn-item').value = 'object:obstruction-circle';
  $('#brick-spawn-color').value = '#654321'; $('#brick-spawn-pattern').value = 'solid';
  $('#brick-spawn-patternColor').value = '#badfed'; $('#brick-spawn-destructible').checked = true;
  context.saveBrick({ target: { id: 'brick-spawn-item' } });
  context.previewGame = new Game(() => .5, { customLevel: context.level, editorPreview: true });
  $('#brick-spawn-keydoor').checked = true; $('#brick-spawn-keydoor-keys').value = '4';
  context.saveBrick({ target: { id: 'brick-spawn-keydoor' } });
  assert.equal(context.level.brickTypes[0].spawner.keysRequired, 4);
  assert.equal(context.level.brickTypes[0].spawner.destructible, false);
  context.previewGame = new Game(() => .5, { customLevel: context.level, editorPreview: true });
  context.saveBrick({ target: { id: 'brick-spawn-destructible' } });
  assert.equal(context.level.brickTypes[0].spawner.keydoor, false);
  assert.ok(!Object.hasOwn(context.level.brickTypes[0].spawner, 'keysRequired'));

  context.previewGame = new Game(() => .5, { customLevel: context.level, editorPreview: true });
  $('#brick-spawn-score-trigger').value = 'soccer'; $('#brick-spawn-score-target').value = '2';
  context.saveBrick({ target: { id: 'brick-spawn-score-trigger' } });
  assert.deepEqual(context.level.brickTypes[0].spawner.scoreTrigger, { type: 'soccer', amount: 2 });
  assert.equal(context.level.brickTypes[0].spawner.destructible, false);
});

test('editor batch target edits preserve each Trigger Obstruction type and leave keydoors alone', () => {
  const { $, context } = editorFixture();
  context.level.events = [
    placement('circle', { scoreTrigger: { type: 'food', amount: 2 } }),
    placement('diamond', { scoreTrigger: { type: 'enemy', amount: 3 } }),
    placement('oval', { keydoor: true, keysRequired: 3 }),
  ];
  context.selectedEvents = new Set([0, 1, 2]);
  context.populateObstructionFields('event', context.level.events);
  assert.equal($('#event-score-trigger').value, '');
  assert.equal($('#event-score-target').placeholder, 'Mixed');
  $('#event-score-target').value = '5'; context.touched.add('#event-score-target');
  context.applyToSelected();
  assert.deepEqual(context.level.events.map(event => event.scoreTrigger), [
    { type: 'food', amount: 5 }, { type: 'enemy', amount: 5 }, undefined,
  ]);
  assert.equal(context.level.events[2].keysRequired, 3);
  $('#event-score-trigger').value = 'soccer';
  context.touched.clear(); context.touched.add('#event-score-trigger');
  context.applyToSelected();
  assert.ok(context.level.events.every(event => event.scoreTrigger.type === 'soccer' && !event.keydoor && event.keysRequired === undefined));
});

test('obstruction shapes retain fixed defaults after custom edits in either inspector', () => {
  const { $, context } = editorFixture();
  for (const prefix of ['event', 'brick-spawn']) for (const shape of shapes) {
    const type = `obstruction-${shape}`, defaults = obstructionGeometry({ type });
    context.populateObstructionFields(prefix, [placement(shape, { width: 321, height: shape.includes('rectangle') ? 57 : 321 })]);
    assert.equal($(`#${prefix}-width`).value, 321);
    assert.equal($(`#${prefix}-width`).placeholder, String(defaults.width));
    assert.equal($(`#${prefix}-height`).placeholder, String(defaults.height));
    context.resetObstructionSize(prefix);
    assert.equal($(`#${prefix}-width`).value, '');
    assert.equal($(`#${prefix}-height`).value, '');
    assert.deepEqual(obstructionGeometry({ type }), defaults);
  }
});

test('editor normalizes equivalent quarter-turn inputs for new and edited obstructions', () => {
  const { $, context } = editorFixture();
  $('#event-type').value = 'obstruction-rectangle';
  $('#brick-spawn-item').value = 'object:obstruction-rectangle';
  for (const prefix of ['event', 'brick-spawn']) {
    for (const [input, expected] of [['360', undefined], ['450', 90], ['-90', 270]]) {
      $(`#${prefix}-rotation`).value = input;
      assert.equal(context.readObstructionFields(prefix).rotation, expected);
    }
  }
  context.level.events = [placement('rectangle')];
  context.selectedEvents = new Set([0]);
  context.touched.add('#event-rotation');
  for (const [input, expected] of [['360', 0], ['450', 90], ['-90', 270]]) {
    $('#event-rotation').value = input;
    context.applyToSelected();
    assert.equal(context.level.events[0].rotation, expected);
  }
});

test('all eight resize handles anchor edges and corners; only circles retain equal dimensions', () => {
  const { context, source } = editorFixture();
  vm.runInContext(source.slice(source.indexOf('function resizedObstruction('), source.indexOf('function startGesture(')), context);
  const bounds = { left: 0, right: 960, top: 0, bottom: 600 };
  for (const shape of ['rectangle', 'circle', 'diamond']) {
    const origin = placement(shape, { x: .5, y: .5, width: 200, height: 200, destructible: true });
    for (const handle of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) {
      const west = handle.includes('w'), east = handle.includes('e'), north = handle.includes('n'), south = handle.includes('s');
      const next = context.resizedObstruction(origin, handle, west ? -60 : 60, north ? -40 : 40, bounds);
      const square = shape === 'circle';
      const size = west || east ? 260 : 240;
      assert.equal(next.width, square ? size : west || east ? 260 : 200);
      assert.equal(next.height, square ? size : north || south ? 240 : 200);
      if (west || east) {
        const sign = west ? 1 : -1;
        assert.ok(Math.abs(next.x * 960 + sign * next.width / 2 - (origin.x * 960 + sign * 100)) < 1e-8);
      } else assert.equal(next.x, origin.x);
      if (north || south) {
        const sign = north ? 1 : -1;
        assert.ok(Math.abs(next.y * 600 + sign * next.height / 2 - (origin.y * 600 + sign * 100)) < 1e-8);
      } else assert.equal(next.y, origin.y);
      assert.equal(next.destructible, true);
      assert.equal(origin.width, 200, 'never mutate gesture origin');
      validateCustomLevel({ ...blank(), events: [next] });
    }
    const tiny = context.resizedObstruction(origin, 'se', -10000, -10000, bounds);
    assert.equal(tiny.width, 1); assert.equal(tiny.height, 1);
    const huge = context.resizedObstruction(origin, 'nw', -20000, -20000, bounds);
    assert.equal(huge.width, 10000); assert.equal(huge.height, 10000);
    assert.equal(huge.x, 0); assert.equal(huge.y, 0);
  }
});

test('resize gestures commit validated dimensions, cancel without altering the draft, and cannot start read-only', () => {
  const { context, source } = editorFixture();
  const listeners = new Map(), original = placement('rectangle');
  let changed = 0, locked = false;
  Object.assign(context, {
    level: { ...blank(), events: [original] }, gesture: null,
    readOnly: () => locked, isAdditive: () => false,
    board: { addEventListener: (type, callback) => listeners.set(type, callback),
      setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {} },
    pointerPosition: event => ({ x: event.clientX / 960, y: event.clientY / 600 }),
    previewGame: { bounds: () => ({ left: 0, right: 960, top: 0, bottom: 600 }) },
    renderBoard() {}, render() {}, focusMarker() {},
    markChanged: () => changed++, attempt: action => action(),
  });
  vm.runInContext(source.slice(source.indexOf('function sourcePlacementBounds('), source.indexOf('function boxBounds(')), context);
  vm.runInContext(source.slice(source.indexOf("board.addEventListener('pointermove'"), source.indexOf("board.addEventListener('keydown'")), context);
  const start = () => context.startGesture({ pointerId: 1, clientX: 200, clientY: 200 }, { type: 'resize', index: 0, handle: 'e' });
  const move = () => listeners.get('pointermove')({ pointerId: 1, clientX: 280, clientY: 200 });
  start(); move();
  assert.equal(context.level.events[0].width, 272);
  listeners.get('pointercancel')({});
  assert.deepEqual({ ...context.level.events[0] }, original);
  assert.equal(changed, 0);
  start(); move(); listeners.get('pointerup')({ pointerId: 1 });
  assert.equal(context.level.events[0].width, 272);
  assert.equal(context.level.events[0].height, 48);
  assert.equal(changed, 1);
  assert.equal(context.gesture, null);
  locked = true; start();
  assert.equal(context.gesture, null);
});

test('axis-aligned obstruction resizing snaps every frame corner across handles, grid sizes and orientations', () => {
  const { $, context, source } = editorFixture();
  let spacing = 18, dimensions;
  $('#playable-area').clientLeft = $('#playable-area').clientTop = 1;
  $('#playable-area').getBoundingClientRect = () => dimensions;
  context.getComputedStyle = () => ({ backgroundSize: `${spacing}px ${spacing}px` });
  vm.runInContext(source.slice(source.indexOf('function placementGrid('), source.indexOf('function startGesture(')), context);
  const corners = obstruction => {
    const bounds = context.sourcePlacementBounds(), geometry = obstructionGeometry(obstruction);
    const angle = (obstruction.rotation ?? 0) * Math.PI / 180;
    return [-1, 1].flatMap(x => [-1, 1].map(y => {
      const localX = x * geometry.width / 2, localY = y * geometry.height / 2;
      return context.previewGame.campaignEventCoordinates(
        obstruction.x + (localX * Math.cos(angle) - localY * Math.sin(angle)) / (bounds.right - bounds.left),
        obstruction.y + (localX * Math.sin(angle) + localY * Math.cos(angle)) / (bounds.bottom - bounds.top));
    }));
  };
  const assertOnGrid = obstruction => {
    for (const corner of corners(obstruction)) {
      for (const [axis, length] of [['x', dimensions.width], ['y', dimensions.height]]) {
        const index = (corner[axis] * length - 1 - spacing / 2) / spacing;
        assert.ok(Math.abs(index - Math.round(index)) < 1e-8, `${obstruction.type} ${axis} corner is on the grid`);
      }
    }
  };
  for (const portrait of [false, true]) {
    context.previewGame = new Game(() => .5, { customLevel: blank(), portrait });
    const b = context.previewGame.bounds(), bounds = context.sourcePlacementBounds();
    dimensions = { width: (b.right - b.left) * .75, height: (b.bottom - b.top) * .75 };
    for (spacing of [4.5, 9, 18, 36, 72, 144]) {
      for (const shape of ['rectangle', 'diamond', 'circle']) for (const rotation of [0, 90, 180, 270, 360, -90, 450]) {
        const origin = placement(shape, { x: .38, y: .44, width: 137, height: shape === 'circle' ? 137 : 83, rotation });
        for (const handle of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) {
          const dx = handle.includes('w') ? -31 : 31, dy = handle.includes('n') ? -23 : 23;
          $('#discretize-xy').checked = false;
          const raw = context.resizedObstruction(origin, handle, dx, dy, bounds);
          $('#discretize-xy').checked = true;
          $('#centerlines').checked = true;
          const next = context.resizedObstruction(origin, handle, dx, dy, bounds);
          assertOnGrid(next);
          assert.ok(next.width >= spacing / .75 - 1e-8 && next.height >= spacing / .75 - 1e-8);
          if (shape === 'circle') assert.equal(next.width, next.height, 'circles keep a square frame');
          else {
            const rawCorners = corners(raw), nextCorners = corners(next);
            for (const [axis, length] of [['x', dimensions.width], ['y', dimensions.height]]) {
              const indices = rawCorners.map(corner => Math.round((corner[axis] * length - 1 - spacing / 2) / spacing));
              if (new Set(indices).size > 1) {
                nextCorners.forEach((corner, index) => {
                  assert.ok(Math.abs((corner[axis] * length - 1 - spacing / 2) / spacing - indices[index]) < 1e-8,
                    'each non-collapsing frame edge uses its nearest grid point');
                });
              }
            }
          }
          assert.equal(origin.width, 137, 'gesture origins are never mutated');
          if (rotation >= 0 && rotation <= 350) validateCustomLevel({ ...blank(), events: [next] });
        }
      }
    }
    for (const rotation of [45, -45, 89.9, 135]) {
      const origin = placement('rectangle', { rotation });
      $('#discretize-xy').checked = false;
      const unsnapped = context.resizedObstruction(origin, 'se', 31, 23, bounds);
      $('#discretize-xy').checked = true;
      assert.deepEqual(context.resizedObstruction(origin, 'se', 31, 23, bounds), unsnapped);
    }
    const edge = placement('rectangle', { x: 0, y: 1, width: 200, height: 200 });
    const snapped = context.snapObstructionFrame(edge, bounds);
    assertOnGrid(snapped);
    assert.ok(snapped.x >= 0 && snapped.x <= 1 && snapped.y >= 0 && snapped.y <= 1);
    assert.ok(corners(snapped).some(corner => corner.x < 0 || corner.y < 0 || corner.x > 1 || corner.y > 1),
      'frame corners may extend into the boundary bricks without shrinking the obstruction to the playable area');
  }
});

test('quarter-turned resize handles keep the opposite frame edge anchored when shrinking to one cell', () => {
  const { $, context, source } = editorFixture();
  let dimensions;
  Object.assign($('#playable-area'), { clientLeft: 1, clientTop: 1, getBoundingClientRect: () => dimensions });
  context.getComputedStyle = () => ({ backgroundSize: '18px 18px' });
  vm.runInContext(source.slice(source.indexOf('function placementGrid('), source.indexOf('function startGesture(')), context);
  $('#discretize-xy').checked = true;
  const directions = ['n', 'e', 's', 'w'];
  for (const portrait of [false, true]) {
    context.previewGame = new Game(() => .5, { customLevel: blank(), portrait });
    const b = context.previewGame.bounds(), bounds = context.sourcePlacementBounds();
    dimensions = { width: b.right - b.left, height: b.bottom - b.top };
    for (const rotation of [0, 90, 180, 270, 360, -90, 450]) for (const handle of directions) {
      const origin = context.snapObstructionFrame(placement('rectangle', {
        x: .5, y: .5, width: 90, height: 72, rotation,
      }), bounds);
      const angle = rotation * Math.PI / 180;
      const localX = handle === 'e' ? -1000 : handle === 'w' ? 1000 : 0;
      const localY = handle === 's' ? -1000 : handle === 'n' ? 1000 : 0;
      const next = context.resizedObstruction(origin, handle,
        localX * Math.cos(angle) - localY * Math.sin(angle),
        localX * Math.sin(angle) + localY * Math.cos(angle), bounds);
      const turns = ((rotation / 90) % 4 + 4) % 4;
      const worldHandle = directions[(directions.indexOf(handle) + turns) % 4];
      const axis = ['e', 'w'].includes(worldHandle) ? 'x' : 'y';
      const span = axis === 'x' ? bounds.right - bounds.left : bounds.bottom - bounds.top;
      const size = frame => axis === 'x'
        ? turns % 2 ? frame.height : frame.width : turns % 2 ? frame.width : frame.height;
      const opposite = ['n', 'w'].includes(worldHandle) ? 1 : -1;
      assert.ok(Math.abs((next[axis] * span + opposite * size(next) / 2)
        - (origin[axis] * span + opposite * size(origin) / 2)) < 1e-8,
      `${portrait ? 'portrait' : 'landscape'} ${rotation} ${handle} anchors the opposite edge`);
    }
  }
});

test('Discretize snaps quarter-turned obstruction frames, chooses the closest square for circles, and keeps diagonal sizes', () => {
  const { $, context, source } = editorFixture();
  const game = new Game(() => .5, { customLevel: blank() }), b = game.bounds();
  const bounds = { left: 0, right: b.right - b.left, top: 0, bottom: b.bottom - b.top };
  context.previewGame = game;
  context.activeCategory = 'object';
  context.getComputedStyle = () => ({ backgroundSize: '18px 18px' });
  Object.assign($('#playable-area'), { clientLeft: 1, clientTop: 1,
    getBoundingClientRect: () => ({ width: bounds.right, height: bounds.bottom }) });
  Object.assign(context, {
    pausePreview() {}, renderBoard() {},
    allowsBoundaryPlacement,
    spawnTemplates: () => [{ spawnKey: 'test-spawner', event: placement('diamond', { width: 127, height: 81 }) }],
    updateSpawnTemplateDraft: (key, spawn, draft) => { draft.snappedSpawn = spawn; },
    validateDraft: candidate => { validateCustomLevel(candidate); return candidate; },
  });
  vm.runInContext(source.slice(source.indexOf('function selectedPlacementTargets('), source.indexOf('function relativeTimelineLayout(')), context);
  vm.runInContext(source.slice(source.indexOf('function placementGrid('), source.indexOf('function startGesture(')), context);
  $('#discretize-xy').checked = true;
  const circleCenter = context.placementPosition(.4, .4);
  const events = [
    placement('rectangle', { x: .23, y: .31, width: 127, height: 81 }),
    placement('rectangle', { x: .23, y: .31, width: 127, height: 81, rotation: 45 }),
    placement('circle', { ...circleCenter, width: 21.6, height: 21.6 }),
    ...[90, 180, 270].map(rotation =>
      placement('rectangle', { x: .23, y: .31, width: 127, height: 81, rotation })),
  ];
  context.level = { ...blank(), events };
  context.selectedEvents = new Set(events.map((_, index) => index));
  context.selectedBricks = new Set(['test-spawner']);
  const before = JSON.stringify(context.level);
  $('#discretize-xy').checked = false;
  context.transformSelection('discretize');
  assert.equal(JSON.stringify(context.level), before);
  $('#discretize-xy').checked = true;
  context.transformSelection('discretize');
  const gridCoordinate = (value, length) => (value * length - 10) / 18;
  for (const frame of [context.level.events[0], ...context.level.events.slice(2), context.level.snappedSpawn]) {
    const geometry = obstructionGeometry(frame);
    const swapped = Math.abs((frame.rotation ?? 0) % 180) === 90;
    for (const [axis, size, length] of [['x', swapped ? geometry.height : geometry.width, bounds.right],
      ['y', swapped ? geometry.width : geometry.height, bounds.bottom]]) {
      for (const sign of [-1, 1]) {
        const index = gridCoordinate(frame[axis] + sign * size / (2 * length), length);
        assert.ok(Math.abs(index - Math.round(index)) < 1e-10);
      }
    }
  }
  assert.equal(context.level.events[1].width, events[1].width);
  assert.equal(context.level.events[1].height, events[1].height);
  assert.equal(context.level.events[1].rotation, 45);
  assert.equal(context.level.events[1].x, context.placementPosition(events[1].x, events[1].y).x);
  assert.equal(context.level.events[2].width, 36, 'a circle centered on a grid point fits closest in a two-cell square, not a one-cell square');
  assert.equal(context.level.events[2].height, 36);
});

test('editor placement and multiselection preserve independent obstruction texture fields', () => {
  const { $, context } = editorFixture();
  $('#event-kind').value = 'object'; $('#event-type').value = 'obstruction-diamond';
  $('#event-time').value = '0'; $('#event-x').value = '50'; $('#event-y').value = '50';
  $('#event-location').value = 'fixed'; $('#event-formation').value = 'single';
  $('#event-color').value = '#123456'; $('#event-patternColor').value = '#abcdef'; $('#event-pattern').value = 'stripes';
  $('#event-spiked').checked = true;
  context.typeOptions('obstruction-diamond');
  assert.equal($('#event-obstruction').hidden, false);
  const event = context.readEvent();
  assert.equal(event.color, '#123456'); assert.equal(event.pattern, 'stripes');
  assert.equal(event.spiked, true);
  context.level.events = [event, placement('circle', { color: '#fedcba', pattern: 'polka-dots' })];
  context.selectedEvents = new Set([0, 1]);
  context.populateEventForm();
  assert.match($('#event-color').title, /Mixed/);
  assert.equal($('#event-obstruction').disabled, false);
  assert.equal($('#event-spiked').indeterminate, true);
  $('#event-pattern').value = 'checkered'; context.touched.add('#event-pattern');
  context.applyToSelected();
  assert.ok(context.level.events.every(event => event.pattern === 'checkered'));
  assert.deepEqual(Array.from(context.level.events, event => event.color), ['#123456', '#fedcba']);
  assert.deepEqual(Array.from(context.level.events, event => event.spiked), [true, undefined]);
  context.touched.clear(); context.touched.add('#event-spiked'); $('#event-spiked').checked = true;
  context.applyToSelected();
  assert.ok(context.level.events.every(event => event.spiked === true));
  $('#event-spiked').checked = false;
  context.applyToSelected();
  assert.ok(context.level.events.every(event => event.spiked === false));
  context.touched.clear();
  context.touched.add('#event-type'); $('#event-type').value = 'bumper-green';
  context.applyToSelected();
  assert.ok(context.level.events.every(event => !Object.hasOwn(event, 'color') && !Object.hasOwn(event, 'pattern')));
  assert.ok(context.level.events.every(event => !Object.hasOwn(event, 'spiked')));
});

test('editor obstruction spawners retain appearance when other brick attributes change', () => {
  const { $, context, source } = editorFixture();
  const { CONTACT_SURFACES } = require('../src/game.js');
  Object.assign(context, { CONTACT_SURFACES, immutableBrick: kind => ['cinder', 'goal'].includes(kind),
    regionKey: region => `${region.edge}:${region.start}:${region.end}`, attempt: action => action(), renderBoard() {} });
  context.previewGame = new Game(() => .5, { customLevel: blank(), editorPreview: true });
  const brick = context.previewGame.bricks[context.previewGame.perimeter[0]];
  context.selectedBricks = new Set([context.regionKey(brick.region)]);
  vm.runInContext(source.slice(source.indexOf('function brickEntry('), source.indexOf('function combineBricks(')), context);
  $('#brick-spawn-item').value = 'object:obstruction-circle';
  $('#brick-spawn-color').value = '#654321'; $('#brick-spawn-pattern').value = 'checkered';
  $('#brick-spawn-patternColor').value = '#badfed';
  $('#brick-spawn-spiked').checked = true;
  context.saveBrick({ target: { id: 'brick-spawn-item' } });
  const spawn = context.level.brickTypes[0].spawner;
  assert.equal(spawn.color, '#654321'); assert.equal(spawn.pattern, 'checkered');
  assert.equal(spawn.spiked, true);
  context.previewGame = new Game(() => .5, { customLevel: context.level, editorPreview: true });
  $('#brick-kind').value = 'slow';
  context.saveBrick({ target: { id: 'brick-kind' } });
  assert.equal(context.level.brickTypes[0].spawner.patternColor, '#badfed');
  assert.equal(context.level.brickTypes[0].spawner.spiked, true);
  $('#brick-spawn-spiked').checked = false;
  context.saveBrick({ target: { id: 'brick-spawn-spiked' } });
  assert.equal(context.level.brickTypes[0].spawner.spiked, false);
  $('#brick-spawn-width').value = '123.5';
  context.saveBrick({ target: { id: 'brick-spawn-width' } });
  assert.equal(context.level.brickTypes[0].spawner.width, 123.5);
  assert.equal(context.level.brickTypes[0].spawner.height, 123.5);
  context.previewGame = new Game(() => .5, { customLevel: context.level, editorPreview: true });
  $('#brick-spawn-destructible').checked = true;
  context.saveBrick({ target: { id: 'brick-spawn-destructible' } });
  assert.equal(context.level.brickTypes[0].spawner.destructible, true);
  context.previewGame = new Game(() => .5, { customLevel: context.level, editorPreview: true });
  $('#brick-spawn-width').value = '';
  context.saveBrick({ target: { id: 'brick-spawn-width' } });
  assert.equal(context.level.brickTypes[0].spawner.width, undefined);
  assert.equal(context.level.brickTypes[0].spawner.height, undefined);
  assert.equal(context.level.brickTypes[0].spawner.destructible, true);
  context.previewGame = new Game(() => .5, { customLevel: context.level, editorPreview: true });
  $('#brick-spawn-width').value = '192';
  context.saveBrick({ target: { id: 'brick-spawn-width' } });
  assert.equal(context.level.brickTypes[0].spawner.width, 192);
  assert.equal(context.level.brickTypes[0].spawner.height, 192);
  assert.equal(obstructionGeometry(context.level.brickTypes[0].spawner).width, 192);
});

test('mixed obstruction edits resize only touched dimensions, preserve destructibility and clear defaults', () => {
  const { $, context } = editorFixture();
  context.level.events = [placement('rectangle', { width: 200, height: 50, destructible: true }),
    placement('circle', { width: 100, height: 100 })];
  context.selectedEvents = new Set([0, 1]); context.populateEventForm();
  assert.equal($('#event-destructible').indeterminate, true);
  $('#event-width').value = '75.5'; context.touched.add('#event-width');
  context.applyToSelected();
  assert.equal(context.level.events[0].width, 75.5);
  assert.equal(context.level.events[0].height, 50);
  assert.equal(context.level.events[0].destructible, true);
  assert.equal(context.level.events[1].width, 75.5);
  assert.equal(context.level.events[1].height, 75.5);
  assert.equal(context.level.events[1].destructible, undefined);
  context.touched.clear(); context.touched.add('#event-destructible'); $('#event-destructible').checked = false;
  context.applyToSelected();
  assert.ok(context.level.events.every(event => event.destructible === false));
  context.touched.clear(); context.touched.add('#event-width'); $('#event-width').value = '';
  context.applyToSelected();
  assert.ok(context.level.events.every(event => event.width === undefined));
  assert.equal(context.level.events[0].height, 50);
  assert.equal(context.level.events[1].height, undefined);
});
