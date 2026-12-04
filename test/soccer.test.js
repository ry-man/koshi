const test = require('node:test');
const assert = require('node:assert/strict');
const { Game, LEVELS, SOCCER_FRICTION, OBJECTS, validateCustomLevel, brickRegions, goalTiles, levelObjective } = require('../src/game.js');
const { spawnSymbol, spawnColor, drawSoccerBall, drawMittBall, drawSoccerLightning, drawYarnUnravel } = require('../src/brick-visuals.js');
const { Tutorial, LESSONS } = require('../src/learning.js');

const blank = () => ({ version: 1, id: 'Soccer test', duration: 60, goal: 1000, heartCost: null, brickSet: 1, events: [] });
function arena(options = {}, level = blank()) {
  const game = new Game(() => .5, { ...options, customLevel: level });
  game.start(); game.cat.x = 150; game.cat.y = 150;
  return game;
}
function ball(game, x = game.width / 2, y = game.height / 2) {
  const item = game.createSoccerBall({ x, y });
  game.soccerBalls.push(item); return item;
}
function roll(game, seconds) {
  for (let t = 0; t < seconds - 1e-9; t += 1 / 120) {
    game.updateSoccerBalls(Math.min(1 / 120, seconds - t), game.cat.x, game.cat.y,
      new Map(game.robots.map(enemy => [enemy, { x: enemy.x, y: enemy.y }])));
  }
}
function edgeBrick(game, edge) {
  const regions = brickRegions(game.bricks, game.width, game.height);
  return game.bricks.filter(b => regions.get(b.id).edge === edge)
    .sort((a, b) => Math.hypot(a.x + a.w / 2 - game.width / 2, a.y + a.h / 2 - game.height / 2)
      - Math.hypot(b.x + b.w / 2 - game.width / 2, b.y + b.h / 2 - game.height / 2))[0];
}

function scoreAt(game, edge, team) {
  const target = edgeBrick(game, edge);
  target.kind = 'goal'; target.goalTeam = team;
  const [nx, ny] = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] }[edge];
  const item = ball(game, target.x + target.w / 2 - nx * 100, target.y + target.h / 2 - ny * 100);
  item.vx = nx * 400; item.vy = ny * 400;
  roll(game, .4);
}

test('a mitt catches a swept soccer ball, then throws from brick contact without steering', () => {
  const game = arena();
  game.collectItem({ type: 'chisel' });
  game.collectItem({ type: 'mitt-blue' });
  game.weapon = { type: 'wood', uses: 2, expires: Infinity };
  const caught = game.createSoccerBall({ x: 230, y: 150 }, 'soccer-ball-container', 'battery');
  caught.vx = -300;
  game.soccerBalls.push(caught);
  roll(game, .2);
  assert.equal(game.mittBall, caught);
  assert.equal(game.soccerBalls.length, 0);
  assert.equal(game.glassBreaks.length, 0);
  assert.equal(game.chisel, false);
  assert.equal(game.throwMittBall(500, 300), false, 'midair clicks cannot throw');

  const home = edgeBrick(game, 'left'), goal = edgeBrick(game, 'right');
  goal.kind = 'goal';
  game.cat.x = home.x + home.w + game.cat.radius;
  game.cat.y = home.y + home.h / 2;
  const target = { x: goal.x, y: goal.y + goal.h / 2 };
  const catBefore = { ...game.cat };
  assert.equal(game.throwMittBall(target.x, target.y), true);
  assert.deepEqual(game.cat, catBefore);
  assert.equal(game.moves, 0);
  assert.equal(goal.readyAt, 0);
  assert.equal(game.weapon.uses, 2);
  assert.equal(caught.containsItem, 'battery');
  assert.equal(game.equippedItem, 'mitt-green');
  roll(game, 2);
  assert.equal(game.goals, 1, 'the thrown ball can score using normal physics');
  assert.equal(game.mittBall, null, 'the ball does not immediately recatch at launch');
});

test('mitt colors count down only on throws and the spent red mitt falls and expires', () => {
  const game = arena();
  const home = edgeBrick(game, 'top');
  game.cat.x = home.x + home.w / 2;
  game.cat.y = home.y + home.h + game.cat.radius;
  game.collectItem({ type: 'mitt-blue' });
  for (const next of ['mitt-green', 'mitt-red', null]) {
    const caught = ball(game, game.cat.x, game.cat.y + 30);
    roll(game, .01);
    assert.equal(game.mittBall, caught, 'an overlapping stationary ball is caught');
    assert.equal(game.throwMittBall(game.cat.x, game.cat.y), false, 'a zero-length aim does not spend the throw');
    assert.equal(game.throwMittBall(game.cat.x + 100, game.cat.y + 200), true);
    assert.equal(game.equippedItem, next);
    assert.ok(Math.abs(caught.vy / caught.vx - 2) < 1e-9);
    game.soccerBalls.length = 0;
  }
  assert.deepEqual(game.mittDrops.map(drop => drop.type), ['mitt-red']);
  game.update(.5);
  assert.equal(game.mittDrops.length, 1);
  game.update(.7);
  assert.equal(game.mittDrops.length, 0);
});

test('caught normal and jumbo balls ease from contact to the mitt at full size in under a second', () => {
  for (const type of ['soccer-ball', 'soccer-ball-jumbo']) {
    const game = arena();
    game.collectItem({ type: 'mitt-red' });
    const caught = game.createSoccerBall({ x: game.cat.x + 25, y: game.cat.y }, type);
    game.soccerBalls.push(caught);
    game.update(.01);
    assert.equal(game.mittBall, caught);
    const pocket = { x: 100, y: 120 };
    const samples = [];
    for (const age of [0, .04, .16, .95]) {
      const positions = [], radii = [];
      const ctx = new Proxy({
        createRadialGradient: () => ({ addColorStop() {} }),
        translate: (x, y) => positions.push([x, y]),
        arc: (x, y, radius) => radii.push(radius),
        scale: () => assert.fail('the held ball should not be scaled'),
      }, { get: (target, key) => target[key] ?? (() => {}) });
      drawMittBall(ctx, caught, pocket, caught.mittCaughtAt + age);
      assert.deepEqual(radii, [OBJECTS[type].radius]);
      samples.push(positions[0]);
    }
    assert.deepEqual(samples[0], [caught.x, caught.y]);
    assert.deepEqual(samples.at(-1), [pocket.x, pocket.y]);
    const speeds = [(samples[0][0] - samples[1][0]) / .04, (samples[1][0] - samples[2][0]) / .12];
    assert.ok(speeds[0] > 0 && speeds[1] > speeds[0], 'the ball accelerates smoothly from the contact position');
  }
});

test('a full mitt preserves a live fuse and releases its ball when replaced', () => {
  const game = arena();
  game.collectItem({ type: 'mitt-green' });
  const explosive = game.createSoccerBall({ x: game.cat.x + 25, y: game.cat.y }, 'soccer-ball-red');
  game.soccerBalls.push(explosive);
  game.update(.25);
  const spare = ball(game, game.cat.x - 25, game.cat.y);
  game.update(.25);
  assert.equal(game.mittBall, explosive);
  assert.deepEqual(game.soccerBalls, [spare]);
  assert.ok(Math.abs(explosive.fuse - 4.5) < 1e-9);
  game.collectItem({ type: 'smiley-cookie' });
  assert.equal(game.mittBall, explosive);
  game.collectItem({ type: 'paint-wide-red' });
  assert.equal(game.mittBall, null);
  assert.equal(game.equippedItem, 'paint-wide-red');
  assert.ok(game.soccerBalls.includes(explosive));
  assert.equal(explosive.vx, 0);
});

test('Container Balls spawn with their contents and use ordinary jumbo kick physics when unarmed', () => {
  const type = 'soccer-ball-container';
  const game = arena({}, { ...blank(), events: [{ time: 0, kind: 'object', type, containsItem: 'battery', x: .5, y: .5 }] });
  game.update(.01);
  const [container] = game.soccerBalls;
  assert.equal(container.containsItem, 'battery');
  assert.equal(container.radius, 32);
  const ordinary = game.createSoccerBall(container, 'soccer-ball-jumbo');
  const kick = ball => {
    game.soccerBalls = [ball];
    game.cat.x = ball.x - 40;
    game.cat.y = ball.y;
    game.updateSoccerBalls(.2, ball.x - 90, ball.y, new Map());
    return [ball.x, ball.vx];
  };
  assert.deepEqual(kick(container), kick(ordinary));
  assert.ok(container.vx > 0);
  assert.equal(game.items.length, 0);
  const brick = game.bricks[0];
  brick.spawner = { kind: 'object', type, containsItem: 'silver', x: .2, y: .2 };
  game.spawnFromBrick(brick);
  assert.equal(game.soccerBalls.at(-1).containsItem, 'silver');
  assert.equal(game.itemCases.length, 0);
});

