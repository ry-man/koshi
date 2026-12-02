const test = require('node:test');
const assert = require('node:assert/strict');
const { Game, SPEED, brickEditRegions, brickRegions, brickSpikes, validateCustomLevel } = require('../src/game.js');

const blank = () => ({ version: 1, id: 'Contact bricks', duration: 120, goal: 1000, heartCost: null, brickSet: 1, events: [] });
function setup(attribute, options = {}, targetId = 0) {
  const base = new Game(() => .99, options);
  const region = brickEditRegions(base.bricks).get(targetId);
  const level = { ...blank(), brickTypes: [{ ...region, kind: 'fast', [attribute]: true }] };
  const game = new Game(() => .99, { ...options, customLevel: level });
  game.start();
  return game;
}
const aim = (game, brick) => game.steer(brick.id, brick.x + brick.w / 2, brick.y + brick.h / 2);
function approach(game, brick, tangent = 0) {
  const edge = brickRegions(game.bricks, game.width, game.height).get(brick.id).edge;
  const normal = { top: [0, 1], bottom: [0, -1], left: [1, 0], right: [-1, 0] }[edge];
  const [nx, ny] = normal;
  const x = nx ? (nx > 0 ? brick.x + brick.w : brick.x) : brick.x + brick.w / 2;
  const y = ny ? (ny > 0 ? brick.y + brick.h : brick.y) : brick.y + brick.h / 2;
  game.cat.x = x + nx * (game.cat.radius + 10);
  game.cat.y = y + ny * (game.cat.radius + 10);
  const inward = Math.sqrt(SPEED ** 2 - tangent ** 2);
  game.cat.vx = -nx * inward - ny * tangent;
  game.cat.vy = -ny * inward + nx * tangent;
  return { nx, ny, inward };
}

test('Slimed and Springs validate, round-trip and replace overlapping contact attributes', () => {
  for (const attribute of ['slimed', 'springs']) {
    const game = setup(attribute);
    const level = validateCustomLevel(JSON.parse(JSON.stringify(game.customLevel)));
    assert.equal(level.brickTypes[0][attribute], true);
    for (const options of [{}, { portrait: true, scale: .31 }]) {
      const restored = new Game(() => .99, { ...options, customLevel: level });
      assert.deepEqual(restored.bricks.filter(b => b[attribute]).map(b => b.id), [0]);
    }
    for (const value of [null, 1, 'true', [], {}]) {
      assert.throws(() => validateCustomLevel({ ...level, brickTypes: [{ ...level.brickTypes[0], [attribute]: value }] }), TypeError);
    }
    const entry = level.brickTypes[0], other = attribute === 'slimed' ? 'springs' : 'slimed';
    assert.throws(() => validateCustomLevel({ ...level, brickTypes: [{ ...entry, [other]: true }] }), /cannot be both/);
    const swapped = new Game(() => .99, { customLevel: {
      ...level, brickTypes: [entry, { ...entry, [attribute]: false, [other]: true }, { edge: entry.edge, start: entry.start, end: entry.end, kind: 'slow' }],
    } });
    assert.equal(swapped.bricks[0][other], true);
    assert.equal(swapped.bricks[0][attribute], false);
    const implicit = new Game(() => .99, { customLevel: {
      ...level, brickTypes: [entry, { edge: entry.edge, start: entry.start, end: entry.end, kind: 'fast', [other]: true }],
    } });
    assert.equal(implicit.bricks[0][attribute], false);
    assert.equal(implicit.bricks[0][other], true);
  }
});

