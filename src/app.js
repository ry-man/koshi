(function () {
'use strict';

const { Game, LEVELS, CHARACTERS, WEAPONS, ITEMS, CAT_SHIELDS, CAT_BLOCK_MESSAGES, OBJECTS, COOLDOWNS, SLIMES, SHIELDS, FOODS, CONVEYOR_SPEED, COW_EAT_DURATION, brickEnabled, validateCustomLevel, levelObjective, brickRegions, brickShape, brickRecharge, brickSlime, brickSpring, brickSpikes, brickConveyor } = globalThis.KoshiGame;
const { isBossType, SHARPSHOOTER_BOW, CAT_LADY_POINTER, YARN_TRAIL_LENGTH, SOCCER_SHOCK_DURATION } = globalThis.KoshiGame;
const { drawRoboCatLady, drawRoboCatLadyDeath, drawSoccerLightning, drawYarnUnravel } = globalThis.KoshiBrickVisuals;
const { decorateBrick, updateBrick, exposePortalCloud, exposeBrickInfo, specialLabel, drawBoost, traceSawBlade, drawBarrier, drawCatCircle, drawSoccerBall, drawItemCase, drawGlassBreak, drawBumper, drawFlameHazard, drawObstruction, drawObstructionDestruction, drawGoal, drawMitt, drawMittBall, drawPaintbrush, drawPaintSplash, drawSurfBoard, drawIceSkate, drawWaterSplash, terrainPathData } = globalThis.KoshiBrickVisuals;
const { GUIDE, LESSONS, Tutorial } = globalThis.KoshiLearning;
const { SaveSlots, levelStats } = globalThis.KoshiSaves;
const { collectibleTotals, levelRewardStates, catBlockIcon, goldStarIcon } = globalThis.KoshiCollectibles;
let displayedLevelRewards = '';
let levelRewardGame = null;
let previousLevelRewardResults = {};
const { WORLDS } = globalThis.KoshiWorlds;
const campaignMode = globalThis.KoshiCampaignMode;
const campaignId = campaignMode.active.id;
const { INFO_GRAPHICS, validateLevelInfo } = globalThis.KoshiGame;
const levelInfoDialog = document.querySelector('#level-info');
const levelInfoReplay = document.querySelector('#level-info-replay');
const viewedLevelInfo = new Map();
let infoPages = null;
let infoPage = 0;

let game;
const canvas = document.querySelector('#canvas');
const actorCanvas = document.querySelector('#actors');
const sunglassesGlowCanvas = document.querySelector('#sunglasses-glow');
const boardCtx = canvas.getContext('2d');
// Actors are drawn above the brick buttons so they are never hidden by them.
const actorCtx = actorCanvas.getContext('2d');
let ctx = boardCtx;
const FOOD_COLORS = { S: '#ff2d55', P: '#ff9f0a', B: '#ffd60a', C: '#ffcc00', L: '#ff6b2c', F: '#0a84ff', H: '#34c759', K: '#f05ba5' };
const foodBadgeCache = new Map();
let sunglassesRibbonCache = null;
let sunglassesGlowCache = null;
document.fonts.ready.then(() => foodBadgeCache.clear());
document.fonts.addEventListener('loadingdone', () => foodBadgeCache.clear());
document.fonts.addEventListener('loadingerror', () => foodBadgeCache.clear());
const board = document.querySelector('#board');
const overlay = document.querySelector('#overlay');
const play = document.querySelector('#play');
const exitLevel = document.querySelector('#exit-level');
const timer = document.querySelector('#timer');
const foodCount = document.querySelector('#food-count');
const hearts = document.querySelector('#hearts');
const progress = document.querySelector('#progress');
const progressLabel = document.querySelector('#progress-label');
const status = document.querySelector('#game-status');
const toast = document.querySelector('#toast');
const levelSelect = document.querySelector('#level-select');
const skipCutscene = document.querySelector('#skip-cutscene');
const weaponStatus = document.querySelector('#weapon-status');
const shieldStatus = document.querySelector('#shield-status');
const catBlockArt = new Image();
catBlockArt.src = './icons/cat-building-block.png';
globalThis.koshiCatBlockArt = catBlockArt;
for (const [index, level] of LEVELS.entries()) {
  const option = document.createElement('option');
  option.value = String(index);
  option.textContent = `${level.number} · ${level.name}`;
  levelSelect.append(option);
}
const titleScreen = document.querySelector('#title-screen');
const phaseTransition = new globalThis.KoshiPhaseTransition();
const saveDialog = document.querySelector('#save-slots');
const mainLevels = LEVELS.filter(level => !WORLDS.find(world => world.id === level.worldId).special);
const saves = new SaveSlots(LEVELS.map(level => level.id), undefined, undefined, mainLevels.map(level => level.id), campaignId);
let activeSave = null;
let runSave = null;
const pendingSaves = [];
const guestProfile = { guest: true, completed: [], catBlocks: [], results: {} };
let guestOpeningViewed = false;
const recordedAttempts = new WeakSet();
const viewedCutscenes = new Set();
let attemptId = makeAttemptId();
const colors = { normal: '#83bca1', slow: '#7eacdb', fast: '#df8c81', cinder: '#969b99', goal: '#4d9475' };
let lastTime = null;
let displayedState = null;
let displayedTurret = false;
let ending = null;
const endingMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let toastUntil = 0;
let trail = [];
let buttons = [];
let brickRevision = -1;
const destructionVisuals = new Map();
let customLevel = null;
let playtestStart = null;
let roguelikeSetup = null;
let displayedStuck = false;
let tutorial = null;
let guideIndex = 0;
const guide = document.querySelector('#how-to-play');
function drawCutsceneAccessories(character, accessories, time) {
  const eyes = {
    koshi: [0, -3], tom: [-1, -25], boss: [-8, -8], 'tom-frog': [0, -24], bucket: [0, 0],
    ball: [0, -6], jackolantern: [0, -5], goalie: [0, -11], striker: [0, -11],
    'robo-koshi': [0, -3], 'robo-snail': [0, -19], 'robo-fly': [0, -9], 'robo-cow': [11, -17],
    'robo-unicorn': [6, -12], 'robo-love-bug': [0, -15], 'robo-crab': [0, -19],
    'robo-trash-bin': [0, -5],
  }[character] ?? [0, -3];
  const hatPosition = {
    koshi: [0, -23], tom: [0, -46], boss: [-3, -38], 'tom-frog': [0, -44], mouse: [0, -19], wheel: [0, -19],
    ram: [0, -20], bucket: [0, -10], ball: [0, -19], jackolantern: [0, -18],
    snake: [0, -19], goalie: [0, -27], striker: [0, -27], 'robo-koshi': [0, -22],
    'robo-snail': [0, -27], 'robo-fly': [0, -22], 'robo-cow': [11, -25], 'robo-unicorn': [0, -27],
    'robo-crab': [0, -7], 'robo-love-bug': [0, -31], 'robo-trash-bin': [0, -16], 'robo-star': [0, -38],
  }[character] ?? [0, -20];
  for (const accessory of accessories ?? []) {
    if (accessory === 'sunglasses') {
      const [x, y] = eyes;
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#17232d'; ctx.strokeStyle = '#0a1118'; ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.roundRect(side * 9 - 8, -5, 16, 11, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8edcf0aa';
        ctx.fillRect(side * 9 - 5, -3, 5, 2);
        ctx.fillStyle = '#17232d';
      }
      ctx.beginPath(); ctx.moveTo(-2, -1); ctx.lineTo(2, -1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-17, -2); ctx.lineTo(-22, -5);
      ctx.moveTo(17, -2); ctx.lineTo(22, -5); ctx.stroke();
      ctx.restore();
    } else if (accessory === 'top-hat') {
      const width = ['tom', 'boss', 'goalie', 'striker'].includes(character) ? 42 : 38;
      const [hatX, hatY] = hatPosition;
      ctx.save(); ctx.translate(hatX, hatY + 1);
      ctx.fillStyle = '#05070a'; ctx.strokeStyle = '#222a32'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(0, 0, width * .62, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-width * .36, -27, width * .72, 28, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#171d25'; ctx.fillRect(-width * .35, -8, width * .7, 4);
      ctx.restore();
    } else if (accessory === 'magic-wand') {
      let x = 18, y = 9;
      if (character === 'bucket') {
        const wave = Math.sin(time * 5) * .16;
        x = 16 + 12 * Math.cos(wave) + 30 * Math.sin(wave);
        y = -8 + 12 * Math.sin(wave) - 30 * Math.cos(wave);
      } else if (character === 'robo-crab') {
        x = 35; y = -24;
      }
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 4) * .08);
      ctx.lineCap = 'round'; ctx.strokeStyle = '#483277'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-2, 4); ctx.lineTo(10, -23); ctx.stroke();
      ctx.strokeStyle = '#bda2fa'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-1, 3); ctx.lineTo(10, -22); ctx.stroke();
      ctx.fillStyle = '#ffe77b'; ctx.strokeStyle = '#956a36'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let point = 0; point < 10; point++) {
        const angle = -Math.PI / 2 + point * Math.PI / 5;
        const radius = point % 2 ? 2.5 : 6;
        const px = 10 + Math.cos(angle) * radius, py = -27 + Math.sin(angle) * radius;
        if (point) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (accessory.startsWith('weapon:') || accessory.startsWith('item:')) {
      const [kind, type] = accessory.split(':');
      ctx.save();
      if (character === 'snake') ctx.translate(0, -40);
      else ctx.translate(19, 0);
      ctx.scale(.65, .65);
      if (kind === 'weapon') drawWeapon(0, 0, type);
      else drawGameItem({ x: 0, y: 0, type });
      ctx.restore();
    }
  }
}
function drawCutsceneRoboFly(time) {
  const flutter = Math.sin(time * 16);
  ctx.save();
  ctx.strokeStyle = '#4d5b60'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (const side of [-1, 1]) for (const y of [2, 8, 14]) {
    ctx.beginPath(); ctx.moveTo(side * 7, y); ctx.lineTo(side * 20, y + 6);
    ctx.lineTo(side * 25, y + 3); ctx.stroke();
  }
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(side * 7, 0); ctx.rotate(side * (.2 + flutter * .25));
    ctx.fillStyle = '#f2f8f6'; ctx.strokeStyle = '#91aaae'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(side * 15, -7, 17, 7, side * -.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#65757a'; ctx.strokeStyle = '#303d42'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 10, 14, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#89999d'; ctx.lineWidth = 2;
  for (const y of [8, 15, 21]) {
    ctx.beginPath(); ctx.moveTo(-10, y); ctx.lineTo(10, y); ctx.stroke();
  }
  ctx.fillStyle = '#84969a'; ctx.strokeStyle = '#303d42'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -9, 15, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#303d42';
  for (const x of [-7, 7]) {
    ctx.beginPath(); ctx.arc(x, -10, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#c2d0d2'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-6, -20); ctx.lineTo(-11, -27);
  ctx.moveTo(6, -20); ctx.lineTo(11, -27); ctx.stroke();
  ctx.restore();
}
function drawCutsceneCharacter(context, character, time, speaking, options = {}) {
  const previous = ctx;
  const previousGame = game;
  ctx = context;
  if (options.accessoriesOnly) {
    drawCutsceneAccessories(character, options.accessories, time);
    ctx = previous;
    return;
  }
  if (character === 'koshi') {
    game = { cat: { radius: 23, x: NaN, y: NaN }, weapon: null, sawStartedAt: null };
    drawCat(0, 0, time, null, false, speaking ? 'won' : null);
  } else if (character === 'robo-fly') drawCutsceneRoboFly(time);
  else drawRobot({ type: character, x: 0, y: 0, age: time, facingAngle: 0, distance: time * 25, speaking });
  if (options.accessories?.length) drawCutsceneAccessories(character, options.accessories, time);
  ctx = previous;
  game = previousGame;
}
const cutscene = new globalThis.KoshiCutscenePlayer(drawCutsceneCharacter, () => {
  markCutsceneViewed(game.level.id);
  skipCutscene.checked = true;
  showLevelInformation();
}, (action, options) => phaseTransition.run(action, options));

if (location.hash.startsWith('#level=')) {
  try {
    customLevel = validateCustomLevel(JSON.parse(decodeURIComponent(location.hash.slice(7))));
    const start = new URLSearchParams(location.search).get('playtestStart');
    if (start !== null) {
      playtestStart = JSON.parse(start);
      if (!playtestStart || typeof playtestStart !== 'object') throw new RangeError('Invalid playtest start settings.');
      new Game(Math.random, { customLevel, playtestStart });
    }
    const option = document.createElement('option');
    option.value = 'custom';
    option.textContent = `Editor · ${customLevel.id}`;
    levelSelect.append(option);
    levelSelect.value = 'custom';
    document.querySelector('#editor-link').href = campaignMode.gameURL('./editor.html', location.hash);
    document.querySelector('#editor-link').textContent = 'BACK TO EDITOR';
    const backToEditor = document.querySelector('#back-to-editor');
    backToEditor.href = campaignMode.gameURL('./editor.html', location.hash);
    backToEditor.hidden = false;
    document.querySelector('#dialog-text').textContent = levelBriefingText(customLevel);
  } catch (error) {
    customLevel = null; playtestStart = null;
    console.error('Custom level could not be loaded:', error);
    const message = document.querySelector('#level-error');
    message.textContent = `Custom level could not be loaded: ${error.message} Open the editor to fix it. The built-in levels are still available.`;
    message.hidden = false;
    if (!LEVELS.length) reportCampaignError(error);
  }
}
if (location.hash.startsWith('#campaign=')) {
  try {
    const id = decodeURIComponent(location.hash.slice(10));
    const level = LEVELS.find(level => level.id === id) ?? LEVELS.find(level => level.number === id);
    const index = LEVELS.indexOf(level);
    if (index < 0) throw new Error('Game level could not be found.');
    levelSelect.value = String(index);
  } catch (failure) {
    console.error('Campaign level could not be loaded:', failure);
    const error = document.querySelector('#level-error');
    error.textContent = `${failure.message} Choose a built-in level from the menu.`;
    error.hidden = false;
    if (!LEVELS.length) reportCampaignError(failure);
  }
}
if (!location.hash.startsWith('#campaign=') && !customLevel) {
  try {
    const id = localStorage.getItem(campaignMode.storageKey('selection', campaignId));
    const index = LEVELS.findIndex(level => level.id === id);
    if (index >= 0) levelSelect.value = String(index);
  } catch (error) {
    console.error('Map selection could not be restored:', error);
    reportCampaignError(error);
  }
}

function layoutOptions() {
  const portrait = window.matchMedia('(max-width: 760px) and (orientation: portrait)').matches;
  board.dataset.portrait = String(portrait);
  return { portrait, scale: portrait ? board.clientWidth / 600 : 1 };
}

function createGame() {
  if (roguelikeSetup) {
    const game = new Game(Math.random, { ...layoutOptions(), level: 0, customLevel: roguelikeSetup.definition });
    game.roguelike = roguelikeSetup.modifiers;
    game.hearts = Math.max(1, Math.min(roguelikeSetup.modifiers.maxHearts, roguelikeSetup.hearts));
    if (roguelikeSetup.shield) game.catShield = roguelikeSetup.shield;
    return game;
  }
  if (!LEVELS.length && levelSelect.value !== 'custom') return null;
  const level = LEVELS[Number(levelSelect.value)];
  const profile = activeSave ? activeSave.slot : guestProfile;
  const catBlockCollected = levelSelect.value !== 'custom' && (
    (profile.catBlocks ?? []).includes(level?.id)
    || activeSave && pendingSaves.some(pending => pending.id === activeSave.slot.id
      && pending.result?.outcome === 'won' && pending.result.catBlock
      && pending.result.levelId === level?.id));
  return new Game(Math.random, {
    ...layoutOptions(),
    level: levelSelect.value === 'custom' ? 0 : Number(levelSelect.value),
    customLevel: levelSelect.value === 'custom' ? customLevel : null,
    playtestStart: levelSelect.value === 'custom' ? playtestStart : null,
    catBlockCollected: Boolean(catBlockCollected),
  });
}

function makeAttemptId() {
  return Array.from(globalThis.crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join('');
}

function saveError(message) {
  for (const id of ['#save-error', '#save-title-error', '#save-menu-error']) {
    const element = document.querySelector(id);
    element.textContent = message;
    element.hidden = !message;
  }
  for (const id of ['#save-retry', '#save-title-retry', '#save-menu-retry']) {
    document.querySelector(id).hidden = !pendingSaves.length;
  }
  document.querySelector('#save-discard').hidden = !pendingSaves.length;
}

function reportCutsceneStorageError(error) {
  console.error('Viewed cutscenes could not be saved:', error);
  const message = document.querySelector('#level-error');
  message.textContent = `Cutscene preferences could not be saved in this browser: ${error.message}`;
  message.hidden = false;
}

function isCutsceneViewed(levelId, saveId = activeSave?.slot.id) {
  if (!saveId) return false;
  const key = campaignMode.cutsceneKey(levelId, campaignId, saveId);
  if (viewedCutscenes.has(key)) return true;
  try {
    if (localStorage.getItem(key) === 'true') {
      viewedCutscenes.add(key);
    }
  } catch (error) {
    reportCutsceneStorageError(error);
  }
  return viewedCutscenes.has(key);
}

function markCutsceneViewed(levelId) {
  if (!runSave || game.customLevel) return;
  const key = campaignMode.cutsceneKey(levelId, campaignId, runSave.id);
  viewedCutscenes.add(key);
  try {
    localStorage.setItem(key, 'true');
  } catch (error) {
    reportCutsceneStorageError(error);
  }
}

function saveAttempt(action) {
  try {
    action();
    if (!pendingSaves.length) saveError('');
    return true;
  } catch (error) {
    console.error('Campaign save:', error);
    saveError(`${pendingSaves.length ? 'Progress has not been saved. Keep this page open and retry, or discard unsaved results in Save slots. ' : 'Save action failed. '}${error.message}`);
    return false;
  }
}

function saveProgress(slot) {
  const next = saves.resumeLevel(slot);
  if (next < 0) return 'Official campaign under construction. No levels are available yet.';
  return saves.mainLevelIds.every(id => slot.completed.includes(id))
    ? `Campaign complete! Continue at Level ${LEVELS[next].number} on the map.`
    : `${slot.completed.length} / ${LEVELS.length} levels completed. Continue at Level ${LEVELS[next].number} on the map.`;
}

function recentSave() {
  try {
    return saves.recent();
  } catch (error) {
    console.error('Campaign save:', error);
    return null;
  }
}

function updateStartButton() {
  const button = document.querySelector('#title-start'), recent = recentSave();
  const label = !LEVELS.length ? 'View official world map' : recent ? `Continue as ${recent.slot.owner}` : 'Start adventure';
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '→';
  button.replaceChildren(`${label} `, arrow);
}

function updateSaveProfile() {
  const text = activeSave
    ? `Save slot ${activeSave.index + 1}: ${activeSave.slot.owner}. ${saveProgress(activeSave.slot)}`
    : 'Guest play - progress is not saved.';
  document.querySelector('#save-profile').textContent = text;
  updateStartButton();
}

function flushSaves() {
  while (pendingSaves.length) {
    const pending = pendingSaves[0];
    const slot = pending.levelId
        ? saves.visit(pending.index, pending.id, pending.levelId)
        : saves.record(pending.index, pending.id, pending.attemptId, pending.result);
    pendingSaves.shift();
    if (activeSave?.slot.id === slot.id) activeSave.slot = slot;
  }
  updateSaveProfile();
}

function recordCatBlockFinds() {
  for (const source of game.catBlockEvents.splice(0)) {
    const levelId = game.level.id;
    const collected = runSave ? activeSave?.slot.catBlocks ?? [] : guestProfile.catBlocks;
    if (!game.customLevel && collected.includes(levelId)) continue;
    toast.textContent = CAT_BLOCK_MESSAGES[source];
    if (!game.customLevel) toast.textContent += ' Complete the level to keep it!';
    toastUntil = performance.now() + 3500;
  }
}

function attemptResult(outcome) {
  return {
    levelId: game.level.id, outcome, time: game.elapsed, food: game.score, enemy: game.enemies,
    goals: game.goals ?? 0, moves: game.moves,
    damageFree: outcome === 'won' && !game.tookDamage,
    ...(outcome === 'won' && game.catBlockCollected ? { catBlock: true } : {}),
  };
}

function storeAttempt(result) {
  if (!runSave) {
    guestProfile.results[attemptId] = result;
    if (result.outcome === 'won' && !guestProfile.completed.includes(game.level.id)) guestProfile.completed.push(game.level.id);
    if (result.catBlock && !(guestProfile.catBlocks ?? []).includes(result.levelId)) {
      guestProfile.catBlocks ??= [];
      guestProfile.catBlocks.push(result.levelId);
    }
    return;
  }
  pendingSaves.push({ ...runSave, attemptId, result });
  saveAttempt(flushSaves);
}

function checkpointAttempt() {
  if (!game || tutorial || game.customLevel || recordedAttempts.has(game)) return;
  if (['won', 'lost'].includes(game.state)) { saveResult(); return; }
  if (!['playing', 'paused'].includes(game.state)) return;
  // Persist before shutdown; mobile app termination may not fire an unload event.
  storeAttempt({ ...attemptResult('quit'), inProgress: true });
}

function saveResult() {
  if (!game || tutorial || game.customLevel || recordedAttempts.has(game)) return;
  if (!['playing', 'paused', 'won', 'lost'].includes(game.state)) return;
  recordedAttempts.add(game);
  const result = attemptResult(['won', 'lost'].includes(game.state) ? game.state : 'quit');
  const results = runSave ? activeSave?.slot.results : guestProfile.results;
  const previousStats = levelStats(Object.fromEntries(Object.entries(results ?? {}).filter(([id]) => id !== attemptId)), game.level.id);
  const summary = {
    result,
    newCatBlock: result.catBlock === true && !game.catBlockPreviouslyCollected,
    previousStats,
    newRecords: {
      time: result.outcome === 'won' && (previousStats.bestTime === null || result.time < previousStats.bestTime),
      food: result.outcome === 'won' && (previousStats.mostFood === null || result.food > previousStats.mostFood),
      enemy: result.outcome === 'won' && (previousStats.mostEnemies === null || result.enemy > previousStats.mostEnemies),
      goals: result.outcome === 'won' && (previousStats.mostGoals === null || result.goals > previousStats.mostGoals),
      moves: result.outcome === 'won'
        && (previousStats.fewestMoves === null || result.moves < previousStats.fewestMoves),
    },
  };
  storeAttempt(result);
  return summary;
}

// Custom (editor playtest) levels share the campaign results popup without persisting records.
function customLevelSummary() {
  return {
    result: attemptResult(game.state),
    newCatBlock: false,
    previousStats: levelStats({}, game.level.id),
    newRecords: {},
  };
}

function continueSave(index, id, fresh = false) {
  const slots = saves.load(), slot = saves.slot(slots, index, id);
  saves.markRecent(index, id);
  activeSave = { index, slot };
  updateSaveProfile();
  if (fresh) startAdventure({ level: 0 });
  else openLevelPicker({ insideWorld: true, level: saves.resumeLevel(slot) });
}

function startAdventure({ level = null } = {}) {
  if (campaignId !== 'official' || (!activeSave && guestOpeningViewed)) {
    openLevelPicker({ level });
    return;
  }
  autoPause();
  phaseTransition.run(() => {
    for (const dialog of [titleScreen, saveDialog]) if (dialog.open) dialog.close();
    cutscene.openOpening(() => {
      if (!activeSave) guestOpeningViewed = true;
      openLevelPicker({ level: 0 });
    });
  }, { fade: true });
}

function renderSaveSlots() {
  const list = document.querySelector('#save-slot-list');
  list.replaceChildren();
  const slots = saves.load();
  if (activeSave) {
    const slot = slots[activeSave.index];
    activeSave = slot?.id === activeSave.slot.id ? { index: activeSave.index, slot } : null;
  }
  updateSaveProfile();
  slots.forEach((slot, index) => {
    const section = document.createElement('section'), heading = document.createElement('h3');
    section.className = 'save-slot';
    heading.textContent = `Slot ${index + 1}${slot ? ` - ${slot.owner}` : ' - Empty'}`;
    heading.append(collectibleTotals(slot, LEVELS, document));
    section.append(heading);
    if (slot) {
      const actions = document.createElement('div');
      actions.className = 'save-actions';
      const resume = document.createElement('button'), remove = document.createElement('button');
      resume.type = remove.type = 'button';
      resume.className = remove.className = 'title-secondary';
      resume.textContent = 'Continue';
      resume.setAttribute('aria-label', `${resume.textContent} for ${slot.owner}, slot ${index + 1}`);
      resume.addEventListener('click', () => saveAttempt(() => continueSave(index, slot.id)));
      remove.textContent = 'Delete save';
      remove.setAttribute('aria-label', `Delete save for ${slot.owner}, slot ${index + 1}`);
      remove.addEventListener('click', () => {
        if (!confirm(`Delete ${slot.owner}'s save in slot ${index + 1}? This erases all progress in this slot.`)) return;
        saveAttempt(() => {
          saves.remove(index, slot.id);
          for (let i = pendingSaves.length - 1; i >= 0; i--) {
            if (pendingSaves[i].id === slot.id) pendingSaves.splice(i, 1);
          }
          if (runSave?.id === slot.id) runSave = null;
          renderSaveSlots();
          document.querySelector('#save-close').focus({ preventScroll: true });
        });
      });
      actions.append(resume, remove);
      section.append(actions);
    }
    const form = document.createElement('form'), label = document.createElement('label');
    const input = document.createElement('input'), submit = document.createElement('button');
    input.id = `save-owner-${index}`;
    input.name = 'owner';
    input.type = 'text';
    input.maxLength = 32;
    input.required = true;
    input.autocomplete = 'off';
    input.value = slot?.owner ?? '';
    label.htmlFor = input.id;
    label.textContent = `Owner name for slot ${index + 1}`;
    label.append(input);
    submit.type = 'submit';
    submit.className = 'title-secondary';
    submit.textContent = slot ? 'Save name' : 'Create & play';
    form.addEventListener('submit', event => {
      event.preventDefault();
      saveAttempt(() => {
        if (slot) {
          saves.rename(index, slot.id, input.value);
          renderSaveSlots();
          document.querySelector(`#save-owner-${index}`).focus({ preventScroll: true });
        } else {
          const created = saves.create(index, input.value);
          continueSave(index, created.id, true);
        }
      });
    });
    form.append(label, submit);
    section.append(form);
    list.append(section);
  });
}

document.querySelector('#title-saves').addEventListener('click', () => {
  autoPause();
  titleScreen.close();
  saveAttempt(renderSaveSlots);
  saveDialog.showModal();
});
function closeSaves() {
  saveDialog.close();
  titleScreen.showModal();
  document.querySelector('#title-saves').focus({ preventScroll: true });
}
document.querySelector('#save-close').addEventListener('click', closeSaves);
saveDialog.addEventListener('cancel', event => { event.preventDefault(); closeSaves(); });
saveDialog.addEventListener('keydown', event => {
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeSaves(); }
});
document.querySelector('#save-guest').addEventListener('click', () => {
  activeSave = null;
  runSave = null;
  updateSaveProfile();
  startAdventure({ level: 0 });
});
for (const id of ['#save-retry', '#save-title-retry', '#save-menu-retry']) {
  document.querySelector(id).addEventListener('click', () => {
    if (saveAttempt(flushSaves) && saveDialog.open) saveAttempt(renderSaveSlots);
  });
}
document.querySelector('#save-discard').addEventListener('click', () => {
  if (!confirm('Discard all results that could not be saved? They cannot be recovered. Existing saved progress will not change.')) return;
  pendingSaves.length = 0;
  saveError('');
});

function boardPoint(event) {
  const bounds = board.getBoundingClientRect(), camera = game.camera();
  return {
    x: camera.x + (event.clientX - bounds.left - board.clientLeft) / board.clientWidth * camera.width,
    y: camera.y + (event.clientY - bounds.top - board.clientTop) / board.clientHeight * camera.height,
  };
}

function brickClickPoint(event, brick) {
  if (event.detail !== 0) return boardPoint(event);
  const camera = game.camera();
  return {
    x: Math.max(camera.x, Math.min(camera.x + camera.width, brick.x + brick.w / 2)),
    y: Math.max(camera.y, Math.min(camera.y + camera.height, brick.y + brick.h / 2)),
  };
}

function activateBrick(brick, x, y) {
  const steering = tutorial ?? game;
  if (!steering.steer(brick.id, x, y)) {
    toast.textContent = game.catLadyLaserOwner ? "Robo Cat Lady's laser is steering Koshi."
      : game.stuckUntil > game.elapsed + 1e-9 ? ''
      : !game.sunglassesActive && !brickEnabled(brick) ? `That toggle needs ${brick.toggleRemaining} more successful clicks of other bricks.`
      : !game.sunglassesActive && brick.usesLeft === 0 ? 'That Crumbler is permanently deactivated. Pick another!'
      : !game.sunglassesActive && brick.readyAt > game.elapsed + 1e-9 ? 'That brick is recharging. Pick another!'
      : "Koshi can't move toward that spot. Pick another!";
    toastUntil = performance.now() + 1800;
  }
}

function nearbyTouchBrick(event) {
  const point = boardPoint(event), camera = game.camera();
  const scaleX = board.clientWidth / camera.width, scaleY = board.clientHeight / camera.height;
  let nearest = null, distance = 30;
  for (const part of game.brickParts()) {
    const left = Math.max(part.x, camera.x), right = Math.min(part.x + part.w, camera.x + camera.width);
    const top = Math.max(part.y, camera.y), bottom = Math.min(part.y + part.h, camera.y + camera.height);
    if (left >= right || top >= bottom) continue;
    const x = Math.max(left, Math.min(right, point.x)), y = Math.max(top, Math.min(bottom, point.y));
    const gap = Math.hypot((point.x - x) * scaleX, (point.y - y) * scaleY);
    if (gap <= distance && (!nearest || gap < distance)) {
      nearest = { brick: game.bricks[part.id], x, y };
      distance = gap;
    }
  }
  return nearest;
}

function makeBrickButtons() {
  const container = document.querySelector('#bricks');
  for (const effect of game.brickDestructions) {
    if (destructionVisuals.has(effect)) continue;
    const item = buttons.find(item => item.brick.id === effect.id);
    if (!item) continue;
    const ghost = document.createElement('div');
    ghost.className = 'brick-destruction-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    for (const node of new Set([item.button, item.spring, item.conveyor, item.spikes, item.special?.cloud, item.special?.info].filter(Boolean))) {
      const clone = node.cloneNode(true);
      clone.removeAttribute('data-id');
      ghost.append(clone);
    }
    destructionVisuals.set(effect, ghost);
  }
  for (const [effect, ghost] of destructionVisuals) {
    if (!game.brickDestructions.includes(effect)) {
      ghost.remove();
      destructionVisuals.delete(effect);
    }
  }
  container.replaceChildren();
  brickRevision = game.brickRevision;
  const parts = game.brickParts();
  buttons = game.bricks.filter(brick => brick.absorbedBy === null).map(brick => {
    const members = parts.filter(part => part.id === brick.id);
    const merged = members.length > 1;
    const outlined = merged || brick.crumbler || brick.slimed || brick.springs || brick.spikes;
    const part = outlined ? brickShape(members, Boolean(brick.crumbler)) : members[0];
    const body = brick.spikes ? brickSpikes(members, game.width, game.height, Boolean(brick.crumbler)).body : part;
    const recharge = brickRecharge(members, game.bricks, game.perimeter, game.width, game.height);
    const button = document.createElement('button');
    button.className = 'brick';
    button.classList.toggle('cinder', brick.kind === 'cinder');
    button.classList.toggle('goal', brick.kind === 'goal');
    button.disabled = brick.kind === 'cinder' || brick.kind === 'goal';
    button.classList.toggle('crumbler', Boolean(brick.crumbler));
    button.classList.toggle('warped', Boolean(brick.warped));
    button.classList.toggle('slimed', Boolean(brick.slimed));
    button.classList.toggle('springs', Boolean(brick.springs));
    button.dataset.id = brick.id;
    button.style.cssText = `left:${part.x / game.width * 100}%;top:${part.y / game.height * 100}%;width:${part.w / game.width * 100}%;height:${part.h / game.height * 100}%;--brick-color:${colors[brick.kind]}`;
    if (brick.crumbler) button.style.clipPath = part.clipPath;
    const rechargeBars = [];
    const addRechargeBar = (host, direction, start, scale) => {
      const bar = document.createElement('span');
      bar.className = 'brick-recharge';
      bar.setAttribute('aria-hidden', 'true');
      bar.dataset.direction = direction;
      host.prepend(bar);
      rechargeBars.push({ bar, start, scale, axis: direction === 'left' || direction === 'right' ? 'scaleX' : 'scaleY' });
    };
    if (merged) {
      button.classList.add('brick-merged');
      button.style.clipPath = part.roundedClipPath;
      for (const { part: member, direction, start, scale } of recharge) {
        const surface = document.createElement('span');
        surface.className = 'brick-surface';
        surface.setAttribute('aria-hidden', 'true');
        surface.style.cssText = `left:${(member.x - part.x) / part.w * 100}%;top:${(member.y - part.y) / part.h * 100}%;width:${member.w / part.w * 100}%;height:${member.h / part.h * 100}%;--pattern-x:calc(${-member.x}px * var(--board-scale-x));--pattern-y:calc(${-member.y}px * var(--board-scale-y));`;
        addRechargeBar(surface, direction, start, scale);
        button.append(surface);
      }
    } else {
      addRechargeBar(button, recharge[0].direction, 0, 1);
    }
    if (brick.spikes) button.style.clipPath = body.roundedClipPath;
    if (outlined) {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.classList.add('brick-outline');
      svg.setAttribute('viewBox', '0 0 1 1');
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', body.roundedPath);
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.append(path);
      button.append(svg);
      if (brick.springs) {
        const spring = svg.cloneNode(false);
        spring.setAttribute('class', 'brick-spring');
        const geometry = brickSpring(members, game.width, game.height);
        const coils = path.cloneNode();
        coils.setAttribute('class', 'spring-coils');
        coils.setAttribute('d', geometry.coils);
        const platform = path.cloneNode();
        platform.setAttribute('class', 'spring-platform');
        platform.setAttribute('d', geometry.platform);
        spring.append(coils, platform);
        for (const detail of ['grain', 'highlight']) {
          const texture = path.cloneNode();
          texture.setAttribute('class', `spring-${detail}`);
          texture.setAttribute('d', geometry[detail]);
          spring.append(texture);
        }
        button.append(spring);
      }
      if (brick.slimed) {
        const slime = svg.cloneNode(false);
        slime.setAttribute('class', 'brick-slime');
        slime.style.setProperty('--slime-color', SLIMES[brick.slimeColor ?? 'green'].color);
        const icing = path.cloneNode();
        icing.setAttribute('d', brickSlime(members, game.width, game.height));
        slime.append(icing);
        button.append(slime);
      }
      if (brick.crumbler) {
        const cracks = document.createElementNS(ns, 'svg');
        cracks.classList.add('brick-cracks');
        cracks.setAttribute('viewBox', '0 0 1 1');
        cracks.setAttribute('preserveAspectRatio', 'none');
        cracks.setAttribute('aria-hidden', 'true');
        const fissures = document.createElementNS(ns, 'path');
        fissures.setAttribute('vector-effect', 'non-scaling-stroke');
        cracks.append(fissures);
        button.append(cracks);
      }
    }
    button.addEventListener('click', event => {
      if (!game.brickVisible(brick)) return;
      if (event.detail === 0 && game.mittReady) {
        const { x, y } = brickClickPoint(event, brick);
        if (game.throwMittBall(x, y)) syncUI();
        return;
      }
      if (game.activeTurret) {
        if (event.detail !== 0) return;
        const { x, y } = brickClickPoint(event, brick);
        game.fireTurretAt(x, y);
        syncUI();
        return;
      }
      if (game.state !== 'playing' || brick.kind === 'goal' || brick.kind === 'cinder') return;
      const { x, y } = brickClickPoint(event, brick);
      // Include clicks on the button border despite fractional CSS pixel rounding.
      activateBrick(brick, Math.max(part.x, Math.min(part.x + part.w, x)), Math.max(part.y, Math.min(part.y + part.h, y)));
    });
    container.append(button);
    const spring = button.querySelector('.brick-spring');
    if (spring) {
      spring.style.cssText = `left:${part.x / game.width * 100}%;top:${part.y / game.height * 100}%;width:${part.w / game.width * 100}%;height:${part.h / game.height * 100}%;`;
      container.append(spring);
    }
    if (brick.spikes) {
      const ns = 'http://www.w3.org/2000/svg';
      const spikes = document.createElementNS(ns, 'svg');
      spikes.setAttribute('class', 'brick-spikes');
      spikes.setAttribute('viewBox', '0 0 1 1');
      spikes.setAttribute('preserveAspectRatio', 'none');
      spikes.setAttribute('aria-hidden', 'true');
      spikes.dataset.id = brick.id;
      spikes.style.cssText = `left:${part.x / game.width * 100}%;top:${part.y / game.height * 100}%;width:${part.w / game.width * 100}%;height:${part.h / game.height * 100}%;`;
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', brickSpikes(members, game.width, game.height).path);
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      spikes.append(path);
      container.append(spikes);
    }
    let conveyor = null;
    if (brick.conveyor) {
      const ns = 'http://www.w3.org/2000/svg';
      conveyor = document.createElementNS(ns, 'svg');
      conveyor.setAttribute('class', 'brick-conveyor');
      conveyor.setAttribute('viewBox', '0 0 1 1');
      conveyor.setAttribute('preserveAspectRatio', 'none');
      conveyor.setAttribute('aria-hidden', 'true');
      conveyor.style.cssText = `left:${part.x / game.width * 100}%;top:${part.y / game.height * 100}%;width:${part.w / game.width * 100}%;height:${part.h / game.height * 100}%;`;
      const geometry = brickConveyor(members, game.width, game.height, 0, brick.conveyorDirection);
      for (const detail of ['belt', 'teeth', 'arrows']) {
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('class', `conveyor-${detail}`);
        path.setAttribute('d', geometry[detail]);
        path.setAttribute('vector-effect', 'non-scaling-stroke');
        conveyor.append(path);
      }
      container.append(conveyor);
    }
    const special = decorateBrick(button, brick, members, game.width, game.height,
      brick.turret || brick.portal || brick.hazard ? game.groupSource(brick) : null,
      brick.portal ? game.portalExit(brick) : null, game.perimeter);
    exposePortalCloud(special, container);
    exposeBrickInfo(special, container, brick, game.width, game.height);
    return { brick, button, members, bounds: part, spring, conveyor, special, rechargeBars, spikes: container.querySelector(`.brick-spikes[data-id="${brick.id}"]`), usesLeft: null };
  });
  for (const ghost of destructionVisuals.values()) container.append(ghost);
}

let boardPointerType = '';
document.addEventListener('pointerdown', event => { boardPointerType = event.pointerType; }, true);
document.addEventListener('pointercancel', () => { boardPointerType = ''; }, true);
board.addEventListener('click', event => {
  const touch = (event.pointerType || boardPointerType) === 'touch';
  boardPointerType = '';
  if (event.detail === 0 || game.state !== 'playing') return;
  if (game.mittReady) {
    const { x, y } = boardPoint(event);
    event.preventDefault();
    event.stopImmediatePropagation();
    if (game.throwMittBall(x, y)) syncUI();
    return;
  }
  if (game.activeTurret) {
    const { x, y } = boardPoint(event);
    const fired = game.fireTurretAt(x, y);
    event.preventDefault();
    event.stopImmediatePropagation();
    if (fired) syncUI();
    return;
  }
  if (!touch || event.target.closest('.brick')) return;
  const target = nearbyTouchBrick(event);
  if (!target || target.brick.kind === 'goal' || target.brick.kind === 'cinder') return;
  activateBrick(target.brick, target.x, target.y);
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);

function syncBrickDestructions() {
  for (const [effect, ghost] of destructionVisuals) {
    const item = buttons.find(item => item.brick.id === effect.id);
    if (!game.brickDestructions.includes(effect)) {
      ghost.remove(); destructionVisuals.delete(effect);
      if (item) item.button.style.transform = '';
      continue;
    }
    const progress = Math.min(1, effect.age);
    const fade = progress * progress * (3 - 2 * progress);
    const amplitude = 2 * (1 - progress);
    const x = Math.sin(effect.age * Math.PI * 2 * 34) * amplitude;
    const y = Math.cos(effect.age * Math.PI * 2 * 41) * amplitude;
    const transform = `translate(calc(${x}px * var(--board-scale-x)), calc(${y}px * var(--board-scale-y)))`;
    ghost.style.opacity = String(1 - fade);
    ghost.style.transform = transform;
    if (item) item.button.style.transform = transform;
  }
}

function levelBriefingText(level) {
  const lines = ['VICTORY CONDITIONS:'];
  if (level.bossLevel) lines.push(level.events?.some(event => event.type === 'tom-frog')
    ? 'Defeat Tom the Frog with 6 sword hits while he sleeps after eating flies. No time limit.'
    : 'Defeat Tom the Toaster with 6 Boost hits while he is dizzy. No time limit.');
  else if (level.survive) lines.push(`🕒 Survive Time: ${level.duration}`);
  else if (level.teamGoalsGoal) lines.push(`⚽ Koshi scores ${level.teamGoalsGoal} goal${level.teamGoalsGoal === 1 ? '' : 's'} before enemies`);
  else {
    if (level.goal > 0) lines.push(`🍗 Target: ${level.goal}`);
    if (level.killGoal > 0) lines.push(`👾 Target: ${level.killGoal}`);
    if (level.goalsGoal > 0) lines.push(`⚽ Target: ${level.goalsGoal}`);
  }
  return lines.join('\n');
}

function renderLevelBriefing(container, level, catBlockCollected = false) {
  const conditions = document.createElement('div');
  conditions.className = 'briefing-conditions';
  const heading = document.createElement('p');
  heading.textContent = 'VICTORY CONDITIONS:';
  conditions.append(heading);
  const { objectiveTargets, collectibleHint, hintActivator } = globalThis.KoshiWorldMap;
  const targets = objectiveTargets(level);
  const activateHint = hintActivator();
  const lines = levelBriefingText(level).split('\n').slice(1);
  const briefingTargets = level.survive ? targets.slice(0, 1)
    : level.bossLevel ? targets.filter(target => target.value === 'BOSS') : targets.slice(1);
  for (const [index, target] of briefingTargets.entries()) {
    const row = document.createElement('div');
    row.className = 'briefing-objective';
    const button = document.createElement('button');
    button.className = 'briefing-objective-button';
    button.textContent = lines[index];
    button.setAttribute('aria-label', target.label);
    row.append(button, collectibleHint(button, `briefing-objective-description-${index}`, target.label, activateHint));
    conditions.append(row);
  }
  container.replaceChildren(conditions);
  if (level.catBlock && !catBlockCollected) {
    const section = document.createElement('div');
    section.className = 'briefing-cat-block';
    const image = document.createElement('img');
    image.src = './icons/cat-building-block.png';
    image.alt = 'Cat Block';
    const objective = globalThis.KoshiGame.catBlockObjective(level);
    const prefix = objective.match(/^To earn Cat (?:Block|Brick): */);
    const hint = document.createElement('p');
    if (prefix) {
      const intro = document.createElement('p');
      intro.textContent = 'To earn the Cat Block:';
      hint.textContent = objective.slice(prefix[0].length);
      section.append(intro, image, hint);
    } else {
      hint.textContent = objective;
      section.append(image, hint);
    }
    container.append(section);
  }
}

function levelDefeatReason(game) {
  if (game.offscreenDeath) return 'Koshi was left outside the screen.';
  if (game.boomHelmet?.exploded) return "Koshi's Boom Helmet exploded.";
  if (game.hearts <= 0) return 'Koshi ran out of hearts.';
  const { cat, level } = game;
  if (cat.x - cat.radius < 0 || cat.x + cat.radius > game.width
    || cat.y - cat.radius < 0 || cat.y + cat.radius > game.height) return 'Koshi slipped off the edge.';
  if (level.teamGoalsGoal && game.teamRaceWinner === 'enemy') return 'Koshi lost the soccer match.';
  if (game.elapsed >= game.timeLimit) {
    if (level.teamGoalsGoal) return 'Time ran out before Koshi won the soccer match.';
    const unmet = [];
    if (!level.bossLevel && !level.survive) {
      if (level.goal > 0 && game.score < level.goal) unmet.push(`Food target not met: ${game.score} of ${level.goal} points.`);
      if (level.killGoal > 0 && game.enemies < level.killGoal) unmet.push(`Enemy target not met: ${game.enemies} of ${level.killGoal} points.`);
      if (level.goalsGoal > 0 && game.goals < level.goalsGoal) unmet.push(`Soccer target not met: ${game.goals} of ${level.goalsGoal} goals.`);
    }
    return ['Time ran out.', ...unmet].join(' ');
  }
  return 'Koshi was defeated.';
}

function showDialog(kicker, title, text, label, icon) {
  overlay.classList.toggle('level-briefing', game.state === 'ready');
  document.querySelector('#dialog-kicker').textContent = kicker;
  document.querySelector('#dialog-title').textContent = title;
  const content = document.querySelector('#dialog-text');
  if (game.state === 'ready')   renderLevelBriefing(content, game.level, game.catBlockPreviouslyCollected);
  else content.textContent = text;
  document.querySelector('#dialog-icon').textContent = icon;
  play.textContent = label;
  overlay.hidden = false;
  play.focus({ preventScroll: true });
}

function showCompletionResults(summary) {
  const dialog = document.querySelector('#level-results');
  const heading = document.querySelector('#level-results-heading');
  const star = document.querySelector('#level-results-star');
  const previousStar = document.querySelector('#level-results-star-prior');
  const rows = document.querySelector('#level-results-rows tbody');
  const recordLegend = document.querySelector('#level-results-record-legend');
  heading.textContent = `Level ${game.level.number ?? game.level.id} complete`;
  star.hidden = !summary.result.damageFree || Boolean(game.customLevel);
  previousStar.hidden = !summary.result.damageFree || !summary.previousStats.goldStar;
  document.querySelector('#level-results-cat-block').hidden = !summary.newCatBlock;
  rows.replaceChildren();
  const metrics = [
    { key: 'time', label: '🕒', labelText: 'Completion time', current: summary.result.time.toFixed(2),
      record: summary.previousStats.bestTime, format: value => value.toFixed(2) },
    { key: 'food', label: '🍗', labelText: 'Food points', current: summary.result.food,
      record: summary.previousStats.mostFood, format: value => value },
    { key: 'enemy', label: '👾', labelText: 'Enemy points', current: summary.result.enemy,
      record: summary.previousStats.mostEnemies, format: value => value },
    { key: 'goals', label: '⚽', labelText: 'Soccer goals', current: summary.result.goals,
      record: summary.previousStats.mostGoals, format: value => value },
    { key: 'moves', label: '👣', labelText: 'Moves', current: summary.result.moves,
      record: summary.previousStats.fewestMoves, format: value => value },
  ];
  let hasNewRecord = false;
  for (const metric of metrics) {
    const row = document.createElement('tr'), label = document.createElement('th');
    const current = document.createElement('td'), record = document.createElement('td');
    const isNewRecord = summary.newRecords[metric.key];
    row.className = `level-result-row${isNewRecord ? ' new-record' : ''}`;
    label.scope = 'row';
    label.setAttribute('aria-label', metric.labelText);
    label.textContent = metric.label;
    const colon = document.createElement('span');
    colon.className = 'level-results-label-colon';
    colon.textContent = ':';
    label.append(colon);
    current.textContent = metric.current;
    record.textContent = metric.record === null ? '—' : metric.format(metric.record);
    if (isNewRecord) {
      hasNewRecord = true;
      const marker = document.createElement('span');
      marker.className = 'new-record-marker';
      marker.textContent = '😺';
      marker.setAttribute('aria-label', 'New record');
      const target = summary.newRecords[metric.key] ? current : record;
      target.insertBefore(marker, target.firstChild);
    }
    row.append(label, current, record);
    rows.append(row);
  }
  recordLegend.hidden = !hasNewRecord;
  const continueButton = document.querySelector('#level-results-continue');
  continueButton.textContent = game.customLevel ? 'Play again →' : 'Continue to map →';
  overlay.hidden = true;
  dialog.showModal();
  continueButton.focus({ preventScroll: true });
}

function syncLevelRewards() {
  if (levelRewardGame !== game) {
    levelRewardGame = game;
    const profile = activeSave ? activeSave.slot : guestProfile;
    previousLevelRewardResults = Object.fromEntries(Object.entries(profile.results ?? {}).filter(([id, result]) =>
      id !== attemptId && result.levelId === game.level.id));
    for (const pending of pendingSaves) {
      if (pending.result?.levelId === game.level.id && pending.id === runSave?.id && pending.attemptId !== attemptId) {
        previousLevelRewardResults[pending.attemptId] = pending.result;
      }
    }
    previousLevelRewardResults = Object.fromEntries(Object.entries(previousLevelRewardResults)
      .filter(([, result]) => result.outcome === 'won' && result.damageFree === true).slice(0, 1));
  }
  const states = levelRewardStates(game, previousLevelRewardResults, attemptId);
  const signature = JSON.stringify(states);
  if (displayedLevelRewards === signature) return;
  displayedLevelRewards = signature;
  const badges = [];
  for (const [kind, label, state, icon] of [
    ['star', 'Gold star', states.star, goldStarIcon],
    ['cat-block', 'Cat Block', states.catBlock, catBlockIcon],
  ]) {
    if (!state) continue;
    const badge = document.createElement('span');
    badge.className = `level-reward level-reward-${kind} level-reward-${state}`;
    const description = `${label}: ${state === 'owned' ? 'already collected' : state === 'pending'
      ? 'not yet collected; win this level to earn it' : 'not collected'}`;
    badge.setAttribute('role', 'img');
    badge.setAttribute('aria-label', description);
    badge.title = description;
    badge.append(icon(state === 'owned', document, 'currentColor', state === 'pending' ? 6 : 3));
    badges.push(badge);
  }
  document.querySelector('#level-rewards').replaceChildren(...badges);
}

function syncSunglassesGlow(item) {
  const { button, members, bounds } = item;
  const active = game.sunglassesActive;
  if (button.dataset.sunglassesGlow !== String(active)) button.dataset.sunglassesGlow = String(active);
  if (!active) return;
  const scaleX = board.clientWidth / game.viewportWidth, scaleY = board.clientHeight / game.viewportHeight;
  const width = bounds.w * scaleX, height = bounds.h * scaleY;
  if (width <= 0 || height <= 0) return;
  const resolution = Math.min(window.devicePixelRatio || 1, 2048 / width, 2048 / height);
  const pixelsX = Math.max(1, Math.ceil(width * resolution)), pixelsY = Math.max(1, Math.ceil(height * resolution));
  if (item.sunglassesGlow?.width === pixelsX && item.sunglassesGlow.height === pixelsY
    && item.sunglassesGlowUses === item.brick.usesLeft) return;
  const glow = item.sunglassesGlow ?? document.createElement('canvas');
  item.sunglassesGlow = glow;
  item.sunglassesGlowUses = item.brick.usesLeft;
  item.sunglassesGlowRevision = (item.sunglassesGlowRevision ?? 0) + 1;
  glow.width = pixelsX; glow.height = pixelsY;
  const paint = glow.getContext('2d');
  const brick = item.brick, merged = button.classList.contains('brick-merged');
  if (merged || brick.crumbler || brick.spikes) {
    const wear = brick.crumbler ? 1 - brick.usesLeft / brick.crumbler : 0;
    const shape = brick.spikes ? brickSpikes(members, game.width, game.height, Boolean(brick.crumbler), wear).body
      : brickShape(members, Boolean(brick.crumbler), wear);
    paint.setTransform(pixelsX, 0, 0, pixelsY, 0, 0);
    paint.clip(new Path2D(shape.roundedPath));
  } else {
    paint.setTransform(pixelsX / width, 0, 0, pixelsY / height, 0, 0);
    paint.beginPath(); paint.roundRect(0, 0, width, height, 4); paint.clip();
  }
  paint.setTransform(pixelsX / width, 0, 0, pixelsY / height, 0, 0);
  const surfaces = merged ? members : [bounds];
  for (const part of surfaces) {
    const x = (part.x - bounds.x) * scaleX, y = (part.y - bounds.y) * scaleY;
    const w = part.w * scaleX, h = part.h * scaleY;
    paint.fillStyle = 'rgba(244,113,113,.25)';
    paint.fillRect(x, y, w, h);
    for (const [fromX, fromY, toX, toY] of [[x, y, x + 16, y], [x + w, y, x + w - 16, y],
      [x, y, x, y + 16], [x, y + h, x, y + h - 16]]) {
      const gradient = paint.createLinearGradient(fromX, fromY, toX, toY);
      gradient.addColorStop(0, 'rgba(244,113,113,.85)');
      gradient.addColorStop(.25, 'rgba(244,113,113,.6)');
      gradient.addColorStop(1, 'rgba(244,113,113,0)');
      paint.fillStyle = gradient;
      paint.fillRect(x, y, w, h);
    }
  }
}

function syncSunglassesOverlay() {
  const active = game.sunglassesActive;
  sunglassesGlowCanvas.hidden = !active;
  if (!active) return;
  const camera = game.camera();
  const visible = buttons.filter(item => item.visible && item.sunglassesGlow);
  const cache = sunglassesGlowCache;
  const changed = !cache || cache.game !== game || cache.width !== canvas.width || cache.height !== canvas.height
    || cache.x !== camera.x || cache.y !== camera.y || cache.cameraWidth !== camera.width || cache.cameraHeight !== camera.height
    || cache.revision !== game.brickRevision
    || cache.tiles.length !== visible.length || visible.some((item, index) =>
      cache.tiles[index].image !== item.sunglassesGlow || cache.tiles[index].revision !== item.sunglassesGlowRevision);
  if (changed) {
    sunglassesGlowCanvas.width = canvas.width; sunglassesGlowCanvas.height = canvas.height;
    const paint = sunglassesGlowCanvas.getContext('2d');
    const scaleX = canvas.width / camera.width, scaleY = canvas.height / camera.height;
    for (const item of visible) {
      const { bounds } = item;
      paint.drawImage(item.sunglassesGlow, (bounds.x - camera.x) * scaleX, (bounds.y - camera.y) * scaleY,
        bounds.w * scaleX, bounds.h * scaleY);
    }
    sunglassesGlowCache = { game, width: canvas.width, height: canvas.height, x: camera.x, y: camera.y,
      cameraWidth: camera.width, cameraHeight: camera.height, revision: game.brickRevision,
      tiles: visible.map(item => ({ image: item.sunglassesGlow, revision: item.sunglassesGlowRevision })),
      hue: null };
  }
  const hue = `${game.elapsed * 140 % 360}deg`;
  if (sunglassesGlowCache.hue !== hue) {
    sunglassesGlowCanvas.style.filter = `hue-rotate(${hue})`;
    sunglassesGlowCache.hue = hue;
  }
}

function syncTeamScore(node, score) {
  const value = String(score);
  if (node.dataset.value === value) return;
  node.dataset.value = value;
  const digits = value.padStart(2, '0');
  const segments = [
    '3,2 17,2 14,5 6,5', '18,3 18,16 15,18 14,15 14,7',
    '18,20 18,33 17,34 14,31 14,22 15,19', '3,34 17,34 14,31 6,31',
    '2,20 5,19 6,22 6,31 3,34 2,33', '2,3 6,7 6,15 5,18 2,16',
    '3,18 6,15.5 14,15.5 17,18 14,20.5 6,20.5',
  ];
  const lit = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
  node.innerHTML = `<svg viewBox="0 0 ${digits.length * 22} 36" width="${digits.length * 22}" height="36">`
    + [...digits].map((digit, index) => `<g transform="translate(${index * 22} 0)">`
      + segments.map((points, segment) => `<polygon class="team-score-segment${lit[Number(digit)].includes('abcdefg'[segment]) ? ' is-lit' : ''}" points="${points}"/>`).join('')
      + '</g>').join('') + '</svg>';
}

function syncUI() {
  syncLevelRewards();
  levelInfoReplay.hidden = game.state !== 'ready' || !game.level.levelInfo;
  const stuck = game.stuckUntil > game.elapsed + 1e-9;
  if (stuck !== displayedStuck) {
    displayedStuck = stuck;
    if (game.state === 'playing') {
      toast.textContent = stuck ? '' : 'Free of the slime! Pick a brick to move.';
      toastUntil = performance.now() + 1800;
      status.textContent = stuck ? '' : toast.textContent;
    }
  }
  const { goal: GOAL, killGoal = 0, goalsGoal = 0, survive = false } = game.level;
  const DURATION = game.timeLimit;
  const foodTarget = !game.level.bossLevel && !survive && GOAL > 0 && Number.isFinite(GOAL);
  const enemyTarget = !game.level.bossLevel && !survive && killGoal > 0 && Number.isFinite(killGoal);
  const soccerGoalTarget = !game.level.bossLevel && !survive && goalsGoal > 0 && Number.isFinite(goalsGoal);
  const soccerGoals = game.goals ?? 0;
  const fraction = game.level.bossLevel ? 1 - (game.boss?.health ?? 6) / 6 : survive ? Math.min(1, game.elapsed / DURATION)
    : game.level.teamGoalsGoal ? Math.min(1, game.teamKoshiGoals / game.level.teamGoalsGoal)
    : Math.min(1, GOAL > 0 ? game.score / GOAL : 1, killGoal > 0 ? game.enemies / killGoal : 1,
      goalsGoal > 0 ? soccerGoals / goalsGoal : 1);
  timer.innerHTML = Number.isFinite(DURATION) ? `🕒 ${Math.ceil(Math.max(0, DURATION - game.elapsed - 1e-9))}<span>s</span>` : '🕒 ∞';
  timer.setAttribute('aria-label', Number.isFinite(DURATION)
    ? `${Math.ceil(Math.max(0, DURATION - game.elapsed - 1e-9))} seconds remaining` : 'Unlimited time');
  document.querySelector('#move-value').textContent = game.moves;
  document.querySelector('#move-count').setAttribute('aria-label', `${game.moves} ${game.moves === 1 ? 'move' : 'moves'}`);
  foodCount.innerHTML = `<span class="counter-icon" aria-hidden="true">🍗</span><span class="counter-value${foodTarget ? ' counter-fraction' : ''}">${foodTarget ? `<span class="counter-numerator">${game.score}</span><span class="counter-denominator">${GOAL}</span>` : game.score}</span>`;
  timer.classList.toggle('win-target', survive);
  foodCount.classList.toggle('win-target', foodTarget);
  foodCount.setAttribute('aria-label', foodTarget ? `${game.score} of ${GOAL} food collected` : `${game.score} food collected`);
  const maxHearts = game.roguelike?.maxHearts ?? 3;
  hearts.textContent = '♥ '.repeat(game.hearts).trim() + ' ♡'.repeat(Math.max(0, maxHearts - game.hearts));
  const activationStatus = game.activationsRemaining == null
    ? '' : `; ${game.activationsRemaining} Boom Helmet activations remaining`;
  hearts.setAttribute('aria-label', `${game.hearts} of ${maxHearts} hearts${activationStatus}`);
  const heartCost = game.level.heartCost;
  const heartSpawning = Number.isFinite(heartCost) && heartCost > 0;
  document.querySelector('#heart-cost').hidden = !heartSpawning;
  if (heartSpawning) {
    const earned = Math.max(0, Math.min(heartCost, game.score - (game.nextHeart - heartCost)));
    document.querySelector('#heart-cost-numbers').textContent = `${earned}/${heartCost}`;
    const meter = document.querySelector('#heart-cost-meter');
    meter.setAttribute('aria-valuemax', heartCost);
    meter.setAttribute('aria-valuenow', earned);
    meter.setAttribute('aria-valuetext', `${earned} of ${heartCost} food toward the next healing heart`);
    document.querySelector('#heart-cost-fill').style.width = `${earned / heartCost * 100}%`;
  }
  progress.style.width = `${fraction * 100}%`;
  progressLabel.textContent = `${Math.round(fraction * 100)}% complete`;
  document.querySelector('.level-badge strong').textContent = game.level.number ?? game.level.id;
  const world = WORLDS.find(world => world.id === game.level.worldId);
  const levelNumber = String(game.level.number ?? game.level.id);
  const levelLabel = world && !game.customLevel && !levelNumber.startsWith(`${world.id}-`)
    ? `${world.id}-${levelNumber}` : levelNumber;
  const levelReadout = document.querySelector('#level-number');
  levelReadout.textContent = levelLabel;
  levelReadout.title = levelLabel;
  const gameShell = document.querySelector('.game-shell');
  if (gameShell?.dataset) {
    gameShell.dataset.scoreTheme = world?.theme ?? 'garden';
    if (world?.theme === 'official' && world.color) {
      gameShell.dataset.worldTheme = 'official';
      gameShell.style.setProperty('--level-world-color', world.color);
    } else delete gameShell.dataset.worldTheme;
  }
  document.querySelector('.intro .eyebrow').textContent = world
    ? `WORLD ${world.id} / ${world.name.toUpperCase()}` : 'CUSTOM / YOUR ADVENTURE';
  document.querySelector('.level-badge span').textContent = game.customLevel ? 'CUSTOM LEVEL' : game.level.name?.toUpperCase() ?? (game.levelIndex ? 'ROBO TROUBLE' : 'FIRST STEPS');
  document.querySelector('.objective strong').textContent = levelObjective(game.level);
  const enemyCount = document.querySelector('#enemy-count');
  enemyCount.innerHTML = `<span class="counter-icon" aria-hidden="true">👾</span><span class="counter-value${enemyTarget ? ' counter-fraction' : ''}">${enemyTarget ? `<span class="counter-numerator">${game.enemies}</span><span class="counter-denominator">${killGoal}</span>` : game.enemies}</span>`;
  enemyCount.classList.toggle('win-target', enemyTarget);
  enemyCount.setAttribute('aria-label', enemyTarget ? `${game.enemies} of ${killGoal} enemy points earned` : `${game.enemies} enemy points earned`);
  const goalCount = document.querySelector('#goal-count');
  goalCount.innerHTML = `<span class="counter-icon" aria-hidden="true">⚽</span><span class="counter-value${soccerGoalTarget ? ' counter-fraction' : ''}">${soccerGoalTarget ? `<span class="counter-numerator">${soccerGoals}</span><span class="counter-denominator">${goalsGoal}</span>` : soccerGoals}</span>`;
  goalCount.classList.toggle('win-target', soccerGoalTarget);
  goalCount.setAttribute('aria-label', soccerGoalTarget
    ? `${soccerGoals} of ${goalsGoal} goals scored` : `${soccerGoals} goals scored`);
  const weaponCount = game.weapon ? game.weapon.uses : null;
  const weaponTime = game.weapon && WEAPONS[game.weapon.type].seconds
    ? Math.max(0, Math.ceil(game.weapon.expires - game.elapsed)) : null;
  const weaponLabel = game.weapon
    ? `Weapon: ${WEAPONS[game.weapon.type].name}, ${weaponTime === null
      ? `${weaponCount} ${WEAPONS[game.weapon.type].ropeDart ? 'shot' : 'hit'}${weaponCount === 1 ? '' : 's'}`
      : `${weaponTime} second${weaponTime === 1 ? '' : 's'}`} remaining`
    : 'Weapon: none equipped';
  if (weaponStatus.textContent !== weaponLabel) weaponStatus.textContent = weaponLabel;
  const shieldLabel = game.catShield
    ? `Cat Shield: ${game.catShield}, ${CAT_SHIELDS[game.catShield].hits} hit${CAT_SHIELDS[game.catShield].hits === 1 ? '' : 's'} remaining`
    : 'Cat Shield: none';
  if (shieldStatus.textContent !== shieldLabel) shieldStatus.textContent = shieldLabel;
  const batteryLabel = `Batteries: ${game.batteries}`;
  document.querySelector('#battery-count').innerHTML = `<span class="counter-icon" aria-hidden="true">🔋</span><span class="counter-value">${game.batteries}</span>`;
  document.querySelector('#battery-status').setAttribute('aria-label', batteryLabel);
  document.querySelector('#key-count').innerHTML = `<span class="counter-icon" aria-hidden="true">🗝️</span><span class="counter-value">${game.keys}</span>`;
  document.querySelector('#key-status').setAttribute('aria-label', `Keys: ${game.keys}`);
  document.querySelector('#boss-health').hidden = !game.level.bossLevel;
  document.querySelector('#team-scoreboard').hidden = game.level.bossLevel
    || !game.bricks?.some(brick => brick.kind === 'goal' && brick.goalTeam && brick.absorbedBy === null);
  if (!document.querySelector('#team-scoreboard').hidden) {
    syncTeamScore(document.querySelector('#team-koshi-score'), game.teamKoshiGoals);
    syncTeamScore(document.querySelector('#team-enemy-score'), game.teamEnemyGoals);
    const description = `Koshi: ${game.teamKoshiGoals}; Enemies: ${game.teamEnemyGoals}`;
    const scoreDescription = document.querySelector('#team-score-description');
    if (scoreDescription.textContent !== description) scoreDescription.textContent = description;
  }
  if (game.level.bossLevel) {
    const health = game.boss?.health ?? 6, maximum = game.boss?.maxHealth ?? 6;
    const bossType = game.level.events?.find(event => isBossType(event.type))?.type ?? 'boss';
    document.querySelector('#boss-health-label').textContent = `${game.boss?.name ?? CHARACTERS[bossType]}: `;
    document.querySelector('#boss-health-meter').setAttribute('aria-valuenow', health);
    document.querySelector('#boss-health-meter').setAttribute('aria-valuemax', maximum);
    document.querySelector('#boss-health-fill').style.width = `${health / maximum * 100}%`;
  }
  const gameCanvas = document.querySelector('#canvas');
  const turret = game.activeTurret;
  const wasInTurret = displayedTurret;
  displayedTurret = Boolean(turret);
  if (!turret && wasInTurret && game.state === 'playing' && !stuck) {
    document.querySelector('#game-status').textContent = 'Click a brick to move. Change course anytime.';
  }
  if (turret) {
    const color = turret.type === 'laser' ? 'blue' : 'red';
    document.querySelector('#game-status').textContent = `Tap or click a point to aim and fire. Watch the ${color} arc on the turret.`;
    gameCanvas.setAttribute('aria-label', `Inside ${turret.type} turret. ${turret.shotsRemaining} shots remain; the ${color} arc shows time remaining. Click or tap a point to aim and fire.`);
  } else {
    gameCanvas.setAttribute('aria-label', game.weapon && WEAPONS[game.weapon.type].ropeDart
      ? `Game board. Rope Dart: ${game.ropeDart ? game.ropeDart.phase === 'flying' ? 'dart flying; Koshi waits' : game.ropeDart.phase === 'returning' ? 'reeling the dart back to Koshi' : 'pulling Koshi toward the dart' : 'select a brick while resting to fire; moving clicks steer normally'}. Keyboard users can Tab to a brick and press Enter.`
      : 'Game board. Click a colored boundary brick to steer Koshi. Keyboard users can Tab to a brick and press Enter to aim at its center. In a turret, click or tap to aim and fire.');
  }
  if (tutorial) updateTutorial();
  if (brickRevision !== game.brickRevision) {
    const focusedId = document.activeElement?.closest('.brick')?.dataset.id;
    makeBrickButtons();
    if (focusedId !== undefined) buttons.find(item => String(item.brick.id) === focusedId)?.button.focus({ preventScroll: true });
  }
  syncBrickDestructions();
  for (const item of buttons) {
    const { brick, button, members } = item;
    const visible = !game.level.autoscroll || game.brickVisible(brick, members);
    if (item.visible !== visible) {
      item.visible = visible;
      button.hidden = !visible;
      for (const artwork of [item.spring, item.spikes, item.conveyor, item.special?.info, item.special?.cloud]) {
        if (artwork) artwork.style.visibility = visible ? '' : 'hidden';
      }
    }
    if (!visible) continue;
    const scramblerOpacity = game.scramblerEffect?.opacity ?? 0;
    if (scramblerOpacity > 0) {
      if (item.scramblerOpacity !== scramblerOpacity) {
        item.scramblerOpacity = scramblerOpacity;
        button.style.setProperty('--scrambler-opacity', String(scramblerOpacity));
      }
      if (!item.scramblerActive) {
        button.classList.add('scrambler-fade');
        item.scramblerActive = true;
      }
    } else if (item.scramblerActive) {
      button.classList.remove('scrambler-fade');
      item.scramblerActive = false;
      item.scramblerOpacity = 0;
    }
    syncSunglassesGlow(item);
    if (brick.slimed && brick.slimeAppliedAt !== undefined) {
      button.querySelector('.brick-slime').style.opacity = Math.min(1, Math.max(0, (game.elapsed - brick.slimeAppliedAt) / .7));
    }
    if (brick.crumbler && item.usesLeft !== brick.usesLeft) {
      item.usesLeft = brick.usesLeft;
      const wear = 1 - brick.usesLeft / brick.crumbler;
      const shape = brick.spikes ? brickSpikes(members, game.width, game.height, true, wear).body : brickShape(members, true, wear);
      button.style.clipPath = shape.clipPath;
      button.style.setProperty('--crumbler-wear', wear);
      for (const path of button.querySelectorAll('.brick-outline path')) path.setAttribute('d', shape.roundedPath);
      button.querySelector('.brick-cracks path').setAttribute('d', shape.cracks);
    }
    const remaining = Math.max(0, brick.readyAt - Math.max(game.elapsed, game.snailCooldownFreezeUntil));
    const immutableGoal = brick.kind === 'goal';
    button.setAttribute('aria-disabled', String(immutableGoal || stuck || !game.brickSelectable(brick)));
    if (item.special) updateBrick(item.special, brick, game.elapsed, game.sunglassesActive && !['cinder', 'goal'].includes(brick.kind));
    if (item.special?.symbol) item.special.symbol.style.animationPlayState = game.state === 'playing' ? 'running' : 'paused';
    if (brick.springs) {
      const age = brick.hitAt === null ? 1 : game.elapsed - brick.hitAt;
      const compression = age > 0 && age < .32 ? Math.sin(Math.PI * age / .32) : 0;
      if (item.springCompression !== compression) {
        item.springCompression = compression;
        const geometry = brickSpring(members, game.width, game.height, compression);
        for (const detail of ['platform', 'coils', 'grain', 'highlight']) {
          item.spring.querySelector(`.spring-${detail}`).setAttribute('d', geometry[detail]);
        }
      }
    }
    if (item.conveyor) {
      const geometry = brickConveyor(members, game.width, game.height, game.elapsed * CONVEYOR_SPEED, brick.conveyorDirection);
      item.conveyor.querySelector('.conveyor-teeth').setAttribute('d', geometry.teeth);
    }
    button.dataset.deactivated = String(brick.kind !== 'goal' && !game.sunglassesActive && brick.usesLeft === 0);
    const label = `${brick.kind} brick ${brick.id + 1}${immutableGoal && brick.goalTeam ? `, team ${brick.goalTeam === 'koshi' ? 'Koshi' : 'Enemy'}` : ''}, ${immutableGoal ? 'scoring goal, cannot be activated or changed, and cannot be absorbed' : brick.kind === 'cinder' ? 'solid, cannot activate or be absorbed' : `${COOLDOWNS[brick.kind]} second cooldown`}${brick.crumbler ? `, Crumbler: ${brick.usesLeft} selections left${brick.usesLeft === 0 ? ', permanently deactivated' : ''}` : ''}${brick.warped ? ', Warped: grows permanently on selection' : ''}${brick.slimed ? `, ${brick.slimeColor ?? 'green'} slime: sticks for ${SLIMES[brick.slimeColor ?? 'green'].duration} seconds` : ''}${brick.springs ? ', Springs: reflects Koshi' : ''}${brick.spikes ? ', Spikes: loses one heart on contact' : ''}${brick.conveyor ? `, Conveyor: carries Koshi ${brick.conveyorDirection ?? 'clockwise'}` : ''}${specialLabel(brick)}${game.sunglassesActive && !['cinder', 'goal'].includes(brick.kind) ? ', Magical Sunglasses: cooldown and selection locks temporarily bypassed' : ''}${tutorial?.target.id === brick.id ? ', suggested tutorial target' : ''}`;
    if (button.getAttribute('aria-label') !== label) {
      button.setAttribute('aria-label', label);
      button.title = label;
    }
    button.tabIndex = game.state === 'playing' && !['cinder', 'goal'].includes(brick.kind) ? 0 : -1;
    button.classList.toggle('tutorial-target', Boolean(tutorial && tutorial.target.id === brick.id));
    const fill = ['cinder', 'goal'].includes(brick.kind) || game.sunglassesActive ? 100 : brick.usesLeft === 0 ? 0 : Math.floor(Math.max(0, 1 - remaining / COOLDOWNS[brick.kind]) * 100 + 1e-6);
    // Whole-percent steps avoid restyling every recharging brick on every frame.
    if (item.cooldownFill !== fill) {
      item.cooldownFill = fill;
      button.style.setProperty('--cooldown-fill', `${fill}%`);
      button.dataset.charged = String(fill === 100);
      // Scaling composited bars avoids repainting clipped, shadowed brick artwork such as Crumblers.
      for (const { bar, start, scale, axis } of item.rechargeBars ?? []) {
        bar.style.transform = `${axis}(${Math.min(1, Math.max(0, (fill - start) * scale / 100))})`;
      }
    }
  }
  syncSunglassesOverlay();
  if (ending?.game !== game || ending?.state !== game.state) ending = null;
  if (['won', 'lost'].includes(game.state) && !ending) {
    ending = { game, state: game.state, elapsed: 0, duration: game.state === 'won' ? 2.4 : 1.8 };
    if (!tutorial) ending.summary = saveResult() ?? customLevelSummary();
    overlay.hidden = true;
    toast.textContent = '';
    status.textContent = game.state === 'won' ? 'Level complete! Koshi is celebrating.' : 'Koshi needs another try.';
  }
  if (ending && (game.eightBallBeams?.length || (!endingMotion.matches && ending.elapsed < ending.duration))) return;
  if (game.roguelike && ['won', 'lost'].includes(game.state) && !ending.resultsShown) {
    ending.resultsShown = true;
    ending.mapReturned = true;
    displayedState = game.state;
    overlay.hidden = true;
    status.textContent = game.state === 'won' ? 'Arena complete! Choose your spells.' : 'The roguelike run has ended.';
    roguelikeSetup = null;
    roguelike.onLevelEnd(game);
    return;
  }
  if (ending?.resultsShown && !ending.mapReturned) return;
  if (game.state === 'won' && !tutorial && !ending.resultsShown) {
    ending.resultsShown = true;
    displayedState = game.state;
    status.textContent = game.customLevel ? 'Level complete! Review your results, then play again.'
      : 'Level complete! Review your results, then continue to the map.';
    toast.textContent = 'Level complete!';
    showCompletionResults(ending.summary);
    return;
  }
  if (displayedState === game.state) return;
  displayedState = game.state;
  if (game.state === 'ready') {
    const description = levelBriefingText(game.level);
    showDialog('', `LEVEL ${game.level.number ?? game.level.id}`, description, 'Start', '');
    status.textContent = 'Your next adventure is one click away.';
  } else if (game.state === 'playing') {
    overlay.hidden = true;
    status.textContent = stuck ? '' : 'Click a brick to move. Change course anytime.';
  } else if (game.state === 'paused') {
    showDialog('TAKE A BREATHER', 'A little catnap.', 'The clock and cooldowns are paused. Your snacks will be right here when you return.', 'Keep exploring →', '☾');
    status.textContent = 'Paused. No snacks lost on our watch.';
  } else if (game.state === 'won') {
    // Only tutorial wins reach here; other wins show the level results dialog above.
    overlay.hidden = true;
    status.textContent = 'Practice challenge complete. Choose another step or exit to the title.';
  } else if (game.state === 'lost') {
    if (tutorial) {
      showDialog('PRACTICE MAKES PROGRESS', 'Try that step again.', 'Nothing lost! Retry this step, or choose any other topic in the tutorial menu.', 'Retry step →', '🐾');
      return;
    }
    const reason = levelDefeatReason(game);
    showDialog('', 'DEFEAT', reason, 'Try again →', '');
    status.textContent = `${reason} Give it another go.`;
    toast.textContent = 'Try again!';
  }
}

function begin() {
  if (tutorial) { selectTutorial(tutorial.index); return; }
  if (!roguelikeSetup && !LEVELS.length && levelSelect.value !== 'custom') { openLevelPicker(); return; }
  phaseTransition.run(() => {
    saveResult();
    for (const dialog of [titleScreen, saveDialog, levelPicker, roguelikeDialog]) if (dialog.open) dialog.close();
    game = createGame();
    attemptId = makeAttemptId();
    runSave = activeSave && !game.customLevel ? { index: activeSave.index, id: activeSave.slot.id } : null;
    updateSaveProfile();
    makeBrickButtons();
    displayedState = null;
    trail = [];
    toast.textContent = '';
    lastTime = null;
    resize();
    syncUI();
    showLevelIntroduction();
  });
}

function startLevel() {
  if (runSave && !tutorial && !game.customLevel) {
    pendingSaves.push({ ...runSave, levelId: game.level.id });
    saveAttempt(flushSaves);
  }
  game.start();
  checkpointAttempt();
  lastTime = null;
  syncUI();
  exitLevel.focus({ preventScroll: true });
}

function showLevelBriefing() {
  displayedState = null;
  levelInfoReplay.hidden = !game.level.levelInfo;
  syncUI();
}

function showLevelIntroduction() {
  if (game.level.cutscene && (game.customLevel || !runSave
    || !isCutsceneViewed(game.level.id, runSave.id) || !skipCutscene.checked)) {
    overlay.hidden = true;
    cutscene.open(game.level.cutscene, game.level.number ?? game.level.id);
  } else showLevelInformation();
}

function showLevelInformation(replay = false) {
  if (!game.level.levelInfo) { showLevelBriefing(); return; }
  const info = validateLevelInfo(game.level.levelInfo);
  const signature = JSON.stringify(info);
  const key = !game.customLevel && runSave
    ? campaignMode.levelInfoKey(game.level.id, campaignId, runSave.id) : null;
  let viewed = key !== null && viewedLevelInfo.get(key) === signature;
  if (key && !viewed) {
    try {
      viewed = localStorage.getItem(key) === signature;
    } catch (error) { reportLevelInfoError(error); }
  }
  if (viewed && !replay && !game.customLevel) { showLevelBriefing(); return; }
  infoPages = info.pages;
  infoPage = 0;
  overlay.hidden = true;
  levelInfoDialog.showModal();
  renderLevelInfoPage();
}

function reportLevelInfoError(error) {
  console.error('Level information preferences:', error);
  const message = document.querySelector('#level-info-error');
  message.textContent = `Level information preferences could not be saved or restored: ${error.message}`;
  message.hidden = false;
  const levelError = document.querySelector('#level-error');
  levelError.textContent = message.textContent;
  levelError.hidden = false;
}

function renderLevelInfoPage() {
  const page = infoPages[infoPage];
  const title = document.querySelector('#level-info-title');
  title.textContent = page.title;
  document.querySelector('#level-info-text').textContent = page.text;
  const graphics = page.graphics.map(id => {
    const figure = document.createElement('figure'), caption = document.createElement('figcaption');
    if (['brick:slow', 'brick:normal', 'brick:fast'].includes(id)) {
      const [name, details] = INFO_GRAPHICS[id].split(' (');
      caption.append(name, document.createElement('br'), `(${details}`);
    } else caption.textContent = INFO_GRAPHICS[id];
    figure.append(guidePicture(id, INFO_GRAPHICS[id]), caption);
    return figure;
  });
  document.querySelector('#level-info-graphics').replaceChildren(...graphics);
  document.querySelector('#level-info-page').textContent = `${infoPage + 1} / ${infoPages.length}`;
  document.querySelector('#level-info-back').disabled = infoPage === 0;
  document.querySelector('#level-info-next').disabled = infoPage === infoPages.length - 1;
  document.querySelector('.level-info-content').scrollTop = 0;
  title.focus({ preventScroll: true });
}

function finishLevelInformation() {
  if (!levelInfoDialog.open) return;
  const signature = JSON.stringify({ pages: infoPages });
  if (!game.customLevel && runSave) {
    const key = campaignMode.levelInfoKey(game.level.id, campaignId, runSave.id);
    viewedLevelInfo.set(key, signature);
    try {
      localStorage.setItem(key, signature);
    } catch (error) { reportLevelInfoError(error); }
  }
  levelInfoDialog.close();
  infoPages = null;
  lastTime = null;
  showLevelBriefing();
  play.focus({ preventScroll: true });
}

levelInfoReplay.addEventListener('click', () => showLevelInformation(true));
document.querySelector('#level-info-back').addEventListener('click', () => {
  if (infoPage > 0) { infoPage--; renderLevelInfoPage(); }
});
document.querySelector('#level-info-next').addEventListener('click', () => {
  if (infoPage + 1 < infoPages.length) { infoPage++; renderLevelInfoPage(); }
});
document.querySelector('#level-info-close').addEventListener('click', finishLevelInformation);
levelInfoDialog.addEventListener('cancel', event => { event.preventDefault(); finishLevelInformation(); });
levelInfoDialog.addEventListener('keydown', event => {
  event.stopPropagation();
  if (event.key === 'Escape') { event.preventDefault(); finishLevelInformation(); }
});

play.addEventListener('click', () => {
  if (game.state === 'paused') {
    game.resume();
    lastTime = null;
    syncUI();
    exitLevel.focus({ preventScroll: true });
  } else if (game.state === 'ready') {
    startLevel();
  } else {
    if (game.state === 'won' && !game.customLevel) {
      openLevelPicker({ insideWorld: true, level: game.levelIndex, advance: true });
      return;
    }
    begin();
  }
});
document.querySelector('#title-start').addEventListener('click', () => {
  const recent = recentSave();
  if (recent) saveAttempt(() => continueSave(recent.index, recent.slot.id));
  else startAdventure();
});
function openLevelPicker({ insideWorld = false, level = null, advance = false } = {}) {
  autoPause();
  levelBeforePicker = levelSelect.value;
  if (level !== null) levelSelect.value = String(level);
  for (const dialog of [titleScreen, saveDialog]) if (dialog.open) dialog.close();
  levelPicker.showModal();
  worldMap.open();
  if (advance) worldMap.advanceFrom(Number(levelSelect.value));
  else if (insideWorld && worldMap.world) worldMap.showWorld(worldMap.world);
  else (document.querySelector('.map-node[aria-pressed="true"]') ?? document.querySelector('#level-picker-close')).focus();
}
const levelPicker = document.querySelector('#level-picker');
let levelBeforePicker = levelSelect.value;
function closeLevelPicker() {
  if (worldMap.layout.dataset.view !== 'worlds') {
    worldMap.open();
    (worldMap.map.querySelector('[aria-pressed="true"]') ?? document.querySelector('#level-picker-close')).focus({ preventScroll: true });
    return;
  }
  levelSelect.value = levelBeforePicker;
  levelPicker.close();
  titleScreen.showModal();
  document.querySelector('#title-start').focus({ preventScroll: true });
}
document.querySelector('#level-picker-close').addEventListener('click', closeLevelPicker);
levelPicker.addEventListener('cancel', event => { event.preventDefault(); closeLevelPicker(); });
levelPicker.addEventListener('keydown', event => {
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeLevelPicker(); }
});
document.querySelector('#level-picker-play').addEventListener('click', () => {
  if (worldMap.townLocation) {
    worldMap.openTownLocation(worldMap.townLocation.id);
    return;
  }
  begin();
});
const worldMap = new globalThis.KoshiWorldMap({
  selection: levelSelect,
  profile: () => activeSave ? activeSave.slot : guestProfile,
  picture: guidePicture,
  custom: () => customLevel,
  cutsceneViewed: isCutsceneViewed,
  openTownLocation: locationId => catTown.open(locationId),
});
const catTown = new globalThis.KoshiCatTown.CatTown({
  profile: () => activeSave ? activeSave.slot : guestProfile,
  levels: LEVELS,
  worlds: WORLDS,
  drawKoshi: drawCutsceneCharacter,
  saveProfile: state => {
    if (!activeSave) {
      guestProfile.catTown = state;
      return guestProfile;
    }
    let updated;
    if (!saveAttempt(() => { updated = saves.updateCatTown(activeSave.index, activeSave.slot.id, state); })) return null;
    activeSave.slot = updated;
    updateSaveProfile();
    return updated;
  },
  onReturn: () => worldMap.map.querySelector(`[data-node="${worldMap.townLocation?.id}"]`)?.focus({ preventScroll: true }),
});
const levelResultsDialog = document.querySelector('#level-results');
levelResultsDialog.addEventListener('cancel', event => event.preventDefault());
function continueFromCompletion() {
  levelResultsDialog.close();
  if (ending?.game === game) ending.mapReturned = true;
  if (game.customLevel) { begin(); return; }
  openLevelPicker({ insideWorld: true, level: game.levelIndex, advance: true });
}
document.querySelector('#level-results-continue').addEventListener('click', continueFromCompletion);
function dismissTitle() {
  if (!game || !game.customLevel) {
    if (!activeSave && !recentSave()) startAdventure();
    else openLevelPicker();
    return;
  }
  phaseTransition.run(() => {
    titleScreen.close();
    play.focus({ preventScroll: true });
  });
}
titleScreen.addEventListener('cancel', event => {
  event.preventDefault();
  dismissTitle();
});
function resetBoard() {
  game = createGame();
  updateBoardVisibility();
  if (!game) return;
  makeBrickButtons();
  displayedState = null;
  displayedStuck = false;
  toast.textContent = '';
  trail = [];
  resize();
  syncUI();
}
function leaveTutorial() {
  tutorial = null;
  runSave = null;
  document.body.classList.remove('tutorial-active');
  document.querySelector('#tutorial-panel').hidden = true;
}
function showTitle() {
  autoPause();
  phaseTransition.run(() => {
    if (tutorial) {
      leaveTutorial();
      resetBoard();
    }
    if (!titleScreen.open) titleScreen.showModal();
    updateSaveProfile();
    document.querySelector('#title-tutorial').focus({ preventScroll: true });
  });
}
document.querySelector('#tutorial-exit').addEventListener('click', showTitle);
const exitConfirm = document.querySelector('#exit-confirm');
let resumeAfterExitConfirm = false;
function closeExitConfirm() {
  exitConfirm.close();
  if (resumeAfterExitConfirm && !document.hidden && game?.state === 'paused') {
    game.resume();
    lastTime = null;
    syncUI();
  }
  resumeAfterExitConfirm = false;
  exitLevel.focus({ preventScroll: true });
}
exitLevel.addEventListener('click', () => {
  resumeAfterExitConfirm = game?.state === 'playing';
  autoPause();
  exitConfirm.showModal();
  document.querySelector('#exit-confirm-cancel').focus({ preventScroll: true });
});
document.querySelector('#exit-confirm-cancel').addEventListener('click', closeExitConfirm);
exitConfirm.addEventListener('cancel', event => { event.preventDefault(); closeExitConfirm(); });
exitConfirm.addEventListener('keydown', event => {
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeExitConfirm(); }
});
document.querySelector('#exit-confirm-restart').addEventListener('click', () => {
  exitConfirm.close();
  resumeAfterExitConfirm = false;
  begin();
});
document.querySelector('#exit-confirm-end').addEventListener('click', () => {
  exitConfirm.close();
  resumeAfterExitConfirm = false;
  if (game?.roguelike) {
    phaseTransition.run(() => {
      roguelikeSetup = null;
      roguelike.onLevelAbandoned();
    });
    return;
  }
  phaseTransition.run(() => {
    saveResult();
    if (tutorial) leaveTutorial();
    resetBoard();
    openLevelPicker({ insideWorld: true, level: levelSelect.value === 'custom' ? null : game?.levelIndex ?? null });
  });
});

function updateTutorial() {
  const completed = tutorial.observe();
  const result = document.querySelector('#tutorial-result');
  const text = completed ? 'Step complete! Keep practicing or choose another step.' : 'Practice on the board. Jump to any step anytime.';
  if (result.textContent !== text) result.textContent = text;
  document.querySelector('#tutorial-progress').textContent = `${tutorial.completed.size} / ${LESSONS.length} learned`;
  for (const [index, option] of [...document.querySelector('#tutorial-step').options].entries()) {
    const label = `${index + 1}. ${LESSONS[index].title}${tutorial.completed.has(LESSONS[index].id) ? ' (done)' : ''}`;
    if (option.textContent !== label) option.textContent = label;
  }
}

function selectTutorial(index) {
  game = tutorial.select(index, layoutOptions());
  updateBoardVisibility();
  document.querySelector('#tutorial-step').value = String(index);
  document.querySelector('#tutorial-instruction').textContent = tutorial.lesson.instruction;
  if (game.weapon && WEAPONS[game.weapon.type].ropeDart && !['anvil', 'rope-dart'].includes(tutorial.lesson.id)) {
    document.querySelector('#tutorial-instruction').textContent += ' Your Rope Dart is already equipped: select a brick while resting to fire, then wait for the pull and collection.';
  }
  document.querySelector('#tutorial-prev').disabled = index === 0;
  document.querySelector('#tutorial-next').textContent = index === LESSONS.length - 1 ? 'Finish tutorial' : 'Next';
  document.querySelector('#tutorial-sword-label').hidden = ![
    'mouse', 'wheel', 'goalie', 'striker', 'robo-snail', 'robo-trash-bin', 'robo-moon', 'robo-sharpshooter', 'robo-cat-lady', 'robo-crab', 'robo-octopus-red', 'robo-octopus-blue', 'robo-cow', 'robo-unicorn', 'robo-koshi',
    'ram', 'bucket', 'ball', 'jackolantern', 'snake', 'objectives', 'anvil', 'robo-star',
  ].includes(tutorial.lesson.id);
  makeBrickButtons();
  displayedState = null;
  displayedStuck = false;
  lastTime = null;
  trail = [];
  toast.textContent = '';
  resize();
  syncUI();
}

function startTutorial(index = 0) {
  phaseTransition.run(() => {
    saveResult();
    if (titleScreen.open) titleScreen.close();
    if (guide.open) guide.close();
    tutorial = new Tutorial();
    runSave = null;
    updateSaveProfile();
    document.body.classList.add('tutorial-active');
    document.querySelector('#tutorial-panel').hidden = false;
    document.querySelector('#tutorial-sword').value = tutorial.sword;
    selectTutorial(index);
    document.querySelector('#tutorial-step').focus({ preventScroll: true });
  });
}
for (const [index, lesson] of LESSONS.entries()) {
  const option = document.createElement('option');
  option.value = String(index); option.textContent = `${index + 1}. ${lesson.title}`;
  document.querySelector('#tutorial-step').append(option);
}
document.querySelector('#title-tutorial').addEventListener('click', () => startTutorial());
document.querySelector('#tutorial-step').addEventListener('change', event => selectTutorial(Number(event.target.value)));
document.querySelector('#tutorial-prev').addEventListener('click', () => selectTutorial(tutorial.index - 1));
document.querySelector('#tutorial-retry').addEventListener('click', () => selectTutorial(tutorial.index));
document.querySelector('#tutorial-next').addEventListener('click', () => {
  if (tutorial.index === LESSONS.length - 1) showTitle();
  else selectTutorial(tutorial.index + 1);
});
document.querySelector('#tutorial-sword').addEventListener('change', event => {
  tutorial.sword = event.target.value;
  selectTutorial(tutorial.index);
});

function guidePicture(picture, title, fillBrick = false) {
  if (picture.startsWith('terrain:')) {
    const image = document.createElement('canvas');
    image.className = 'guide-picture guide-terrain-picture';
    image.width = 440; image.height = 220;
    image.dataset.terrain = picture.split(':')[1];
    image.setAttribute('role', 'img');
    image.setAttribute('aria-label', /terrain/i.test(title) ? title : `${title} terrain`);
    drawGuideTerrain(image, 0);
    return image;
  }
  if (picture === 'special:cat-block') {
    const image = document.createElement('img');
    image.className = 'guide-picture'; image.src = './icons/cat-building-block.png'; image.alt = title;
    return image;
  }
  if (picture === 'special:boom-helmet') {
    const image = document.createElement('canvas');
    image.className = 'guide-picture'; image.width = 320; image.height = 160;
    image.setAttribute('role', 'img'); image.setAttribute('aria-label', title);
    const previous = ctx;
    ctx = image.getContext('2d'); ctx.scale(2, 2);
    drawBoomHelmetArtwork(80, 82, 5);
    ctx = previous;
    return image;
  }
  if (picture.startsWith('special:')) {
    const [, type, variant, power] = picture.split(':'), image = document.createElement('div');
    image.className = 'guide-special-brick';
    image.setAttribute('role', 'img'); image.setAttribute('aria-label', title);
    const brick = { x: 0, y: 0, w: 160, h: 70,
      kind: type === 'goal' || type === 'cinder' ? type : 'normal',
      portal: type === 'portal' ? variant || 'purple' : null, toggle: type === 'toggle' ? Number(variant || 4) : null,
      toggleRemaining: type === 'toggle' ? Number(variant || 4) : 0, boost: type === 'boost',
      barrier: type === 'barrier',
      power: type === 'power',
      turret: type === 'turret' ? variant || 'laser' : null,
      hazard: type === 'hazard' ? { type: variant || 'flame', ...(power ? { power } : {}) } : null,
      spawner: type === 'spawner' ? { kind: 'enemy', type: 'mouse' } : null };
    decorateBrick(image, brick, [brick]);
    return image;
  }
  const image = document.createElement('canvas');
  image.className = 'guide-picture';
  image.width = 320; image.height = 160;
  image.setAttribute('role', 'img');
  image.setAttribute('aria-label', title);
  const previous = ctx;
  ctx = image.getContext('2d');
  ctx.scale(2, 2);
  const [kind, type, variant] = picture.split(':');
  if (kind === 'object' && type.startsWith('soccer-ball')) {
    drawSoccerBall(ctx, { ...OBJECTS[type], x: 80, y: 42 },
      item => drawGameItem({ x: 0, y: 0, type: item, keysRequired: 1 }));
  } else if (kind === 'object' && type === 'item-case') {
    drawItemCase(ctx, { x: 80, y: 42, containsItem: 'key' },
      item => drawGameItem({ x: 0, y: 0, type: item, keysRequired: 1 }));
  } else if (kind === 'object' && OBJECTS[type]?.bumper) {
    drawBumper(ctx, { x: 80, y: 42, type, radius: 22 }, 0);
  } else if (kind === 'object' && OBJECTS[type]?.bubble) {
    drawBubble({ x: 80, y: 42, color: OBJECTS[type].bubbleColor, radius: 24 });
  } else if (kind === 'object' && OBJECTS[type]?.catCircle) {
    drawCatCircle(ctx, { x: 80, y: 42, radius: 24 });
  } else if (kind === 'object' && OBJECTS[type]?.obstruction) {
    drawObstruction(ctx, { x: 80, y: 40, type, radius: 32, destructible: variant === 'destructible', keydoor: variant === 'keydoor',
      ...(['food', 'enemy', 'soccer'].includes(variant) ? { scoreTrigger: { type: variant, amount: 1 } } : {}) });
  } else if (kind === 'brick' || kind === 'slime') {
    const crumbler = type.includes('crumbler');
    const warped = type.includes('warped');
    const brickColor = type === 'spikes' ? '#59656a' : colors[type] ?? colors.normal;
    const brick = fillBrick
      ? { id: 0, x: 0, y: 0, w: 160, h: 80, region: { edge: 'top', start: 0, end: 1 } }
      : { id: 0, x: 18, y: 22, w: 124, h: 28, region: { edge: 'top', start: 0, end: 1 } };
    const shape = type === 'spikes' ? brickSpikes([brick], 600, 960).body : brickShape([brick], crumbler, crumbler ? .4 : 0);
    if (fillBrick) {
      ctx.fillStyle = brickColor;
      ctx.fillRect(0, 0, 160, 80);
    }
    ctx.save(); ctx.translate(brick.x, brick.y); ctx.scale(brick.w, brick.h);
    ctx.fillStyle = brickColor;
    ctx.fill(new Path2D(shape.path));
    ctx.restore();
    if (warped) {
      for (const x of [40, 120]) {
        ctx.beginPath();
        for (let i = 0; i <= 108; i++) {
          const angle = i / 108 * Math.PI * 5, radius = 2 + 29 * i / 108;
          const px = x + Math.cos(angle) * radius, py = 35 + Math.sin(angle) * radius;
          if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        }
        ctx.strokeStyle = '#17232cdd'; ctx.lineWidth = 2.8; ctx.stroke();
      }
    }
    const surface = (path, fill, stroke, width = 1.5) => {
      if (!path) return;
      const source = new Path2D(path), transformed = new Path2D();
      transformed.addPath(source, new DOMMatrix([brick.w, 0, 0, brick.h, brick.x, brick.y]));
      if (fill) { ctx.fillStyle = fill; ctx.fill(transformed); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(transformed); }
    };
    if (crumbler) surface(shape.cracks, null, '#080e14');
    if (kind === 'slime') surface(brickSlime([brick], 600, 960), SLIMES[type].color, '#102619');
    if (type === 'spikes') surface(brickSpikes([brick], 600, 960).path, '#fff', '#aab9c5', 1);
    if (type === 'conveyor') {
      const conveyor = brickConveyor([brick], 600, 960);
      surface(conveyor.belt, null, '#303840', 12);
      surface(conveyor.belt, null, '#8e969d', 7);
      surface(conveyor.teeth, '#adb4ba', '#303840', 2);
      surface(conveyor.arrows, '#303840');
    }
    if (type === 'springs') {
      const spring = brickSpring([brick], 600, 960, 0, 1.8);
      surface(spring.platform, '#a77a52', '#302015');
      surface(spring.grain, null, '#684128', .8);
      surface(spring.highlight, null, '#dfb47d', 1);
    }
    if (!fillBrick && crumbler) {
      for (const x of [43, 80, 117]) {
        ctx.save(); ctx.translate(x, 36); ctx.scale(.52, .52);
        ctx.fillStyle = '#d8c49b'; ctx.strokeStyle = '#17232c'; ctx.lineWidth = 2;
        ctx.fillRect(-9, -7, 18, 14); ctx.strokeRect(-9, -7, 18, 14);
        ctx.beginPath(); ctx.moveTo(3, -7); ctx.lineTo(0, -2); ctx.lineTo(4, 0); ctx.lineTo(0, 7);
        ctx.strokeStyle = '#392b20'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.restore();
      }
    }
  } else if (kind === 'enemy') {
    drawRobot({ type, x: 80, y: 42, distance: 0 });
  } else if (kind === 'weapon') {
    ctx.save(); ctx.translate(80, 40); ctx.scale(1.25, 1.25);
    if (WEAPONS[type].ropeDart) drawRopeDart(0, 0, WEAPONS[type].color, undefined, true);
    else drawWeapon(0, 0, type);
    ctx.restore();
  } else if (kind === 'item') {
    drawGameItem({ x: 80, y: 42, type });
  } else {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = kind === 'heart' ? '#ef9d9d' : '#000';
    ctx.font = kind === 'heart' ? '42px sans-serif' : '36px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.fillText(kind === 'heart' ? '♥' : FOODS[type].icon, 80, 42);
  }
  ctx = previous;
  return image;
}

function drawGuideTerrain(image, time) {
  const context = image.getContext('2d');
  context.setTransform(2, 0, 0, 2, 0, 0);
  context.clearRect(0, 0, 220, 110);
  globalThis.KoshiBrickVisuals.drawTerrain(context, {
    type: image.dataset.terrain,
    path: { nodes: [{ x: 5, y: 5 }, { x: 215, y: 5 }, { x: 215, y: 105 }, { x: 5, y: 105 }] },
  }, time);
}

function animateGuideTerrains(timestamp) {
  const containers = [guide.open ? '#guide-content' : null, levelInfoDialog.open ? '#level-info-graphics' : null]
    .filter(Boolean);
  if (!containers.length) return;
  for (const image of document.querySelectorAll(containers.map(root => `${root} .guide-terrain-picture`).join(', '))) {
    if (image.dataset.terrain !== 'ice') drawGuideTerrain(image, timestamp / 1000);
  }
}

function showGuideChapter(index) {
  guideIndex = index;
  const content = document.querySelector('#guide-content');
  const heading = document.createElement('h3');
  heading.id = 'guide-chapter'; heading.textContent = GUIDE[index].title;
  content.replaceChildren(heading);
  for (const [title, description, picture] of GUIDE[index].sections) {
    const section = document.createElement('section'), label = document.createElement('h4'), text = document.createElement('p');
    label.textContent = title; text.textContent = description;
    if (Array.isArray(picture)) {
      const visuals = document.createElement('div');
      visuals.className = 'guide-visuals';
      for (const id of picture) {
        const parts = id.split(':'), type = parts[1];
        const name = parts[0] === 'item' ? ITEMS[type].name
          : parts[0] === 'object' ? OBJECTS[type].name
          : parts[0] === 'weapon' ? WEAPONS[type].name
          : parts[0] === 'special' && type === 'toggle' ? ({ 1: 'Red / 1', 2: 'Green / 2', 4: 'Blue / 4' }[parts[2]])
          : parts[0] === 'special' ? parts.slice(2).join(' ') || type
          : type;
        const figure = document.createElement('figure'), caption = document.createElement('figcaption');
        caption.textContent = name.replaceAll('-', ' ');
        figure.append(guidePicture(id, caption.textContent), caption);
        visuals.append(figure);
      }
      section.append(visuals);
    } else if (picture) {
      if (picture.startsWith('terrain:')) section.className = 'guide-terrain-section';
      section.append(guidePicture(picture, title));
    }
    section.append(label, text); content.append(section);
  }
  content.scrollTop = 0;
  document.querySelector('#guide-topic').value = String(index);
  document.querySelector('#guide-page').textContent = `${index + 1} / ${GUIDE.length}`;
  document.querySelector('#guide-prev').disabled = index === 0;
  document.querySelector('#guide-next').disabled = index === GUIDE.length - 1;
}
for (const [index, chapter] of GUIDE.entries()) {
  const option = document.createElement('option');
  option.value = String(index); option.textContent = chapter.title;
  document.querySelector('#guide-topic').append(option);
}
document.querySelector('#title-help').addEventListener('click', () => {
  titleScreen.close();
  showGuideChapter(guideIndex);
  guide.showModal();
  document.querySelector('#guide-topic').focus({ preventScroll: true });
});
function closeGuide() {
  guide.close();
  titleScreen.showModal();
  document.querySelector('#title-help').focus({ preventScroll: true });
}
document.querySelector('#guide-close').addEventListener('click', closeGuide);
guide.addEventListener('cancel', event => { event.preventDefault(); closeGuide(); });
guide.addEventListener('keydown', event => {
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeGuide(); }
});
document.querySelector('#guide-topic').addEventListener('change', event => showGuideChapter(Number(event.target.value)));
document.querySelector('#guide-prev').addEventListener('click', () => showGuideChapter(guideIndex - 1));
document.querySelector('#guide-next').addEventListener('click', () => showGuideChapter(guideIndex + 1));
document.querySelector('#guide-practice').addEventListener('click', () => {
  const id = GUIDE[guideIndex].practice;
  startTutorial(LESSONS.findIndex(lesson => lesson.id === id));
});
function togglePause() {
  if (!game) return;
  if (game.state === 'playing') game.pause();
  else if (game.state === 'paused') game.resume();
  lastTime = null;
  syncUI();
}
document.addEventListener('keydown', event => {
  if (phaseTransition.busy) { event.preventDefault(); return; }
  if (titleScreen.open && event.code === 'Escape') {
    event.preventDefault();
    dismissTitle();
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  if (event.code === 'Escape' || (event.code === 'Space' && !['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName))) {
    event.preventDefault();
    togglePause();
  }
});
function isInstalledApp() {
  return window.matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches || navigator.standalone === true;
}
function autoPause() {
  if (cutscene.active) cutscene.paused = true;
  if (game?.state === 'playing') { game.pause(); syncUI(); }
  lastTime = null;
}
const installButton = document.getElementById('install-button');
if (installButton) installButton.addEventListener('click', autoPause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { autoPause(); checkpointAttempt(); }
});
window.addEventListener('pagehide', checkpointAttempt);
window.addEventListener('blur', () => {
  // Android's gesture UI can blur a visible installed app without leaving it.
  if (!isInstalledApp() || document.hidden) autoPause();
});

function installBackNavigation() {
  if (!isInstalledApp() || customLevel) return;
  function report(error) {
    console.error('Back navigation protection could not be enabled:', error);
    const message = document.querySelector('#level-error');
    message.textContent = `Back navigation protection could not be enabled: ${error.message}. Android Back may close the app.`;
    message.hidden = false;
  }
  function arm() {
    try {
      if (history.state?.koshiBackGuard === true) return;
      // Create the guard during real input so Chromium does not skip it.
      history.replaceState({ ...history.state, koshiBackGuard: false }, '');
      history.pushState({ ...history.state, koshiBackGuard: true }, '');
    } catch (error) {
      report(error);
    }
  }
  let returning = false;
  window.navigation?.addEventListener('navigate', event => {
    if (returning || event.navigationType !== 'traverse' || !event.cancelable || !event.destination.sameDocument) return;
    const current = history.state?.koshiBackGuard;
    if (typeof current !== 'boolean' || event.destination.url !== window.location.href) return;
    // Cancel before history/scroll/focus changes, rather than navigating back
    // and forward through the browser's visual transition.
    event.preventDefault();
  });
  function restore() {
    if (history.state?.koshiBackGuard !== false || returning) return;
    try {
      returning = true;
      // Never push from popstate: Chromium skips entries created after a traversal
      // without fresh user activation. Reuse the original, activated forward entry.
      history.forward();
    } catch (error) {
      returning = false;
      report(error);
    }
  }
  window.addEventListener('popstate', () => {
    if (history.state?.koshiBackGuard === true) returning = false;
    else restore();
  });
  for (const type of ['pointerdown', 'keydown', 'click']) {
    window.addEventListener(type, event => {
      if (!event.isTrusted || returning) return;
      if (history.state?.koshiBackGuard === false) restore();
      else arm();
    }, { capture: true });
  }
  restore();
}

function line(points, color, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
}

function drawCat(x, y, now, damageProgress = null, boostReady = false, expression = null) {
  const playerCharacter = typeof game !== 'undefined' && game?.cat?.x === x && game?.cat?.y === y;
  if (expression === null && typeof game !== 'undefined' && game?.cat?.x === x && game?.cat?.y === y) {
    expression = game.cookieActive ? 'eating' : game.cookieLickUntil > game.elapsed ? 'licking' : null;
  }
  const healthExpression = playerCharacter && expression === null && game.hearts <= 2 ? game.hearts : null;
  const laserEyes = playerCharacter && game.catLadyLaserOwner;
  ctx.save();
  ctx.translate(x, y);
  const hurt = damageProgress !== null;
  const darkRed = hurt && Math.floor(damageProgress * 4) % 2 === 0;
  const fur = hurt ? darkRed ? '#dc626b' : '#f2a0a5' : '#abb5bd';
  const stripes = hurt ? '#923c49' : '#596571';
  ctx.shadowColor = '#0008'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
  ctx.fillStyle = fur;
  const sawAge = game.sawStartedAt == null || game.cat.x !== x || game.cat.y !== y ? null : now - game.sawStartedAt;
  const sawGrowth = sawAge === null ? 0 : 1;
  if (sawAge !== null) {
    ctx.save();
    ctx.rotate(-Math.PI / 2 + Math.max(0, sawAge) * 36);
    traceSawBlade(ctx, 23, sawGrowth);
    ctx.fillStyle = fur; ctx.strokeStyle = '#53616d'; ctx.lineWidth = 1.5;
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  const bodyScale = game.cat.radius / 23;
  ctx.scale(bodyScale, bodyScale);
  ctx.save(); ctx.globalAlpha *= 1 - sawGrowth;
  ctx.beginPath();
  ctx.moveTo(-20, -8); ctx.lineTo(-22, -32); ctx.lineTo(-6, -21);
  ctx.lineTo(7, -21); ctx.lineTo(23, -32); ctx.lineTo(21, -7);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.arc(0, 0, 23, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.save(); ctx.globalAlpha *= 1 - sawGrowth;
  ctx.fillStyle = hurt ? '#f6b3b8' : '#d6a4a4';
  ctx.beginPath(); ctx.moveTo(-18, -15); ctx.lineTo(-19, -25); ctx.lineTo(-11, -19); ctx.fill();
  ctx.beginPath(); ctx.moveTo(13, -19); ctx.lineTo(20, -25); ctx.lineTo(18, -14); ctx.fill();
  ctx.restore();
  line([[-10, -20], [-7, -13]], stripes, 4);
  line([[0, -22], [0, -14]], stripes, 4);
  line([[10, -20], [7, -13]], stripes, 4);
  line([[-22, -3], [-16, 0]], stripes, 3);
  line([[22, -3], [16, 0]], stripes, 3);
  ctx.fillStyle = hurt ? darkRed ? '#f2a0a5' : '#ffd3d5' : '#eff2ed';
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(-3, -5, -4, 7); ctx.quadraticCurveTo(0, 12, 4, 7); ctx.quadraticCurveTo(3, -5, 0, -12); ctx.fill();
  ctx.fillStyle = '#26323a';
  const ember = `rgb(236,${Math.round(72 + (Math.sin(now * Math.PI * 2 / 1.8) + 1) * 40)},36)`;
  const blink = !hurt && !boostReady && now % 5.5 > 5.3;
  ctx.save();
  if (boostReady) {
    ctx.fillStyle = ember; ctx.shadowColor = '#ec4824'; ctx.shadowBlur = 12;
  }
  for (const eye of [-9, 9]) {
    if (expression === 'lost') {
      line([[eye - 4, -7], [eye + 4, 1]], '#26323a', 3);
      line([[eye + 4, -7], [eye - 4, 1]], '#26323a', 3);
    } else if (expression === 'won') {
      ctx.beginPath(); ctx.arc(eye, -1, 3.5, Math.PI, Math.PI * 2); ctx.strokeStyle = '#26323a'; ctx.stroke();
    } else if (laserEyes) {
      ctx.fillStyle = '#26323a';
      ctx.beginPath(); ctx.ellipse(eye, -7.5, 6.5, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eff2ed';
      ctx.beginPath(); ctx.ellipse(eye - 1.8, -10.5, 1.7, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.ellipse(eye, -3, boostReady ? 3.2 : 2.3, blink ? .7 : boostReady ? 4.2 : 3.2, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  if (healthExpression === 1) {
    line([[-12, 1], [-9, 3], [-6, 1]], '#596571', 1.5);
    line([[6, 1], [9, 3], [12, 1]], '#596571', 1.5);
  }
  if (hurt && !laserEyes) {
    line([[-14, -12], [-6, -8]], '#672c39', 2.5);
    line([[6, -8], [14, -12]], '#672c39', 2.5);
  }
  ctx.fillStyle = hurt ? '#ab4759' : '#bd8d93';
  ctx.beginPath(); ctx.moveTo(-4, 5); ctx.lineTo(4, 5); ctx.lineTo(0, 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#34414a'; ctx.lineWidth = 1.7;
  ctx.beginPath();
  if (expression === 'won') {
    ctx.moveTo(-8, 10); ctx.quadraticCurveTo(0, 15, 8, 10);
    ctx.quadraticCurveTo(0, 28 + Math.sin(now * 10) * 2, -8, 10);
    ctx.fillStyle = '#632d38'; ctx.fill();
  } else if (boostReady) {
    ctx.save();
    ctx.fillStyle = '#6b1714'; ctx.strokeStyle = ember;
    ctx.shadowColor = '#ec4824'; ctx.shadowBlur = 14; ctx.lineWidth = 2;
    ctx.ellipse(0, 15, 8, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ember;
    ctx.beginPath(); ctx.ellipse(0, 17, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (expression === 'eating') {
    ctx.fillStyle = '#572b35';
    ctx.beginPath(); ctx.ellipse(0, 15, 11, 12 + Math.sin(now * 18) * 1.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f18b9d';
    ctx.beginPath(); ctx.ellipse(0, 21, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
  } else if (hurt || expression === 'lost') {
    ctx.moveTo(-8, 16); ctx.quadraticCurveTo(0, 7, 8, 16);
  } else if (healthExpression === 2) {
    ctx.moveTo(-8, 12); ctx.lineTo(8, 12);
  } else if (healthExpression === 1) {
    ctx.moveTo(-8, 12); ctx.quadraticCurveTo(0, 5, 8, 12);
  } else if (expression === 'licking') {
    ctx.moveTo(-8, 12); ctx.quadraticCurveTo(0, 19, 8, 12);
    ctx.stroke();
    const tip = 23 + Math.sin(now * 12) * 2;
    ctx.fillStyle = '#e84b58';
    ctx.beginPath(); ctx.moveTo(-1, 16);
    ctx.bezierCurveTo(-2, tip, 3, tip + 2, 5, 18);
    ctx.quadraticCurveTo(6, 15, 3, 16); ctx.closePath(); ctx.fill();
  } else {
    ctx.moveTo(0, 9); ctx.quadraticCurveTo(-4, 16, -8, 11); ctx.moveTo(0, 9); ctx.quadraticCurveTo(4, 16, 8, 11);
  }
  if (!boostReady) ctx.stroke();
  if (expression === 'won') {
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#eff2ed';
    ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(-2, 10); ctx.lineTo(-4, 19); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, 10); ctx.lineTo(6, 10); ctx.lineTo(5, 16); ctx.lineTo(3, 16); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (!playerCharacter || !game.iceSkateActive) {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; i++) line([[sign * 13, 5 + i * 2], [sign * (34 - Math.abs(i - 1.5)), -2 + i * 7]], hurt ? '#ffd3d5' : '#d7dfdc', 1.2);
    }
  }
  ctx.restore();
}

function drawCatShield(x, y, color, scale = 1, fillOpacity = 1) {
  const shades = {
    '#ed5555': ['#ffc2b8', '#ed5555', '#a82f3b'],
    '#63d877': ['#d3ffb0', '#63d877', '#287b4b'],
    '#519eff': ['#c5e8ff', '#519eff', '#2958a2'],
  }[color];
  const strokeLine = (points, width) => {
    ctx.beginPath();
    points.forEach(([px, py], index) => index ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(-25, -34); ctx.lineTo(-14, -20); ctx.quadraticCurveTo(-9, -17, -6, -17);
  ctx.lineTo(0, -29); ctx.lineTo(6, -17); ctx.quadraticCurveTo(9, -17, 14, -20);
  ctx.lineTo(25, -34); ctx.lineTo(25, 13);
  ctx.quadraticCurveTo(24, 30, 8, 32); ctx.quadraticCurveTo(2, 34, 0, 42);
  ctx.quadraticCurveTo(-2, 34, -8, 32); ctx.quadraticCurveTo(-24, 30, -25, 13);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(-22, -30, 22, 36);
  gradient.addColorStop(0, shades[0]); gradient.addColorStop(.52, shades[1]); gradient.addColorStop(1, shades[2]);
  ctx.save(); ctx.globalAlpha *= fillOpacity; ctx.fillStyle = gradient; ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#17212a'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#17212a';
  for (const sign of [-1, 1]) {
    ctx.strokeStyle = '#17212a';
    strokeLine([[sign * 12, -5], [sign * 8, -10], [sign * 3, -5]], 2);
    strokeLine([[sign * 11, 2], [sign * 21, -3]], 1.7);
    strokeLine([[sign * 16, 8], [sign * 23, 8]], 1.7);
    strokeLine([[sign * 15, 14], [sign * 21, 19]], 1.7);
  }
  ctx.beginPath(); ctx.moveTo(-3, 2); ctx.lineTo(3, 2); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#17212a'; ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, 11);
  ctx.quadraticCurveTo(-7, 19, -12, 12); ctx.moveTo(0, 11);
  ctx.quadraticCurveTo(7, 19, 12, 12); ctx.stroke();
  ctx.restore();
}

function drawEquippedCatShield(x, y, radius, color) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.save(); ctx.fillStyle = color; ctx.globalAlpha *= .1; ctx.fill(); ctx.restore();
  ctx.shadowColor = color; ctx.shadowBlur = 12;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.stroke();
  ctx.shadowBlur = 0; ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffffffb0'; ctx.stroke();
  ctx.restore();
}

function updateEnding(seconds) {
  if (!ending || ending.game !== game || game.eightBallBeams?.length || document.hidden || document.querySelector('dialog[open]')) return;
  ending.elapsed = Math.min(ending.duration, ending.elapsed + Math.max(0, Math.min(seconds, .1)));
}

function endingPose(sequence, width, height) {
  const progress = Math.min(1, sequence.elapsed / sequence.duration);
  const cat = sequence.game.cat;
  const insideX = Math.max(40, Math.min(width - 40, cat.x));
  const insideY = Math.max(40, Math.min(height - 40, cat.y));
  const approach = Math.min(1, progress / .6);
  const slide = approach * approach * (3 - 2 * approach);
  const startX = sequence.offscreenDeath ? cat.x + (insideX - cat.x) * slide : insideX;
  const startY = sequence.offscreenDeath ? cat.y + (insideY - cat.y) * slide : insideY;
  if (sequence.state === 'won') {
    const approach = Math.max(0, (progress - .4) / .6);
    const eased = approach * approach * (3 - 2 * approach);
    const bounce = Math.sin(progress * Math.PI * 8) * (1 - progress);
    return {
      x: startX + (width / 2 - startX) * eased + bounce * 14,
      y: startY + (height / 2 - startY) * eased - Math.abs(bounce) * 22,
      scale: 1 + eased * 2.2, rotation: bounce * .12,
    };
  }
  return { x: startX, y: startY - Math.sin(progress * Math.PI) * 28, scale: 1, rotation: progress * Math.PI * 4 };
}

function drawGoalSpark(ctx, effect) {
  const progress = Math.max(0, Math.min(1, effect.age / effect.duration));
  const radius = 8 + progress * 34;
  ctx.save();
  ctx.globalAlpha *= 1 - progress;
  ctx.translate(effect.x, effect.y);
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    const inner = radius * (i % 2 ? .4 : .22);
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    ctx.strokeStyle = i % 2 ? '#ff9f43' : '#fff1a8';
    ctx.lineWidth = i % 2 ? 3 : 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawEightBallBeam(ctx, beam, cat) {
  const progress = Math.min(1, beam.age / beam.travel);
  const x = beam.x + (cat.x - beam.x) * progress;
  const y = beam.y + (cat.y - beam.y) * progress;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, 1 - (beam.age - progress * beam.travel) / .18);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(beam.x, beam.y); ctx.lineTo(x, y);
  ctx.strokeStyle = '#dd243b'; ctx.shadowColor = '#ff303e'; ctx.shadowBlur = 12; ctx.lineWidth = 8; ctx.stroke();
  ctx.strokeStyle = '#ffb2b9'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, progress < 1 ? 5 : 12, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe1e3'; ctx.fill();
  ctx.restore();
}

function drawEnding() {
  const camera = game.camera();
  const pose = endingPose({ ...ending, offscreenDeath: game.offscreenDeath,
    game: { cat: { x: game.cat.x - camera.x, y: game.cat.y - camera.y } } }, camera.width, camera.height);
  pose.x += camera.x; pose.y += camera.y;
  ctx.save(); ctx.translate(pose.x, pose.y); ctx.rotate(pose.rotation); ctx.scale(pose.scale, pose.scale);
  drawWornCape(game, 0, 0);
  drawCat(0, 0, ending.elapsed, null, false, ending.state);
  if (game.maskPickup) drawWornMask({ ...game, cat: { x: 0, y: 0 }, maskPickup: { ...game.maskPickup, x: 0, y: 0 } });
  if (game.sunglassesPickup) drawWornSunglasses({ ...game, cat: { x: 0, y: 0 },
    sunglassesPickup: { ...game.sunglassesPickup, x: 0, y: 0 } });
  if (game.boomHelmet && !game.boomHelmet.exploded) drawBoomHelmet(game, 0, 0);
  ctx.restore();
  if (game.boomHelmet?.exploded) drawBoomHelmet(game);
}

function powerupStreamRows(game) {
  const ended = ['won', 'lost'].includes(game.state);
  const active = [
    ['music', game.musicStreamStart, game.musicStreamUntil, game.musicPickup],
    ['sunglasses', game.sunglassesStart, game.sunglassesUntil, game.sunglassesPickup],
    ['cape', game.capeStart, game.capeUntil, game.capePickup],
    ['mask', game.maskUntil - 10, game.maskUntil, game.maskPickup],
    ['snail', game.snailStreamStart, game.snailStreamUntil, null],
  ].filter(([type, start, until, pickup]) => start != null && until > start
    && (ended ? (type === 'snail' ? game.snailStreamAge : pickup?.age) < until - start - 1e-9 : game.elapsed < until - 1e-9));
  return Object.fromEntries(active.map(([type], index) =>
    [type, Math.min(game.width, game.height) / 2 + (index - (active.length - 1) / 2) * 64]));
}

function robotDrawOrder(robots) {
  const isOctopus = enemy => enemy.type === 'robo-octopus-red' || enemy.type === 'robo-octopus-blue';
  const goalies = robots.filter(enemy => enemy.type === 'goalie').sort((a, b) => a.y - b.y);
  const octopi = robots.filter(isOctopus).sort((a, b) => a.y - b.y);
  let goalieIndex = 0, octopusIndex = 0;
  return robots.map(enemy => enemy.type === 'goalie' ? goalies[goalieIndex++]
    : isOctopus(enemy) ? octopi[octopusIndex++] : enemy);
}

function turretDomeRotation(turret) {
  return Math.atan2(turret.direction.y, turret.direction.x) - Math.PI / 2;
}

function drawTurretBase(context, turret, opacity = 1) {
  context.save();
  context.globalAlpha *= opacity;
  const radius = turret.domeRadius;
  const rotation = turretDomeRotation(turret);
  context.translate(turret.anchor.x, turret.anchor.y);
  context.rotate(rotation);
  context.fillStyle = 'rgba(61, 150, 214, .42)';
  context.strokeStyle = '#a8dcf4';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(radius, 0);
  context.arc(0, 0, radius, 0, Math.PI);
  context.closePath();
  context.fill();
  context.stroke();
  context.restore();

  const barrelBase = {
    x: turret.anchor.x + turret.direction.x * radius,
    y: turret.anchor.y + turret.direction.y * radius,
  };
  const barrelEnd = {
    x: barrelBase.x + turret.aim.x * 36,
    y: barrelBase.y + turret.aim.y * 36,
  };
  context.save();
  context.globalAlpha *= opacity;
  context.lineCap = 'round';
  context.strokeStyle = '#29343b';
  context.lineWidth = 17;
  context.beginPath(); context.moveTo(barrelBase.x, barrelBase.y); context.lineTo(barrelEnd.x, barrelEnd.y); context.stroke();
  context.strokeStyle = '#8b969d';
  context.lineWidth = 10;
  context.beginPath(); context.moveTo(barrelBase.x, barrelBase.y); context.lineTo(barrelEnd.x, barrelEnd.y); context.stroke();
  context.fillStyle = '#c4cbd0';
  context.beginPath(); context.arc(barrelEnd.x, barrelEnd.y, 5, 0, Math.PI * 2); context.fill();
  context.restore();
}

function drawTurretReadout(context, turret, opacity = 1) {
  const side = { x: turret.direction.y, y: -turret.direction.x };
  const x = turret.anchor.x + turret.direction.x * 26 + side.x * 16;
  const y = turret.anchor.y + turret.direction.y * 26 + side.y * 16;
  context.save();
  context.globalAlpha *= opacity;
  context.fillStyle = '#142532dd';
  context.strokeStyle = '#c6e8f7';
  context.lineWidth = 2;
  context.beginPath(); context.arc(x, y, 13, 0, Math.PI * 2); context.fill(); context.stroke();
  context.fillStyle = '#fff';
  context.font = 'bold 15px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(turret.shotsRemaining), x, y + .5);
  context.restore();
}

function drawTurretTimer(context, turret, opacity = 1) {
  const fraction = Math.max(0, Math.min(1, turret.remaining / 10));
  if (!fraction) return;
  context.save();
  context.globalAlpha *= opacity;
  context.translate(turret.anchor.x, turret.anchor.y);
  context.rotate(turretDomeRotation(turret));
  context.beginPath();
  context.moveTo(turret.domeRadius, 0);
  context.arc(0, 0, turret.domeRadius, 0, Math.PI * fraction);
  context.strokeStyle = turret.type === 'laser' ? '#3b82f6' : '#ff4545';
  context.lineWidth = 6;
  context.lineCap = 'round';
  context.shadowColor = turret.type === 'laser' ? '#60a5fa' : '#ff3030';
  context.shadowBlur = 9;
  context.stroke();
  context.restore();
}

function drawTurretOnscreenCounter(context, turret, opacity = 1) {
  drawTurretReadout(context, turret, opacity);
  drawTurretTimer(context, turret, opacity);
}

function drawClippedToTurret(context, turret, draw) {
  context.save();
  const rotation = turretDomeRotation(turret);
  context.translate(turret.anchor.x, turret.anchor.y);
  context.rotate(rotation);
  context.beginPath();
  context.moveTo(turret.domeRadius, 0);
  context.arc(0, 0, turret.domeRadius, 0, Math.PI);
  context.closePath();
  context.clip();
  context.rotate(-rotation);
  context.translate(-turret.anchor.x, -turret.anchor.y);
  draw();
  context.restore();
}

function drawTurretRim(context, turret, opacity = 1) {
  context.save();
  context.globalAlpha *= opacity;
  context.translate(turret.anchor.x, turret.anchor.y);
  context.rotate(turretDomeRotation(turret));
  context.beginPath();
  context.moveTo(turret.domeRadius, 0);
  context.arc(0, 0, turret.domeRadius, 0, Math.PI);
  context.closePath();
  context.strokeStyle = '#d1d8dc';
  context.lineWidth = 3;
  context.stroke();
  context.restore();
}

function drawLaserBeam(context, beam, hazard = false) {
  context.lineCap = 'round';
  context.shadowColor = hazard ? '#ff4545' : '#7dd3fc'; context.shadowBlur = 20;
  context.strokeStyle = context.shadowColor; context.lineWidth = 10;
  context.beginPath(); context.moveTo(beam.start.x, beam.start.y); context.lineTo(beam.end.x, beam.end.y); context.stroke();
  context.shadowBlur = 0;
  context.strokeStyle = hazard ? '#ffd1c7' : '#e0f2fe'; context.lineWidth = 3;
  context.beginPath(); context.moveTo(beam.start.x, beam.start.y); context.lineTo(beam.end.x, beam.end.y); context.stroke();
}

function drawHazards(context, camera = null) {
  for (const arrow of game.sharpshooterArrows) {
    if (camera && !cameraBoundsVisible(camera, arrow.x, arrow.y, 0, 0, 24)) continue;
    context.save(); context.translate(arrow.x, arrow.y); context.rotate(arrow.angle);
    context.strokeStyle = '#79532c'; context.lineWidth = 3;
    context.beginPath(); context.moveTo(-14, 0); context.lineTo(9, 0); context.stroke();
    context.fillStyle = '#d9dce0';
    context.beginPath(); context.moveTo(SHARPSHOOTER_BOW.projectileTip, 0); context.lineTo(7, -4); context.lineTo(7, 4); context.closePath(); context.fill();
    context.fillStyle = '#ff77ba';
    context.beginPath(); context.moveTo(-13, 0); context.lineTo(-18, -4); context.lineTo(-15, 0);
    context.lineTo(-18, 4); context.closePath(); context.fill();
    context.restore();
  }
  for (const fireball of game.octopusFireballs ?? []) {
    if (camera && !cameraBoundsVisible(camera, fireball.x, fireball.y, 0, 0, 24)) continue;
    context.save(); context.translate(fireball.x, fireball.y);
    context.rotate(Math.atan2(fireball.vy, fireball.vx));
    const flicker = 1 + Math.sin(game.elapsed * 30 + fireball.x) * .12;
    context.shadowColor = '#ff5324'; context.shadowBlur = 14;
    context.fillStyle = '#ff8c42';
    context.beginPath(); context.moveTo(2, -6 * flicker);
    context.quadraticCurveTo(-16 * flicker, 0, 2, 6 * flicker);
    context.closePath(); context.fill();
    context.fillStyle = '#e63c1e';
    context.beginPath(); context.arc(2, 0, 8, 0, Math.PI * 2); context.fill();
    context.shadowBlur = 0;
    context.fillStyle = '#ffd8a8';
    context.beginPath(); context.arc(3.5, 0, 4, 0, Math.PI * 2); context.fill();
    context.restore();
  }
  const visible = (x, y, w = 0, h = 0, margin = 32) => !camera || cameraBoundsVisible(camera, x, y, w, h, margin);
  for (const beam of game.hazardBeams) {
    if (!visible(Math.min(beam.start.x, beam.end.x), Math.min(beam.start.y, beam.end.y),
      Math.abs(beam.end.x - beam.start.x), Math.abs(beam.end.y - beam.start.y))) continue;
    context.save(); drawLaserBeam(context, beam, true); context.restore();
  }
  const flameGroups = new Map();
  for (const part of game.hazardFlames) {
    if (!flameGroups.has(part.id)) flameGroups.set(part.id, []);
    flameGroups.get(part.id).push(part);
  }
  for (const parts of flameGroups.values()) {
    if (!parts.some(part => visible(part.x, part.y, part.w, part.h))) continue;
    drawFlameHazard(context, parts, game.elapsed);
  }
  for (const missile of game.hazardMissiles) {
    if (!visible(missile.x, missile.y)) continue;
    context.save(); context.translate(missile.x, missile.y); context.rotate(missile.angle);
    context.fillStyle = '#ffb52e';
    context.beginPath(); context.moveTo(-12, -4); context.lineTo(-22 - Math.sin(game.elapsed * 30) * 3, 0); context.lineTo(-12, 4); context.closePath(); context.fill();
    context.fillStyle = '#df4141'; context.strokeStyle = '#17212a'; context.lineWidth = 1.5;
    context.beginPath(); context.moveTo(-10, -4); context.lineTo(-15, -11); context.lineTo(0, -6);
    context.lineTo(0, 6); context.lineTo(-15, 11); context.lineTo(-10, 4); context.closePath(); context.fill(); context.stroke();
    context.fillStyle = '#aeb7bd';
    context.beginPath(); context.moveTo(-12, -5); context.lineTo(5, -5);
    context.quadraticCurveTo(18, 0, 5, 5); context.lineTo(-12, 5); context.closePath(); context.fill(); context.stroke();
    context.restore();
  }
  for (const effect of game.hazardExplosions) {
    if (!visible(effect.x, effect.y, 0, 0, 100)) continue;
    const progress = effect.age / .42;
    context.save(); context.globalAlpha *= 1 - progress;
    context.fillStyle = '#ff693c55'; context.strokeStyle = '#ffb35a'; context.lineWidth = 3 * (1 - progress);
    context.beginPath(); context.arc(effect.x, effect.y, 12 + progress * 50, 0, Math.PI * 2); context.fill(); context.stroke();
    context.restore();
  }
}

function drawCatLadyLasers(context, game) {
  for (const enemy of game.robots) {
    if (enemy.type !== 'robo-cat-lady') continue;
    const lit = enemy.catLadyBeam;
    if (!lit && (enemy.catLadyState !== 'aim' || enemy.asleep || enemy.afraid || enemy.dormant)) continue;
    const { start, end, extendsPastTip } = lit ?? game.catLadyLaser(enemy);
    const progress = lit ? 1 : Math.min(1, enemy.catLadyTime / CAT_LADY_POINTER.charge);
    context.save();
    if (extendsPastTip) {
      context.lineCap = 'round'; context.setLineDash([.2, 7]);
      context.lineWidth = .8 + 2.4 * progress;
      context.strokeStyle = `rgba(255, ${35 + Math.round(65 * progress)}, ${35 + Math.round(65 * progress)}, ${.25 + .7 * progress})`;
      context.shadowColor = '#ff2727'; context.shadowBlur = 8 * progress;
      context.beginPath(); context.moveTo(start.x, start.y); context.lineTo(end.x, end.y); context.stroke();
    }
    if (lit) {
      context.fillStyle = '#ff3535'; context.shadowColor = '#ff2525'; context.shadowBlur = 12;
      context.beginPath();
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8;
        const radius = i % 2 ? 4.5 : i % 4 ? 9 : 13;
        const x = end.x + Math.cos(angle) * radius, y = end.y + Math.sin(angle) * radius;
        if (i === 0) context.moveTo(x, y); else context.lineTo(x, y);
      }
      context.closePath(); context.fill();
    }
    context.restore();
  }
}

function drawTurretEffects(context, camera = null) {
  for (const projectile of game.turretProjectiles) {
    if (camera && !cameraBoundsVisible(camera, projectile.x, projectile.y, 0, 0, 32)) continue;
    context.save();
    context.shadowColor = '#ff453a';
    context.shadowBlur = 18;
    context.fillStyle = '#ff5142';
    context.beginPath(); context.arc(projectile.x, projectile.y, 7, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#ffd27d';
    context.beginPath(); context.arc(projectile.x - 2, projectile.y - 2, 2.5, 0, Math.PI * 2); context.fill();
    context.restore();
  }
  for (const effect of game.turretEffects) {
    if (camera) {
      const visible = effect.type === 'laser'
        ? cameraBoundsVisible(camera, Math.min(effect.start.x, effect.end.x), Math.min(effect.start.y, effect.end.y),
          Math.abs(effect.end.x - effect.start.x), Math.abs(effect.end.y - effect.start.y), 32)
        : cameraBoundsVisible(camera, effect.x, effect.y, 0, 0, effect.radius ?? 100);
      if (!visible) continue;
    }
    const progress = effect.age / (effect.type === 'laser' ? .18 : .42);
    context.save();
    context.globalAlpha *= 1 - progress;
    if (effect.type === 'laser') {
      drawLaserBeam(context, effect);
    } else {
      const radius = effect.radius ? effect.radius * (.14 + progress * .86) : 12 + progress * 75;
      context.fillStyle = '#ff693c55';
      context.beginPath(); context.arc(effect.x, effect.y, radius, 0, Math.PI * 2); context.fill();
      context.strokeStyle = '#ffb35a'; context.lineWidth = 3 * (1 - progress);
      context.beginPath(); context.arc(effect.x, effect.y, radius * .7, 0, Math.PI * 2); context.stroke();
    }
    context.restore();
  }
}

function cameraBoundsVisible(camera, x, y, width = 0, height = 0, margin = 0) {
  return x + width >= camera.x - margin && x <= camera.x + camera.width + margin
    && y + height >= camera.y - margin && y <= camera.y + camera.height + margin;
}

function drawMoonWater() {
  for (const tide of game.moonTides) {
    ctx.save();
    ctx.fillStyle = '#722cbd';
    for (const rect of game.moonWaterRects(tide)) ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    const { left, right, top, bottom } = tide.depths;
    const p = tide.progress;
    if (p > 0) {
      ctx.strokeStyle = `rgba(217,150,255,${.6 + Math.sin(game.elapsed * 4) * .15})`;
      ctx.lineWidth = 1.5;
      const x1 = left * p, x2 = game.width - right * p;
      const y1 = top * p, y2 = game.height - bottom * p;
      const edges = [
        [x1, y1, x2, y1, 0, -1], [x2, y1, x2, y2, 1, 0],
        [x2, y2, x1, y2, 0, 1], [x1, y2, x1, y1, -1, 0],
      ];
      for (const [ax, ay, bx, by, nx, ny] of edges) {
        const length = Math.hypot(bx - ax, by - ay), steps = Math.ceil(length / 8);
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = i / steps, distance = t * length;
          // Keep the ripples inside the damaging water band.
          const ripple = (3 + Math.sin(distance * .1 - game.elapsed * 3) * 1.3
            + Math.sin(distance * .23 + game.elapsed * 2) * .5) * Math.min(1, p * 8) * Math.sin(t * Math.PI);
          const x = ax + (bx - ax) * t + nx * ripple;
          const y = ay + (by - ay) * t + ny * ripple;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function render(now) {
  const WIDTH = game.width, HEIGHT = game.height;
  const camera = game.camera();
  const visible = (entity, margin = 96) => !game.level.autoscroll
    || cameraBoundsVisible(camera, entity.x, entity.y, 0, 0,
      margin + Math.max(entity.radius ?? 0, entity.width ?? 0, entity.height ?? 0));
  const visibleRobot = enemy => visible(enemy, enemy.type === 'snake' ? 240 : 96);
  const visibleRobots = game.robots.filter(visibleRobot);
  const ratioX = canvas.width / camera.width, ratioY = canvas.height / camera.height;
  for (const context of [boardCtx, actorCtx]) {
    context.setTransform(ratioX, 0, 0, ratioY, -camera.x * ratioX, -camera.y * ratioY);
  }
  const bricks = document.querySelector('#bricks');
  bricks.style.width = `${WIDTH / camera.width * 100}%`;
  bricks.style.height = `${HEIGHT / camera.height * 100}%`;
  bricks.style.transform = `translate(${-camera.x / camera.width * board.clientWidth}px, ${-camera.y / camera.height * board.clientHeight}px)`;
  for (const { brick, button, members } of buttons) button.inert = !game.brickVisible(brick, members);
  ctx = boardCtx;
  ctx.clearRect(camera.x, camera.y, camera.width, camera.height);
  drawMoonWater();
  for (const terrain of game.terrains) globalThis.KoshiBrickVisuals.drawTerrain(ctx, terrain, game.elapsed);
  for (const track of game.catTracks) globalThis.KoshiBrickVisuals.drawCatTrack(ctx, track);
  for (const fence of game.barrierSegments()) {
    const endX = fence.x + fence.nx * fence.length, endY = fence.y + fence.ny * fence.length;
    if (!game.level.autoscroll || cameraBoundsVisible(camera, Math.min(fence.x, endX), Math.min(fence.y, endY),
      Math.abs(endX - fence.x), Math.abs(endY - fence.y), 32)) drawBarrier(ctx, fence);
  }
  ctx.fillStyle = '#273941';
  for (let x = 60 + Math.max(0, Math.floor((camera.x - 60) / 30)) * 30; x < Math.min(WIDTH, camera.x + camera.width); x += 30) for (let y = 60 + Math.max(0, Math.floor((camera.y - 60) / 30)) * 30; y < Math.min(HEIGHT, camera.y + camera.height); y += 30) {
    ctx.beginPath(); ctx.arc(x, y, .8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#9dbb9e09'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(WIDTH / 2, HEIGHT / 2, 112, 0, Math.PI * 2); ctx.stroke();
  for (const circle of game.catCircles) if (visible(circle)) drawCatCircle(ctx, circle);
  for (const obstruction of game.obstructions) if (visible(obstruction)) {
    drawAppearingObstruction(obstruction, shot =>
      drawEmergingShot(shot, shot.color ?? OBJECTS[shot.type].color, emerging => drawObstruction(ctx, emerging)));
  }
  for (const effect of game.obstructionDestructions) if (visible(effect, 160)) drawObstructionDestruction(ctx, effect);
  const streamRows = powerupStreamRows(game);
  drawMusicStream(game, streamRows.music);
  drawSunglassesStream(game, streamRows.sunglasses);
  drawCapeStream(game, streamRows.cape);
  drawMaskStream(game, streamRows.mask);
  if (game.snailStreamStart != null) drawSnailStream(game, streamRows.snail);
  ctx.font = '10px "DM Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#79918d44';
  ctx.fillText('K O S H I ’ S   Q U E S T', WIDTH / 2, HEIGHT - 67);
  const trajectory = game.trajectory();
  if (trajectory.length) {
    ctx.setLineDash([5, 7]);
    line(trajectory, '#d3ef8b26', 2.5);
    ctx.setLineDash([]);
  }
  for (const toast of game.bossProjectiles) {
    if (toast.type === 'frog-slime' || !visible(toast)) continue;
    ctx.save(); ctx.translate(toast.x, toast.y); ctx.rotate(toast.angle);
    ctx.fillStyle = toast.blue ? '#397bd4' : toast.burnt ? '#201919' : '#d39648';
    ctx.strokeStyle = toast.blue ? '#214679' : toast.burnt ? '#5f3c2d' : '#7a4726'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-11, -12, 22, 24, [7, 7, 2, 2]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = toast.blue ? '#83b9ff' : toast.burnt ? '#090909' : '#f0c77e'; ctx.fillRect(-7, -7, 14, 15);
    ctx.restore();
  }
  for (const effect of game.frogEffects) if (visible(effect, 150)) drawFrogEffect(effect);
  if (game.state === 'playing' && (game.cat.vx || game.cat.vy)) {
    trail.push({ x: game.cat.x, y: game.cat.y, born: now });
  }
  trail = trail.filter(point => now - point.born < .22);
  for (const cue of game.spawnCues) if (visible(cue)) drawSpawnCue(cue);
  for (const food of game.food) {
    if (!visible(food)) continue;
    const left = Math.max(0, (food.expires - game.elapsed) / food.lifetime);
    ctx.save(); ctx.translate(food.x, food.y);
    ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(0, 17, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
    drawFoodBadge(food.type);
    ctx.fillStyle = '#10191f'; ctx.fillRect(-16, -28, 32, 5);
    ctx.fillStyle = left < .25 ? '#ff5a4a' : '#b8ff3c'; ctx.fillRect(-15, -27, 30 * left, 3);
    ctx.restore();
  }
  for (const item of game.items) {
    if (!visible(item)) continue;
    drawGameItem(item);
    drawObjectLifetime(item);
  }
  for (const bubble of game.bubbles) if (visible(bubble)) drawEmergingShot(bubble, SLIMES[bubble.color].color, drawBubble);
  for (const heart of game.healing) {
    if (!visible(heart)) continue;
    ctx.fillStyle = '#ef9d9d'; ctx.font = '30px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('♥', heart.x, heart.y + 10);
  }
  for (const item of game.weapons) {
    if (!visible(item)) continue;
    if (WEAPONS[item.type].ropeDart) drawRopeDart(item.x, item.y, WEAPONS[item.type].color, undefined, true);
    else drawWeapon(item.x, item.y, item.type);
    drawObjectLifetime(item);
  }
  for (const enemy of game.robots) {
    for (const wave of enemy.waves ?? []) {
      if (!visible(wave, 16)) continue;
      const segments = game.fireWaveSegments(wave).filter(({ from, to }) => !game.level.autoscroll
        || cameraBoundsVisible(camera, Math.min(from[0], to[0]), Math.min(from[1], to[1]),
          Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]), 16));
      if (segments.length) drawFireWave(segments, wave.radius);
    }
  }
  ctx = actorCtx;
  ctx.clearRect(camera.x, camera.y, camera.width, camera.height);
  drawScramblerTransition(game, camera);
  const goalBricks = game.bricks.filter(brick => brick.kind === 'goal' && brick.absorbedBy === null);
  if (goalBricks.length) {
    const parts = game.brickParts();
    for (const brick of goalBricks) {
      const members = parts.filter(part => part.id === brick.id);
      if (game.level.autoscroll && !members.some(part => cameraBoundsVisible(camera, part.x, part.y, part.w, part.h, 32))) continue;
      drawGoal(ctx, members,
        game.sunglassesActive ? `hsl(${game.elapsed * 140 % 360}, 85%, 70%)` : null, brick.goalTeam);
    }
  }
  for (const fly of game.frogFlies) if (visible(fly)) drawFrogFly(fly);
  for (const enemy of robotDrawOrder(visibleRobots)) {
    if (enemy.type === 'tom-frog') continue;
    if (enemy.type === 'robo-trash-bin' && enemy.binState === 'pour' && enemy.binPourPoint) {
      const angle = (enemy.binAngle ?? 0) + Math.PI / 2;
      const x = enemy.x + Math.sin(angle) * 21;
      const y = enemy.y - Math.cos(angle) * 21;
      const nx = -Math.sin(enemy.binAngle ?? 0), ny = Math.cos(enemy.binAngle ?? 0);
      const length = Math.max(0, (enemy.binPourPoint.x - x) * nx + (enemy.binPourPoint.y - y) * ny);
      ctx.save();
      ctx.strokeStyle = ctx.fillStyle = SLIMES[enemy.binColor].color;
      ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + nx * length, y + ny * length); ctx.stroke();
      for (let i = 0; i < 10; i++) {
        const progress = ((enemy.binPourTime ?? 0) * .8 + i / 10) % 1;
        const spread = Math.sin(i * 2.4 + (enemy.binPourTime ?? 0) * 5) * 5;
        ctx.beginPath();
        ctx.arc(x + nx * length * progress - ny * spread,
          y + ny * length * progress + nx * spread, 5 + i % 3 * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawRobot(enemy, null, game.enemyDamageProgress(enemy), game.terrains);
    if (enemy.asleep && !(enemy.shockedUntil > game.elapsed)) {
      ctx.save(); ctx.fillStyle = '#d7c3ff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Z z', enemy.x + 19, enemy.y - enemy.radius - 6); ctx.restore();
    }
  }
  for (const enemy of robotDrawOrder(game.enemyDeaths.filter(visibleRobot))) if (enemy.type !== 'tom-frog') drawEnemyDeath(enemy);
  for (const enemy of game.robots) for (const bomb of enemy.bombs ?? []) {
    if (visible(bomb, Math.max(96, bomb.blastRadius ?? 0))) drawBomb(bomb);
  }
  for (const pickup of game.pickups.filter(pickup => pickup.kind === 'food')) {
    if (!visible(pickup)) continue;
    const age = pickup.age;
    ctx.fillStyle = `rgba(211,239,139,${1 - age / .8})`;
    ctx.font = 'bold 19px "Space Grotesk", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`+${pickup.value}`, pickup.x, pickup.y - 20 - age * 45);
  }
  // Tom stands above the brick layer; his tongue and slime then leave his mouth on top of him.
  const frogs = visibleRobots.filter(enemy => enemy.type === 'tom-frog');
  for (const enemy of frogs) drawRobot(enemy, null, game.enemyDamageProgress(enemy));
  for (const enemy of game.enemyDeaths) if (enemy.type === 'tom-frog' && visibleRobot(enemy)) drawEnemyDeath(enemy);
  for (const enemy of frogs) if (enemy.tongue) drawFrogTongue(enemy.tongue);
  for (const toast of game.bossProjectiles) if (toast.type === 'frog-slime' && visible(toast)) drawFrogSlimeBall(toast);
  for (const enemy of robotDrawOrder(visibleRobots)) {
    const carriedItems = enemy.carriesItem ? [enemy.carriesItem] : [
      ...(enemy.carriesCatBlock ? ['cat-block'] : []),
      ...(enemy.carriesKey ? ['key'] : []),
    ];
    for (const [index, type] of carriedItems.entries()) {
      ctx.save();
      const side = carriedItems.length > 1 && index === 0 ? -1 : 1;
      ctx.translate(enemy.x + side * enemy.radius, enemy.y - enemy.radius - 10);
      ctx.scale(.72, .72);
      if (Object.hasOwn(WEAPONS, type)) drawWeapon(0, 0, type);
      else drawGameItem({ x: 0, y: 0, type, keysRequired: 1 });
      ctx.restore();
    }
  }
  for (const enemy of visibleRobots) if (enemy.type === 'robo-cow') drawCowGrass(enemy);
  const drawContainerContent = type => {
    if (WEAPONS[type]?.ropeDart) drawRopeDart(0, 0, WEAPONS[type].color, undefined, true);
    else if (Object.hasOwn(WEAPONS, type)) drawWeapon(0, 0, type);
    else drawGameItem({ x: 0, y: 0, type, keysRequired: 1 });
  };
  for (const ball of game.soccerBalls ?? []) {
    if (visible(ball, ball.yarnTrail ? YARN_TRAIL_LENGTH + 4 : undefined)) drawSoccerBall(ctx, ball, drawContainerContent, game.elapsed);
  }
  for (const effect of game.yarnUnravels ?? []) if (visible(effect)) drawYarnUnravel(ctx, effect);
  for (const item of game.itemCases) if (visible(item)) {
    drawItemCase(ctx, item, drawContainerContent);
  }
  for (const effect of game.glassBreaks) if (visible(effect, 180)) drawGlassBreak(ctx, effect);
  for (const effect of game.paintEffects) if (visible(effect, 150)) drawPaintSplash(ctx, effect);
  for (const bumper of game.bumpers ?? []) if (visible(bumper)) {
    drawEmergingShot(bumper, OBJECTS[bumper.type]?.color ?? '#ffffff', shot => drawBumper(ctx, shot, game.elapsed));
  }
  for (const effect of game.goalEffects ?? []) if (visible(effect)) drawGoalSpark(ctx, effect);
  for (const effect of game.brickDestructions) {
    if (!game.level.autoscroll || effect.members.some(part => cameraBoundsVisible(camera, part.x, part.y, part.w, part.h, 40))) drawBrickDestructionSmoke(effect);
  }
  for (const effect of game.brickSplits ?? []) drawBrickSplitSmoke(effect);
  for (const drop of game.weaponDrops) if (visible(drop, 100)) drawWeaponDrop(drop);
  for (const drop of game.mittDrops) if (visible(drop, 100)) {
    drawEquipmentDrop(drop, () => {
      ctx.scale(.68, .68);
      drawMitt(ctx, ITEMS[drop.type]);
    });
  }
  for (const pickup of game.pickups) if (visible(pickup, 160)) drawPickupPop(pickup);
  for (const enemy of visibleRobots) {
    const remaining = enemy.shockedUntil - game.elapsed;
    if (remaining > 1e-9) {
      drawSoccerLightning(ctx, enemy.x, enemy.y, Math.max(10, Math.min(22, enemy.radius * .7)),
        remaining / SOCCER_SHOCK_DURATION);
    }
  }
  for (const beam of game.eightBallBeams ?? []) drawEightBallBeam(ctx, beam, game.cat);
  if (ending?.game === game && ending.state === game.state && !game.eightBallBeams?.length && !endingMotion.matches) {
    for (const effect of game.brickStamps ?? []) drawBrickStamp(effect, game);
    drawEnding();
    ctx = boardCtx;
    return;
  }
  if (game.target) {
    ctx.beginPath();
    ctx.arc(game.target.x, game.target.y, 6, 0, Math.PI * 2);
    ctx.moveTo(game.target.x - 4, game.target.y); ctx.lineTo(game.target.x + 4, game.target.y);
    ctx.moveTo(game.target.x, game.target.y - 4); ctx.lineTo(game.target.x, game.target.y + 4);
    ctx.strokeStyle = '#080e14'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = '#f05252'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  for (const point of trail) {
    ctx.fillStyle = `rgba(169,189,180,${Math.max(0, .14 * (1 - (now - point.born) / .22))})`;
    ctx.beginPath(); ctx.arc(point.x, point.y, 16, 0, Math.PI * 2); ctx.fill();
  }
  const terrainImpactVisual = () => {
    const impact = game.terrainImpact;
    if (!impact) return { scale: 1, alpha: 1, offsetY: 0 };
    if (!impact.reappeared) {
      const progress = Math.min(1, impact.age / impact.sinkDuration);
      return { scale: 1 - progress, alpha: 1 - progress, offsetY: progress * 10 };
    }
    const progress = Math.min(1, (impact.age - impact.sinkDuration) / impact.riseDuration);
    const eased = 1 - Math.pow(1 - progress, 3);
    return { scale: .35 + eased * .65, alpha: .45 + eased * .55, offsetY: (1 - eased) * 12 };
  };
  const drawTerrainAffected = draw => {
    const { scale, alpha, offsetY } = terrainImpactVisual();
    ctx.save();
    ctx.translate(game.cat.x, game.cat.y);
    ctx.translate(0, offsetY);
    ctx.scale(scale, scale);
    ctx.globalAlpha *= alpha;
    ctx.translate(-game.cat.x, -game.cat.y);
    draw();
    ctx.restore();
  };
  drawTerrainAffected(() => {
    drawWornCape(game, game.cat.x, game.cat.y);
    if (game.catShield) drawEquippedCatShield(game.cat.x, game.cat.y, game.cat.radius + 9, CAT_SHIELDS[game.catShield].color);
  });
  for (const turret of game.turretFades) {
    const opacity = Math.max(0, 1 - turret.age / .4);
    drawTurretBase(ctx, turret, opacity);
    drawTurretRim(ctx, turret, opacity);
    drawTurretOnscreenCounter(ctx, turret, opacity);
  }
  if (game.activeTurret) drawTurretBase(ctx, game.activeTurret);
  drawTerrainAffected(() => {
    if (game.activeTurret) {
      const drawSeatedKoshi = () => {
        drawCat(game.cat.x, game.cat.y, game.elapsed, game.damageProgress, game.boostReady);
      };
      if (game.activeTurret.entry) drawSeatedKoshi();
      else drawClippedToTurret(ctx, game.activeTurret, drawSeatedKoshi);
    } else {
      drawCat(game.cat.x, game.cat.y, game.elapsed, game.damageProgress, game.boostReady);
    }
    drawWornIceSkate(game);
    const surfOpacity = rideOpacity(game.surfBoard, game.elapsed);
    if (surfOpacity > 0) {
      const item = ITEMS[game.surfBoard.type];
      const seconds = Math.max(0, game.surfBoard.expires - game.elapsed);
      ctx.save(); ctx.translate(game.cat.x, game.cat.y + game.cat.radius - 2);
      ctx.globalAlpha *= surfOpacity;
      drawSurfBoard(ctx, item.color, seconds / item.surfSeconds, String(Math.ceil(seconds)), true, rideFacingScale(game, game.surfBoard));
      ctx.restore();
    }
  });
  if (game.bubbleTrap) drawTerrainAffected(() => drawBubble({ ...game.bubbleTrap, x: game.cat.x, y: game.cat.y, radius: 24 }, true));
  for (const pop of game.bubblePops) drawBubblePop(pop);
  if (game.activeTurret) drawTurretRim(ctx, game.activeTurret);
  if (game.activeTurret) drawTurretOnscreenCounter(ctx, game.activeTurret);
  drawTerrainAffected(() => {
    if (game.maskPickup) drawWornMask(game);
    if (game.sunglassesPickup) drawWornSunglasses(game);
    if (game.boomHelmet) drawBoomHelmet(game);
    if (game.chisel) {
      ctx.save(); ctx.translate(game.cat.x - 32, game.cat.y - 22 + Math.sin(game.elapsed * 3) * 3);
      ctx.rotate(-Math.PI / 4); ctx.scale(.45, .45); drawChisel(); ctx.restore();
    }
    if (game.equippedItem && ITEMS[game.equippedItem].mittThrows) {
      const x = game.cat.x - 34, y = game.cat.y - 18 + Math.sin(game.elapsed * 3) * 3;
      ctx.save(); ctx.translate(x, y);
      ctx.rotate(-.3); ctx.scale(.68, .68);
      drawMitt(ctx, ITEMS[game.equippedItem]);
      ctx.restore();
      if (game.mittBall) {
        const ball = game.mittBall;
        drawMittBall(ctx, ball, { x, y: y - ball.radius * .6 }, game.elapsed, drawContainerContent);
      }
    }
    for (const effect of game.brickStamps ?? []) drawBrickStamp(effect, game);
    if (game.dittoStamp && !game.brickStamps.some(effect => effect.capturing)) {
      ctx.save();
      ctx.translate(game.cat.x - 33, game.cat.y - 22 + Math.sin(game.elapsed * 3) * 3);
      ctx.scale(.65, .65); ctx.rotate(-.2);
      drawDittoStamp(colors[game.dittoSource?.kind] ?? '#696879');
      ctx.restore();
    }
    const paintSwing = [...game.paintEffects].reverse().find(effect => Object.hasOwn(ITEMS, effect.type ?? '') && effect.age < .18);
    if (game.paintBrush || paintSwing) {
      const type = game.paintBrush?.type ?? paintSwing.type;
      const age = paintSwing?.type === type ? paintSwing.age : null;
      const swingAngle = age === null ? 0 : Math.sin(age / .18 * Math.PI) * Math.PI / 4;
      ctx.save();
      ctx.translate(game.cat.x - 34, game.cat.y - 18 + Math.sin(game.elapsed * 3) * 3);
      ctx.save(); ctx.scale(.7, .7); ctx.rotate(-.3 - swingAngle);
      drawPaintbrush(ctx, ITEMS[type]); ctx.restore();
      ctx.fillStyle = '#fff8e6'; ctx.strokeStyle = '#17212a'; ctx.lineWidth = 3;
      ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
      if (game.paintBrush) {
        ctx.strokeText(String(game.paintBrush.uses), 0, 29);
        ctx.fillText(String(game.paintBrush.uses), 0, 29);
      }
      ctx.restore();
    }
    if (game.batteries > 0) {
      const angle = game.elapsed * 1.8;
      const x = game.cat.x + Math.cos(angle) * 34, y = game.cat.y + Math.sin(angle) * 28;
      ctx.save(); ctx.translate(x, y); ctx.rotate(angle + Math.PI / 2);
      ctx.fillStyle = '#ffe34a'; ctx.strokeStyle = '#593f0a'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(2, -10); ctx.lineTo(-5, 1); ctx.lineTo(0, 1); ctx.lineTo(-2, 10); ctx.lineTo(6, -2); ctx.lineTo(1, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if (game.boosted) drawBoost(ctx, game.cat.x, game.cat.y, game.elapsed);
    const stuck = game.stuckUntil > game.elapsed + 1e-9;
    const releaseAge = game.releasedAt === null ? 1 : game.elapsed - game.releasedAt;
    if (stuck || releaseAge < .65) {
      ctx.save();
      ctx.strokeStyle = SLIMES[game.stuckColor].color;
      ctx.globalAlpha = stuck ? 1 : 1 - releaseAge / .65;
      ctx.lineWidth = 3;
      const remaining = stuck ? Math.max(0, Math.min(1, (game.stuckUntil - game.elapsed) / SLIMES[game.stuckColor].duration)) : 1;
      ctx.beginPath();
      ctx.arc(game.cat.x, game.cat.y, game.cat.radius + 5 + (stuck ? 0 : releaseAge * 28),
        -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remaining);
      ctx.stroke();
      if (!stuck) {
        ctx.fillStyle = '#d3ff9e'; ctx.textAlign = 'center'; ctx.font = 'bold 12px sans-serif';
        ctx.fillText('FREE!', game.cat.x, game.cat.y - game.cat.radius - 14);
      }
      ctx.restore();
    }
  });
  const { scale, alpha, offsetY } = terrainImpactVisual();
  ctx.save();
  ctx.translate(game.cat.x, game.cat.y);
  ctx.translate(0, offsetY);
  ctx.scale(scale, scale);
  ctx.globalAlpha *= alpha;
  ctx.translate(-game.cat.x, -game.cat.y);
  const swing = [...game.weaponAttacks].reverse().find(attack => attack.age < .18 && !attack.weaponExpired);
  if ((game.weapon || swing) && !game.ropeDart) {
    const type = game.weapon?.type ?? swing.type;
    const age = swing && swing.type === type ? swing.age : null;
    const swingAngle = age === null ? 0 : Math.sin(age / .18 * Math.PI) * Math.PI / 4;
    ctx.save(); ctx.translate(game.cat.x + 30, game.cat.y - 20); ctx.rotate(swingAngle);
    drawWeapon(0, 0, type, game.weapon?.type === type
      ? WEAPONS[type].seconds ? String(Math.max(0, Math.ceil(game.weapon.expires - game.elapsed))) : String(game.weapon.uses)
      : undefined, ...(WEAPONS[type].axe
        ? [game.weapon?.type === type ? Math.max(0, Math.min(1, (game.weapon.expires - game.elapsed) / WEAPONS[type].seconds)) : 0]
        : []));
    ctx.restore();
  }
  ctx.restore();
  if (game.ropeDart) drawFlyingRopeDart(game);
  for (const attack of game.weaponAttacks) {
    const age = attack.age;
    if (age >= 0 && age < .55 && visible(attack, 64)) drawAttackPop(attack, age);
  }
  if (game.terrainImpact) drawWaterSplash(ctx, game.terrainImpact);
  drawTurretEffects(ctx, game.level.autoscroll ? camera : null);
  drawHazards(ctx, game.level.autoscroll ? camera : null);
  drawCatLadyLasers(ctx, game);
  ctx = boardCtx;
}

const rideFacingAnimations = new WeakMap();

function rideOpacity(ride, elapsed) {
  if (!ride || elapsed >= ride.expires + .4) return 0;
  return Math.min(1, (ride.expires + .4 - elapsed) / .4);
}

function rideFacingScale(game, ride) {
  let animation = rideFacingAnimations.get(ride);
  const direction = Math.abs(game.cat.vx) > 1e-5 ? Math.sign(game.cat.vx) : animation?.direction ?? 1;
  if (!animation) {
    animation = { direction, from: direction, started: game.elapsed };
    rideFacingAnimations.set(ride, animation);
  }
  const progress = Math.max(0, Math.min(1, (game.elapsed - animation.started) / .14));
  const eased = progress * progress * (3 - 2 * progress);
  const scale = animation.from + (animation.direction - animation.from) * eased;
  if (direction !== animation.direction) {
    animation.from = scale;
    animation.direction = direction;
    animation.started = game.elapsed;
  }
  return scale;
}

function drawWornIceSkate(game) {
  const opacity = rideOpacity(game.iceSkate, game.elapsed);
  if (opacity <= 0) return;
  const item = ITEMS[game.iceSkate.type];
  const seconds = Math.max(0, game.iceSkate.expires - game.elapsed);
  ctx.save(); ctx.translate(game.cat.x, game.cat.y);
  const scale = game.cat.radius / 21;
  ctx.scale(scale, scale);
  ctx.globalAlpha *= opacity;
  drawIceSkate(ctx, item.color, seconds / item.skateSeconds, String(Math.ceil(seconds)), rideFacingScale(game, game.iceSkate));
  ctx.restore();
}

function drawFoodBadge(type) {
  let sprite = foodBadgeCache.get(type);
  if (!sprite) {
    // Include the pickup pop's maximum 1.25x scale without rebuilding during its animation.
    const scale = Math.max(canvas.width / game.viewportWidth, canvas.height / game.viewportHeight) * 1.25;
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = Math.ceil(48 * scale);
    const context = sprite.getContext('2d');
    context.setTransform(sprite.width / 48, 0, 0, sprite.height / 48, sprite.width / 2, sprite.height / 2);
    context.fillStyle = '#fff8e6'; context.strokeStyle = FOOD_COLORS[type]; context.lineWidth = 4;
    context.beginPath(); context.arc(0, 0, 18, 0, Math.PI * 2); context.fill(); context.stroke();
    context.fillStyle = '#000'; context.filter = 'saturate(1.8) brightness(1.15) contrast(1.1)';
    context.font = '25px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    context.textAlign = 'center'; context.textBaseline = 'middle';
    context.fillText(FOODS[type].icon, 0, 1);
    foodBadgeCache.set(type, sprite);
  }
  ctx.drawImage(sprite, -24, -24, 48, 48);
}

function drawWornSunglasses(game) {
  const pickup = game.sunglassesPickup;
  const progress = Math.min(1, pickup.age / .25);
  const eased = progress * progress * (3 - 2 * progress);
  const duration = game.sunglassesUntil - game.sunglassesStart;
  const opacity = Math.max(0, Math.min(1, (duration + .5 - pickup.age) / .5));
  ctx.save(); ctx.globalAlpha *= opacity;
  ctx.translate(pickup.x + (game.cat.x - pickup.x) * eased, pickup.y + (game.cat.y - 4 - pickup.y) * eased);
  const scale = 1 - eased * .15;
  ctx.scale(scale, scale);
  drawMagicSunglasses(game.elapsed, progress < 1);
  ctx.restore();
}

function drawDittoStamp(ink = '#929399') {
  ctx.save(); ctx.scale(.8, .8);
  ctx.strokeStyle = '#6c2814'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round';
  ctx.fillStyle = ink; ctx.strokeStyle = '#49494e';
  ctx.beginPath(); ctx.rect(-20, 16, 40, 7); ctx.fill(); ctx.stroke();
  const wood = ctx.createLinearGradient(-18, -28, 18, 16);
  wood.addColorStop(0, '#ffc181'); wood.addColorStop(.5, '#ff9a4f'); wood.addColorStop(1, '#e26c2e');
  ctx.fillStyle = wood; ctx.strokeStyle = '#6c2814'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.roundRect(-22, 3, 44, 13, 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-5, -9);
  ctx.bezierCurveTo(-18, -14, -15, -32, 0, -32);
  ctx.bezierCurveTo(15, -32, 18, -14, 5, -9);
  ctx.lineTo(8, 3); ctx.quadraticCurveTo(0, 6, -8, 3);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.clip(); ctx.strokeStyle = '#e67e39'; ctx.lineWidth = .9;
  ctx.beginPath(); ctx.moveTo(-10, -25); ctx.bezierCurveTo(-2, -29, 3, -19, 12, -23);
  ctx.moveTo(-12, -18); ctx.bezierCurveTo(-3, -23, 4, -13, 11, -17);
  ctx.moveTo(0, -8); ctx.bezierCurveTo(4, -5, -3, -2, 1, 3); ctx.stroke();
  ctx.strokeStyle = '#ffdcaa'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-10, -21); ctx.bezierCurveTo(-11, -27, -4, -30, 1, -29);
  ctx.moveTo(-3, -7); ctx.lineTo(-5, 1); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#d46a30'; ctx.lineWidth = .9;
  ctx.beginPath(); ctx.moveTo(-18, 9); ctx.bezierCurveTo(-7, 5, 3, 13, 18, 8);
  ctx.moveTo(-15, 13); ctx.bezierCurveTo(-6, 10, 5, 15, 14, 12); ctx.stroke();
  ctx.strokeStyle = '#ffd095'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(-19, 6); ctx.lineTo(19, 6); ctx.stroke();
  ctx.restore();
}

function drawScrambler() {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const shell = ctx.createLinearGradient(-24, -10, 22, 8);
  shell.addColorStop(0, '#35144e'); shell.addColorStop(.24, '#7336a1');
  shell.addColorStop(.52, '#bc83df'); shell.addColorStop(.76, '#8040ad');
  shell.addColorStop(1, '#321346');
  ctx.fillStyle = shell; ctx.strokeStyle = '#321344'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -29);
  ctx.bezierCurveTo(14, -28, 23, -14, 23, 2);
  ctx.bezierCurveTo(24, 18, 12, 29, 0, 30);
  ctx.bezierCurveTo(-14, 29, -23, 18, -23, 2);
  ctx.bezierCurveTo(-23, -14, -13, -28, 0, -29);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  const shine = ctx.createLinearGradient(-19, -10, -7, 11);
  shine.addColorStop(0, '#f0d7ff'); shine.addColorStop(1, '#9d5ec3');
  ctx.strokeStyle = shine; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-15, -18); ctx.bezierCurveTo(-21, -7, -20, 8, -15, 15); ctx.stroke();
  ctx.strokeStyle = '#351643'; ctx.lineWidth = 1.4;
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(side * 8, -10); ctx.scale(side, 1);
    ctx.beginPath(); ctx.moveTo(-3.5, 2.5);
    ctx.bezierCurveTo(-5.3, 1.7, -5.3, -3.6, -2.8, -5.6);
    ctx.bezierCurveTo(-.5, -7.2, 2.8, -5.1, 2.8, -2.4);
    ctx.bezierCurveTo(2.8, .2, .9, 2.2, -1.2, 1.4);
    ctx.bezierCurveTo(-3.2, .6, -2.5, -2.2, -.8, -2.8);
    ctx.bezierCurveTo(.8, -3.4, 1.8, -2, .8, -1.2);
    ctx.stroke(); ctx.restore();
  }
  ctx.strokeStyle = '#321344'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, 2); ctx.lineTo(-15, -3); ctx.lineTo(-8, 2);
  ctx.lineTo(-1, -4); ctx.lineTo(7, 2); ctx.lineTo(14, -3); ctx.lineTo(22, 2);
  ctx.stroke();
  ctx.strokeStyle = '#dfbaf6'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-20, 1); ctx.lineTo(-15, -2); ctx.lineTo(-8, 3);
  ctx.lineTo(-1, -3); ctx.lineTo(7, 3); ctx.lineTo(14, -2); ctx.lineTo(20, 1);
  ctx.stroke();
  ctx.restore();
}

function drawChisel() {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const steel = ctx.createLinearGradient(-18, -35, 18, -4);
  steel.addColorStop(0, '#f4f3ee'); steel.addColorStop(.28, '#aeb4b6');
  steel.addColorStop(.56, '#e1e3df'); steel.addColorStop(1, '#737c80');
  ctx.fillStyle = steel; ctx.strokeStyle = '#50595d'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-14, -5); ctx.lineTo(-18, -29); ctx.lineTo(0, -41);
  ctx.lineTo(18, -23); ctx.lineTo(14, -5); ctx.lineTo(8, 1); ctx.lineTo(-8, 1);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(-15, -28); ctx.lineTo(-1, -37); ctx.lineTo(13, -23);
  ctx.moveTo(-10, -5); ctx.lineTo(10, -5); ctx.stroke();
  ctx.fillStyle = '#aeb5b7'; ctx.strokeStyle = '#596165'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(-8, -3, 16, 11, 3); ctx.fill(); ctx.stroke();
  const wood = ctx.createLinearGradient(-11, 7, 11, 34);
  wood.addColorStop(0, '#edc486'); wood.addColorStop(.42, '#bd8550'); wood.addColorStop(1, '#8a5735');
  ctx.fillStyle = wood; ctx.strokeStyle = '#67442e'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-7, 6); ctx.quadraticCurveTo(-10, 9, -9, 14);
  ctx.lineTo(-6, 32); ctx.quadraticCurveTo(0, 39, 6, 32);
  ctx.lineTo(9, 14); ctx.quadraticCurveTo(10, 9, 7, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d3d5d3'; ctx.strokeStyle = '#62696b';
  ctx.beginPath(); ctx.roundRect(-9, 5, 18, 5, 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-7, 31, 14, 5, 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#f2d6a5'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-4, 13); ctx.quadraticCurveTo(-2, 20, -4, 27); ctx.stroke();
  ctx.restore();
}

function drawSpookyMask() {
  ctx.save();
  ctx.strokeStyle = '#5b1727'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
  ctx.fillStyle = '#ffe9b0';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 9, -15);
    ctx.bezierCurveTo(side * 27, -15, side * 25, -26, side * 20, -31);
    ctx.quadraticCurveTo(side * 21, -20, side * 14, -21); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const red = ctx.createLinearGradient(-20, -20, 20, 22);
  red.addColorStop(0, '#ff7771'); red.addColorStop(.4, '#de3641'); red.addColorStop(1, '#851c32');
  ctx.fillStyle = red;
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(side, 1);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(16, -8); ctx.lineTo(24, -12);
    ctx.quadraticCurveTo(25, 0, 19, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8f2138';
    ctx.beginPath(); ctx.moveTo(19, -6); ctx.lineTo(22, -8); ctx.lineTo(20, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.moveTo(-17, -11); ctx.quadraticCurveTo(-23, -5, -20, 4);
  ctx.quadraticCurveTo(-15, 19, 0, 24); ctx.quadraticCurveTo(15, 19, 22, 4);
  ctx.quadraticCurveTo(23, -5, 17, -11); ctx.quadraticCurveTo(0, -27, -17, -11); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(side, 1);
    ctx.fillStyle = '#ffde42'; ctx.beginPath(); ctx.moveTo(3, -5); ctx.lineTo(16, -10);
    ctx.quadraticCurveTo(17, 2, 5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#271b18'; ctx.beginPath(); ctx.ellipse(11, -5, 1, 4, .2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#721526'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(3, -7); ctx.lineTo(17, -13); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#ff665a'; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(-4, 7); ctx.lineTo(5, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#381221'; ctx.beginPath(); ctx.moveTo(-15, 8);
  ctx.quadraticCurveTo(0, 12, 15, 8); ctx.quadraticCurveTo(10, 21, 0, 20);
  ctx.quadraticCurveTo(-10, 21, -15, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff4cd';
  for (let i = 0; i < 7; i++) {
    const x = -12 + i * 4, y = 9 + Math.sin(i / 6 * Math.PI) * 2;
    ctx.beginPath(); ctx.moveTo(x - 1.8, y); ctx.lineTo(x + 1.8, y); ctx.lineTo(x, y + 5); ctx.closePath(); ctx.fill();
    if (i > 0 && i < 6) {
      ctx.beginPath(); ctx.moveTo(x - 1.8, 19); ctx.lineTo(x + 1.8, 19); ctx.lineTo(x, 15); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function drawWornMask(game) {
  const pickup = game.maskPickup;
  const progress = Math.min(1, pickup.age / .25);
  const eased = progress * progress * (3 - 2 * progress);
  ctx.save(); ctx.globalAlpha *= Math.max(0, Math.min(1, (10.5 - pickup.age) / .5));
  ctx.translate(pickup.x + (game.cat.x - pickup.x) * eased, pickup.y + (game.cat.y - 2 - pickup.y) * eased);
  ctx.scale(1 - eased * .18, 1 - eased * .18);
  drawSpookyMask(); ctx.restore();
}

function drawBoomHelmetArtwork(x, y, remaining, fallOffset = 0) {
  ctx.save(); ctx.translate(x, y + fallOffset);
  ctx.fillStyle = '#287dcc'; ctx.strokeStyle = '#17212a'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-22, -11);
  ctx.quadraticCurveTo(-24, -31, -12, -39);
  ctx.quadraticCurveTo(0, -48, 12, -39);
  ctx.quadraticCurveTo(24, -31, 22, -11);
  ctx.lineTo(17, -7); ctx.lineTo(-17, -7); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#70b5f2'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(-1, -28, 12, Math.PI * 1.12, Math.PI * 1.86); ctx.stroke();
  ctx.fillStyle = '#8a6953'; ctx.strokeStyle = '#17212a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-4, -48, 8, 7, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f1f3f4'; ctx.beginPath(); ctx.arc(0, -22, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#111820'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#111820'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(remaining), 0, -21.5);
  ctx.restore();
}

function drawBoomHelmetExplosion(x, y, age) {
  const progress = Math.max(0, Math.min(1, age / .9));
  if (progress >= 1) return;
  ctx.save(); ctx.translate(x, y - 22); ctx.globalAlpha *= 1 - progress;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const distance = 16 + progress * 48;
    ctx.fillStyle = ['#d93620', '#f05a20', '#ff8c28'][i % 3];
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * distance, Math.sin(angle) * distance, 12 + progress * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = i % 2 ? '#ff8c28' : '#ed4020';
    const angle = i * Math.PI / 6 + Math.PI / 12;
    const inner = 18 + progress * 38, outer = inner + 20 * (1 - progress);
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(0, 0, 18 * (1 - progress), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBoomHelmet(game, x = game.cat.x, y = game.cat.y) {
  const helmet = game.boomHelmet;
  if (helmet.exploded) {
    drawBoomHelmetExplosion(x, y, helmet.age);
    return;
  }
  const progress = Math.max(0, Math.min(1, helmet.age / .7));
  const eased = progress * progress * (3 - 2 * progress);
  drawBoomHelmetArtwork(x, y, game.activationsRemaining, -96 * (1 - eased));
}

function drawBrickStamp(effect, game) {
  const press = Math.max(0, Math.min(1, (effect.age - .18) / .47));
  ctx.save();
  ctx.globalAlpha = (1 - press) * .65;
  ctx.fillStyle = colors[effect.kind];
  for (const part of effect.members) {
    ctx.save(); ctx.beginPath(); ctx.rect(part.x, part.y, part.w, part.h); ctx.clip();
    const radius = Math.hypot(Math.max(Math.abs(part.x - effect.x), Math.abs(part.x + part.w - effect.x)),
      Math.max(Math.abs(part.y - effect.y), Math.abs(part.y + part.h - effect.y)));
    ctx.beginPath(); ctx.arc(effect.x, effect.y, press * radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff1c9'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }
  const arriving = Math.min(1, effect.age / .18);
  const returning = Math.max(0, Math.min(1, (effect.age - .3) / .35));
  const homeX = game ? game.cat.x - 33 : effect.fromX ?? effect.x;
  const homeY = game ? game.cat.y - 22 : effect.fromY ?? effect.y - 40;
  const squash = Math.sin(Math.min(1, Math.max(0, (effect.age - .18) / .12)) * Math.PI) * .18;
  const scale = .65 + arriving * .35 - (effect.capturing ? returning * .35 : 0);
  const angle = -.2 + ((effect.angle ?? 0) + .2) * arriving * (effect.capturing ? 1 - returning : 1);
  const offset = 23 * .8 * scale * (1 - squash);
  const contactX = effect.x + Math.sin(angle) * offset;
  const contactY = effect.y - Math.cos(angle) * offset;
  let x = (effect.fromX ?? effect.x) * (1 - arriving) + contactX * arriving;
  let y = (effect.fromY ?? effect.y - 40) * (1 - arriving) + contactY * arriving;
  if (effect.capturing) {
    x += (homeX - x) * returning; y += (homeY - y) * returning;
  } else y -= returning * 35;
  ctx.globalAlpha = effect.capturing ? 1 : 1 - returning;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale * (1 + squash), scale * (1 - squash));
  drawDittoStamp(colors[effect.kind]);
  ctx.restore();
}

function drawBrickDestructionSmoke(effect) {
  const progress = Math.min(1, effect.age);
  if (progress >= 1) return;
  ctx.save();
  ctx.globalAlpha = Math.sin(Math.PI * progress) * .65;
  for (const part of effect.members) {
    const count = Math.max(2, Math.ceil(Math.max(part.w, part.h) / 14));
    for (let i = 0; i < count; i++) {
      const fraction = (i + .5) / count;
      const vertical = part.h > part.w;
      const x = part.x + part.w * (vertical ? .5 : fraction) + Math.sin(i * 2.4) * progress * 7;
      const y = part.y + part.h * (vertical ? fraction : .5) - progress * (8 + i % 3 * 4);
      ctx.fillStyle = i % 2 ? '#a7acb0' : '#737b82';
      ctx.beginPath(); ctx.arc(x, y, 4 + progress * 10, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawBrickSplitSmoke(effect) {
  const progress = Math.min(1, effect.age / .65);
  if (progress >= 1) return;
  ctx.save(); ctx.globalAlpha = (1 - progress) * .75;
  for (const seam of effect.seams) {
    const length = Math.hypot(seam.x2 - seam.x1, seam.y2 - seam.y1);
    const count = Math.max(2, Math.ceil(length / 18));
    for (let i = 0; i < count; i++) {
      const fraction = (i + .5) / count;
      const x = seam.x1 + (seam.x2 - seam.x1) * fraction;
      const y = seam.y1 + (seam.y2 - seam.y1) * fraction - progress * (8 + i % 3 * 3);
      ctx.fillStyle = i % 2 ? '#d5d8d8' : '#929b9f';
      ctx.beginPath(); ctx.arc(x + Math.sin(effect.age * 9 + i) * progress * 3, y,
        2 + progress * 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e5e7e5';
      ctx.beginPath(); ctx.arc(x + 3, y - 2, 1.5 + progress * 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawScramblerTransition(game, camera) {
  const effect = game.scramblerEffect;
  if (!effect?.applied) return;
  const midpoint = effect.duration / 2;
  const elapsed = effect.age - midpoint;
  if (elapsed < 0 || elapsed >= midpoint) return;
  const progress = elapsed / midpoint;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const puff of effect.smoke ?? []) {
    const age = elapsed - puff.delay;
    if (age < 0 || age >= .38) continue;
    const life = age / .38;
    ctx.globalAlpha = (1 - life) * .32;
    ctx.fillStyle = '#d5cde4'; ctx.shadowColor = '#d5cde4'; ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(puff.x, puff.y, puff.radius * (.7 + life * .75),
      puff.radius * (.5 + life * .45), life * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  drawScramblerWave(camera, progress);
  for (const sparkle of effect.sparkles ?? []) {
    const age = elapsed - sparkle.delay;
    if (age < 0 || age >= .3) continue;
    const life = age / .3;
    const size = sparkle.size * (1 + Math.sin(life * Math.PI) * .6);
    ctx.save(); ctx.translate(sparkle.x, sparkle.y);
    ctx.rotate(sparkle.phase + elapsed * 5);
    ctx.globalAlpha = Math.sin(life * Math.PI) * .9;
    ctx.fillStyle = '#fff8d8';
    ctx.beginPath();
    ctx.moveTo(0, -size); ctx.lineTo(size * .28, -size * .28);
    ctx.lineTo(size, 0); ctx.lineTo(size * .28, size * .28);
    ctx.lineTo(0, size); ctx.lineTo(-size * .28, size * .28);
    ctx.lineTo(-size, 0); ctx.lineTo(-size * .28, -size * .28);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawScramblerWave(camera, progress) {
  const inset = Math.min(20, camera.width * .04, camera.height * .04);
  const left = camera.x + inset, right = camera.x + camera.width - inset;
  const top = camera.y + inset, bottom = camera.y + camera.height - inset;
  const width = right - left, height = bottom - top;
  if (width <= 0 || height <= 0) return;
  const perimeter = 2 * (width + height);
  const head = progress * perimeter;
  const trail = Math.min(perimeter * .16, head);
  if (trail <= 0) return;
  const pointAt = distance => {
    const offset = (distance % perimeter + perimeter) % perimeter;
    if (offset < width) return [left + offset, top];
    if (offset < width + height) return [right, top + offset - width];
    if (offset < 2 * width + height) return [right - (offset - width - height), bottom];
    return [left, bottom - (offset - 2 * width - height)];
  };
  const steps = Math.max(2, Math.ceil(trail / 12));
  const trace = () => {
    ctx.beginPath();
    const start = pointAt(head - trail);
    ctx.moveTo(start[0], start[1]);
    for (let index = 1; index <= steps; index++) {
      const point = pointAt(head - trail + trail * index / steps);
      ctx.lineTo(point[0], point[1]);
    }
    ctx.stroke();
  };
  ctx.save();
  ctx.globalAlpha = .9 - progress * .35;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = '#a4f5ff'; ctx.shadowBlur = 20;
  ctx.strokeStyle = '#54ddff'; ctx.lineWidth = 12; trace();
  ctx.shadowBlur = 5;
  ctx.strokeStyle = '#fff7de'; ctx.lineWidth = 3; trace();
  ctx.restore();
}

function drawWeaponDrop(drop) {
  drawEquipmentDrop(drop, () => {
    drawWeapon(0, 0, drop.type, ...(drop.handleRemaining === undefined ? [] : [undefined, drop.handleRemaining]));
  });
}

function drawEquipmentDrop(drop, draw) {
  const fall = drop.expired ? 0 : Math.min(1, drop.age / .4);
  const opacity = Math.max(0, drop.expired ? 1 - drop.age / .55 : 1 - Math.max(0, drop.age - .4) / .7);
  if (opacity <= 0) return;
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.translate(drop.x + fall * 18, drop.y + fall * fall * 52);
  ctx.rotate(drop.angle + fall * 1.25);
  draw();
  ctx.restore();
}

function drawPickupPop(pickup) {
  if (['magic-sunglasses', 'spooky-mask', 'ditto-stamp'].includes(pickup.type)) return;
  if (pickup.type === 'treasure-chest') {
    const opening = Math.min(1, pickup.age / .35);
    ctx.save(); ctx.translate(pickup.x, pickup.y);
    ctx.globalAlpha *= Math.max(0, 1 - Math.max(0, pickup.age - .9) / .55);
    drawTreasureChest(opening);
    ctx.restore();
    if (pickup.age < .9) {
      const rise = Math.max(0, Math.min(1, (pickup.age - .2) / .7));
      if (rise > 0) drawCatBlockArt(pickup.x, pickup.y - 46 * rise, 50 * rise);
    } else {
      drawPickupPop({ ...pickup, type: 'cat-block', y: pickup.y - 46, age: pickup.age - .9 });
    }
    return;
  }
  const progress = Math.min(1, pickup.age / .55);
  if (progress >= 1) return;
  ctx.save(); ctx.translate(pickup.x, pickup.y);
  ctx.globalAlpha = 1 - progress;
  const scale = progress < .22 ? 1 + progress / .22 * .25 : 1.25 * (1 - (progress - .22) / .78);
  ctx.save(); ctx.scale(scale, scale);
  if (pickup.kind === 'weapon') drawWeapon(0, 0, pickup.type);
  else if (pickup.kind === 'item') drawGameItem({ x: 0, y: 0, type: pickup.type });
  else drawFoodBadge(pickup.type);
  ctx.restore();
  ctx.fillStyle = '#fff0b0';
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4, radius = 16 + progress * 28, size = 3 * (1 - progress);
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    ctx.beginPath(); ctx.moveTo(x, y - size); ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size); ctx.lineTo(x - size, y); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawBubble(bubble, trapped = false) {
  const radius = bubble.radius ?? 24;
  const color = SLIMES[bubble.color].color;
  ctx.save(); ctx.translate(bubble.x, bubble.y);
  ctx.globalAlpha *= trapped ? .58 : .78;
  ctx.shadowColor = color; ctx.shadowBlur = trapped ? 15 : 9;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.globalAlpha *= .48;
  ctx.fillStyle = '#d7faff';
  ctx.beginPath(); ctx.arc(-radius * .2, -radius * .2, radius * .77, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = trapped ? .92 : .8;
  ctx.strokeStyle = '#f3ffff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, radius - 1, -.4, Math.PI * 1.65); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(-radius * .36, -radius * .4, radius * .13, radius * .24, -.55, 0, Math.PI * 2); ctx.fill();
  if (trapped) {
    const remaining = Math.max(0, Math.min(1, 1 - bubble.age / (bubble.transition + bubble.duration)));
    if (remaining > 0) {
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(0, 0, radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remaining);
      ctx.strokeStyle = '#123c50'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.strokeStyle = '#d7faff'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  ctx.restore();
}

const OBSTRUCTION_FADE_IN = .6;
function drawAppearingObstruction(obstruction, draw) {
  const opacity = obstruction.fadeInAt == null ? 1
    : Math.max(0, Math.min(1, (game.elapsed - obstruction.fadeInAt) / OBSTRUCTION_FADE_IN));
  ctx.save();
  ctx.globalAlpha *= opacity;
  draw(obstruction);
  ctx.restore();
}

const SHOT_EMERGE = .5;
// Gun shots slide out from behind the brick face while a muzzle ring flares at the opening.
function drawEmergingShot(shot, color, draw) {
  const age = shot.emerge?.age ?? Infinity;
  if (!(age < SHOT_EMERGE)) { draw(shot); return; }
  const { x, y, dx, dy } = shot.emerge, angle = Math.atan2(dy, dx);
  const t = Math.max(0, age / SHOT_EMERGE), ease = t * t * (3 - 2 * t);
  const lag = (shot.radius * 2 + .1) * (1 - ease), scale = .6 + .4 * ease;
  const cx = shot.x - dx * lag, cy = shot.y - dy * lag;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.beginPath(); ctx.rect(0, -shot.radius * 3, shot.radius * 6, shot.radius * 6); ctx.clip();
  ctx.rotate(-angle); ctx.translate(cx - x, cy - y); ctx.scale(scale, scale);
  draw({ ...shot, x: 0, y: 0 });
  ctx.restore();
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.globalAlpha *= 1 - t;
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(2 + t * 6, 0, 3 + t * 7, shot.radius * (.9 + t * .35), 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (const side of [-1, 1]) for (const step of [.55, 1]) {
    ctx.beginPath(); ctx.arc(3 + t * 14 * step, side * shot.radius * (.75 + t * .5) * step, 2.5 * (1 - t), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawBubblePop(pop) {
  const progress = Math.min(1, pop.age / .55);
  if (progress >= 1) return;
  ctx.save(); ctx.translate(pop.x, pop.y);
  ctx.globalAlpha = 1 - progress;
  ctx.strokeStyle = '#d7faff'; ctx.lineWidth = 2 * (1 - progress);
  const radius = 24 + progress * 22;
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    ctx.beginPath(); ctx.arc(0, 0, radius, angle + progress * .3, angle + .55); ctx.stroke();
    const distance = 24 + progress * (i % 2 ? 48 : 36);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance + progress * progress * 22;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = SLIMES[pop.color].color;
    ctx.beginPath(); ctx.ellipse(0, 0, 2.5 * (1 - progress), 5 * (1 - progress), 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawObjectLifetime(item) {
  if (item.lifetime == null) return;
  const left = Math.max(0, Math.min(1, (item.expires - game.elapsed) / item.lifetime));
  ctx.save(); ctx.translate(item.x, item.y);
  ctx.fillStyle = '#10191f'; ctx.fillRect(-16, -30, 32, 5);
  ctx.fillStyle = left < .25 ? '#ff5a4a' : '#b8ff3c'; ctx.fillRect(-15, -29, 30 * left, 3);
  ctx.restore();
}

function drawSpawnCue({ kind, x, y, progress, obstruction, bumper }) {
  ctx.save();
  if (obstruction || bumper) {
    const { radius } = bumper ?? globalThis.KoshiGame.obstructionGeometry(obstruction);
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#f1f3f2'; ctx.lineWidth = 2;
    ctx.setLineDash([3, 5]); ctx.beginPath();
    if (bumper) ctx.arc(0, 0, radius, 0, Math.PI * 2);
    else {
      ctx.rotate((obstruction.rotation ?? 0) * Math.PI / 180);
      const vertices = globalThis.KoshiGame.obstructionVertices(obstruction);
      ctx.moveTo(...vertices[0]);
      for (const point of vertices.slice(1)) ctx.lineTo(...point);
      ctx.closePath();
    }
    ctx.stroke();
    if (bumper) {
      for (const fraction of [.72, .43, .14]) {
        ctx.beginPath(); ctx.arc(0, 0, radius * fraction, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.translate(x, y);
  const fade = Math.min(1, progress * 5) * Math.min(1, (1 - progress) * 5);
  if (kind === 'enemy' || kind === 'heart') {
    const size = .35 + progress * .65;
    ctx.scale(size, size);
    for (let i = 0; i < 7; i++) {
      const angle = i * Math.PI * 2 / 7 + progress * 1.5;
      const radius = 15 + Math.sin(progress * 7 + i) * 5;
      const cx = Math.cos(angle) * radius, cy = Math.sin(angle) * radius;
      const cloud = ctx.createRadialGradient(cx, cy, 0, cx, cy, 19);
      cloud.addColorStop(0, `rgba(${kind === 'heart' ? '255,135,195' : '174,100,239'},${fade * .6})`);
      cloud.addColorStop(1, kind === 'heart' ? 'rgba(240,90,165,0)' : 'rgba(126,65,191,0)');
      ctx.fillStyle = cloud;
      ctx.fillRect(cx - 19, cy - 19, 38, 38);
    }
    ctx.globalAlpha = fade;
    if (kind === 'heart') {
      ctx.shadowColor = '#ff99cf'; ctx.shadowBlur = 12;
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4 + progress * .8;
        const radius = 12 + (i % 3) * 9;
        const sx = Math.cos(angle) * radius, sy = Math.sin(angle) * radius;
        const sparkle = 2 + 4 * (.5 + .5 * Math.sin(progress * Math.PI * 6 + i * 2));
        ctx.fillStyle = i % 2 ? '#fff5fc' : '#ffd1e9';
        ctx.beginPath();
        ctx.moveTo(sx, sy - sparkle);
        ctx.lineTo(sx + sparkle * .25, sy - sparkle * .25);
        ctx.lineTo(sx + sparkle, sy);
        ctx.lineTo(sx + sparkle * .25, sy + sparkle * .25);
        ctx.lineTo(sx, sy + sparkle);
        ctx.lineTo(sx - sparkle * .25, sy + sparkle * .25);
        ctx.lineTo(sx - sparkle, sy);
        ctx.lineTo(sx - sparkle * .25, sy - sparkle * .25);
        ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.shadowColor = '#bb82ff'; ctx.shadowBlur = 12;
      ctx.fillStyle = '#d4afff';
      ctx.beginPath(); ctx.arc(0, -4, 14, Math.PI, 0);
      ctx.lineTo(13, 7); ctx.lineTo(8, 10); ctx.lineTo(8, 17); ctx.lineTo(-8, 17); ctx.lineTo(-8, 10); ctx.lineTo(-13, 7); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#45245e';
      for (const eye of [-6, 6]) { ctx.beginPath(); ctx.ellipse(eye, -2, 4, 5, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(-3, 8); ctx.lineTo(3, 8); ctx.fill();
      for (const tooth of [-4, 2]) ctx.fillRect(tooth, 12, 2, 5);
    }
  } else if (kind === 'weapon') {
    ctx.globalAlpha = fade;
    ctx.rotate(progress * Math.PI * 3);
    const radius = 1 + progress * 32;
    ctx.shadowColor = '#ffcb52'; ctx.shadowBlur = 10;
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      for (let i = 0; i <= 36; i++) {
        const t = i / 36, angle = arm * Math.PI * 2 / 3 + t * Math.PI * 1.7;
        const px = Math.cos(angle) * t * radius, py = Math.sin(angle) * t * radius;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.strokeStyle = arm === 0 ? '#fff1aa' : '#f7be42';
      ctx.lineWidth = 2.5; ctx.stroke();
    }
  } else {
    const size = 1 + Math.sin(Math.PI * progress) * 25;
    ctx.globalAlpha = fade;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.5);
    glow.addColorStop(0, '#fffcebcc'); glow.addColorStop(1, '#fff3bc00');
    ctx.fillStyle = glow; ctx.fillRect(-size * 1.5, -size * 1.5, size * 3, size * 3);
    ctx.rotate(Math.sin(progress * Math.PI * 2) * .15);
    ctx.fillStyle = '#fffde5'; ctx.shadowColor = '#fff4bd'; ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4, radius = i % 2 ? size * .18 : size;
      const px = Math.cos(angle) * radius, py = Math.sin(angle) * radius;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawSword(x, y, color, label) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(.5);
  ctx.fillStyle = color; ctx.strokeStyle = '#17212a'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, -23); ctx.lineTo(6, -14); ctx.lineTo(4, 10); ctx.lineTo(-4, 10); ctx.lineTo(-6, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
  line([[0, 12], [0, 22]], '#17212a', 7);
  line([[0, 12], [0, 22]], '#8a6953', 5);
  line([[-10, 10], [10, 10]], '#17212a', 6);
  line([[-10, 10], [10, 10]], color, 4);
  if (label !== undefined) {
    const [red, green, blue] = color.slice(1).match(/../g).map(component => {
      const value = parseInt(component, 16) / 255;
      return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    });
    const luminance = .2126 * red + .7152 * green + .0722 * blue;
    ctx.fillStyle = (luminance + .05) / .05 >= 1.05 / (luminance + .05) ? '#000000' : '#ffffff';
    ctx.translate(0, -5);
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0, 9);
  }
  ctx.restore();
}

function drawHammer(x, y, color, label) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(.5);
  line([[0, -3], [0, 27]], '#17212a', 7);
  line([[0, -3], [0, 27]], '#8a6953', 5);
  ctx.fillStyle = color; ctx.strokeStyle = '#17212a'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-13, -19); ctx.lineTo(13, -19); ctx.lineTo(17, -15); ctx.lineTo(17, -4);
  ctx.lineTo(13, 0); ctx.lineTo(5, 0); ctx.lineTo(3, 3); ctx.lineTo(-3, 3);
  ctx.lineTo(-5, 0); ctx.lineTo(-13, 0); ctx.lineTo(-17, -4); ctx.lineTo(-17, -15);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (label !== undefined) {
    const [red, green, blue] = color.slice(1).match(/../g).map(component => {
      const value = parseInt(component, 16) / 255;
      return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    });
    const luminance = .2126 * red + .7152 * green + .0722 * blue;
    ctx.fillStyle = (luminance + .05) / .05 >= 1.05 / (luminance + .05) ? '#000000' : '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -9, 28);
  }
  ctx.restore();
}

function drawAxe(x, y, color, label, remaining = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(.5);
  line([[0, -21], [0, 27]], '#17212a', 7);
  let handle = remaining <= 0 ? '#ffffff' : '#8a6953';
  if (remaining > 0 && remaining < 1) {
    handle = ctx.createLinearGradient(0, -23.5, 0, 29.5);
    handle.addColorStop(0, '#ffffff');
    handle.addColorStop(1 - remaining, '#ffffff');
    handle.addColorStop(1 - remaining, '#8a6953');
    handle.addColorStop(1, '#8a6953');
  }
  line([[0, -21], [0, 27]], handle, 5);
  ctx.fillStyle = color; ctx.strokeStyle = '#17212a'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -25); ctx.quadraticCurveTo(-30, -10, -8, 5);
  ctx.quadraticCurveTo(-15, -4, -8, -5); ctx.lineTo(8, -5);
  ctx.quadraticCurveTo(15, -4, 8, 5); ctx.quadraticCurveTo(30, -10, 8, -25);
  ctx.quadraticCurveTo(15, -16, 8, -15); ctx.lineTo(-8, -15);
  ctx.quadraticCurveTo(-15, -16, -8, -25); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (label !== undefined) {
    ctx.fillStyle = '#000000'; ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -10, 16);
  }
  ctx.restore();
}

function drawRopeDart(x, y, color, label, coiled = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(.5);
  if (coiled) {
    ctx.strokeStyle = '#87949f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(-15, 5, 9, 17, -.3, 0, Math.PI * 2);
    ctx.ellipse(-15, 5, 5, 14, -.3, 0, Math.PI * 2);
    ctx.moveTo(-12, 21); ctx.quadraticCurveTo(0, 29, 10, 17); ctx.stroke();
    ctx.strokeStyle = '#edf0ed'; ctx.lineWidth = 2; ctx.stroke();
    ctx.translate(10, -2);
  }
  ctx.fillStyle = color; ctx.strokeStyle = '#17212a'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, -27); ctx.lineTo(11, -4); ctx.lineTo(8, 14);
  ctx.lineTo(0, 19); ctx.lineTo(-8, 14); ctx.lineTo(-11, -4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#17212a33'; ctx.beginPath();
  ctx.moveTo(0, -27); ctx.lineTo(0, 19); ctx.lineTo(8, 14); ctx.lineTo(11, -4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#17212a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(0, 21, 3.5, 3, 0, 0, Math.PI * 2); ctx.stroke();
  if (label !== undefined) {
    ctx.fillStyle = '#000000'; ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, 0, 16);
  }
  ctx.restore();
}

function drawFlyingRopeDart(game) {
  const dart = game.ropeDart;
  ctx.save();
  ctx.strokeStyle = '#87949f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(game.cat.x, game.cat.y); ctx.lineTo(dart.x, dart.y); ctx.stroke();
  ctx.strokeStyle = '#edf0ed'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.translate(dart.x, dart.y);
  ctx.rotate(Math.atan2(dart.direction.y, dart.direction.x) + Math.PI / 2 - .5);
  drawRopeDart(0, 0, WEAPONS[dart.type].color, String(game.weapon.uses));
  ctx.restore();
}

function drawWeapon(x, y, type, label, remaining) {
  const weapon = WEAPONS[type];
  if (weapon.ropeDart) drawRopeDart(x, y, weapon.color, label);
  else if (weapon.axe) drawAxe(x, y, weapon.color, label, remaining);
  else if (weapon.hammer) drawHammer(x, y, weapon.color, label);
  else drawSword(x, y, weapon.color, label);
}

function drawAttackPop(attack, age) {
  const progress = Math.min(1, age / .55);
  const scale = .55 + progress * .65;
  ctx.save(); ctx.translate(attack.x, attack.y - progress * 18);
  ctx.rotate(-.16 + progress * .32); ctx.scale(scale, scale);
  ctx.globalAlpha = 1 - progress;
  ctx.beginPath();
  for (let point = 0; point < 24; point++) {
    const angle = point / 24 * Math.PI * 2 - Math.PI / 2;
    const radius = point % 2 ? 19 : 29;
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    if (point) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffe45c'; ctx.strokeStyle = '#a8322b'; ctx.lineWidth = 4;
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#fff6bd'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.font = 'bold 17px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = '#fff8df'; ctx.strokeText('POW!', 0, 1);
  ctx.fillStyle = '#8f251e'; ctx.fillText('POW!', 0, 1);
  ctx.restore();
}

function drawGameItem(item) {
  ctx.save(); ctx.translate(item.x, item.y);
  if (item.type === 'cat-block') {
    drawCatBlockArt(0, 0, 50);
  } else if (item.type === 'key') {
    drawKey();
  } else if (item.type === 'treasure-chest') {
    const required = item.keysRequired ?? 1;
    drawTreasureChest();
    ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#442a1d'; ctx.lineWidth = 2; ctx.strokeText(String(required), 0, 28);
    ctx.fillText(String(required), 0, 28);
  } else if (ITEMS[item.type]?.mittThrows) {
    ctx.scale(.8, .8);
    drawMitt(ctx, ITEMS[item.type]);
  } else if (ITEMS[item.type]?.brush) {
    drawPaintbrush(ctx, ITEMS[item.type]);
  } else if (ITEMS[item.type]?.catShield) {
    drawCatShield(0, 0, ITEMS[item.type].color, .7);
  } else if (ITEMS[item.type]?.surfSeconds) {
    ctx.save(); ctx.rotate(Math.PI / 6); ctx.scale(.7, .7);
    drawSurfBoard(ctx, ITEMS[item.type].color);
    ctx.restore();
  } else if (ITEMS[item.type]?.skateSeconds) {
    ctx.save(); ctx.scale(.85, .85); ctx.translate(0, -14);
    drawIceSkate(ctx, ITEMS[item.type].color);
    ctx.restore();
  } else if (item.type === 'smiley-cookie') {
    ctx.fillStyle = '#c78d50'; ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8ec'; ctx.beginPath(); ctx.arc(0, 0, 15.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c84a54';
    for (const eye of [-5, 5]) { ctx.beginPath(); ctx.arc(eye, -4, 1.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#c84a54'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, -1, 8, .2, Math.PI - .2); ctx.stroke();
  } else if (item.type.startsWith('boom-time-')) {
    const boomTime = ITEMS[item.type];
    ctx.fillStyle = boomTime.color; ctx.strokeStyle = '#17212a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 1, 19, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-5, -21, 10, 7, 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#17212a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(-8, -23, -5, -29); ctx.stroke();
    ctx.strokeStyle = '#e0a04c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ff7928'; ctx.beginPath();
    ctx.moveTo(-5, -28); ctx.quadraticCurveTo(-11, -34, -4, -39);
    ctx.quadraticCurveTo(-3, -34, 1, -35); ctx.quadraticCurveTo(3, -29, -5, -28);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#17212a'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(-4, -30);
    ctx.quadraticCurveTo(-7, -34, -4, -36); ctx.quadraticCurveTo(-3, -33, -1, -32);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff7df'; ctx.beginPath(); ctx.arc(0, 1, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#17212a'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = '#17212a'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -7); ctx.moveTo(0, 0); ctx.lineTo(6, -2); ctx.stroke();
    ctx.fillStyle = '#111820'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`+${boomTime.counts}`, 0, 10);
  } else if (['stopwatch', 'stopwatch-green', 'stopwatch-blue'].includes(item.type)) {
    const stopwatch = ITEMS[item.type];
    ctx.fillStyle = stopwatch.color; ctx.beginPath(); ctx.roundRect(-5, -25, 10, 7, 2); ctx.fill();
    ctx.fillRect(-15, -20, 7, 5); ctx.fillRect(8, -20, 7, 5);
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff7df'; ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#433b36'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -9); ctx.moveTo(0, 0); ctx.lineTo(6, 3); ctx.stroke();
    ctx.fillStyle = stopwatch.color; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`+${stopwatch.seconds}s`, 0, 9);
  } else if (item.type === 'anvil') {
    const iron = ctx.createLinearGradient(-18, -17, 18, 19);
    iron.addColorStop(0, '#465867'); iron.addColorStop(.35, '#202a33');
    iron.addColorStop(.7, '#11171d'); iron.addColorStop(1, '#080b10');
    ctx.fillStyle = iron; ctx.strokeStyle = '#090d12'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-26, -13); ctx.quadraticCurveTo(-22, -4, -10, -3);
    ctx.lineTo(-7, -3); ctx.quadraticCurveTo(-2, 5, -12, 12);
    ctx.lineTo(-17, 14); ctx.lineTo(-17, 20); ctx.lineTo(20, 20); ctx.lineTo(20, 14);
    ctx.lineTo(14, 12); ctx.quadraticCurveTo(5, 5, 11, -3);
    ctx.lineTo(22, -3); ctx.lineTo(22, -13); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#111a23'; ctx.beginPath();
    ctx.moveTo(11, -3); ctx.lineTo(22, -3); ctx.lineTo(22, -13); ctx.lineTo(17, -10);
    ctx.lineTo(17, -5); ctx.lineTo(7, -5); ctx.quadraticCurveTo(2, 6, 12, 14);
    ctx.lineTo(15, 16); ctx.lineTo(15, 20); ctx.lineTo(20, 20); ctx.lineTo(20, 14);
    ctx.lineTo(14, 12); ctx.quadraticCurveTo(5, 5, 11, -3); ctx.closePath(); ctx.fill();
    const top = ctx.createLinearGradient(0, -18, 0, -10);
    top.addColorStop(0, '#7b8d9c'); top.addColorStop(.5, '#465c70'); top.addColorStop(1, '#293743');
    ctx.fillStyle = top; ctx.beginPath();
    ctx.moveTo(-26, -13); ctx.lineTo(-10, -18); ctx.lineTo(22, -18);
    ctx.lineTo(22, -13); ctx.lineTo(-10, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#080c11'; ctx.beginPath(); ctx.ellipse(14, -15.5, 2, 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#536b80'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-14, 15); ctx.lineTo(14, 15); ctx.stroke();
    ctx.strokeStyle = '#bfd8e8'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-26, -13); ctx.lineTo(-10, -18); ctx.lineTo(22, -18);
    ctx.lineTo(22, -3); ctx.lineTo(11, -3); ctx.quadraticCurveTo(5, 5, 14, 12);
    ctx.lineTo(20, 14); ctx.lineTo(20, 20); ctx.lineTo(-17, 20); ctx.lineTo(-17, 14);
    ctx.lineTo(-12, 12); ctx.quadraticCurveTo(-2, 5, -7, -3); ctx.lineTo(-10, -3);
    ctx.quadraticCurveTo(-22, -4, -26, -13); ctx.closePath(); ctx.stroke();
  } else if (item.type === 'battery') {
    const yellow = ctx.createLinearGradient(-11, 0, 11, 0);
    yellow.addColorStop(0, '#927317'); yellow.addColorStop(.3, '#ffe66b');
    yellow.addColorStop(.6, '#e6c52d'); yellow.addColorStop(1, '#806112');
    const dark = ctx.createLinearGradient(-11, 0, 11, 0);
    dark.addColorStop(0, '#101216'); dark.addColorStop(.3, '#50545b');
    dark.addColorStop(.6, '#272a30'); dark.addColorStop(1, '#080a0d');
    ctx.save(); ctx.beginPath(); ctx.roundRect(-11, -18, 22, 36, 4); ctx.clip();
    ctx.fillStyle = yellow; ctx.fillRect(-11, -18, 22, 12);
    ctx.fillStyle = dark; ctx.fillRect(-11, -6, 22, 24);
    ctx.restore();
    ctx.strokeStyle = '#25282d'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(-11, -18, 22, 36, 4); ctx.stroke();
    ctx.fillStyle = '#a6abb2'; ctx.strokeStyle = '#555b63'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(0, -18, 10, 2.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const terminal = ctx.createLinearGradient(-5, 0, 5, 0);
    terminal.addColorStop(0, '#737982'); terminal.addColorStop(.35, '#e1e4e8'); terminal.addColorStop(1, '#858b94');
    ctx.fillStyle = terminal; ctx.beginPath(); ctx.roundRect(-5, -23, 10, 5, 1.5); ctx.fill(); ctx.stroke();
  } else if (item.type === 'saw-blade') {
    const metal = ctx.createLinearGradient(-20, -20, 20, 20);
    metal.addColorStop(0, '#687784'); metal.addColorStop(.35, '#eef3f6');
    metal.addColorStop(.6, '#b1bec8'); metal.addColorStop(1, '#566470');
    traceSawBlade(ctx, 16);
    ctx.fillStyle = metal; ctx.strokeStyle = '#46515b'; ctx.lineWidth = 1.5; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#273941'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#7c8c99'; ctx.lineWidth = .8;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
  } else if (item.type === 'magic-sunglasses') {
    drawMagicSunglasses(game?.elapsed ?? 0);
  } else if (item.type === 'kitty-cape') {
    drawKittyCape(game?.elapsed ?? 0);
  } else if (item.type === 'ditto-stamp') {
    drawDittoStamp();
  } else if (item.type === 'chisel') {
    ctx.save(); ctx.rotate(-Math.PI / 4); ctx.scale(.45, .45); drawChisel(); ctx.restore();
  } else if (item.type === 'scrambler') {
    ctx.save(); ctx.scale(.8, .8); drawScrambler(); ctx.restore();
  } else if (item.type === 'spooky-mask') {
    drawSpookyMask();
  } else if (item.type === 'music-box') {
    ctx.fillStyle = '#613951'; ctx.strokeStyle = '#40283c'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(-19, -9, 38, 29, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#955779'; ctx.beginPath();
    ctx.moveTo(11, -7); ctx.lineTo(18, -11); ctx.lineTo(18, 15); ctx.lineTo(11, 19); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d989b8'; ctx.fillRect(-16, -6, 27, 24);
    ctx.fillStyle = '#e9a9cc'; ctx.beginPath();
    ctx.moveTo(-16, -6); ctx.lineTo(-9, -11); ctx.lineTo(18, -11); ctx.lineTo(11, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#633c55'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(19, 2); ctx.lineTo(26, 2); ctx.stroke();
    ctx.fillStyle = '#edc7dc'; ctx.beginPath(); ctx.arc(27, 2, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff0b0'; ctx.strokeStyle = '#603452'; ctx.lineWidth = 1;
    ctx.font = 'bold 23px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText('♪', -2, 6); ctx.fillText('♪', -2, 6);
  } else if (item.type === 'eggplant') {
    ctx.fillStyle = '#40814c'; ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(-13, -19); ctx.lineTo(-2, -16); ctx.lineTo(3, -23); ctx.lineTo(5, -15); ctx.lineTo(14, -17); ctx.lineTo(8, -9); ctx.closePath(); ctx.fill();
    const skin = ctx.createLinearGradient(-16, -8, 17, 13);
    skin.addColorStop(0, '#b993d1'); skin.addColorStop(.3, '#8956aa');
    skin.addColorStop(.65, '#653582'); skin.addColorStop(1, '#321b48');
    ctx.fillStyle = skin; ctx.beginPath(); ctx.moveTo(-5, -14); ctx.bezierCurveTo(12, -22, 22, -7, 13, 8); ctx.bezierCurveTo(4, 24, -18, 17, -17, 3); ctx.bezierCurveTo(-17, -5, -12, -11, -5, -14); ctx.fill();
    ctx.strokeStyle = '#d6b7e5'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -7); ctx.quadraticCurveTo(-15, 2, -9, 8); ctx.stroke();
    ctx.fillStyle = '#316039'; ctx.beginPath(); ctx.moveTo(-5, -14); ctx.lineTo(5, -16); ctx.lineTo(10, -11); ctx.lineTo(2, -12); ctx.closePath(); ctx.fill();
  } else {
    ctx.font = '32px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ITEMS[item.type].icon, 0, 0);
  }
  ctx.restore();
}

function drawKey() {
  ctx.save();
  ctx.strokeStyle = '#a86b00'; ctx.fillStyle = '#ffdf00'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-2, -3); ctx.lineTo(5, -3); ctx.lineTo(5, 6);
  ctx.lineTo(13, 6); ctx.lineTo(13, 12); ctx.lineTo(5, 12);
  ctx.lineTo(5, 19); ctx.lineTo(-2, 19); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(1.5, -10, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#fff59a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(1.5, -10, 5, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawTreasureChest(opening = 0) {
  ctx.save();
  ctx.fillStyle = '#7b4727'; ctx.strokeStyle = '#442a1d'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-20, -8, 40, 23, 5); ctx.fill(); ctx.stroke();
  if (opening > 0) {
    ctx.fillStyle = '#2c1a13'; ctx.fillRect(-17, -7, 34, 8);
  }
  ctx.save(); ctx.translate(-20, -8); ctx.rotate(-opening * Math.PI / 3);
  ctx.fillStyle = '#d59b43'; ctx.beginPath(); ctx.roundRect(0, -5, 40, 12, 4); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#f6d46f'; ctx.fillRect(-3, -6, 6, 12);
  ctx.restore();
}

function drawCatBlockArt(x, y, size) {
  const image = globalThis.koshiCatBlockArt;
  if (image?.complete && image.naturalWidth) {
    ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
  } else {
    ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🐱', x, y);
  }
}

function drawCatBlockBadge(x, y, size) {
  ctx.save();
  drawCatBlockArt(x, y, size);
  ctx.restore();
}

function drawKittyCape(time) {
  ctx.save();
  const sway = Math.sin(time * 8) * 2;
  const fabric = ctx.createLinearGradient(-18, -18, 20, 22);
  fabric.addColorStop(0, '#b5d77c'); fabric.addColorStop(1, '#45634d');
  ctx.fillStyle = fabric; ctx.strokeStyle = '#273d37'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-10, -18); ctx.quadraticCurveTo(0, -12, 10, -18);
  ctx.lineTo(23 + sway, 20); ctx.quadraticCurveTo(10, 15, sway, 22);
  ctx.quadraticCurveTo(-10, 15, -23 + sway, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -18); ctx.quadraticCurveTo(0, -28, 10, -18); ctx.stroke();
  ctx.strokeStyle = '#d3ef8b80';
  ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(-13 + sway, 12);
  ctx.moveTo(6, -10); ctx.lineTo(13 + sway, 12); ctx.stroke();
  ctx.fillStyle = '#ead182'; ctx.beginPath(); ctx.arc(0, -15, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawWornCape(game, x, y) {
  if (!game.capePickup) return;
  ctx.save(); ctx.translate(x, y + 19);
  drawKittyCape(game.capePickup.age);
  ctx.restore();
}

function ribbonTransform(game, progress, across) {
  const length = Math.max(game.width, game.height);
  if (game.height > game.width) {
    ctx.translate(across, 0); ctx.rotate(Math.PI / 2);
    ctx.translate(-progress * (length + 36), 0);
  } else ctx.translate(-progress * (length + 36), across);
  return length;
}

function drawCapeStream(game, y = Math.min(game.width, game.height) / 2) {
  const elapsed = ['won', 'lost'].includes(game.state)
    ? game.capeStart + (game.capePickup?.age ?? (game.capeUntil - game.capeStart)) : game.elapsed;
  if (game.capeStart === null || elapsed >= game.capeUntil - 1e-9) return;
  const duration = game.capeUntil - game.capeStart;
  if (duration <= 0) return;
  const progress = Math.max(0, Math.min(1, (elapsed - game.capeStart) / duration));
  ctx.save(); ctx.globalAlpha = .25;
  const length = ribbonTransform(game, progress, y);
  ctx.strokeStyle = '#b5d77c'; ctx.fillStyle = '#eadd87'; ctx.lineWidth = 1.4;
  ctx.strokeRect(-18, -26, length + 36, 52);
  for (let index = 0, x = 20; x < length + 20; index++, x += 48) {
    ctx.save(); ctx.translate(x, 0);
    if (index % 2 === 0) {
      ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(-12, -17); ctx.lineTo(-3, -10);
      ctx.lineTo(3, -10); ctx.lineTo(12, -17); ctx.lineTo(11, -4);
      ctx.arc(0, 0, 12, -.35, Math.PI + .35); ctx.closePath(); ctx.stroke();
      for (const eye of [-5, 5]) {
        ctx.beginPath(); ctx.arc(eye, -2, 1.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.moveTo(-5, 3); ctx.quadraticCurveTo(0, 10, 5, 3); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(3, -19); ctx.lineTo(-10, 2); ctx.lineTo(-1, 2);
      ctx.lineTo(-5, 19); ctx.lineTo(11, -5); ctx.lineTo(2, -5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawMagicSunglasses(time, sparkles = true) {
  ctx.save();
  ctx.fillStyle = '#152530'; ctx.strokeStyle = `hsl(${time * 140 % 360}, 85%, 70%)`; ctx.lineWidth = 3;
  for (const sign of [-1, 1]) {
    ctx.beginPath(); ctx.roundRect(sign < 0 ? -22 : 3, -7, 19, 13, [3, 3, 7, 7]); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffffff80'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(sign * 8, -4); ctx.lineTo(sign * 15, 1); ctx.stroke();
    ctx.strokeStyle = `hsl(${time * 140 % 360}, 85%, 70%)`; ctx.lineWidth = 3;
  }
  ctx.beginPath(); ctx.moveTo(-3, -3); ctx.quadraticCurveTo(0, -6, 3, -3);
  ctx.moveTo(-22, -5); ctx.lineTo(-26, -9); ctx.moveTo(22, -5); ctx.lineTo(26, -9); ctx.stroke();
  if (sparkles) {
    ctx.fillStyle = '#fff4c5';
    for (let i = 0; i < 5; i++) {
      const phase = (time * 1.4 + i / 5) % 1;
      const size = Math.sin(phase * Math.PI) * 3;
      const x = Math.cos(i * 2.4) * 29, y = Math.sin(i * 2.4) * 16;
      ctx.beginPath(); ctx.moveTo(x, y - size); ctx.lineTo(x + size, y);
      ctx.lineTo(x, y + size); ctx.lineTo(x - size, y); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function sunglassesRibbonPattern(game, color) {
  const scale = Math.max(canvas.width / game.viewportWidth, canvas.height / game.viewportHeight);
  if (!sunglassesRibbonCache || sunglassesRibbonCache.scale !== scale) {
    const mask = document.createElement('canvas'), tinted = document.createElement('canvas');
    mask.width = tinted.width = Math.max(1, Math.ceil(96 * scale));
    mask.height = tinted.height = Math.max(1, Math.ceil(56 * scale));
    const paint = mask.getContext('2d');
    paint.setTransform(mask.width / 96, 0, 0, mask.height / 56, 0, mask.height / 2);
    paint.strokeStyle = '#fff'; paint.fillStyle = '#fff'; paint.lineWidth = 1.4;
    paintSunglassesRibbon(paint);
    sunglassesRibbonCache = { mask, tinted, scale, color: null, pattern: null };
  }
  const cache = sunglassesRibbonCache;
  if (cache.color !== color) {
    const paint = cache.tinted.getContext('2d');
    paint.clearRect(0, 0, cache.tinted.width, cache.tinted.height);
    paint.globalCompositeOperation = 'source-over';
    paint.drawImage(cache.mask, 0, 0);
    paint.globalCompositeOperation = 'source-in';
    paint.fillStyle = color;
    paint.fillRect(0, 0, cache.tinted.width, cache.tinted.height);
    paint.globalCompositeOperation = 'source-over';
    cache.pattern = ctx.createPattern(cache.tinted, 'repeat-x');
    if (!cache.pattern) throw new Error('Could not create the sunglasses ribbon pattern.');
    cache.pattern.setTransform({ a: 96 / cache.tinted.width, d: 56 / cache.tinted.height });
    cache.color = color;
  }
  return cache.pattern;
}

function paintSunglassesRibbon(paint) {
  for (let index = 0; index < 2; index++) {
    paint.save(); paint.translate(20 + index * 48, 0);
    if (index % 2 === 0) {
      paint.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + i * Math.PI / 5, radius = i % 2 ? 5 : 12;
        if (i === 0) paint.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        else paint.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      paint.closePath(); paint.stroke();
    } else {
      paint.beginPath(); paint.moveTo(-11, -4); paint.lineTo(-12, -17); paint.lineTo(-3, -10);
      paint.lineTo(3, -10); paint.lineTo(12, -17); paint.lineTo(11, -4);
      paint.arc(0, 0, 12, -.35, Math.PI + .35); paint.closePath(); paint.stroke();
      for (const eye of [-5, 5]) {
        paint.beginPath(); paint.arc(eye, -2, 1.3, 0, Math.PI * 2); paint.fill();
      }
      paint.beginPath(); paint.moveTo(-5, 3); paint.quadraticCurveTo(0, 10, 5, 3); paint.stroke();
    }
    paint.restore();
  }
}

function drawSunglassesStream(game, y = Math.min(game.width, game.height) / 2) {
  const elapsed = ['won', 'lost'].includes(game.state)
    ? game.sunglassesStart + (game.sunglassesPickup?.age ?? (game.sunglassesUntil - game.sunglassesStart)) : game.elapsed;
  if (game.sunglassesStart === null || elapsed >= game.sunglassesUntil - 1e-9) return;
  const duration = game.sunglassesUntil - game.sunglassesStart;
  if (duration <= 0) return;
  const progress = Math.max(0, Math.min(1, (elapsed - game.sunglassesStart) / duration));
  const color = `hsl(${game.elapsed * 70 % 360}, 80%, 80%)`;
  const pattern = sunglassesRibbonPattern(game, color);
  ctx.save(); ctx.globalAlpha = .25;
  const length = ribbonTransform(game, progress, y);
  ctx.strokeStyle = color; ctx.lineWidth = 1.4;
  ctx.strokeRect(-18, -26, length + 36, 52);
  ctx.translate(0, -28); ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, Math.ceil(length / 48) * 48, 56);
  ctx.restore();
}

function drawMaskStream(game, y = Math.min(game.width, game.height) / 2) {
  if (!game.maskPickup) return;
  const duration = 10;
  const age = ['won', 'lost'].includes(game.state) ? game.maskPickup.age : game.elapsed - (game.maskUntil - duration);
  if (age >= duration - 1e-9) return;
  const progress = Math.max(0, Math.min(1, age / duration));
  ctx.save(); ctx.globalAlpha = .25;
  const length = ribbonTransform(game, progress, y);
  ctx.strokeStyle = '#f3b5c5'; ctx.fillStyle = '#f3b5c5'; ctx.lineWidth = 1.4;
  ctx.strokeRect(-18, -26, length + 36, 52);
  for (let index = 0, x = 20; x < length + 20; index++, x += 48) {
    ctx.save(); ctx.translate(x, 0);
    ctx.beginPath();
    if (index % 2 === 0) {
      ctx.moveTo(-12, 17); ctx.lineTo(-12, -3);
      ctx.arc(0, -3, 12, Math.PI, 0); ctx.lineTo(12, 17);
      ctx.lineTo(6, 12); ctx.lineTo(0, 17); ctx.lineTo(-6, 12); ctx.closePath(); ctx.stroke();
      for (const eye of [-4, 4]) {
        ctx.beginPath(); ctx.ellipse(eye, -3, 2, 3, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.ellipse(0, 7, 3, 4, 0, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.moveTo(-11, -5); ctx.lineTo(-14, -20); ctx.lineTo(-4, -12);
      ctx.quadraticCurveTo(0, -15, 4, -12); ctx.lineTo(14, -20); ctx.lineTo(11, -5);
      ctx.quadraticCurveTo(15, 11, 0, 19); ctx.quadraticCurveTo(-15, 11, -11, -5);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(-3, -1);
      ctx.moveTo(9, -4); ctx.lineTo(3, -1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-4, 12); ctx.lineTo(0, 7);
      ctx.lineTo(4, 12); ctx.lineTo(8, 6); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawSnailStream(game, y = Math.min(game.width, game.height) / 2) {
  const ended = ['won', 'lost'].includes(game.state);
  if (game.snailStreamStart === null) return;
  const duration = game.snailStreamUntil - game.snailStreamStart;
  if (duration <= 0) return;
  const elapsed = ended ? game.snailStreamStart + game.snailStreamAge : game.elapsed;
  if (elapsed >= game.snailStreamUntil - 1e-9) return;
  const progress = Math.max(0, Math.min(1, (elapsed - game.snailStreamStart) / duration));
  ctx.save(); ctx.globalAlpha = .25;
  const length = ribbonTransform(game, progress, y);
  ctx.strokeStyle = '#b7d88e'; ctx.fillStyle = '#b7d88e'; ctx.lineWidth = 1.5;
  ctx.strokeRect(-18, -26, length + 36, 52);
  for (let index = 0, x = 20; x < length + 20; index++, x += 48) {
    ctx.save(); ctx.translate(x, 0);
    if (index % 2 === 0) {
      ctx.beginPath(); ctx.ellipse(0, 7, 15, 5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, 6); ctx.lineTo(-8, -8); ctx.lineTo(-3, -3);
      ctx.moveTo(-4, 6); ctx.lineTo(-2, -10); ctx.lineTo(3, -4); ctx.stroke();
      ctx.fillRect(-10, -9, 2, 2); ctx.fillRect(-3, -11, 2, 2);
    } else {
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 8, 0, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0);
      ctx.moveTo(-9, -5); ctx.lineTo(-15, -12); ctx.moveTo(9, -5); ctx.lineTo(15, -12);
      ctx.moveTo(-9, 5); ctx.lineTo(-15, 12); ctx.moveTo(9, 5); ctx.lineTo(15, 12);
      ctx.moveTo(12, 1); ctx.lineTo(18, 1); ctx.stroke();
      ctx.beginPath(); ctx.arc(19, -1, 1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawMusicStream(game, y = Math.min(game.width, game.height) / 2) {
  const elapsed = ['won', 'lost'].includes(game.state)
    ? game.musicStreamStart + (game.musicPickup?.age ?? (game.musicStreamUntil - game.musicStreamStart)) : game.elapsed;
  if (game.musicStreamStart === null || elapsed >= game.musicStreamUntil - 1e-9) return;
  const duration = game.musicStreamUntil - game.musicStreamStart;
  if (duration <= 0) return;
  const progress = Math.max(0, Math.min(1, (elapsed - game.musicStreamStart) / duration));
  ctx.save();
  ctx.globalAlpha = .25;
  const length = ribbonTransform(game, progress, y);
  ctx.strokeStyle = '#e6e3ff';
  ctx.fillStyle = '#e6e3ff';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-18, -26, length + 36, 52);
  for (let lineIndex = -2; lineIndex <= 2; lineIndex++) {
    const y = lineIndex * 7;
    ctx.beginPath(); ctx.moveTo(-18, y); ctx.lineTo(length + 18, y); ctx.stroke();
  }
  const rhythm = ['whole', 'half', 'quarter', 'eighth', 'restWhole', 'restHalf', 'restQuarter',
    'restEighth', 'measure', 'eighthPair', 'quarter', 'half', 'restQuarter', 'eighth'];
  for (let index = 0, x = 20; x < length + 20; index++, x += 48) {
    const y = [-5, 2, -2, 5, 0, -4, 4, -1][index % 8];
    const symbol = rhythm[index % rhythm.length];
    if (symbol === 'measure') {
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x, -19); ctx.lineTo(x, 19); ctx.stroke();
      ctx.lineWidth = 1.4;
    } else if (symbol.startsWith('rest')) {
      ctx.beginPath();
      if (symbol === 'restWhole') ctx.rect(x - 5, -8, 10, 4);
      else if (symbol === 'restHalf') ctx.rect(x - 5, 4, 10, 4);
      else if (symbol === 'restQuarter') {
        ctx.moveTo(x + 2, y - 10); ctx.lineTo(x - 2, y - 3); ctx.lineTo(x + 3, y + 1);
        ctx.lineTo(x - 2, y + 8); ctx.lineTo(x + 1, y + 12);
      } else {
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.moveTo(x - 4, y - 3); ctx.lineTo(x + 4, y + 3);
      }
      if (symbol !== 'restWhole' && symbol !== 'restHalf') ctx.stroke();
      else ctx.fill();
    } else {
      const whole = symbol === 'whole', filled = !['whole', 'half'].includes(symbol);
      ctx.save(); ctx.translate(x, y); ctx.rotate(-.25);
      ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 3.5, 0, 0, Math.PI * 2);
      if (filled) ctx.fill(); else ctx.stroke();
      if (!whole) {
        ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(4, -19); ctx.stroke();
        if (symbol === 'eighth') {
          ctx.beginPath(); ctx.moveTo(4, -19); ctx.quadraticCurveTo(13, -16, 9, -10); ctx.stroke();
        }
      }
      ctx.restore();
      if (symbol === 'eighthPair') {
        ctx.beginPath(); ctx.ellipse(x + 10, y, 5.2, 3.5, -.25, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + 14, y); ctx.lineTo(x + 14, y - 19);
        ctx.moveTo(x + 4, y - 19); ctx.lineTo(x + 14, y - 19);
        ctx.moveTo(x + 4, y - 15); ctx.lineTo(x + 14, y - 15); ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawScaredFace() {
  ctx.save(); ctx.strokeStyle = '#26323b'; ctx.lineWidth = 1.5;
  for (const x of [-8, 8]) {
    ctx.fillStyle = '#fff8d9'; ctx.beginPath(); ctx.ellipse(x, -3, 5, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#26323b'; ctx.beginPath(); ctx.ellipse(x, -2, 1.4, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 4, -11); ctx.quadraticCurveTo(x, -15, x + 4, -11); ctx.stroke();
  }
  ctx.fillStyle = '#26323b'; ctx.beginPath(); ctx.ellipse(0, 11, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e89da0'; ctx.beginPath(); ctx.ellipse(0, 14, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

const fearSweatDrops = new WeakMap();

function drawFearSweat(enemy) {
  const cycle = Math.floor(enemy.age * 2);
  const progress = (enemy.age * 2 - cycle) / .8;
  if (progress >= 1) return;
  let drop = fearSweatDrops.get(enemy);
  if (!drop || drop.cycle !== cycle) {
    drop = { cycle, direction: Math.random() * Math.PI * 2 };
    fearSweatDrops.set(enemy, drop);
  }
  ctx.save(); ctx.translate(enemy.x, enemy.y);
  const direction = drop.direction;
  const distance = (enemy.radius ?? 19) + 3 + progress * 24;
  ctx.translate(Math.cos(direction) * distance, Math.sin(direction) * distance);
  ctx.rotate(direction + Math.PI / 2); ctx.globalAlpha *= 1 - progress;
  ctx.fillStyle = '#8edcff'; ctx.strokeStyle = '#367eaa'; ctx.lineWidth = .5;
  ctx.beginPath(); ctx.moveTo(0, -2.5);
  ctx.bezierCurveTo(-2.5, 0, -2, 2.5, 0, 2.5); ctx.bezierCurveTo(2, 2.5, 2.5, 0, 0, -2.5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function snakeSegmentsForDrawing(enemy) {
  if (Array.isArray(enemy.segments) && enemy.segments.length) return enemy.segments;
  if (game?.robots?.includes(enemy) && typeof game.snakeSegments === 'function') {
    const segments = game.snakeSegments(enemy);
    if (Array.isArray(segments) && segments.length) return segments;
  }
  return Array.from({ length: 4 }, (_, index) => ({
    x: enemy.x - index * 38, y: enemy.y, radius: 19, angle: 0, index,
  }));
}

function drawSnakeSpikes(radius) {
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const inner = radius - 3, outer = radius + 9;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle - .25) * inner, Math.sin(angle - .25) * inner);
    ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    ctx.lineTo(Math.cos(angle + .25) * inner, Math.sin(angle + .25) * inner);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

function drawSnakeTongue(x, y, angle, length = 13, spin = 0, alpha = 1, travel = 0) {
  ctx.save(); ctx.translate(x + Math.cos(angle) * travel, y + Math.sin(angle) * travel);
  ctx.rotate(angle + spin); ctx.globalAlpha *= alpha;
  ctx.strokeStyle = '#e83d49'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(11 + length, 0);
  ctx.moveTo(11 + length, 0); ctx.lineTo(15 + length, -4);
  ctx.moveTo(11 + length, 0); ctx.lineTo(15 + length, 4); ctx.stroke();
  ctx.restore();
}

function drawSnakeSegment(segment, enemy, deathProgress, damageColor) {
  const radius = segment.radius ?? 19;
  let x = segment.x, y = segment.y, spin = 0, scale = 1, alpha = 1;
  if (deathProgress !== null) {
    const index = segment.index ?? 0;
    const angle = (segment.angle ?? 0) + index * 2.27 + .65;
    x += Math.cos(angle) * deathProgress * 27;
    y += Math.sin(angle) * deathProgress * 24 + deathProgress * deathProgress * 48;
    spin = deathProgress * (index % 2 ? -4 : 4);
    scale = Math.max(.05, 1 - deathProgress * .55);
    alpha = Math.max(0, 1 - deathProgress * .92);
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate((segment.angle ?? 0) + spin);
  ctx.globalAlpha *= alpha; ctx.scale(scale, scale);
  if (segment.index !== 0) drawSnakeSpikes(radius);
  ctx.fillStyle = damageColor ?? '#9ba6ac'; ctx.strokeStyle = '#303d46'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = damageColor ? '#ffd4d6' : '#c7ced1';
  ctx.beginPath(); ctx.arc(0, 0, radius - 4, -.95, .95); ctx.strokeStyle = '#697780'; ctx.lineWidth = 1.4; ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#59666f';
    ctx.beginPath(); ctx.moveTo(-11, side * 9); ctx.lineTo(11, side * 9);
    ctx.lineTo(7, side * 14); ctx.lineTo(-7, side * 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#bd3944';
    ctx.fillRect(-7, side < 0 ? -13 : 10, 14, 3);
  }
  if (segment.index === 0) {
    ctx.fillStyle = damageColor ?? '#9ba6ac';
    ctx.beginPath(); ctx.moveTo(-2, -15); ctx.quadraticCurveTo(9, -19, 17, -10);
    ctx.lineTo(17, 10); ctx.quadraticCurveTo(8, 18, -2, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
    const scared = enemy.afraid && deathProgress === null;
    for (const eyeY of [-7, 7]) {
      ctx.fillStyle = scared ? '#fff8d9' : deathProgress === null ? '#f4d447' : '#657078';
      ctx.strokeStyle = '#202b32'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(7, eyeY, 4.5, scared ? 4.5 : 3.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#202b32';
      ctx.beginPath(); ctx.ellipse(8, eyeY + (scared ? -1 : 0), scared ? 1.4 : 1, scared ? 2 : 2.4, 0, 0, Math.PI * 2); ctx.fill();
      if (scared) {
        ctx.beginPath(); ctx.moveTo(3, eyeY - 5); ctx.quadraticCurveTo(7, eyeY - 8, 11, eyeY - 5); ctx.stroke();
      }
    }
  } else if (segment.index === 1) {
    ctx.fillStyle = '#66737b';
    ctx.beginPath(); ctx.moveTo(-3, -9); ctx.lineTo(3, -9); ctx.lineTo(3, -3);
    ctx.lineTo(9, -3); ctx.lineTo(9, 3); ctx.lineTo(3, 3); ctx.lineTo(3, 9);
    ctx.lineTo(-3, 9); ctx.lineTo(-3, 3); ctx.lineTo(-9, 3); ctx.lineTo(-9, -3);
    ctx.lineTo(-3, -3); ctx.closePath(); ctx.fill();
  } else if (segment.index === 2) {
    ctx.fillStyle = '#343e45'; ctx.strokeStyle = '#d1d6d7'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(-8.5, 0, 5.5, 2.5, -.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(8.5, 0, 5.5, 2.5, -.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    for (const x of [-7, 7]) {
      ctx.fillStyle = '#d82f3d'; ctx.strokeStyle = '#79202a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, 0, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSnakeRobot(enemy, deathProgress = null, damageColor = null) {
  const segments = [...snakeSegmentsForDrawing(enemy)].sort((a, b) => (b.index ?? 0) - (a.index ?? 0));
  const head = segments.find(segment => segment.index === 0) ?? segments[segments.length - 1];
  if (!head) return;
  if (deathProgress !== null) {
    if (deathProgress > .06) {
      const progress = Math.max(0, Math.min(1, (deathProgress - .06) / .86));
      drawSnakeTongue(head.x, head.y, head.angle ?? 0, 15 + progress * 18,
        progress * 12, 1 - progress, progress * 50);
    }
  } else if (!enemy.afraid && !enemy.asleep && enemy.age % 2.2 > 1.82) {
    const flick = (enemy.age % 2.2 - 1.82) / .38;
    drawSnakeTongue(head.x, head.y, head.angle ?? 0, 7 + Math.sin(flick * Math.PI) * 7);
  }
  for (const segment of segments) drawSnakeSegment(segment, enemy, deathProgress, damageColor);
}

function drawRobot(enemy, deathProgress = null, damageProgress = null, terrains = []) {
  ctx.save();
  const damageColor = damageProgress === null ? null : Math.floor(damageProgress * 4) % 2 === 0 ? '#dc626b' : '#f2a0a5';
  drawRobotBody(enemy, deathProgress, damageColor, terrains);
  const submerged = enemy.octopusState === 'swim' && deathProgress === null;
  if (enemy.afraid && enemy.fleeMoving && !enemy.asleep && deathProgress === null && !submerged) drawFearSweat(enemy);
  if (enemy.shield && deathProgress === null && !submerged) {
    ctx.strokeStyle = SHIELDS[enemy.shield].color;
    ctx.lineWidth = 3;
    ctx.globalAlpha *= .8;
    ctx.beginPath(); ctx.arc(enemy.x, enemy.y, (enemy.radius ?? 19) + 9, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawRoboMoon(enemy, deathProgress = null, damageColor = null) {
  const full = enemy.moonFullness ?? 0;
  const age = enemy.asleep || deathProgress !== null ? 0 : enemy.age ?? 0;
  const glow = deathProgress === null ? enemy.moonGlow ?? 0 : 0;
  ctx.save();
  if (deathProgress !== null) {
    ctx.rotate(deathProgress * 2);
    ctx.scale(1 - deathProgress, 1 - deathProgress);
  } else if (enemy.moonState === 'wander' || !enemy.moonState) {
    ctx.rotate(Math.sin(age * 2) * .08);
  }
  if (glow > 0) {
    const halo = ctx.createRadialGradient(0, 0, 19, 0, 0, 58);
    halo.addColorStop(0, `rgba(255,230,71,${glow * .7})`);
    halo.addColorStop(.55, `rgba(255,220,53,${glow * .25})`);
    halo.addColorStop(1, 'rgba(255,220,53,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();
  }
  const tip = 1 - full;
  ctx.beginPath(); ctx.moveTo(9 * tip, -27);
  ctx.bezierCurveTo(-36, -27, -36, 27, 13 * tip, 27);
  ctx.bezierCurveTo(-5 + 41 * full, 14 + 13 * full, -16 + 52 * full, -6 - 21 * full, 9 * tip, -27);
  ctx.closePath();
  ctx.fillStyle = damageColor ?? '#9855cf';
  ctx.strokeStyle = '#4c216e'; ctx.lineWidth = 2;
  ctx.fill(); ctx.stroke();
  ctx.clip();
  ctx.fillStyle = '#59277d';
  for (const [x, y, radius] of [[-8, -20, 2.8], [-21, -1, 2.4], [-15, 17, 2.3],
    [0, 22, 3], [13, -19, 3.2], [22, -1, 2.5], [16, 18, 3.4], [3, -23, 1.4]]) {
    ctx.beginPath(); ctx.ellipse(x, y, radius, radius * .7, -.5, 0, Math.PI * 2); ctx.fill();
  }
  const squint = Math.sin(age * 5) * 1.2;
  ctx.fillStyle = '#ffe54e';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.globalAlpha *= side === 1 ? full : 1;
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column <= row; column++) {
        const x = -15 + column * 2.6;
        ctx.fillRect(side === -1 ? x : -x - 2, -13 + row * 2.6 + squint * (3 - row) / 3, 2, 2);
      }
    }
    ctx.restore();
  }
  const open = 3 + (Math.sin(age * 7) + 1) * 2.5;
  ctx.beginPath();
  ctx.moveTo(-16, 7);
  ctx.lineTo(1 + full * 16, 5);
  ctx.lineTo(-2 + full * 2, 8 + open);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawRoboTrashBin(enemy, deathProgress = null, damageColor = null) {
  const progress = deathProgress ?? 0;
  ctx.save();
  if (deathProgress === null) {
    if (enemy.binState && !['roam', 'escape'].includes(enemy.binState)) {
      const rock = Math.sin((enemy.age ?? 0) * 3) * .12;
      const distance = enemy.binDestination ? Math.hypot(enemy.x - enemy.binDestination.x, enemy.y - enemy.binDestination.y) : 0;
      const turn = enemy.binState === 'travel' ? Math.max(0, Math.min(1, 1 - distance / enemy.binTurnDistance)) : 1;
      const angle = enemy.binAngle ?? 0;
      ctx.rotate(rock + Math.atan2(Math.sin(angle - rock), Math.cos(angle - rock)) * turn
        + (enemy.binTilt ?? 0) * Math.PI / 2);
    } else ctx.rotate(Math.sin((enemy.age ?? 0) * 3) * .12);
  }
  else {
    ctx.globalAlpha *= Math.min(1, (1 - progress) / .25);
    ctx.translate(progress * 12, progress * 12);
    ctx.rotate(Math.min(1, progress / .45) * 1.4);
  }
  ctx.strokeStyle = '#143a30'; ctx.lineWidth = 2;
  ctx.fillStyle = '#252b2a';
  for (const x of [-14, 14]) {
    ctx.beginPath(); ctx.arc(x, 19, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = damageColor ?? '#008459';
  ctx.beginPath(); ctx.moveTo(-19, -16); ctx.lineTo(19, -16);
  ctx.lineTo(15, 20); ctx.quadraticCurveTo(0, 25, -15, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#006748'; ctx.fillRect(-15, -12, 4, 29);
  ctx.fillStyle = '#ffe34c';
  ctx.fillRect(-11, -7, 8, 6); ctx.fillRect(3, -7, 8, 6);
  ctx.strokeStyle = '#132c25'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-7, 11); ctx.quadraticCurveTo(0, 4, 7, 11); ctx.stroke();
  ctx.save(); ctx.translate(-18, -17);
  if (deathProgress !== null) ctx.rotate(-Math.min(1, progress / .4) * 1.2);
  else ctx.rotate(-(enemy.binTilt ?? 0) * 1.2);
  ctx.fillStyle = '#252b2a'; ctx.strokeStyle = '#111817';
  ctx.beginPath(); ctx.roundRect(-3, -6, 42, 8, 3); ctx.fill(); ctx.stroke();
  ctx.restore();
  if (deathProgress !== null && progress > .2) {
    const spill = Math.min(1, (progress - .2) / .55);
    for (const [index, piece] of (enemy.trashPieces ?? []).entries()) {
      ctx.save();
      ctx.translate(Math.cos(piece.angle) * piece.speed * spill,
        -20 + Math.sin(piece.angle) * piece.speed * spill + 35 * spill * spill);
      ctx.rotate(piece.angle + spill * 3);
      ctx.fillStyle = ['#d3c7a6', '#9cabb0', '#bc7652'][index % 3];
      if (piece.shape === 0) ctx.fillRect(-piece.size, -piece.size / 2, piece.size * 2, piece.size);
      else if (piece.shape === 1) {
        ctx.beginPath(); ctx.arc(0, 0, piece.size, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.moveTo(0, -piece.size); ctx.lineTo(piece.size, piece.size);
        ctx.lineTo(-piece.size, piece.size); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawRoboKoshi(enemy, deathProgress = null, damageColor = null) {
  const progress = deathProgress ?? 0;
  ctx.save();
  if (deathProgress !== null) {
    ctx.globalAlpha *= Math.max(0, 1 - progress);
    ctx.translate(progress * 12, progress * progress * 18);
    ctx.rotate(progress * 1.4);
    ctx.scale(Math.max(.01, 1 - progress * .65), Math.max(.01, 1 - progress * .8));
  }
  ctx.fillStyle = damageColor ?? '#454d52'; ctx.strokeStyle = '#b3bec3'; ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 7, -13); ctx.lineTo(side * 22, -30);
    ctx.lineTo(side * 19, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#aab4b9'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, -31); ctx.stroke();
  ctx.fillStyle = '#69747a'; ctx.fillRect(-4, -34, 8, 4);
  ctx.fillStyle = deathProgress !== null && progress > .6 ? '#733b3e' : '#f02f39';
  ctx.shadowColor = '#ff1d2b'; ctx.shadowBlur = deathProgress === null ? 8 : 0;
  for (const x of [-10, 10]) ctx.fillRect(x - 3.5, -6, 7, 7);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#aab4b9';
  ctx.beginPath(); ctx.moveTo(-5, 5); ctx.lineTo(5, 5); ctx.lineTo(0, 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#242a2d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-7, 12); ctx.lineTo(7, 12); ctx.stroke();
  ctx.restore();
}

function drawSnailShell() {
  ctx.beginPath();
  ctx.moveTo(-19, -15); ctx.lineTo(-9, -27); ctx.lineTo(11, -27);
  ctx.lineTo(21, -14); ctx.lineTo(21, 10); ctx.lineTo(9, 22);
  ctx.lineTo(-8, 22); ctx.lineTo(-19, 10);
  ctx.closePath();
  ctx.fillStyle = '#777f80'; ctx.strokeStyle = '#303d3f'; ctx.lineWidth = 2;
  ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#826345';
  ctx.fillRect(-19, -27, 8, 49);
  ctx.fillStyle = '#a17a4c';
  ctx.fillRect(-11, -27, 32, 5);
  ctx.restore();
  ctx.strokeStyle = '#394446'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-13, 11); ctx.lineTo(-13, -8); ctx.lineTo(-7, -17);
  ctx.lineTo(4, -17); ctx.lineTo(13, -8); ctx.lineTo(13, 6);
  ctx.lineTo(4, 16); ctx.lineTo(-5, 16); ctx.lineTo(-10, 11);
  ctx.moveTo(-5, 16); ctx.lineTo(0, 8); ctx.lineTo(5, 1);
  ctx.lineTo(5, -5); ctx.lineTo(1, -8); ctx.lineTo(-3, -5);
  ctx.lineTo(-3, 1); ctx.lineTo(0, 4); ctx.stroke();
}

function drawRoboLoveBug(enemy, deathProgress = null, damageColor = null) {
  const dying = deathProgress !== null, progress = deathProgress ?? 0;
  const split = Math.max(0, (progress - .35) / .65);
  const tears = dying ? Math.min(1, progress / .3) : 0;
  const stride = enemy.loveBugStride ?? 0;
  ctx.save();
  ctx.rotate((enemy.phase ?? -Math.PI / 2) + Math.PI / 2);
  ctx.globalAlpha *= dying ? Math.max(0, 1 - split) : 1;
  ctx.strokeStyle = '#522631'; ctx.lineWidth = 2;
  if (!dying || progress < .35) {
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const shuffle = dying || enemy.asleep ? 0 : Math.sin(stride + i * Math.PI + side) * 2.5;
      ctx.beginPath(); ctx.moveTo(side * 18, -5 + i * 10);
      ctx.lineTo(side * (27 + shuffle), -10 + i * 12 + shuffle); ctx.stroke();
    }
  }
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(side * split * 35, split * 20);
    ctx.rotate(side * split * .9);
    ctx.fillStyle = damageColor ?? '#f29ac2'; ctx.strokeStyle = '#743d68'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, -9);
    ctx.bezierCurveTo(side * 30, -13, side * 30, 25, 0, 25);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#9346b2';
    ctx.beginPath(); ctx.moveTo(0, 19);
    ctx.bezierCurveTo(-31, 2, -13, -9, 0, 2);
    ctx.bezierCurveTo(13, -9, 31, 2, 0, 19); ctx.closePath(); ctx.fill();
    ctx.restore(); ctx.restore();
  }
  ctx.save(); ctx.translate(0, -split * 40); ctx.rotate(split * .4);
  ctx.strokeStyle = '#522631'; ctx.lineWidth = 2.5;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 10, -20); ctx.lineTo(side * 18, -33); ctx.stroke();
    ctx.fillStyle = '#722d40';
    ctx.beginPath(); ctx.arc(side * 19, -35, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = damageColor ?? '#485158'; ctx.strokeStyle = '#252d33'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-22, -7);
  ctx.bezierCurveTo(-22, -31, 22, -31, 22, -7); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (const side of [-1, 1]) {
    const x = side * 8;
    ctx.fillStyle = '#a0a9af'; ctx.fillRect(x - 5, -20, 10, 10);
    ctx.fillStyle = '#ef3646'; ctx.fillRect(x - 3, -18, 6, 6);
    if (tears > 0) {
      ctx.fillStyle = '#55bafa';
      ctx.beginPath(); ctx.ellipse(x, -12, 3 + tears * 3, 1 + tears * 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9efff';
      ctx.beginPath(); ctx.ellipse(x - 1, -14, 1, tears * 2, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore(); ctx.restore();
}

function drawRoboFly(enemy, deathProgress = null, damageColor = null) {
  const age = enemy.age ?? 0;
  const flutter = deathProgress === null ? Math.sin(age * 48) * .28 : 0;
  ctx.save();
  ctx.rotate(enemy.phase ?? 0);
  ctx.strokeStyle = '#4d5b60'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  for (const side of [-1, 1]) for (const x of [-15, -8, -1]) {
    ctx.beginPath(); ctx.moveTo(x, 7); ctx.lineTo(x - 3 + side * 2, 12 + side * 2);
    ctx.lineTo(x - 6 + side * 3, 17 + side * 3); ctx.stroke();
  }
  ctx.fillStyle = damageColor ?? '#65757a'; ctx.strokeStyle = '#303d42'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(-8, 5, 13, 8, -.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (const [index, angle] of [-.9, -.2].entries()) {
    ctx.save(); ctx.translate(-4, -2); ctx.rotate(angle + flutter * (index ? 1 : -1));
    ctx.fillStyle = '#f2f8f6'; ctx.strokeStyle = '#91aaae'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(-10, 0, 12, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#c2d0d2'; ctx.lineWidth = .8;
    ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(-19, 0); ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = '#c2d0d2'; ctx.lineWidth = 1.5;
  for (const [x, tipX, tipY] of [[5, 2, -24], [14, 22, -19]]) {
    ctx.beginPath(); ctx.moveTo(x, -11); ctx.lineTo(tipX, tipY); ctx.stroke();
    ctx.fillStyle = '#303d42';
    ctx.beginPath(); ctx.arc(tipX, tipY, 2.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#303d42'; ctx.lineWidth = 2;
  ctx.fillStyle = damageColor ?? '#84969a';
  ctx.beginPath(); ctx.ellipse(9, -4, 11, 10, -.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#303d42';
  for (const [x, y] of [[5, -7], [13, -2]]) {
    ctx.beginPath(); ctx.arc(x, y, 4.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = damageColor ?? '#84969a';
  ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(28, 8); ctx.lineTo(19, 5);
  ctx.lineTo(15, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawRoboCrab(enemy, deathProgress = null, damageColor = null) {
  const dying = deathProgress !== null, progress = deathProgress ?? 0;
  const age = enemy.age ?? 0;
  const stride = enemy.crabStride ?? 0;
  const warning = !dying && !enemy.asleep && !enemy.afraid && enemy.crabSpeedTime <= .65;
  ctx.save();
  ctx.globalAlpha *= dying ? Math.max(0, 1 - Math.max(0, progress - .4) / .6) : 1;
  ctx.strokeStyle = '#343e44'; ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(side, 1);
    for (let i = 0; i < 3; i++) {
      const step = dying ? 0 : Math.sin(stride + i * Math.PI * .7) * 3;
      ctx.fillStyle = '#737d83';
      ctx.beginPath(); ctx.moveTo(15, 8 + i * 2); ctx.lineTo(31 + step, 13 + i * 3);
      ctx.lineTo(23 + step, 25 + i); ctx.lineTo(24 + step, 17 + i * 2);
      ctx.lineTo(13, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = damageColor ?? '#d33c43'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(21, 2); ctx.lineTo(35, 2);
    ctx.lineTo(35, -24); ctx.lineTo(29, -24); ctx.stroke();
    ctx.strokeStyle = '#343e44'; ctx.lineWidth = 2;
    ctx.restore();
  }
  ctx.fillStyle = damageColor ?? '#929ba1';
  ctx.beginPath(); ctx.roundRect(-23, -7, 46, 26, 12); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#c9ced1'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-14, -3); ctx.lineTo(14, -3); ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#737d83'; ctx.fillRect(side * 10 - 1.5, -17, 3, 10);
  }
  ctx.fillStyle = '#202a30'; ctx.strokeStyle = '#202a30'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-13, 12);
  if (dying || warning) {
    ctx.quadraticCurveTo(0, dying ? -7 : -4, 13, 12);
    ctx.lineTo(11, 17); ctx.quadraticCurveTo(0, 9, -11, 17); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c26c74';
    ctx.beginPath(); ctx.ellipse(0, 12, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.lineTo(-13, 7); ctx.lineTo(13, 7); ctx.lineTo(13, 12); ctx.stroke();
  }
  const blink = !dying && !enemy.asleep && age % 4 > 3.78;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * (10 + progress * 35), -19 - progress * 55 + progress * progress * 45);
    if (dying) ctx.rotate(side * progress * 5);
    ctx.fillStyle = '#343e44'; ctx.fillRect(-8, -4, 16, 8);
    for (let column = 0; column < 5; column++) for (let row = 0; row < (blink ? 1 : 2); row++) {
      ctx.fillStyle = column === 2 ? '#36b956' : '#79f58a';
      ctx.fillRect(-6 + column * 2.5, blink ? 0 : -2 + row * 3, 1.7, 2);
    }
    ctx.restore();
    ctx.save();
    ctx.translate(side * (30 + progress * 45), -27 - progress * 35 + progress * progress * 60);
    ctx.scale(side, 1);
    if (dying) ctx.rotate(progress * 6);
    const opening = dying ? .5 : .12 + (Math.sin(age * 5) + 1) * .2;
    ctx.fillStyle = damageColor ?? '#d33c43'; ctx.strokeStyle = '#6e282e'; ctx.lineWidth = 1.5;
    ctx.save(); ctx.rotate(-opening);
    ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(-7, -11);
    ctx.lineTo(8, -11); ctx.lineTo(0, -1); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.rotate(opening);
    ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(7, 3);
    ctx.lineTo(7, -4); ctx.lineTo(0, -2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.restore();
  }
  ctx.restore();
  if (dying && progress > .15) {
    const smoke = (progress - .15) / .85;
    ctx.save(); ctx.globalAlpha *= Math.sin(Math.PI * smoke) * .8;
    for (let i = 0; i < 7; i++) {
      const angle = i * Math.PI * 2 / 7;
      ctx.fillStyle = i % 2 ? '#7f898e' : '#c1c9cc';
      ctx.beginPath(); ctx.arc(Math.cos(angle) * smoke * 25,
        Math.sin(angle) * smoke * 15 - smoke * 18, 4 + smoke * 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawRoboSnail(enemy, deathProgress = null, damageColor = null) {
  const progress = deathProgress ?? 0;
  const age = enemy.age ?? 0;
  const mouthOpen = deathProgress === null ? .15 + .85 * (Math.sin(age * 5) + 1) / 2 : 1;
  if (deathProgress === null || progress < .52) {
    ctx.save(); ctx.translate(8, 2); drawSnailShell(); ctx.restore();
  } else {
    const split = Math.min(1, (progress - .52) / .48);
    ctx.save(); ctx.globalAlpha *= 1 - split;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(8 + side * split * 14, 2 + split * 3);
      ctx.rotate(side * split * .32);
      ctx.beginPath();
      ctx.rect(side < 0 ? -30 : 0, -30, 30, 60);
      ctx.clip();
      drawSnailShell();
      ctx.restore();
    }
    ctx.restore();
  }
  const retreat = deathProgress === null ? 0 : Math.max(0, Math.min(1, (progress - .24) / .28));
  if (retreat < 1) {
    ctx.save();
    ctx.translate(retreat * 7, -retreat * 3);
    ctx.scale(Math.max(.01, 1 - retreat), Math.max(.01, 1 - retreat));
    ctx.globalAlpha *= 1 - retreat;
    ctx.fillStyle = damageColor ?? '#79c96c'; ctx.strokeStyle = '#355a43'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-27, 23); ctx.lineTo(-27, 4);
    ctx.quadraticCurveTo(-27, -5, -17, -5); ctx.quadraticCurveTo(-6, -5, -6, 5);
    ctx.lineTo(-6, 20); ctx.lineTo(19, 20); ctx.lineTo(13, 24);
    ctx.lineTo(-27, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(-17, 12); ctx.scale(1, mouthOpen); ctx.translate(17, -12);
    ctx.fillStyle = '#26353d';
    ctx.beginPath(); ctx.moveTo(-22, 12); ctx.lineTo(-22, 9);
    ctx.bezierCurveTo(-22, 0, -12, 0, -12, 9);
    ctx.lineTo(-12, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#edf2e8'; ctx.fillRect(-21, 8, 8, 4);
    ctx.strokeStyle = '#384044'; ctx.lineWidth = 1;
    ctx.strokeRect(-21, 8, 8, 4);
    ctx.beginPath(); ctx.moveTo(-18.5, 8); ctx.lineTo(-18.5, 12);
    ctx.moveTo(-15.5, 8); ctx.lineTo(-15.5, 12); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }
  const antennaScale = deathProgress === null ? 1 : Math.max(0, 1 - progress / .24);
  if (antennaScale > 0) {
    ctx.save(); ctx.translate(-17, -4); ctx.scale(antennaScale, antennaScale);
    ctx.fillStyle = damageColor ?? '#79c96c'; ctx.strokeStyle = '#355a43'; ctx.lineWidth = 1.5;
    for (const x of [-6, 6]) {
      const bounce = deathProgress === null ? Math.sin(age * 6 + (x < 0 ? 0 : .8)) * 1.5 : 0;
      ctx.fillRect(x - 1.5, -14 + bounce, 3, 14 - bounce); ctx.strokeRect(x - 1.5, -14 + bounce, 3, 14 - bounce);
      ctx.save(); ctx.translate(0, bounce);
      ctx.beginPath(); ctx.ellipse(x, -15, 5.5, 2.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ed3139'; ctx.fillRect(x - 3.5, -16, 7, 2);
      ctx.strokeStyle = '#384044'; ctx.lineWidth = .7;
      ctx.strokeRect(x - 3.5, -16, 7, 2);
      ctx.beginPath(); ctx.moveTo(x - 1, -16); ctx.lineTo(x - 1, -14);
      ctx.moveTo(x + 1, -16); ctx.lineTo(x + 1, -14); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = damageColor ?? '#79c96c'; ctx.strokeStyle = '#355a43'; ctx.lineWidth = 1.5;
    }
    ctx.restore();
  }
}

function drawCowGrass(enemy) {
  if (enemy.type !== 'robo-cow' || !enemy.cowEating) return;
  const brick = game.bricks[game.perimeter[enemy.cowTargetIndex]];
  const owner = brick && game.bricks[brick.absorbedBy ?? brick.id];
  if (!owner || ['cinder', 'goal'].includes(owner.kind)) return;
  const progress = Math.max(0, Math.min(1, enemy.cowEatTime / COW_EAT_DURATION));
  if (progress >= 1) return;
  const edge = brickRegions(game.bricks, game.width, game.height).get(brick.id).edge;
  const horizontal = edge === 'top' || edge === 'bottom';
  const length = horizontal ? brick.w : brick.h, depth = 6;
  const [x, y, angle] = {
    top: [brick.x, brick.y + brick.h, 0],
    right: [brick.x, brick.y, Math.PI / 2],
    bottom: [brick.x + brick.w, brick.y, Math.PI],
    left: [brick.x + brick.w, brick.y + brick.h, -Math.PI / 2],
  }[edge];
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.globalAlpha *= Math.min(1, enemy.cowEatTime / .2);
  ctx.beginPath(); ctx.roundRect(0, 0, length, depth, 3); ctx.clip();
  ctx.beginPath(); ctx.rect(length * progress, 0, length * (1 - progress), depth); ctx.clip();
  ctx.fillStyle = '#34963b'; ctx.fillRect(0, 0, length, depth);
  ctx.lineWidth = 1.4; ctx.lineCap = 'round';
  for (let row = 0; row < depth; row += 7) {
    for (let column = 3 + (row % 2) * 3; column < length; column += 9) {
      ctx.strokeStyle = (column + row) % 3 ? '#8bd34e' : '#226f32';
      ctx.beginPath();
      ctx.moveTo(column - 2, row + 2); ctx.lineTo(column, row + 6);
      ctx.lineTo(column + 2, row + 1);
      ctx.moveTo(column, row + 6); ctx.lineTo(column + 4, row + 3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawRoboCow(enemy, deathProgress = null, damageColor = null) {
  const progress = deathProgress ?? 0, age = enemy.age ?? 0;
  const eatingBob = deathProgress === null && enemy.cowEating
    ? 5 + Math.sin(age * 11) * 2 : 0;
  ctx.save();
  ctx.rotate(enemy.facingAngle ?? 0);
  ctx.scale((enemy.afraid ? enemy.fleeDirection ?? 1 : enemy.cowDirection ?? 1) < 0 ? 1 : -1, 1);
  const collapse = deathProgress === null ? 0 : Math.max(0, (progress - .3) / .7);
  const bodyDrop = collapse * collapse * 48;
  const bodyAlpha = Math.max(0, 1 - collapse / .88);
  ctx.save(); ctx.translate(0, bodyDrop); ctx.globalAlpha *= bodyAlpha;
  ctx.fillStyle = damageColor ?? '#9451bd'; ctx.strokeStyle = '#382849'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(-1, 2, 24, 18, -.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#12151a';
  for (const [x, y, rx, ry] of [[-13, -5, 6, 5], [6, 7, 8, 6], [12, -9, 4, 3]]) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -.35, 0, Math.PI * 2); ctx.fill();
  }
  for (const [index, x] of [-16, 13].entries()) for (const side of [-1, 1]) {
    const legProgress = deathProgress === null ? 0 : Math.max(0, (progress - .32) / .48);
    const stride = deathProgress === null && !enemy.asleep && (!enemy.cowEating || enemy.afraid)
      ? Math.sin((enemy.distance ?? 0) / 12 + index * Math.PI) * side : 0;
    ctx.save();
    ctx.translate(x + side * legProgress * (21 + index * 5), 14 + legProgress * legProgress * 38 - Math.max(0, stride) * 3);
    ctx.rotate(side * legProgress * 4 + stride * .45);
    ctx.fillStyle = damageColor ?? '#673b8e'; ctx.strokeStyle = '#382849'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-4, -2, 8, 13, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#343039'; ctx.fillRect(-5, 8, 10, 5);
    ctx.restore();
  }
  ctx.restore();
  const headDetached = deathProgress !== null && progress > .02;
  const headFly = headDetached ? Math.min(1, (progress - .02) / .62) : 0;
  if (!headDetached || progress < .72) {
    ctx.save();
    if (headDetached) {
      ctx.translate(13 + headFly * 25, -13 - Math.sin(headFly * Math.PI) * 31 + headFly * headFly * 39);
      ctx.rotate(headFly * 5);
      ctx.globalAlpha *= Math.max(0, 1 - Math.max(0, progress - .5) / .35);
    } else ctx.translate(11, -11 + eatingBob);
    ctx.fillStyle = damageColor ?? '#a663cc'; ctx.strokeStyle = '#382849'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#723b94'; ctx.beginPath();
    ctx.ellipse(-10, -9, 5, 3, -.7, 0, Math.PI * 2); ctx.ellipse(9, -9, 5, 3, .7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8d8a2'; ctx.beginPath(); ctx.moveTo(-5, -10); ctx.lineTo(-8, -18); ctx.lineTo(-1, -12);
    ctx.moveTo(5, -10); ctx.lineTo(9, -18); ctx.lineTo(10, -9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#16191d'; ctx.beginPath(); ctx.ellipse(0, 6, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dfa9bd'; ctx.beginPath(); ctx.ellipse(0, 4, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd92f'; ctx.strokeStyle = '#45381d'; ctx.lineWidth = 1.3;
    for (const x of [-5, 5]) {
      ctx.beginPath(); ctx.roundRect(x - 2.5, -6, 5, 7, 1); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#352b1a'; ctx.fillRect(x - 1, -4, 2, 4); ctx.fillStyle = '#ffd92f';
    }
    ctx.restore();
  }
  if (deathProgress !== null && progress > .04 && progress < .82) {
    const pop = Math.min(1, (progress - .04) / .18);
    ctx.save(); ctx.translate(8, -10 - pop * 24); ctx.globalAlpha *= Math.min(1, (progress - .04) / .08);
    ctx.strokeStyle = '#d7e2e4'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 5; i++) {
      const x = Math.sin(i * Math.PI / 2) * 4, y = i * 4;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

function drawRoboUnicorn(enemy, deathProgress = null, damageColor = null) {
  const progress = deathProgress ?? 0;
  const colors = ['#fa596f', '#ffad42', '#ffe65a', '#69d58e', '#53b9f1', '#a77bf0'];
  const drawHead = (dying = false) => {
    ctx.fillStyle = damageColor ?? (enemy.angry ? '#e64b58' : '#f5b5d3');
    ctx.strokeStyle = '#71364f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-20, 27);
    ctx.bezierCurveTo(-3, 15, -12, 4, -17, -7);
    ctx.bezierCurveTo(-27, -26, -8, -31, 8, -21);
    ctx.bezierCurveTo(16, -16, 15, -7, 24, 1);
    ctx.bezierCurveTo(35, 10, 25, 21, 17, 15);
    ctx.bezierCurveTo(11, 9, 8, 8, 4, 12);
    ctx.bezierCurveTo(2, 20, -8, 27, -20, 27);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = enemy.angry ? '#b9344c' : '#d875aa'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-18, 23); ctx.bezierCurveTo(0, 15, -8, 2, -10, -5); ctx.stroke();
    for (const [index, color] of colors.entries()) {
      const x = -29 + index * 4;
      ctx.fillStyle = color; ctx.strokeStyle = '#71364f'; ctx.lineWidth = .7;
      ctx.beginPath(); ctx.moveTo(x + 7, -25 + index * .8);
      ctx.bezierCurveTo(x - 8, -22, x - 8, 6, x - 2, 23 - index * 1.5);
      ctx.lineTo(x + 3, 20 - index * 1.5);
      ctx.bezierCurveTo(x - 3, 3, x - 3, -20, x + 11, -23 + index * .8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = damageColor ?? (enemy.angry ? '#e64b58' : '#f5b5d3');
    ctx.strokeStyle = '#71364f'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-9, -18); ctx.quadraticCurveTo(-18, -23, -10, -36);
    ctx.quadraticCurveTo(1, -28, -1, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d875aa'; ctx.beginPath(); ctx.moveTo(-9, -23); ctx.lineTo(-10, -31); ctx.lineTo(-5, -24); ctx.fill();
    if (!dying) {
      ctx.fillStyle = '#ffd92f'; ctx.strokeStyle = '#97631c'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(5, -21); ctx.lineTo(24, -40); ctx.lineTo(13, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11, -25); ctx.lineTo(16, -23); ctx.moveTo(15, -29); ctx.lineTo(19, -28); ctx.stroke();
    }
    ctx.fillStyle = '#ffd92f'; ctx.strokeStyle = '#71364f'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(1, -14); ctx.quadraticCurveTo(7, -19, 12, -12);
    ctx.quadraticCurveTo(7, -6, 2, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#45381d'; ctx.fillRect(6, -14, 2, 6);
    ctx.fillStyle = '#71364f'; ctx.beginPath(); ctx.ellipse(23, 3, 2, 1.5, .5, 0, Math.PI * 2); ctx.fill();
    const gape = !dying && enemy.resting ? Math.min(1, (enemy.unicornStateTime ?? 1) / .25) : 0;
    const open = !dying && (enemy.mouthOpen || gape > 0);
    const width = 7 + gape * 6;
    const height = open ? 8 + gape * 8 : 3.5;
    ctx.save(); ctx.translate(22 + gape * 3, 12 + gape * 5); ctx.rotate(-.35);
    ctx.fillStyle = '#535d66'; ctx.strokeStyle = '#384149'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, 0, width, height, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (gape > 0) {
      ctx.fillStyle = '#2b3036';
      ctx.beginPath(); ctx.ellipse(0, 1, width * .7, height * .62, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#c4cdd5';
    const toothSpacing = 4 + gape * 2;
    for (const x of [-toothSpacing, 0, toothSpacing]) {
      ctx.fillRect(x - 1.5, open ? 2 - height : -2, 3, 3 + gape);
      if (open) ctx.fillRect(x - 1.5, height - 5 - gape, 3, 3 + gape);
    }
    ctx.restore();
  };
  const drawRainbow = (sweep = Math.PI) => {
    if (sweep <= .001) return;
    for (const [index, color] of colors.entries()) {
      ctx.strokeStyle = color; ctx.lineWidth = 5.2;
      ctx.beginPath(); ctx.arc(0, 9, 29 - index * 4.2, Math.PI, Math.PI + sweep); ctx.stroke();
    }
  };
  if (deathProgress !== null) {
    if (progress < .48) {
      ctx.save(); ctx.globalAlpha *= Math.max(0, 1 - progress / .48);
      ctx.rotate(enemy.facingAngle ?? enemy.phase ?? 0);
      drawHead(true);
      ctx.restore();
    }
    if (progress > .18) {
      const morph = Math.min(1, (progress - .18) / .35);
      const sweep = progress < .5 ? Math.PI : Math.PI * Math.max(0, 1 - (progress - .5) / .48);
      ctx.save(); ctx.translate(-2, 0);
      ctx.globalAlpha *= Math.min(1, morph * 1.6);
      drawRainbow(sweep);
      ctx.restore();
    }
    if (progress < .6) {
      const launch = Math.min(1, progress / .4);
      ctx.save(); ctx.translate(9 + launch * 50, -20 - launch * 36 + launch * launch * 33);
      ctx.rotate(launch * 5); ctx.globalAlpha *= Math.max(0, 1 - launch);
      ctx.fillStyle = '#ffd92f'; ctx.strokeStyle = '#97631c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-4, -1); ctx.lineTo(15, -20); ctx.lineTo(4, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    return;
  }
  ctx.save(); ctx.rotate(enemy.facingAngle ?? enemy.phase ?? 0);
  drawHead();
  ctx.restore();
}

function drawFrogFly(fly) {
  ctx.save(); ctx.translate(fly.x, fly.y);
  ctx.scale(.46, .46);
  ctx.rotate(Math.cos(fly.phase ?? 0) < 0 ? -.15 : .15);
  ctx.strokeStyle = '#202c30'; ctx.lineWidth = 2.5;
  const flutter = Math.sin((fly.age ?? 0) * 55) * .3;
  for (const [x, y, angle] of [[15, -12, -.7 + flutter], [25, -5, .15 - flutter]]) {
    ctx.fillStyle = '#d6e5e9bb';
    ctx.beginPath(); ctx.ellipse(x, y, 17, 7, angle, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    line([[x - 9, y], [x + 9, y]], '#667b82', 1);
  }
  ctx.fillStyle = '#535f60';
  ctx.beginPath(); ctx.ellipse(6, 12, 21, 14, .7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (const y of [10, 18, 26]) {
    line([[-1, y], [-11, y + 9], [-15, y + 7]], '#c3cacc', 2);
    line([[15, y], [26, y + 6], [23, y + 12]], '#c3cacc', 2);
  }
  ctx.fillStyle = '#84918b';
  ctx.beginPath(); ctx.ellipse(-10, -5, 21, 20, -.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#a1c1b6';
  for (const x of [-21, -3]) {
    ctx.beginPath(); ctx.ellipse(x, -8, 8, 10, -.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, -8, 8, 10, -.5, 0, Math.PI * 2); ctx.clip();
    for (let d = -12; d <= 12; d += 5) {
      line([[x - 12, -8 + d], [x + 12, -8 + d]], '#4a6260', .8);
      line([[x + d, -20], [x + d, 4]], '#4a6260', .8);
    }
    ctx.restore();
  }
  line([[-22, -20], [-27, -34]], '#c3cacc', 2);
  line([[-4, -23], [4, -34]], '#c3cacc', 2);
  ctx.fillStyle = '#c3cacc';
  for (const x of [-27, 4]) { ctx.beginPath(); ctx.arc(x, -34, 3.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-26, 1); ctx.lineTo(-40, 15); ctx.lineTo(-22, 8); ctx.fill(); ctx.stroke();
  ctx.restore();
  if (fly.carriesHeart) {
    ctx.save(); ctx.fillStyle = '#ef9d9d'; ctx.strokeStyle = '#17212a'; ctx.lineWidth = 3;
    ctx.font = '18px sans-serif'; ctx.textAlign = 'center';
    ctx.strokeText('♥', fly.x, fly.y - 13); ctx.fillText('♥', fly.x, fly.y - 13);
    ctx.restore();
  }
}

function drawFrogEffect(effect) {
  const progress = effect.age / effect.duration;
  ctx.save(); ctx.globalAlpha *= 1 - progress;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI * 2 / 12, reach = progress * (35 + i % 3 * 20);
    const x = effect.x + Math.cos(angle) * reach;
    const y = effect.y + Math.sin(angle) * reach * .5 - Math.sin(progress * Math.PI) * 22;
    ctx.fillStyle = effect.type === 'smoke' ? (i % 2 ? '#bbc2b3' : '#89958a') : (i % 2 ? '#49b8f5' : '#a0e2ff');
    ctx.beginPath(); ctx.arc(x, y, effect.type === 'smoke' ? 8 + progress * 13 : 3 + (1 - progress) * 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawFrogTongue(tongue) {
  const tip = { x: tongue.x + Math.cos(tongue.angle) * tongue.length,
    y: tongue.y + Math.sin(tongue.angle) * tongue.length };
  ctx.save(); ctx.lineCap = 'round';
  line([[tongue.x, tongue.y], [tip.x, tip.y]], '#642f3c', 14);
  line([[tongue.x, tongue.y], [tip.x, tip.y]], '#dd5264', 10);
  line([[tongue.x, tongue.y - 2], [tip.x, tip.y - 2]], '#f58a91', 2);
  for (const fly of tongue.caught) {
    const along = Math.min(fly.along, tongue.length);
    drawFrogFly({ ...fly, x: tongue.x + Math.cos(tongue.angle) * along,
      y: tongue.y + Math.sin(tongue.angle) * along });
  }
  ctx.restore();
}

function drawFrogSlimeBall(toast) {
  ctx.save(); ctx.translate(toast.x, toast.y); ctx.rotate(toast.angle);
  ctx.fillStyle = SLIMES[toast.color].color; ctx.strokeStyle = '#243b36'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff88'; ctx.beginPath(); ctx.ellipse(-3, -3, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFrogBoss(enemy, deathProgress = null, damageColor = null) {
  const time = enemy.stateTime ?? 0, state = enemy.state ?? 'rest';
  const shadow = enemy.shadow ?? enemy;
  if (deathProgress === null) {
    ctx.save(); ctx.fillStyle = '#06120b66';
    ctx.beginPath(); ctx.ellipse(shadow.x, shadow.y + 24, 45, 17, 0, 0, Math.PI * 2); ctx.fill();
    if (['jump-track', 'jump-fall'].includes(state)) {
      ctx.strokeStyle = '#d1db9e88'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(shadow.x, shadow.y + 24, 48, 20, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  const tongue = enemy.tongue;
  if (state === 'jump-track' && deathProgress === null) return;
  let x = enemy.x, y = enemy.y;
  const jumpHeight = game.height + 120;
  // Hind-leg extension: negative crouches the knees up, positive kicks the feet down.
  let extend = 0;
  if (deathProgress === null && state === 'jump-up') {
    const t = Math.min(1, time / .45);
    extend = t < .33 ? -12 * t / .33 : -12 + 42 * Math.min(1, (t - .33) / .3);
    y -= (Math.max(0, t - .33) / .67) ** 1.4 * jumpHeight;
  }
  if (deathProgress === null && state === 'jump-fall') {
    x = shadow.x; y = shadow.y - (1 - Math.min(1, time / .325) ** 2) * jumpHeight;
    extend = 24 * (1 - Math.min(1, time / .325));
  }
  if (deathProgress === null && state === 'hurt' && enemy.bounceTarget) y -= 18 * Math.sin(Math.PI * Math.min(1, time / .55));
  if (deathProgress === null && state === 'slam') extend = -12 * Math.max(0, 1 - time / .65);
  const walking = deathProgress === null && state === 'rest' && enemy.walking;
  const stride = walking ? (enemy.walkDistance ?? 0) * .25 : 0;
  if (walking) y -= Math.abs(Math.sin(stride)) * 2;
  ctx.save(); ctx.translate(x, y);
  if (deathProgress !== null) {
    ctx.globalAlpha *= 1 - deathProgress;
    ctx.rotate(Math.sin(deathProgress * 25) * .2);
    ctx.scale(1 + deathProgress * .3, 1 - deathProgress * .7);
  } else if (state === 'slam') ctx.scale(1 + .18 * Math.max(0, 1 - time / .65), 1 - .2 * Math.max(0, 1 - time / .65));
  const sleepShade = state === 'sleep' && deathProgress === null ? Math.floor(time * 4) % 4 : null;
  const bodyColor = damageColor ?? (sleepShade === null ? '#879779' : ['#7fa86c', '#5f9a5e', '#9cc27a', '#6e8f4f'][sleepShade]);
  const bellyColor = damageColor ?? (sleepShade === null ? '#96a286' : ['#9cc488', '#7bb874', '#b5d99a', '#88a868'][sleepShade]);
  ctx.fillStyle = bodyColor; ctx.strokeStyle = '#354638'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  // Angular, tall hind legs and the small squared forefeet follow frog.jpg.
  const hindLeg = (side, points) => {
    const kick = extend + (walking ? Math.sin(stride + (side > 0 ? Math.PI : 0)) * 3 : 0);
    ctx.beginPath();
    for (const [index, [px, py]] of points.entries()) {
      const legX = px + (py > 0 ? side * kick * .15 * py / 46 : 0);
      const legY = py + (py > 0 ? kick * py / 46 : py < -40 ? kick * .4 : 0);
      if (index) ctx.lineTo(legX, legY); else ctx.moveTo(legX, legY);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  };
  hindLeg(-1, [[-34, -22], [-49, -47], [-63, -43], [-60, 35], [-69, 37], [-69, 46], [-43, 46], [-44, 1], [-34, 19]]);
  hindLeg(1, [[34, -22], [51, -51], [65, -52], [63, 34], [73, 34], [73, 46], [44, 46], [44, -3], [35, 18]]);
  ctx.fillStyle = bellyColor;
  ctx.beginPath(); ctx.moveTo(-44, -25); ctx.lineTo(-29, -25); ctx.lineTo(-29, -37);
  ctx.lineTo(-9, -37); ctx.lineTo(-9, -27); ctx.lineTo(9, -27); ctx.lineTo(9, -37);
  ctx.lineTo(30, -37); ctx.lineTo(30, -25); ctx.lineTo(44, -25); ctx.lineTo(44, 32);
  ctx.quadraticCurveTo(0, 52, -44, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = damageColor ? '#74846d' : sleepShade === null ? '#74846d' : bodyColor;
  for (const side of [-1, 1]) {
    ctx.save();
    if (walking) {
      ctx.translate(side * 27, 1); ctx.rotate(Math.sin(stride + (side > 0 ? 0 : Math.PI)) * .35); ctx.translate(-side * 27, -1);
    }
    ctx.beginPath(); ctx.moveTo(side * 29, -1); ctx.lineTo(side * 29, 18);
    ctx.lineTo(side * 35, 18); ctx.lineTo(side * 35, 28); ctx.lineTo(side * 20, 28);
    ctx.lineTo(side * 20, 19); ctx.lineTo(side * 24, 19); ctx.lineTo(side * 24, 1); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  const blink = state === 'tongue-blink' && time < 1 && time % .2 < .085;
  const asleep = state === 'sleep';
  const glyphs = { Z: ['111', '001', '010', '100', '111'], '.': ['000', '000', '000', '000', '010'] };
  for (const [index, eyeX] of [-26, 12].entries()) {
    ctx.fillStyle = '#18251b'; ctx.fillRect(eyeX, -32, 18, 13);
    ctx.save(); ctx.beginPath(); ctx.rect(eyeX + 1, -31, 16, 11); ctx.clip();
    ctx.fillStyle = deathProgress !== null ? '#7f8250' : '#f5dc45';
    if (asleep) {
      const text = 'ZZZZ...   ', offset = Math.floor(time * 16);
      for (let col = 0; col < 11; col++) {
        const source = (col + index * 11 + offset) % (text.length * 4), glyph = glyphs[text[Math.floor(source / 4)]];
        if (!glyph || source % 4 === 3) continue;
        for (let row = 0; row < 5; row++) if (glyph[row][source % 4] === '1') ctx.fillRect(eyeX + 1 + col * 1.5, -30 + row * 2, 1.2, 1.6);
      }
    } else if (blink) ctx.fillRect(eyeX + 1, -25, 16, 2);
    else for (let col = 0; col < 5; col++) for (let row = 0; row < 3; row++) {
      ctx.fillStyle = col === 2 ? '#8e821e' : '#f5dc45';
      ctx.fillRect(eyeX + 2 + col * 3, -30 + row * 3, 2, 2);
    }
    ctx.restore();
  }
  const open = state === 'slime-charge' || tongue || state === 'hurt' || deathProgress !== null;
  ctx.fillStyle = '#29392d'; ctx.strokeStyle = '#29392d'; ctx.lineWidth = 3;
  if (open) {
    ctx.beginPath(); ctx.ellipse(0, 12, 19, state === 'slime-charge' ? 8 + Math.min(1, time / .8) * 12 : 9, 0, 0, Math.PI * 2); ctx.fill();
  } else line([[-18, 12], [-18, 6], [18, 6], [18, 12]], '#29392d', 3);
  if (state === 'lick') {
    const sweep = Math.sin(Math.min(1, time / .65) * Math.PI);
    ctx.strokeStyle = '#e76c7a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.quadraticCurveTo(24 * sweep, 27, 21 - 42 * time / .65, 5); ctx.stroke();
  }
  ctx.restore();
}

function drawToasterBoss(enemy, deathProgress = null, damageColor = null) {
  const progress = deathProgress ?? 0, dizzy = enemy.state === 'dizzy' && deathProgress === null;
  ctx.save(); ctx.translate(enemy.x, enemy.y);
  ctx.rotate(deathProgress !== null ? Math.sin(progress * 28) * .18 + progress * .7
    : dizzy ? Math.sin((enemy.age ?? 0) * 3) * .08 : enemy.angle ?? 0);
  if (deathProgress !== null) {
    ctx.globalAlpha *= Math.max(0, 1 - Math.max(0, progress - .55) / .45);
    ctx.translate(0, progress * progress * 30);
  }
  const charge = enemy.state === 'burn-charge' && deathProgress === null;
  if (charge) { ctx.shadowColor = '#ff803f'; ctx.shadowBlur = 8 + enemy.stateTime * 12; }
  ctx.fillStyle = damageColor ?? '#747d86'; ctx.strokeStyle = '#323c44'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-42, -38, 87, 73, [25, 27, 6, 6]); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = damageColor ?? '#aeb6bd';
  ctx.beginPath(); ctx.roundRect(-46, -32, 72, 70, [24, 23, 6, 6]); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d2d8dc';
  ctx.beginPath(); ctx.ellipse(-3, -33, 30, 8, -.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22292e';
  for (const y of [-37, -30]) {
    ctx.beginPath(); ctx.ellipse(-3, y, 22, 2.5, -.06, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#364149'; ctx.fillRect(35, -15, 4, 39);
  ctx.fillStyle = '#e44749'; ctx.strokeStyle = '#823237';
  ctx.beginPath(); ctx.roundRect(30, 5, 18, 8, 2); ctx.fill(); ctx.stroke();
  const glyphs = {
    E: ['111', '100', '110', '100', '111'], R: ['110', '101', '110', '101', '101'],
    O: ['111', '101', '101', '101', '111'], '!': ['010', '010', '010', '000', '010'],
  };
  for (const [index, x] of [-34, -3].entries()) {
    ctx.fillStyle = '#080e0e'; ctx.fillRect(x, -15, 24, 15);
    ctx.save(); ctx.beginPath(); ctx.rect(x + 1, -14, 22, 13); ctx.clip();
    if (dizzy) {
      const offset = Math.floor(enemy.stateTime * 12) % 42;
      ctx.fillStyle = '#ff363e';
      for (let column = 0; column < 16; column++) {
        const source = (column + index * 16 + offset) % 42;
        const letter = 'ERROR!    '[Math.floor(source / 4)];
        const glyph = glyphs[letter];
        if (!glyph || source % 4 === 3) continue;
        for (let row = 0; row < 5; row++) {
          if (glyph[row][source % 4] === '1') ctx.fillRect(x + 1 + column * 1.5, -12 + row * 2, 1.2, 1.7);
        }
      }
    } else {
      for (let col = 0; col < 7; col++) for (let row = 0; row < 4; row++) {
        ctx.fillStyle = deathProgress !== null ? '#34483e' : col === 3 ? '#1c783e' : '#66f37d';
        ctx.fillRect(x + 2 + col * 3, -13 + row * 3, 2, 2);
      }
    }
    ctx.restore();
  }
  ctx.fillStyle = '#20282e'; ctx.strokeStyle = '#20282e'; ctx.lineWidth = 3;
  if (enemy.state === 'hurt' || deathProgress !== null || (enemy.speaking && Math.sin((enemy.age ?? 0) * 10) > 0)) {
    ctx.beginPath(); ctx.ellipse(-7, 20, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f47b82'; ctx.beginPath(); ctx.ellipse(-7, 27, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
  } else line([[-32, 20], [-32, 15], [16, 15], [16, 20]], '#20282e', 3);
  if (deathProgress !== null) {
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? '#d4d9dc' : '#6c777f';
      ctx.beginPath(); ctx.arc(-22 + i * 8 + Math.sin(i * 2) * progress * 20,
        -32 - progress * (45 + i * 8), 3 + progress * 10, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawRobotBody(enemy, deathProgress = null, damageColor = null, terrains = []) {
  if (enemy.type === 'tom-frog') {
    drawFrogBoss(enemy, deathProgress, damageColor);
    return;
  }
  if (enemy.type === 'boss') {
    drawToasterBoss(enemy, deathProgress, damageColor);
    return;
  }
  if (enemy.type === 'snake') {
    drawSnakeRobot(enemy, deathProgress, damageColor);
    return;
  }
  ctx.save(); ctx.translate(enemy.x, enemy.y);
  ctx.fillStyle = damageColor ?? '#8898a7'; ctx.strokeStyle = '#d1dce4'; ctx.lineWidth = 2;
  if (enemy.type === 'robo-sharpshooter') {
    drawRoboSharpshooter(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-cat-lady') {
    drawRoboCatLady(ctx, enemy, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'goalie' || enemy.type === 'striker') {
    drawRoboGoalie(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-koshi') {
    drawRoboKoshi(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-snail') {
    drawRoboSnail(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-fly') {
    drawRoboFly(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-moon') {
    drawRoboMoon(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-star') {
    globalThis.KoshiBrickVisuals.drawRoboStar(ctx, enemy, damageColor, deathProgress);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-trash-bin') {
    drawRoboTrashBin(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-crab') {
    drawRoboCrab(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-octopus-red' || enemy.type === 'robo-octopus-blue') {
    drawRoboOctopus(enemy, deathProgress, damageColor, terrains);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-love-bug') {
    drawRoboLoveBug(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-cow') {
    drawRoboCow(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'robo-unicorn') {
    drawRoboUnicorn(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'jackolantern') {
    drawRoboJackolantern(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'ball') {
    drawRoboBall(enemy, deathProgress, damageColor);
    ctx.restore(); return;
  }
  if (enemy.type === 'bucket') {
    drawRoboBucket(enemy, deathProgress, damageColor);
    ctx.restore();
    return;
  }
  if (enemy.type === 'ram') {
    globalThis.KoshiBrickVisuals.drawRoboRam(ctx, enemy, deathProgress, damageColor);
    ctx.restore();
    return;
  }
  if (enemy.type === 'mouse') {
    for (const x of [-15, 15]) {
      ctx.save();
      if (deathProgress !== null) {
        ctx.translate(x * deathProgress * 2, 100 * deathProgress * deathProgress);
        ctx.globalAlpha *= Math.max(0, 1 - deathProgress * 1.5);
      }
      ctx.beginPath(); ctx.arc(x, -15, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (enemy.type === 'wheel') {
    ctx.save(); ctx.rotate(enemy.distance / 19);
    for (let i = 0; i < 10; i++) {
      ctx.rotate(Math.PI / 5); line([[20, 0], [24, 0]], '#596975', 4);
    }
    ctx.restore(); ctx.fillStyle = damageColor ?? '#b2ca75'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  }
  if (enemy.afraid && deathProgress === null) {
    drawScaredFace();
    ctx.restore(); return;
  }
  line([[-12,-8],[-4,-4]], '#27353d', 3); line([[12,-8],[4,-4]], '#27353d', 3);
  for (const x of [-8, 8]) {
    ctx.fillStyle = deathProgress === null ? '#d46665' : '#53616b'; ctx.fillRect(x-4,-2,8,6);
    if (enemy.type === 'mouse') for (let i = -3; i <= 3; i += 3) line([[x+i,-2],[x+i,4]], '#27353d', 1);
  }
  if (enemy.type === 'mouse' && (enemy.resting || enemy.speaking) && deathProgress === null) {
    const opening = 6 + (Math.sin(enemy.age * 8) + 1) * 1.5;
    ctx.fillStyle = '#27353d';
    ctx.beginPath(); ctx.ellipse(0, 11, 9, opening, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#f2eee0'; ctx.strokeStyle = '#596975'; ctx.lineWidth = 1;
    for (const x of [-5, 1]) {
      ctx.fillRect(x, 0, 4, 13);
      ctx.strokeRect(x, 0, 4, 13);
    }
    ctx.restore();
  } else line([[-6,11],[0,7],[6,11]], '#27353d', 2);
  ctx.restore();
}

function drawRoboGoalie(enemy, deathProgress = null, damageColor = null) {
  const progress = deathProgress ?? 0;
  const embarrassed = deathProgress !== null && progress >= .35;
  const burst = deathProgress === null ? 0 : Math.max(0, (progress - .65) / .35);
  ctx.save(); ctx.globalAlpha *= 1 - Math.min(1, burst * 2);
  const shell = ctx.createLinearGradient(-18, -24, 19, 24);
  shell.addColorStop(0, damageColor ?? (embarrassed ? '#ffc0d8' : '#e1e8ed'));
  shell.addColorStop(1, damageColor ?? (embarrassed ? '#e85c9c' : '#8496a6'));
  const egg = () => {
    ctx.beginPath(); ctx.moveTo(0, -27);
    ctx.bezierCurveTo(19, -27, 26, 0, 19, 18);
    ctx.bezierCurveTo(12, 36, -12, 36, -19, 18);
    ctx.bezierCurveTo(-26, 0, -19, -27, 0, -27); ctx.closePath();
  };
  ctx.fillStyle = shell; ctx.strokeStyle = '#354651'; ctx.lineWidth = 1.5;
  egg(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#576c7b'; ctx.lineWidth = 1.5;
  for (const x of [-9, 0, 9]) {
    ctx.beginPath(); ctx.moveTo(x * .6, -26); ctx.lineTo(x * 1.3, -37 - (x === 0 ? 2 : 0)); ctx.stroke();
    ctx.fillStyle = embarrassed ? '#ff95c5' : '#e8c561';
    ctx.beginPath(); ctx.arc(x * 1.3, -37 - (x === 0 ? 2 : 0), 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#647c8d'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(-10, 7, 20, 13, 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, 12); ctx.lineTo(4, 12);
  ctx.moveTo(-4, 16); ctx.lineTo(4, 16); ctx.stroke();
  for (const x of [-14, 14]) {
    ctx.beginPath(); ctx.arc(x, 4, 1.5, 0, Math.PI * 2); ctx.stroke();
  }
  const shirtFall = deathProgress === null ? 0 : Math.min(1, progress / .35);
  ctx.save(); ctx.translate(0, shirtFall * 48);
  ctx.globalAlpha *= Math.max(0, 1 - Math.max(0, (progress - .2) / .2));
  ctx.save(); egg(); ctx.clip();
  ctx.fillStyle = '#27a6b0'; ctx.fillRect(-25, -1, 50, 35);
  for (const x of [-18, -6, 6, 18]) {
    ctx.fillStyle = '#f5cf5c'; ctx.fillRect(x, -1, 5, 35);
    ctx.fillStyle = '#de5275'; ctx.fillRect(x + 5, -1, 4, 35);
  }
  ctx.fillStyle = '#263b61'; ctx.fillRect(-25, -1, 50, 5);
  ctx.fillStyle = '#fff0af'; ctx.strokeStyle = '#263b61'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(11, 9, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#263b61';
  ctx.beginPath(); ctx.moveTo(11, 5.5); ctx.lineTo(13, 8); ctx.lineTo(12, 11);
  ctx.lineTo(9, 11); ctx.lineTo(8, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff0af';
  ctx.beginPath(); ctx.moveTo(-15, 10); ctx.lineTo(-11, 5); ctx.lineTo(-7, 10); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = '#26353d';
  for (const x of [-8, 8]) {
    if (embarrassed) {
      ctx.strokeStyle = '#26353d'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(x - 3, -10); ctx.lineTo(x, -7); ctx.lineTo(x + 3, -10); ctx.stroke();
    } else if (enemy.type === 'striker') {
      ctx.beginPath(); ctx.arc(x, -12, 3.5, 0, Math.PI); ctx.fill();
    } else {
      ctx.beginPath(); ctx.ellipse(x, -11, 2.5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (enemy.type === 'striker') {
    ctx.strokeStyle = '#171d22'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-14, -12); ctx.lineTo(14, -12); ctx.stroke();
    ctx.fillStyle = '#704122';
    ctx.save(); ctx.translate(0, -5.5);
    ctx.beginPath(); ctx.moveTo(0, -2);
    ctx.bezierCurveTo(-5, -8, -9, 3, -18, -3);
    ctx.bezierCurveTo(-15, 5, -5, 7, 0, 1);
    ctx.bezierCurveTo(5, 7, 15, 5, 18, -3);
    ctx.bezierCurveTo(9, 3, 5, -8, 0, -2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d7a16d'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  }
  if (enemy.afraid && deathProgress === null) {
    ctx.strokeStyle = '#26353d'; ctx.beginPath(); ctx.arc(0, 19, 3, 0, Math.PI * 2); ctx.stroke();
  }
  if (enemy.type !== 'striker') {
    ctx.fillStyle = shell; ctx.strokeStyle = '#354651'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-3, -9); ctx.bezierCurveTo(-4, -4, -9, 7, -5, 11);
    ctx.quadraticCurveTo(0, 16, 6, 10); ctx.bezierCurveTo(9, 6, 3, -4, 3, -9);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (embarrassed) {
    ctx.fillStyle = '#f02d8780';
    for (const x of [-13, 13]) {
      ctx.beginPath(); ctx.ellipse(x, -1, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  if (burst > 0) {
    ctx.save(); ctx.globalAlpha *= 1 - burst;
    for (const [color, size] of [['#e95c4e', 1], ['#ffb55c', .7], ['#fff2b9', .4]]) {
      ctx.fillStyle = color; ctx.beginPath();
      ctx.arc(0, 0, (8 + Math.sin(burst * Math.PI) * 32) * size, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5;
      ctx.save(); ctx.translate(Math.cos(angle) * burst * 58, Math.sin(angle) * burst * 58);
      ctx.rotate(angle + burst * 4); ctx.fillStyle = i % 2 ? '#b7c7d1' : '#ff8fc1';
      ctx.fillRect(-3, -2, 6, 4); ctx.restore();
    }
    ctx.restore();
  }
}

function drawRoboBucket(enemy, deathProgress, damageColor = null) {
  const progress = deathProgress ?? 0;
  const armFall = deathProgress === null ? 0 : Math.min(1, progress / .3);
  const armAlpha = deathProgress === null ? 1 : Math.max(0, 1 - Math.max(0, progress - .3) / .2);
  const melt = deathProgress === null ? 0 : Math.min(1, Math.max(0, (progress - .5) / .5));
  ctx.save();
  ctx.save();
  ctx.globalAlpha *= 1 - melt;
  ctx.strokeStyle = '#737d80'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-15, -12); ctx.bezierCurveTo(-31, -42, 31, -42, 15, -12); ctx.stroke();
  ctx.restore();
  const wave = deathProgress === null ? Math.sin(enemy.age * 5) * .16 : 0;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.globalAlpha *= armAlpha;
    ctx.translate(side * (16 + armFall * 13), -8 + armFall * 20);
    ctx.rotate(side * (wave + armFall * 1.1)); ctx.scale(side, 1);
    ctx.strokeStyle = '#858d90'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(5, -12); ctx.lineTo(4, -25); ctx.stroke();
    ctx.strokeStyle = '#aeb4b6'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(5, -11); ctx.lineTo(4, -23); ctx.stroke();
    ctx.fillStyle = damageColor ?? '#bfc4c5'; ctx.strokeStyle = '#626b6d'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(1, -25); ctx.lineTo(0, -34); ctx.quadraticCurveTo(1, -37, 3, -34);
    ctx.lineTo(4, -29); ctx.lineTo(4, -38); ctx.quadraticCurveTo(6, -40, 7, -37);
    ctx.lineTo(8, -29); ctx.lineTo(9, -36); ctx.quadraticCurveTo(11, -38, 12, -35);
    ctx.lineTo(12, -28); ctx.lineTo(14, -32); ctx.quadraticCurveTo(16, -33, 16, -30);
    ctx.lineTo(14, -23); ctx.quadraticCurveTo(12, -20, 8, -21);
    ctx.lineTo(5, -23); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e0e2e2'; ctx.lineWidth = 1;
    for (const x of [3, 7, 11]) {
      ctx.beginPath(); ctx.moveTo(x, -35); ctx.lineTo(x, -30); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha *= 1 - melt;
  ctx.scale(1, Math.max(.04, 1 - melt * .96));
  ctx.fillStyle = damageColor ?? '#c9bd76'; ctx.strokeStyle = '#60675f'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-19, -10); ctx.lineTo(19, -10); ctx.lineTo(16, 17);
  ctx.quadraticCurveTo(0, 22, -16, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = damageColor ? '#ffd3d5' : '#e0d59a';
  ctx.beginPath(); ctx.ellipse(0, -10, 19, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#50565a';
  if (enemy.afraid && deathProgress === null) {
    ctx.save(); ctx.translate(0, 3); ctx.scale(.85, .85); drawScaredFace(); ctx.restore();
    ctx.restore(); ctx.restore(); return;
  }
  for (const x of [-7, 7]) {
    ctx.beginPath(); ctx.arc(x, 0, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2eee0'; ctx.beginPath(); ctx.arc(x - 1, -1.5, 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#50565a';
  }
  ctx.fillStyle = '#db4847'; ctx.strokeStyle = '#843533'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(0, 7, 4, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#514b42'; ctx.lineWidth = 2;
  ctx.beginPath();
  if (deathProgress === null) {
    ctx.moveTo(-8, 13); ctx.quadraticCurveTo(0, 19, 8, 13);
  } else {
    ctx.moveTo(-8, 15); ctx.quadraticCurveTo(0, 11, 8, 15);
  }
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawBomb(bomb) {
  ctx.save(); ctx.translate(bomb.x, bomb.y);
  if (bomb.state === 'flying') {
    const urgency = Math.max(0, Math.min(1, 1 - bomb.fuse / 3));
    ctx.fillStyle = `rgb(${Math.round(57 + 175 * urgency)},${Math.round(139 - 83 * urgency)},${Math.round(214 - 160 * urgency)})`;
    ctx.strokeStyle = '#173d66'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, bomb.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a9dbff'; ctx.beginPath(); ctx.arc(-2.5, -2.5, 2.4, 0, Math.PI * 2); ctx.fill();
    line([[-1, -7], [2, -11]], '#d5d9c2', 1.8);
  } else {
    const radius = bomb.blastRadius;
    ctx.globalAlpha *= Math.max(0, 1 - bomb.blastAge / .9);
    ctx.fillStyle = '#b92d2b'; ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f05232'; ctx.beginPath(); ctx.arc(0, 0, radius * .78, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffae48'; ctx.beginPath(); ctx.arc(0, 0, radius * .42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff08a';
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + bomb.blastAge * 3;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * radius * .65, Math.sin(angle) * radius * .65, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawTinyBombExplosion(bomb, progress) {
  if (progress <= 0 || progress >= 1) return;
  ctx.save(); ctx.translate(bomb.x, bomb.y);
  ctx.globalAlpha *= 1 - progress;
  ctx.fillStyle = '#ff7040'; ctx.beginPath(); ctx.arc(0, 0, 2 + progress * 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd36a';
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5;
    ctx.beginPath(); ctx.arc(Math.cos(angle) * progress * 12, Math.sin(angle) * progress * 12,
      1.5 * (1 - progress), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawBucketDeathSmoke(enemy, progress) {
  const alpha = Math.max(0, 1 - progress / .8) * .65;
  const puff = Math.min(1, progress / .35);
  if (alpha <= 0) return;
  ctx.save(); ctx.translate(enemy.x, enemy.y);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = '#9aa5a9';
  for (const [x, y, scale] of [[-12, 14, 1], [0, 10, 1.25], [12, 14, 1]]) {
    ctx.beginPath();
    ctx.arc(x + (x < 0 ? -1 : 1) * puff * 5, y - puff * 11,
      (5 + puff * 5) * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFireWave(segments, radius) {
  ctx.save(); ctx.lineCap = 'butt';
  for (const [color, width] of [['#bc3824aa', 10], ['#fa762deb', 6], ['#ffe28e', 2]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath();
    for (const { from, to } of segments) { ctx.moveTo(...from); ctx.lineTo(...to); }
    ctx.stroke();
  }
  ctx.fillStyle = '#ffb744';
  for (const { from, to } of segments) {
    const dx = to[0] - from[0], dy = to[1] - from[1], length = Math.hypot(dx, dy);
    if (!length) continue;
    for (let distance = 6; distance < length; distance += 14) {
      const x = from[0] + dx * distance / length, y = from[1] + dy * distance / length;
      const height = 4 + Math.sin(radius * .2 + distance) * 2;
      ctx.beginPath(); ctx.moveTo(x - dy / length * 3, y + dx / length * 3);
      ctx.lineTo(x + dy / length * height, y - dx / length * height);
      ctx.lineTo(x + dx / length * 4, y + dy / length * 4); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function drawRoboJackolantern(enemy, deathProgress = null, damageColor = null) {
  const progress = deathProgress ?? 0;
  ctx.save();
  const warning = deathProgress === null && !enemy.afraid && !enemy.asleep
    && enemy.stompTimer <= .5;
  const stomp = deathProgress === null && !enemy.afraid && enemy.stompAge !== null
    && enemy.stompAge !== undefined ? Math.sin(enemy.stompAge / .35 * Math.PI) : 0;
  ctx.translate(0, warning ? -Math.sin((.5 - enemy.stompTimer) * Math.PI) * 6 : stomp * 3);
  ctx.scale(1 + stomp * .12, 1 - stomp * .15);
  if (deathProgress !== null && progress >= .3) {
    const burst = (progress - .3) / .7;
    for (let i = 0; i < 9; i++) {
      const angle = i * Math.PI * 2 / 9;
      ctx.save(); ctx.translate(Math.cos(angle) * burst * 60,
        Math.sin(angle) * burst * 40 - burst * 25 + burst * burst * 50);
      ctx.rotate(angle + burst * (i % 2 ? 5 : -5));
      ctx.fillStyle = i % 3 === 0 ? '#8c989e' : i % 2 ? '#f39838' : '#c55920';
      ctx.strokeStyle = '#63361e'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(7, -4); ctx.lineTo(5, 8);
      ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.restore(); return;
  }
  const pumpkin = ctx.createRadialGradient(-7, -9, 1, 0, 0, 26);
  pumpkin.addColorStop(0, '#ffb45a'); pumpkin.addColorStop(.5, '#ed852e'); pumpkin.addColorStop(1, '#aa421b');
  ctx.fillStyle = damageColor ?? pumpkin; ctx.strokeStyle = '#75351b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -18);
  ctx.bezierCurveTo(-29, -28, -28, 23, 0, 20);
  ctx.bezierCurveTo(28, 23, 29, -28, 0, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#b95621'; ctx.lineWidth = 1.3;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 9, -16); ctx.bezierCurveTo(side * 18, -8, side * 18, 10, side * 9, 18); ctx.stroke();
  }
  ctx.strokeStyle = '#9ca7ad'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, -25); ctx.stroke();
  ctx.save();
  if (deathProgress !== null) { ctx.translate(progress * 30, progress * 15); ctx.rotate(progress * 4); }
  ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(0, -33); ctx.stroke();
  ctx.fillStyle = '#c3cbd0'; ctx.beginPath(); ctx.arc(0, -34, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  if (enemy.afraid && deathProgress === null) drawScaredFace();
  else {
    ctx.fillStyle = '#adb7bc'; ctx.strokeStyle = '#39454c'; ctx.lineWidth = 1.5;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.roundRect(side * 9 - 5, -9, 10, 8, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#505e66'; ctx.fillRect(side * 9 - 2, -7, 3, 4); ctx.fillStyle = '#adb7bc';
    }
    ctx.fillStyle = deathProgress === null ? '#ffdf60' : '#626970';
    ctx.strokeStyle = '#75351b'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(-4, 5); ctx.lineTo(4, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, 7); ctx.lineTo(-8, 10); ctx.lineTo(-5, 7);
    ctx.lineTo(0, 11); ctx.lineTo(5, 7); ctx.lineTo(8, 10); ctx.lineTo(14, 7);
    ctx.lineTo(9, 16); ctx.lineTo(4, 13); ctx.lineTo(0, 17); ctx.lineTo(-4, 13);
    ctx.lineTo(-9, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawRoboBall(enemy, deathProgress = null, damageColor = null) {
  const progress = deathProgress ?? 0;
  ctx.save();
  const shrivel = Math.min(1, progress / .55);
  ctx.translate(0, shrivel * 14);
  ctx.scale(1 - shrivel * .55, 1 - shrivel * .85);
  const orange = ctx.createRadialGradient(-7, -9, 1, 0, 0, 23);
  orange.addColorStop(0, '#ffbf65'); orange.addColorStop(.55, '#ed852e'); orange.addColorStop(1, '#b94e19');
  ctx.fillStyle = damageColor ?? orange; ctx.strokeStyle = '#383d40'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.clip(); ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-19, 0); ctx.lineTo(19, 0);
  ctx.moveTo(0, -19); ctx.lineTo(0, 19);
  ctx.moveTo(-15, -19); ctx.bezierCurveTo(5, -9, 5, 9, -15, 19);
  ctx.moveTo(15, -19); ctx.bezierCurveTo(-5, -9, -5, 9, 15, 19); ctx.stroke();
  ctx.restore();
  if (enemy.afraid && deathProgress === null) drawScaredFace();
  else {
    ctx.fillStyle = '#252b2d'; ctx.fillRect(-10, 5, 20, 9);
    ctx.strokeStyle = '#9ba4a7'; ctx.lineWidth = 1.2;
    ctx.strokeRect(-9, 6, 18, 7);
    ctx.beginPath(); ctx.moveTo(-9, 9.5); ctx.lineTo(9, 9.5);
    for (let x = -6; x <= 6; x += 4) { ctx.moveTo(x, 6); ctx.lineTo(x, 13); }
    ctx.stroke();
    if (deathProgress === null) {
      for (const x of [-7, 7]) {
        ctx.fillStyle = '#c82029'; ctx.beginPath(); ctx.arc(x, -6, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff8580'; ctx.beginPath(); ctx.arc(x - .7, -7, .8, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
  if (deathProgress !== null) {
    for (const side of [-1, 1]) {
      const x = side * (7 + progress * 17), y = -6 - Math.sin(Math.PI * Math.min(1, progress / .85)) * 40;
      ctx.fillStyle = '#c82029'; ctx.strokeStyle = '#383d40'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
}

function drawRoboSharpshooter(enemy, deathProgress = null, damageColor = null) {
  const progress = deathProgress ?? 0;
  const split = Math.max(0, (progress - .38) / .62);
  const body = () => {
    ctx.fillStyle = damageColor ?? '#9ca5aa'; ctx.strokeStyle = '#465158'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-17, -11); ctx.quadraticCurveTo(-17, -24, 0, -24);
    ctx.quadraticCurveTo(17, -24, 17, -11); ctx.lineTo(17, 15);
    ctx.quadraticCurveTo(15, 24, 0, 24); ctx.quadraticCurveTo(-15, 24, -17, 15);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f62b9a';
    ctx.beginPath(); ctx.moveTo(-17, 14); ctx.quadraticCurveTo(0, 18, 17, 14);
    ctx.lineTo(16, 19); ctx.quadraticCurveTo(0, 29, -16, 19); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#313b40'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-7, 10);
    ctx.quadraticCurveTo(0, deathProgress === null ? 13 : 4, 7, 10); ctx.stroke();
  };
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(side * split * 22, split * 8); ctx.rotate(side * split * .35);
    ctx.beginPath(); ctx.rect(side < 0 ? -30 : 0, -32, 30, 65); ctx.clip();
    body(); ctx.restore();
  }
  ctx.save();
  if (deathProgress !== null) {
    const flight = Math.max(0, (progress - .12) / .88);
    ctx.translate(flight * 30, -flight * 55); ctx.rotate(flight * 1.4);
  }
  ctx.fillStyle = '#17171d'; ctx.strokeStyle = '#ed4d9d'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-22, -13); ctx.lineTo(22, -13);
  ctx.quadraticCurveTo(23, -1, 14, 0); ctx.quadraticCurveTo(5, 1, 0, -6);
  ctx.quadraticCurveTo(-5, 1, -14, 0); ctx.quadraticCurveTo(-23, -1, -22, -13);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.clip(); ctx.save();
  ctx.fillStyle = '#b42d73'; ctx.globalAlpha *= .55;
  ctx.beginPath(); ctx.moveTo(-19, -11); ctx.lineTo(-8, -11); ctx.lineTo(-14, -3); ctx.lineTo(-19, -4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(5, -11); ctx.lineTo(16, -11); ctx.lineTo(10, -3); ctx.lineTo(5, -5); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (deathProgress === null && enemy.sharpshooterState === 'glimmer' && !enemy.asleep && !enemy.afraid) {
    const x = -42 + 84 * Math.max(0, Math.min(1, enemy.sharpshooterTime ?? 0));
    const glimmer = ctx.createLinearGradient(x - 10, -3, x + 10, -13);
    glimmer.addColorStop(0, '#ff54aa00');
    glimmer.addColorStop(.3, '#ff54aa66');
    glimmer.addColorStop(.5, '#ffc4e6ee');
    glimmer.addColorStop(.7, '#ff54aa66');
    glimmer.addColorStop(1, '#ff54aa00');
    ctx.fillStyle = glimmer;
    ctx.fillRect(-22, -13, 44, 13);
  }
  ctx.restore();
  ctx.save();
  if (deathProgress !== null) ctx.globalAlpha *= Math.max(0, Math.min(1, (1 - progress) / .35));
  ctx.translate(enemy.bowX ?? SHARPSHOOTER_BOW.x, SHARPSHOOTER_BOW.y);
  ctx.rotate((enemy.aimAngle ?? -Math.PI / 2) + Math.PI / 2);
  ctx.translate(0, -4);
  ctx.strokeStyle = '#24242a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-17, -3); ctx.quadraticCurveTo(-17, -16, 0, -15);
  ctx.quadraticCurveTo(17, -16, 17, -3); ctx.lineTo(0, 5); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#b96b06'; ctx.fillRect(-3, -19, 6, 32);
  ctx.fillStyle = '#ffcf2d'; ctx.beginPath(); ctx.arc(0, 4, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d7d9dc'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -23); ctx.stroke();
  ctx.fillStyle = '#d7d9dc'; ctx.beginPath(); ctx.moveTo(0, 4 - SHARPSHOOTER_BOW.arrowTip); ctx.lineTo(-3, -21); ctx.lineTo(3, -21); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawRoboOctopus(enemy, deathProgress = null, damageColor = null, terrains = []) {
  const state = enemy.octopusState;
  const age = enemy.asleep || deathProgress !== null ? 0 : enemy.age ?? 0;
  const blue = enemy.type === 'robo-octopus-blue';
  const bodyColor = damageColor ?? (blue ? '#4f86d6' : '#d64f43');
  const outline = blue ? '#1c3b66' : '#6b1f1c';
  if (deathProgress === null && state === 'swim') {
    // Underwater, only a small drifting oval shadow is visible.
    const wobble = Math.sin(age * 4 + (enemy.phase ?? 0)) * 1.5;
    ctx.fillStyle = 'rgba(9, 34, 48, .38)';
    ctx.beginPath(); ctx.ellipse(0, 2, 16 + wobble, 10 - wobble * .5, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const progress = deathProgress ?? 0;
  ctx.save();
  ctx.scale(.75, .75);
  if (deathProgress !== null) {
    ctx.globalAlpha *= Math.max(0, Math.min(1, (1 - progress) / .3));
    ctx.translate(0, progress * 18);
    ctx.rotate(Math.sin(progress * Math.PI) * .35);
  } else {
    const waterY = 31.5;
    function waterline() {
      ctx.beginPath(); ctx.moveTo(-48, waterY);
      for (let x = -48; x < 48; x += 16) {
        ctx.quadraticCurveTo(x + 4, waterY - 2.5, x + 8, waterY);
        ctx.quadraticCurveTo(x + 12, waterY + 2.5, x + 16, waterY);
      }
    }
    ctx.strokeStyle = '#54bde8'; ctx.lineWidth = 2;
    for (const terrain of terrains) {
      if (terrain.type !== 'water') continue;
      ctx.save();
      ctx.scale(1 / .75, 1 / .75);
      ctx.translate(-enemy.x, -enemy.y);
      ctx.clip(new Path2D(terrainPathData(terrain.path.nodes)));
      ctx.translate(enemy.x, enemy.y);
      ctx.scale(.75, .75);
      waterline(); ctx.stroke();
      ctx.restore();
    }
    waterline();
    ctx.lineTo(100, waterY); ctx.lineTo(100, -200); ctx.lineTo(-100, -200); ctx.lineTo(-100, waterY);
    ctx.closePath(); ctx.clip();
    if (state === 'rise' || state === 'dive') {
      const t = Math.max(0, Math.min(1, (enemy.octopusTime ?? 0) / .45));
      const emerge = state === 'rise' ? t : 1 - t;
      ctx.translate(0, 74 * (1 - emerge));
    }
  }
  ctx.strokeStyle = outline; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-8, -23); ctx.lineTo(-13, -33); ctx.moveTo(8, -23); ctx.lineTo(13, -33); ctx.stroke();
  ctx.fillStyle = '#39454c';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(side * 13, -34, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = bodyColor; ctx.strokeStyle = outline; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.bezierCurveTo(16, -26, 23, -18, 23, 3);
  ctx.bezierCurveTo(23, 10, 29, 11, 35, 7);
  ctx.bezierCurveTo(38, 5, 38, 1, 40, 2);
  ctx.bezierCurveTo(44, 3, 42, 13, 38, 16);
  ctx.bezierCurveTo(33, 20, 27, 17, 20, 14);
  ctx.bezierCurveTo(17, 13, 17, 16, 18, 20);
  ctx.bezierCurveTo(19, 25, 19, 28, 16, 28);
  ctx.bezierCurveTo(12, 28, 11, 24, 10, 21);
  ctx.bezierCurveTo(9, 18, 6, 19, 6, 22);
  ctx.bezierCurveTo(6, 27, 4, 29, 0, 29);
  ctx.bezierCurveTo(-4, 29, -6, 27, -6, 22);
  ctx.bezierCurveTo(-6, 19, -9, 18, -10, 21);
  ctx.bezierCurveTo(-11, 24, -12, 28, -16, 28);
  ctx.bezierCurveTo(-19, 28, -19, 25, -18, 20);
  ctx.bezierCurveTo(-17, 16, -17, 13, -20, 14);
  ctx.bezierCurveTo(-27, 17, -33, 20, -38, 16);
  ctx.bezierCurveTo(-42, 13, -44, 3, -40, 2);
  ctx.bezierCurveTo(-38, 1, -38, 5, -35, 7);
  ctx.bezierCurveTo(-29, 11, -23, 10, -23, 3);
  ctx.bezierCurveTo(-23, -18, -16, -26, 0, -26);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (enemy.afraid && deathProgress === null) {
    drawScaredFace();
    ctx.restore(); return;
  }
  const blink = deathProgress === null && age % 4 > 3.82;
  for (const side of [-1, 1]) {
    ctx.save();
    if (deathProgress !== null) {
      const flight = Math.max(0, (progress - .15) / .85);
      ctx.translate(side * flight * 26, -flight * 45 + 60 * flight * flight);
      ctx.rotate(side * flight * 1.1);
    }
    const x = side === -1 ? -16 : 4;
    ctx.fillStyle = '#27333b';
    ctx.fillRect(x, -14, 12, 10);
    ctx.fillStyle = '#ffdf3d';
    for (let row = 0; row < (blink ? 1 : 2); row++) {
      for (let column = 0; column < 3; column++) {
        ctx.fillRect(x + 1.5 + column * 3.5, -12.5 + row * 4.5, 2.5, blink ? 2 : 3.5);
      }
    }
    ctx.restore();
  }
  if (deathProgress === null && state === 'aim' && !enemy.asleep && !enemy.afraid) {
    const charge = Math.max(0, Math.min(1, enemy.octopusTime ?? 0));
    ctx.fillStyle = blue ? `rgba(126, 220, 255, ${.25 + charge * .55})` : `rgba(255, 150, 60, ${.25 + charge * .55})`;
    ctx.beginPath(); ctx.arc(0, 4, 4 + charge * 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#1d262c'; ctx.lineWidth = 2;
  ctx.fillStyle = deathProgress === null ? '#1d262c' : '#53616b';
  ctx.beginPath(); ctx.arc(0, 4, deathProgress === null ? 3.5 : 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 4, 6.5, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawRobotExplosion(blast) {
  const radius = 3 + Math.sin(Math.PI * blast) * 29;
  ctx.save(); ctx.globalAlpha *= 1 - blast;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.8);
  glow.addColorStop(0, '#ffb62dcc'); glow.addColorStop(1, '#ff4b1600');
  ctx.fillStyle = glow;
  ctx.fillRect(-radius * 1.8, -radius * 1.8, radius * 3.6, radius * 3.6);
  for (const [color, size] of [['#e94b25', 1], ['#ffac32', .72], ['#fff2ab', .4]]) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, -blast * 10, radius * size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffd46a';
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * blast * 42, Math.sin(angle) * blast * 42,
      2 * (1 - blast), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemyDeath(enemy) {
  const progress = enemy.deathProgress;
  ctx.save();
  if (isBossType(enemy.type)) {
    drawRobot(enemy, progress);
  } else if (enemy.type === 'robo-cat-lady') {
    drawRoboCatLadyDeath(ctx, enemy, drawRobotExplosion);
  } else if (enemy.type === 'robo-sharpshooter') {
    drawRobot(enemy, progress);
    if (progress >= .65) {
      ctx.translate(enemy.x, enemy.y);
      drawRobotExplosion((progress - .65) / .35);
    }
  } else if (enemy.type === 'robo-trash-bin') {
    drawRobot(enemy, progress);
    if (progress >= .65) {
      ctx.translate(enemy.x, enemy.y);
      drawRobotExplosion((progress - .65) / .35);
    }
  } else if (enemy.type === 'robo-love-bug') {
    drawRobot(enemy, progress);
    if (progress >= .55) {
      ctx.translate(enemy.x, enemy.y);
      drawRobotExplosion((progress - .55) / .45);
    }
  } else if (enemy.type === 'robo-koshi') {
    drawRobot(enemy, progress);
    if (progress > .12) {
      const smoke = Math.min(1, (progress - .12) / .88);
      ctx.save(); ctx.translate(enemy.x, enemy.y);
      ctx.globalAlpha = Math.sin(Math.PI * smoke) * .85;
      for (let i = 0; i < 9; i++) {
        const angle = i * Math.PI * 2 / 9;
        const drift = smoke * (24 + i % 3 * 7);
        ctx.fillStyle = i % 2 ? '#7f898e' : '#c1c9cc';
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * drift, Math.sin(angle) * drift - smoke * 13,
          4 + smoke * (5 + i % 3 * 2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else if (enemy.type === 'robo-crab') {
    drawRobot(enemy, progress);
  } else if (enemy.type === 'robo-octopus-red' || enemy.type === 'robo-octopus-blue') {
    drawRobot(enemy, progress);
    if (progress >= .6) {
      ctx.translate(enemy.x, enemy.y);
      drawRobotExplosion((progress - .6) / .4);
    }
  } else if (enemy.type === 'robo-snail') {
    drawRobot(enemy, progress);
  } else if (enemy.type === 'robo-unicorn') {
    drawRobot(enemy, progress);
  } else if (enemy.type === 'goalie' || enemy.type === 'striker') {
    drawRobot(enemy, progress);
  } else if (enemy.type === 'snake') {
    ctx.globalAlpha *= Math.max(0, 1 - progress);
    drawRobot(enemy, progress);
  } else if (enemy.type === 'jackolantern') {
    ctx.globalAlpha *= Math.max(0, Math.min(1, (1 - progress) / .4));
    drawRobot(enemy, progress);
  } else if (enemy.type === 'ball') {
    ctx.globalAlpha *= Math.max(0, Math.min(1, (1 - progress) / .4));
    drawRobot(enemy, progress);
  } else if (enemy.type === 'mouse') {
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, progress - .2) / .5);
    drawRobot(enemy, progress);
    if (progress > .2) {
      const smoke = (progress - .2) / .8;
      ctx.translate(enemy.x, enemy.y);
      ctx.globalAlpha = Math.sin(Math.PI * smoke) * .8;
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7;
        ctx.fillStyle = i % 2 ? '#a8b2b9' : '#d1dce4';
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * smoke * 28, Math.sin(angle) * smoke * 18 - smoke * 24,
          6 + smoke * 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (enemy.type === 'bucket') {
    drawBucketDeathSmoke(enemy, progress);
    drawRobot(enemy, progress);
    for (const [index, bomb] of (enemy.bombs ?? []).entries()) {
      drawTinyBombExplosion(bomb, Math.max(0, Math.min(1, (progress - .18 - index * .08) / .48)));
    }
  } else if (enemy.type === 'ram') {
    drawRobot(enemy, progress);
    if (progress > .18) {
      const smoke = Math.min(1, (progress - .18) / .82);
      ctx.save(); ctx.translate(enemy.x, enemy.y);
      ctx.globalAlpha = Math.sin(Math.PI * smoke) * .75;
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7;
        ctx.fillStyle = i % 2 ? '#a8b2b9' : '#d1dce4';
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * smoke * 24, Math.sin(angle) * smoke * 16 - smoke * 12,
          4 + smoke * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else {
    ctx.translate(enemy.x, enemy.y);
    if (enemy.type === 'robo-cow') {
      drawRobot({ ...enemy, x: 0, y: 0 }, progress);
    } else if (progress < .35) {
      const size = Math.max(.01, 1 - progress / .35);
      ctx.save(); ctx.scale(size, size);
      drawRobot({ ...enemy, x: 0, y: 0 }, progress);
      ctx.restore();
    }
    const blastStart = enemy.type === 'robo-cow' ? .65 : .25;
    if (progress >= blastStart) {
      drawRobotExplosion((progress - blastStart) / (1 - blastStart));
    }
  }
  ctx.restore();
}

function resize() {
  if (!game) return;
  foodBadgeCache.clear();
  board.style.setProperty('--board-scale-x', board.clientWidth / game.viewportWidth);
  board.style.setProperty('--board-scale-y', board.clientHeight / game.viewportHeight);
  const ratio = window.devicePixelRatio || 1;
  for (const layer of [canvas, actorCanvas]) {
    layer.width = Math.round(board.clientWidth * ratio);
    layer.height = Math.round(board.clientHeight * ratio);
    layer.getContext('2d').setTransform(layer.width / game.viewportWidth, 0, 0, layer.height / game.viewportHeight, 0, 0);
  }
  render(performance.now() / 1000);
}

function positionBossHealth() {
  const hud = document.querySelector('.hud');
  const gap = Math.max(0, board.getBoundingClientRect().top - hud.getBoundingClientRect().bottom);
  hud.style.setProperty('--boss-health-gap', `${gap}px`);
}

function frame(timestamp) {
  animateGuideTerrains(timestamp);
  if (cutscene.active && cutscene.openingFinish) {
    const seconds = lastTime === null ? 0 : (timestamp - lastTime) / 1000;
    if (!phaseTransition.busy) cutscene.update(seconds);
    lastTime = timestamp;
    requestAnimationFrame(frame);
    return;
  }
  if (!game || levelPicker.open || levelInfoDialog.open) {
    lastTime = null;
    requestAnimationFrame(frame);
    return;
  }
  const seconds = lastTime === null ? 0 : (timestamp - lastTime) / 1000;
  if (!phaseTransition.busy) {
    if (cutscene.active) cutscene.update(seconds);
    else {
      const previousElapsed = game.elapsed;
      game.update(seconds);
      if (game.state === 'playing' && previousElapsed <= 5 && game.elapsed > 5) checkpointAttempt();
    }
    updateEnding(seconds);
  }
  recordCatBlockFinds();
  lastTime = timestamp;
  syncUI();
  render(timestamp / 1000);
  if (timestamp > toastUntil && game.state === 'playing') toast.textContent = '';
  requestAnimationFrame(frame);
}

function updateBoardVisibility() {
  document.querySelector('.intro').hidden = !game;
  document.querySelector('.game-shell').hidden = !game;
}

function reportCampaignError(error) {
  for (const message of document.querySelectorAll('[data-campaign-error]')) {
    message.textContent = `Game or map selection could not be saved or restored: ${error.message}`;
    message.hidden = false;
  }
}

campaignMode.setup({
  reportError: reportCampaignError,
  beforeSwitch: () => {
    if ((tutorial || game && ['playing', 'paused'].includes(game.state))
      && !confirm('Switch games and end this run? An unfinished campaign attempt counts as a quit after more than 5 seconds.')) return false;
    if (!saveAttempt(flushSaves)) return false;
    try {
      const selected = LEVELS[Number(levelSelect.value)];
      if (selected) localStorage.setItem(campaignMode.storageKey('selection', campaignId), selected.id);
    } catch (error) {
      console.error('Map selection could not be saved:', error);
      reportCampaignError(error);
      return false;
    }
    return true;
  },
  onSwitch: () => {
    saveResult();
    return saveAttempt(flushSaves);
  },
});
document.querySelector('#campaign-empty').textContent = campaignId === 'official'
  ? 'Official game under construction.'
  : 'Beta game levels are randomly generated and intended to demo game features.';
document.querySelector('#campaign-empty').hidden = false;
game = createGame();
updateBoardVisibility();
saveAttempt(renderSaveSlots);
if (game) {
  makeBrickButtons();
  syncUI();
}
if (!game || !location.hash.startsWith('#level=') && !location.hash.startsWith('#campaign=') && location.hash !== '#install') titleScreen.showModal();
if (game && (game.level.cutscene || game.level.levelInfo)
  && (location.hash.startsWith('#level=') || location.hash.startsWith('#campaign='))) showLevelIntroduction();
document.body.classList.remove('game-loading');
installBackNavigation();
new ResizeObserver(resize).observe(board);
const bossHealthLayoutObserver = new ResizeObserver(positionBossHealth);
for (const element of [board, document.querySelector('.hud'), document.querySelector('.play-area')]) {
  bossHealthLayoutObserver.observe(element);
}
if (new URLSearchParams(location.search).get('perf') === '1') {
  import('./performance.js').then(() => {
    const monitor = globalThis.KoshiPerformanceTools.createMonitor({
      isActive: () => game?.state === 'playing' && !document.querySelector('dialog[open]')
        && !phaseTransition.busy && !cutscene.active,
      getScene: () => ({
        level: game?.level.id, elapsed: game?.elapsed ?? 0, state: game?.state,
        counts: Object.fromEntries([
          'robots', 'food', 'items', 'enemyDeaths', 'weaponAttacks', 'bossProjectiles',
          'turretProjectiles', 'turretEffects', 'hazardBeams', 'hazardFlames',
          'hazardMissiles', 'hazardExplosions', 'paintEffects', 'brickDestructions',
          'glassBreaks', 'bubblePops', 'goalEffects', 'pickups',
        ].map(key => [key, game?.[key]?.length ?? 0])),
        enemyProjectiles: game?.robots.reduce((sum, enemy) =>
          sum + (enemy.waves?.length ?? 0) + (enemy.bombs?.length ?? 0), 0) ?? 0,
      }),
    });
    Game.prototype.update = monitor.wrapPhase('simulation', Game.prototype.update);
    syncUI = monitor.wrapPhase('ui', syncUI);
    render = monitor.wrapPhase('render', render);
    frame = monitor.wrapFrame(frame);
    globalThis.KoshiPerformance = monitor;
    requestAnimationFrame(frame);
  }).catch(error => {
    console.error('Performance diagnostics could not be loaded:', error);
    reportCampaignError(error);
    requestAnimationFrame(frame);
  });
} else requestAnimationFrame(frame);

const roguelikeDialog = document.querySelector('#roguelike-screen');
const roguelike = new globalThis.KoshiRoguelike.RoguelikeController({
  dialog: roguelikeDialog,
  officialLevel: name => globalThis.KoshiCampaign?.OFFICIAL_LEVEL_DATA?.[name] ?? null,
  playLevel: (definition, setup) => {
    roguelikeSetup = { definition, ...setup };
    begin();
  },
  onExit: () => {
    roguelikeSetup = null;
    // A finished roguelike board should not linger behind the title screen.
    if (game?.roguelike) resetBoard();
    showTitle();
  },
});
document.querySelector('#title-roguelike').addEventListener('click', () => {
  autoPause();
  phaseTransition.run(() => {
    if (titleScreen.open) titleScreen.close();
    roguelike.open();
  });
});
})();