test('armed contact shatters a moving Container Ball once and releases the normal pickup at impact', () => {
  for (const [weapon, content] of [['wood', 'treasure-chest'], ['rope-dart-silver', 'gold']]) {
    const game = arena();
    game.weapon = { type: weapon, uses: 1, expires: Infinity };
    const container = game.createSoccerBall({ x: 250, y: 150 }, 'soccer-ball-container', content);
    container.vx = -300;
    game.soccerBalls.push(container);
    game.updateSoccerBalls(.5, game.cat.x, game.cat.y, new Map());
    game.updateSoccerBalls(.5, game.cat.x, game.cat.y, new Map());
    assert.equal(game.soccerBalls.length, 0);
    assert.equal(game.weapon.uses, 1);
    assert.equal(game.glassBreaks.length, 1);
    const [item] = content === 'gold' ? game.weapons : game.items;
    assert.equal(item.type, content);
    assert.ok(Math.abs(item.x - (game.cat.x + game.cat.radius + container.radius)) < 1e-8);
    assert.equal(item.y, game.cat.y);
    if (content === 'treasure-chest') assert.equal(item.keysRequired, 1);
  }
});

test('colliding Replicant Balls swap sizes simultaneously and remain Replicant Balls', () => {
  for (const reverseOrder of [false, true]) {
    const game = arena();
    const small = game.createSoccerBall({ x: 350, y: 300 }, 'soccer-ball-replicant');
    const large = game.createSoccerBall({ x: 420, y: 300 }, 'soccer-ball-replicant-jumbo');
    small.vx = 350;
    game.soccerBalls = reverseOrder ? [large, small] : [small, large];
    roll(game, .3);
    assert.deepEqual([small.type, small.radius], ['soccer-ball-replicant-jumbo', 32]);
    assert.deepEqual([large.type, large.radius], ['soccer-ball-replicant', 16]);
    assert.ok(small.x < large.x);
    assert.ok(small.vx < 0 && large.vx > 0, 'copying does not swap the collision velocities');
  }
});

test('Replicant collision crossfades the two textures at a shared eased radius', t => {
  const game = arena();
  const replica = game.createSoccerBall({ x: 350, y: 300 }, 'soccer-ball-replicant');
  const jumbo = game.createSoccerBall({ x: 420, y: 300 }, 'soccer-ball-jumbo');
  replica.vx = 350;
  game.soccerBalls = [replica, jumbo];
  game.update(.1);
  assert.equal(replica.radius, 32, 'collision radius changes immediately');
  const { startedAt } = replica.replicantTransition;
  const originalPath = globalThis.Path2D;
  globalThis.Path2D = class {};
  t.after(() => {
    if (originalPath === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = originalPath;
  });
  const faces = [], stack = [];
  const ctx = new Proxy({
    globalAlpha: 1,
    save() { stack.push(this.globalAlpha); },
    restore() { this.globalAlpha = stack.pop(); },
    arc(_x, _y, radius) { faces.push([radius, this.globalAlpha]); },
    createRadialGradient: () => ({ addColorStop() {} }),
  }, { get: (target, key) => target[key] ?? (() => {}) });
  for (const [age, expected] of [[0, [[16, 1]]], [.175, [[24, .5], [24, .5]]], [.4, [[32, 1]]]]) {
    faces.length = 0;
    drawSoccerBall(ctx, replica, undefined, startedAt + age);
    assert.deepEqual(faces.map(pair => pair.map(value => +value.toFixed(5))), expected);
    assert.equal(ctx.globalAlpha, 1);
  }
});

test('a Replicant Ball copies an explosive ball’s remaining fuse whether it hits or is hit', () => {
  for (const replicantMoves of [false, true]) {
    const game = arena();
    const copy = game.createSoccerBall({ x: 350, y: 300 }, 'soccer-ball-replicant-jumbo');
    const bomb = game.createSoccerBall({ x: 420, y: 300 }, 'soccer-ball-red');
    bomb.fuse = .8;
    if (replicantMoves) copy.vx = 350;
    else bomb.vx = -350;
    game.soccerBalls = [copy, bomb];
    roll(game, .3);
    assert.equal(copy.type, bomb.type);
    assert.equal(copy.radius, bomb.radius);
    assert.ok(Math.abs(copy.fuse - .5) < 1e-8);
    assert.ok(Math.abs(copy.fuse - bomb.fuse) < 1e-8);
    roll(game, .49);
    assert.equal(game.turretEffects.length, 0);
    roll(game, .02);
    assert.equal(game.turretEffects.length, 2);
  }
});

test('Replicant Balls copy the contents of Container Balls and the pre-impact state of worn yarn', () => {
  const game = arena();
  const copy = game.createSoccerBall({ x: 350, y: 300 }, 'soccer-ball-replicant');
  const glass = game.createSoccerBall({ x: 420, y: 300 }, 'soccer-ball-container', 'key');
  copy.vx = 350;
  game.soccerBalls = [copy, glass];
  roll(game, .25);
  assert.deepEqual([copy.type, copy.radius, copy.containsItem], [glass.type, glass.radius, 'key']);
  game.weapon = { type: 'wood', uses: 1, expires: Infinity };
  game.cat.x = copy.x - 25; game.cat.y = copy.y;
  roll(game, .01);
  assert.equal(game.items[0].type, 'key');
  assert.deepEqual(game.soccerBalls, [glass]);

  const wool = arena();
  const replica = wool.createSoccerBall({ x: 420, y: 300 }, 'soccer-ball-replicant');
  const yarn = wool.createSoccerBall({ x: 350, y: 300 }, 'soccer-ball-yarn-red');
  Object.assign(yarn, { radius: 9.6, yarnHits: 1, vx: 350 });
  wool.soccerBalls = [yarn, replica];
  roll(wool, .25);
  assert.deepEqual(wool.soccerBalls, [replica]);
  assert.deepEqual([replica.type, replica.radius, replica.yarnHits], [yarn.type, 9.6, 1]);
  assert.equal(wool.yarnUnravels.length, 1);
});

test('team goals award the opposing team, preserve total goals, and reset', () => {
  for (const options of [{}, { portrait: true, scale: .3 }]) {
    const game = arena(options);
    scoreAt(game, 'top', 'koshi');
    scoreAt(game, 'bottom', 'enemy');
    scoreAt(game, 'left', null);
    assert.equal(game.teamKoshiGoals, 1);
    assert.equal(game.teamEnemyGoals, 1);
    assert.equal(game.goals, 3);
    game.reset();
    assert.equal(game.teamKoshiGoals, 0);
    assert.equal(game.teamEnemyGoals, 0);
    assert.equal(game.teamRaceWins.size, 0);
  }
});

test('team race wins or loses for the first team to reach the target', () => {
  const level = { ...blank(), goal: 0, teamGoalsGoal: 2 };
  for (const [team, outcome] of [['enemy', 'won'], ['koshi', 'lost']]) {
    const game = arena({}, level);
    scoreAt(game, 'top', team);
    game.update(.01);
    assert.equal(game.state, 'playing');
    scoreAt(game, 'top', team);
    game.update(.01);
    assert.equal(game.state, outcome);
  }
});

test('multiple goals in one update are ordered by crossing time, not ball array order', () => {
  const game = arena({}, { ...blank(), goal: 0, teamGoalsGoal: 1 });
  const top = edgeBrick(game, 'top'), bottom = edgeBrick(game, 'bottom');
  top.kind = 'goal'; top.goalTeam = 'koshi';
  bottom.kind = 'goal'; bottom.goalTeam = 'enemy';
  const slow = ball(game, top.x + top.w / 2, top.y + top.h + 100);
  slow.vy = -400;
  const fast = ball(game, bottom.x + bottom.w / 2, bottom.y - 30);
  fast.vy = 400;
  game.updateSoccerBalls(.4, game.cat.x, game.cat.y, new Map());
  assert.equal(game.teamKoshiGoals, 1);
  assert.equal(game.teamEnemyGoals, 1);
  assert.equal(game.teamRaceWinner, 'koshi');
});

test('team race and goal assignments validate and preserve optional level data', () => {
  const goal = { edge: 'top', start: .2, end: .3, kind: 'goal', goalTeam: 'koshi' };
  const level = { ...blank(), goal: 0, teamGoalsGoal: 3, brickTypes: [goal] };
  assert.deepEqual(validateCustomLevel(level), level);
  assert.throws(() => validateCustomLevel({ ...level, goal: 1 }), /cannot be combined/);
  assert.throws(() => validateCustomLevel({ ...level, teamGoalsGoal: 1.5 }), /whole number/);
  assert.throws(() => validateCustomLevel({ ...blank(), brickTypes: [{ ...goal, goalTeam: 'other' }] }), /goal team/);
  assert.throws(() => validateCustomLevel({ ...blank(), brickTypes: [{ ...goal, kind: 'normal' }] }), /goal team/);
  assert.throws(() => validateCustomLevel({ ...blank(), bossLevel: true, brickTypes: [goal] }, { allowIncompleteBoss: true }), /Boss levels cannot have team soccer goals/);
  assert.match(levelObjective(level), /team Koshi score 3 goals before team Enemy/);
});

test('team Cat Block conditions evaluate at victory and remember who reached a target first', () => {
  for (const [type, sequence, expected] of [
    ['teamRace', ['enemy', 'enemy', 'koshi', 'koshi'], true],
    ['teamRace', ['koshi', 'koshi', 'enemy', 'enemy', 'enemy'], false],
    ['teamEnemyMax', ['koshi', 'koshi'], true],
    ['teamEnemyMax', ['koshi', 'koshi', 'koshi'], false],
    ['teamKoshiMin', ['enemy', 'enemy'], true],
    ['teamKoshiMin', ['enemy'], false],
  ]) {
    const level = { ...blank(), goal: 1, catBlock: { description: 'test', trigger: { type, amount: 2 } } };
    const game = arena({}, level);
    for (const team of sequence) scoreAt(game, 'top', team);
    assert.equal(game.catBlockCollected, false);
    game.score = 1; game.update(.01);
    assert.equal(game.state, 'won');
    assert.equal(game.catBlockCollected, expected, `${type} ${sequence}`);
  }
});

test('soccer is a persistent neutral object, supports scheduled placements and spawners, and preserves campaigns', () => {
  const level = { ...blank(), goalsGoal: 2,
    events: [{ time: 1, kind: 'object', type: 'soccer-ball', x: .4, y: .6 }],
    brickTypes: [{ edge: 'top', start: .2, end: .3, kind: 'goal' },
      { edge: 'bottom', start: .2, end: .3, kind: 'normal', spawner: { kind: 'object', type: 'soccer-ball' } }],
  };
  assert.deepEqual(validateCustomLevel(level), level);
  const game = arena({}, level);
  assert.equal(game.soccerBalls.length, 0); game.update(1);
  assert.equal(game.soccerBalls.length, 1); assert.equal(game.robots.length, 0);
  assert.equal(game.items.length, 0); assert.equal(game.soccerBalls[0].vx, 0);
  game.spawnFromBrick(game.bricks.find(b => b.spawner));
  assert.equal(game.soccerBalls.length, 2);
  assert.equal(OBJECTS['soccer-ball'].name, 'Soccer Ball');
  assert.ok(spawnSymbol({ kind: 'object', type: 'soccer-ball' }));
  assert.equal(spawnColor({ kind: 'object', type: 'soccer-ball' }), '#f1f3f2');
  assert.ok(LEVELS.slice(0, 19).every(level => !level.goalsGoal && level.brickTypes.every(b => b.kind !== 'goal')));
});

test('soccer targets validate whole counts, combinations, survival exclusion and immutable goal modifiers', () => {
  const solo = { ...blank(), goal: 0, goalsGoal: 2 };
  assert.deepEqual(validateCustomLevel(solo), solo);
  for (const goalsGoal of [-1, .5, 100001, '2', null]) {
    assert.throws(() => validateCustomLevel({ ...solo, goalsGoal }), /Goals required/);
  }
  assert.throws(() => validateCustomLevel({ ...solo, survive: true }), /Survival cannot be combined/);
  for (const modifier of [{ warped: 4 }, { toggle: 1 }, { crumbler: 2 }, { barrier: true }, { springs: true },
    { spawner: { kind: 'object', type: 'soccer-ball' } }]) {
    assert.throws(() => validateCustomLevel({ ...blank(), brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'goal', ...modifier }] }), /Goal bricks cannot/);
  }
  assert.throws(() => validateCustomLevel({ ...blank(), events: [{ time: 0, kind: 'object', type: 'soccer-ball', x: .5, y: .5, shield: 'red' }] }), /shield/);
  assert.throws(() => validateCustomLevel({ ...blank(), events: [{ time: 0, kind: 'object', type: 'soccer-ball', x: .5, y: .5, lifetime: 5 }] }), /persist/);
  assert.match(levelObjective({ ...solo, goal: 10, killGoal: 3 }), /Collect 10 food and earn 3 enemy points and score 2 soccer goals/);
});