test('all slime colors hold for their exact duration, preserve activation state, pause, and release without launching', () => {
  for (const options of [{}, { portrait: true, scale: .31 }]) {
    for (const [color, duration] of [['blue', 5], ['green', 3], ['red', 1]]) {
    const game = setup('slimed', options, 4), brick = game.bricks[4];
    brick.slimeColor = color;
    approach(game, brick);
    game.update(.1);
    assert.equal(game.cat.vx, 0);
    assert.equal(game.cat.vy, 0);
    assert.ok(Math.abs(game.stuckUntil - (duration + 10 / SPEED)) < 1e-8);
    assert.equal(game.stuckColor, color);
    const position = { ...game.cat }, bricks = JSON.stringify(game.bricks);
    assert.equal(aim(game, game.bricks[5]), false);
    assert.equal(JSON.stringify(game.bricks), bricks);
    game.pause(); game.update(10);
    assert.ok(Math.abs(game.elapsed - .1) < 1e-8);
    assert.equal(game.releasedAt, null);
    game.resume();
    game.update(game.stuckUntil - game.elapsed - .001);
    assert.equal(aim(game, game.bricks[5]), false);
    const deadline = game.stuckUntil;
    game.update(.001);
    assert.equal(game.stuckUntil, 0);
    assert.equal(game.releasedAt, deadline);
    assert.deepEqual(game.cat, position);
    assert.equal(aim(game, game.bricks[5]), true);
    game.update(.05);
    assert.notDeepEqual(game.cat, position);
    game.reset();
    assert.equal(game.stuckUntil, 0);
    assert.equal(game.releasedAt, null);
    }
  }
});

test('slime colors validate, round-trip independently of cooldown kind, and legacy slime defaults to green', () => {
  for (const color of ['blue', 'green', 'red']) {
    const game = setup('slimed');
    const entry = { ...game.customLevel.brickTypes[0], slimeColor: color };
    const level = validateCustomLevel(JSON.parse(JSON.stringify({ ...game.customLevel, brickTypes: [entry] })));
    assert.equal(level.brickTypes[0].slimeColor, color);
    for (const kind of ['slow', 'normal', 'fast']) {
      const restored = new Game(() => .99, { customLevel: { ...level, brickTypes: [{ ...entry, kind }] } });
      assert.equal(restored.bricks[0].slimeColor, color);
    }
    for (const invalid of ['purple', '', null, 3, {}, [], ['green']]) {
      assert.throws(() => validateCustomLevel({ ...level, brickTypes: [{ ...entry, slimeColor: invalid }] }), TypeError);
    }
  }
  const game = setup('slimed', {}, 4), brick = game.bricks[4];
  approach(game, brick);
  game.update(.1);
  assert.ok(Math.abs(game.stuckUntil - (3 + 10 / SPEED)) < 1e-8);
});

test('springs reflect oblique velocity on all four sides in both layouts without consuming cooldowns', () => {
  for (const options of [{}, { portrait: true, scale: .31 }]) {
    const base = new Game(() => .99, options);
    for (const edge of ['top', 'bottom', 'left', 'right']) {
      const edgeIds = [...brickRegions(base.bricks, base.width, base.height)].filter(([, region]) => region.edge === edge).map(([id]) => id);
      const id = edgeIds[Math.floor(edgeIds.length / 2)];
      const game = setup('springs', options, id), brick = game.bricks[id];
      brick.readyAt = 50;
      const { nx, ny, inward } = approach(game, brick, 100);
      game.update(.1);
      assert.ok(Math.abs(game.cat.vx - (nx * inward - ny * 100)) < 1e-7);
      assert.ok(Math.abs(game.cat.vy - (ny * inward + nx * 100)) < 1e-7);
      assert.ok(Math.abs(Math.hypot(game.cat.vx, game.cat.vy) - SPEED) < 1e-7);
      assert.equal(brick.readyAt, 50);
      assert.notEqual(brick.hitAt, null);
      assert.equal(game.stuckUntil, 0);
      assert.equal(game.target, null);
      const hitAt = brick.hitAt;
      game.pause(); game.update(5);
      assert.equal(brick.hitAt, hitAt);
      assert.ok(Math.abs(game.elapsed - .1) < 1e-8);
      game.reset();
      assert.equal(game.bricks[id].hitAt, null);
      assert.equal(game.bricks[id].hitNormal, null);
      assert.equal(game.bricks[id].hitPoint, null);
    }
  }
});

