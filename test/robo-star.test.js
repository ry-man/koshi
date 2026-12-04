const test = require('node:test');
const assert = require('node:assert/strict');
const { Game, LEVELS, validateCustomLevel, WEAPONS, SPEED } = require('../src/game.js');

const type = 'robo-star';
const placement = { time: 0, kind: 'enemy', type, x: .6, y: .5 };
const level = { version: 1, id: 'Robo Star test', duration: 60, goal: 1000, heartCost: null, brickSet: 1, events: [placement] };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

function arena(customLevel = level, options = {}) {
  const game = new Game(() => 0, { ...options, customLevel });
  game.start();
  return { game, cat: game.cat, star: game.robots[0] };
}

test('Robo Star spawns from custom events and bricks without adding campaign placements', () => {
  const customLevel = { ...level, brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal',
    spawner: { kind: 'enemy', type, shield: 'red' } }] };
  assert.deepEqual(validateCustomLevel(customLevel), customLevel);
  const { game, star } = arena(customLevel);
  assert.equal(star.type, type);
  game.spawnFromBrick(game.bricks.find(brick => brick.spawner));
  assert.equal(game.robots[1].type, type);
  assert.equal(game.robots[1].shield, 'red');
  assert.ok(LEVELS.every(entry => !entry.enemies.some(([, enemyType]) => enemyType === type)
    && !entry.events?.some(event => event.type === type)));
});

test('Robo Star floats, holds its position for the implosion and five-second black hole, then reforms', () => {
  const { game, cat, star } = arena();
  cat.x = game.bounds().left;
  const origin = star.x;
  game.update(4);
  assert.equal(star.starState, 'implode');
  assert.ok(star.x > origin);
  const position = [star.x, star.y];
  game.update(.45);
  assert.equal(star.starState, 'hole');
  game.update(4.99);
  assert.equal(star.starState, 'hole');
  assert.deepEqual([star.x, star.y], position);
  game.update(.01);
  assert.equal(star.starState, 'reform');
  near(star.starProgress, 0);
  game.update(.275);
  near(star.starProgress, .5);
  game.update(.275);
  assert.equal(star.starState, 'float');
  game.update(.25);
  assert.notDeepEqual([star.x, star.y], position);
  assert.equal(cat.x, game.bounds().left, 'the pull never starts a resting Koshi');
});

test('a live black hole bends the actual path with inverse-distance acceleration and caps speed', () => {
  function launch(distance, speed = 200) {
    const { game, cat, star } = arena();
    Object.assign(star, { starState: 'hole', starTime: 0 });
    Object.assign(cat, { x: star.x - distance, y: star.y, vx: 0, vy: speed });
    const startX = cat.x, dt = 1 / 120;
    game.update(dt);
    near(cat.x - startX, cat.vx * dt);
    return cat;
  }
  const nearCat = launch(100), farCat = launch(200);
  assert.ok(nearCat.vx > 0);
  near(nearCat.vx, farCat.vx * 2);
  near(nearCat.vy, 200);
  const capped = launch(50, 1889.95);
  near(Math.hypot(capped.vx, capped.vy), 1890);
});

test('the pull deflects Koshi by at least one radius from across the long axis in half a second', () => {
  for (const portrait of [false, true]) {
    const { game, cat, star } = arena(level, { portrait, scale: portrait ? .5 : 1 });
    const { left, right, top, bottom } = game.bounds();
    const middle = portrait ? (left + right) / 2 : (top + bottom) / 2;
    const start = (portrait ? top : left) + 30;
    const end = (portrait ? bottom : right) - 30;
    Object.assign(cat, portrait ? { x: middle, y: start, vx: SPEED, vy: 0 }
      : { x: start, y: middle, vx: 0, vy: SPEED });
    Object.assign(star, { starState: 'hole', starTime: 0 },
      portrait ? { x: middle, y: end } : { x: end, y: middle });
    game.update(.5);
    const deflection = (portrait ? cat.y : cat.x) - start;
    assert.ok(deflection >= cat.radius, `${portrait ? 'portrait' : 'landscape'}: ${deflection} units`);
  }
});

test('swept contact reforms the black hole immediately without dealing damage or using a weapon', () => {
  const { game, cat, star } = arena();
  Object.assign(star, { starState: 'hole', starTime: 1 });
  Object.assign(cat, { x: star.x + 70, y: star.y });
  game.weapon = { type: 'silver', uses: WEAPONS.silver.uses, expires: Infinity };
  game.combat(0, star.x - 70, star.y);
  assert.equal(star.starState, 'reform');
  assert.equal(star.starProgress, 0);
  assert.equal(game.hearts, 3);
  assert.equal(game.weapon.uses, WEAPONS.silver.uses);
  cat.vy = 120;
  game.update(.275);
  near(star.starProgress, .5);
  assert.equal(cat.vx, 0, 'gravity switches off during reformation');
  assert.equal(game.robots[0], star);
});