test('friction reduces speed by the exact rate and brings an untouched rolling ball to a complete stop', () => {
  const game = arena(), item = ball(game); item.vx = 100;
  roll(game, .5);
  assert.ok(Math.abs(item.vx - (100 - SOCCER_FRICTION * .5)) < 1e-6);
  assert.ok(Math.abs(item.x - game.width / 2 - 37.5) < 1e-6);
  roll(game, 1);
  assert.equal(item.vx, 0); assert.equal(item.vy, 0);
  const x = item.x; roll(game, 2); assert.equal(item.x, x);
  assert.ok(item.angle > 0);
});

test('moving Koshi kicks rather than picks up or damages a ball, including swept and off-center contact', () => {
  for (const offset of [0, 15, -15]) {
    const game = arena(), item = ball(game, 400, 300 + offset);
    game.cat.x = 480; game.cat.y = 300;
    game.weapon = { type: 'silver', uses: 5, expires: Infinity };
    game.combat(.4, 320, 300);
    assert.equal(game.soccerBalls.length, 1);
    assert.ok(item.vx > 0); assert.ok(item.x > 400);
    assert.equal(Math.sign(item.vy), Math.sign(offset));
    assert.equal(game.hearts, 3); assert.equal(game.score, 0); assert.equal(game.enemies, 0);
    assert.equal(game.weapon.uses, 5); assert.equal(game.pickups.length, 0);
  }
  const game = arena(), item = ball(game, 400, 300);
  game.cat.x = item.x; game.cat.y = item.y;
  roll(game, .2);
  assert.equal(item.vx, 0, 'standing still does not repeatedly launch the ball');
  for (const direction of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const game = arena(), centered = ball(game, 400, 300);
    game.cat.x = 400 + direction[0] * 42; game.cat.y = 300 + direction[1] * 42;
    game.combat(.1, 400, 300);
    assert.ok(centered.vx * direction[0] + centered.vy * direction[1] > 0,
      'moving away from a ball spawned at Koshi’s exact center kicks it along the movement direction');
  }
});

for (const options of [{}, { portrait: true, scale: .3 }]) {
  test(`balls bounce from bricks and score through only the board-facing goal mouth ${JSON.stringify(options)}`, () => {
    for (const edge of ['top', 'bottom', 'left', 'right']) {
      const game = arena(options), target = edgeBrick(game, edge);
      const [nx, ny] = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] }[edge];
      const cx = target.x + target.w / 2, cy = target.y + target.h / 2;
      const item = ball(game, cx - nx * 100, cy - ny * 100);
      item.vx = nx * 400; item.vy = ny * 400;
      roll(game, .4);
      assert.equal(game.goals, 0); assert.ok(item.vx * nx + item.vy * ny < 0, `${edge} brick must reflect`);
      target.kind = 'goal';
      item.x = cx - nx * 100; item.y = cy - ny * 100;
      item.vx = nx * 400; item.vy = ny * 400;
      roll(game, .4);
      assert.equal(game.goals, 1, `${edge} mouth should score`);
      assert.equal(game.soccerBalls.length, 0); assert.equal(game.goalEffects.length, 1);
      roll(game, 1); assert.equal(game.goals, 1, 'one ball scores only once');
    }
  });
}

test('scoring a soccer goal opens only the soccer Trigger Obstruction', () => {
  const game = arena(), target = edgeBrick(game, 'top');
  target.kind = 'goal';
  const door = type => game.createObstruction({ x: 100, y: 300 },
    { type: 'obstruction-circle', scoreTrigger: { type, amount: 1 } });
  const food = door('food'), soccer = door('soccer');
  game.obstructions.push(food, soccer);
  const item = ball(game, target.x + target.w / 2, target.y + target.h + 100);
  item.vy = -400;
  roll(game, .4);
  assert.equal(game.goals, 1);
  assert.deepEqual(game.obstructions, [food]);
  assert.equal(game.obstructionDestructions[0].opening, true);
});

test('goal posts reflect wide shots and merged goal mouths have no invisible seam', () => {
  const game = arena(), target = edgeBrick(game, 'top'); target.kind = 'goal';
  const item = ball(game, target.x + 4, target.y + target.h + 100); item.vy = -400;
  roll(game, .4); assert.equal(game.goals, 0); assert.ok(item.vy > 0, 'post rejects a shot without ball clearance');
  const adjacent = game.bricks.filter(b => b.y === target.y && b.id !== target.id && b.x > target.x)
    .sort((a, b) => a.x - b.x)[0];
  adjacent.kind = 'goal'; adjacent.absorbedBy = target.id;
  adjacent.initialOwner = target.id;
  const tiles = goalTiles(game.brickParts().filter(p => p.id === target.id));
  assert.equal(tiles.length, 1);
  item.x = target.x + target.w + 2; item.y = target.y + target.h + 100; item.vx = 0; item.vy = -400;
  roll(game, .4); assert.equal(game.goals, 1);
});