test('spring rounded corners reflect about the corner normal', () => {
  const game = setup('springs'), brick = game.bricks[0];
  game.brickParts = () => [brick];
  const n = Math.SQRT1_2;
  game.cat.x = brick.x - n * (game.cat.radius + 10);
  game.cat.y = brick.y + brick.h + n * (game.cat.radius + 10);
  game.cat.vx = n * SPEED; game.cat.vy = -n * SPEED;
  game.update(.05);
  assert.ok(Math.abs(game.cat.vx + n * SPEED) < 1e-7);
  assert.ok(Math.abs(game.cat.vy - n * SPEED) < 1e-7);
});

test('trajectory predicts one oblique trampoline bounce on each side without changing game state', () => {
  for (const options of [{}, { portrait: true, scale: .31 }]) {
    const base = new Game(() => .99, options);
    for (const edge of ['top', 'bottom', 'left', 'right']) {
      const ids = [...brickRegions(base.bricks, base.width, base.height)].filter(([, region]) => region.edge === edge).map(([id]) => id);
      const game = setup('springs', options, ids[Math.floor(ids.length / 2)]);
      const brick = game.bricks[ids[Math.floor(ids.length / 2)]];
      const { nx, ny, inward } = approach(game, brick, 100);
      game.target = { x: brick.x + brick.w / 2, y: brick.y + brick.h / 2 };
      brick.readyAt = 50;
      const snapshot = structuredClone({ cat: game.cat, bricks: game.bricks, target: game.target, elapsed: game.elapsed });
      const points = game.trajectory();
      assert.equal(points.length, 3, 'incoming segment plus only one reflected segment');
      assert.deepEqual(points[0], [game.cat.x, game.cat.y]);
      assert.deepEqual({ cat: game.cat, bricks: game.bricks, target: game.target, elapsed: game.elapsed }, snapshot);
      const dx = points[2][0] - points[1][0], dy = points[2][1] - points[1][1];
      const length = Math.hypot(dx, dy);
      assert.ok(length > 10);
      assert.ok(Math.abs(dx / length - (nx * inward - ny * 100) / SPEED) < 1e-7);
      assert.ok(Math.abs(dy / length - (ny * inward + nx * 100) / SPEED) < 1e-7);
      game.update(.1);
      assert.ok(Math.abs(game.cat.vx / SPEED - dx / length) < 1e-7);
      assert.ok(Math.abs(game.cat.vy / SPEED - dy / length) < 1e-7);
      game.cat.x = points[2][0]; game.cat.y = points[2][1];
      assert.ok(game.brickParts().some(part => game.touchingPart(part)), 'preview stops at the next wall');
    }
  }
});

test('trajectory ends at a second trampoline and does not trace an infinite bounce loop', () => {
  const game = setup('springs');
  for (const brick of game.bricks) brick.springs = true;
  const right = [...brickRegions(game.bricks, game.width, game.height)].filter(([, region]) => region.edge === 'right').map(([id]) => id);
  const brick = game.bricks[right[Math.floor(right.length / 2)]];
  approach(game, brick);
  game.target = { x: brick.x + brick.w / 2, y: brick.y + brick.h / 2 };
  const points = game.trajectory();
  assert.equal(points.length, 3);
  assert.ok(points[2][0] < points[1][0]);
  assert.equal(points[2][1], points[1][1]);
  game.cat.x = points[2][0]; game.cat.y = points[2][1];
  assert.ok(game.brickParts().some(part => part.id !== brick.id && game.touchingPart(part)));
  game.cat.vx = 0; game.cat.vy = 0; game.target = null;
  assert.deepEqual(game.trajectory(), [], 'no prediction at rest');
});

test('trajectory reflects from the connecting gap of larger starting trampolines in both layouts', () => {
  for (const options of [{}, { portrait: true, scale: .31 }]) {
    const base = setup('springs', options, 4);
    const game = new Game(() => .99, { ...options, customLevel: {
      ...base.customLevel, brickGroups: [{ owner: 4, members: [4, 6] }],
    } });
    game.start();
    const brick = game.bricks[4];
    const bridge = game.brickParts().find(part => part.id === 4 && part.afterId !== undefined);
    assert.ok(bridge);
    const { nx, ny } = approach(game, brick);
    if (nx) game.cat.y = bridge.y + bridge.h / 2;
    else game.cat.x = bridge.x + bridge.w / 2;
    const points = game.trajectory();
    assert.equal(points.length, 3);
    assert.ok((points[2][0] - points[1][0]) * nx + (points[2][1] - points[1][1]) * ny > 0);
    game.update(.05);
    assert.ok(game.cat.vx * nx + game.cat.vy * ny > 0, 'real movement reflects from the same gap');
  }
});

test('trajectory uses rounded corner reflection even on Toggle-disabled trampolines and respects intervening spikes', () => {
  const game = setup('springs'), brick = game.bricks[0];
  game.brickParts = () => [brick];
  const n = Math.SQRT1_2;
  game.cat.x = brick.x - n * (game.cat.radius + 10);
  game.cat.y = brick.y + brick.h + n * (game.cat.radius + 10);
  game.cat.vx = n * SPEED; game.cat.vy = -n * SPEED;
  const points = game.trajectory();
  assert.equal(points.length, 3);
  const dx = points[2][0] - points[1][0], dy = points[2][1] - points[1][1];
  assert.ok(dx < 0 && dy > 0);
  assert.ok(Math.abs(dx + dy) < 1e-7);
  brick.toggle = 2; brick.toggleRemaining = 2;
  assert.deepEqual(game.trajectory(), points, 'Toggle state does not change spring reflection');
  brick.toggleRemaining = 0;
  assert.equal(game.trajectory().length, 3);
  game.bricks[1].spikes = true;
  game.spikeParts = () => [{ id: 1, triangle: [
    [game.cat.x + 2, game.cat.y - 2], [game.cat.x + 8, game.cat.y - 2], [game.cat.x + 2, game.cat.y - 8],
  ] }];
  game.cat.radius = 1;
  assert.equal(game.trajectory().length, 2, 'intervening spikes stop the route before a bounce');
});

test('repeated spring bounces preserve motion and allow mid-flight steering', () => {
  for (const options of [{}, { portrait: true, scale: .31 }, { portrait: true, scale: .65 }]) {
    const game = setup('springs', options);
    for (const brick of game.bricks) brick.springs = true;
    game.cat.vx = Math.cos(.37) * SPEED;
    game.cat.vy = Math.sin(.37) * SPEED;
    for (let i = 0; i < 300; i++) {
      game.update(.05);
      assert.equal(game.state, 'playing');
      assert.ok(Math.abs(Math.hypot(game.cat.vx, game.cat.vy) - SPEED) < 1e-7);
    }
    assert.ok(game.bricks.some(brick => brick.hitAt !== null));
    const target = game.bricks.find(brick => aim(game, brick));
    assert.ok(target, 'a bounce does not lock steering');
    assert.deepEqual(game.target, { x: target.x + target.w / 2, y: target.y + target.h / 2 });
  }
});

test('contact effects cover merged connecting gaps without consuming Crumbler uses', () => {
  for (const options of [{}, { portrait: true, scale: .31 }]) {
    for (const attribute of ['slimed', 'springs']) {
      const game = setup(attribute, options), owner = game.bricks[0];
      owner.warped = 15; owner.crumbler = 3; owner.usesLeft = 3;
      assert.equal(aim(game, owner), true);
      const deadline = owner.readyAt;
      const bridge = game.brickParts().find(part => part.id === owner.id && part.sourceId === undefined);
      const normal = options.portrait ? [0, 1] : [-1, 0];
      const [nx, ny] = normal;
      game.cat.x = (nx ? bridge.x : bridge.x + bridge.w / 2) + nx * (game.cat.radius + 10);
      game.cat.y = (ny ? bridge.y + bridge.h : bridge.y + bridge.h / 2) + ny * (game.cat.radius + 10);
      game.cat.vx = -nx * SPEED; game.cat.vy = -ny * SPEED;
      game.update(.05);
      if (attribute === 'slimed') assert.ok(game.stuckUntil > game.elapsed);
      else {
        assert.ok(Math.abs(game.cat.vx - nx * SPEED) < 1e-7);
        assert.ok(Math.abs(game.cat.vy - ny * SPEED) < 1e-7);
      }
      assert.equal(owner.usesLeft, 2);
      assert.equal(owner.readyAt, deadline);
      assert.equal(game.bricks.filter(b => b.absorbedBy === 0).length, 1);
    }
  }
});