test('soccer balls stay inside brick faces at every corner, including escaped balls and collision push-outs', () => {
  for (const options of [{}, { portrait: true, scale: .3 }, { portrait: true, scale: .5 }]) {
    const game = arena(options), regions = brickRegions(game.bricks, game.width, game.height);
    const side = edge => game.bricks.filter(b => regions.get(b.id).edge === edge);
    const faces = {
      left: Math.max(...side('left').map(b => b.x + b.w)),
      right: Math.min(...side('right').map(b => b.x)),
      top: Math.max(...side('top').map(b => b.y + b.h)),
      bottom: Math.min(...side('bottom').map(b => b.y)),
    };
    const inside = item => {
      assert.ok(item.x >= faces.left + item.radius - 1e-6 && item.x <= faces.right - item.radius + 1e-6,
        `horizontal escape: ${JSON.stringify(options)} at ${item.x}, ${item.y}`);
      assert.ok(item.y >= faces.top + item.radius - 1e-6 && item.y <= faces.bottom - item.radius + 1e-6,
        `vertical escape: ${JSON.stringify(options)} at ${item.x}, ${item.y}`);
    };
    for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const item = ball(game);
      item.x = sx < 0 ? faces.left + item.radius + 20 : faces.right - item.radius - 20;
      item.y = sy < 0 ? faces.top + item.radius + 20 : faces.bottom - item.radius - 20;
      item.vx = sx * 650; item.vy = sy * 650;
      for (let i = 0; i < 240; i++) { roll(game, 1 / 120); inside(item); }
      item.x = sx < 0 ? 16 : game.width - 16;
      item.y = sy < 0 ? 16 : game.height - 16;
      item.vx = 0; item.vy = 0;
      roll(game, 1 / 120); inside(item);
      // An enemy moving outward from inside the corner cannot shove the ball behind the wall.
      const enemy = game.createCustomSpawn({ kind: 'enemy', type: 'ball', x: .5, y: .5 })[0];
      enemy.x = item.x - sx * 5; enemy.y = item.y - sy * 5;
      game.robots = [enemy];
      game.updateSoccerBalls(.1, game.cat.x, game.cat.y,
        new Map([[enemy, { x: enemy.x - sx * 40, y: enemy.y - sy * 40 }]]));
      inside(item);
      game.robots = []; game.soccerBalls = [];
    }
  }
});

test('Koshi can push stationary balls out of all four corners with real brick steering', () => {
  for (const options of [{}, { portrait: true, scale: .3 }, { portrait: true, scale: .5 }]) {
    for (const [sx, sy, inset] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]
      .flatMap(([sx, sy]) => [0, 10].map(inset => [sx, sy, inset]))) {
      const game = arena(options);
      const regions = brickRegions(game.bricks, game.width, game.height);
      const side = edge => game.bricks.filter(brick => regions.get(brick.id).edge === edge);
      const faces = {
        left: Math.max(...side('left').map(brick => brick.x + brick.w)),
        right: Math.min(...side('right').map(brick => brick.x)),
        top: Math.max(...side('top').map(brick => brick.y + brick.h)),
        bottom: Math.min(...side('bottom').map(brick => brick.y)),
      };
      const item = ball(game);
      item.x = (sx < 0 ? faces.left : faces.right) - sx * (item.radius + inset);
      item.y = (sy < 0 ? faces.top : faces.bottom) - sy * (item.radius + inset);
      const corner = { x: item.x, y: item.y };
      game.cat.x = item.x - sx * 90; game.cat.y = item.y - sy * 90;
      game.update(.1);
      assert.equal(item.x, corner.x); assert.equal(item.y, corner.y, 'stationary balls do not escape automatically');
      const target = side(sx < 0 ? 'left' : 'right')
        .sort((a, b) => Math.abs(a.y + a.h / 2 - corner.y) - Math.abs(b.y + b.h / 2 - corner.y))[0];
      const aimX = sx < 0 ? target.x + target.w - 1 : target.x + 1;
      const aimY = Math.max(target.y, Math.min(target.y + target.h, corner.y + sy * (item.radius + 1)));
      assert.equal(game.steer(target.id, aimX, aimY), true);
      for (let i = 0; i < 120; i++) {
        game.update(1 / 120);
        assert.ok(item.x >= faces.left + item.radius - 1e-6 && item.x <= faces.right - item.radius + 1e-6);
        assert.ok(item.y >= faces.top + item.radius - 1e-6 && item.y <= faces.bottom - item.radius + 1e-6);
      }
      assert.ok((item.x - corner.x) * -sx > 25 && (item.y - corner.y) * -sy > 25,
        `ball remains stuck: ${JSON.stringify(options)}, corner ${sx},${sy}, ball ${item.x},${item.y}`);
      assert.equal(game.hearts, 3);
      assert.equal(game.goals, 0);
    }
  }
});

test('soccer balls bounce harmlessly from every enemy and Barrier fences', () => {
  for (const type of ['mouse', 'wheel', 'ram', 'bucket', 'ball', 'jackolantern']) {
    const game = arena(), item = ball(game, 400, 300);
    const enemy = game.createCustomSpawn({ kind: 'enemy', type, x: .5, y: .5 })[0];
    enemy.x = 470; enemy.y = 300; game.robots = [enemy]; item.vx = 400;
    roll(game, .2);
    assert.ok(item.vx < 0, `ball did not rebound from ${type}`);
    assert.equal(game.enemies, 0); assert.equal(enemy.x, 470); assert.equal(enemy.y, 300);
    assert.equal(enemy.shield, null);
  }
  const game = arena(), target = edgeBrick(game, 'top');
  target.barrier = true; game.barriers.push({ id: target.id, length: 400, extending: true });
  const fence = game.barrierParts()[0], item = ball(game, fence.x - 70, 250);
  item.vx = 400; roll(game, .3);
  assert.ok(item.vx < 0);
});

test('moving enemies ricochet a stationary ball without being displaced or harmed', () => {
  const game = arena(), item = ball(game, 400, 300);
  const enemy = game.createCustomSpawn({ kind: 'enemy', type: 'ram', x: .5, y: .5 })[0];
  enemy.x = 450; enemy.y = 300; game.robots = [enemy];
  game.updateSoccerBalls(.2, game.cat.x, game.cat.y, new Map([[enemy, { x: 350, y: 300 }]]));
  assert.ok(item.vx > 0); assert.ok(item.x > 400);
  assert.equal(enemy.x, 450); assert.equal(game.enemies, 0); assert.equal(game.hearts, 3);
});

test('goal bricks resist selection, sunglasses, saw, stamp and warped absorption while stopping Koshi', () => {
  const game = arena(), goal = edgeBrick(game, 'right'); goal.kind = 'goal';
  assert.equal(game.brickSelectable(goal), false);
  game.collectItem({ type: 'magic-sunglasses' });
  assert.equal(game.steer(goal.id), false);
  game.collectItem({ type: 'saw-blade' });
  assert.equal(game.sawBrick(goal, game.brickParts()), false); assert.notEqual(game.sawStartedAt, null);
  game.collectItem({ type: 'ditto-stamp' });
  assert.equal(game.stampBrick(goal, game.brickParts()), false); assert.equal(game.dittoSource, null);
  const neighbor = game.bricks[game.perimeter[(game.perimeter.indexOf(goal.id) + 1) % game.perimeter.length]];
  neighbor.warped = 4; game.absorbNeighbor(neighbor);
  assert.equal(goal.absorbedBy, null);
  game.cat.x = goal.x - 60; game.cat.y = goal.y + goal.h / 2; game.cat.vx = 420;
  game.update(.3);
  assert.equal(game.cat.vx, 0); assert.equal(goal.kind, 'goal'); assert.equal(game.goals, 0);
});

test('goals combine with food and enemies, pause/reset, and scoring clouds finish after a win', () => {
  const game = arena({}, { ...blank(), goal: 2, killGoal: 1, goalsGoal: 1 });
  game.score = 2; game.enemies = 1; game.update(.01); assert.equal(game.state, 'playing');
  const goal = edgeBrick(game, 'right'); goal.kind = 'goal';
  const item = ball(game, goal.x - 25, goal.y + goal.h / 2); item.vx = 400;
  game.pause(); game.update(1); assert.equal(item.x, goal.x - 25); assert.equal(game.goals, 0);
  game.resume(); game.update(.1);
  assert.equal(game.state, 'won'); assert.equal(game.goals, 1);
  game.update(.7); assert.equal(game.goalEffects.length, 0);
  game.reset(); assert.equal(game.goals, 0); assert.equal(game.soccerBalls.length, 0);
  const solo = arena({}, { ...blank(), goal: 0, goalsGoal: 1 });
  solo.update(.01); assert.equal(solo.state, 'playing');
  solo.elapsed = solo.timeLimit - .01; solo.update(.02); assert.equal(solo.state, 'lost');
});

test('soccer tutorial can actually score with an off-center bump on desktop and portrait layouts', () => {
  for (const options of [{}, { portrait: true, scale: .3 }, { portrait: true, scale: .5 }]) {
    const tutorial = new Tutorial(); tutorial.select(LESSONS.findIndex(l => l.id === 'soccer'), options);
    const { game, target } = tutorial;
    tutorial.steer(target.id, target.x + target.w / 2, target.y + target.h / 2);
    for (let i = 0; i < 600 && game.state === 'playing'; i++) game.update(1 / 120);
    assert.equal(game.goals, 1, JSON.stringify(options));
    assert.equal(tutorial.observe(), true);
  }
});

test('shared soccer artwork is black and white with pentagonal patches and balanced canvas state', () => {
  const operations = [];
  const ctx = new Proxy({}, { get: (_, key) => key === 'createRadialGradient'
    ? () => ({ addColorStop: (...args) => operations.push(['color', ...args]) })
    : (...args) => operations.push([key, ...args]), set: (_, key, value) => { operations.push([key, value]); return true; } });
  drawSoccerBall(ctx, { x: 10, y: 20, angle: .5, radius: 16 });
  assert.equal(operations.filter(op => op[0] === 'save').length, operations.filter(op => op[0] === 'restore').length);
  assert.ok(operations.some(op => op[0] === 'fillStyle' && op[1] === '#20272e'));
  assert.equal(operations.filter(op => op[0] === 'closePath').length, 6);
  assert.ok(operations.some(op => op[0] === 'rotate' && op[1] === .5));
  assert.ok(!operations.some(op => op[0] === 'fillText' || op[0] === 'strokeText'));
});

test('explosive soccer countdowns are upright, outlined and sized for each ball', () => {
  for (const [radius, fuse, label, font] of [[16, 29.01, '30', 'bold 14px sans-serif'],
    [32, 5, '5', 'bold 29px sans-serif'], [16, .01, '1', 'bold 14px sans-serif']]) {
    const operations = [];
    const ctx = new Proxy({}, { get: (_, key) => key === 'createRadialGradient'
      ? () => ({ addColorStop() {} }) : (...args) => operations.push([key, ...args]),
    set: (_, key, value) => { operations.push([key, value]); return true; } });
    drawSoccerBall(ctx, { x: 10, y: 20, angle: Math.PI / 2, radius, fuse });
    const stroke = operations.findIndex(op => op[0] === 'strokeText');
    const fill = operations.findIndex(op => op[0] === 'fillText');
    assert.deepEqual(operations[stroke], ['strokeText', label, 0, 0]);
    assert.deepEqual(operations[fill], ['fillText', label, 0, 0]);
    assert.ok(stroke < fill);
    assert.ok(operations.slice(0, stroke).some(op => op[0] === 'restore'), 'text does not rotate with the ball');
    assert.ok(operations.some(op => op[0] === 'font' && op[1] === font));
    assert.ok(operations.some(op => op[0] === 'strokeStyle' && op[1] === '#ffffff'));
    assert.ok(operations.some(op => op[0] === 'fillStyle' && op[1] === '#000000'));
  }
});

test('soccer balls bounce off obstructions, bumpers, bubbles and each other', () => {
  const game = arena();
  const cx = game.width / 2, cy = game.height / 2;
  game.cat.x = 120; game.cat.y = 120;
  game.obstructions = [game.createObstruction({ x: cx + 100, y: cy }, { type: 'obstruction-circle' })];
  const first = ball(game, cx - 20, cy); first.vx = 300;
  roll(game, .6);
  assert.ok(first.vx < 0, 'rebounds from the obstruction');
  assert.ok(first.x < cx + 100 - game.obstructions[0].radius - first.radius + 1);

  for (const [type, factor] of [['bumper-red', 1.25], ['bumper-blue', .75]]) {
    game.obstructions = []; game.soccerBalls = [];
    game.bumpers = [game.createBumper({ x: cx + 100, y: cy }, type)];
    const shot = ball(game, cx, cy); shot.vx = 300;
    const before = 300 - SOCCER_FRICTION * (100 - 24 - 16) / 300;
    roll(game, .4);
    assert.ok(shot.vx < 0, type);
    assert.ok(Math.abs(Math.abs(shot.vx) / before - factor) < .12, `${type} scales the rebound`);
    assert.equal(game.bumpers[0].hitAt, game.elapsed, 'the bumper flashes');
  }

  game.bumpers = []; game.soccerBalls = [];
  game.bubbles = [game.createBubble({ x: cx + 100, y: cy }, 'bubble-blue')];
  const bubbleShot = ball(game, cx, cy); bubbleShot.vx = 300;
  roll(game, .4);
  assert.ok(bubbleShot.vx < 0, 'rebounds from the bubble');
  assert.equal(game.bubbles.length, 1);

  game.bubbles = []; game.soccerBalls = [];
  const striker = ball(game, cx - 60, cy), target = ball(game, cx + 20, cy);
  striker.vx = 400;
  roll(game, .3);
  assert.ok(target.vx > 250, 'the struck ball takes most of the speed');
  assert.ok(Math.abs(striker.vx) < 60, 'the striker nearly stops');
  assert.ok(target.x - striker.x >= striker.radius + target.radius - 1e-6);
});

test('soccer balls placed overlapping an object or another ball are pushed apart', () => {
  const game = arena();
  const cx = game.width / 2, cy = game.height / 2;
  game.cat.x = 120; game.cat.y = 120;
  game.bumpers = [game.createBumper({ x: cx, y: cy }, 'bumper-green')];
  const inside = ball(game, cx + 5, cy);
  const twin = ball(game, cx + 300, cy), other = ball(game, cx + 305, cy);
  roll(game, 1 / 60);
  assert.ok(Math.hypot(inside.x - cx, inside.y - cy) >= 24 + 16 - 1e-6);
  assert.ok(Math.hypot(twin.x - other.x, twin.y - other.y) >= 32 - 1e-6);
});