test('merged groups keep owner contact attributes after the old warp duration and when exhausted', () => {
  for (const attribute of ['slimed', 'springs']) {
    const game = setup(attribute), owner = game.bricks[0], neighbor = game.bricks[2];
    owner.warped = .2;
    neighbor[attribute === 'slimed' ? 'springs' : 'slimed'] = true;
    assert.equal(aim(game, owner), true);
    assert.equal(neighbor.absorbedBy, 0);
    owner.usesLeft = 0;
    approach(game, neighbor);
    game.update(.1);
    if (attribute === 'slimed') assert.ok(game.stuckUntil > game.elapsed);
    else assert.notEqual(owner.hitAt, null);
    assert.equal(neighbor.absorbedBy, 0);
    owner.usesLeft = null;
    game.update(.2);
    assert.equal(neighbor.absorbedBy, 0);
    assert.equal(neighbor[attribute === 'slimed' ? 'springs' : 'slimed'], true);
  }
});

test('spikes validate, round-trip, and replace either other surface without losing other attributes', () => {
  for (const other of ['slimed', 'springs']) {
    const game = setup('spikes');
    const entry = game.customLevel.brickTypes[0];
    for (const value of [null, 1, 'true', [], {}]) {
      assert.throws(() => validateCustomLevel({ ...blank(), brickTypes: [{ ...entry, spikes: value }] }), TypeError);
    }
    assert.throws(() => validateCustomLevel({ ...blank(), brickTypes: [{ ...entry, [other]: true }] }), /cannot combine/);
    for (const options of [{}, { portrait: true, scale: .31 }]) {
      for (const [first, second] of [['spikes', other], [other, 'spikes']]) {
        const level = validateCustomLevel(JSON.parse(JSON.stringify({
          ...blank(), brickTypes: [
            { ...entry, spikes: false, [first]: true, crumbler: 3, warped: 5 },
            { edge: entry.edge, start: entry.start, end: entry.end, kind: 'slow', [second]: true },
          ],
        })));
        const restored = new Game(() => .99, { ...options, customLevel: level });
        const brick = restored.bricks[0];
        assert.equal(brick[first], false);
        assert.equal(brick[second], true);
        assert.equal(brick.crumbler, 3);
        assert.equal(brick.warped, 5);
        assert.equal(brick.kind, 'slow');
      }
    }
  }
});

function approachSpike(game, triangle) {
  const [a, tip, b] = triangle;
  const dx = tip[0] - (a[0] + b[0]) / 2, dy = tip[1] - (a[1] + b[1]) / 2;
  const length = Math.hypot(dx, dy), nx = dx / length, ny = dy / length;
  game.cat.x = tip[0] + nx * (game.cat.radius + 10);
  game.cat.y = tip[1] + ny * (game.cat.radius + 10);
  game.cat.vx = -nx * SPEED; game.cat.vy = -ny * SPEED;
}