test('all soccer variants round-trip as placements and spawns and score in ordinary goals', () => {
  const types = Object.keys(OBJECTS).filter(type => OBJECTS[type].soccer);
  for (const type of types) {
    const spawn = { kind: 'object', type, ...(OBJECTS[type].holdsItem ? { containsItem: 'battery' } : {}) };
    const event = { ...spawn, time: 0, x: .5, y: .5 };
    const level = { ...blank(), events: [event],
      brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal', spawner: spawn }] };
    assert.deepEqual(validateCustomLevel(level), level);
    const game = arena({}, level);
    assert.equal(game.soccerBalls[0].type, type);
    assert.equal(game.soccerBalls[0].radius, OBJECTS[type].radius);
    assert.ok(spawnSymbol({ kind: 'object', type }));
    game.spawnFromBrick(game.bricks.find(brick => brick.spawner));
    assert.equal(game.soccerBalls[1].type, type);
    game.soccerBalls = [];
    const target = edgeBrick(game, 'top'); target.kind = 'goal';
    const shot = game.createSoccerBall({ x: target.x + target.w / 2, y: target.y + target.h + 100 }, type, spawn.containsItem);
    shot.vy = -400; game.soccerBalls.push(shot);
    roll(game, .4);
    assert.equal(game.goals, 1, type);
    assert.equal(game.soccerBalls.length, 0, type);
    assert.equal(game.turretEffects.length, 0, 'scoring does not explode');
    assert.equal(game.glassBreaks.length, 0, 'scoring does not shatter glass');
    assert.equal(game.items.length, 0, 'scoring does not release a contained pickup');
  }
});

test('paintballs recolor merged bricks repeatedly without spending brush uses', () => {
  for (const size of ['', '-jumbo']) {
    const game = arena(), brick = edgeBrick(game, 'top');
    const adjacent = game.bricks.find(other => other.y === brick.y && other.x > brick.x);
    adjacent.absorbedBy = brick.id;
    brick.kind = 'slow';
    game.collectItem({ type: 'paint-pencil-blue' });
    const shotAt = (type, x = brick.x + brick.w / 2) => {
      const shot = game.createSoccerBall({ x, y: brick.y + brick.h + 70 }, type);
      shot.vy = -320;
      game.soccerBalls = [shot];
      roll(game, .25);
      assert.ok(shot.vy > 0, 'the ball rebounds, even after repainting');
      return shot;
    };
    for (const [index, [color, kind]] of [['red', 'fast'], ['green', 'normal'], ['blue', 'slow']].entries()) {
      const type = `soccer-ball-paint${size}-${color}`;
      const shot = shotAt(type);
      assert.equal(brick.kind, kind);
      assert.equal(adjacent.kind, kind);
      assert.equal(game.paintEffects.length, index + 1);
      const effect = game.paintEffects.at(-1);
      assert.equal(effect.duration, 1.05, 'paintballs use the same shortened splash as brushes');
      assert.equal(effect.color, OBJECTS[type].paint.color);
      assert.equal(effect.type, undefined, 'no paintbrush swing on Koshi');
      assert.equal(effect.x, shot.x);
      assert.equal(effect.y, brick.y + brick.h);
      assert.equal(effect.ny, 1);
      assert.ok(effect.members.some(part => part.sourceId === adjacent.id));
      shotAt(type);
      assert.equal(game.paintEffects.length, index + 1, 'matching brick does not splash');
    }
    brick.kind = 'cinder';
    shotAt(`soccer-ball-paint${size}-red`);
    assert.equal(brick.kind, 'cinder');
    adjacent.absorbedBy = null;
    brick.kind = 'goal';
    shotAt(`soccer-ball-paint${size}-red`, brick.x + 4);
    assert.equal(brick.kind, 'goal');
    assert.equal(game.paintEffects.length, 3);
    assert.equal(game.paintBrush.uses, 1);
  }
});

test('both beanbag sizes stop sooner but rebound far enough off bricks for a follow-up kick', () => {
  for (const size of ['', '-jumbo']) {
    const game = arena(), brick = edgeBrick(game, 'top');
    const beanbagType = `soccer-ball-beanbag${size}`, normalType = `soccer-ball${size}`;
    const launch = (type, x, y, vx, vy) => {
      const shot = game.createSoccerBall({ x, y }, type);
      Object.assign(shot, { vx, vy });
      game.soccerBalls = [shot];
      return shot;
    };
    const beanbag = launch(beanbagType, 300, 300, 240, 0);
    roll(game, .65);
    assert.equal(beanbag.vx, 0);
    assert.ok(Math.abs(beanbag.x - 372) < 1e-6);
    const normal = launch(normalType, 300, 300, 240, 0);
    roll(game, .65);
    assert.ok(normal.vx > 150 && normal.x > 430, 'ordinary balls keep rolling');
    const x = brick.x + brick.w / 2, face = brick.y + brick.h;
    const shot = launch(beanbagType, x, face + OBJECTS[beanbagType].radius + 10, 0, -300);
    roll(game, .05);
    assert.ok(shot.vy > 180 && shot.vy < 220, 'beanbag rebounds more softly than a standard ball');
    roll(game, .6);
    assert.equal(shot.vy, 0);
    assert.ok(shot.y - shot.radius - face > 2 * game.cat.radius, 'Koshi fits between the brick and the ball');
    const startY = face + game.cat.radius + 1;
    Object.assign(game.cat, { x, y: startY + 24 });
    game.updateSoccerBalls(.1, x, startY, new Map());
    assert.ok(shot.vy > 0, 'Koshi can kick the ball back toward the middle');

    game.cat.x = 150; game.cat.y = 150;
    const ordinary = launch(normalType, x, face + OBJECTS[normalType].radius + 10, 0, -300);
    roll(game, .05);
    assert.ok(ordinary.vy > 290, 'ordinary wall bounce remains lively');
  }
});

test('Koshi kicks both spike ball sizes like ordinary balls but takes damage on contact', () => {
  for (const size of ['', '-jumbo']) {
    const kick = type => {
      const game = arena();
      const shot = game.createSoccerBall({ x: 400, y: 300 }, type);
      game.soccerBalls = [shot];
      Object.assign(game.cat, { x: 300, y: 300, vx: 400 });
      game.update(.2);
      return { hearts: game.hearts, catVx: game.cat.vx, x: shot.x, vx: shot.vx };
    };
    const standard = kick(`soccer-ball${size}`);
    assert.ok(standard.x > 400 && standard.vx > 0);
    assert.deepEqual(kick(`soccer-ball-spike${size}`), { ...standard, hearts: standard.hearts - 1 });
  }
});

test('electro balls shock enemies on a rebound and freeze their movement and behavior for ten seconds', () => {
  for (const [size, type] of [['', 'mouse'], ['-jumbo', 'boss']]) {
    const game = arena();
    const enemy = game.createCustomSpawn({ kind: 'enemy', type, x: .6, y: .5 })[0];
    Object.assign(enemy, { x: 470, y: 300 });
    game.robots = [enemy];
    const ballType = `soccer-ball-electro${size}`;
    const electro = game.createSoccerBall({ x: enemy.x - enemy.radius - OBJECTS[ballType].radius - 10, y: enemy.y }, ballType);
    electro.vx = 400;
    game.soccerBalls = [electro];
    game.update(.08);
    assert.ok(electro.vx < 0, 'the ball rebounds from the enemy');
    assert.ok(enemy.shockedUntil > 10 && enemy.shockedUntil < 10.08);
    const frozen = [enemy.x, enemy.y, enemy.age];
    game.soccerBalls = [];
    game.update(enemy.shockedUntil - game.elapsed - .02);
    assert.deepEqual([enemy.x, enemy.y, enemy.age], frozen);
    game.pause(); game.update(5); game.resume();
    assert.ok(game.enemyShocked(enemy), 'pausing does not consume shock time');
    game.update(.05);
    assert.equal(game.enemyShocked(enemy), false);
    assert.ok(enemy.age > frozen[2], 'enemy resumes its own behavior');
  }
});

test('the shock bolt drains downward without shrinking or shifting its artwork', () => {
  const clips = [], tips = [];
  let fills = 0;
  const ctx = {
    save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, closePath() {}, clip() {}, stroke() {},
    rect(x, y, w, h) { clips.push({ top: y, bottom: y + h }); },
    moveTo(x, y) { tips.push([x, y]); },
    lineTo() {}, fill() { fills++; },
  };
  drawSoccerLightning(ctx, 10, 20, 16, 1);
  assert.equal(clips.length, 0, 'new shocks draw the entire bolt');
  drawSoccerLightning(ctx, 10, 20, 16, .5);
  drawSoccerLightning(ctx, 10, 20, 16, .25);
  assert.deepEqual(clips, [{ top: 0, bottom: 1.06 }, { top: .53, bottom: 1.06 }]);
  assert.ok(tips.every(([x, y]) => x === tips[0][0] && y === tips[0][1]), 'the clip moves while the bolt stays centered');
  drawSoccerLightning(ctx, 10, 20, 16, 0);
  assert.equal(fills, 3, 'no bolt remains when shock expires');
});

test('8-balls score in team and ordinary goals and charge one heart after a one-second beam', () => {
  for (const [size, winning, hearts] of [['', true, 1], ['-jumbo', false, 2], ['', false, 1]]) {
    const game = arena({}, { ...blank(), goal: 0, goalsGoal: winning ? 1 : 2 });
    const target = edgeBrick(game, 'top');
    target.kind = 'goal'; if (!winning) target.goalTeam = 'enemy';
    const shot = game.createSoccerBall({ x: target.x + target.w / 2, y: target.y + target.h + 35 },
      `soccer-ball-eight${size}`);
    shot.vy = -400;
    game.soccerBalls = [shot];
    game.hearts = hearts;
    game.update(.1);
    assert.equal(game.goals, 1);
    assert.equal(game.state, winning ? 'won' : 'playing');
    assert.equal(game.hearts, hearts, 'scoring itself does not damage Koshi');
    if (!winning) assert.equal(game.teamKoshiGoals, 1);
    const beam = game.eightBallBeams[0];
    assert.equal(beam.x, game.goalEffects[0].x);
    assert.equal(beam.y, game.goalEffects[0].y);
    game.update(.99 - beam.age);
    assert.equal(game.hearts, hearts);
    game.update(.02);
    assert.equal(game.hearts, hearts - 1);
    assert.equal(game.state, winning ? 'won' : hearts === 1 ? 'lost' : 'playing');
    game.update(.2);
    assert.equal(game.hearts, hearts - 1, 'the beam only hits once');
    assert.equal(game.eightBallBeams.length, 0);
  }
});

test('both Chaos Ball sizes start at rest, keep rolling after a kick, and never slow on rebounds', () => {
  for (const size of ['', '-jumbo']) {
    const game = arena(), z = 300;
    const type = `soccer-ball-chaos${size}`;
    const chaos = game.createSoccerBall({ x: 400, y: z }, type);
    game.soccerBalls = [chaos];
    roll(game, .2);
    assert.deepEqual([chaos.x, chaos.vx], [400, 0]);

    Object.assign(game.cat, { x: 300, y: z, vx: 300 });
    game.update(.25);
    const kickSpeed = chaos.vx;
    assert.ok(kickSpeed > 0);
    game.cat.x = 150; game.cat.y = 150; game.cat.vx = 0;
    const x = chaos.x;
    roll(game, .25);
    assert.ok(Math.abs(chaos.x - x - kickSpeed * .25) < 1e-6);

    const launch = (vx, target) => {
      Object.assign(chaos, { x: 400, y: z, vx, vy: 0 });
      game.soccerBalls = [chaos];
      game.bumpers = []; game.robots = [];
      if (target === 'blue' || target === 'red') {
        game.bumpers = [game.createBumper({ x: 475, y: z }, `bumper-${target}`)];
      } else if (target === 'enemy') {
        const [enemy] = game.createCustomSpawn({ kind: 'enemy', type: 'mouse', x: .6, y: .5 });
        Object.assign(enemy, { x: 475, y: z }); game.robots = [enemy];
      } else ball(game, 475, z);
      roll(game, .23);
      return chaos.vx;
    };
    for (const target of ['blue', 'enemy', 'ball']) {
      assert.ok(Math.abs(launch(300, target) + 300) < 1e-6, `${type} rebounds without losing speed against ${target}`);
    }
    assert.ok(Math.abs(launch(400, 'red') + 500) < 1e-6, 'red bumpers can speed it up');
    assert.ok(Math.abs(launch(600, 'red') + 650) < 1e-6, 'speed gains are capped');
  }
});

test('a moving Chaos Ball keeps its speed even when it is the target of an oblique ball collision', () => {
  const game = arena(), chaos = game.createSoccerBall({ x: 460, y: 300 }, 'soccer-ball-chaos');
  chaos.vx = -300;
  const cue = ball(game, 410, 292);
  cue.vx = 100;
  game.soccerBalls.push(chaos);
  roll(game, .06);
  assert.ok(cue.vx < 0 && chaos.vx > 0, 'both balls rebound');
  assert.ok(Math.hypot(chaos.vx, chaos.vy) >= 300 - 1e-6);
});

test('Koshi kicks yarn balls through their full hit count, shrinking them until they disappear on contact', () => {
  for (const [color, hits, radius] of [['red', 5, 16], ['green', 10, 24], ['blue', 15, 32]]) {
    const game = arena();
    const yarn = game.createSoccerBall({ x: 400, y: 300 }, `soccer-ball-yarn-${color}`);
    game.soccerBalls = [yarn];
    assert.equal(yarn.yarnHits, hits);
    assert.equal(yarn.radius, radius);
    assert.equal(yarn.fuse, undefined);
    roll(game, 2);
    assert.equal(yarn.yarnHits, hits, 'time alone does not use up hits');
    assert.equal(yarn.yarnTrail, undefined);
    for (let left = hits - 1; left >= 0; left--) {
      const direction = left % 2 ? 1 : -1;
      yarn.vx = 0;
      const x = yarn.x;
      game.cat.x = x - direction * 24; game.cat.y = yarn.y;
      game.elapsed += .5;
      game.updateSoccerBalls(.1, x - direction * 80, yarn.y, new Map());
      assert.equal(yarn.yarnHits, left);
      if (left) {
        assert.ok(yarn.radius < radius && yarn.radius > 0);
        assert.ok(Math.abs(yarn.radius - (radius - 1.6 * (hits - left))) < 1e-9);
        assert.ok(yarn.vx * direction > 0);
        assert.ok(yarn.yarnTrail.length >= 2, 'the trail follows the roll after contact');
      } else {
        assert.equal(yarn.x, x);
        assert.equal(yarn.vx, 0);
        assert.equal(game.soccerBalls.length, 0);
        assert.equal(game.turretEffects.length, 0);
        assert.equal(game.yarnUnravels.length, 1);
        assert.equal(game.yarnUnravels[0].x, x);
        game.pause();
        game.update(.5);
        assert.equal(game.yarnUnravels[0].age, 0);
        game.resume();
        game.update(.15);
        assert.ok(game.yarnUnravels[0].age > 0);
        game.update(.4);
        assert.equal(game.yarnUnravels.length, 0);
      }
    }
  }
});

test('brick rebounds and enemy contacts do not use up yarn hits', () => {
  const game = arena(), right = edgeBrick(game, 'right');
  const yarn = game.createSoccerBall({ x: right.x - 50, y: right.y + right.h / 2 }, 'soccer-ball-yarn-red');
  yarn.vx = 300; game.soccerBalls = [yarn];
  roll(game, .2);
  assert.ok(yarn.vx < 0);
  const enemy = game.createCustomSpawn({ kind: 'enemy', type: 'mouse', x: .5, y: .5 })[0];
  enemy.x = yarn.x - 50; enemy.y = yarn.y; game.robots = [enemy];
  roll(game, .2);
  assert.ok(yarn.vx > 0, 'the enemy really bounced the ball');
  assert.equal(yarn.yarnHits, 5);
  assert.equal(yarn.radius, 16);
  assert.equal(yarn.yarnTrail, undefined);
});

test('one continuous push from Koshi does not spend multiple yarn hits', () => {
  const game = arena();
  const yarn = game.createSoccerBall({ x: 400, y: 300 }, 'soccer-ball-yarn-blue');
  game.soccerBalls = [yarn];
  game.cat.x = yarn.x - game.cat.radius - yarn.radius; game.cat.y = yarn.y;
  for (let i = 0; i < 2; i++) {
    const startX = game.cat.x;
    game.cat.x += 50;
    game.elapsed += .05;
    game.updateSoccerBalls(.05, startX, game.cat.y, new Map());
    assert.equal(yarn.yarnHits, 14);
  }
});

test('Koshi and soccer balls share a quarter-second yarn cooldown without stopping bounces', () => {
  const game = arena();
  const yarn = game.createSoccerBall({ x: 400, y: 300 }, 'soccer-ball-yarn-red');
  game.soccerBalls = [yarn];
  const startX = yarn.x - game.cat.radius - yarn.radius;
  game.cat.x = startX + 5; game.cat.y = yarn.y;
  game.elapsed = 1.02;
  game.updateSoccerBalls(.02, startX, yarn.y, new Map());
  assert.equal(yarn.yarnHits, 4);
  game.cat.x = 150; game.cat.y = 150;
  const hit = time => {
    yarn.x = 400; yarn.vx = 0;
    const shot = game.createSoccerBall({ x: yarn.x - yarn.radius - 16, y: yarn.y });
    shot.vx = 400;
    game.soccerBalls = [shot, yarn];
    game.elapsed = time + .01;
    game.updateSoccerBalls(.01, game.cat.x, game.cat.y, new Map());
    assert.ok(yarn.vx > 250, 'the collision still transfers momentum');
  };
  for (const time of [1.05, 1.08, 1.24]) {
    hit(time);
    assert.equal(yarn.yarnHits, 4);
  }
  hit(1.25);
  assert.equal(yarn.yarnHits, 3);
  hit(1.3);
  assert.equal(yarn.yarnHits, 3);
});

test('soccer collisions wear both yarn balls and do not rebound off an unraveling ball', () => {
  for (const targetFirst of [true, false]) {
    const game = arena();
    const moving = game.createSoccerBall({ x: 350, y: 300 }, 'soccer-ball-yarn-blue');
    const target = game.createSoccerBall({ x: 410, y: 300 }, 'soccer-ball-yarn-red');
    game.soccerBalls = targetFirst ? [target, moving] : [moving, target];
    moving.vx = 400;
    roll(game, .06);
    assert.equal(moving.yarnHits, 14);
    assert.equal(target.yarnHits, 4);
    assert.ok(target.vx > 250, 'blue yarn does not have jumbo mass');
    target.yarnHits = 1; target.radius = 9.6;
    moving.x = 350; target.x = 410; moving.vx = 400; target.vx = 0;
    game.elapsed += .5;
    roll(game, .2);
    assert.equal(moving.yarnHits, 13);
    assert.equal(target.yarnHits, 0);
    assert.equal(target.vx, 0);
    assert.deepEqual(game.soccerBalls, [moving]);
    assert.ok(moving.x > target.x, 'the surviving ball rolls through');
    assert.equal(game.turretEffects.length, 0);
    assert.equal(game.yarnUnravels.length, 1);
  }
});

test('a rolling yarn ball retains enough of its path for the full fading tail', () => {
  const game = arena();
  const yarn = game.createSoccerBall({ x: 200, y: 300 }, 'soccer-ball-yarn-red');
  game.soccerBalls = [yarn];
  game.cat.x = 170; game.cat.y = yarn.y;
  game.elapsed = .08;
  game.updateSoccerBalls(.08, 100, yarn.y, new Map());
  assert.equal(yarn.yarnHits, 4);
  game.cat.x = 150; game.cat.y = 150;
  roll(game, .5);
  assert.ok(yarn.x - yarn.yarnTrail[0].x >= 192);
  const last = yarn.yarnTrail.at(-1);
  assert.ok(yarn.x - last.x < 4);
  assert.equal(last.radius, yarn.radius);
  assert.ok(last.angle > yarn.yarnTrail[0].angle + Math.PI * 2);
  assert.ok(Math.abs((yarn.angle - last.angle) * last.radius - (yarn.x - last.x)) < 1e-8);
});

test('yarn artwork shows remaining hits, interpolates colors, and draws a short fading tail', () => {
  const render = yarnHits => {
    const face = [], tail = [], labels = [];
    const ctx = new Proxy({
      createRadialGradient: () => ({ addColorStop: (_, color) => face.push(color) }),
      createLinearGradient: (...points) => ({ addColorStop: (_, color) => tail.push({ points, color }) }),
      fillText: label => labels.push(label),
    }, { get: (target, key) => target[key] ?? (() => {}) });
    const radius = 8 + 1.6 * yarnHits;
    drawSoccerBall(ctx, { x: 250, y: 0, radius, yarnHits, yarnTrail: [{ x: 0, y: 0, radius }, { x: 220, y: 0, radius }] });
    return { hue: Number(/^hsl\(([\d.]+)/.exec(face[1])[1]), tail, labels };
  };
  const colors = [15, 12, 10, 7, 5, 1].map(hits => render(hits).hue);
  assert.ok(colors.every((hue, i) => !i || (i === 5 ? hue === colors[i - 1] : hue < colors[i - 1])));
  const { labels, tail } = render(10);
  assert.deepEqual(labels, ['10']);
  assert.deepEqual(tail[0].points, [250, 24, 110, 24]);
  assert.deepEqual(tail.at(-1).points, [110, 24, 58, 24]);
  assert.match(tail[0].color, /\/ 1\)$/);
  assert.match(tail.at(-1).color, /\/ 0\)$/);
});