test('white spike geometry and collision agree on every edge in both layouts', () => {
  for (const options of [{}, { portrait: true, scale: .31 }]) {
    const base = new Game(() => .99, options);
    for (const edge of ['top', 'bottom', 'left', 'right']) {
      // Mid-edge bricks keep the approach lanes clear of the sealed wall-junction seams.
      const regions = [...brickRegions(base.bricks, base.width, base.height)].filter(([, region]) => region.edge === edge);
      const id = regions[Math.floor(regions.length / 2)][0];
      const game = setup('spikes', options, id), brick = game.bricks[id];
      const geometry = brickSpikes([brick], game.width, game.height);
      assert.ok(geometry.triangles.length >= 3);
      assert.equal(geometry.path.match(/M/g).length, geometry.triangles.length);
      assert.ok(!/NaN|Infinity/.test(geometry.path));
      const triangle = geometry.triangles[Math.floor(geometry.triangles.length / 2)];
      const [a, tip, b] = triangle;
      const depth = Math.hypot(tip[0] - (a[0] + b[0]) / 2, tip[1] - (a[1] + b[1]) / 2);
      assert.ok(depth > 0 && depth <= 14 + 1e-8);
      for (const triangle of geometry.triangles) {
        for (const [x, y] of triangle) {
          assert.ok(x >= brick.x - 1e-6 && x <= brick.x + brick.w + 1e-6);
          assert.ok(y >= brick.y - 1e-6 && y <= brick.y + brick.h + 1e-6);
        }
        const [, spikeTip] = triangle;
        const face = { top: brick.y + brick.h, bottom: brick.y, left: brick.x + brick.w, right: brick.x }[edge];
        assert.ok(Math.abs(spikeTip[['top', 'bottom'].includes(edge) ? 1 : 0] - face) < 1e-6);
      }
      const body = game.brickParts().find(part => part.id === id).collisionBody;
      assert.ok(body);
      assert.ok(Math.abs((['top', 'bottom'].includes(edge) ? body.h : body.w) + depth
        - (['top', 'bottom'].includes(edge) ? brick.h : brick.w)) < 1e-6);
      for (const key of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(geometry.body[key] - brick[key]) < 1e-6,
        'body artwork uses the full footprint coordinate system');
      assert.ok(Math.hypot(tip[0] - game.width / 2, tip[1] - game.height / 2)
        < Math.hypot((a[0] + b[0]) / 2 - game.width / 2, (a[1] + b[1]) / 2 - game.height / 2));
      brick.readyAt = 50;
      brick.usesLeft = 0;
      game.weapon = { type: 'gold', expires: 100 };
      approachSpike(game, triangle);
      game.update(.05);
      assert.equal(game.hearts, 2, 'weapons do not protect from spikes');
      assert.equal(game.cat.vx, 0);
      assert.equal(game.cat.vy, 0);
      assert.ok(Math.abs(Math.hypot(game.cat.x - tip[0], game.cat.y - tip[1]) - game.cat.radius) < 1e-7);
      assert.equal(brick.readyAt, 50);
      assert.equal(brick.usesLeft, 0);
      assert.equal(game.stuckUntil, 0);
      game.update(1);
      assert.equal(game.hearts, 2, 'stationary contact must not drain hearts');
      game.pause(); game.update(10);
      assert.equal(game.hearts, 2);
      game.resume();
      const other = game.bricks.find(candidate => candidate.id !== id && aim(game, candidate));
      assert.ok(other, 'Koshi can steer away from the spike tip');
      game.update(.1);
      assert.equal(game.spikeTouching.size, 0);
      approachSpike(game, triangle); game.update(.05);
      assert.equal(game.hearts, 1);
      game.cat.x = game.width / 2; game.cat.y = game.height / 2;
      game.update(1);
      approachSpike(game, triangle); game.update(.05);
      assert.equal(game.hearts, 0);
      assert.equal(game.state, 'lost');
      game.reset();
      assert.equal(game.hearts, 3);
      assert.equal(game.spikeTouching.size, 0);
    }
  }
});

test('Koshi can travel along the normal brick boundary past spike tips on all four edges', () => {
  for (const options of [{}, { portrait: true, scale: .31 }]) {
    const base = new Game(() => .99, options);
    for (const edge of ['top', 'bottom', 'left', 'right']) {
      const candidates = [...brickRegions(base.bricks, base.width, base.height)].filter(([, region]) => region.edge === edge);
      const id = candidates[Math.floor(candidates.length / 2)][0];
      const game = setup('spikes', options, id), brick = game.bricks[id];
      const normal = { top: [0, 1], bottom: [0, -1], left: [1, 0], right: [-1, 0] }[edge];
      const horizontal = normal[0] === 0;
      game.cat.x = horizontal ? brick.x + brick.w * .25 : (normal[0] > 0 ? brick.x + brick.w : brick.x) + normal[0] * game.cat.radius;
      game.cat.y = horizontal ? (normal[1] > 0 ? brick.y + brick.h : brick.y) + normal[1] * game.cat.radius : brick.y + brick.h * .25;
      game.cat.vx = horizontal ? SPEED : 0;
      game.cat.vy = horizontal ? 0 : SPEED;
      const start = horizontal ? game.cat.x : game.cat.y;
      game.update(.04);
      assert.ok(Math.abs((horizontal ? game.cat.x : game.cat.y) - start - SPEED * .04) < 1e-6,
        `${options.portrait ? 'portrait' : 'desktop'} ${edge} boundary blocked`);
      assert.equal(game.hearts, 3, 'tangential movement should not hit a protruding spike');
      assert.equal(horizontal ? game.cat.vx : game.cat.vy, SPEED);
    }
  }
});