test('the yarn tail curves through rotating rim points and starts at the current rim', () => {
  const segments = [];
  const ctx = new Proxy({
    createLinearGradient: (...points) => {
      segments.push({ points });
      return { addColorStop() {} };
    },
    createRadialGradient: () => ({ addColorStop() {} }),
    quadraticCurveTo: (...curve) => {
      if (segments.length && !segments.at(-1).curve) segments.at(-1).curve = curve;
    },
  }, { get: (target, key) => target[key] ?? (() => {}) });
  const radius = 16;
  const yarnTrail = [0, 1, 2, 3].map(i => ({ x: i * 22, y: 50, angle: i * Math.PI / 2, radius }));
  drawSoccerBall(ctx, { x: 88, y: 50, angle: Math.PI * 2, radius, yarnHits: 4, yarnTrail });
  assert.deepEqual(segments[0].points.slice(0, 2), [88, 66]);
  assert.ok(segments.some(({ curve }) => curve[1] < 46), 'the curve rises above the center path');
  assert.ok(segments.some(({ curve }) => curve[1] > 54), 'the curve also dips below it');
});

test('the unravel effect shrinks the ball at impact and leaves dissipating smoke', () => {
  const render = age => {
    const scales = [], smoke = [];
    const ctx = new Proxy({
      globalAlpha: 1,
      createRadialGradient: () => ({ addColorStop() {} }),
      scale: x => { if (!scales.length) scales.push(x); },
      arc: () => { if (ctx.globalAlpha < 1) smoke.push(ctx.globalAlpha); },
    }, { get: (target, key) => target[key] ?? (() => {}) });
    drawYarnUnravel(ctx, { x: 100, y: 100, radius: 9.6, age, duration: .45 });
    return { scales, smoke };
  };
  assert.deepEqual(render(0), { scales: [1], smoke: [] });
  const shrinking = render(.12);
  assert.ok(shrinking.scales[0] > 0 && shrinking.scales[0] < .5);
  assert.ok(shrinking.smoke.length > 0);
  const puff = render(.25), fading = render(.42);
  assert.deepEqual(puff.scales, []);
  assert.ok(fading.smoke[0] > 0 && fading.smoke[0] < puff.smoke[0]);
  assert.deepEqual(render(.45), { scales: [], smoke: [] });
});