test('spike sides stop oblique motion before the brick body and blocked launches consume nothing', () => {
  const game = setup('spikes'), brick = game.bricks[0];
  const triangle = brickSpikes([brick], game.width, game.height).triangles[2];
  // Isolate this side from neighboring tips in the dense spike row.
  game.spikeParts = () => [{ id: brick.id, triangle }];
  const [a, b] = triangle;
  const ex = b[0] - a[0], ey = b[1] - a[1], length = Math.hypot(ex, ey);
  const nx = ey / length, ny = -ex / length;
  const x = a[0] + ex * .9, y = a[1] + ey * .9;
  game.cat.x = x + nx * (game.cat.radius + 10);
  game.cat.y = y + ny * (game.cat.radius + 10);
  game.cat.vx = -nx * SPEED; game.cat.vy = -ny * SPEED;
  game.update(.05);
  assert.equal(game.hearts, 2);
  assert.ok(Math.abs((game.cat.x - x) * nx + (game.cat.y - y) * ny - game.cat.radius) < 1e-7);
  const before = JSON.stringify(game.bricks);
  assert.equal(aim(game, brick), false);
  assert.equal(JSON.stringify(game.bricks), before);
});

test('warped spike groups cover connecting gaps and retain absorbed surfaces', () => {
  for (const options of [{}, { portrait: true, scale: .31 }]) {
    const game = setup('spikes', options), owner = game.bricks[0], neighbor = game.bricks[2];
    owner.warped = 1;
    owner.crumbler = 3; owner.usesLeft = 3;
    neighbor.slimed = true;
    assert.equal(aim(game, owner), true);
    assert.equal(neighbor.absorbedBy, owner.id);
    const parts = game.brickParts().filter(part => part.id === owner.id);
    const bridge = parts.find(part => part.sourceId === undefined);
    const triangles = brickSpikes(parts, game.width, game.height).triangles;
    for (const triangle of triangles) {
      const [baseStart, tip, baseEnd] = triangle;
      assert.ok(Math.abs(Math.hypot(baseEnd[0] - baseStart[0], baseEnd[1] - baseStart[1]) - 16) < 1e-6,
        'merged spikes have a uniform base width');
      const baseCenter = [(baseStart[0] + baseEnd[0]) / 2, (baseStart[1] + baseEnd[1]) / 2];
      assert.ok(Math.abs(Math.hypot(tip[0] - baseCenter[0], tip[1] - baseCenter[1]) - 14) < 1e-6,
        'merged spikes have a uniform depth');
      for (const [x, y] of triangle) assert.ok(parts.some(part => x >= part.x - 1e-6 && x <= part.x + part.w + 1e-6
        && y >= part.y - 1e-6 && y <= part.y + part.h + 1e-6), 'merged spikes stay within the original footprint');
    }
    for (const part of parts) {
      assert.ok(part.collisionBody.w <= part.w && part.collisionBody.h <= part.h);
    }
    const bridgeSpike = triangles.find(([, tip]) => options.portrait
      ? tip[0] >= bridge.x && tip[0] <= bridge.x + bridge.w
      : tip[1] >= bridge.y && tip[1] <= bridge.y + bridge.h);
    assert.ok(bridgeSpike);
    approachSpike(game, bridgeSpike);
    const readyAt = owner.readyAt;
    game.update(.05);
    assert.equal(game.hearts, 2);
    assert.equal(owner.usesLeft, 2);
    assert.equal(owner.readyAt, readyAt);
    assert.equal(game.stuckUntil, 0);
    game.cat.x = game.width / 2; game.cat.y = game.height / 2;
    game.update(1);
    assert.equal(neighbor.absorbedBy, owner.id);
    assert.equal(neighbor.slimed, true);
    assert.ok(!neighbor.spikes);
  }
});