test('explosive soccer fuses start at spawn, freeze on pause, change color and explode on time', () => {
  for (const [type, duration] of [['soccer-ball-blue', 30], ['soccer-ball-green', 15], ['soccer-ball-jumbo-red', 5]]) {
    const game = arena({}, { ...blank(), duration: 60, events: [{ time: 2, kind: 'object', type, x: .5, y: .5 }] });
    game.update(2); const item = game.soccerBalls[0];
    assert.ok(Math.abs(item.fuse - duration) < .02);
    game.pause(); game.update(10); assert.ok(Math.abs(item.fuse - duration) < .02); game.resume();
    game.update(duration - .1);
    assert.equal(game.soccerBalls.length, 1, type);
    game.update(.11);
    assert.equal(game.soccerBalls.length, 0, type);
    assert.equal(game.turretEffects.length, 1);
  }
  const colors = fuse => {
    const stops = [];
    const ctx = new Proxy({}, { get: (_, key) => key === 'createRadialGradient'
      ? () => ({ addColorStop: (_, color) => stops.push(color) }) : () => {} });
    drawSoccerBall(ctx, { x: 0, y: 0, fuse });
    return stops[1];
  };
  assert.equal(colors(30), '#287dcc');
  assert.equal(colors(15), '#399d4a');
  assert.equal(colors(5), '#cd4136');
});

test('explosions damage Koshi and enemies in range with twice the jumbo blast radius', () => {
  for (const type of ['soccer-ball-red', 'soccer-ball-jumbo-red']) {
    const game = arena(), radius = type.includes('jumbo') ? 234 : 117;
    const item = game.createSoccerBall({ x: 450, y: 300 }, type);
    game.cat.x = item.x + radius + game.cat.radius - 1; game.cat.y = item.y;
    const makeEnemy = (x, shield) => {
      const enemy = game.createCustomSpawn({ time: 0, kind: 'enemy', type: 'mouse', x: .5, y: .5, shield })[0];
      enemy.x = x; enemy.y = item.y; game.robots.push(enemy); return enemy;
    };
    const near = makeEnemy(item.x - radius - 18, 'blue');
    const far = makeEnemy(item.x - radius - 20);
    game.detonateSoccerBall(item);
    assert.equal(game.hearts, 2);
    assert.equal(near.shield, 'green');
    assert.ok(game.robots.includes(far), 'outside enemy is unaffected');
    assert.equal(game.turretEffects[0].radius, radius);
  }
});

test('soccer explosions also damage special enemies without spending Koshi’s weapon', () => {
  for (const type of ['robo-love-bug', 'boss', 'tom-frog']) {
    const game = arena(), item = game.createSoccerBall({ x: 450, y: 300 }, 'soccer-ball-red');
    const enemy = game.createCustomSpawn({ time: 0, kind: 'enemy', type, x: .5, y: .5 })[0];
    enemy.x = item.x; enemy.y = item.y; game.robots.push(enemy);
    game.weapon = { type: 'silver', uses: 3, expires: Infinity };
    const health = enemy.health;
    game.detonateSoccerBall(item);
    if (type === 'robo-love-bug') assert.ok(!game.robots.includes(enemy));
    else {
      assert.equal(enemy.health, health - 1, type);
      assert.equal(enemy.state, 'hurt');
    }
    assert.equal(game.weapon.uses, 3);
  }
  const game = arena(), item = game.createSoccerBall({ x: 450, y: 300 }, 'soccer-ball-red');
  const bug = game.createCustomSpawn({ time: 0, kind: 'enemy', type: 'robo-love-bug', x: .5, y: .5, shield: 'blue' })[0];
  bug.x = item.x; bug.y = item.y; game.robots.push(bug);
  game.detonateSoccerBall(item);
  assert.equal(bug.shield, 'green');
  assert.ok(game.robots.includes(bug));
});

test('a soccer fuse keeps running during a water impact', () => {
  const game = arena();
  const item = game.createSoccerBall({ x: 450, y: 300 }, 'soccer-ball-red');
  item.fuse = .1; game.soccerBalls.push(item);
  game.terrainImpact = { type: 'water', age: 0, sinkDuration: .42, riseDuration: .22,
    exit: { x: game.cat.x, y: game.cat.y }, reappeared: false };
  game.update(.11);
  assert.equal(game.soccerBalls.length, 0);
  assert.equal(game.turretEffects.length, 1);
  const fatal = arena(), bomb = fatal.createSoccerBall({ x: fatal.cat.x, y: fatal.cat.y }, 'soccer-ball-red');
  fatal.hearts = 1; bomb.fuse = .1; fatal.soccerBalls.push(bomb);
  fatal.terrainImpact = { type: 'water', age: 0, sinkDuration: .42, riseDuration: .22,
    exit: { x: fatal.cat.x, y: fatal.cat.y }, reappeared: false };
  fatal.update(.11);
  assert.equal(fatal.state, 'lost');
});

test('jumbo and normal balls exchange momentum using their eight-to-one mass ratio', () => {
  for (const reverse of [false, true]) {
    const game = arena();
    const striker = game.createSoccerBall({ x: 350, y: 300 }, reverse ? 'soccer-ball-jumbo' : 'soccer-ball');
    const target = game.createSoccerBall({ x: 399, y: 300 }, reverse ? 'soccer-ball' : 'soccer-ball-jumbo');
    striker.vx = 300; game.soccerBalls = [striker, target];
    game.updateSoccerBalls(.005, game.cat.x, game.cat.y, new Map());
    const mass = reverse ? 8 : 1, targetMass = reverse ? 1 : 8;
    const incoming = 300 - SOCCER_FRICTION * .005 * .5;
    const impulse = 1.9 * incoming / (1 / mass + 1 / targetMass);
    assert.ok(Math.abs(target.vx - impulse / targetMass) < 1, `${reverse}: ${target.vx}`);
    assert.ok(Math.abs(striker.vx - (incoming - impulse / mass)) < 1, `${reverse}: ${striker.vx}`);
  }
});
