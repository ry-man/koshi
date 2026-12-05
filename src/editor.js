(function () {
'use strict';

const { Game, LEVELS, FOODS, ITEMS, OBJECTS, WEAPONS, CAT_BLOCK_TRIGGERS, CAT_BRICK_TYPES, catBlockDescription, COOLDOWNS, SLIMES, SHIELDS, CHARACTERS, PORTALS, CONTACT_SURFACES, OBSTRUCTION_SIZES, obstructionGeometry, obstructionVertices, obstructionSpikes, obstructionPresetGeometry, portalPairIssues, validateCustomLevel, snapWheel, makeBricks, boardDimensions, brickPerimeter, brickRegions, brickEditRegions, brickShape, brickSlime, brickSpring, brickSpikes, brickConveyor } = globalThis.KoshiGame;
const { catBlockObjective } = globalThis.KoshiGame;
const { INFO_GRAPHICS } = globalThis.KoshiGame;
const { isBossType } = globalThis.KoshiGame;
const { allowsBoundaryPlacement, boundaryPlacementMargins } = globalThis.KoshiGame;
const { SCENE_ACCESSORIES, SCENE_ACCESSORY_GROUPS } = globalThis.KoshiGame;
const { decorateBrick, exposePortalCloud, exposeBrickInfo, specialLabel, spawnSymbol, spawnColor, drawCatCircle, drawBumper, drawSoccerBall, drawItemCase, drawObstruction, drawTerrain, FENCE, TERRAIN_COLORS, terrainPathData } = globalThis.KoshiBrickVisuals;
const $ = selector => document.querySelector(selector);
const carriedItem = event => event.carriesItem ?? (event.carriesCatBlock ? 'cat-block' : event.carriesKey ? 'key' : '');
const board = $('#editor-board');
const form = $('#event-form');
const campaignMode = globalThis.KoshiCampaignMode;
const blank = () => ({ version: 1, id: 'My level', duration: 60, goal: 20, heartCost: 15, brickSet: 1, events: [] });
const validateDraft = value => validateCustomLevel(value, { allowUnpairedPortals: true, allowIncompleteBoss: true });
const immutableBrick = kind => ['cinder', 'goal'].includes(kind);
const OBSTRUCTION_COLORS = [
  '#ffffff', '#eeeeee', '#cccccc', '#aaaaaa', '#888888', '#666666', '#444444', '#222222', '#111111', '#000000',
  '#fecaca', '#b77b7b', '#ef4444', '#b91c1c', '#450a0a',
  '#fed7aa', '#b78c70', '#f97316', '#c2410c', '#431407',
  '#fde68a', '#b7a170', '#f59e0b', '#b45309', '#451a03',
  '#fef08a', '#b7ae70', '#eab308', '#a16207', '#422006',
  '#d9f99d', '#a0b770', '#84cc16', '#4d7c0f', '#1a2e05',
  '#bbf7d0', '#7bb78b', '#22c55e', '#15803d', '#052e16',
  '#a7f3d0', '#70b79c', '#10b981', '#047857', '#022c22',
  '#99f6e4', '#70b7af', '#14b8a6', '#0f766e', '#042f2e',
  '#a5f3fc', '#70aab7', '#06b6d4', '#0e7490', '#083344',
  '#bae6fd', '#709ab7', '#0ea5e9', '#0369a1', '#082f49',
  '#bfdbfe', '#7b8fb7', '#3b82f6', '#1d4ed8', '#172554',
  '#c7d2fe', '#827bb7', '#6366f1', '#4338ca', '#1e1b4b',
  '#ddd6fe', '#967bb7', '#8b5cf6', '#6d28d9', '#2e1065',
  '#e9d5ff', '#a77bb7', '#a855f7', '#7e22ce', '#3b0764',
  '#f5d0fe', '#b770b1', '#d946ef', '#a21caf', '#4a044e',
  '#fbcfe8', '#b77096', '#ec4899', '#be185d', '#500724',
  '#fecdd3', '#b7707d', '#f43f5e', '#be123c', '#4c0519',
  '#ead8c5', '#a58b73', '#a66b36', '#704522', '#29190d',
];
for (const [kind, types] of Object.entries({ food: FOODS, weapon: WEAPONS, enemy: { mouse: { name: 'Robo Mouse' }, wheel: { name: 'Robo Wheel' }, ram: { name: 'Robo Ram' }, bucket: { name: 'Robo Bucket' }, ball: { name: 'Robo Ball' }, jackolantern: { name: 'Robo Jackolantern' }, snake: { name: 'Robo Snake' }, goalie: { name: 'Robo Goalie' }, striker: { name: 'Robo Striker' }, 'robo-koshi': { name: 'Robo Koshi' }, 'robo-snail': { name: 'Robo Snail' }, 'robo-fly': { name: 'Robo Fly' }, 'robo-cow': { name: 'Robo Cow' }, 'robo-unicorn': { name: 'Robo Unicorn' }, 'robo-crab': { name: 'Robo Crab' }, 'robo-octopus-red': { name: 'Red Robo Octopus' }, 'robo-octopus-blue': { name: 'Blue Robo Octopus' }, 'robo-love-bug': { name: 'Robo Love Bug' }, 'robo-trash-bin': { name: 'Robo Trash Bin' }, 'robo-moon': { name: 'Robo Moon' }, 'robo-sharpshooter': { name: 'Robo Sharpshooter' }, 'robo-cat-lady': { name: 'Robo Cat Lady' }, 'robo-star': { name: 'Robo Star' } }, heart: { heart: { name: 'Heart' } }, item: ITEMS, object: OBJECTS })) {
  const group = document.createElement('optgroup');
  group.label = kind;
  for (const [type, item] of Object.entries(types)) {
    const option = document.createElement('option');
    option.value = `${kind}:${type}`; option.textContent = item.name;
    group.append(option);
  }
  $('#brick-spawn-item').append(group);
}
$('#event-carries-item').append(...Object.entries({ ...ITEMS, ...WEAPONS }).map(([value, item]) => {
  const option = document.createElement('option');
  option.value = value; option.textContent = item.name;
  return option;
}));
for (const selector of ['#event-contains-item', '#brick-spawn-contains-item']) {
  $(selector).append(...Object.entries({ ...ITEMS, ...WEAPONS }).map(([value, item]) => {
    const option = document.createElement('option');
    option.value = value; option.textContent = item.name;
    return option;
  }));
}
let level = blank();
let selectedEvents = new Set();
let selectedBricks = new Set();
let combineOwner = null;
let placing = true;
let activeCategory = 'food';
let previewGame;
let gesture = null;
let connectingSpawn = null;
let touched = new Set();
let dirty = false;
let committed = JSON.stringify(level);
let campaignIndex = null;
let customWorkspace = null;
let selectedTrackId = '';
let trackObjectAction = null;
let trackDrawing = false;
let trackDrawNodes = [];
let selectedTrackNode = -1;
let trackNodeGesture = null;
let selectedTerrainId = '';
let terrainDrawing = false;
let terrainDrawNodes = [];
let selectedTerrainNode = -1;
let terrainNodeGesture = null;
let obstructionTool = null;
let obstructionTexture = null;
let timelineDetailIndex = null;
let timelineGesture = null;
let timelineCursorPointerId = null;
const readOnly = () => campaignIndex !== null;
const accessFields = ['#settings-access', '#cutscene-access', '#level-info-access', '#inspector-access', '#files-access', '#camera-access', '#terrain-access'];
const writeButtons = ['#place-mode', '#new-level'];
for (const [index, campaign] of LEVELS.entries()) {
  const option = document.createElement('option');
  option.value = String(index);
  option.textContent = `${campaign.worldId}-${campaign.number} - ${campaign.name} (read-only)`;
  $('#editor-level').append(option);
}

function campaignPreview(index) {
  let seed = index + 1;
  const game = new Game(() => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }, { level: index });
  const events = [...(game.level.events ?? [])];
  const bounds = game.bounds();
  const add = (kind, time, type, point, lifetime, shield) => events.push({
    kind, time, type, x: (point.x - bounds.left) / (bounds.right - bounds.left),
    y: (point.y - bounds.top) / (bounds.bottom - bounds.top),
    previewRandom: kind !== 'enemy' || !isBossType(type),
    ...(lifetime == null ? {} : { lifetime }), ...(shield == null ? {} : { shield }),
  });
  for (const entry of game.level.food) {
    for (const food of game.createFood(entry)) add('food', entry[0], entry[2], food, entry[3]);
  }
  for (const entry of game.level.enemies) {
    for (const enemy of game.createEnemies(entry)) {
      add('enemy', entry[0], entry[1], enemy, null, entry[3]);
      if (entry[1] === 'robo-crab' && entry[4]?.crabDirection) events.at(-1).crabDirection = entry[4].crabDirection;
      const item = enemy.carriesItem ?? (enemy.carriesCatBlock ? 'cat-block' : enemy.carriesKey ? 'key' : '');
      if (item) events.at(-1).carriesItem = item;
    }
  }
  for (const [kind, entries] of [['weapon', game.level.weapons], ['item', game.level.items]]) {
    for (const [time, type, lifetime] of entries) add(kind, time, type, game.createCollectible(time, type, lifetime), lifetime);
  }
  events.sort((a, b) => a.time - b.time);
  return { ...game.level, heartCost: Number.isFinite(game.level.heartCost) ? game.level.heartCost : null, events };
}

function syncAccess() {
  const locked = readOnly();
  for (const selector of accessFields) $(selector).disabled = locked;
  for (const selector of writeButtons) $(selector).disabled = locked;
  board.dataset.readOnly = String(locked);
  $('#editor-bricks').setAttribute('aria-label', locked ? 'Read-only boundary bricks' : 'Editable boundary bricks');
  $('#playtest').textContent = locked ? 'Play game level →' : 'Playtest →';
  $('#playtest-start-time').disabled = locked;
  $('#copy-official-level').disabled = !locked || campaignMode.active.id !== 'official';
}

function selectEditorLevel() {
  trackObjectAction = null;
  const value = $('#editor-level').value;
  if (value !== 'custom' && !readOnly()) {
    customWorkspace = { level, committed, dirty, placing, activeCategory, selectedEvents, selectedBricks,
      selectedTrackId, trackDrawing, trackDrawNodes,
      selectedTerrainId, terrainDrawing, terrainDrawNodes,
      sceneLines: [...$('#scene-lines').childNodes],
      sceneFieldsDisabled: $('#scene-fields').disabled,
      infoPages: [...$('#info-pages').childNodes], infoFieldsDisabled: $('#info-fields').disabled,
      fields: [...document.querySelectorAll('input, select, textarea')].filter(node => node.id !== 'editor-level')
        .map(node => ({ node, value: node.value, checked: node.checked,
          selectedValues: node.multiple ? [...node.selectedOptions].map(option => option.value) : null })) };
  }
  if (value === 'custom') {
    if (!customWorkspace) return;
    campaignIndex = null;
    ({ level, committed, dirty, placing, activeCategory, selectedEvents, selectedBricks,
      selectedTrackId, trackDrawing, trackDrawNodes,
      selectedTerrainId, terrainDrawing, terrainDrawNodes } = customWorkspace);
  } else {
    campaignIndex = Number(value);
    level = campaignPreview(campaignIndex);
    placing = false; selectedEvents = new Set(); selectedBricks = new Set();
    selectedTrackId = ''; populateTrackForm();
    selectedTerrainId = ''; terrainDrawing = false; terrainDrawNodes = [];
    $('#timeline').value = 0;
    $('#timeline-min').value = 0;
  }
  gesture = null; $('#selection-box').hidden = true;
  populateSettings(); populateCutscene(); populateLevelInfo(); populateEventForm(); updatePlaytest(); render();
  if (!readOnly()) {
    $('#scene-lines').replaceChildren(...customWorkspace.sceneLines);
    $('#scene-fields').disabled = customWorkspace.sceneFieldsDisabled;
    $('#info-pages').replaceChildren(...customWorkspace.infoPages);
    $('#info-fields').disabled = customWorkspace.infoFieldsDisabled;
    for (const { node, value: savedValue, checked, selectedValues } of customWorkspace.fields) {
      if (node.isConnected) {
        if (selectedValues) for (const option of node.options) option.selected = selectedValues.includes(option.value);
        else node.value = savedValue;
        node.checked = checked;
      }
    }
    updateWinCondition(); syncPalettes(); render();
    customWorkspace = null;
  }
  showCategory(activeCategory);
  syncAccess();
  message(readOnly()
    ? 'Game level opened read-only. Select your custom level to resume editing, or use Edit a copy for an Official level.'
    : 'Your custom workspace restored.');
}
$('#editor-level').addEventListener('change', () => { pausePreview(); attempt(selectEditorLevel); });

function copyOfficialLevel() {
  if (!readOnly() || campaignMode.active.id !== 'official') return;
  const campaign = LEVELS[campaignIndex];
  const authored = globalThis.KoshiOfficialLevels.find(entry => entry.id === campaign.id);
  const candidate = validateDraft(authored ? authored.level
    : { ...campaignPreview(campaignIndex), version: 1, id: campaign.name });
  if (customWorkspace?.dirty
    && !confirm('Replace your unsaved custom workspace with this Official level copy? Print JSON and save the text first to keep it.')) return;
  campaignIndex = null;
  customWorkspace = null;
  committed = '';
  $('#editor-level').value = 'custom';
  $('#timeline').value = 0;
  $('#timeline-min').value = 0;
  $('#level-json').value = '';
  syncAccess();
  replaceLevel(candidate);
  showCategory(activeCategory);
  message('Official level copied into your editable workspace. Edit and Print JSON; the built-in game level is unchanged.');
}
$('#copy-official-level').addEventListener('click', () => attempt(copyOfficialLevel));

for (const type of ['click', 'change', 'input', 'submit']) document.addEventListener(type, event => {
  if (!readOnly() || !event.target.closest('button, input, select, textarea, form')
    || !event.target.closest([...accessFields, ...writeButtons].join(', '))) return;
  event.preventDefault(); event.stopImmediatePropagation();
  message('Game levels are read-only. Select your custom level to make changes.', true);
}, true);
const MIXED = '';
const palettes = new Map();
const COLORS = { normal: '#83bca1', slow: '#7eacdb', fast: '#df8c81', ...PORTALS };
const SURFACE_ICONS = {
  plain: 'M-22 -12 H22 V12 H-22 Z',
  slimed: 'M-22 -10 H22 V2 Q16 16 10 2 Q3 23 -4 2 Q-15 18 -22 2 Z',
  springs: 'M-22 -12 H22 V-4 H-22 Z M-16 0 L-8 5 L-16 10 L-8 15 M8 0 L16 5 L8 10 L16 15',
  spikes: 'M-24 12 L-16 -12 L-8 12 L0 -12 L8 12 L16 -12 L24 12 Z',
  conveyor: 'M-15 -10 H15 A10 10 0 0 1 15 10 H-15 A10 10 0 0 1 -15 -10 Z M-18 0 H18 M8 -5 L18 0 L8 5',
  barrier: FENCE,
  crumbler: 'M-22 -12 H22 V12 H-22 Z M-4 -12 L2 -4 L-5 2 L5 12',
  warped: 'M-20 -4 C-24 -22 6 -22 7 -5 S-18 16 -8 1 S19 -12 21 8',
};

function picture(value, control) {
  const image = document.createElement('span');
  image.className = 'palette-picture';
  const item = control === 'event-kind' ? { kind: value, type: { food: 'S', enemy: 'mouse', weapon: 'wood', item: 'smiley-cookie', object: 'soccer-ball' }[value] }
    : control === 'event-type' ? { kind: $('#event-kind').value, type: value }
    : control === 'brick-spawn-item' ? { kind: value.split(':')[0], type: value.split(':')[1] } : null;
  if (control === 'brick-goal-team' && value !== 'koshi') {
    image.textContent = value === 'enemy' ? '👾' : '⚽';
  } else if (value === 'koshi') {
    const artwork = document.createElement('img');
    artwork.src = './icons/koshi.svg'; artwork.alt = '';
    image.append(artwork);
  } else if (value === 'tracks') {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '-28 -18 56 36'); svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', 'M-22 10 L-8 -10 L8 8 L22 -8');
    path.setAttribute('stroke-dasharray', '1 5'); svg.append(path); image.append(svg);
  } else if (value === 'terrain') {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '-28 -18 56 36'); svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', 'M-22 8 L-12 -12 L5 -8 L22 4 L12 13 L-5 10 Z');
    path.setAttribute('fill', '#63bde0'); path.setAttribute('stroke', '#e3f7ff'); svg.append(path); image.append(svg);
  } else if (item?.kind === 'terrain' && TERRAIN_COLORS[item.type]) {
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 96; canvas.setAttribute('aria-hidden', 'true');
    drawTerrain(canvas.getContext('2d'), { type: item.type,
      path: { nodes: [{ x: 6, y: 6 }, { x: 122, y: 6 }, { x: 122, y: 90 }, { x: 6, y: 90 }] } });
    image.append(canvas);
  } else if (item?.kind === 'object' && OBJECTS[item.type]?.soccer) {
    const canvas = document.createElement('canvas'), object = OBJECTS[item.type];
    canvas.width = 64; canvas.height = 64; canvas.setAttribute('aria-hidden', 'true');
    drawSoccerBall(canvas.getContext('2d'), { ...object, x: 32, y: 32, radius: 15 + (object.radius - 16) * 11 / 16 });
    image.append(canvas);
  } else if (item?.kind === 'object' && OBJECTS[item.type]?.bumper) {
    const canvas = document.createElement('canvas');
    canvas.width = 56; canvas.height = 56; canvas.setAttribute('aria-hidden', 'true');
    drawBumper(canvas.getContext('2d'), { x: 28, y: 28, radius: 25, type: item.type });
    image.append(canvas);
  } else if (item?.kind === 'object' && OBJECTS[item.type]?.catCircle) {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 64; canvas.setAttribute('aria-hidden', 'true');
    drawCatCircle(canvas.getContext('2d'), { x: 32, y: 32, radius: OBJECTS[item.type].radius });
    image.append(canvas);
  } else if (item?.kind === 'object' && OBJECTS[item.type]?.obstruction && ['destructible', 'keydoor', 'food', 'enemy', 'soccer'].includes(value.split(':')[2])) {
    const canvas = document.createElement('canvas'), variant = value.split(':')[2];
    canvas.width = 120; canvas.height = 120; canvas.setAttribute('aria-hidden', 'true');
    drawObstruction(canvas.getContext('2d'), { x: 60, y: 60, type: item.type,
      destructible: variant === 'destructible', keydoor: variant === 'keydoor',
      ...(['food', 'enemy', 'soccer'].includes(variant) ? { scoreTrigger: { type: variant, amount: 1 } } : {}) });
    image.append(canvas);
  } else if (control === 'info-slime' || control === 'info-steering') {
    const brick = { x: 0, y: 0, w: 88, h: 52,
      kind: control === 'info-steering' ? value : 'normal',
      region: { edge: 'top', start: 0, end: 1 } };
    image.classList.add('palette-swatch');
    image.style.backgroundColor = COLORS[brick.kind];
    if (control === 'info-slime') {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
      svg.setAttribute('viewBox', '0 0 1 1'); svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('aria-hidden', 'true');
      path.setAttribute('d', brickSlime([brick], 88, 200));
      path.style.fill = SLIMES[value].color; path.style.stroke = '#102619'; path.style.strokeWidth = '.02';
      svg.append(path); image.append(svg);
    }
  } else if (value === 'cat-block') {
    const artwork = document.createElement('img');
    artwork.src = './icons/cat-building-block.png'; artwork.alt = 'Cat Block';
    image.append(artwork);
  } else if (item?.kind === 'enemy' && item.type === 'ram') {
    const canvas = document.createElement('canvas');
    canvas.width = 76; canvas.height = 72;
    canvas.setAttribute('aria-hidden', 'true');
    const context = canvas.getContext('2d');
    context.translate(38, 40);
    globalThis.KoshiBrickVisuals.drawRoboRam(context);
    image.append(canvas);
  } else if (item?.kind === 'enemy' && ['robo-cat-lady', 'robo-star'].includes(item.type)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 80;
    canvas.setAttribute('aria-hidden', 'true');
    const context = canvas.getContext('2d');
    if (item.type === 'robo-star') {
      context.translate(40, 47);
      globalThis.KoshiBrickVisuals.drawRoboStar(context);
    } else {
      context.translate(34, 41);
      globalThis.KoshiBrickVisuals.drawRoboCatLady(context);
    }
    image.append(canvas);
  } else if (item && item.kind && item.type) {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', item.type === 'robo-snail' ? '-32 -32 64 64'
      : item.type === 'robo-love-bug' ? '-32 -40 64 72' : item.type === 'robo-crab' ? '-42 -44 84 76' : item.type === 'robo-unicorn' ? '-38 -44 76 76'
        : item.type === 'robo-octopus-red' || item.type === 'robo-octopus-blue' ? '-30 -42 60 68'
        : item.type === 'robo-cow' ? '-35 -30 70 60' : '-28 -28 56 56'); svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', spawnSymbol(item));
    svg.append(path); image.append(svg);
    image.style.color = spawnColor(item);
    if (item.type === 'robo-sharpshooter') {
      const detail = (d, color) => {
        const layer = document.createElementNS(ns, 'path');
        layer.setAttribute('d', d); layer.setAttribute('fill', color); layer.setAttribute('stroke', 'none'); svg.append(layer);
      };
      detail('M-16 15 Q0 19 16 15 V19 Q0 27 -16 19 Z', '#f62b9a');
      detail('M-21 -12 H21 Q22 -2 14 -1 Q5 0 0 -7 Q-5 0 -14 -1 Q-22 -2 -21 -12 Z', '#251925');
      detail('M-19 -11 H-9 L-14 -4 H-19 Z M5 -11 H15 L10 -4 H5 Z', '#a42b6a');
      detail('M14 -4 H18 V23 H14 Z', '#b96b06');
    }
    if (item.type === 'tom-frog') {
      const eyes = document.createElementNS(ns, 'path');
      eyes.setAttribute('d', 'M-10 -14 H-4 V-10 H-10 Z M6 -14 H12 V-10 H6 Z');
      eyes.setAttribute('fill', '#f5dc45'); eyes.setAttribute('stroke', '#354638');
      svg.append(eyes);
    }
    if (item.type === 'robo-love-bug') {
      path.setAttribute('stroke', '#522631');
      const detail = (d, color) => {
        const layer = document.createElementNS(ns, 'path');
        layer.setAttribute('d', d); layer.setAttribute('fill', color); layer.setAttribute('stroke', 'none'); svg.append(layer);
      };
      detail('M0 -9 C-30 -13 -30 25 0 25 C30 25 30 -13 0 -9 Z', '#f29ac2');
      detail('M0 19 C-31 2 -13 -9 0 2 C13 -9 31 2 0 19 Z', '#9346b2');
      detail('M-22 -7 C-22 -31 22 -31 22 -7 Z', '#485158');
      detail('M-12 -19 H-5 V-12 H-12 Z M5 -19 H12 V-12 H5 Z', '#ef3646');
    }
    if (item.type === 'robo-crab') {
      const detail = (d, color, fill = 'none') => {
        const layer = document.createElementNS(ns, 'path');
        layer.setAttribute('d', d); layer.setAttribute('stroke', color); layer.setAttribute('fill', fill); svg.append(layer);
      };
      detail('M-23 2 H-35 V-24 H-29 M23 2 H35 V-24 H29 M-36 -24 L-37 -38 L-22 -38 L-30 -28 L-23 -31 V-24 Z M36 -24 L37 -38 L22 -38 L30 -28 L23 -31 V-24 Z', '#d33c43');
      detail('M-17 -22 H-3 V-16 H-17 Z M3 -22 H17 V-16 H3 Z', '#343e44', '#343e44');
      detail('M-16 -20 H-4 M-16 -17 H-4 M4 -20 H16 M4 -17 H16', '#79f58a');
    }
    if (item.type === 'robo-octopus-red' || item.type === 'robo-octopus-blue') {
      const detail = (d, color, fill = 'none') => {
        const layer = document.createElementNS(ns, 'path');
        layer.setAttribute('d', d); layer.setAttribute('stroke', color); layer.setAttribute('fill', fill); svg.append(layer);
      };
      detail('M-16 -14 H-4 V-4 H-16 Z M4 -14 H16 V-4 H4 Z', '#27333b', '#27333b');
      detail('M-14 -12 H-6 M-14 -8 H-6 M6 -12 H14 M6 -8 H14', '#ffdf3d');
    }
    if (item.type === 'robo-unicorn') {
      path.setAttribute('fill', '#f5b5d3');
      const detail = (d, color) => {
        const layer = document.createElementNS(ns, 'path');
        layer.setAttribute('d', d); layer.setAttribute('fill', color); svg.append(layer);
      };
      for (const [index, color] of ['#fa596f', '#ffad42', '#ffe65a', '#69d58e', '#53b9f1', '#a77bf0'].entries()) {
        const x = -24 + index * 3;
        detail(`M${x} -25 Q${x - 14} -10 ${x - 5} 24 L${x} 20 Q${x - 8} -10 ${x + 4} -23 Z`, color);
      }
      detail('M5 -21 L24 -40 L13 -16 Z M1 -14 Q7 -19 12 -12 Q7 -6 2 -9 Z', '#ffd92f');
      detail('M6 -14 H8 V-8 H6 Z', '#45381d');
      detail('M18 10 H27 V15 H18 Z', '#c4cdd5');
    }
  } else if (value === 'boom-helmet') {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '-28 -28 56 56'); svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', 'M-22 16V-2A22 22 0 0 1 22 -2V16ZM0 -24V-28M-8 0H8V12H-8Z');
    path.setAttribute('fill', '#6c9bbd'); path.setAttribute('stroke', '#203342');
    svg.append(path); image.append(svg);
  } else if (['portal', 'toggle', 'power', 'spawner', 'boost', 'cinder', 'goal', 'turret', 'hazard'].includes(value) || control === 'brick-toggle-clicks' || control === 'brick-hazard-type') {
    const brick = { x: 0, y: 0, w: 88, h: 52 };
    if (value === 'portal') brick.portal = 'purple';
    if (value === 'toggle' || control === 'brick-toggle-clicks') { brick.toggle = control === 'brick-toggle-clicks' ? Number(value) : 1; brick.toggleRemaining = brick.toggle; }
    if (value === 'spawner') brick.spawner = { kind: 'heart', type: 'heart' };
    if (value === 'boost') brick.boost = true;
    if (value === 'power') brick.power = true;
    if (value === 'turret') brick.turret = $('#brick-turret-type').value || 'laser';
    if (value === 'hazard' || control === 'brick-hazard-type') brick.hazard = { type: control === 'brick-hazard-type' ? value : 'laser' };
    if (immutableBrick(value)) brick.kind = value;
    decorateBrick(image, brick, [brick]);
  } else if (SURFACE_ICONS[value]) {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '-28 -28 56 56'); svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', SURFACE_ICONS[value]); svg.append(path); image.append(svg);
    if (value === 'barrier') {
      path.setAttribute('fill', 'none'); path.setAttribute('stroke', '#174f36');
      path.setAttribute('stroke-width', '4'); path.setAttribute('opacity', '.75');
    }
  } else if (COLORS[value]) {
    image.classList.add('palette-swatch'); image.style.backgroundColor = COLORS[value];
  } else {
    image.textContent = value === 'clockwise' ? '↻' : value === 'counterclockwise' ? '↺' : '?';
  }
  return image;
}

function choiceButton(value, name, control, action) {
  const button = document.createElement('button'), caption = document.createElement('span');
  button.type = 'button'; button.title = name; button.setAttribute('aria-label', name);
  caption.className = 'palette-caption';
  caption.textContent = control === 'brick-toggle-clicks' ? `${value} clicks` : name.split(' · ')[0];
  button.append(picture(value, control), caption);
  button.addEventListener('click', event => {
    if (readOnly()) return;
    for (const menu of document.querySelectorAll('.variant-menu[open]')) menu.open = false;
    placing = true;
    action(event);
    syncTool();
  });
  return button;
}

function setupPalettes() {
  for (const [category, name] of [['koshi', 'Koshi'], ['brick', 'Bricks'], ['food', 'Food'], ['enemy', 'Enemies'], ['item', 'Items'], ['object', 'Objects'], ['terrain', 'Terrain'], ['tracks', 'Tracks'], ['weapon', 'Weapons']]) {
    const button = choiceButton(category === 'brick' ? 'normal' : category, name, category === 'brick' ? 'brick-kind' : 'event-kind', () => {
      if (category === 'brick') {
        selectedEvents = new Set();
        showCategory(category);
        populateEventForm(); render();
      } else if (category === 'koshi') {
        showCategory(category); setSelection([], []);
      } else if (category === 'tracks') {
        showCategory(category); render();
      } else if (category === 'terrain') {
        showCategory(category); render();
      } else {
        $('#event-kind').value = category;
        $('#event-kind').dispatchEvent(new Event('change'));
      }
    });
    button.dataset.category = category;
    button.setAttribute('aria-controls', category === 'brick' ? 'brick-panel' : category === 'tracks' ? 'track-panel'
      : category === 'terrain' ? 'terrain-panel' : category === 'koshi' ? 'koshi-panel' : 'event-panel');
    $('#category-palette').append(button);
  }
  showCategory(activeCategory);
  for (const id of ['brick-kind', 'brick-slime-color', 'brick-goal-team', 'brick-conveyor-direction', 'brick-portal-color', 'brick-toggle-clicks', 'brick-spawn-item', 'brick-hazard-type', 'event-type']) {
    const select = $(`#${id}`), palette = document.createElement('div');
    select.hidden = true;
    palette.className = 'visual-palette'; palette.setAttribute('role', 'group');
    palette.setAttribute('aria-label', select.parentElement.textContent.trim().split('\n')[0].split(select.options[0]?.textContent ?? '\n')[0].trim() || id);
    select.parentElement.after(palette);
    palettes.set(id, { select, palette, signature: null, buttons: [] });
  }
  for (const [container, attributes] of [['surface-palette', ['plain', ...CONTACT_SURFACES]], ['attribute-palette', ['crumbler', 'warped', 'toggle', 'power']]]) {
    for (const attribute of attributes) {
      const name = { plain: 'Plain', slimed: 'Slime', spawner: 'Spawner', turret: 'Turret' }[attribute] ?? attribute[0].toUpperCase() + attribute.slice(1);
      const button = choiceButton(attribute, name, 'surface', () => {
        if (attribute === 'plain') {
          saveBrick({ target: { id: 'brick-plain' } });
        } else {
          const box = $(`#brick-${attribute}`);
          box.checked = box.indeterminate || !box.checked; box.dispatchEvent(new Event('change'));
        }
      });
      button.dataset.attribute = attribute;
      $(`#${container}`).append(button);
    }
  }
}

function showCategory(category) {
  if (category !== 'tracks') trackObjectAction = null;
  activeCategory = category;
  $('#brick-panel').hidden = category !== 'brick';
  $('#event-panel').hidden = category === 'brick' || category === 'tracks' || category === 'terrain' || category === 'koshi';
  $('#koshi-panel').hidden = category !== 'koshi';
  $('#track-panel').hidden = category !== 'tracks';
  $('#terrain-panel').hidden = category !== 'terrain';
  $('#cat-tracks').dataset.editable = String(category === 'tracks' && !readOnly());
  $('#cat-tracks').dataset.terrainEditable = String(category === 'terrain' && !readOnly());
  for (const button of $('#category-palette').children) {
    button.setAttribute('aria-pressed', String(button.dataset.category === category));
  }
}

function syncPalettes() {
  const families = [
    ['Soccer Ball', ...Object.keys(OBJECTS).filter(type => OBJECTS[type].soccer)],
    ['Stopwatch', 'stopwatch', 'stopwatch-green', 'stopwatch-blue'],
    ['Cat Shield', 'cat-shield-red', 'cat-shield-green', 'cat-shield-blue'],
    ['Surf Board', 'surf-board-red', 'surf-board-green', 'surf-board-blue'],
    ['Ice Skate', 'ice-skate-red', 'ice-skate-green', 'ice-skate-blue'],
    ['Mitt', 'mitt-red', 'mitt-green', 'mitt-blue'],
    ['Boom Time', 'boom-time-red', 'boom-time-green', 'boom-time-blue'],
    ...['pencil', 'wide', 'roller'].map(brush => [
      { pencil: 'Thin Paintbrush', wide: 'Wide Paintbrush', roller: 'Paint Roller' }[brush],
      ...['red', 'green', 'blue'].map(color => `paint-${brush}-${color}`),
    ]),
    ['Bubble', 'bubble-blue', 'bubble-green', 'bubble-red'],
    ['Bumper', 'bumper-red', 'bumper-green', 'bumper-blue'],
    ['Sword', 'wood', 'bronze', 'silver', 'gold'],
    ['Hammer', 'hammer-bronze', 'hammer-silver', 'hammer-gold'],
    ['Axe', 'axe-silver', 'axe-gold'],
    ['Rope Dart', 'rope-dart-bronze', 'rope-dart-silver', 'rope-dart-gold'],
  ];
  for (const [id, entry] of palettes) {
    const { select, palette } = entry, options = [...select.options];
    const signature = JSON.stringify(options.map(option => [option.value, option.textContent])) + (id === 'event-type' ? $('#event-kind').value : '');
    if (signature !== entry.signature) {
      entry.buttons = options.filter(option => option.value !== MIXED).map(option => {
        const button = choiceButton(option.value, option.textContent, id, () => {
          select.value = option.value; select.dispatchEvent(new Event('change'));
          syncPalettes();
        });
        button.dataset.value = option.value;
        return button;
      });
      palette.replaceChildren(...entry.buttons);
      if (id === 'event-type' || id === 'brick-spawn-item') {
        for (const [name, ...types] of families) {
          const variants = entry.buttons.filter(button => types.includes(
            id === 'brick-spawn-item' ? button.dataset.value.split(':')[1] : button.dataset.value));
          if (variants.length < 2) continue;
          const menu = document.createElement('details'), summary = document.createElement('summary');
          menu.className = 'variant-menu';
          if (name === 'Soccer Ball') menu.classList.add('soccer-variants');
          summary.append(picture(variants[0].dataset.value, id), name);
          const choices = document.createElement('div');
          choices.className = 'visual-palette variant-choices';
          choices.setAttribute('role', 'group'); choices.setAttribute('aria-label', `${name} variants`);
          variants[0].before(menu);
          choices.append(...variants); menu.append(summary, choices);
          summary.addEventListener('click', event => {
            if (readOnly() || select.disabled) { event.preventDefault(); return; }
            for (const other of palette.querySelectorAll('.variant-menu')) if (other !== menu) other.open = false;
            if (id === 'event-type') startPlacement();
          });
          for (const button of variants) button.addEventListener('click', () => { menu.open = false; });
        }
      }
      if (id === 'event-type' && $('#event-kind').value === 'enemy') {
        const bosses = entry.buttons.filter(button => isBossType(button.dataset.value));
        if (bosses.length) {
          const section = document.createElement('section'), heading = document.createElement('h3');
          section.className = 'boss-palette-section';
          section.setAttribute('aria-label', 'Bosses');
          heading.textContent = 'Bosses';
          const choices = document.createElement('div');
          choices.className = 'visual-palette';
          choices.append(...bosses);
          section.append(heading, choices);
          palette.append(section);
        }
      }
      entry.signature = signature;
    }
    const inactive = id.startsWith('brick-') && id !== 'brick-kind' && select.disabled;
    select.parentElement.hidden = inactive; palette.hidden = inactive;
    for (const button of entry.buttons) {
      button.disabled = select.disabled;
      button.setAttribute('aria-pressed', String(select.value === button.dataset.value));
    }
    for (const menu of palette.querySelectorAll('.variant-menu')) {
      const selected = [...menu.querySelectorAll('button')].some(button => button.dataset.value === select.value);
      menu.dataset.selected = String(selected);
      menu.querySelector('summary').setAttribute('aria-disabled', String(select.disabled || readOnly()));
      if (select.disabled || readOnly()) menu.open = false;
    }
  }
  for (const button of document.querySelectorAll('[data-attribute]')) {
    const attribute = button.dataset.attribute, box = attribute === 'plain' ? $('#brick-portal') : $(`#brick-${attribute}`);
    button.disabled = box.disabled;
    const plain = CONTACT_SURFACES.every(surface => !$(`#brick-${surface}`).checked && !$(`#brick-${surface}`).indeterminate);
    button.setAttribute('aria-pressed', attribute === 'plain' ? String(plain) : box.indeterminate ? 'mixed' : String(box.checked));
  }
  for (const id of ['brick-uses', 'brick-spawn-lifetime', 'brick-spawn-shield', 'brick-spawn-crab-direction']) $(`#${id}`).parentElement.hidden = $(`#${id}`).disabled;
}

function message(text, error = false) {
  $('#editor-message').textContent = text;
  $('#editor-message').dataset.error = String(error);
  delete $('#editor-message').dataset.resizeWarning;
}

function attempt(action, onError) {
  try { action(); }
  catch (error) {
    console.error('Level editor:', error);
    message(error.message, true);
    if (onError) onError(error);
  }
}

function markChanged() {
  if (readOnly()) return;
  dirty = JSON.stringify(level) !== committed;
  updatePlaytest();
}

function updatePlaytest() {
  $('#playtest').href = campaignMode.gameURL('./index.html', readOnly()
    ? `#campaign=${encodeURIComponent(level.id)}`
    : `#level=${encodeURIComponent(JSON.stringify(level))}`);
}

function launchPlaytest(start = null) {
  history.replaceState(history.state, '', `#level=${encodeURIComponent(JSON.stringify(level))}`);
  committed = JSON.stringify(level); dirty = false;
  if (!start) { location.href = $('#playtest').href; return; }
  const url = new URL($('#playtest').href, location.href);
  url.searchParams.set('playtestStart', JSON.stringify(start));
  location.href = url.href;
}

let playtestSpawnView = null;

function choosePlaytestSpawn(time) {
  pausePreview();
  const viewport = $('#editor-board-scroll');
  playtestSpawnView = { time: Number($('#timeline').value), dynamic: $('#dynamic-view').checked,
    max: $('#timeline').max, minTime: $('#timeline-min').value,
    showAll: $('#show-all').checked, selectedEvents, parent: viewport.parentNode, next: viewport.nextSibling,
    scrollLeft: viewport.scrollLeft, scrollTop: viewport.scrollTop };
  selectedEvents = new Set();
  $('#dynamic-view').checked = true;
  $('#show-all').checked = false;
  $('#timeline-min').value = 0;
  $('#playtest-spawn-error').textContent = '';
  $('#timeline').max = Math.max(time, Number($('#timeline').max));
  $('#playtest-spawn-board').append(viewport);
  $('#playtest-spawn-dialog').showModal();
  renderPreviewTime(time);
}

function restorePlaytestSpawnView() {
  if (!playtestSpawnView) return;
  const saved = playtestSpawnView, viewport = $('#editor-board-scroll');
  playtestSpawnView = null;
  saved.parent.insertBefore(viewport, saved.next);
  selectedEvents = saved.selectedEvents;
  $('#dynamic-view').checked = saved.dynamic;
  $('#show-all').checked = saved.showAll;
  $('#timeline').max = saved.max;
  $('#timeline-min').value = saved.minTime;
  renderPreviewTime(saved.time);
  viewport.scrollLeft = saved.scrollLeft; viewport.scrollTop = saved.scrollTop;
}

function pickPlaytestSpawn(event) {
  if (!playtestSpawnView || !board.contains(event.target)) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (event.button !== 0) return;
  attempt(() => {
    const rect = board.getBoundingClientRect(), bounds = previewGame.bounds();
    const x = (event.clientX - rect.left - board.clientLeft) / board.clientWidth * previewGame.width;
    const y = (event.clientY - rect.top - board.clientTop) / board.clientHeight * previewGame.height;
    const radius = previewGame.cat.radius;
    if (x < bounds.left + radius || x > bounds.right - radius
      || y < bounds.top + radius || y > bounds.bottom - radius) {
      throw new RangeError('Choose a spawn inside the play area, away from the boundary bricks.');
    }
    const point = previewGame.campaignSourceCoordinates(
      (x - bounds.left) / (bounds.right - bounds.left), (y - bounds.top) / (bounds.bottom - bounds.top));
    const start = { time: Number($('#timeline').value), ...point };
    $('#playtest-spawn-dialog').close();
    restorePlaytestSpawnView();
    launchPlaytest(start);
  }, () => { $('#playtest-spawn-error').textContent = $('#editor-message').textContent; });
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const common = values => values.every(value => value === values[0]) ? values[0] : MIXED;
const regionKey = region => `${region.edge}:${region.start}:${region.end}`;
const selectedList = () => [...selectedEvents].sort((a, b) => a - b);
const isAdditive = event => event.shiftKey || event.ctrlKey || event.metaKey || $('#additive-select').checked;

function mixedOption(select) {
  const option = document.createElement('option');
  option.value = MIXED; option.textContent = 'Mixed';
  select.prepend(option); select.value = MIXED;
}

function typeOptions(type, showLifetime) {
  const kind = $('#event-kind').value;
  const types = kind === MIXED ? [] : kind === 'food' ? Object.entries(FOODS).map(([key, food]) => [key, `${food.icon} ${food.name} (+${food.value})`])
    : kind === 'weapon' ? Object.entries(WEAPONS).map(([key, weapon]) => [key, weapon.name])
      : kind === 'item' ? Object.entries(ITEMS).map(([key, item]) => [key, item.name])
        : kind === 'object' ? Object.entries(OBJECTS).map(([key, item]) => [key, item.name])
        : Object.entries(CHARACTERS).filter(([key]) => !['koshi', 'tom'].includes(key));
  $('#event-type').replaceChildren(...types.map(([value, name]) => {
    const option = document.createElement('option');
    option.value = value; option.textContent = name;
    return option;
  }));
  if (kind === MIXED || type === MIXED) mixedOption($('#event-type'));
  else if (type) $('#event-type').value = type;
  const lifetime = showLifetime ?? ['food', 'item', 'weapon'].includes(kind);
  $('#lifetime-label').hidden = !lifetime;
  $('#event-lifetime').disabled = !lifetime;
  $('#event-lifetime').required = kind === 'food' && selectedEvents.size <= 1;
  $('#event-lifetime').placeholder = kind === 'food' ? '' : 'Until level ends';
  $('#event-lifetime').dataset.kind = kind;
  $('#shield-label').hidden = kind !== 'enemy' && kind !== MIXED;
  $('#event-shield').disabled = kind !== 'enemy' && kind !== MIXED;
  const crab = kind === 'enemy' && ($('#event-type').value === 'robo-crab'
    || (type === MIXED && [...selectedEvents].some(index => level.events[index].kind === 'enemy' && level.events[index].type === 'robo-crab')));
  $('#crab-direction-label').hidden = !crab;
  $('#event-crab-direction').disabled = !crab;
  $('#event-carrier-label').hidden = kind !== 'enemy' && kind !== MIXED;
  $('#event-carries-item').disabled = kind !== 'enemy' && kind !== MIXED;
  const holdsItem = kind === 'object' && OBJECTS[$('#event-type').value]?.holdsItem
    || (type === MIXED && [...selectedEvents].some(index => level.events[index].kind === 'object' && OBJECTS[level.events[index].type]?.holdsItem));
  $('#event-contains-label').hidden = !holdsItem;
  $('#event-contains-item').disabled = !holdsItem;
  const chest = kind === 'item' && $('#event-type').value === 'treasure-chest';
  $('#chest-keys-label').hidden = !chest;
  $('#event-keys-required').disabled = !chest;
  const obstruction = kind === 'object' && OBJECTS[$('#event-type').value]?.obstruction;
  $('#event-obstruction').hidden = !obstruction;
  $('#event-obstruction').disabled = !obstruction;
  if (obstruction) syncObstructionSize('event', { type: $('#event-type').value });
}

function syncObstructionSize(prefix, item) {
  const circle = OBJECTS[item.type]?.obstruction === 'circle';
  const geometry = obstructionGeometry({ type: item.type });
  $(`#${prefix}-width`).placeholder = String(geometry.width);
  $(`#${prefix}-height`).placeholder = String(geometry.height);
  $(`#${prefix}-height`).parentElement.hidden = circle;
  $(`#${prefix}-rotation`).placeholder = '0';
}

function obstructionPresetFor(item) {
  const geometry = obstructionGeometry(item);
  return OBSTRUCTION_SIZES.find(size => {
    const preset = obstructionPresetGeometry(item.type, size);
    return preset.width === geometry.width && preset.height === geometry.height;
  }) ?? 'custom';
}

function resetObstructionSize(prefix) {
  for (const field of ['width', 'height']) $(`#${prefix}-${field}`).value = '';
  $(`#${prefix}-rotation`).value = '0';
  $(`#${prefix}-size-preset`).value = 'medium';
}

function populateObstructionFields(prefix, items) {
  for (const [field, fallback] of [['color', '#718596'], ['pattern', 'solid'], ['patternColor', '#dbe6ed']]) {
    const input = $(`#${prefix}-${field}`);
    const value = common(items.map(item => item[field] ?? fallback));
    input.title = value === MIXED ? 'Mixed: changing this field applies it to selected obstructions.' : '';
    if (field === 'pattern') {
      input.querySelector('option[value=""]')?.remove();
      if (value === MIXED) { mixedOption(input); continue; }
    }
    input.value = value === MIXED ? fallback : value;
  }
  for (const field of ['width', 'height']) {
    const input = $(`#${prefix}-${field}`);
    const value = common(items.map(item => item[field] ?? ''));
    input.value = value === MIXED ? '' : value;
  }
  const rotations = common(items.map(item => item.rotation ?? 0));
  $(`#${prefix}-rotation`).value = rotations === MIXED ? '' : rotations;
  $(`#${prefix}-rotation`).placeholder = rotations === MIXED ? 'Mixed' : '0';
  const sizes = common(items.map(obstructionPresetFor));
  $(`#${prefix}-size-preset`).value = sizes === MIXED ? 'custom' : sizes;
  for (const field of ['destructible', 'spiked', 'keydoor']) {
    const input = $(`#${prefix}-${field}`);
    input.checked = items.every(item => item[field]);
    input.indeterminate = items.some(item => item[field]) && !input.checked;
  }
  const keys = common(items.filter(item => item.keydoor).map(item => item.keysRequired ?? 1));
  $(`#${prefix}-keydoor-keys`).value = keys === MIXED || keys === undefined ? '' : keys;
  $(`#${prefix}-keydoor-keys`).placeholder = keys === MIXED ? 'Mixed' : '1';
  $(`#${prefix}-keydoor-keys-label`).hidden = !items.some(item => item.keydoor);
  const trigger = $(`#${prefix}-score-trigger`);
  const type = common(items.map(item => item.scoreTrigger?.type ?? 'none'));
  trigger.querySelector('option[value=""]')?.remove();
  if (type === MIXED) mixedOption(trigger);
  else trigger.value = type;
  const targets = items.flatMap(item => item.scoreTrigger ? [item.scoreTrigger.amount] : []);
  const target = $(`#${prefix}-score-target`), amount = common(targets);
  target.value = amount === MIXED ? '' : amount ?? 1;
  target.placeholder = amount === MIXED ? 'Mixed' : '1';
  showObstructionScoreTarget(prefix, targets.length > 0);
  syncObstructionSize(prefix, items[0]);
}

function showObstructionScoreTarget(prefix, visible) {
  $(`#${prefix}-score-target-label`).hidden = !visible;
  $(`#${prefix}-score-target`).disabled = !visible;
}

function updateObstructionModes(item, prefix, changed) {
  if (changed('spiked')) item.spiked = $(`#${prefix}-spiked`).checked;
  if (changed('keydoor')) {
    item.keydoor = $(`#${prefix}-keydoor`).checked;
    if (item.keydoor) {
      item.destructible = false;
      item.keysRequired ??= Number($(`#${prefix}-keydoor-keys`).value || 1);
      delete item.scoreTrigger;
    } else delete item.keysRequired;
  }
  if (changed('destructible')) {
    item.destructible = $(`#${prefix}-destructible`).checked;
    if (item.destructible) {
      item.keydoor = false;
      delete item.keysRequired;
      delete item.scoreTrigger;
    }
  }
  if (changed('keydoor-keys') && item.keydoor) item.keysRequired = Number($(`#${prefix}-keydoor-keys`).value);
  const type = $(`#${prefix}-score-trigger`).value;
  const amount = $(`#${prefix}-score-target`).value;
  if (changed('score-trigger') && type !== MIXED) {
    if (type === 'none') delete item.scoreTrigger;
    else {
      item.keydoor = false;
      item.destructible = false;
      delete item.keysRequired;
      item.scoreTrigger = { type, amount: Number(amount || item.scoreTrigger?.amount || 1) };
    }
  }
  if (changed('score-target') && item.scoreTrigger) item.scoreTrigger = { ...item.scoreTrigger, amount: Number(amount) };
}

function obstructionRotation(value) {
  const rotation = Number(value);
  return rotation % 90 === 0 ? ((rotation % 360) + 360) % 360 : rotation;
}

function readObstructionFields(prefix) {
  const fields = Object.fromEntries(['color', 'pattern', 'patternColor'].map(field => [field, $(`#${prefix}-${field}`).value]));
  for (const field of ['width', 'height']) {
    const value = $(`#${prefix}-${field}`).value;
    if (value !== '') fields[field] = Number(value);
  }
  const type = prefix === 'event' ? $('#event-type').value : $('#brick-spawn-item').value.split(':')[1];
  if (OBJECTS[type]?.obstruction === 'circle') {
    if (fields.width !== undefined) fields.height = fields.width;
    else if (fields.height !== undefined) fields.width = fields.height;
  }
  const rotation = obstructionRotation($(`#${prefix}-rotation`).value);
  if (rotation) fields.rotation = rotation;
  for (const field of ['destructible', 'spiked', 'keydoor']) {
    if ($(`#${prefix}-${field}`).checked) fields[field] = true;
  }
  if (fields.keydoor) fields.keysRequired = Number($(`#${prefix}-keydoor-keys`).value || 1);
  const triggerType = $(`#${prefix}-score-trigger`).value;
  if (triggerType && triggerType !== 'none') fields.scoreTrigger = { type: triggerType, amount: Number($(`#${prefix}-score-target`).value || 1) };
  return fields;
}

function setupObstructionColors() {
  for (const prefix of ['event', 'brick-spawn', 'brick-hazard']) for (const field of ['color', 'patternColor']) {
    const input = $(`#${prefix}-${field}`);
    const details = document.createElement('details'), summary = document.createElement('summary');
    summary.textContent = `100 ${field === 'color' ? 'base' : 'pattern'} color presets`;
    const palette = document.createElement('div');
    palette.className = 'obstruction-colors';
    palette.setAttribute('role', 'group');
    palette.setAttribute('aria-label', summary.textContent);
    for (const [index, color] of OBSTRUCTION_COLORS.entries()) {
      const button = document.createElement('button');
      button.type = 'button'; button.style.backgroundColor = color;
      button.title = `Color ${index + 1}: ${color}`;
      button.setAttribute('aria-label', button.title);
      button.addEventListener('click', () => {
        input.value = color;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
      palette.append(button);
    }
    details.append(summary, palette);
    input.parentElement.after(details);
  }
}

function description(event) {
  return event.kind === 'food' ? `${FOODS[event.type].icon} ${FOODS[event.type].name}`
    : event.kind === 'weapon' ? WEAPONS[event.type].name
      : event.kind === 'item' ? ITEMS[event.type].name
        : event.kind === 'object' ? `${OBJECTS[event.type].name}${OBJECTS[event.type].holdsItem ? ` · ${ITEMS[event.containsItem]?.name ?? WEAPONS[event.containsItem]?.name}` : ''}`
        : `${CHARACTERS[event.type]}${event.shield ? ` · ${event.shield} shield (${SHIELDS[event.shield].hits} points)` : ''}${carriedItem(event) ? ` · carries ${ITEMS[carriedItem(event)]?.name ?? WEAPONS[carriedItem(event)]?.name ?? carriedItem(event)}` : ''}`;
}

function icon(event) {
  if (event.kind === 'enemy' && (isBossType(event.type) || ['ram', 'striker', 'robo-snail', 'robo-fly', 'robo-cow', 'robo-unicorn', 'robo-crab', 'robo-octopus-red', 'robo-octopus-blue', 'robo-love-bug', 'robo-trash-bin', 'robo-moon', 'robo-sharpshooter', 'robo-cat-lady', 'robo-star'].includes(event.type))) return picture(`enemy:${event.type}`, 'brick-spawn-item');
  return event.kind === 'food' ? FOODS[event.type].icon
    : event.kind === 'weapon' ? '⚔'
      : event.kind === 'item' ? ITEMS[event.type].icon
        : event.kind === 'heart' ? '♥'
        : event.kind === 'object' ? OBJECTS[event.type].icon
        : ({ mouse: '🐭', wheel: '⚙', ram: '🐏', bucket: '🪣', ball: '🏀', jackolantern: '🎃', snake: '🐍', goalie: '⚽', 'robo-koshi': '🤖' })[event.type];
}

function readEvent() {
  const event = {
    time: Number($('#event-time').value), kind: $('#event-kind').value, type: $('#event-type').value,
    x: Number($('#event-x').value) / 100, y: Number($('#event-y').value) / 100,
  };
  if (event.kind === 'food') event.lifetime = Number($('#event-lifetime').value);
  else if (['item', 'weapon'].includes(event.kind) && $('#event-lifetime').value !== '') {
    event.lifetime = Number($('#event-lifetime').value);
  }
  if (event.kind === 'enemy') event.shield = $('#event-shield').value === 'none' ? null : $('#event-shield').value;
  if (event.kind === 'enemy' && event.type === 'robo-crab'
    && ['horizontal', 'vertical'].includes($('#event-crab-direction').value)) event.crabDirection = $('#event-crab-direction').value;
  if (event.kind === 'enemy' && $('#event-carries-item').value) event.carriesItem = $('#event-carries-item').value;
  if (event.kind === 'object' && OBJECTS[event.type]?.holdsItem) event.containsItem = $('#event-contains-item').value;
  if (event.kind === 'item' && event.type === 'treasure-chest') {
    event.keysRequired = Number($('#event-keys-required').value || $('#event-keys-required').placeholder || 1);
  }
  if (event.kind === 'object' && OBJECTS[event.type]?.obstruction) Object.assign(event, readObstructionFields('event'));
  const location = $('#event-location').value;
  if (location === 'random' || location === 'region') {
    event.random = true; delete event.x; delete event.y;
    if (location === 'region') event.region = defaultSpawnRegion();
  }
  if ($('#event-formation').value !== 'single') {
    event.group = { shape: $('#event-formation').value, count: Number($('#event-count-input').value) };
    if ($('#event-group-size').value !== '') event.group.size = Number($('#event-group-size').value) / 100;
    if (event.group.shape === 'line') event.group.angle = Number($('#event-group-angle').value);
  }
  if (event.random && !event.group
    && Number($('#event-random-count').value) > 1) event.randomCount = Number($('#event-random-count').value);
  if (level.autoscroll && $('#event-trigger').value === 'position') {
    event.time = 0;
    event.spawnPercent = Number($('#event-spawn-percent').value);
  }
  if (!event.random && !event.group && event.kind === 'enemy' && ['wheel', 'snake', 'robo-cow'].includes(event.type)) Object.assign(event, snapWheel(event.x, event.y));
  return event;
}

function defaultSpawnRegion() {
  return [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
}

function updateEventPlacement() {
  const shape = $('#event-formation').value;
  const grouped = shape === 'line' || shape === 'circle';
  $('#event-group-options').hidden = !grouped;
  for (const id of ['#event-count-input', '#event-group-size']) $(id).disabled = !grouped;
  $('#event-count-input').required = grouped;
  $('#event-angle-label').hidden = shape !== 'line';
  $('#event-group-angle').disabled = shape !== 'line';
  $('#event-group-angle').required = shape === 'line';
  $('#event-size-label').textContent = shape === 'circle' ? 'Diameter (%)' : 'Length (%)';
  const location = $('#event-location').value;
  const random = location === 'random' || location === 'region';
  $('#event-position').hidden = random;
  const randomCountEnabled = random && shape === 'single';
  $('#event-random-count-label').hidden = !randomCountEnabled;
  $('#event-random-count').disabled = !randomCountEnabled;
  for (const id of ['#event-x', '#event-y']) {
    $(id).disabled = random;
    $(id).required = !random && selectedEvents.size <= 1;
  }
  updateEventTrigger();
}

function updateEventTrigger() {
  const position = $('#event-trigger').value === 'position';
  const option = $('#event-trigger').querySelector('option[value="position"]');
  const location = $('#event-location').value;
  if (option) option.disabled = location === 'random' || location === 'region';
  $('#event-trigger-label').hidden = !level.autoscroll;
  $('#event-trigger').disabled = !level.autoscroll;
  $('#event-spawn-percent-label').hidden = !position;
  $('#event-spawn-percent').disabled = !position;
  $('#event-spawn-percent').required = position && selectedEvents.size <= 1;
  $('#event-time-label').hidden = position;
  $('#event-time').disabled = position;
  $('#event-time').required = !position && selectedEvents.size <= 1;
}

// Multi-event edits show shared values and mark differing fields as "Mixed".
function populateEventForm() {
  const indices = selectedList(), items = indices.map(index => level.events[index]);
  const multi = items.length > 1;
  const numbers = { '#event-time': 0, '#event-lifetime': 8, '#event-x': 50, '#event-y': 50 };
  $('#event-trigger').querySelector('option[value=""]')?.remove();
  const trigger = items.length ? common(items.map(event => event.spawnPercent === undefined ? 'time' : 'position'))
    : level.autoscroll ? $('#event-trigger').value || 'time' : 'time';
  if (trigger === MIXED) mixedOption($('#event-trigger')); else $('#event-trigger').value = trigger;
  const percent = items.length ? common(items.map(event => event.spawnPercent ?? 0)) : Number($('#event-spawn-percent').value);
  $('#event-spawn-percent').value = percent === MIXED ? '' : percent;
  $('#event-spawn-percent').placeholder = percent === MIXED ? 'Mixed' : '';
  touched.clear();
  $('#event-shield').querySelector('option[value=""]')?.remove();
  const shields = items.filter(event => event.kind === 'enemy').map(event => event.shield ?? 'none');
  if (shields.length && common(shields) === MIXED) mixedOption($('#event-shield'));
  else $('#event-shield').value = shields[0] ?? 'none';
  const directions = items.filter(event => event.kind === 'enemy' && event.type === 'robo-crab').map(event => event.crabDirection ?? 'random');
  $('#event-crab-direction').querySelector('option[value=""]')?.remove();
  if (directions.length && common(directions) === MIXED) mixedOption($('#event-crab-direction'));
  else $('#event-crab-direction').value = directions[0] ?? 'random';
  const carriers = items.filter(event => event.kind === 'enemy')
    .map(event => event.carriesItem ?? (event.carriesCatBlock ? 'cat-block' : event.carriesKey ? 'key' : ''));
  const carrierMixed = carriers.some(item => item !== carriers[0]);
  $('#event-carries-item').querySelector('option[value="__mixed-carried-item__"]')?.remove();
  if (carrierMixed) {
    const option = document.createElement('option');
    option.value = '__mixed-carried-item__'; option.textContent = 'Mixed';
    $('#event-carries-item').prepend(option);
    $('#event-carries-item').value = '__mixed-carried-item__';
  }
  else $('#event-carries-item').value = carriers[0] ?? '';
  const contents = items.filter(event => event.kind === 'object' && OBJECTS[event.type]?.holdsItem).map(event => event.containsItem);
  $('#event-contains-item').querySelector('option[value=""]')?.remove();
  if (contents.length && common(contents) === MIXED) mixedOption($('#event-contains-item'));
  else if (contents.length) $('#event-contains-item').value = contents[0];
  const chestRequirements = items.filter(event => event.kind === 'item' && event.type === 'treasure-chest')
    .map(event => event.keysRequired ?? 1);
  $('#event-keys-required').value = chestRequirements.length && common(chestRequirements) !== MIXED
    ? common(chestRequirements) : 1;
  $('#event-keys-required').placeholder = chestRequirements.length && common(chestRequirements) === MIXED ? 'Mixed' : '';
  $('#event-kind').querySelector('option[value=""]')?.remove();
  for (const id of Object.keys(numbers)) { $(id).required = !multi; $(id).placeholder = ''; }
  if (items.length) {
    const setNumber = (id, values, factor = 1) => {
      const value = common(values);
      $(id).value = value === MIXED ? '' : value * factor;
      $(id).placeholder = value === MIXED ? 'Mixed' : '';
    };
    const kind = common(items.map(event => event.kind));
    const collectibles = items.filter(event => ['food', 'item', 'weapon'].includes(event.kind));
    if (kind === MIXED) mixedOption($('#event-kind')); else $('#event-kind').value = kind;
    typeOptions(kind === MIXED ? MIXED : common(items.map(event => event.type)), collectibles.length > 0);
    setNumber('#event-time', items.map(event => event.time));
    setNumber('#event-x', items.map(event => event.x ?? .5), 100);
    setNumber('#event-y', items.map(event => event.y ?? .5), 100);
    if (collectibles.length) {
      const lifetime = common(collectibles.map(event => event.lifetime ?? ''));
      $('#event-lifetime').value = lifetime === MIXED ? '' : lifetime;
      $('#event-lifetime').placeholder = lifetime === MIXED && collectibles.some(event => event.lifetime != null) ? 'Mixed' : kind === 'food' ? '' : 'Until level ends';
    }
  } else {
    typeOptions($('#event-type').value || undefined);
  }
  const obstructions = items.filter(event => event.kind === 'object' && OBJECTS[event.type]?.obstruction);
  if (obstructions.length) {
    $('#event-obstruction').hidden = false;
    $('#event-obstruction').disabled = false;
    populateObstructionFields('event', obstructions);
  }
  if (!multi) for (const [id, fallback] of Object.entries(numbers)) {
    if ($(id).value === '' && (id !== '#event-lifetime' || $('#event-kind').value === 'food')) $(id).value = fallback;
  }
  for (const [id, values] of [
    ['#event-location', items.map(event => event.region ? 'region' : event.random ? 'random' : 'fixed')],
    ['#event-formation', items.map(event => event.group?.shape ?? 'single')],
  ]) {
    $(id).querySelector('option[value=""]')?.remove();
    const value = items.length ? common(values) : $(id).value || (id === '#event-location' ? 'fixed' : 'single');
    if (value === MIXED) mixedOption($(id)); else $(id).value = value;
  }
  for (const [id, values, fallback] of [
    ['#event-count-input', items.map(event => event.group?.count ?? 5), 5],
    ['#event-group-size', items.map(event => event.group?.size === undefined ? '' : event.group.size * 100), ''],
    ['#event-group-angle', items.map(event => event.group?.angle ?? 0), 0],
    ['#event-random-count', items.map(event => event.randomCount ?? 1), 1],
  ]) {
    const value = items.length ? common(values) : $(id).value || fallback;
    $(id).value = value === MIXED ? '' : value;
    $(id).placeholder = value === MIXED ? 'Mixed' : id === '#event-group-size' ? 'Auto' : '';
  }
  updateEventPlacement();
  $('#inspector-heading').textContent = readOnly() ? !items.length ? 'READ-ONLY GAME LEVEL'
    : multi ? `VIEWING ${items.length} EVENTS` : `VIEWING EVENT ${indices[0] + 1}`
    : !items.length ? 'NEW PLACEMENT' : multi ? `EDITING ${items.length} EVENTS` : `EDITING EVENT ${indices[0] + 1}`;
  $('#duplicate-event').disabled = !items.length;
  $('#delete-event').disabled = !items.length;
  $('#duplicate-event').textContent = multi ? `Duplicate ${items.length}` : 'Duplicate';
  $('#delete-event').textContent = multi ? `Delete ${items.length}` : 'Delete';
  syncPalettes();
}

function setSelection(events = selectedEvents, bricks = selectedBricks, keepPlacement = false) {
  selectedEvents = new Set(events);
  selectedBricks = new Set(bricks);
  if (selectedEvents.size && !keepPlacement) placing = false;
  if (selectedBricks.size && !selectedEvents.size) showCategory('brick');
  else if (selectedEvents.size) showCategory(common(selectedList().map(index => level.events[index].kind)));
  populateEventForm(); render();
}

function toggled(set, value) {
  const next = new Set(set);
  if (next.has(value)) next.delete(value); else next.add(value);
  return next;
}

function choose(kind, value, additive) {
  if (trackObjectAction && kind === 'event') { updateTrackObject(value); return; }
  if (kind === 'event') {
    timelineDetailIndex = value;
    setSelection(additive ? toggled(selectedEvents, value) : [value], additive ? selectedBricks : []);
  }
  else setSelection(additive ? selectedEvents : [], additive ? toggled(selectedBricks, value) : [value]);
}

function selectAll() {
  if (activeCategory === 'tracks' || activeCategory === 'terrain') {
    selectedTrackNode = -1; selectedTerrainNode = -1;
    renderBoard();
    return;
  }
  setSelection(level.events.map((_, index) => index), previewGame.bricks.filter(brick => brick.absorbedBy === null).map(brick => regionKey(brick.region)));
}

function selectedPlacementTargets() {
  if (activeCategory === 'tracks' || activeCategory === 'terrain') {
    const nodes = activeCategory === 'tracks' ? trackDrawNodes : terrainDrawNodes;
    const selected = activeCategory === 'tracks' ? selectedTrackNode : selectedTerrainNode;
    return nodes.flatMap((point, nodeIndex) => selected < 0 || selected === nodeIndex ? [{ point, nodeIndex }] : []);
  }
  return [
    ...selectedList().flatMap(eventIndex => {
      const point = level.events[eventIndex];
      return point.random || point.x === undefined || point.y === undefined ? [] : [{ point, eventIndex }];
    }),
    ...spawnTemplates().filter(({ spawnKey }) => selectedBricks.has(spawnKey))
      .map(({ event: point, spawnKey }) => ({ point, spawnKey })),
  ];
}

function syncSelectionTransforms() {
  const targets = selectedPlacementTargets();
  const disabled = readOnly() || !targets.length;
  $('#discretize-selection').disabled = disabled || !$('#discretize-xy').checked;
  $('#symmetrize-vert').disabled = disabled;
  $('#symmetrize-horiz').disabled = disabled;
  if (activeCategory === 'tracks' || activeCategory === 'terrain') {
    $('#selection-summary').textContent = targets.length ? `${plural(targets.length, 'node')} selected` : 'Nothing selected';
    $('#clear-selection').disabled = !targets.length;
  }
}

function transformSelection(mode) {
  if (readOnly() || mode === 'discretize' && !$('#discretize-xy').checked) return;
  const targets = selectedPlacementTargets();
  if (!targets.length) return;
  pausePreview();
  const axis = mode === 'vertical' ? 'x' : 'y';
  const mean = mode === 'discretize' ? 0 : targets.reduce((sum, { point }) =>
    sum + previewGame.campaignEventCoordinates(point.x, point.y)[axis], 0) / targets.length;
  const points = targets.map(({ point }) => {
    const boundary = activeCategory === 'terrain' || allowsBoundaryPlacement(point);
    if (mode === 'discretize') {
      if (point.kind === 'object' && OBJECTS[point.type].obstruction && (point.rotation ?? 0) % 90 === 0) {
        return snapObstructionFrame(point, sourcePlacementBounds());
      }
      const snapped = placementPosition(point.x, point.y, { boundary });
      return !point.group && point.kind === 'enemy' && ['wheel', 'snake', 'robo-cow'].includes(point.type)
        ? snapWheel(snapped.x, snapped.y) : snapped;
    }
    const displayed = previewGame.campaignEventCoordinates(point.x, point.y);
    displayed[axis] += .5 - mean;
    const shifted = previewGame.campaignSourceCoordinates(displayed.x, displayed.y);
    const margins = boundary ? boundaryPlacementMargins(level.autoscroll?.length) : { x: 0, y: 0 };
    if (shifted.x < -margins.x || shifted.x > 1 + margins.x || shifted.y < -margins.y || shifted.y > 1 + margins.y) {
      throw new Error(`Symmetrizing would move part of the selection outside the ${boundary ? 'brick perimeter' : 'playable area'}.`);
    }
    if (!point.group && point.kind === 'enemy' && ['wheel', 'snake', 'robo-cow'].includes(point.type)
      && shifted.x !== 0 && shifted.x !== 1 && shifted.y !== 0 && shifted.y !== 1) {
      throw new Error('Symmetrizing would move a perimeter enemy off its required edge.');
    }
    return shifted;
  });
  if (activeCategory === 'tracks' || activeCategory === 'terrain') {
    const track = activeCategory === 'tracks';
    const nodes = [...(track ? trackDrawNodes : terrainDrawNodes)];
    targets.forEach(({ nodeIndex }, index) => { nodes[nodeIndex] = points[index]; });
    const id = track ? selectedTrackId : selectedTerrainId;
    if (id && !(track ? trackDrawing : terrainDrawing)) {
      const key = track ? 'tracks' : 'terrains';
      level = validateDraft({ ...level, [key]: level[key].map(entry => entry.id === id ? { ...entry, nodes } : entry) });
      markChanged();
    }
    if (track) trackDrawNodes = nodes;
    else terrainDrawNodes = nodes;
  } else {
    const draft = { ...level, events: [...level.events] };
    targets.forEach(({ point, eventIndex, spawnKey }, index) => {
      const updated = { ...point, ...points[index] };
      if (spawnKey) updateSpawnTemplateDraft(spawnKey, updated, draft);
      else draft.events[eventIndex] = updated;
    });
    level = validateDraft(draft);
    markChanged();
    populateEventForm();
  }
  renderBoard();
}

function relativeTimelineLayout(events, duration) {
  const entries = events.map((event, index) => {
    const lifetime = event.lifetime ?? null;
    const durationLabel = lifetime === null ? '∞' : String(lifetime);
    const idWidth = Math.max(24, String(index + 1).length * 9 + 8);
    const points = ['food', 'enemy', 'weapon'].includes(event.kind) ? pointReference([event], []) : null;
    const amount = event.kind === 'weapon' ? points?.weaponHits : points?.[event.kind];
    const pointLabel = amount === Infinity ? 'Unlimited (timed)' : String(amount ?? '');
    const pointWidth = pointLabel ? pointLabel.length * 6 + 6 : 0;
    const durationWidth = (durationLabel.length + 1) * 7 + 4;
    const minimumWidth = idWidth + 50 + Math.max(durationWidth, pointWidth);
    return { event, index, lifetime, durationLabel, idWidth, minimumWidth };
  }).sort((a, b) => a.event.time - b.event.time || a.index - b.index);
  const scale = entries.reduce((value, entry) => entry.lifetime === null
    ? value : Math.max(value, entry.minimumWidth / entry.lifetime), 20);
  const rowEnds = [];
  let width = duration * scale;
  for (const entry of entries) {
    entry.left = Math.min(entry.event.time, duration) * scale;
    entry.width = entry.lifetime === null ? entry.minimumWidth : entry.lifetime * scale;
    let row = rowEnds.findIndex(end => end + 12 <= entry.left);
    if (row === -1) { row = rowEnds.length; rowEnds.push(0); }
    entry.row = row;
    rowEnds[row] = entry.left + entry.width;
    width = Math.max(width, rowEnds[row]);
  }
  return { entries, scale, width: Math.max(width, 1), duration, rows: rowEnds.length };
}

function appendEventPoints(button, event) {
  if (!['food', 'enemy', 'weapon'].includes(event.kind)) return;
  const totals = pointReference([event], []);
  const amount = event.kind === 'weapon' ? totals.weaponHits : totals[event.kind];
  const label = { food: 'food points', enemy: 'enemy points', weapon: 'weapon strikes' }[event.kind];
  const badge = document.createElement('span');
  badge.className = 'event-points';
  const strikes = amount === Infinity ? 'Unlimited (timed)' : String(amount);
  badge.textContent = strikes;
  badge.setAttribute('aria-label', `${strikes} ${label}`);
  badge.title = `${strikes} ${label}`;
  button.append(badge);
}

function relativeTimelineButton(entry, onChoose) {
  const { event, index, durationLabel, idWidth } = entry;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.kind = event.kind;
  button.dataset.editable = String(!readOnly());
  button.setAttribute('aria-pressed', String(selectedEvents.has(index)));
  const name = event.kind === 'heart' ? 'Heart' : description(event);
  const lifetime = entry.lifetime === null ? 'no scheduled removal' : `${durationLabel} seconds`;
  const appearance = event.spawnPercent === undefined ? `${event.time}s`
    : `${event.spawnPercent}% crossed · ${Number.isFinite(event.time) ? `${Number(event.time.toFixed(3))}s` : 'not reached'}`;
  button.setAttribute('aria-label', `Event ${index + 1}: ${event.kind}, ${name}, at ${event.spawnPercent === undefined ? `${event.time} seconds` : appearance}, ${lifetime}`);
  button.title = `${name} · ${appearance} · ${lifetime}`;
  button.style.setProperty('--relative-icon-left', `${idWidth + 4}px`);
  const id = document.createElement('span');
  id.className = 'event-id'; id.textContent = String(index + 1);
  id.setAttribute('aria-hidden', 'true');
  const artwork = event.kind === 'food' ? document.createElement('span') : picture(`${event.kind}:${event.type}`, 'brick-spawn-item');
  if (event.kind === 'food') artwork.textContent = FOODS[event.type].icon;
  artwork.classList.add('relative-event-icon');
  artwork.setAttribute('aria-hidden', 'true');
  const badge = document.createElement('span');
  badge.className = 'relative-event-duration'; badge.textContent = `${durationLabel}s`;
  badge.setAttribute('aria-hidden', 'true');
  button.append(id, artwork, badge);
  if (!readOnly() && event.spawnPercent === undefined) {
    for (const edge of entry.lifetime === null ? ['start'] : ['start', 'end']) {
      const handle = document.createElement('span');
      handle.className = 'relative-event-handle'; handle.dataset.edge = edge;
      handle.setAttribute('aria-hidden', 'true');
      button.append(handle);
    }
  }
  appendEventPoints(button, event);
  button.addEventListener('click', onChoose);
  return button;
}

function renderRelativeAxis(axis, layout) {
  axis.replaceChildren();
  axis.style.width = `${layout.duration * layout.scale}px`;
  const rawStep = Math.max(80 / layout.scale, layout.duration / 150);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 5, 10].find(value => value * magnitude >= rawStep) * magnitude;
  const count = Math.floor(layout.duration / step);
  for (let i = 0; i <= count; i++) {
    const tick = document.createElement('span');
    tick.className = 'event-axis-tick';
    tick.style.left = `${i * step * layout.scale}px`;
    tick.textContent = `${Number((i * step).toPrecision(12))}s`;
    axis.append(tick);
  }
}

function eventTimelineButton(event, index, onChoose, spawnKey = null) {
  const button = document.createElement('button');
  button.type = 'button'; button.setAttribute('aria-pressed', String(spawnKey ? selectedBricks.has(spawnKey) : selectedEvents.has(index)));
  button.dataset.kind = event.kind;
  const id = document.createElement('span');
  id.className = 'event-id'; id.textContent = spawnKey ? 'B' : String(index + 1);
  id.setAttribute('aria-label', spawnKey ? `Spawning brick ${spawnKey}` : `Event ID ${index + 1}`);
  const time = document.createElement('span'); time.className = 'event-time'; time.textContent = spawnKey ? 'Spawn only'
    : event.spawnPercent === undefined ? `${event.time}s`
      : `${event.spawnPercent}% crossed${previewGame.eventAppearanceTime(event) > Number($('#timeline').max) ? ' · not reached within preview' : ''}`;
  const location = document.createElement('span'); location.className = 'event-location';
  location.textContent = `${event.random || event.previewRandom ? 'Random location' : `X ${(event.x * 100).toFixed(1)}% · Y ${(event.y * 100).toFixed(1)}%`}${event.randomCount ? ` · ${event.randomCount} independent placements` : ''}${event.group ? ` · ${event.group.count} in ${event.group.shape}${event.group.size === undefined ? '' : ` · ${event.group.size * 100}%`}${event.group.shape === 'line' ? ` · ${event.group.angle ?? 0} degrees` : ''}` : ''}${['food', 'item', 'weapon'].includes(event.kind) ? event.lifetime == null ? ' · until level ends' : ` · lasts ${event.lifetime}s` : event.kind === 'object' ? OBJECTS[event.type].obstruction ? ` · fixed, ${event.pattern ?? 'solid'}` : OBJECTS[event.type].soccer ? OBJECTS[event.type].fuse || OBJECTS[event.type].yarnHits ? ' · kickable' : ' · persistent, kickable' : ' · persistent' : ''}${spawnKey ? ` · spawning brick ${spawnKey}` : ''}`;
  const category = document.createElement('span'); category.className = 'event-category';
  category.textContent = event.kind;
  button.append(time, category);
  if (event.kind !== 'food') {
    const artwork = picture(`${event.kind}:${event.type}`, 'brick-spawn-item');
    artwork.classList.add('event-icon');
    artwork.setAttribute('aria-hidden', 'true');
    button.append(artwork);
  }
  button.append(event.kind === 'heart' ? 'Heart' : description(event), location);
  button.append(id);
  appendEventPoints(button, event);
  button.addEventListener('click', onChoose);
  return button;
}

function renderList() {
  const list = $('#event-list');
  const relative = $('#event-timeline-view').value === 'relative';
  const axis = $('#event-timeline-axis');
  const viewport = $('#event-timeline-viewport');
  const balanceSection = $('#weapon-balance-section');
  const foodSection = $('#food-points-section');
  viewport.dataset.view = relative ? 'relative' : 'compact';
  list.dataset.view = relative ? 'relative' : 'compact';
  balanceSection.hidden = !relative;
  foodSection.hidden = !relative;
  axis.hidden = !relative;
  $('#event-timeline-cursor').hidden = !relative;
  $('#event-timeline-plot').style.width = '';
  list.style.width = ''; list.style.height = '';
  list.replaceChildren();
  $('#event-count').textContent = plural(level.events.length, 'event');
  if (!level.events.length) {
    const li = document.createElement('li'); li.className = 'empty-state';
    li.textContent = 'No events yet. Place your first object on the board.'; list.append(li);
  }
  const events = level.events.map(event => event.spawnPercent === undefined ? event
    : { ...event, time: previewGame.eventAppearanceTime(event) });
  const duration = Number($('#timeline').max);
  const layout = relative ? relativeTimelineLayout(events, duration) : null;
  if (relative) {
    renderRelativeAxis(axis, layout);
    viewport.dataset.scale = layout.scale;
    $('#event-timeline-plot').style.width = `${layout.width}px`;
    const cursor = $('#event-timeline-cursor');
    cursor.style.left = `${Number($('#timeline').value) * layout.scale}px`;
    cursor.setAttribute('aria-valuemax', String(duration));
    list.style.width = `${layout.width}px`;
    if (layout.rows) list.style.height = `${layout.rows * 56 - 12}px`;
    renderWeaponBalanceChart(layout, previewGame);
    renderFoodPointsChart(layout, previewGame);
  }
  const entries = relative ? layout.entries : events.map((event, index) => ({ event, index })).sort((a, b) => a.event.time - b.event.time);
  entries.forEach(entry => {
    const { event, index } = entry;
    const li = document.createElement('li');
    li.dataset.eventIndex = index;
    li.dataset.eventTime = event.time;
    li.dataset.previewReached = String(event.time <= Number($('#timeline').value));
    if (relative) {
      li.style.left = `${entry.left}px`; li.style.top = `${entry.row * 56}px`; li.style.width = `${entry.width}px`;
    }
    const onChoose = click => {
      if (relative) timelineDetailIndex = index;
      choose('event', index, isAdditive(click));
    };
    const button = relative ? relativeTimelineButton(entry, onChoose) : eventTimelineButton(event, index, onChoose);
    if (relative) button.addEventListener('pointerdown', event => startTimelineGesture(event, entry, layout.scale));
    li.append(button); list.append(li);
  });
  renderTimelineDetails();
}

function renderTimelineDetails() {
  const panel = $('#relative-event-details');
  if (!selectedEvents.has(timelineDetailIndex)) {
    timelineDetailIndex = [...selectedEvents].at(-1) ?? null;
  }
  const visible = $('#event-timeline-view').value === 'relative'
    && timelineDetailIndex !== null && selectedEvents.has(timelineDetailIndex) && level.events[timelineDetailIndex];
  panel.hidden = !visible;
  if (!visible) return;
  const index = timelineDetailIndex, li = document.createElement('li');
  li.append(eventTimelineButton(level.events[index], index, click => choose('event', index, isAdditive(click))));
  $('#relative-event-details-list').replaceChildren(li);
}

function timelineDragDelta(origins, mode, delta, duration, anchorIndex, step) {
  let min = -Infinity, max = Infinity;
  for (const event of origins.values()) {
    if (mode !== 'end') {
      min = Math.max(min, -event.time);
      max = Math.min(max, duration - event.time);
    }
    if (event.lifetime != null) {
      if (mode === 'start') {
        min = Math.max(min, event.lifetime - 3600);
        max = Math.min(max, event.lifetime - .1);
      } else if (mode === 'end') {
        min = Math.max(min, .1 - event.lifetime);
        max = Math.min(max, 3600 - event.lifetime);
      }
    }
  }
  if (step) {
    const anchor = origins.get(anchorIndex);
    const time = anchor.time + (mode === 'end' ? anchor.lifetime : 0);
    const first = Math.ceil((time + min) / step - 1e-10);
    const last = Math.floor((time + max) / step + 1e-10);
    if (first > last) return 0;
    const tick = Math.max(first, Math.min(last, Math.round((time + delta) / step)));
    return Number((tick * step - time).toPrecision(12)) || 0;
  }
  return Math.max(min, Math.min(max, Math.round(delta * 1000) / 1000)) || 0;
}

function timelineDragEvents(events, origins, mode, delta) {
  return events.map((event, index) => {
    const origin = origins.get(index);
    if (!origin || (mode === 'end' && origin.lifetime == null)) return event;
    const result = { ...origin };
    if (mode !== 'end') result.time = Number((origin.time + delta).toPrecision(12));
    if (origin.lifetime != null && mode !== 'move') {
      result.lifetime = Number((origin.lifetime + (mode === 'start' ? -delta : delta)).toPrecision(12));
    }
    return result;
  });
}

function startTimelineGesture(event, entry, scale) {
  if (readOnly() || event.button !== 0 || timelineGesture || trackObjectAction || obstructionTool) return;
  const index = entry.index;
  const selected = selectedEvents.has(index) ? [...selectedEvents]
    : isAdditive(event) ? [...selectedEvents, index] : [index];
  if (selected.some(i => level.events[i].spawnPercent !== undefined)) return;
  const edge = event.target.closest('.relative-event-handle')?.dataset.edge;
  const mode = edge ?? 'move';
  const origins = new Map(selected.map(i => [i, { ...level.events[i] }]));
  timelineGesture = { index, selected, origins, mode, scale, pointerId: event.pointerId,
    startX: event.clientX, scrollLeft: $('#event-timeline-viewport').scrollLeft, moved: false, delta: 0,
    button: event.currentTarget };
  event.currentTarget.setPointerCapture(event.pointerId);
}

function moveTimelineGesture(event) {
  if (!timelineGesture || event.pointerId !== timelineGesture.pointerId) return;
  const current = timelineGesture, viewport = $('#event-timeline-viewport');
  const distance = event.clientX - current.startX + viewport.scrollLeft - current.scrollLeft;
  if (!current.moved && Math.abs(distance) < 5) return;
  current.moved = true;
  current.delta = timelineDragDelta(current.origins, current.mode, distance / current.scale, Number($('#timeline').max),
    current.index, Number($('#timeline-discretization').value));
  const draft = timelineDragEvents(level.events, current.origins, current.mode, current.delta);
  for (const li of $('#event-list').querySelectorAll('[data-event-index]')) {
    const index = Number(li.dataset.eventIndex), origin = current.origins.get(index);
    if (!origin) continue;
    const changed = draft[index];
    li.style.left = `${changed.time * current.scale}px`;
    if (changed.lifetime != null) li.style.width = `${changed.lifetime * current.scale}px`;
    li.dataset.previewReached = String(changed.time <= Number($('#timeline').value));
    li.querySelector('.relative-event-duration').textContent = changed.lifetime == null ? '∞' : String(changed.lifetime);
  }
}

function finishTimelineGesture(event, cancelled = false) {
  if (!timelineGesture || event.pointerId !== timelineGesture.pointerId) return;
  const current = timelineGesture;
  timelineGesture = null;
  if (current.button.hasPointerCapture(event.pointerId)) current.button.releasePointerCapture(event.pointerId);
  if (!current.moved) return;
  if (cancelled) { renderList(); return; }
  attempt(() => {
    if (current.delta) {
      level = validateDraft({ ...level, events: timelineDragEvents(level.events, current.origins, current.mode, current.delta) });
      markChanged();
    }
    timelineDetailIndex = current.index;
    setSelection(current.selected, []);
    message(current.delta ? `Updated timing for ${plural(current.selected.filter(index => current.mode !== 'end' || current.origins.get(index).lifetime != null).length, 'event')}.`
      : 'Event timing is at its allowed limit.');
  }, () => render());
}

function overlappingMarkers(x, y) {
  const found = new Map();
  for (const marker of $('#markers').querySelectorAll('.marker')) {
    if (marker.hidden) continue;
    const rect = marker.getBoundingClientRect();
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom
      || (marker.obstructionHitTest && !marker.obstructionHitTest(x, y))) continue;
    const spawnKey = marker.dataset.spawnKey;
    const index = spawnKey ? null : Number(marker.dataset.index);
    const key = spawnKey ? `brick:${spawnKey}` : `event:${index}`;
    if (!found.has(key)) found.set(key, { index, spawnKey });
  }
  return [...found.values()];
}

function pickOverlappingMarker(input, marker = null, additive = isAdditive(input), previousSelection = null) {
  const rect = marker?.getBoundingClientRect();
  const x = input.detail === 0 && rect ? (rect.left + rect.right) / 2 : input.clientX;
  const y = input.detail === 0 && rect ? (rect.top + rect.bottom) / 2 : input.clientY;
  const candidates = overlappingMarkers(x, y);
  if (candidates.length < 2) return false;
  if (previousSelection) setSelection(previousSelection.events, previousSelection.bricks);
  const dialog = $('#overlap-picker'), list = $('#overlap-events');
  list.replaceChildren(...candidates.map(({ index, spawnKey }) => {
    const event = spawnKey ? spawnTemplate(spawnKey).event : level.events[index];
    const li = document.createElement('li');
    li.append(eventTimelineButton(event, index, () => {
      dialog.close();
      if (spawnKey) { choose('brick', spawnKey, additive); focusSpawnTemplate(spawnKey); }
      else { choose('event', index, additive); focusMarker(index); }
    }, spawnKey));
    return li;
  }));
  dialog.showModal();
  return true;
}
$('#overlap-close').addEventListener('click', () => $('#overlap-picker').close());

function renderBrickInspector(bricks) {
  const regions = brickEditRegions(previewGame.bricks);
  const displayedRegions = brickRegions(previewGame.bricks, previewGame.width, previewGame.height);
  const chosen = bricks.filter(brick => brick.absorbedBy === null && selectedBricks.has(regionKey(regions.get(brick.id))));
  $('#combine-bricks').disabled = chosen.length < 2 || (chosen.some(brick => immutableBrick(brick.kind)) && common(chosen.map(brick => brick.kind)) === MIXED);
  $('#split-bricks').disabled = !chosen.some(brick => (level.brickGroups ?? []).some(group => group.owner === brick.id));
  $('#combine-owner-panel').hidden = chosen.length < 2;
  if (!chosen.some(brick => brick.id === combineOwner)) combineOwner = chosen[0]?.id ?? null;
  $('#combine-owner-options').replaceChildren(...chosen.map(brick => {
    const button = choiceButton(brick.kind, `Brick ${brick.id + 1} · ${brick.kind}`, 'brick-kind', () => {
      combineOwner = brick.id; renderBrickInspector(previewGame.bricks);
    });
    button.setAttribute('aria-pressed', String(combineOwner === brick.id));
    button.title = `Brick ${brick.id + 1}: ${brick.kind}${specialLabel(brick)}`;
    return button;
  }));
  const inert = chosen.some(brick => immutableBrick(brick.kind));
  const spawns = chosen.map(brick => brick.spawner).filter(Boolean);
  $('#brick-spawn-position').disabled = inert || !spawns.length;
  const fixed = spawns.filter(spawn => spawn.x !== undefined);
  $('#brick-spawn-fixed').checked = !!spawns.length && fixed.length === spawns.length;
  $('#brick-spawn-fixed').indeterminate = !!fixed.length && fixed.length !== spawns.length;
  const regionCount = spawns.filter(spawn => spawn.region).length;
  $('#brick-spawn-region').checked = !!regionCount && regionCount === spawns.length;
  $('#brick-spawn-region').indeterminate = !!regionCount && regionCount !== spawns.length;
  for (const field of ['x', 'y']) {
    const input = $(`#brick-spawn-${field}`);
    const value = common(fixed.map(spawn => spawn[field]));
    input.value = fixed.length ? value === MIXED ? '' : value * 100 : 50;
    input.placeholder = fixed.length && value === MIXED ? 'Mixed' : '';
    input.disabled = inert || !fixed.length;
  }
  $('#connect-spawn').disabled = inert || chosen.length !== 1 || !spawns.length;
  if (!chosen.some(brick => regionKey(regions.get(brick.id)) === connectingSpawn)) connectingSpawn = null;
  $('#connect-spawn').setAttribute('aria-pressed', String(connectingSpawn !== null));
  $('#connect-spawn').textContent = connectingSpawn === null ? 'Connect placed object' : 'Cancel connection';
  for (const [selector, enabled, values, fallback] of [
    ['#brick-portal-color', chosen.some(brick => brick.portal), chosen.map(brick => brick.portal).filter(Boolean), 'red'],
    ['#brick-toggle-clicks', chosen.some(brick => brick.toggle), chosen.map(brick => brick.toggle).filter(Boolean).map(String), '1'],
    ['#brick-spawn-item', chosen.some(brick => brick.spawner), chosen.filter(brick => brick.spawner).map(brick => `${brick.spawner.kind}:${brick.spawner.type}`), 'food:S'],
    ['#brick-spawn-initial-state', spawns.length > 0, spawns.map(spawn => spawn.initiallyActive === false ? 'inactive' : 'active'), 'active'],
  ]) {
    const input = $(selector);
    input.querySelector('option[value=""]')?.remove();
    input.disabled = inert || !enabled;
    const value = values.length ? common(values) : fallback;
    if (value === MIXED) mixedOption(input); else input.value = value;
  }
  $('#brick-spawn-initial-state').parentElement.hidden = $('#brick-spawn-initial-state').disabled;
  const lifetimes = chosen.filter(brick => ['food', 'item', 'weapon'].includes(brick.spawner?.kind)).map(brick => brick.spawner.lifetime ?? '');
  $('#brick-spawn-lifetime').disabled = inert || !lifetimes.length;
  $('#brick-spawn-lifetime').value = lifetimes.length && common(lifetimes) === MIXED ? '' : lifetimes[0] ?? '';
  $('#brick-spawn-lifetime').placeholder = lifetimes.length && common(lifetimes) === MIXED && lifetimes.some(value => value !== '') ? 'Mixed' : 'Until level ends';
  const shields = chosen.filter(brick => brick.spawner?.kind === 'enemy').map(brick => brick.spawner.shield ?? 'none');
  $('#brick-spawn-shield').querySelector('option[value=""]')?.remove();
  $('#brick-spawn-shield').disabled = inert || !shields.length;
  if (shields.length && common(shields) === MIXED) mixedOption($('#brick-spawn-shield'));
  else $('#brick-spawn-shield').value = shields[0] ?? 'none';
  const directions = chosen.filter(brick => brick.spawner?.kind === 'enemy' && brick.spawner.type === 'robo-crab')
    .map(brick => brick.spawner.crabDirection ?? 'random');
  $('#brick-spawn-crab-direction').querySelector('option[value=""]')?.remove();
  $('#brick-spawn-crab-direction').disabled = inert || !directions.length;
  if (directions.length && common(directions) === MIXED) mixedOption($('#brick-spawn-crab-direction'));
  else $('#brick-spawn-crab-direction').value = directions[0] ?? 'random';
  const contents = chosen.map(brick => brick.spawner)
    .filter(spawn => spawn?.kind === 'object' && OBJECTS[spawn.type]?.holdsItem).map(spawn => spawn.containsItem);
  $('#brick-spawn-contains-label').hidden = inert || !contents.length;
  $('#brick-spawn-contains-item').disabled = inert || !contents.length;
  $('#brick-spawn-contains-item').querySelector('option[value=""]')?.remove();
  if (contents.length && common(contents) === MIXED) mixedOption($('#brick-spawn-contains-item'));
  else if (contents.length) $('#brick-spawn-contains-item').value = contents[0];
  const obstructions = chosen.map(brick => brick.spawner).filter(spawn => spawn?.kind === 'object' && OBJECTS[spawn.type]?.obstruction);
  $('#brick-spawn-obstruction').hidden = inert || !obstructions.length;
  $('#brick-spawn-obstruction').disabled = inert || !obstructions.length;
  if (obstructions.length) populateObstructionFields('brick-spawn', obstructions);
  const turrets = chosen.map(brick => brick.turret).filter(Boolean);
  $('#brick-turret-type').disabled = inert || !turrets.length;
  $('#brick-turret-type').value = turrets.length && common(turrets) === MIXED ? '' : turrets[0] ?? 'laser';
  if ($('#brick-turret-type').parentElement) $('#brick-turret-type').parentElement.hidden = !turrets.length || inert;
  const hazards = chosen.map(brick => brick.hazard).filter(Boolean);
  for (const [selector, values, fallback] of [
    ['#brick-hazard-type', hazards.map(hazard => hazard.type), 'laser'],
    ['#brick-hazard-power', hazards.map(hazard => hazard.power ?? 'none'), 'none'],
  ]) {
    const input = $(selector);
    input.querySelector('option[value=""]')?.remove();
    input.disabled = inert || !hazards.length;
    if (values.length && common(values) === MIXED) mixedOption(input);
    else input.value = values[0] ?? fallback;
    input.parentElement.hidden = inert || !hazards.length;
  }
  const intervals = hazards.filter(hazard => globalThis.KoshiGame.HAZARDS[hazard.type].interval)
    .map(hazard => hazard.interval ?? globalThis.KoshiGame.HAZARDS[hazard.type].interval);
  $('#brick-hazard-interval').disabled = inert || !intervals.length;
  $('#brick-hazard-interval').value = intervals.length && common(intervals) === MIXED ? '' : intervals[0] ?? 10;
  $('#brick-hazard-interval').placeholder = intervals.length && common(intervals) === MIXED ? 'Mixed' : '';
  $('#brick-hazard-interval').parentElement.hidden = inert || !intervals.length;
  const obstructors = hazards.filter(hazard => globalThis.KoshiGame.HAZARDS[hazard.type].appearance);
  $('#brick-hazard-obstruction').hidden = inert || !obstructors.length;
  $('#brick-hazard-obstruction').disabled = inert || !obstructors.length;
  for (const [field, fallback] of [['color', '#718596'], ['pattern', 'solid'], ['patternColor', '#dbe6ed']]) {
    if (!obstructors.length) break;
    const input = $(`#brick-hazard-${field}`), value = common(obstructors.map(hazard => hazard[field] ?? fallback));
    input.title = value === MIXED ? 'Mixed: changing this field applies it to every selected Obstructor Gun.' : '';
    if (field === 'pattern') {
      input.querySelector('option[value=""]')?.remove();
      if (value === MIXED) { mixedOption(input); continue; }
    }
    input.value = value === MIXED ? fallback : value;
  }
  $('#brick-kind').querySelector('option[value=""]')?.remove();
  $('#brick-slime-color').querySelector('option[value=""]')?.remove();
  $('#brick-slime-color').disabled = inert || !chosen.some(brick => brick.slimed);
  $('#brick-goal-team').querySelector('option[value=""]')?.remove();
  $('#brick-goal-team').disabled = !chosen.length || chosen.some(brick => brick.kind !== 'goal');
  if (chosen.length) {
    const team = common(chosen.map(brick => brick.goalTeam ?? 'none'));
    if (team === MIXED) mixedOption($('#brick-goal-team')); else $('#brick-goal-team').value = team;
  }
  $('#brick-conveyor-direction').querySelector('option[value=""]')?.remove();
  $('#brick-conveyor-direction').disabled = inert || !chosen.some(brick => brick.conveyor);
  if (chosen.length) {
    const direction = common(chosen.map(brick => brick.conveyorDirection ?? 'clockwise'));
    if (direction === MIXED) mixedOption($('#brick-conveyor-direction')); else $('#brick-conveyor-direction').value = direction;
  }
  if (chosen.length) {
    const color = common(chosen.map(brick => brick.slimeColor ?? 'green'));
    if (color === MIXED) mixedOption($('#brick-slime-color')); else $('#brick-slime-color').value = color;
  }
  if (!chosen.length) {
    for (const selector of ['#brick-kind', '#brick-crumbler', '#brick-uses', '#brick-warped', '#brick-slimed', '#brick-springs', '#brick-spikes', '#brick-conveyor', '#brick-portal', '#brick-spawner', '#brick-boost', '#brick-barrier', '#brick-turret', '#brick-turret-type', '#brick-toggle', '#brick-power', '#brick-hazard']) $(selector).disabled = true;
    for (const selector of ['#brick-crumbler', '#brick-warped', '#brick-slimed', '#brick-springs', '#brick-spikes', '#brick-conveyor', '#brick-portal', '#brick-spawner', '#brick-boost', '#brick-barrier', '#brick-turret', '#brick-toggle', '#brick-power']) $(selector).indeterminate = false;
    $('#brick-selection').textContent = '';
    return;
  }
  const kind = common(chosen.map(brick => brick.kind));
  $('#brick-kind').disabled = false;
  if (kind === MIXED) mixedOption($('#brick-kind')); else $('#brick-kind').value = kind;
  const flag = (box, input, values, fallback) => {
    const on = values.filter(Boolean), value = on.length ? common(on) : fallback;
    $(box).disabled = inert;
    $(box).checked = on.length === values.length;
    $(box).indeterminate = on.length > 0 && on.length < values.length;
    $(input).disabled = inert || !on.length;
    $(input).value = value === MIXED ? '' : value;
    $(input).placeholder = value === MIXED ? 'Mixed' : '';
  };
  flag('#brick-crumbler', '#brick-uses', chosen.map(brick => brick.crumbler), 5);
  for (const attribute of ['warped', ...CONTACT_SURFACES, 'toggle', 'power']) {
    const box = $(`#brick-${attribute}`), count = chosen.filter(brick => brick[attribute]).length;
    box.disabled = inert;
    box.checked = count === chosen.length;
    box.indeterminate = count > 0 && count < chosen.length;
  }
  if (chosen.length === 1) {
    const [brick] = chosen;
    $('#brick-selection').textContent = `${displayedRegions.get(brick.id).edge} edge · brick ${brick.id + 1} · ${brick.kind} (${immutableBrick(brick.kind) ? 'solid, cannot activate' : `${COOLDOWNS[brick.kind]}s`})`;
  } else {
    const edges = [...new Set(chosen.map(brick => displayedRegions.get(brick.id).edge))].join(', ');
    $('#brick-selection').textContent = `${chosen.length} bricks selected · ${edges} · ${kind === MIXED ? 'mixed types' : `all ${kind} (${immutableBrick(kind) ? 'solid, cannot activate' : `${COOLDOWNS[kind]}s`})`}`;
  }
}

function renderBoard() {
  const portrait = $('#orientation').value === 'portrait';
  board.dataset.orientation = portrait ? 'portrait' : 'landscape';
  board.dataset.fullGrid = String($('#full-grid').checked);
  $('#editor-board-scroll').dataset.orientation = board.dataset.orientation;
  const border = 2 * board.clientLeft;
  const availableWidth = $('#editor-board-scroll').clientWidth - border;
  const screenWidth = portrait ? Math.min(availableWidth, 340 - border) : availableWidth;
  const screenHeight = screenWidth * (portrait ? 8 / 5 : 5 / 8);
  syncTool();
  previewGame = new Game(Math.random, { portrait, scale: portrait ? screenWidth / 600 : 1,
    ...(readOnly() ? { level: campaignIndex } : { customLevel: level }), editorPreview: true });
  renderPointReference(level.events, previewGame.bricks);
  renderTimeReference(level.events, previewGame.bricks);
  board.style.width = `${screenWidth * previewGame.width / previewGame.viewportWidth}px`;
  board.style.height = `${screenHeight * previewGame.height / previewGame.viewportHeight}px`;
  board.style.aspectRatio = 'auto';
  const issues = portalPairIssues(previewGame.bricks);
  $('#portal-warning').hidden = !issues.length;
  $('#portal-warning').textContent = issues.length ? `Unfinished portals: ${issues.join(' ')} You can keep editing; fix these before printing JSON or playtesting.` : '';
  $('#playtest').setAttribute('aria-disabled', String(Boolean(issues.length)));
  const bricks = $('#editor-bricks');
  const regions = brickEditRegions(previewGame.bricks);
  const displayedRegions = brickRegions(previewGame.bricks, previewGame.width, previewGame.height);
  const parts = previewGame.brickParts();
  bricks.replaceChildren(...previewGame.bricks.filter(brick => brick.absorbedBy === null).map(brick => {
    const members = parts.filter(part => part.id === brick.id);
    const merged = members.length > 1;
    const shape = brickShape(members, Boolean(brick.crumbler));
    const body = brick.spikes ? brickSpikes(members, previewGame.width, previewGame.height, Boolean(brick.crumbler)).body : shape;
    const element = document.createElement('button');
    const key = regionKey(regions.get(brick.id));
    const displayedEdge = displayedRegions.get(brick.id).edge;
    element.type = 'button';
    element.className = 'editor-brick';
    element.classList.toggle('crumbler', Boolean(brick.crumbler));
    element.classList.toggle('warped', Boolean(brick.warped));
    element.classList.toggle('slimed', Boolean(brick.slimed));
    element.classList.toggle('springs', Boolean(brick.springs));
    element.dataset.id = brick.id;
    element.dataset.region = key;
    element.setAttribute('aria-label', `${displayedEdge} brick ${brick.id + 1}: ${brick.kind}${brick.kind === 'goal' && brick.goalTeam ? `, team ${brick.goalTeam === 'koshi' ? 'Koshi' : 'Enemy'}` : ''}, ${immutableBrick(brick.kind) ? 'solid, cannot activate' : `${COOLDOWNS[brick.kind]} second cooldown`}${brick.crumbler ? `, Crumbler ${brick.crumbler} selections` : ''}${brick.warped ? ', Warped: grows permanently on selection' : ''}${brick.slimed ? `, ${brick.slimeColor ?? 'green'} slime: sticks for ${SLIMES[brick.slimeColor ?? 'green'].duration} seconds` : ''}${brick.springs ? ', Springs: reflects Koshi' : ''}${brick.spikes ? ', Spikes: loses one heart on contact' : ''}${brick.conveyor ? `, Conveyor: carries Koshi ${brick.conveyorDirection ?? 'clockwise'}` : ''}`);
    element.setAttribute('aria-pressed', String(selectedBricks.has(key)));
    element.setAttribute('aria-label', element.getAttribute('aria-label') + specialLabel(brick));
    // Pointer clicks are handled by the board gesture; detail 0 means keyboard activation.
    element.addEventListener('click', event => {
      event.stopPropagation();
      if (event.detail !== 0) return;
      choose('brick', key, isAdditive(event));
      focusBrick(key);
    });
    element.style.cssText = `left:${shape.x / previewGame.width * 100}%;top:${shape.y / previewGame.height * 100}%;width:${shape.w / previewGame.width * 100}%;height:${shape.h / previewGame.height * 100}%;--brick-color:${{ normal: '#83bca1', slow: '#7eacdb', fast: '#df8c81', cinder: '#969b99', goal: '#f1f3f2' }[brick.kind]};background-color:var(--brick-fill, var(--brick-color))`;
    if (brick.crumbler || merged) element.style.clipPath = shape.roundedClipPath;
    if (merged) element.classList.add('editor-brick-merged');
    if (brick.spikes) element.style.clipPath = body.roundedClipPath;
    const special = decorateBrick(element, brick, members, previewGame.width, previewGame.height,
      brick.turret || brick.portal || brick.hazard ? previewGame.groupSource(brick) : null,
      brick.portal ? previewGame.portalExit(brick, parts) : null, previewGame.perimeter);
    if (brick.slimed || brick.springs || brick.spikes || merged) {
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
      element.append(svg);
      if (brick.springs) {
        const spring = svg.cloneNode(false);
        spring.setAttribute('class', 'brick-spring');
        const platform = path.cloneNode();
        platform.setAttribute('class', 'spring-platform');
        const geometry = brickSpring(members, previewGame.width, previewGame.height);
        platform.setAttribute('d', geometry.platform);
        spring.append(platform);
        for (const detail of ['grain', 'highlight']) {
          const texture = path.cloneNode();
          texture.setAttribute('class', `spring-${detail}`);
          texture.setAttribute('d', geometry[detail]);
          spring.append(texture);
        }
        element.append(spring);
      }
      if (brick.slimed) {
        const slime = svg.cloneNode(false);
        slime.setAttribute('class', 'brick-slime');
        slime.style.setProperty('--slime-color', SLIMES[brick.slimeColor ?? 'green'].color);
        const icing = path.cloneNode();
        icing.setAttribute('d', brickSlime(members, previewGame.width, previewGame.height));
        slime.append(icing);
        element.append(slime);
      }
    }
    const spring = element.querySelector('.brick-spring');
    if (spring) {
      spring.style.cssText = `left:${shape.x / previewGame.width * 100}%;top:${shape.y / previewGame.height * 100}%;width:${shape.w / previewGame.width * 100}%;height:${shape.h / previewGame.height * 100}%;`;
      const fragment = document.createDocumentFragment();
      fragment.append(element, spring);
      exposeBrickInfo(special, fragment, brick, previewGame.width, previewGame.height);
      return fragment;
    }
    if (brick.spikes) {
      const ns = 'http://www.w3.org/2000/svg';
      const spikes = document.createElementNS(ns, 'svg');
      spikes.setAttribute('class', 'brick-spikes');
      spikes.setAttribute('viewBox', '0 0 1 1');
      spikes.setAttribute('preserveAspectRatio', 'none');
      spikes.setAttribute('aria-hidden', 'true');
      spikes.style.cssText = `left:${shape.x / previewGame.width * 100}%;top:${shape.y / previewGame.height * 100}%;width:${shape.w / previewGame.width * 100}%;height:${shape.h / previewGame.height * 100}%;`;
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', brickSpikes(members, previewGame.width, previewGame.height).path);
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      spikes.append(path);
      const fragment = document.createDocumentFragment();
      fragment.append(element, spikes);
      exposeBrickInfo(special, fragment, brick, previewGame.width, previewGame.height);
      return fragment;
    }
    if (brick.conveyor) {
      const ns = 'http://www.w3.org/2000/svg';
      const conveyor = document.createElementNS(ns, 'svg');
      conveyor.setAttribute('class', 'brick-conveyor');
      conveyor.setAttribute('viewBox', '0 0 1 1');
      conveyor.setAttribute('preserveAspectRatio', 'none');
      conveyor.setAttribute('aria-hidden', 'true');
      conveyor.style.cssText = `left:${shape.x / previewGame.width * 100}%;top:${shape.y / previewGame.height * 100}%;width:${shape.w / previewGame.width * 100}%;height:${shape.h / previewGame.height * 100}%;`;
      const geometry = brickConveyor(members, previewGame.width, previewGame.height, 0, brick.conveyorDirection);
      for (const detail of ['belt', 'teeth', 'arrows']) {
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('class', `conveyor-${detail}`);
        path.setAttribute('d', geometry[detail]);
        path.setAttribute('vector-effect', 'non-scaling-stroke');
        conveyor.append(path);
      }
      const fragment = document.createDocumentFragment();
      fragment.append(element, conveyor);
      exposeBrickInfo(special, fragment, brick, previewGame.width, previewGame.height);
      return fragment;
    }
    if (special.cloud || special.info) {
      const fragment = document.createDocumentFragment();
      fragment.append(element);
      exposePortalCloud(special, fragment);
      exposeBrickInfo(special, fragment, brick, previewGame.width, previewGame.height);
      return fragment;
    }
    return element;
  }));
  renderBrickInspector(previewGame.bricks);
  syncPalettes();
  const b = previewGame.bounds();
  renderKoshiStart();
  $('#playable-area').style.cssText = `left:${b.left / previewGame.width * 100}%;top:${b.top / previewGame.height * 100}%;width:${(b.right - b.left) / previewGame.width * 100}%;height:${(b.bottom - b.top) / previewGame.height * 100}%`;
  renderPlacementGuides();
  const alignmentGuides = $('#alignment-guides');
  alignmentGuides.setAttribute('viewBox', `0 0 ${previewGame.width} ${previewGame.height}`);
  alignmentGuides.replaceChildren();
  const movingPoints = gesture?.type === 'marker' && gesture.moved
    ? selectedList().flatMap(index => previewGame.customEventPoints(level.events[index], { preview: true })) : [];
  if ($('#full-grid').checked && movingPoints.length) {
    const coordinates = new Set();
    const addGuide = (axis, coordinate) => {
      const key = `${axis}:${coordinate.toFixed(2)}`;
      if (coordinates.has(key)) return;
      coordinates.add(key);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      if (axis === 'vertical') {
        line.setAttribute('x1', coordinate); line.setAttribute('x2', coordinate);
        line.setAttribute('y1', b.top); line.setAttribute('y2', b.bottom);
      } else {
        line.setAttribute('x1', b.left); line.setAttribute('x2', b.right);
        line.setAttribute('y1', coordinate); line.setAttribute('y2', coordinate);
      }
      alignmentGuides.append(line);
    };
    for (const point of movingPoints) {
      addGuide('vertical', point.x);
      addGuide('horizontal', point.y);
    }
  }
  const summary = [selectedBricks.size && plural(selectedBricks.size, 'brick'), selectedEvents.size && plural(selectedEvents.size, 'event')].filter(Boolean);
  $('#selection-summary').textContent = summary.length ? `${summary.join(' + ')} selected` : 'Nothing selected';
  $('#clear-selection').disabled = !summary.length;
  const markers = $('#markers'); markers.replaceChildren();
  renderCatTracks();
  const templates = spawnTemplates();
  renderSpawnLinks(templates);
  renderSpawnRegions();
  [...level.events.map((event, index) => ({ event: event.spawnPercent === undefined ? event
    : { ...event, time: previewGame.eventAppearanceTime(event) }, index })), ...templates]
    .filter(({ event }) => $('#show-random').checked || !(event.random || event.previewRandom))
    .flatMap(entry => previewGame.customEventPoints(entry.event.previewRandom
      ? { ...entry.event, random: true } : entry.event, { preview: true }).map(point => ({ ...entry, point })))
    .forEach(({ event, index, spawnKey, point }) => {
    const marker = document.createElement('button');
    marker.className = spawnKey ? 'marker spawn-template' : 'marker';
    marker.type = 'button'; marker.dataset.kind = event.kind;
    if (spawnKey) marker.dataset.spawnKey = spawnKey;
    else {
      marker.dataset.index = index;
      marker.dataset.previewStart = event.time;
      if (event.lifetime != null) marker.dataset.previewEnd = event.time + event.lifetime;
    }
    marker.style.left = `${point.x / previewGame.width * 100}%`; marker.style.top = `${point.y / previewGame.height * 100}%`;
    marker.style.color = event.kind === 'weapon' ? WEAPONS[event.type].color : '';
    if (event.shield) marker.style.boxShadow = `0 0 0 3px ${SHIELDS[event.shield].color}`;
    const selected = spawnKey ? selectedBricks.has(spawnKey) : selectedEvents.has(index);
    marker.classList.toggle('track-linked-highlight',
      !spawnKey && activeCategory === 'tracks' && Boolean(selectedTrackId) && event.track === selectedTrackId);
    if (!selected && movingPoints.length) {
      const axes = alignmentAxes(point, movingPoints, 3 * previewGame.width / board.clientWidth,
        3 * previewGame.height / board.clientHeight);
      marker.classList.toggle('alignment-highlight', axes.vertical || axes.horizontal);
    }
    const appearance = event.spawnPercent === undefined ? `${event.time}s` : `${event.spawnPercent}% crossed`;
    marker.setAttribute('aria-label', spawnKey ? `Spawn template: ${event.kind === 'heart' ? 'Heart' : description(event)}` : `Event ${index + 1}: ${description(event)} at ${appearance}`);
    marker.setAttribute('aria-pressed', String(selected));
    const label = document.createElement('small'); label.textContent = spawnKey ? 'Spawn only' : `${appearance}${event.random || event.previewRandom ? ' · random' : ''}`;
    if (event.kind === 'object' && OBJECTS[event.type].bumper) {
      const bumper = previewGame.createBumper(point, event.type);
      const frameSize = bumper.radius * 2 + 4;
      marker.classList.add('bumper-marker');
      marker.style.width = `${frameSize / previewGame.width * 100}%`;
      marker.style.height = `${frameSize / previewGame.height * 100}%`;
      const image = document.createElement('canvas');
      image.width = frameSize; image.height = frameSize;
      image.setAttribute('aria-hidden', 'true');
      drawBumper(image.getContext('2d'), { ...bumper, x: frameSize / 2, y: frameSize / 2 });
      marker.append(image, label);
    } else if (event.kind === 'object' && OBJECTS[event.type].soccer) {
      const ball = previewGame.createSoccerBall(point, event.type, event.containsItem);
      const frameSize = Math.ceil(ball.radius * (OBJECTS[event.type].spikeBall ? 2.36 : 2)) + 4;
      marker.classList.add('soccer-marker');
      marker.style.width = `${frameSize / previewGame.width * 100}%`;
      marker.style.height = `${frameSize / previewGame.height * 100}%`;
      const image = document.createElement('canvas');
      image.width = frameSize; image.height = frameSize;
      image.setAttribute('aria-hidden', 'true');
      drawSoccerBall(image.getContext('2d'), { ...ball, x: frameSize / 2, y: frameSize / 2 });
      marker.append(image, label);
    } else if (event.kind === 'object' && OBJECTS[event.type].catCircle) {
      const diameter = OBJECTS[event.type].radius * 2;
      const frameSize = diameter + 12;
      marker.classList.add('cat-circle-marker');
      marker.style.width = `${frameSize / previewGame.width * 100}%`;
      marker.style.height = `${frameSize / previewGame.height * 100}%`;
      const image = document.createElement('canvas');
      image.width = frameSize; image.height = frameSize;
      image.setAttribute('aria-hidden', 'true');
      drawCatCircle(image.getContext('2d'), { x: frameSize / 2, y: frameSize / 2, radius: OBJECTS[event.type].radius });
      marker.append(image, label);
    } else if (event.kind === 'object' && event.type === 'item-case') {
      const frameSize = OBJECTS[event.type].radius * 2 + 6;
      marker.classList.add('item-case-marker');
      marker.style.width = `${frameSize / previewGame.width * 100}%`;
      marker.style.height = `${frameSize / previewGame.height * 100}%`;
      const image = document.createElement('canvas');
      image.width = frameSize; image.height = frameSize;
      image.setAttribute('aria-hidden', 'true');
      drawItemCase(image.getContext('2d'), { ...event, x: frameSize / 2, y: frameSize / 2 });
      marker.append(image, label);
    } else if (event.kind === 'object' && OBJECTS[event.type].obstruction) {
      const appearance = previewGame.campaignEventAppearance(event);
      const { width, height } = obstructionGeometry(appearance);
      const angle = (appearance.rotation ?? 0) * Math.PI / 180;
      const padding = event.spiked ? 32 : 4;
      const frameWidth = Math.max(Math.abs(Math.cos(angle)) * width + Math.abs(Math.sin(angle)) * height + padding,
        event.destructible || event.keydoor || event.scoreTrigger ? 40 : 0);
      const frameHeight = Math.max(Math.abs(Math.sin(angle)) * width + Math.abs(Math.cos(angle)) * height + padding,
        event.scoreTrigger ? 42 : event.keydoor ? 40 : event.destructible ? 30 : 0);
      marker.classList.add('obstruction-marker');
      marker.style.width = `${frameWidth / previewGame.width * 100}%`;
      marker.style.height = `${frameHeight / previewGame.height * 100}%`;
      const image = document.createElement('canvas');
      const scale = Math.min(1, 2048 / frameWidth, 2048 / frameHeight);
      image.width = Math.ceil(frameWidth * scale); image.height = Math.ceil(frameHeight * scale);
      image.setAttribute('aria-hidden', 'true');
      const context = image.getContext('2d');
      context.scale(image.width / frameWidth, image.height / frameHeight);
      drawObstruction(context, { ...appearance, x: frameWidth / 2, y: frameHeight / 2 });
      marker.append(image, label);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.classList.add('obstruction-hit-area');
      svg.setAttribute('viewBox', `0 0 ${frameWidth} ${frameHeight}`);
      svg.setAttribute('aria-hidden', 'true');
      const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      group.setAttribute('transform', `translate(${frameWidth / 2} ${frameHeight / 2}) rotate(${appearance.rotation ?? 0})`);
      const path = points => `M${points.map(([x, y]) => `${x} ${y}`).join(' L')} Z`;
      const shapes = [path(obstructionVertices(appearance))];
      if (appearance.spiked) shapes.push(obstructionSpikes({ ...appearance, x: 0, y: 0, rotation: 0 }).map(path).join(' '));
      for (const shape of shapes) {
        const hit = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        hit.setAttribute('d', shape); hit.setAttribute('fill', 'transparent');
        hit.setAttribute('stroke', 'transparent'); hit.setAttribute('stroke-width', '2.5');
        group.append(hit);
      }
      if (appearance.destructible || appearance.keydoor || appearance.scoreTrigger) {
        const hit = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const top = appearance.scoreTrigger ? -19 : appearance.keydoor ? -18 : -13;
        const bottom = appearance.scoreTrigger ? 19 : appearance.keydoor ? 18 : 13;
        const halfWidth = appearance.keydoor ? 16 : 18;
        hit.setAttribute('d', path([[-halfWidth, top], [halfWidth, top], [halfWidth, bottom], [-halfWidth, bottom]]));
        hit.setAttribute('transform', `rotate(${-(appearance.rotation ?? 0)})`);
        hit.setAttribute('fill', 'transparent'); hit.setAttribute('stroke', 'transparent');
        hit.setAttribute('stroke-width', '2.5');
        group.append(hit);
      }
      svg.append(group); marker.append(svg);
      marker.obstructionHitTest = (x, y) => [...group.children].some(hit => {
        const point = svg.createSVGPoint();
        point.x = x; point.y = y;
        const local = point.matrixTransform(hit.getScreenCTM().inverse());
        return hit.isPointInFill(local) || hit.isPointInStroke(local);
      });
      if (selected && !readOnly() && !trackObjectAction && connectingSpawn === null && !event.random && !event.group) {
        const outline = document.createElement('span');
        outline.className = 'obstruction-resize-box';
        outline.style.cssText = `width:${width / frameWidth * 100}%;height:${height / frameHeight * 100}%;transform:translate(-50%, -50%) rotate(${appearance.rotation ?? 0}deg)`;
        for (const handle of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) {
          const grip = document.createElement('span');
          grip.className = `obstruction-resize-handle resize-${handle}`;
          grip.dataset.handle = handle;
          grip.setAttribute('aria-hidden', 'true');
          grip.addEventListener('pointerdown', down => {
            if (readOnly() || down.button !== 0 || gesture) return;
            down.preventDefault(); down.stopPropagation();
            startGesture(down, { type: 'resize', index, spawnKey, handle });
          });
          outline.append(grip);
        }
        marker.append(outline);
      }
    } else marker.append(icon(event), label);
    marker.addEventListener('click', click => {
      click.stopPropagation();
      if (obstructionTool) {
        click.preventDefault();
        handleObstructionTool(index, spawnKey, event);
        return;
      }
      if (click.detail !== 0 && !readOnly()) return;
      if (trackObjectAction && !spawnKey) { updateTrackObject(index); return; }
      if (!readOnly() && connectingSpawn !== null && !spawnKey) { attempt(() => connectSpawn(index)); return; }
      if (pickOverlappingMarker(click, marker)) return;
      if (spawnKey) { choose('brick', spawnKey, isAdditive(click)); focusSpawnTemplate(spawnKey); return; }
      choose('event', index, isAdditive(click));
      focusMarker(index);
    });
    marker.addEventListener('pointerdown', down => {
      if (obstructionTool) { down.preventDefault(); down.stopPropagation(); return; }
      if (readOnly()) { down.stopPropagation(); return; }
      if (down.button !== 0 || gesture) return;
      down.preventDefault(); down.stopPropagation();
      if (trackObjectAction) {
        if (spawnKey) message('Spawn templates cannot be linked to Cat Tracks. Choose a placed object event.', true);
        else updateTrackObject(index);
        return;
      }
      if (connectingSpawn !== null && !spawnKey) { attempt(() => connectSpawn(index)); return; }
      startGesture(down, spawnKey ? { type: 'spawn-template', spawnKey } : { type: 'marker', index });
    });
    marker.addEventListener('keydown', key => {
      if (readOnly()) return;
      const direction = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }[key.key];
      if (!direction) return;
      key.preventDefault();
      const step = placementStep(direction);
      if (spawnKey) {
        attempt(() => saveSpawnTemplate(spawnKey, { ...event, ...placementPosition(
          event.x + step.x, event.y + step.y, { boundary: allowsBoundaryPlacement(event) }) }));
        setSelection([], [spawnKey]); focusSpawnTemplate(spawnKey); return;
      }
      if (!selectedEvents.has(index)) { selectedEvents = new Set([index]); selectedBricks = new Set(); }
      for (const item of selectedList()) {
        const center = eventPlacementPosition(level.events[item]);
        moveEvent(item, center.x + step.x, center.y + step.y);
      }
      markChanged(); setSelection();
      focusMarker(index);
    });
    markers.append(marker);
  });
  renderPreviewTime(Number($('#timeline').value), false, false);
  syncAccess();
}

function renderPreviewTime(time = Number($('#timeline').value), followTime = false, followCamera = true) {
  const duration = Number($('#timeline').max);
  time = Math.max(0, Math.min(duration, time));
  $('#timeline').value = time;
  const minTime = Math.max(0, Math.min(time, Number($('#timeline-min').value)));
  $('#timeline-min').max = duration;
  $('#timeline-min').value = minTime;
  $('#timeline-min').setAttribute('aria-valuemax', String(time));
  $('#time-label').textContent = `${time.toFixed(1)}s`;
  $('#min-time-label').textContent = `${minTime.toFixed(1)}s`;
  if (followTime) $('#event-time').value = time;
  $('#preview-speed-label').textContent = `${$('#preview-speed').value}x`;
  const timelineViewport = $('#event-timeline-viewport');
  if (timelineViewport.dataset.view === 'relative') {
    const cursor = $('#event-timeline-cursor');
    cursor.style.left = `${time * Number(timelineViewport.dataset.scale)}px`;
    cursor.setAttribute('aria-valuenow', String(time));
    cursor.setAttribute('aria-valuemax', String(duration));
    cursor.setAttribute('aria-valuetext', `${time.toFixed(1)} seconds`);
  }
  for (const entry of $('#event-list').querySelectorAll('[data-event-time]')) {
    entry.dataset.previewReached = String(Number(entry.dataset.eventTime) <= time);
  }
  const camera = previewGame.camera(time), outline = $('#camera-outline');
  outline.hidden = !level.autoscroll;
  outline.style.cssText = `left:${camera.x / previewGame.width * 100}%;top:${camera.y / previewGame.height * 100}%;width:${camera.width / previewGame.width * 100}%;height:${camera.height / previewGame.height * 100}%`;
  updateCameraView(camera, followCamera);
  for (const marker of $('#markers').querySelectorAll('.marker[data-index]')) {
    const start = Number(marker.dataset.previewStart);
    marker.hidden = connectingSpawn === null && (start < minTime || (!$('#show-all').checked
      && (start > time || (marker.dataset.previewEnd !== undefined && Number(marker.dataset.previewEnd) <= time))));
    const event = level.events[Number(marker.dataset.index)];
    if (event.track) {
      const point = previewGame.trackEventPoint(event.spawnPercent === undefined ? event
        : { ...event, time: previewGame.eventAppearanceTime(event) }, time);
      marker.style.left = `${point.x / previewGame.width * 100}%`;
      marker.style.top = `${point.y / previewGame.height * 100}%`;
    }
  }
  if (time >= duration) pausePreview();
  $('#preview-play').disabled = time >= duration;
}

function alignmentAxes(point, references, toleranceX, toleranceY) {
  return {
    vertical: references.some(reference => Math.abs(point.x - reference.x) <= toleranceX),
    horizontal: references.some(reference => Math.abs(point.y - reference.y) <= toleranceY),
  };
}

function updateCameraView(camera, followCamera = true) {
  const toggle = $('#dynamic-view'), viewport = $('#editor-board-scroll');
  toggle.disabled = !level.autoscroll;
  const dynamic = Boolean(level.autoscroll && toggle.checked);
  viewport.dataset.dynamicView = String(dynamic);
  viewport.style.height = dynamic ? `${camera.height / previewGame.height * board.clientHeight}px` : '';
  if (!dynamic || !followCamera) return;
  const boardRect = board.getBoundingClientRect(), viewportRect = viewport.getBoundingClientRect();
  const left = boardRect.left - viewportRect.left - viewport.clientLeft + viewport.scrollLeft + board.clientLeft;
  const top = boardRect.top - viewportRect.top - viewport.clientTop + viewport.scrollTop + board.clientTop;
  viewport.scrollLeft = left + camera.x / previewGame.width * board.clientWidth;
  viewport.scrollTop = top + camera.y / previewGame.height * board.clientHeight;
}

function pointReference(events, bricks) {
  const spawns = bricks.filter(brick => brick.absorbedBy === null && brick.spawner).map(brick => brick.spawner);
  const totals = { food: 0, enemy: 0, soccer: 0, weapons: 0, weaponHits: 0,
    weaponEnemyPoints: 0, specialEnemies: 0,
    shields: { none: 0, red: 0, green: 0, blue: 0 },
    weaponSources: { scheduled: { count: 0, hits: 0 }, spawner: { count: 0, hits: 0 }, drop: { count: 0, hits: 0 } } };
  const addWeapon = (type, count, origin) => {
    const hits = (WEAPONS[type].seconds ?? WEAPONS[type].uses) * count;
    totals.weapons += count; totals.weaponHits += hits;
    totals.weaponSources[origin].count += count; totals.weaponSources[origin].hits += hits;
  };
  for (const [source, origin] of [...events.map(event => [event, 'scheduled']), ...spawns.map(spawn => [spawn, 'spawner'])]) {
    const count = source.group?.count ?? source.randomCount ?? 1;
    if (source.kind === 'food') totals.food += FOODS[source.type].value * count;
    if (source.kind === 'enemy') {
      const points = (source.shield ? SHIELDS[source.shield].hits : 1) * count;
      totals.enemy += points;
      totals.shields[source.shield ?? 'none'] += count;
      if (isBossType(source.type) || source.type === 'robo-love-bug') totals.specialEnemies += count;
      else totals.weaponEnemyPoints += points;
      if (Object.hasOwn(WEAPONS, source.carriesItem ?? '')) addWeapon(source.carriesItem, count, 'drop');
    }
    if (source.kind === 'weapon') addWeapon(source.type, count, origin);
    if (source.kind === 'object' && OBJECTS[source.type]?.holdsItem && Object.hasOwn(WEAPONS, source.containsItem)) {
      addWeapon(source.containsItem, count, origin);
    }
    if (source.kind === 'object' && OBJECTS[source.type]?.soccer) totals.soccer += count;
  }
  const scoringSpawner = spawns.some(source => ['food', 'enemy', 'weapon'].includes(source.kind)
    || (source.kind === 'object' && (OBJECTS[source.type]?.soccer
      || OBJECTS[source.type]?.holdsItem && Object.hasOwn(WEAPONS, source.containsItem))));
  const extra = scoringSpawner && [...events, ...spawns].some(source =>
    (source.kind === 'item' && ['battery', 'ditto-stamp'].includes(source.type))
    || (source.kind === 'enemy' && ['battery', 'ditto-stamp'].includes(source.carriesItem))
    || (source.kind === 'object' && OBJECTS[source.type]?.holdsItem && ['battery', 'ditto-stamp'].includes(source.containsItem)));
  return { ...totals, extra };
}

function timeReference(events, bricks, start) {
  const spawns = bricks.filter(brick => brick.absorbedBy === null && brick.spawner).map(brick => brick.spawner);
  let inLevel = 0;
  for (const source of [...events, ...spawns]) {
    const type = source.kind === 'item' ? source.type
      : source.kind === 'enemy' ? source.carriesItem
        : source.kind === 'object' && OBJECTS[source.type]?.holdsItem ? source.containsItem : null;
    inLevel += (ITEMS[type]?.seconds ?? 0) * (source.group?.count ?? source.randomCount ?? 1);
  }
  return { start, inLevel, total: start + inLevel };
}

function renderTimeReference(events, bricks) {
  const { start, inLevel, total } = timeReference(events, bricks, level.duration);
  $('#time-start').textContent = `${start}s`;
  $('#time-in-level').textContent = `${inLevel}s`;
  $('#time-total').textContent = `${total}s`;
  $('#timeline').max = total * 2;
  $('#event-time').max = total * 2;
}

function firstSpawnerAppearanceTime(brick, bricks, game, duration) {
  const visible = time => {
    const camera = game.camera(time);
    return bricks.some(part => (part.id === brick.id || part.absorbedBy === brick.id)
      && part.x < camera.x + camera.width && part.x + part.w > camera.x
      && part.y < camera.y + camera.height && part.y + part.h > camera.y);
  };
  if (visible(0)) return 0;
  if (!game.level.autoscroll) return null;
  const axis = game.portrait ? 'y' : 'x';
  const size = game.portrait ? 'height' : 'width';
  const dimension = game.portrait ? 'h' : 'w';
  const initialCamera = game.camera(0), finalCamera = game.camera(duration);
  const direction = Math.sign(finalCamera[axis] - initialCamera[axis]);
  if (!direction) return null;
  let first = null;
  for (const part of bricks.filter(part => part.id === brick.id || part.absorbedBy === brick.id)) {
    const start = part[axis], end = start + part[dimension];
    if (direction > 0) {
      if (end <= initialCamera[axis] || start < initialCamera[axis] + initialCamera[size]
        || finalCamera[axis] + finalCamera[size] <= start) continue;
    } else if (start >= initialCamera[axis] + initialCamera[size] || end > initialCamera[axis]
      || finalCamera[axis] >= end) continue;
    let low = 0, high = duration;
    for (let iteration = 0; iteration < 40; iteration++) {
      const middle = (low + high) / 2;
      const camera = game.camera(middle);
      const entered = direction > 0 ? camera[axis] + camera[size] > start : camera[axis] < end;
      if (entered) high = middle;
      else low = middle;
    }
    if (visible(high) && (first === null || high < first)) first = high;
  }
  return first === null ? null : Number(first.toFixed(6));
}

function weaponBalanceSeries(events, bricks, game, duration) {
  const changes = new Map();
  const addChange = (time, source) => {
    const balanceEvent = source.kind === 'enemy' || source.kind === 'weapon'
      || source.kind === 'object' && OBJECTS[source.type]?.holdsItem && Object.hasOwn(WEAPONS, source.containsItem);
    if (!balanceEvent) return;
    const totals = pointReference([source], []);
    const change = totals.weaponHits - totals.enemy;
    changes.set(time, (changes.get(time) ?? 0) + change);
  };
  for (const event of events) {
    const time = event.spawnPercent === undefined ? event.time : game.eventAppearanceTime(event);
    if (Number.isFinite(time) && time <= duration) addChange(time, event);
  }
  for (const brick of bricks.filter(brick => brick.absorbedBy === null && brick.spawner)) {
    const time = firstSpawnerAppearanceTime(brick, bricks, game, duration);
    if (time !== null) addChange(time, brick.spawner);
  }

  const points = [{ time: 0, value: 0 }];
  let value = 0;
  for (const [time, change] of [...changes].sort(([a], [b]) => a - b)) {
    value += change;
    points.push({ time, value });
  }
  return points;
}

function foodPointsSeries(events, bricks, game, duration) {
  const changes = new Map();
  const addChange = (time, source) => {
    if (source.kind !== 'food') return;
    changes.set(time, (changes.get(time) ?? 0) + pointReference([source], []).food);
  };
  for (const event of events) {
    const time = event.spawnPercent === undefined ? event.time : game.eventAppearanceTime(event);
    if (Number.isFinite(time) && time <= duration) addChange(time, event);
  }
  for (const brick of bricks.filter(brick => brick.absorbedBy === null && brick.spawner?.kind === 'food')) {
    const time = firstSpawnerAppearanceTime(brick, bricks, game, duration);
    if (time !== null) addChange(time, brick.spawner);
  }
  const points = [{ time: 0, value: 0 }];
  let value = 0;
  for (const [time, change] of [...changes].sort(([a], [b]) => a - b)) {
    value += change;
    points.push({ time, value });
  }
  return points;
}

function pointTargets(level) {
  const trigger = level.catBlock?.trigger;
  const scored = !level.survive && !level.bossLevel;
  return {
    food: Math.max(scored ? level.goal ?? 0 : 0, trigger?.type === 'food' ? trigger.amount : 0),
    enemy: Math.max(scored ? level.killGoal ?? 0 : 0,
      ['enemyPoints', 'enemyMin'].includes(trigger?.type) ? trigger.amount : 0),
    soccer: Math.max(scored ? level.goalsGoal ?? 0 : 0, level.teamGoalsGoal ?? 0,
      ['goals', 'teamRace', 'teamKoshiMin'].includes(trigger?.type) ? trigger.amount : 0),
  };
}

function pointWarnings(totals, targets) {
  return [
    [totals.food < targets.food, 'red', 'Not sufficient food in level to reach food target'],
    [totals.enemy < targets.enemy, 'red', 'Not sufficient enemies in level to reach enemy target'],
    [totals.weaponHits < targets.enemy, 'red', 'Not sufficient weapons in level to reach enemy target'],
    [totals.weaponHits < totals.enemy, 'yellow', 'Not sufficient weapons in level to reach defeat all enemies'],
    [totals.soccer < targets.soccer, 'red', 'Not sufficient soccer balls in level to reach soccer goal target'],
  ].filter(([active]) => active).map(([, color, text]) => ({ color, text }));
}

function renderPointReference(events, bricks) {
  const totals = pointReference(events, bricks);
  const targets = pointTargets(level);
  for (const kind of ['food', 'enemy', 'soccer']) {
    const output = $(`#available-${kind}`), value = String(totals[kind]);
    if (output.textContent !== value) output.textContent = value;
    const target = $(`#target-${kind}`), targetValue = String(targets[kind]);
    if (target.textContent !== targetValue) target.textContent = targetValue;
  }
  $('#available-weapon-hits').textContent = String(totals.weaponHits);
  const warnings = $('#point-warnings');
  const entries = pointWarnings(totals, targets);
  if (warnings.textContent !== entries.map(entry => entry.text).join('')) {
    warnings.replaceChildren(...entries.map(({ color, text }) => {
      const warning = document.createElement('p');
      warning.dataset.color = color; warning.textContent = text;
      return warning;
    }));
  }
  warnings.hidden = !entries.length;
}

function renderWeaponBalanceChart(layout, game) {
  renderTimelineChart($('#weapon-balance-chart'), layout,
    weaponBalanceSeries(level.events, game.bricks, game, Number($('#timeline').max)), {
      label: 'Cumulative estimated weapon strikes minus enemy points over time. Positive values indicate sufficient estimated strikes for the enemies scheduled by that time.',
      title: 'Weapon strike surplus over enemy points',
      description: 'A step chart of cumulative estimated weapon strikes minus cumulative enemy points. Values above zero indicate sufficient estimated strikes for all enemies scheduled by that time.',
      pointLabel: 'net strikes',
    });
}

function renderFoodPointsChart(layout, game) {
  renderTimelineChart($('#food-points-chart'), layout,
    foodPointsSeries(level.events, game.bricks, game, Number($('#timeline').max)), {
      label: 'Estimated maximum food points and food target over time.',
      title: 'Estimated maximum food points over time',
      description: 'A step chart of cumulative food points available from scheduled food and food spawners, with a horizontal food target line when applicable.',
      pointLabel: 'food points',
      target: pointTargets(level).food,
      food: true,
    });
}

function renderTimelineChart(svg, layout, points, options) {
  const width = Math.ceil(layout.width + 48), height = 172;
  const left = 42, right = left + layout.duration * layout.scale, top = 12, bottom = height - 27;
  const endTime = layout.duration;
  const values = points.map(point => point.value);
  if (options.target > 0) values.push(options.target);
  const span = Math.max(...values) - Math.min(...values);
  const padding = span ? span * .1 : 1;
  const min = Math.min(0, ...values) - padding, max = Math.max(0, ...values) + padding;
  const x = time => left + time * layout.scale;
  const y = value => bottom - (value - min) / (max - min) * (bottom - top);
  const make = (name, attributes = {}) => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [attribute, value] of Object.entries(attributes)) element.setAttribute(attribute, String(value));
    return element;
  };
  const label = value => String(Number(value.toPrecision(4)));
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('aria-label', options.label);
  const title = make('title');
  title.textContent = options.title;
  const description = make('desc');
  description.textContent = options.description;
  svg.append(title, description);
  const zero = y(0);
  svg.append(make('line', { x1: left, y1: zero, x2: right, y2: zero, class: 'weapon-balance-zero' }));
  if (options.target > 0) {
    const targetLine = make('line', { x1: left, y1: y(options.target), x2: right, y2: y(options.target), class: 'food-points-target' });
    const targetTitle = make('title');
    targetTitle.textContent = `Food target: ${label(options.target)} points`;
    targetLine.append(targetTitle);
    svg.append(targetLine);
  }
  svg.append(make('line', { x1: left, y1: top, x2: left, y2: bottom, class: 'weapon-balance-axis' }));
  svg.append(make('line', { x1: left, y1: bottom, x2: right, y2: bottom, class: 'weapon-balance-axis' }));
  for (const value of [...new Set([max - padding, 0, min + padding, ...(options.target > 0 ? [options.target] : [])])]) {
    const tickY = y(value);
    svg.append(make('line', { x1: left - 4, y1: tickY, x2: left, y2: tickY, class: 'weapon-balance-axis' }));
    const tick = make('text', { x: left - 7, y: tickY + 4, 'text-anchor': 'end', class: 'weapon-balance-value' });
    tick.textContent = label(value);
    svg.append(tick);
  }

  const rawStep = Math.max(80 / layout.scale, endTime / 150);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 5, 10].find(candidate => candidate * magnitude >= rawStep) * magnitude;
  for (let time = 0, count = Math.floor(endTime / step); time <= count; time++) {
    const tickTime = time * step, tickX = x(tickTime);
    svg.append(make('line', { x1: tickX, y1: bottom, x2: tickX, y2: bottom + 4, class: 'weapon-balance-axis' }));
    const tick = make('text', { x: tickX, y: height - 5, class: 'weapon-balance-time' });
    tick.textContent = `${Number(tickTime.toPrecision(12))}s`;
    svg.append(tick);
  }

  const drawLine = (x1, y1, x2, y2, value) => {
    if (x1 === x2 && y1 === y2) return;
    svg.append(make('line', { x1, y1, x2, y2,
      class: options.food ? 'food-points-segment' : `weapon-balance-segment ${value > 0 ? 'positive' : value < 0 ? 'negative' : 'zero'}` }));
  };
  let current = points[0];
  for (const next of points.slice(1)) {
    drawLine(x(current.time), y(current.value), x(next.time), y(current.value), current.value);
    drawLine(x(next.time), y(current.value), x(next.time), y(next.value), next.value);
    current = next;
  }
  drawLine(x(current.time), y(current.value), x(endTime), y(current.value), current.value);
  for (const point of points.slice(1)) {
    const marker = make('circle', { cx: x(point.time), cy: y(point.value), r: 3,
      class: options.food ? 'food-points-point' : `weapon-balance-point ${point.value > 0 ? 'positive' : point.value < 0 ? 'negative' : 'zero'}` });
    const markerTitle = make('title');
    markerTitle.textContent = `${label(point.value)} ${options.pointLabel} at ${Number(point.time.toPrecision(4))}s`;
    marker.append(markerTitle);
    svg.append(marker);
  }
}

function render() {
  updateEventTrigger();
  renderBoard(); renderList();
}

function renderKoshiStart() {
  const cat = previewGame.cat, bounds = previewGame.bounds();
  const source = previewGame.campaignSourceCoordinates(
    (cat.x - bounds.left) / (bounds.right - bounds.left),
    (cat.y - bounds.top) / (bounds.bottom - bounds.top));
  const marker = $('#koshi-start-marker');
  marker.style.left = `${cat.x / previewGame.width * 100}%`;
  marker.style.top = `${cat.y / previewGame.height * 100}%`;
  marker.setAttribute('aria-pressed', String(activeCategory === 'koshi'));
  marker.querySelector('small').textContent = level.koshiStart ? 'Start' : 'Start (default)';
  $('#koshi-x').value = source.x * 100;
  $('#koshi-y').value = source.y * 100;
  $('#koshi-reset').disabled = !level.koshiStart;
  $('#koshi-start-status').textContent = level.koshiStart ? 'Custom starting point placed.' : 'No custom starting point. Using the level default.';
}

function saveKoshiStart(point) {
  if (readOnly()) return;
  const draft = { ...level };
  if (point === undefined) delete draft.koshiStart;
  else draft.koshiStart = point;
  level = validateDraft(draft);
  markChanged(); render();
  message(point === undefined ? 'Koshi starting point reset to the level default.' : 'Koshi starting point saved.');
}

$('#koshi-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!event.currentTarget.reportValidity()) return;
  attempt(() => saveKoshiStart({ x: Number($('#koshi-x').value) / 100, y: Number($('#koshi-y').value) / 100 }));
});
$('#koshi-form').addEventListener('change', event => {
  if (!event.currentTarget.reportValidity()) { message('Enter valid starting coordinates from 0 to 100.', true); return; }
  attempt(() => saveKoshiStart({ x: Number($('#koshi-x').value) / 100, y: Number($('#koshi-y').value) / 100 }));
});
$('#koshi-reset').addEventListener('click', () => attempt(() => saveKoshiStart()));
$('#koshi-start-marker').addEventListener('click', event => {
  event.stopPropagation();
  if (event.detail !== 0 && !readOnly()) return;
  showCategory('koshi'); setSelection([], []);
});
$('#koshi-start-marker').addEventListener('pointerdown', event => {
  event.stopPropagation();
  if (readOnly() || event.button !== 0 || gesture) return;
  event.preventDefault();
  showCategory('koshi'); setSelection([], []);
  startGesture(event, { type: 'koshi' });
});
$('#koshi-start-marker').addEventListener('keydown', event => {
  if (readOnly()) return;
  if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault(); event.stopPropagation();
    attempt(() => saveKoshiStart()); return;
  }
  const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!direction) return;
  event.preventDefault(); event.stopPropagation();
  const step = placementStep(direction);
  attempt(() => saveKoshiStart(placementPosition(
    Number($('#koshi-x').value) / 100 + step.x,
    Number($('#koshi-y').value) / 100 + step.y)));
});

function populateTrackForm() {
  trackObjectAction = null;
  trackDrawing = false;
  selectedTrackNode = -1;
  trackNodeGesture = null;
  const track = (level.tracks ?? []).find(track => track.id === selectedTrackId);
  $('#track-speed').value = track?.speed ?? 60;
  $('#track-power').value = track?.power ?? 'none';
  $('#track-closed').checked = track?.closed ?? false;
  trackDrawNodes = (track?.nodes ?? []).map(node => ({ ...node }));
}

function populateTerrainForm() {
  terrainDrawing = false;
  selectedTerrainNode = -1;
  terrainNodeGesture = null;
  const terrain = (level.terrains ?? []).find(region => region.id === selectedTerrainId);
  $('#terrain-type').value = terrain?.type ?? 'ice';
  terrainDrawNodes = (terrain?.nodes ?? []).map(node => ({ ...node }));
}

function renderTerrainOverlay(svg, ns) {
  const terrains = level.terrains ?? [], choice = $('#terrain-choice');
  if (selectedTerrainId && !terrains.some(region => region.id === selectedTerrainId)) {
    selectedTerrainId = ''; populateTerrainForm();
  }
  choice.replaceChildren(...[['', 'New region'], ...terrains.map(region => [region.id, region.id])].map(([value, name]) => {
    const option = document.createElement('option');
    option.value = value; option.textContent = name;
    return option;
  }));
  choice.value = selectedTerrainId;
  $('#terrain-delete').disabled = !selectedTerrainId;
  $('#terrain-draw').setAttribute('aria-pressed', String(terrainDrawing));
  $('#terrain-draw').textContent = terrainDrawing ? 'Done drawing nodes' : 'Draw replacement nodes';
  if (terrains.length || terrainDrawNodes.length) {
    const defs = document.createElementNS(ns, 'defs');
    const patterns = {
      ice: '<path d="M2 5L19 11M29 17L46 24M8 27L18 30M29 2L38 8" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/><path d="M8 14L18 19M34 28L44 31" fill="none" stroke="#2aa7d0" stroke-width="1.5" opacity=".65"/>',
      water: '<path d="M-12 9Q0 3 12 9T36 9T60 9M-12 25Q0 19 12 25T36 25T60 25" fill="none" stroke="#c8f5ff" stroke-width="2" opacity=".7"/>',
      lava: '<path d="M-12 9Q0 3 12 9T36 9T60 9M-12 25Q0 19 12 25T36 25T60 25" fill="none" stroke="#ffb54d" stroke-width="2.5" opacity=".75"/><circle cx="12" cy="17" r="3" fill="#ffe58c"/><circle cx="38" cy="1" r="2" fill="#ff9c36"/>',
    };
    for (const [type, content] of Object.entries(patterns)) {
      const pattern = document.createElementNS(ns, 'pattern');
      pattern.setAttribute('id', `terrain-pattern-${type}`);
      pattern.setAttribute('width', '48'); pattern.setAttribute('height', '32');
      pattern.setAttribute('patternUnits', 'userSpaceOnUse');
      pattern.innerHTML = content;
      defs.append(pattern);
    }
    svg.append(defs);
  }
  const draw = (region, nodes, selected) => {
    const points = nodes.map(node => previewGame.campaignEventPoint(node.x, node.y));
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', terrainPathData(points));
    path.setAttribute('fill', TERRAIN_COLORS[region.type]?.fill ?? TERRAIN_COLORS.ice.fill);
    path.setAttribute('fill-opacity', '.28');
    path.setAttribute('stroke', TERRAIN_COLORS[region.type]?.stroke ?? TERRAIN_COLORS.ice.stroke);
    path.setAttribute('stroke-width', '3');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('class', 'terrain-region');
    path.setAttribute('data-selected', String(selected));
    if (region.id) path.addEventListener('pointerdown', event => {
      if (readOnly() || activeCategory !== 'terrain' || terrainDrawing || event.button !== 0) return;
      event.preventDefault(); event.stopPropagation();
      selectedTerrainId = region.id; populateTerrainForm(); renderBoard();
    });
    svg.append(path);
    const texture = document.createElementNS(ns, 'path');
    texture.setAttribute('d', terrainPathData(points));
    texture.setAttribute('fill', `url(#terrain-pattern-${region.type})`);
    texture.setAttribute('opacity', '.9');
    texture.setAttribute('pointer-events', 'none');
    texture.setAttribute('class', 'terrain-region-texture');
    svg.append(texture);
    if (selected || !region.id) points.forEach((point, index) => {
      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('cx', point.x); circle.setAttribute('cy', point.y); circle.setAttribute('r', '5');
      circle.setAttribute('fill', index ? TERRAIN_COLORS[region.type]?.stroke ?? TERRAIN_COLORS.ice.stroke : '#f4d885');
      circle.setAttribute('class', 'terrain-node');
      circle.setAttribute('data-node', String(index));
      circle.setAttribute('role', 'button');
      circle.setAttribute('aria-label', `${region.id || 'New region'} vertex ${index + 1}`);
      circle.setAttribute('aria-pressed', String(selectedTerrainNode === index));
      if (!readOnly() && activeCategory === 'terrain' && !terrainDrawing) circle.setAttribute('tabindex', '0');
      circle.addEventListener('pointerdown', event => startTerrainNodeDrag(event, index));
      circle.addEventListener('keydown', event => moveTerrainNodeWithKeyboard(event, index));
      svg.append(circle);
      const label = document.createElementNS(ns, 'text');
      label.setAttribute('x', point.x + 8); label.setAttribute('y', point.y - 8);
      label.setAttribute('fill', '#f4d885'); label.setAttribute('font-size', '12');
      label.textContent = String(index + 1); svg.append(label);
    });
  };
  for (const terrain of previewGame.terrains) {
    const nodes = terrain.id === selectedTerrainId
      ? terrainNodeGesture?.nodes ?? terrainDrawNodes : null;
    draw(terrain, nodes ?? terrain.nodes, terrain.id === selectedTerrainId);
  }
  if (!selectedTerrainId && terrainDrawNodes.length) {
    draw({ id: '', type: $('#terrain-type').value }, terrainNodeGesture?.nodes ?? terrainDrawNodes, false);
  }
}

function renderCatTracks() {
  const tracks = level.tracks ?? [], choice = $('#track-choice');
  if (selectedTrackId && !tracks.some(track => track.id === selectedTrackId)) {
    selectedTrackId = ''; populateTrackForm();
  }
  choice.replaceChildren(...[['', 'New track'], ...tracks.map(track => [track.id, track.id])].map(([value, name]) => {
    const option = document.createElement('option');
    option.value = value; option.textContent = name;
    return option;
  }));
  choice.value = selectedTrackId;
  $('#tracks-access').disabled = readOnly();
  $('#track-delete').disabled = !selectedTrackId;
  $('#track-attach').disabled = !selectedTrackId;
  $('#track-attach').textContent = trackObjectAction === 'attach' ? 'Cancel attachment' : 'Attach object';
  $('#track-attach').setAttribute('aria-pressed', String(trackObjectAction === 'attach'));
  $('#track-detach').disabled = !selectedTrackId
    || !level.events.some(event => event.track === selectedTrackId);
  $('#track-detach').textContent = trackObjectAction === 'detach' ? 'Cancel detachment' : 'Detach object';
  $('#track-detach').setAttribute('aria-pressed', String(trackObjectAction === 'detach'));
  $('#track-draw').setAttribute('aria-pressed', String(trackDrawing));
  $('#track-draw').textContent = trackDrawing ? 'Done drawing nodes' : 'Draw replacement nodes';
  const attached = level.events.flatMap((event, index) => event.track === selectedTrackId && selectedTrackId ? [index + 1] : []);
  $('#track-attachments').textContent = attached.length ? `Linked event IDs: ${attached.join(', ')}` : '';
  const svg = $('#cat-tracks'), ns = 'http://www.w3.org/2000/svg';
  svg.dataset.editable = String(activeCategory === 'tracks' && !readOnly() && !trackObjectAction);
  svg.dataset.terrainEditable = String(activeCategory === 'terrain' && !readOnly());
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${previewGame.width} ${previewGame.height}`);
  renderTerrainOverlay(svg, ns);
  const draw = (track, nodes) => {
    const path = document.createElementNS(ns, 'polyline');
    const points = track.closed && nodes.length > 2 ? [...nodes, nodes[0]] : nodes;
    path.setAttribute('points', points.map(node => `${node.x},${node.y}`).join(' '));
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', track.power === 'yellow' ? '#d5b83f' : track.power === 'black' ? '#41464b' : '#174f36');
    path.setAttribute('stroke-width', '3'); path.setAttribute('stroke-dasharray', '1 8');
    path.setAttribute('stroke-linecap', 'round'); path.setAttribute('opacity', '.65');
    path.setAttribute('class', 'track-path');
    path.setAttribute('data-selected', String(activeCategory === 'tracks' && Boolean(track.id) && track.id === selectedTrackId));
    path.addEventListener('pointerdown', event => {
      if (readOnly() || activeCategory !== 'tracks' || trackDrawing || !track.id || event.button !== 0) return;
      event.preventDefault(); event.stopPropagation();
      selectedTrackId = track.id; populateTrackForm(); renderBoard();
    });
    svg.append(path);
    if (track.id === selectedTrackId || trackDrawing && track.id === '') nodes.forEach((node, i) => {
      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('cx', node.x); circle.setAttribute('cy', node.y); circle.setAttribute('r', '5');
      circle.setAttribute('fill', i ? '#d5b99c' : '#f4d885');
      circle.setAttribute('class', 'track-node');
      circle.setAttribute('data-node', String(i));
      circle.setAttribute('role', 'button');
      circle.setAttribute('aria-label', `${track.id || 'New track'} node ${i + 1}`);
      circle.setAttribute('aria-pressed', String(selectedTrackNode === i));
      if (!readOnly() && activeCategory === 'tracks' && !trackObjectAction) circle.setAttribute('tabindex', '0');
      circle.addEventListener('pointerdown', event => startTrackNodeDrag(event, i));
      circle.addEventListener('keydown', event => moveTrackNodeWithKeyboard(event, i));
      svg.append(circle);
      const label = document.createElementNS(ns, 'text');
      label.setAttribute('x', node.x + 8); label.setAttribute('y', node.y - 8);
      label.setAttribute('fill', '#f4d885'); label.setAttribute('font-size', '12');
      label.textContent = String(i + 1); svg.append(label);
    });
  };
  for (const track of previewGame.catTracks) {
    const nodes = track.id === selectedTrackId ? trackNodeGesture?.nodes ?? trackDrawNodes : null;
    draw(track, nodes ? nodes.map(node => previewGame.campaignEventPoint(node.x, node.y)) : track.path.nodes);
  }
  if (!selectedTrackId && trackDrawNodes.length) draw({ id: '', closed: $('#track-closed').checked, power: $('#track-power').value },
    (trackNodeGesture?.nodes ?? trackDrawNodes).map(node => previewGame.campaignEventPoint(node.x, node.y)));
  syncSelectionTransforms();
}

function saveTrackNodeMove(index, point) {
  const nodes = trackDrawNodes.map((node, i) => i === index ? point : node);
  if (selectedTrackId && !trackDrawing) {
    const tracks = level.tracks.map(track => track.id === selectedTrackId ? { ...track, nodes } : track);
    level = validateDraft({ ...level, tracks });
    markChanged();
  }
  trackDrawNodes = nodes;
}

function focusTrackNode(index) {
  $('#cat-tracks').querySelector(`[data-node="${index}"]`)?.focus({ preventScroll: true });
}

function startTrackNodeDrag(event, index) {
  if (readOnly() || activeCategory !== 'tracks' || trackObjectAction || event.button !== 0 || gesture || trackNodeGesture) return;
  event.preventDefault(); event.stopPropagation();
  pausePreview();
  selectedTrackNode = index;
  trackNodeGesture = { index, pointerId: event.pointerId, nodes: trackDrawNodes.map(node => ({ ...node })) };
  board.setPointerCapture(event.pointerId);
  renderCatTracks();
}

function moveTrackNodeWithKeyboard(event, index) {
  if (readOnly() || activeCategory !== 'tracks') return;
  const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!direction) return;
  event.preventDefault(); event.stopPropagation();
  pausePreview();
  selectedTrackNode = index;
  attempt(() => {
    const node = trackDrawNodes[index], step = placementStep(direction);
    saveTrackNodeMove(index, placementPosition(node.x + step.x, node.y + step.y));
  });
  renderBoard(); focusTrackNode(index);
}

function dragTrackNode(event) {
  if (!trackNodeGesture || trackNodeGesture.pointerId !== event.pointerId) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const point = pointerPosition(event);
  trackNodeGesture.nodes[trackNodeGesture.index] = placementPosition(point.x, point.y);
  renderCatTracks();
}

function finishTrackNodeDrag(event) {
  if (!trackNodeGesture || trackNodeGesture.pointerId !== event.pointerId) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const current = trackNodeGesture;
  trackNodeGesture = null;
  if (board.hasPointerCapture(event.pointerId)) board.releasePointerCapture(event.pointerId);
  if (event.type !== 'pointercancel') attempt(() => {
    saveTrackNodeMove(current.index, current.nodes[current.index]);
  });
  renderBoard(); focusTrackNode(current.index);
}

function saveTerrainNodeMove(index, point) {
  const nodes = terrainDrawNodes.map((node, i) => i === index ? point : node);
  if (selectedTerrainId && !terrainDrawing) {
    const terrains = level.terrains.map(region => region.id === selectedTerrainId ? { ...region, nodes } : region);
    level = validateDraft({ ...level, terrains });
    markChanged();
  }
  terrainDrawNodes = nodes;
}

function focusTerrainNode(index) {
  $('#cat-tracks').querySelector(`[data-node="${index}"].terrain-node`)?.focus({ preventScroll: true });
}

function startTerrainNodeDrag(event, index) {
  if (readOnly() || activeCategory !== 'terrain' || terrainDrawing || event.button !== 0 || gesture || terrainNodeGesture) return;
  event.preventDefault(); event.stopPropagation();
  pausePreview();
  selectedTerrainNode = index;
  terrainNodeGesture = { index, pointerId: event.pointerId, nodes: terrainDrawNodes.map(node => ({ ...node })) };
  board.setPointerCapture(event.pointerId);
  renderCatTracks();
}

function moveTerrainNodeWithKeyboard(event, index) {
  if (readOnly() || activeCategory !== 'terrain' || terrainDrawing) return;
  const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!direction) return;
  event.preventDefault(); event.stopPropagation();
  pausePreview();
  selectedTerrainNode = index;
  attempt(() => {
    const node = terrainDrawNodes[index], step = placementStep(direction);
    saveTerrainNodeMove(index, placementPosition(node.x + step.x, node.y + step.y, { boundary: true }));
  });
  renderBoard(); focusTerrainNode(index);
}

function dragTerrainNode(event) {
  if (!terrainNodeGesture || terrainNodeGesture.pointerId !== event.pointerId) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const point = pointerPosition(event);
  terrainNodeGesture.nodes[terrainNodeGesture.index] = placementPosition(point.x, point.y, { boundary: true });
  renderCatTracks();
}

function finishTerrainNodeDrag(event) {
  if (!terrainNodeGesture || terrainNodeGesture.pointerId !== event.pointerId) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const current = terrainNodeGesture;
  terrainNodeGesture = null;
  if (board.hasPointerCapture(event.pointerId)) board.releasePointerCapture(event.pointerId);
  if (event.type !== 'pointercancel') attempt(() => {
    saveTerrainNodeMove(current.index, current.nodes[current.index]);
  });
  renderBoard(); focusTerrainNode(current.index);
}

$('#terrain-choice').addEventListener('change', () => {
  selectedTerrainId = $('#terrain-choice').value;
  populateTerrainForm(); renderBoard();
});
$('#terrain-reset').addEventListener('click', () => { populateTerrainForm(); renderBoard(); });
$('#terrain-draw').addEventListener('click', () => {
  if (readOnly()) return;
  if (!terrainDrawing) { terrainDrawNodes = []; selectedTerrainNode = -1; }
  terrainDrawing = !terrainDrawing;
  renderBoard();
  message(terrainDrawing ? 'Terrain drawing started.' : 'Terrain drawing stopped.');
});
$('#terrain-form').addEventListener('submit', event => {
  event.preventDefault();
  if (readOnly()) return;
  attempt(() => {
    let id = selectedTerrainId;
    if (!id) {
      let next = 1;
      while ((level.terrains ?? []).some(region => region.id === `terrain-${next}`)) next++;
      id = `terrain-${next}`;
    }
    const region = { id, type: $('#terrain-type').value, nodes: terrainDrawNodes };
    const terrains = [...(level.terrains ?? []).filter(existing => existing.id !== id), region];
    level = validateDraft({ ...level, terrains });
    selectedTerrainId = id; populateTerrainForm(); markChanged(); render();
    message(`Applied ${id}.`);
  });
});
$('#terrain-delete').addEventListener('click', () => {
  if (readOnly() || !selectedTerrainId) return;
  attempt(() => {
    const terrains = (level.terrains ?? []).filter(region => region.id !== selectedTerrainId);
    const candidate = { ...level };
    if (terrains.length) candidate.terrains = terrains;
    else delete candidate.terrains;
    level = validateDraft(candidate);
    selectedTerrainId = ''; populateTerrainForm(); markChanged(); render();
    message('Terrain region deleted.');
  });
});

$('#track-choice').addEventListener('change', () => {
  selectedTrackId = $('#track-choice').value;
  populateTrackForm(); renderBoard();
});
$('#track-reset').addEventListener('click', () => { populateTrackForm(); renderBoard(); });
$('#track-draw').addEventListener('click', () => {
  if (readOnly()) return;
  trackObjectAction = null;
  if (!trackDrawing) { trackDrawNodes = []; selectedTrackNode = -1; }
  trackDrawing = !trackDrawing;
  renderBoard();
  message(trackDrawing ? 'Click the board to add Cat Track nodes, then Apply track to save.' : 'Drawing stopped. Apply track to save, or Cancel edits.');
});
function addTrackNode(event) {
  if (!trackDrawing || activeCategory !== 'tracks' || readOnly() || event.button !== 0 || event.target.closest('.track-node')) return;
  event.preventDefault(); event.stopImmediatePropagation();
  attempt(() => {
    const point = pointerPosition(event);
    if (point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) throw new Error('Place Cat Track nodes inside the playable area.');
    trackDrawNodes = [...trackDrawNodes, placementPosition(point.x, point.y)];
    renderBoard();
  });
}
$('#track-form').addEventListener('submit', event => {
  event.preventDefault();
  if (readOnly()) return;
  attempt(() => {
    let id = selectedTrackId;
    if (!id) {
      let next = 1;
      while ((level.tracks ?? []).some(track => track.id === `track-${next}`)) next++;
      id = `track-${next}`;
    }
    const power = $('#track-power').value;
    const track = { id, nodes: trackDrawNodes, closed: $('#track-closed').checked,
      speed: Number($('#track-speed').value), ...(power === 'none' ? {} : { power }) };
    const tracks = [...(level.tracks ?? []).filter(track => track.id !== id), track];
    level = validateDraft({ ...level, tracks });
    selectedTrackId = id; populateTrackForm(); markChanged(); render();
    message(`Applied ${id}. Choose Attach object, then click a fixed, single obstruction or bumper on the board or timeline.`);
  });
});
$('#track-delete').addEventListener('click', () => {
  if (readOnly() || !selectedTrackId) return;
  attempt(() => {
    const events = level.events.map(event => {
      if (event.track !== selectedTrackId) return event;
      const { track, ...detached } = event;
      return detached;
    });
    level = validateDraft({ ...level, events, tracks: level.tracks.filter(track => track.id !== selectedTrackId) });
    selectedTrackId = ''; populateTrackForm(); markChanged(); render();
    message('Cat Track deleted; its objects are now stationary.');
  });
});
function updateTrackObject(index) {
  if (readOnly()) return;
  attempt(() => {
    if (!trackObjectAction || !selectedTrackId) throw new Error('Select a Cat Track, then choose Attach object or Detach object first.');
    const object = level.events[index];
    const attaching = trackObjectAction === 'attach';
    if (!attaching && object.track !== selectedTrackId) {
      throw new Error('Choose an object linked to the selected Cat Track, or cancel detachment.');
    }
    if (attaching && (object.kind !== 'object' || !(OBJECTS[object.type]?.obstruction || OBJECTS[object.type]?.bumper)
      || object.random || object.group || object.randomCount)) {
      throw new Error('Cat Tracks accept only fixed, single obstructions or bumpers. Choose another event, or cancel attachment to edit it.');
    }
    const events = level.events.map((event, i) => {
      if (i !== index) return event;
      const { track, ...detached } = event;
      return attaching ? { ...detached, track: selectedTrackId } : detached;
    });
    level = validateDraft({ ...level, events });
    trackObjectAction = null;
    selectedEvents = new Set([index]); selectedBricks = new Set();
    markChanged(); populateEventForm(); render();
    message(attaching ? `Event ${index + 1} attached to ${selectedTrackId} at its nearest track point.`
      : `Event ${index + 1} detached from ${selectedTrackId}.`);
  });
}
for (const action of ['attach', 'detach']) $(`#track-${action}`).addEventListener('click', () => {
  if (readOnly() || !selectedTrackId
    || action === 'detach' && !level.events.some(event => event.track === selectedTrackId)) return;
  trackObjectAction = trackObjectAction === action ? null : action;
  trackDrawing = false; connectingSpawn = null; placing = false;
  render();
  message(trackObjectAction ? action === 'attach'
    ? 'Click a fixed, single obstruction or bumper on the board or timeline. Escape cancels.'
    : 'Click an object linked to the selected Cat Track on the board or timeline. Escape cancels.'
    : action === 'attach' ? 'Attachment cancelled.' : 'Detachment cancelled.');
});

function focusMarker(index) { board.querySelector(`.marker[data-index="${index}"]`)?.focus({ preventScroll: true }); }
function focusBrick(key) { board.querySelector(`.editor-brick[data-region="${key}"]`)?.focus({ preventScroll: true }); }
function focusSpawnTemplate(key) { board.querySelector(`.spawn-template[data-spawn-key="${key}"]`)?.focus({ preventScroll: true }); }

function spawnTemplates() {
  const regions = brickEditRegions(previewGame.bricks);
  return previewGame.bricks.filter(brick => brick.absorbedBy === null && brick.spawner?.x !== undefined)
    .map(brick => ({ event: { ...brick.spawner }, spawnKey: regionKey(regions.get(brick.id)), brick }));
}

function renderSpawnLinks(templates) {
  const svg = $('#spawn-links');
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${previewGame.width} ${previewGame.height}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  for (const { event, spawnKey, brick } of templates) {
    if (!selectedBricks.has(spawnKey)) continue;
    const point = previewGame.campaignEventPoint(event.x, event.y);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    for (const [name, value] of Object.entries({ x1: brick.x + brick.w / 2, y1: brick.y + brick.h / 2, x2: point.x, y2: point.y })) line.setAttribute(name, value);
    svg.append(line);
  }
}

function renderSpawnRegions(draft = null) {
  const svg = $('#spawn-regions'), ns = 'http://www.w3.org/2000/svg';
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${previewGame.width} ${previewGame.height}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  const renderRegion = (key, source, label, editable) => {
    const spawn = draft?.spawnKey === key ? draft.spawn : source;
    const points = spawn.region.map(({ x, y }) => previewGame.campaignEventPoint(x, y));
    const polygon = document.createElementNS(ns, 'polygon');
    polygon.setAttribute('points', points.map(({ x, y }) => `${x},${y}`).join(' '));
    svg.append(polygon);
    if (readOnly() || !editable) return;
    points.forEach(({ x, y }, index) => {
      const handle = document.createElementNS(ns, 'circle');
      for (const [name, value] of Object.entries({ cx: x, cy: y, r: 8, class: 'spawn-region-vertex',
        tabindex: 0, 'data-spawn-key': key, 'data-vertex': index, role: 'button',
        'aria-label': `${label} spawn region vertex ${index + 1}` })) handle.setAttribute(name, value);
      handle.addEventListener('pointerdown', event => {
        if (event.button !== 0 || gesture) return;
        event.preventDefault(); event.stopPropagation();
        pausePreview();
        startGesture(event, { type: 'spawn-region', spawnKey: key, spawn, index, start: pointerPosition(event) });
      });
      handle.addEventListener('keydown', event => {
        const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (!direction) return;
        event.preventDefault(); event.stopPropagation();
        finishSpawnRegionEdit(key, index, moveSpawnRegionVertex(spawn, index, placementStep(direction)));
      });
      svg.append(handle);
    });
  };
  const regions = brickEditRegions(previewGame.bricks);
  for (const brick of previewGame.bricks) {
    if (brick.absorbedBy !== null || !brick.spawner?.region) continue;
    const key = regionKey(regions.get(brick.id));
    if (selectedBricks.has(key)) renderRegion(key, brick.spawner, `Brick ${brick.id + 1}`, !immutableBrick(brick.kind));
  }
  for (const index of selectedEvents) {
    const event = level.events[index];
    if (event?.region) renderRegion(`event:${index}`, event, `Event ${index + 1}`, true);
  }
}

function moveSpawnRegionVertex(spawn, index, delta) {
  const region = spawn.region.map((node, i) => i !== index ? node : {
    x: Math.max(0, Math.min(1, node.x + delta.x)),
    y: Math.max(0, Math.min(1, node.y + delta.y)),
  });
  return { ...spawn, region };
}

function finishSpawnRegionEdit(key, index, spawn) {
  if (spawn) {
    attempt(() => {
      if (!key.startsWith('event:')) return saveSpawnTemplate(key, spawn);
      if (readOnly()) return;
      const eventIndex = Number(key.slice('event:'.length));
      const events = level.events.map((event, i) => i === eventIndex ? spawn : event);
      level = validateDraft({ ...level, events });
      markChanged();
    });
    renderBoard();
  } else renderSpawnRegions();
  $('#spawn-regions').querySelector(`[data-spawn-key="${key}"][data-vertex="${index}"]`)?.focus({ preventScroll: true });
}

function spawnTemplate(key) {
  const template = spawnTemplates().find(item => item.spawnKey === key);
  if (!template) throw new Error('Select a spawning brick with a fixed location.');
  return template;
}

function saveSpawnTemplate(key, spawn, removeIndex = null) {
  if (readOnly()) return;
  const regions = brickEditRegions(previewGame.bricks);
  const brick = previewGame.bricks.find(item => item.absorbedBy === null && regionKey(regions.get(item.id)) === key);
  if (!brick?.spawner || immutableBrick(brick.kind)) throw new Error('Select one editable spawning brick first.');
  const { initiallyActive } = brick.spawner;
  const entries = previewGame.bricks.filter(member => member.id === brick.id || member.initialOwner === brick.id)
    .map(member => ({ ...brickEntry(brick, regions.get(member.id)), spawner: { ...spawn, initiallyActive } }));
  const keys = new Set(entries.map(regionKey));
  const events = removeIndex === null ? level.events : level.events.filter((_, index) => index !== removeIndex);
  level = validateDraft({ ...level, events,
    brickTypes: [...(level.brickTypes ?? []).filter(entry => !keys.has(regionKey(entry))), ...entries] });
  markChanged();
}

function updateSpawnTemplateDraft(key, spawn, draft = level) {
  const regions = brickEditRegions(previewGame.bricks);
  const { brick } = spawnTemplate(key);
  const entries = previewGame.bricks.filter(member => member.id === brick.id || member.initialOwner === brick.id)
    .map(member => ({ ...brickEntry(brick, regions.get(member.id)), spawner: { ...spawn } }));
  const keys = new Set(entries.map(regionKey));
  draft.brickTypes = [...(draft.brickTypes ?? []).filter(entry => !keys.has(regionKey(entry))), ...entries];
}

function connectSpawn(index) {
  const event = level.events[index];
  if (!event || connectingSpawn === null) throw new Error('Choose a placed object to connect.');
  if (event.track) throw new Error('Detach the object from its Cat Track before connecting it to a spawning brick.');
  if (event.random || event.group) throw new Error('Connect requires a single object at a fixed location.');
  const key = connectingSpawn, { time, spawnPercent, ...spawn } = event;
  saveSpawnTemplate(key, spawn, index);
  connectingSpawn = null;
  setSelection([], [key]);
  message('Object connected as a spawn-only template. It no longer appears on its old schedule.');
}

function placementGrid() {
  if (!$('#discretize-xy').checked) return null;
  const area = $('#playable-area'), rect = area.getBoundingClientRect();
  const spacing = parseFloat(getComputedStyle(area).backgroundSize);
  return { width: rect.width, height: rect.height, left: area.clientLeft, top: area.clientTop, spacing };
}

function renderPlacementGuides() {
  const spacing = 18 * Number($('#coordinate-discretization').value);
  board.style.setProperty('--grid-spacing', `${spacing}px`);
  const area = $('#playable-area'), overlay = $('#full-grid-overlay');
  const areaRect = area.getBoundingClientRect(), boardRect = board.getBoundingClientRect();
  overlay.hidden = !$('#full-grid').checked;
  overlay.style.backgroundPosition = `${areaRect.left - boardRect.left - board.clientLeft + area.clientLeft + spacing / 2}px ${areaRect.top - boardRect.top - board.clientTop + area.clientTop + spacing / 2}px`;
  const guides = $('#centerline-guides'), b = previewGame.bounds();
  guides.hidden = !$('#centerlines').checked;
  guides.setAttribute('viewBox', `0 0 ${previewGame.width} ${previewGame.height}`);
  guides.replaceChildren();
  if (!guides.hidden) {
    for (const coordinates of [
      { x1: (b.left + b.right) / 2, x2: (b.left + b.right) / 2, y1: 0, y2: previewGame.height },
      { x1: 0, x2: previewGame.width, y1: (b.top + b.bottom) / 2, y2: (b.top + b.bottom) / 2 },
    ]) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      for (const [name, value] of Object.entries(coordinates)) line.setAttribute(name, value);
      guides.append(line);
    }
  }
}

function placementPosition(x, y, { constrain = true, centerlines = true, boundary = false } = {}) {
  const grid = placementGrid();
  const margins = boundary ? boundaryPlacementMargins(level.autoscroll?.length) : { x: 0, y: 0 };
  const clamped = (value, margin) => Math.max(-margin, Math.min(1 + margin, value));
  const snap = (value, length, border, margin) => {
    const first = border + grid.spacing / 2;
    if (boundary) {
      // Keep clicks on either side of the playable edge on that side of it.
      const min = value < 0 ? -margin : value > 1 ? 1 : 0;
      const max = value < 0 ? 0 : value > 1 ? 1 + margin : 1;
      const index = Math.round((value * length - first) / grid.spacing);
      const dot = (first + index * grid.spacing) / length;
      const choices = [min, max];
      if (dot >= min && dot <= max) choices.push(dot);
      if (centerlines && $('#centerlines').checked && min === 0 && max === 1) choices.push(.5);
      return choices.reduce((best, candidate) => Math.abs(value - candidate) < Math.abs(value - best) ? candidate : best);
    }
    const last = Math.max(0, Math.floor((length - border - first) / grid.spacing));
    const nearest = Math.round((value * length - first) / grid.spacing);
    const index = constrain ? Math.max(0, Math.min(last, nearest)) : nearest;
    const snapped = (first + index * grid.spacing) / length;
    return centerlines && $('#centerlines').checked && Math.abs(value - .5) <= Math.abs(value - snapped) ? .5 : snapped;
  };
  if (!grid) return { x: clamped(x, margins.x), y: clamped(y, margins.y) };
  const point = previewGame.campaignEventCoordinates(x, y);
  const displayed = previewGame.landscapePortrait ? { x: margins.y, y: margins.x } : margins;
  const position = previewGame.campaignSourceCoordinates(
    snap(point.x, grid.width, grid.left, displayed.x), snap(point.y, grid.height, grid.top, displayed.y));
  return boundary ? { x: clamped(position.x, margins.x), y: clamped(position.y, margins.y) } : position;
}

function placementStep(direction) {
  const grid = placementGrid();
  const origin = previewGame.campaignSourceCoordinates(0, 0);
  const point = previewGame.campaignSourceCoordinates(
    direction[0] * (grid ? grid.spacing / grid.width : .01),
    direction[1] * (grid ? grid.spacing / grid.height : .01));
  return { x: point.x - origin.x, y: point.y - origin.y };
}

function moveEvent(index, x, y) {
  if (readOnly()) return;
  const event = level.events[index];
  let point = placementPosition(x, y, { boundary: allowsBoundaryPlacement(event) });
  if (!event.group && event.kind === 'enemy' && ['wheel', 'snake', 'robo-cow'].includes(event.type)) point = snapWheel(point.x, point.y);
  delete event.random;
  delete event.randomCount;
  delete event.region;
  Object.assign(event, point);
}

function pointerPosition(event) {
  const rect = board.getBoundingClientRect(), b = previewGame.bounds();
  const x = (event.clientX - rect.left - board.clientLeft) / board.clientWidth * previewGame.width;
  const y = (event.clientY - rect.top - board.clientTop) / board.clientHeight * previewGame.height;
  return previewGame.campaignSourceCoordinates(
    (x - b.left) / (b.right - b.left), (y - b.top) / (b.bottom - b.top));
}

function eventPlacementPosition(event) {
  if (!event.random) return { x: event.x ?? .5, y: event.y ?? .5 };
  const camera = previewGame.camera(event.time), bounds = previewGame.bounds();
  const point = event.region ? previewGame.spawnRegionPreviewPoint(event.region)
    : { x: camera.x + camera.width / 2, y: camera.y + camera.height / 2 };
  return previewGame.campaignSourceCoordinates(
    (point.x - bounds.left) / (bounds.right - bounds.left),
    (point.y - bounds.top) / (bounds.bottom - bounds.top));
}

function sourcePlacementBounds() {
  const bounds = previewGame.bounds();
  return previewGame.landscapePortrait
    ? { left: bounds.top, right: bounds.bottom, top: bounds.left, bottom: bounds.right } : bounds;
}

function snapObstructionFrame(obstruction, bounds, handle = '') {
  const grid = placementGrid();
  const rotation = obstruction.rotation ?? 0;
  if (!grid || rotation % 90 !== 0) return obstruction;
  const quarterTurns = ((rotation / 90) % 4 + 4) % 4;
  const swapped = quarterTurns % 2 === 1;
  const directions = ['n', 'e', 's', 'w'];
  handle = [...handle].map(direction => directions[(directions.indexOf(direction) + quarterTurns) % 4]).join('');
  const geometry = obstructionGeometry(obstruction);
  const frameWidth = swapped ? geometry.height : geometry.width;
  const frameHeight = swapped ? geometry.width : geometry.height;
  const spanX = bounds.right - bounds.left, spanY = bounds.bottom - bounds.top;
  const options = { constrain: false, centerlines: false };
  const rawFirst = { x: obstruction.x - frameWidth / (2 * spanX), y: obstruction.y - frameHeight / (2 * spanY) };
  const rawLast = { x: obstruction.x + frameWidth / (2 * spanX), y: obstruction.y + frameHeight / (2 * spanY) };
  let first = placementPosition(rawFirst.x, rawFirst.y, options);
  let last = placementPosition(rawLast.x, rawLast.y, options);
  const horizontal = placementStep([1, 0]), vertical = placementStep([0, 1]);
  const stepX = Math.abs(horizontal.x) + Math.abs(vertical.x);
  const stepY = Math.abs(horizontal.y) + Math.abs(vertical.y);
  let cellsX = Math.round((last.x - first.x) / stepX);
  let cellsY = Math.round((last.y - first.y) / stepY);
  const circle = OBJECTS[obstruction.type].obstruction === 'circle';
  const pitchX = stepX * spanX, pitchY = stepY * spanY;
  const minCells = circle ? Math.ceil(1 / Math.min(pitchX, pitchY)) : 0;
  const maxCells = circle ? Math.floor(10000 / Math.max(pitchX, pitchY)) : Infinity;
  if (circle) {
    const ideal = Math.round((frameWidth / pitchX + frameHeight / pitchY) / 2);
    let best;
    for (let candidate = ideal - 1; candidate <= ideal + 1; candidate++) {
      const cells = Math.max(minCells, Math.min(maxCells, candidate));
      const corner = placementPosition(obstruction.x - cells * stepX / 2, obstruction.y - cells * stepY / 2, options);
      if (handle.includes('w')) corner.x = last.x - cells * stepX;
      else if (handle.includes('e')) corner.x = first.x;
      if (handle.includes('n')) corner.y = last.y - cells * stepY;
      else if (handle.includes('s')) corner.y = first.y;
      const cost = ((corner.x - rawFirst.x) / stepX) ** 2 + ((corner.x + cells * stepX - rawLast.x) / stepX) ** 2
        + ((corner.y - rawFirst.y) / stepY) ** 2 + ((corner.y + cells * stepY - rawLast.y) / stepY) ** 2;
      if (!best || cost < best.cost) best = { cells, corner, cost };
    }
    cellsX = cellsY = best.cells;
    first = best.corner;
    last = { x: first.x + cellsX * stepX, y: first.y + cellsY * stepY };
  }
  cellsX = Math.max(minCells, Math.ceil(1 / pitchX), Math.min(maxCells, Math.floor(10000 / pitchX), cellsX));
  cellsY = Math.max(minCells, Math.ceil(1 / pitchY), Math.min(maxCells, Math.floor(10000 / pitchY), cellsY));
  if (handle.includes('w')) first.x = last.x - cellsX * stepX;
  else last.x = first.x + cellsX * stepX;
  if (handle.includes('n')) first.y = last.y - cellsY * stepY;
  else last.y = first.y + cellsY * stepY;
  const fitCenter = (firstValue, lastValue, step) => {
    const center = (firstValue + lastValue) / 2;
    return center < 0 ? Math.ceil(-center / step) * step
      : center > 1 ? -Math.ceil((center - 1) / step) * step : 0;
  };
  const width = cellsX * pitchX;
  // A square screen grid can differ by a subpixel between axes after CSS layout.
  const height = circle ? width : cellsY * pitchY;
  return { ...obstruction, width: swapped ? height : width, height: swapped ? width : height,
    x: (first.x + last.x) / 2 + fitCenter(first.x, last.x, stepX),
    y: (first.y + last.y) / 2 + fitCenter(first.y, last.y, stepY) };
}

function resizedObstruction(origin, handle, dx, dy, bounds) {
  const geometry = obstructionGeometry(origin);
  const west = handle.includes('w'), east = handle.includes('e');
  const north = handle.includes('n'), south = handle.includes('s');
  const angle = (origin.rotation ?? 0) * Math.PI / 180;
  const localDx = dx * Math.cos(angle) + dy * Math.sin(angle);
  const localDy = -dx * Math.sin(angle) + dy * Math.cos(angle);
  let width = Math.max(1, Math.min(10000, geometry.width + (west ? -localDx : east ? localDx : 0)));
  let height = Math.max(1, Math.min(10000, geometry.height + (north ? -localDy : south ? localDy : 0)));
  if (OBJECTS[origin.type].obstruction === 'circle') {
    const horizontal = west || east, vertical = north || south;
    const changeX = width - geometry.width, changeY = height - geometry.height;
    const size = horizontal && (!vertical || Math.abs(changeX) >= Math.abs(changeY)) ? width : height;
    width = height = size;
  }
  const offsetX = (east ? 1 : west ? -1 : 0) * (width - geometry.width) / 2;
  const offsetY = (south ? 1 : north ? -1 : 0) * (height - geometry.height) / 2;
  const worldOffsetX = offsetX * Math.cos(angle) - offsetY * Math.sin(angle);
  const worldOffsetY = offsetX * Math.sin(angle) + offsetY * Math.cos(angle);
  const resized = { ...origin, width, height,
    x: Math.max(0, Math.min(1, origin.x + worldOffsetX / (bounds.right - bounds.left))),
    y: Math.max(0, Math.min(1, origin.y + worldOffsetY / (bounds.bottom - bounds.top))) };
  return $('#discretize-xy').checked ? snapObstructionFrame(resized, bounds, handle) : resized;
}

function startGesture(event, target) {
  if (readOnly() && ['marker', 'resize', 'spawn-template', 'koshi'].includes(target.type)) return;
  gesture = { ...target, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, additive: isAdditive(event), moved: false };
  if (target.type === 'marker' || target.type === 'spawn-template') {
    gesture.previousSelection = { events: [...selectedEvents], bricks: [...selectedBricks] };
  }
  if (target.type === 'marker') {
    // Pressing an unselected marker adds it (or replaces the selection) so the drag moves it with the group.
    if (!selectedEvents.has(target.index)) {
      gesture.added = true;
      if (gesture.additive) selectedEvents = new Set([...selectedEvents, target.index]);
      else { selectedEvents = new Set([target.index]); selectedBricks = new Set(); }
    }
    gesture.start = pointerPosition(event);
    gesture.origins = new Map(selectedList().map(index => [index, { ...level.events[index] }]));
    gesture.positions = new Map([...gesture.origins].map(([index, origin]) => [index, eventPlacementPosition(origin)]));
  }
  if (target.type === 'koshi') {
    gesture.start = pointerPosition(event);
    gesture.origin = level.koshiStart;
    gesture.point = { x: Number($('#koshi-x').value) / 100, y: Number($('#koshi-y').value) / 100 };
  }
  if (target.type === 'resize') {
    gesture.start = pointerPosition(event);
    gesture.origin = target.spawnKey ? spawnTemplate(target.spawnKey).event : { ...level.events[target.index] };
    if (target.spawnKey) gesture.baseLevel = { ...level };
  }
  if (target.type === 'spawn-template') {
    selectedEvents = new Set(); selectedBricks = new Set([target.spawnKey]);
    gesture.start = pointerPosition(event);
    gesture.origin = spawnTemplate(target.spawnKey).event;
    gesture.baseLevel = { ...level };
  }
  board.setPointerCapture(event.pointerId);
}

function boxBounds(event) {
  return {
    left: Math.min(gesture.startX, event.clientX), right: Math.max(gesture.startX, event.clientX),
    top: Math.min(gesture.startY, event.clientY), bottom: Math.max(gesture.startY, event.clientY),
  };
}

function drawBox(event) {
  const box = boxBounds(event), rect = board.getBoundingClientRect();
  const style = $('#selection-box').style;
  style.left = `${box.left - rect.left - board.clientLeft}px`; style.top = `${box.top - rect.top - board.clientTop}px`;
  style.width = `${box.right - box.left}px`; style.height = `${box.bottom - box.top}px`;
  $('#selection-box').hidden = false;
}

function boxSelect(event) {
  const box = boxBounds(event);
  const boardBounds = board.getBoundingClientRect();
  const selectedParts = new Set(previewGame.brickParts().filter(part => {
    const left = boardBounds.left + board.clientLeft + part.x / previewGame.width * board.clientWidth;
    const top = boardBounds.top + board.clientTop + part.y / previewGame.height * board.clientHeight;
    return left < box.right && left + part.w / previewGame.width * board.clientWidth > box.left
      && top < box.bottom && top + part.h / previewGame.height * board.clientHeight > box.top;
  }).map(part => part.id));
  const bricks = [...board.querySelectorAll('.editor-brick')].filter(element => {
    return selectedParts.has(Number(element.dataset.id));
  }).map(element => element.dataset.region);
  const events = [...board.querySelectorAll('.marker[data-index]')].filter(element => {
    if (element.hidden) return false;
    const r = element.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  }).map(element => Number(element.dataset.index));
  if (gesture.additive) setSelection([...selectedEvents, ...events], [...selectedBricks, ...bricks]);
  else setSelection(events, bricks);
}

function placeAt(event) {
  if (readOnly()) return;
  if (activeCategory === 'tracks') {
    message('Choose Draw replacement nodes to place a track, or drag an existing track node.');
    return;
  }
  if (activeCategory === 'terrain') {
    if (!terrainDrawing) return;
    attempt(() => {
      const point = pointerPosition(event);
      terrainDrawNodes = [...terrainDrawNodes, placementPosition(point.x, point.y, { boundary: true })];
      renderBoard();
    });
    return;
  }
  if (activeCategory === 'brick') {
    message('Select a boundary brick to edit it, or choose another category to place objects.');
    return;
  }
  const point = pointerPosition(event);
  const boundary = placingBoundaryEvent();
  if (!boundary && (point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1)) {
    message('Place objects inside the dotted playable area, not on bricks.', true); return;
  }
  if (activeCategory === 'koshi') {
    attempt(() => saveKoshiStart(placementPosition(point.x, point.y)));
    return;
  }
  if (!form.reportValidity()) return;
  attempt(() => {
    const item = { ...readEvent(), time: discretePreviewTime(Number($('#timeline').value)),
      ...placementPosition(point.x, point.y, { boundary }) };
    if (!item.random && !item.group && item.kind === 'enemy' && ['wheel', 'snake', 'robo-cow'].includes(item.type)) Object.assign(item, snapWheel(item.x, item.y));
    level = validateDraft({ ...level, events: [...level.events, item] });
    markChanged(); setSelection([level.events.length - 1], [], true);
    message(`Placed ${description(item)} at ${item.time}s. Click again to place another, or edit this object's details in the inspector.`);
  });
}

function placingBoundaryEvent() {
  return ['enemy', 'item'].includes(activeCategory) && $('#event-location').value === 'fixed'
    && allowsBoundaryPlacement({
      kind: activeCategory, type: $('#event-type').value, group: $('#event-formation').value !== 'single',
    });
}

board.addEventListener('pointerdown', event => {
  if (event.button !== 0 || gesture) return;
  const brick = event.target.closest('.editor-brick');
  startGesture(event, brick ? { type: 'brick', key: brick.dataset.region } : { type: 'board' });
});
board.addEventListener('pointermove', event => {
  if (!gesture || gesture.pointerId !== event.pointerId) return;
  if (!gesture.moved && Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) < 5) return;
  gesture.moved = true;
  if (gesture.type === 'spawn-region') {
    const point = pointerPosition(event), { spawn, index, start, spawnKey } = gesture;
    gesture.draft = moveSpawnRegionVertex(spawn, index, { x: point.x - start.x, y: point.y - start.y });
    renderSpawnRegions({ spawnKey, spawn: gesture.draft });
  } else if (gesture.type === 'koshi') {
    const point = pointerPosition(event);
    level = { ...level, koshiStart: placementPosition(
      gesture.point.x + point.x - gesture.start.x, gesture.point.y + point.y - gesture.start.y) };
    renderBoard();
  } else if (gesture.type === 'resize') {
    const point = pointerPosition(event), sourceBounds = sourcePlacementBounds();
    const resized = resizedObstruction(gesture.origin, gesture.handle,
      (point.x - gesture.start.x) * (sourceBounds.right - sourceBounds.left),
      (point.y - gesture.start.y) * (sourceBounds.bottom - sourceBounds.top), sourceBounds);
    if (gesture.spawnKey) {
      gesture.draft = resized;
      updateSpawnTemplateDraft(gesture.spawnKey, resized);
    } else level.events[gesture.index] = resized;
    renderBoard();
  } else if (gesture.type === 'spawn-template') {
    const point = pointerPosition(event);
    const spawn = { ...gesture.origin, ...placementPosition(
      gesture.origin.x + point.x - gesture.start.x, gesture.origin.y + point.y - gesture.start.y,
      { boundary: allowsBoundaryPlacement(gesture.origin) }) };
    if (spawn.kind === 'enemy' && ['wheel', 'snake', 'robo-cow'].includes(spawn.type)) Object.assign(spawn, snapWheel(spawn.x, spawn.y));
    gesture.draft = spawn;
    updateSpawnTemplateDraft(gesture.spawnKey, spawn);
    renderBoard();
  } else if (gesture.type === 'marker') {
    const point = pointerPosition(event);
    for (const [index, origin] of gesture.positions) moveEvent(index, origin.x + point.x - gesture.start.x, origin.y + point.y - gesture.start.y);
    renderBoard();
  } else drawBox(event);
});
board.addEventListener('pointerup', event => {
  if (!gesture || gesture.pointerId !== event.pointerId) return;
  if (board.hasPointerCapture(event.pointerId)) board.releasePointerCapture(event.pointerId);
  $('#selection-box').hidden = true;
  const current = gesture;
  if (current.type === 'spawn-region') {
    gesture = null;
    finishSpawnRegionEdit(current.spawnKey, current.index, current.draft);
    return;
  }
  if (current.type === 'koshi') {
    gesture = null;
    if (current.moved) attempt(() => saveKoshiStart(level.koshiStart));
    else render();
    $('#koshi-start-marker').focus({ preventScroll: true });
    return;
  }
  if (current.spawnKey) {
    gesture = null;
    level = current.baseLevel;
    attempt(() => {
      if (current.moved) saveSpawnTemplate(current.spawnKey, current.draft);
    });
    if (!current.moved && pickOverlappingMarker(event, null, current.additive, current.previousSelection)) return;
    setSelection([], [current.spawnKey]); focusSpawnTemplate(current.spawnKey);
    return;
  }
  if (current.type === 'resize') {
    gesture = null;
    attempt(() => {
      try { level = validateDraft(level); }
      catch (error) { level.events[current.index] = current.origin; throw error; }
      if (current.moved) markChanged();
      message('Obstruction resized. Numeric dimensions are available in the inspector.');
    });
    setSelection(); focusMarker(current.index);
    return;
  }
  if (current.type === 'marker') {
    gesture = null;
    if (!current.moved && pickOverlappingMarker(event, null, current.additive, current.previousSelection)) return;
    timelineDetailIndex = current.index;
    if (current.moved) { markChanged(); setSelection(); message(`Moved ${plural(current.origins.size, 'event')}.`); }
    else if (current.added || !current.additive) setSelection(current.additive ? selectedEvents : [current.index], current.additive ? selectedBricks : []);
    else setSelection(toggled(selectedEvents, current.index));
    focusMarker(current.index);
    return;
  }
  if (current.moved) boxSelect(event);
  gesture = null;
  if (current.moved) { board.focus({ preventScroll: true }); return; }
  const drawTerrain = activeCategory === 'terrain' && terrainDrawing;
  if (!current.additive && (drawTerrain || current.type === 'brick' && placing && placingBoundaryEvent())) placeAt(event);
  else if (current.type === 'brick') { choose('brick', current.key, current.additive); focusBrick(current.key); }
  else if (placing && !current.additive) placeAt(event);
  else { if (!current.additive) setSelection([], []); board.focus({ preventScroll: true }); }
});
board.addEventListener('pointercancel', () => {
  if (gesture?.type === 'spawn-region') {
    const { spawnKey, index } = gesture;
    gesture = null;
    finishSpawnRegionEdit(spawnKey, index); return;
  }
  if (gesture?.type === 'koshi') {
    if (gesture.origin === undefined) delete level.koshiStart;
    else level.koshiStart = gesture.origin;
    gesture = null; render(); return;
  }
  if (gesture?.spawnKey) {
    level = gesture.baseLevel;
    gesture = null; render(); return;
  }
  if (gesture?.type === 'resize') {
    level.events[gesture.index] = gesture.origin;
    gesture = null; render();
    return;
  }
  if (gesture?.origins) for (const [index, origin] of gesture.origins) level.events[index] = origin;
  gesture = null; $('#selection-box').hidden = true; markChanged(); render();
});
board.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (gesture?.type === 'spawn-region') {
      if (board.hasPointerCapture(gesture.pointerId)) board.releasePointerCapture(gesture.pointerId);
      gesture = null;
    }
    connectingSpawn = null; trackObjectAction = null; obstructionTool = null; syncObstructionTool();
    setSelection([], []); board.focus({ preventScroll: true });
  }
  else if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); deleteSelected(); board.focus({ preventScroll: true }); }
  else if (event.key.toLowerCase() === 'a' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); selectAll(); }
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || (!trackObjectAction && !obstructionTool)) return;
  event.preventDefault();
  const cancelledTrack = Boolean(trackObjectAction);
  trackObjectAction = null; obstructionTool = null; syncObstructionTool(); render();
  message(cancelledTrack ? 'Track object picking cancelled.' : 'Obstruction texture tool cancelled.');
});
function startPlacement() {
  if (readOnly()) return;
  placing = true; setSelection([], []);
}
function syncTool() {
  board.dataset.tool = placing ? 'place' : 'select';
  $('#place-mode').setAttribute('aria-pressed', String(placing));
  $('#select-mode').setAttribute('aria-pressed', String(!placing));
  syncObstructionTool();
}
function syncObstructionTool() {
  board.dataset.obstructionTool = obstructionTool ?? '';
  $('#obstruction-eyedropper').setAttribute('aria-pressed', String(obstructionTool === 'sample'));
  $('#obstruction-paint').setAttribute('aria-pressed', String(obstructionTool === 'paint'));
  $('#obstruction-eyedropper').disabled = readOnly();
  $('#obstruction-paint').disabled = readOnly() || !obstructionTexture;
  const swatch = $('#obstruction-texture-swatch');
  const context = swatch.getContext('2d');
  if (!context) throw new Error('Could not draw the obstruction texture preview.');
  context.clearRect(0, 0, swatch.width, swatch.height);
  context.fillStyle = obstructionTexture?.color ?? '#263844';
  context.fillRect(0, 0, swatch.width, swatch.height);
  if (obstructionTexture && obstructionTexture.pattern !== 'solid') {
    context.fillStyle = obstructionTexture.patternColor;
    if (obstructionTexture.pattern === 'polka-dots') {
      for (let y = 4; y < swatch.height; y += 9) for (let x = 4; x < swatch.width; x += 9) {
        context.beginPath(); context.arc(x, y, 2, 0, Math.PI * 2); context.fill();
      }
    } else if (obstructionTexture.pattern === 'stripes') {
      context.save(); context.rotate(-Math.PI / 4);
      for (let x = -swatch.height; x < swatch.width + swatch.height; x += 9) context.fillRect(x, -swatch.height, 4, swatch.height * 3);
      context.restore();
    } else if (obstructionTexture.pattern === 'checkered') {
      for (let y = 0; y < swatch.height; y += 7) for (let x = 0; x < swatch.width; x += 7) {
        if ((x + y) % 14 === 0) context.fillRect(x, y, 7, 7);
      }
    }
  }
  context.strokeStyle = '#ffffffbb'; context.lineWidth = 1; context.strokeRect(.5, .5, swatch.width - 1, swatch.height - 1);
  swatch.setAttribute('aria-label', obstructionTexture
    ? `Stored ${obstructionTexture.pattern} obstruction texture, ${obstructionTexture.color} base, ${obstructionTexture.patternColor} pattern`
    : 'No obstruction texture stored');
}
function handleObstructionTool(index, spawnKey, event) {
  if (!event || event.kind !== 'object' || !OBJECTS[event.type]?.obstruction) {
    message('Choose an obstruction to sample or paint.', true);
    return true;
  }
  if (obstructionTool === 'sample') {
    obstructionTexture = {
      color: event.color ?? OBJECTS[event.type].color,
      pattern: event.pattern ?? 'solid',
      patternColor: event.patternColor ?? '#dbe6ed',
    };
    obstructionTool = null;
    syncObstructionTool();
    message('Obstruction texture sampled. Select the paint can to apply it.');
    return true;
  }
  if (obstructionTool === 'paint' && obstructionTexture) attempt(() => {
    const updated = { ...event, ...obstructionTexture };
    if (spawnKey) saveSpawnTemplate(spawnKey, updated);
    else {
      const events = level.events.map((item, itemIndex) => itemIndex === index ? updated : item);
      level = validateDraft({ ...level, events });
      markChanged();
      setSelection([index], []);
    }
    renderBoard();
    message('Obstruction texture applied.');
  });
  return true;
}
$('#obstruction-eyedropper').addEventListener('click', () => {
  if (readOnly()) return;
  obstructionTool = obstructionTool === 'sample' ? null : 'sample';
  placing = false; syncTool();
  message(obstructionTool ? 'Click an obstruction to sample its texture. Escape cancels.' : 'Texture sampling cancelled.');
});
$('#obstruction-paint').addEventListener('click', () => {
  if (readOnly() || !obstructionTexture) return;
  obstructionTool = obstructionTool === 'paint' ? null : 'paint';
  placing = false; syncTool();
  message(obstructionTool ? 'Click obstructions to apply the stored texture. Escape cancels.' : 'Texture painting cancelled.');
});
$('#inspector-access').addEventListener('change', () => {
  if (readOnly()) return;
  if (selectedEvents.size) return;
  placing = true;
  syncTool();
}, true);
$('#place-mode').addEventListener('click', startPlacement);
$('#select-mode').addEventListener('click', () => { placing = false; render(); });
$('#select-all').addEventListener('click', selectAll);
$('#clear-selection').addEventListener('click', () => {
  if (activeCategory === 'tracks' && !trackDrawing) { selectedTrackId = ''; populateTrackForm(); }
  if (activeCategory === 'terrain' && !terrainDrawing) { selectedTerrainId = ''; populateTerrainForm(); }
  setSelection([], []);
});
$('#discretize-selection').addEventListener('click', () => attempt(() => transformSelection('discretize')));
$('#symmetrize-vert').addEventListener('click', () => attempt(() => transformSelection('vertical')));
$('#symmetrize-horiz').addEventListener('click', () => attempt(() => transformSelection('horizontal')));
function brickEntry(brick, region) {
  if (immutableBrick(brick.kind)) return { ...region, kind: brick.kind,
    ...(brick.kind === 'goal' && brick.goalTeam ? { goalTeam: brick.goalTeam } : {}) };
  return { ...region, kind: brick.kind, crumbler: brick.crumbler ?? null, warped: brick.warped ?? null,
    slimed: Boolean(brick.slimed), slimeColor: brick.slimeColor ?? 'green', springs: Boolean(brick.springs),
    spikes: Boolean(brick.spikes), conveyor: Boolean(brick.conveyor), conveyorDirection: brick.conveyorDirection ?? 'clockwise',
    portal: brick.portal ?? null, toggle: brick.toggle ?? null, power: Boolean(brick.power), spawner: brick.spawner ? { ...brick.spawner } : null, boost: Boolean(brick.boost), turret: brick.turret ?? null, hazard: brick.hazard ? { ...brick.hazard } : null };
}
function saveBrick(event) {
  attempt(() => {
    if (event.target.id === 'brick-spawn-item') resetObstructionSize('brick-spawn');
    const regions = brickEditRegions(previewGame.bricks);
    const targets = previewGame.bricks.map(brick => ({ brick, region: regions.get(brick.id) })).filter(({ brick, region }) => brick.absorbedBy === null && selectedBricks.has(regionKey(region)));
    if (!targets.length) throw new Error('Select a brick before changing its attributes.');
    const id = event.target.id;
    const number = selector => $(selector).value === '' ? null : Number($(selector).value);
    // Only the changed control is applied, so mixed values in other controls are preserved.
    const entries = targets.flatMap(({ brick, region }) => {
      const entry = brickEntry(brick, region);
      if (immutableBrick(brick.kind) && id !== 'brick-kind' && !(brick.kind === 'goal' && id === 'brick-goal-team')) throw new Error('Cinder and Goal bricks cannot have modifiers or contact surfaces. Change the brick type first.');
      if (id === 'brick-plain') for (const attribute of CONTACT_SURFACES) entry[attribute] = ['portal', 'spawner', 'turret', 'hazard'].includes(attribute) ? null : false;
      if (id === 'brick-conveyor-direction' && $('#brick-conveyor-direction').value !== MIXED) entry.conveyorDirection = $('#brick-conveyor-direction').value;
      if (id === 'brick-slime-color' && $('#brick-slime-color').value !== MIXED) entry.slimeColor = $('#brick-slime-color').value;
      if (id === 'brick-kind' && $('#brick-kind').value !== MIXED) entry.kind = $('#brick-kind').value;
      if (id === 'brick-goal-team' && $('#brick-goal-team').value !== MIXED) {
        if ($('#brick-goal-team').value === 'none') delete entry.goalTeam;
        else entry.goalTeam = $('#brick-goal-team').value;
      }
      if (id === 'brick-turret-type' && $('#brick-turret-type').value !== MIXED && $('#brick-turret-type').value) entry.turret = $('#brick-turret-type').value;
      if (id === 'brick-hazard-type' && $('#brick-hazard-type').value !== MIXED) {
        const type = $('#brick-hazard-type').value;
        entry.hazard = { ...entry.hazard, type };
        if (!globalThis.KoshiGame.HAZARDS[type].interval) delete entry.hazard.interval;
        if (!globalThis.KoshiGame.HAZARDS[type].appearance) for (const field of ['color', 'pattern', 'patternColor']) delete entry.hazard[field];
      }
      for (const field of ['color', 'pattern', 'patternColor']) {
        if (id === `brick-hazard-${field}` && entry.hazard && globalThis.KoshiGame.HAZARDS[entry.hazard.type].appearance
          && $(`#${id}`).value !== MIXED) entry.hazard[field] = $(`#${id}`).value;
      }
      if (id === 'brick-hazard-power' && entry.hazard && $('#brick-hazard-power').value !== MIXED) {
        entry.hazard.power = $('#brick-hazard-power').value === 'none' ? null : $('#brick-hazard-power').value;
      }
      if (id === 'brick-hazard-interval' && entry.hazard && globalThis.KoshiGame.HAZARDS[entry.hazard.type].interval) {
        if (number('#brick-hazard-interval') === null) throw new Error('Enter a hazard shot interval in seconds.');
        entry.hazard.interval = number('#brick-hazard-interval');
      }
      if (id === 'brick-crumbler') entry.crumbler = $('#brick-crumbler').checked ? entry.crumbler ?? number('#brick-uses') ?? 5 : null;
      if (id === 'brick-uses' && entry.crumbler && number('#brick-uses') !== null) entry.crumbler = number('#brick-uses');
      if (id === 'brick-warped') entry.warped = $('#brick-warped').checked ? entry.warped ?? 15 : null;
      if (id === 'brick-toggle') entry.toggle = $('#brick-toggle').checked ? Number($('#brick-toggle-clicks').value || 1) : null;
      if (id === 'brick-power') entry.power = $('#brick-power').checked;
      if (id === 'brick-toggle-clicks' && $('#brick-toggle-clicks').value !== MIXED) entry.toggle = Number($('#brick-toggle-clicks').value);
      if (id === 'brick-portal-color' && $('#brick-portal-color').value !== MIXED) entry.portal = $('#brick-portal-color').value;
      if (id === 'brick-spawn-item' && $('#brick-spawn-item').value !== MIXED) {
        const [kind, type] = $('#brick-spawn-item').value.split(':');
        const previous = entry.spawner;
        const position = previous?.region ? { region: previous.region }
          : previous?.x === undefined ? {} : { x: previous.x, y: previous.y };
        entry.spawner = { kind, type, ...position };
        if (previous?.initiallyActive !== undefined) entry.spawner.initiallyActive = previous.initiallyActive;
        if (kind === 'food') entry.spawner.lifetime = number('#brick-spawn-lifetime') ?? 15;
        else if (['item', 'weapon'].includes(kind) && ['item', 'weapon'].includes(previous?.kind) && previous.lifetime != null) {
          entry.spawner.lifetime = previous.lifetime;
        }
        if (kind === 'enemy') entry.spawner.shield = $('#brick-spawn-shield').value === 'none' || !$('#brick-spawn-shield').value ? null : $('#brick-spawn-shield').value;
      }
      if (id === 'brick-spawn-initial-state' && entry.spawner) {
        const state = $('#brick-spawn-initial-state').value;
        if (state === 'inactive') entry.spawner.initiallyActive = false;
        else if (state === 'active') delete entry.spawner.initiallyActive;
      }
      if (id === 'brick-spawn-shield' && entry.spawner?.kind === 'enemy' && $('#brick-spawn-shield').value !== MIXED) entry.spawner.shield = $('#brick-spawn-shield').value === 'none' ? null : $('#brick-spawn-shield').value;
      if (id === 'brick-spawn-crab-direction' && entry.spawner?.kind === 'enemy' && entry.spawner.type === 'robo-crab'
        && $('#brick-spawn-crab-direction').value !== MIXED) {
        if ($('#brick-spawn-crab-direction').value === 'random') delete entry.spawner.crabDirection;
        else entry.spawner.crabDirection = $('#brick-spawn-crab-direction').value;
      }
      if (id === 'brick-spawn-lifetime' && ['food', 'item', 'weapon'].includes(entry.spawner?.kind)) {
        const lifetime = number('#brick-spawn-lifetime');
        if (lifetime !== null) entry.spawner.lifetime = lifetime;
        else if (entry.spawner.kind === 'food') throw new Error('Food needs a lifetime in seconds.');
        else delete entry.spawner.lifetime;
      }
      if (entry.spawner && ['brick-spawn-fixed', 'brick-spawn-x', 'brick-spawn-y'].includes(id)) {
        if (id === 'brick-spawn-fixed' && !$('#brick-spawn-fixed').checked) {
          delete entry.spawner.x; delete entry.spawner.y;
        } else {
          for (const field of id === 'brick-spawn-fixed' ? ['x', 'y'] : [id.slice(12)]) {
            if ($(`#brick-spawn-${field}`).value === '') throw new Error('Enter both spawn coordinates.');
          }
          if (id === 'brick-spawn-fixed') {
            delete entry.spawner.region;
            entry.spawner.x = Number($('#brick-spawn-x').value) / 100;
            entry.spawner.y = Number($('#brick-spawn-y').value) / 100;
          } else entry.spawner[id.slice(12)] = Number($(`#${id}`).value) / 100;
        }
      }
      if (entry.spawner && id === 'brick-spawn-region') {
        if ($('#brick-spawn-region').checked) {
          delete entry.spawner.x; delete entry.spawner.y;
          entry.spawner.region ??= defaultSpawnRegion();
        } else delete entry.spawner.region;
      }
      const editedSurface = id === 'brick-portal-color' ? 'portal' : id === 'brick-spawn-item' ? 'spawner'
        : id === 'brick-turret-type' ? 'turret' : id === 'brick-hazard-type' ? 'hazard' : null;
      if (editedSurface && entry[editedSurface]) {
        for (const other of CONTACT_SURFACES) if (other !== editedSurface) entry[other] = ['portal', 'spawner', 'turret', 'hazard'].includes(other) ? null : false;
      }
      if (CONTACT_SURFACES.map(attribute => `brick-${attribute}`).includes(id)) {
        const attribute = id.slice(6);
        if (attribute === 'portal') entry.portal = $('#brick-portal').checked ? $('#brick-portal-color').value || 'red' : null;
        else if (attribute === 'spawner') {
          const [kind, type] = $('#brick-spawn-item').value.split(':');
          const initiallyActive = entry.spawner?.initiallyActive;
          entry.spawner = $('#brick-spawner').checked ? { kind, type, ...(kind === 'food' ? { lifetime: number('#brick-spawn-lifetime') ?? 15 } : {}) } : null;
          if (entry.spawner && initiallyActive !== undefined) entry.spawner.initiallyActive = initiallyActive;
          if (entry.spawner && ['item', 'weapon'].includes(kind) && number('#brick-spawn-lifetime') !== null) entry.spawner.lifetime = number('#brick-spawn-lifetime');
          if (entry.spawner?.kind === 'enemy') entry.spawner.shield = $('#brick-spawn-shield').value === 'none' || !$('#brick-spawn-shield').value ? null : $('#brick-spawn-shield').value;
        } else if (attribute === 'turret') entry.turret = $(`#${id}`).checked ? $('#brick-turret-type').value || 'laser' : null;
        else if (attribute === 'hazard') entry.hazard = $('#brick-hazard').checked ? { type: $('#brick-hazard-type').value || 'laser' } : null;
        else entry[attribute] = $(`#${id}`).checked;
        if (entry[attribute]) {
          for (const other of CONTACT_SURFACES) if (other !== attribute) entry[other] = ['portal', 'spawner', 'turret', 'hazard'].includes(other) ? null : false;
        }
      }
      if (['brick-spawn-item', 'brick-spawner'].includes(id) && entry.spawner?.kind === 'enemy' && entry.spawner.type === 'robo-crab'
        && ['horizontal', 'vertical'].includes($('#brick-spawn-crab-direction').value)) {
        entry.spawner.crabDirection = $('#brick-spawn-crab-direction').value;
      }
      if (entry.spawner?.kind === 'object' && OBJECTS[entry.spawner.type]?.holdsItem
        && ['brick-spawn-item', 'brick-spawner', 'brick-spawn-contains-item'].includes(id)) {
        const content = $('#brick-spawn-contains-item').value;
        if (content !== MIXED) entry.spawner.containsItem = content;
        else if (!entry.spawner.containsItem) entry.spawner.containsItem = brick.spawner?.containsItem ?? 'smiley-cookie';
      }
      if (entry.spawner?.kind === 'object' && OBJECTS[entry.spawner.type]?.obstruction) {
        if (id === 'brick-spawn-item' || id === 'brick-spawner') Object.assign(entry.spawner, readObstructionFields('brick-spawn'));
        if (id === 'brick-spawn-size-preset' && $('#brick-spawn-size-preset').value !== 'custom') {
          Object.assign(entry.spawner, obstructionPresetGeometry(entry.spawner.type, $('#brick-spawn-size-preset').value));
        }
        for (const field of ['color', 'pattern', 'patternColor']) {
          if (id === `brick-spawn-${field}` && $(`#${id}`).value !== MIXED) entry.spawner[field] = $(`#${id}`).value;
        }
        for (const field of ['width', 'height']) if (id === `brick-spawn-${field}`) {
          const fields = OBJECTS[entry.spawner.type].obstruction === 'circle' ? ['width', 'height'] : [field];
          for (const dimension of fields) {
            if ($(`#${id}`).value === '') delete entry.spawner[dimension];
            else entry.spawner[dimension] = Number($(`#${id}`).value);
          }
        }
        if (id === 'brick-spawn-rotation') {
          const rotation = Number($('#brick-spawn-rotation').value);
          if (rotation) entry.spawner.rotation = rotation;
          else delete entry.spawner.rotation;
        }
        updateObstructionModes(entry.spawner, 'brick-spawn', field => id === `brick-spawn-${field}`);
      }
      if (entry.kind !== 'goal') delete entry.goalTeam;
      if (immutableBrick(entry.kind)) for (const attribute of Object.keys(entry)) if (!['edge', 'start', 'end', 'kind', 'goalTeam'].includes(attribute)) delete entry[attribute];
      return previewGame.bricks.filter(member => member.id === brick.id || member.initialOwner === brick.id)
        .map(member => ({ ...entry, ...regions.get(member.id) }));
    });
    const keys = new Set(entries.map(regionKey));
    const overrides = (level.brickTypes ?? []).filter(entry => !keys.has(regionKey(entry)));
    level = validateDraft({ ...level, brickTypes: [...overrides, ...entries] });
    markChanged();
    message(`${entries.length === 1 ? 'Brick attributes' : `Attributes for ${entries.length} bricks`} saved. Export or playtest to use them.`);
  });
  // Re-render on success and failure so the inspector always reflects the saved level.
  renderBoard();
}
function combineBricks() {
  attempt(() => {
    const owners = previewGame.bricks.filter(brick => brick.absorbedBy === null && selectedBricks.has(regionKey(brick.region)));
    if (owners.length < 2) throw new Error('Select at least two adjacent bricks to combine.');
    const owner = owners.find(brick => brick.id === combineOwner);
    if (!owner) throw new Error('Choose a selected brick whose attributes the group inherits.');
    const ids = new Set(owners.map(brick => brick.id));
    const members = previewGame.bricks.filter(brick => ids.has(brick.id) || ids.has(brick.initialOwner)).map(brick => brick.id);
    const groups = (level.brickGroups ?? []).filter(group => !ids.has(group.owner));
    const entries = members.map(id => brickEntry(owner, previewGame.bricks[id].region));
    const keys = new Set(entries.map(regionKey));
    const candidate = { ...level, brickGroups: [...groups, { owner: owner.id, members }],
      brickTypes: [...(level.brickTypes ?? []).filter(entry => !keys.has(regionKey(entry))), ...entries] };
    if (owners.some(brick => immutableBrick(brick.kind)) && common(owners.map(brick => brick.kind)) === MIXED) throw new Error('Cinder and Goal blocks can combine only with blocks of the same kind.');
    level = validateDraft(candidate);
    markChanged(); setSelection([], [regionKey(owner.region)]);
    message(`Combined ${members.length} bricks using brick ${owner.id + 1}'s attributes.`);
  });
}

function splitBricks() {
  attempt(() => {
    const groups = (level.brickGroups ?? []).filter(group => selectedBricks.has(regionKey(previewGame.bricks[group.owner].region)));
    if (!groups.length) throw new Error('Select a combined brick to split.');
    const entries = groups.flatMap(group => group.members.map(id => brickEntry(previewGame.bricks[group.owner], previewGame.bricks[id].region)));
    const keys = new Set(entries.map(regionKey));
    level = validateDraft({ ...level, brickGroups: level.brickGroups.filter(group => !groups.includes(group)),
      brickTypes: [...(level.brickTypes ?? []).filter(entry => !keys.has(regionKey(entry))), ...entries] });
    markChanged(); setSelection([], entries.map(regionKey));
    message('Combined bricks split. Each retains the group\'s current attributes.');
  });
}
for (const selector of ['#brick-kind', '#brick-goal-team', '#brick-crumbler', '#brick-uses', '#brick-warped', '#brick-slimed', '#brick-slime-color', '#brick-springs', '#brick-spikes', '#brick-conveyor', '#brick-conveyor-direction', '#brick-portal', '#brick-portal-color', '#brick-toggle', '#brick-toggle-clicks', '#brick-power', '#brick-spawner', '#brick-spawn-item', '#brick-spawn-lifetime', '#brick-boost', '#brick-barrier', '#brick-turret', '#brick-turret-type', '#brick-hazard', '#brick-hazard-type', '#brick-hazard-power', '#brick-hazard-interval', '#brick-hazard-color', '#brick-hazard-pattern', '#brick-hazard-patternColor']) {
  $(selector).addEventListener('change', saveBrick);
}
for (const selector of ['#brick-spawn-initial-state', '#brick-spawn-fixed', '#brick-spawn-region', '#brick-spawn-x', '#brick-spawn-y']) $(selector).addEventListener('change', saveBrick);
$('#connect-spawn').addEventListener('click', () => attempt(() => {
  if (readOnly()) return;
  if (connectingSpawn !== null) {
    connectingSpawn = null; render(); message('Connection cancelled.'); return;
  }
  const regions = brickEditRegions(previewGame.bricks);
  const chosen = previewGame.bricks.filter(brick => brick.absorbedBy === null && selectedBricks.has(regionKey(regions.get(brick.id))));
  if (chosen.length !== 1 || !chosen[0].spawner) throw new Error('Select one spawning brick first.');
  connectingSpawn = regionKey(regions.get(chosen[0].id));
  placing = false; render();
  message('Click a placed object in the play area to convert it to this brick\'s spawn-only template. Escape cancels.');
}));
$('#combine-bricks').addEventListener('click', combineBricks);
$('#split-bricks').addEventListener('click', splitBricks);
$('#event-kind').addEventListener('change', () => {
  resetObstructionSize('event');
  const previousKind = $('#event-lifetime').dataset.kind;
  typeOptions();
  if (previousKind !== $('#event-kind').value) $('#event-lifetime').value = $('#event-kind').value === 'food' ? 8 : '';
  touched.add('#event-kind'); touched.add('#event-type');
  showCategory($('#event-kind').value);
  startPlacement();
});
$('#event-type').addEventListener('change', () => {
  resetObstructionSize('event');
  typeOptions($('#event-type').value);
  touched.add('#event-type');
  showCategory($('#event-kind').value);
  startPlacement();
});
for (const field of ['color', 'pattern', 'patternColor']) {
  $(`#event-${field}`).addEventListener('input', () => touched.add(`#event-${field}`));
  $(`#brick-spawn-${field}`).addEventListener('change', event => attempt(() => saveBrick(event)));
}
for (const field of ['width', 'height', 'rotation', 'destructible', 'spiked', 'keydoor', 'keydoor-keys', 'score-trigger', 'score-target']) {
  $(`#event-${field}`).addEventListener('input', () => touched.add(`#event-${field}`));
  $(`#brick-spawn-${field}`).addEventListener('change', saveBrick);
}
for (const prefix of ['event', 'brick-spawn']) for (const field of ['destructible', 'keydoor', 'score-trigger']) {
  $(`#${prefix}-${field}`).addEventListener('input', () => {
    const trigger = $(`#${prefix}-score-trigger`);
    const active = field === 'score-trigger' ? trigger.value !== 'none' && trigger.value !== MIXED : $(`#${prefix}-${field}`).checked;
    if (active) {
      for (const other of ['keydoor', 'destructible']) if (other !== field) {
        $(`#${prefix}-${other}`).checked = false;
        $(`#${prefix}-${other}`).indeterminate = false;
      }
      if (field !== 'score-trigger') trigger.value = 'none';
    }
    $(`#${prefix}-keydoor-keys-label`).hidden = !$(`#${prefix}-keydoor`).checked;
    showObstructionScoreTarget(prefix, trigger.value !== 'none' && trigger.value !== MIXED);
  });
}
for (const prefix of ['event', 'brick-spawn']) {
  $(`#${prefix}-size-preset`).addEventListener('change', event => {
    if (event.target.value === 'custom') return;
    const type = prefix === 'event' ? $('#event-type').value : $('#brick-spawn-item').value.split(':')[1];
    if (!OBJECTS[type]?.obstruction) return;
    const dimensions = obstructionPresetGeometry(type, event.target.value);
    $(`#${prefix}-width`).value = dimensions.width;
    $(`#${prefix}-height`).value = dimensions.height;
    if (prefix === 'event') {
      touched.add('#event-width'); touched.add('#event-height');
    } else saveBrick({ target: { id: 'brick-spawn-size-preset' } });
  });
}
$('#brick-spawn-shield').addEventListener('change', event => attempt(() => saveBrick(event)));
$('#brick-spawn-crab-direction').addEventListener('change', event => attempt(() => saveBrick(event)));
$('#brick-spawn-contains-item').addEventListener('change', event => attempt(() => saveBrick(event)));
$('#event-shield').addEventListener('change', () => touched.add('#event-shield'));
$('#event-crab-direction').addEventListener('change', () => touched.add('#event-crab-direction'));
$('#event-carries-item').addEventListener('change', () => touched.add('#event-carries-item'));
$('#event-contains-item').addEventListener('change', () => touched.add('#event-contains-item'));
for (const selector of ['#event-time', '#event-spawn-percent', '#event-lifetime', '#event-x', '#event-y', '#event-keys-required']) {
  $(selector).addEventListener('input', () => touched.add(selector));
}
for (const selector of ['#event-location', '#event-formation', '#event-trigger']) {
  $(selector).addEventListener('change', () => { touched.add(selector); updateEventPlacement(); });
}
for (const selector of ['#event-count-input', '#event-group-size', '#event-group-angle', '#event-random-count']) {
  $(selector).addEventListener('input', () => touched.add(selector));
}

function applyToSelected() {
  const value = selector => $(selector).value;
  const number = selector => touched.has(selector) && value(selector) !== '' ? Number(value(selector)) : null;
  const kind = touched.has('#event-kind') && value('#event-kind') !== MIXED ? value('#event-kind') : null;
  const type = touched.has('#event-type') && value('#event-type') !== MIXED ? value('#event-type') : null;
  const time = number('#event-time'), x = number('#event-x'), y = number('#event-y'), lifetime = number('#event-lifetime');
  const percent = number('#event-spawn-percent');
  const triggerChanged = touched.has('#event-trigger') && value('#event-trigger') !== MIXED;
  const appearanceChanged = triggerChanged || percent !== null;
  const lifetimeChanged = touched.has('#event-lifetime') && !$('#event-lifetime').disabled;
  const shieldChanged = touched.has('#event-shield') && value('#event-shield') !== MIXED;
  const directionChanged = touched.has('#event-crab-direction') && value('#event-crab-direction') !== MIXED;
  const carrierChanged = touched.has('#event-carries-item') && value('#event-carries-item') !== '__mixed-carried-item__';
  const contentChanged = touched.has('#event-contains-item') && value('#event-contains-item') !== MIXED;
  const keysChanged = touched.has('#event-keys-required') && !$('#event-keys-required').disabled;
  const textureFields = ['color', 'pattern', 'patternColor'].filter(field => touched.has(`#event-${field}`) && value(`#event-${field}`) !== MIXED);
  const sizeFields = ['width', 'height'].filter(field => touched.has(`#event-${field}`));
  const rotationChanged = touched.has('#event-rotation');
  const modeChanged = field => touched.has(`#event-${field}`);
  const obstructionModeChanged = ['destructible', 'spiked', 'keydoor', 'keydoor-keys', 'score-trigger', 'score-target'].some(modeChanged);
  const placementChanged = ['#event-location', '#event-formation', '#event-count-input', '#event-group-size', '#event-group-angle', '#event-random-count'].some(selector => touched.has(selector));
  if (!kind && !type && !appearanceChanged && !shieldChanged && !directionChanged && !carrierChanged && !contentChanged && !keysChanged && !lifetimeChanged && !textureFields.length && !sizeFields.length && !rotationChanged && !obstructionModeChanged && !placementChanged && [time, x, y].every(item => item === null)) throw new Error('Change at least one field to update the selected events.');
  const events = level.events.map((event, index) => {
    if (!selectedEvents.has(index)) return event;
    const next = { ...event };
    if (kind) next.kind = kind;
    if (type) next.type = type;
    if (time !== null) next.time = time;
    if (triggerChanged) {
      if (value('#event-trigger') === 'position') next.spawnPercent = percent
        ?? (value('#event-spawn-percent') !== '' ? Number(value('#event-spawn-percent')) : next.spawnPercent ?? 0);
      else { delete next.spawnPercent; next.time = Number(value('#event-time')); }
    } else if (percent !== null && next.spawnPercent !== undefined) next.spawnPercent = percent;
    if (x !== null) next.x = x / 100;
    if (y !== null) next.y = y / 100;
    if (touched.has('#event-location') && value('#event-location') !== MIXED) {
      const location = value('#event-location');
      if (location === 'region') next.region ??= defaultSpawnRegion();
      else delete next.region;
      if (location === 'random' || location === 'region') { next.random = true; delete next.x; delete next.y; }
      else { delete next.random; delete next.randomCount; next.x ??= .5; next.y ??= .5; }
    }
    if (touched.has('#event-formation') && value('#event-formation') !== MIXED) {
      if (value('#event-formation') === 'single') delete next.group;
      else {
        delete next.randomCount;
        next.group = { shape: value('#event-formation'), count: next.group?.count ?? Number(value('#event-count-input')),
          ...(next.group?.size !== undefined ? { size: next.group.size } : {}),
          ...(value('#event-formation') === 'line' ? { angle: Number(value('#event-group-angle')) } : {}) };
      }
    }
    if (touched.has('#event-random-count') && next.random && !next.group) {
      const count = Number(value('#event-random-count'));
      if (count > 1) next.randomCount = count;
      else delete next.randomCount;
    }
    if (next.group) {
      next.group = { ...next.group };
      if (touched.has('#event-count-input')) next.group.count = Number(value('#event-count-input'));
      if (touched.has('#event-group-size')) {
        if (value('#event-group-size') === '') delete next.group.size;
        else next.group.size = Number(value('#event-group-size')) / 100;
      }
      if (touched.has('#event-group-angle') && next.group.shape === 'line') next.group.angle = Number(value('#event-group-angle'));
    }
    if (next.kind === 'food') {
      if (lifetimeChanged && lifetime === null) throw new Error('Food needs a lifetime in seconds.');
      next.lifetime = lifetime ?? next.lifetime ?? 8;
    } else if (['item', 'weapon'].includes(next.kind)) {
      if (lifetimeChanged && lifetime !== null) next.lifetime = lifetime;
      else if (lifetimeChanged || (kind && event.kind !== kind)) delete next.lifetime;
    } else delete next.lifetime;
    if (next.kind !== 'enemy') delete next.shield;
    else if (shieldChanged) next.shield = value('#event-shield') === 'none' ? null : value('#event-shield');
    if (next.kind !== 'enemy' || next.type !== 'robo-crab') delete next.crabDirection;
    else if (directionChanged) {
      if (value('#event-crab-direction') === 'random') delete next.crabDirection;
      else next.crabDirection = value('#event-crab-direction');
    }
    if (next.kind !== 'enemy') {
      delete next.carriesItem; delete next.carriesCatBlock; delete next.carriesKey;
    } else if (carrierChanged) {
      delete next.carriesCatBlock; delete next.carriesKey;
      if (value('#event-carries-item')) next.carriesItem = value('#event-carries-item');
      else delete next.carriesItem;
    }
    if ((next.kind !== 'item' || next.type !== 'treasure-chest') && !(next.kind === 'object' && OBJECTS[next.type]?.obstruction && next.keydoor)) delete next.keysRequired;
    else if (next.kind === 'item' && next.type === 'treasure-chest' && keysChanged) next.keysRequired = Number(value('#event-keys-required'));
    if (next.kind !== 'object' || !OBJECTS[next.type]?.holdsItem) delete next.containsItem;
    else if (contentChanged || !next.containsItem) next.containsItem = value('#event-contains-item') || 'smiley-cookie';
    if (!next.random || next.group) delete next.randomCount;
    for (const field of ['color', 'pattern', 'patternColor']) {
      if (next.kind !== 'object' || !OBJECTS[next.type]?.obstruction) delete next[field];
      else if (textureFields.includes(field)) next[field] = value(`#event-${field}`);
    }
    if (next.kind !== 'object' || !OBJECTS[next.type]?.obstruction) {
      for (const field of ['width', 'height', 'rotation', 'destructible', 'spiked', 'keydoor', 'scoreTrigger']) delete next[field];
    } else {
      for (const field of sizeFields) {
        if (value(`#event-${field}`) === '') delete next[field];
        else next[field] = Number(value(`#event-${field}`));
      }
      if (OBJECTS[next.type].obstruction === 'circle' && sizeFields.length) {
        const cleared = sizeFields.some(field => value(`#event-${field}`) === '');
        const size = next.width ?? next.height;
        if (cleared || size === undefined) { delete next.width; delete next.height; }
        else next.width = next.height = size;
      }
      if (rotationChanged) {
        if (value('#event-rotation') === '') delete next.rotation;
        else next.rotation = obstructionRotation(value('#event-rotation'));
      }
      updateObstructionModes(next, 'event', modeChanged);
      if (type && OBJECTS[next.type].obstruction === 'circle') {
        const size = next.width ?? next.height;
        if (size !== undefined) next.width = next.height = size;
      }
    }
    if (!next.random && !next.group && next.kind === 'enemy' && ['wheel', 'snake', 'robo-cow'].includes(next.type)) Object.assign(next, snapWheel(next.x, next.y));
    return next;
  });
  level = validateDraft({ ...level, events });
  markChanged(); setSelection(selectedEvents, selectedBricks, placing); message(`Updated ${plural(selectedEvents.size, 'event')}.`);
}

function applyEventChanges() {
  if (readOnly() || !selectedEvents.size || !touched.size) return;
  attempt(() => {
    if (!form.checkValidity()) {
      form.reportValidity();
      throw new Error('Event settings contain an invalid value. Correct the highlighted field to apply your changes.');
    }
    applyToSelected();
  });
}
form.addEventListener('change', applyEventChanges);
form.addEventListener('submit', event => {
  event.preventDefault();
  applyEventChanges();
});
$('#new-event').addEventListener('click', () => {
  startPlacement();
  message('Placement mode is on. Click the playable area or enter coordinates and add an event.');
});
$('#duplicate-event').addEventListener('click', () => attempt(() => {
  const copies = selectedList().map(index => ({ ...level.events[index] }));
  level = validateDraft({ ...level, events: [...level.events, ...copies] });
  const first = level.events.length - copies.length;
  markChanged(); setSelection(copies.map((_, offset) => first + offset));
  message(`${copies.length === 1 ? 'Event' : `${copies.length} events`} duplicated at the same location and time. Drag the selection or edit its fields.`);
}));
function deleteSelected() {
  if (readOnly()) return;
  const count = selectedEvents.size;
  if (!count) return;
  level.events = level.events.filter((_, index) => !selectedEvents.has(index));
  markChanged(); setSelection([]); message(`${plural(count, 'event')} deleted.`);
}
$('#delete-event').addEventListener('click', deleteSelected);
for (const [selector, entries] of [
  ['#cat-block-trigger', Object.entries({
    spawn: 'Spawned pickup', carrier: 'Enemy carrier', chest: 'Treasure chest',
    time: 'Completion time', food: 'Minimum food points', enemyPoints: 'Minimum enemy points',
    goals: 'Minimum soccer goals', moves: 'Maximum moves', enemyMin: 'Minimum defeats by type',
    teamRace: 'Team Koshi scores first', teamEnemyMax: 'Maximum team Enemy goals', teamKoshiMin: 'Minimum team Koshi goals',
    enemyMax: 'Maximum defeats by type', enemiesMax: 'Maximum total defeats',
    noSwords: 'No weapon pickups', noHearts: 'No heart pickups',
    bricksMin: 'Minimum distinct bricks', bricksMax: 'Maximum distinct bricks',
    noSelect: 'Never select brick type', noTouch: 'Never touch brick type',
  })],
  ['#cat-block-enemy-type', Object.entries(CHARACTERS).filter(([type]) => !['koshi', 'tom'].includes(type))],
  ['#cat-block-brick-type', Object.entries(CAT_BRICK_TYPES)],
]) {
  for (const [value, text] of entries) {
    const option = document.createElement('option');
    option.value = value; option.textContent = text; $(selector).append(option);
  }
}
$('#settings-form').addEventListener('change', applyLevelSettings);
$('#settings-form').addEventListener('submit', event => {
  event.preventDefault();
  applyLevelSettings();
});
function resizeError(detail) {
  const error = new Error(`Board resize blocked: ${detail}`);
  error.name = 'BoardResizeError';
  return error;
}

function resizeLevel(length) {
  if (!Number.isInteger(length) || length < 8 || length > 1000) {
    throw new TypeError('Autoscroll length must be a whole brick count between 8 and 1000.');
  }
  const oldLength = level.autoscroll?.length ?? 8;
  const delta = length - oldLength;
  const game = new Game(() => .5, { customLevel: level, editorPreview: true });
  const bounds = game.bounds(), oldWidth = bounds.right - bounds.left;
  const newWidth = oldWidth + boardDimensions(false, 1, length).width - game.width;
  const newWall = bounds.left + newWidth + 25;
  const wallEnemy = item => item.kind === 'enemy' && ['wheel', 'snake', 'robo-cow'].includes(item.type) && item.x === 1;
  const point = (item, label, boundary = false) => {
    const x = item.x * oldWidth / newWidth;
    const limit = boundary ? 1 + boundaryPlacementMargins(length).x : 1;
    if (x > limit + 1e-10) throw resizeError(`${label} would be outside the shortened board.`);
    return { ...item, x: Math.min(x, limit) };
  };
  const extent = item => {
    if (!OBJECTS[item.type]?.obstruction || item.kind !== 'object') return game.spawnRadius(item);
    const geometry = obstructionGeometry(item);
    const angle = (item.rotation ?? 0) * Math.PI / 180;
    const right = OBJECTS[item.type].obstruction === 'circle' ? geometry.width / 2
      : Math.max(...obstructionVertices(item).map(([x, y]) => x * Math.cos(angle) - y * Math.sin(angle)));
    const spikes = obstructionSpikes({ ...item, x: 0, y: 0 }).flat().map(([x]) => x);
    return Math.max(right, ...spikes);
  };
  const checkExtent = (x, item, label) => {
    if (delta < 0 && x + extent(item) > newWall + 1e-8) {
      throw resizeError(`${label} would be cut by the new right wall.`);
    }
  };
  const events = level.events.map((event, index) => {
    const label = `Event ${index + 1}`;
    if (event.region) return { ...event, region: event.region.map(node =>
      wallEnemy({ ...event, ...node }) ? node : point(node, `${label} spawn region vertex`)) };
    if (event.random) return event;
    const movingWall = wallEnemy(event);
    const boundary = allowsBoundaryPlacement(event);
    if (!movingWall) {
      point(event, label, boundary);
      for (const position of game.customEventPoints(event)) checkExtent(position.x, event, label);
      if (event.track) {
        const track = level.tracks.find(item => item.id === event.track);
        for (const node of track.nodes) checkExtent(game.campaignEventPoint(node.x, node.y).x, event, label);
      }
    }
    const result = movingWall ? { ...event } : point(event, label, boundary);
    if (event.group) {
      const sample = { ...event, kind: 'item', type: 'battery' };
      const positions = game.customEventPoints(sample);
      const center = game.campaignEventPoint(event.x, event.y);
      const size = event.group.shape === 'line'
        ? Math.hypot(positions.at(-1).x - positions[0].x, positions.at(-1).y - positions[0].y)
        : 2 * Math.hypot(positions[0].x - center.x, positions[0].y - center.y);
      const short = Math.min(oldWidth, bounds.bottom - bounds.top,
        game.viewportWidth - 2 * bounds.left, game.viewportHeight - 2 * bounds.top);
      const requested = event.group.size === undefined
        ? Math.min(short, event.group.shape === 'line' ? (event.group.count - 1) * 55 : 176)
        : event.group.size * short;
      if (size < requested - 1e-8) {
        if (size / short < .001) throw resizeError(`${label}'s formation cannot retain its size.`);
        result.group = { ...event.group, size: size / short };
      }
    }
    return result;
  });
  const tracks = level.tracks?.map(track => ({
    ...track, nodes: track.nodes.map(node => point(node, `Cat Track "${track.id}"`)),
  }));
  const terrains = level.terrains?.map(terrain => ({
    ...terrain, nodes: terrain.nodes.map(node => point(node, `Terrain "${terrain.id}"`, true)),
  }));
  const koshiStart = level.koshiStart ? point(level.koshiStart, "Koshi's starting point") : undefined;
  const bricks = makeBricks(false, 1, length);
  const mapped = new Map();
  for (const brick of game.bricks) {
    const id = brick.id < 10 ? brick.id : brick.id + 2 * delta;
    if (brick.id >= 10 && id < 10) {
      if (brick.spawner) throw resizeError('A spawning brick would be removed.');
      continue;
    }
    mapped.set(brick.id, id);
  }
  const perimeter = brickPerimeter(bricks, boardDimensions(false, 1, length).width, game.height);
  const brickGroups = level.brickGroups?.map(group => {
    if (group.members.some(id => !mapped.has(id))) throw resizeError('A combined brick would be removed. Split it or choose a longer board.');
    const members = group.members.map(id => mapped.get(id));
    const selected = new Set(members);
    const starts = perimeter.filter((id, index) => selected.has(id) && !selected.has(perimeter[(index + perimeter.length - 1) % perimeter.length]));
    if (members.length !== bricks.length && starts.length !== 1) {
      throw resizeError('A combined brick would be separated by the moving right wall. Split it before resizing.');
    }
    return { owner: mapped.get(group.owner), members };
  });
  const entries = new Map();
  for (const brick of game.bricks) {
    const id = mapped.get(brick.id);
    if (id === undefined) continue;
    const entry = { ...brickEntry(brick, bricks[id].region), barrier: Boolean(brick.barrier) };
    if (entry.spawner?.x !== undefined) {
      if (!wallEnemy(entry.spawner)) {
        checkExtent(game.campaignEventPoint(entry.spawner.x, entry.spawner.y).x, entry.spawner, 'A brick spawn point');
        entry.spawner = point(entry.spawner, 'A brick spawn point', allowsBoundaryPlacement(entry.spawner));
      }
      if (entry.spawner?.region) entry.spawner.region = entry.spawner.region.map(node =>
        wallEnemy({ ...entry.spawner, ...node }) ? node : point(node, 'A brick spawn region vertex'));
    }
    entries.set(id, entry);
  }
  const brickTypes = [];
  for (const edge of ['top', 'bottom', 'left', 'right']) {
    const edgeBricks = bricks.filter(brick => brick.region.edge === edge)
      .sort((a, b) => a.region.start - b.region.start);
    let current = null, attributes = '';
    for (const brick of edgeBricks) {
      const entry = entries.get(brick.id) ?? { ...brick.region, kind: 'normal' };
      const { edge: ignoredEdge, start, end, ...properties } = entry;
      const key = JSON.stringify(properties);
      if (current && key === attributes) current.end = end;
      else {
        current = { edge, start, end, ...properties };
        brickTypes.push(current);
        attributes = key;
      }
    }
  }
  return {
    events, brickTypes,
    ...(level.brickGroups === undefined ? {} : { brickGroups }),
    ...(level.tracks === undefined ? {} : { tracks }),
    ...(level.terrains === undefined ? {} : { terrains }),
    ...(level.koshiStart === undefined ? {} : { koshiStart }),
  };
}

function checkResizedFormations(before, after) {
  const oldGame = new Game(() => .5, { customLevel: before, editorPreview: true });
  const newGame = new Game(() => .5, { customLevel: after, editorPreview: true });
  for (let i = 0; i < before.events.length; i++) {
    const event = before.events[i];
    if (!event.group || event.random) continue;
    const oldPoints = oldGame.customEventPoints(event), newPoints = newGame.customEventPoints(after.events[i]);
    const wallMovement = event.kind === 'enemy' && ['wheel', 'snake', 'robo-cow'].includes(event.type) && event.x === 1
      ? newGame.width - oldGame.width : 0;
    if (oldPoints.some((position, index) =>
      Math.hypot(position.x + wallMovement - newPoints[index].x, position.y - newPoints[index].y) > 1e-6)) {
      throw resizeError(`Event ${i + 1}'s formation would change. Move it away from the new wall first.`);
    }
  }
}
function applyLevelSettings() {
  if (readOnly()) return;
  attempt(() => {
    const form = $('#settings-form');
    if (!form.checkValidity()) {
      form.reportValidity();
      throw new TypeError('Level settings contain an invalid value. Correct the highlighted field to apply your changes.');
    }
    const length = $('#autoscroll-enabled').checked ? Number($('#scroll-length').value) : 8;
    const lengthChanged = length !== (level.autoscroll?.length ?? 8);
    const candidate = validateDraft({
      ...level, ...(lengthChanged ? resizeLevel(length) : {}),
      id: $('#level-name').value, duration: Number($('#duration').value),
      autoscroll: $('#autoscroll-enabled').checked ? {
        length, speed: Number($('#scroll-speed').value), events: level.autoscroll?.events ?? [],
      } : undefined,
      bossLevel: $('#boss-level-enabled').checked,
      survive: !$('#boss-level-enabled').checked && $('#win-condition').value === 'survive',
      catBlock: $('#cat-block-enabled').checked ? {
        description: readCatBlockTrigger() ? catBlockDescription(readCatBlockTrigger()) : level.catBlock.description,
        ...(readCatBlockTrigger() ? { trigger: readCatBlockTrigger() } : {}),
      } : undefined,
      goal: $('#boss-level-enabled').checked || $('#win-condition').value !== 'scores' ? 0 : Number($('#goal').value),
      killGoal: $('#boss-level-enabled').checked || $('#win-condition').value !== 'scores' ? 0 : Number($('#kill-goal').value),
      ...(Number($('#goals-goal').value) !== 0 || level.goalsGoal !== undefined ? {
        goalsGoal: $('#boss-level-enabled').checked || $('#win-condition').value !== 'scores' ? 0 : Number($('#goals-goal').value),
      } : {}),
      ...($('#win-condition').value === 'team-race' && !$('#boss-level-enabled').checked
        ? { teamGoalsGoal: Number($('#team-goals-goal').value) }
        : { teamGoalsGoal: undefined }),
      ...($('#activation-limit').value !== '' || level.activationLimit !== undefined ? {
        activationLimit: $('#activation-limit').value === '' ? null : Number($('#activation-limit').value),
      } : {}),
      heartCost: $('#heart-cost').value === '' ? null : Number($('#heart-cost').value),
      ...($('#power-start').value === 'on' || level.powerOn !== undefined ? {
        powerOn: $('#power-start').value === 'on',
      } : {}),
    });
    if (lengthChanged) checkResizedFormations(level, candidate);
    level = candidate;
    if (lengthChanged) { selectedBricks.clear(); connectingSpawn = null; }
    markChanged(); populateSettings(); render(); message('Level settings applied.');
  }, error => {
    if (error.name === 'BoardResizeError') {
      populateSettings();
      $('#editor-message').dataset.resizeWarning = 'true';
    }
  });
}
function populateSettings() {
  $('#autoscroll-enabled').checked = Boolean(level.autoscroll);
  $('#scroll-length').value = level.autoscroll?.length ?? 16;
  $('#scroll-speed').value = level.autoscroll?.speed ?? .25;
  updateAutoscrollSettings();
  renderCameraTimeline();
  $('#level-name').value = level.number ?? level.id; $('#duration').value = level.duration; $('#goal').value = level.goal;
  $('#kill-goal').value = level.killGoal ?? 0;
  $('#goals-goal').value = level.goalsGoal ?? 0;
  $('#activation-limit').value = level.activationLimit ?? '';
  $('#power-start').value = level.powerOn ? 'on' : 'off';
  $('#win-condition').value = level.survive ? 'survive' : level.teamGoalsGoal ? 'team-race' : 'scores';
  $('#team-goals-goal').value = level.teamGoalsGoal ?? 1;
  $('#boss-level-enabled').checked = Boolean(level.bossLevel);
  updateWinCondition();
  $('#heart-cost').value = level.heartCost ?? '';
  $('#cat-block-enabled').checked = Boolean(level.catBlock);
  $('#cat-block-settings').disabled = !level.catBlock;
  $('#cat-block-settings').hidden = !level.catBlock;
  const trigger = level.catBlock?.trigger;
  // Keep old free-form hints intact until an author explicitly selects a trigger.
  $('#cat-block-trigger').value = trigger?.type ?? (level.catBlock ? '' : 'spawn');
  $('#cat-block-amount').value = trigger?.amount ?? 1;
  $('#cat-block-enemy-type').value = trigger?.enemyType ?? 'mouse';
  $('#cat-block-brick-type').value = trigger?.brickType ?? 'normal';
  updateCatBlockTrigger();
}
function updateAutoscrollSettings() {
  const enabled = $('#autoscroll-enabled').checked;
  $('#autoscroll-settings').disabled = !enabled;
  $('#autoscroll-settings').hidden = !enabled;
}
$('#autoscroll-enabled').addEventListener('change', updateAutoscrollSettings);

function renderCameraTimeline() {
  $('#camera-timeline').hidden = !level.autoscroll;
  $('#camera-access').disabled = readOnly();
  $('#camera-events').replaceChildren(...(level.autoscroll?.events ?? []).map((event, index) => {
    const row = document.createElement('div');
    row.className = 'camera-event';
    for (const [field, title, max] of [['time', 'Time (seconds)', level.duration], ['speed', 'Speed (bricks / second)', 100]]) {
      const label = document.createElement('label'), input = document.createElement('input');
      label.textContent = title;
      input.type = 'number'; input.min = 0; input.max = max; input.step = 'any';
      input.value = event[field];
      input.addEventListener('change', () => attempt(() => {
        if (readOnly()) return;
        const events = level.autoscroll.events.map((entry, i) => i === index ? { ...entry, [field]: input.value === '' ? NaN : Number(input.value) } : entry);
        level = validateDraft({ ...level, autoscroll: { ...level.autoscroll, events } });
        markChanged(); renderCameraTimeline(); render();
        message('Camera speed change updated.');
      }, () => { input.value = event[field]; }));
      label.append(input); row.append(label);
    }
    const remove = document.createElement('button');
    remove.type = 'button'; remove.textContent = 'Remove';
    remove.addEventListener('click', () => attempt(() => {
      if (readOnly()) return;
      level = validateDraft({ ...level, autoscroll: { ...level.autoscroll,
        events: level.autoscroll.events.filter((_, i) => i !== index) } });
      markChanged(); renderCameraTimeline(); render(); message('Camera speed change removed.');
    }));
    row.append(remove);
    return row;
  }));
}
$('#add-camera-event').addEventListener('click', () => attempt(() => {
  if (readOnly()) return;
  const time = Number($('#timeline').value);
  const events = [...level.autoscroll.events, { time, speed: previewGame.camera(time).speed }];
  level = validateDraft({ ...level, autoscroll: { ...level.autoscroll, events } });
  markChanged(); renderCameraTimeline(); render(); message('Camera speed change added. Edit its speed below.');
}));
function updateWinCondition() {
  const boss = $('#boss-level-enabled').checked;
  $('#win-condition').disabled = boss;
  const scores = !boss && $('#win-condition').value === 'scores';
  $('#goal').disabled = !scores;
  $('#kill-goal').disabled = !scores;
  $('#goals-goal').disabled = !scores;
  $('#team-goals-goal').disabled = boss || $('#win-condition').value !== 'team-race';
}
$('#win-condition').addEventListener('change', updateWinCondition);
$('#boss-level-enabled').addEventListener('change', updateWinCondition);
$('#cat-block-enabled').addEventListener('change', () => {
  $('#cat-block-settings').disabled = !$('#cat-block-enabled').checked;
  $('#cat-block-settings').hidden = !$('#cat-block-enabled').checked;
});
function readCatBlockTrigger() {
  const type = $('#cat-block-trigger').value;
  if (!type) return null;
  const definition = CAT_BLOCK_TRIGGERS[type];
  return {
    type,
    ...(definition.amount ? { amount: $('#cat-block-amount').value === '' ? NaN : Number($('#cat-block-amount').value) } : {}),
    ...(definition.enemy ? { enemyType: $('#cat-block-enemy-type').value } : {}),
    ...(definition.brick ? { brickType: $('#cat-block-brick-type').value } : {}),
  };
}
function updateCatBlockTrigger() {
  const trigger = readCatBlockTrigger();
  const definition = trigger ? CAT_BLOCK_TRIGGERS[trigger.type] : {};
  for (const [field, enabled] of [['amount', definition.amount], ['enemy', definition.enemy], ['brick', definition.brick]]) {
    $(`#cat-block-${field}-label`).hidden = !enabled;
    const input = $(field === 'amount' ? '#cat-block-amount' : `#cat-block-${field}-type`);
    input.disabled = !enabled;
  }
  $('#cat-block-amount').min = trigger?.type === 'time' ? '.001' : '0';
  $('#cat-block-amount').step = trigger?.type === 'time' ? 'any' : '1';
  $('#cat-block-amount').required = Boolean(definition.amount);
  $('#cat-block-objective').textContent = trigger ? catBlockDescription(trigger) : catBlockObjective(level);
}
for (const selector of ['#cat-block-trigger', '#cat-block-amount', '#cat-block-enemy-type', '#cat-block-brick-type']) {
  $(selector).addEventListener(selector === '#cat-block-amount' ? 'input' : 'change', updateCatBlockTrigger);
}
let cutsceneError = null;
let levelInfoError = null;
function readSceneLine(row) {
  const cast = row.querySelector('.scene-cast');
  const speakingCard = [...cast.children].find(card => card.querySelector('.scene-speaking').checked);
  return {
    speaker: speakingCard?.sceneActor.character ?? row.sceneSpeaker,
    text: row.querySelector('.scene-text').value,
    actors: [...cast.children].map(card => {
      const { accessories: previousAccessories, ...actor } = card.sceneActor;
      const accessories = [...card.querySelector('.scene-accessories').querySelectorAll('input')]
        .filter(input => input.checked).map(input => input.value);
      return { ...actor, ...(accessories.length ? { accessories } : {}) };
    }),
  };
}
function addSceneLine(line = { speaker: 'koshi', text: '', actors: [{ character: 'koshi', x: .28, y: .65 }, { character: 'mouse', x: .67, y: .65 }, { character: 'wheel', x: .82, y: .7 }] }) {
  const row = document.createElement('div');
  row.className = 'scene-line';
  row.sceneSpeaker = line.speaker;
  const textLabel = document.createElement('label');
  textLabel.textContent = 'Dialogue (up to 240 characters)';
  const text = document.createElement('textarea');
  text.className = 'scene-text'; text.rows = 3; text.value = line.text;
  textLabel.append(text);
  const cast = document.createElement('div'); cast.className = 'scene-cast';
  cast.setAttribute('aria-label', 'Characters on stage');
  const addCharacter = document.createElement('button');
  addCharacter.type = 'button'; addCharacter.className = 'scene-add-character';
  addCharacter.textContent = 'Character Select';
  addCharacter.setAttribute('aria-haspopup', 'dialog');
  addCharacter.setAttribute('aria-expanded', 'false');
  const characterDialog = document.createElement('dialog');
  characterDialog.className = 'scene-character-dialog';
  characterDialog.setAttribute('aria-label', 'Character Select');
  const characterHeading = document.createElement('h2');
  characterHeading.textContent = 'Character Select';
  const characterGroups = document.createElement('div');
  characterGroups.className = 'scene-character-groups';
  const characterInputs = [];
  const groupedCharacters = [
    ['Koshi', Object.entries(CHARACTERS).filter(([id]) => id === 'koshi')],
    ['Non-boss enemies', Object.entries(CHARACTERS).filter(([id]) => id !== 'koshi' && !isBossType(id))],
    ['Bosses', Object.entries(CHARACTERS).filter(([id]) => isBossType(id))],
  ];
  for (const [groupName, characters] of groupedCharacters) {
    const group = document.createElement('fieldset');
    group.className = 'scene-character-group';
    const legend = document.createElement('legend');
    legend.textContent = groupName;
    const options = document.createElement('div');
    options.className = 'scene-character-options';
    for (const [value, name] of characters) {
      const label = document.createElement('label');
      label.className = 'inline-label';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'scene-character-select';
      checkbox.value = value;
      checkbox.addEventListener('change', () => {
        if (readOnly()) return;
        const selected = characterInputs.filter(input => input.checked);
        const selectedCharacters = new Set(selected.map(input => input.value));
        const actorCount = [...cast.children].filter(card => selectedCharacters.has(card.sceneActor.character)).length
          + selected.filter(input => ![...cast.children].some(card => card.sceneActor.character === input.value)).length;
        if (actorCount > 6) {
          checkbox.checked = false;
          message('Cutscenes support up to 6 characters per line.', true);
          updateCharacterSelection();
          return;
        }
        if (!checkbox.checked && selected.length === 0) {
          checkbox.checked = true;
          return;
        }
        for (const card of [...cast.children]) {
          if (!selectedCharacters.has(card.sceneActor.character)) card.remove();
        }
        for (const [character] of Object.entries(CHARACTERS)) {
          if (selectedCharacters.has(character)
            && ![...cast.children].some(card => card.sceneActor.character === character)) {
            addActor(newActor(character));
          }
        }
        updateCast();
        applyCutscene();
      });
      label.append(checkbox, name);
      options.append(label);
      characterInputs.push(checkbox);
    }
    group.append(legend, options);
    characterGroups.append(group);
  }
  const characterDone = document.createElement('button');
  characterDone.type = 'button';
  characterDone.className = 'scene-character-done';
  characterDone.textContent = 'Done';
  characterDialog.append(characterHeading, characterGroups, characterDone);
  characterDone.addEventListener('click', () => {
    characterDialog.close();
    addCharacter.setAttribute('aria-expanded', 'false');
  });
  characterDialog.addEventListener('close', () => addCharacter.setAttribute('aria-expanded', 'false'));
  const updateCast = () => {
    const checkedSpeaker = [...cast.children].find(card => card.querySelector('.scene-speaking').checked);
    if (checkedSpeaker) row.sceneSpeaker = checkedSpeaker.sceneActor.character;
    else {
      const replacement = [...cast.children].find(card => card.sceneActor.character === row.sceneSpeaker) ?? cast.children[0];
      if (replacement) {
        replacement.querySelector('.scene-speaking').checked = true;
        row.sceneSpeaker = replacement.sceneActor.character;
      }
    }
    const selectedCharacters = new Set([...cast.children].map(card => card.sceneActor.character));
    for (const checkbox of characterInputs) checkbox.checked = selectedCharacters.has(checkbox.value);
    updateCharacterSelection();
    for (const card of cast.children) {
      card.querySelector('.scene-remove-character').disabled = cast.children.length === 1;
    }
  };
  function updateCharacterSelection() {
    for (const input of characterInputs) input.disabled = !input.checked && cast.children.length >= 6;
  }
  let drag = null;
  cast.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointerId || readOnly()) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) return;
    drag.moved = true;
    drag.wrapper.classList.add('scene-character-dragging');
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.scene-character');
    if (!target || target === drag.wrapper || target.parentElement !== cast) return;
    const bounds = target.getBoundingClientRect();
    cast.insertBefore(drag.wrapper, event.clientX < bounds.left + bounds.width / 2 ? target : target.nextSibling);
  });
  const finishDrag = (event, cancelled = false) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const { wrapper, original, moved } = drag;
    drag = null;
    if (cast.hasPointerCapture(event.pointerId)) cast.releasePointerCapture(event.pointerId);
    wrapper.classList.remove('scene-character-dragging');
    if (cancelled || readOnly()) { cast.replaceChildren(...original); return; }
    if (moved && original.some((card, index) => cast.children[index] !== card)) applyCutscene();
  };
  cast.addEventListener('pointerup', event => finishDrag(event));
  cast.addEventListener('pointercancel', event => finishDrag(event, true));
  cast.addEventListener('lostpointercapture', event => finishDrag(event, true));
  const addActor = actor => {
    const name = CHARACTERS[actor.character];
    const wrapper = document.createElement('div'); wrapper.className = 'scene-character';
    wrapper.sceneActor = { ...actor };
    const heading = document.createElement('strong'); heading.textContent = name;
    heading.className = 'scene-character-grip';
    heading.tabIndex = 0;
    heading.setAttribute('role', 'button');
    heading.setAttribute('aria-label', `Reorder ${name}`);
    wrapper.addEventListener('pointerdown', event => {
      if (readOnly() || drag || event.button !== 0 || event.target.closest('button, input, label, dialog')) return;
      drag = { wrapper, pointerId: event.pointerId, x: event.clientX, y: event.clientY, original: [...cast.children], moved: false };
      cast.setPointerCapture(event.pointerId);
    });
    heading.addEventListener('keydown', event => {
      if (readOnly() || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const cards = [...cast.children], index = cards.indexOf(wrapper);
      const target = cards[index + (event.key === 'ArrowLeft' ? -1 : 1)];
      if (!target) return;
      cast.insertBefore(wrapper, event.key === 'ArrowLeft' ? target : target.nextSibling);
      heading.focus();
      applyCutscene();
    });
    const speakingLabel = document.createElement('label');
    speakingLabel.className = 'scene-speaking-label';
    const speaking = document.createElement('input');
    speaking.type = 'checkbox';
    speaking.className = 'scene-speaking';
    speaking.checked = actor.character === row.sceneSpeaker
      && ![...cast.children].some(card => card.querySelector('.scene-speaking').checked);
    speakingLabel.append(speaking, 'Speaking');
    speaking.addEventListener('change', () => {
      if (readOnly()) return;
      if (!speaking.checked) {
        speaking.checked = true;
        return;
      }
      for (const card of cast.children) card.querySelector('.scene-speaking').checked = false;
      speaking.checked = true;
      row.sceneSpeaker = actor.character;
      updateCast();
      applyCutscene();
    });
    const accessoryButton = document.createElement('button');
    accessoryButton.type = 'button'; accessoryButton.className = 'scene-edit-accessories';
    accessoryButton.textContent = 'Accessories';
    accessoryButton.setAttribute('aria-haspopup', 'dialog');
    accessoryButton.setAttribute('aria-label', `Edit ${name} accessories`);
    const accessorySummary = document.createElement('p');
    accessorySummary.className = 'scene-accessory-summary';
    const accessoryDialog = document.createElement('dialog');
    accessoryDialog.className = 'scene-accessory-dialog';
    accessoryDialog.setAttribute('aria-label', `${name} accessories`);
    const dialogHeading = document.createElement('h2'); dialogHeading.textContent = `${name} accessories`;
    const accessories = document.createElement('fieldset');
    accessories.className = 'scene-accessories';
    accessories.setAttribute('aria-label', `${name} accessories`);
    const legend = document.createElement('legend'); legend.textContent = 'Accessories';
    accessories.append(legend);
    for (const [groupName, entries] of Object.entries(SCENE_ACCESSORY_GROUPS)) {
      const group = document.createElement('fieldset');
      group.className = 'scene-accessory-group';
      const groupLegend = document.createElement('legend'); groupLegend.textContent = groupName;
      group.append(groupLegend);
      const options = document.createElement('div');
      options.className = 'scene-accessory-options';
      for (const [value, accessoryName] of Object.entries(entries)) {
        const label = document.createElement('label'); label.className = 'inline-label';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox'; checkbox.value = value;
        checkbox.checked = actor.accessories?.includes(value) ?? false;
        label.append(checkbox, accessoryName);
        options.append(label);
      }
      group.append(options);
      accessories.append(group);
    }
    const updateAccessories = event => {
      const changed = event?.target;
      if (changed?.checked && (changed.value.startsWith('weapon:') || changed.value.startsWith('item:'))) {
        for (const input of accessories.querySelectorAll('input')) {
          if (input !== changed && (input.value.startsWith('weapon:') || input.value.startsWith('item:'))) {
            input.checked = false;
          }
        }
      }
      const selected = [...accessories.querySelectorAll('input')].filter(input => input.checked);
      accessorySummary.textContent = selected.length
        ? selected.map(input => SCENE_ACCESSORIES[input.value]).join('\n') : 'No accessories';
    };
    accessories.addEventListener('change', updateAccessories);
    updateAccessories();
    const done = document.createElement('button');
    done.type = 'button'; done.className = 'scene-accessories-done'; done.textContent = 'Done';
    done.addEventListener('click', () => accessoryDialog.close());
    accessoryDialog.append(dialogHeading, accessories, done);
    accessoryButton.addEventListener('click', () => {
      if (readOnly()) return;
      accessoryDialog.showModal();
    });
    const removeActor = document.createElement('button');
    removeActor.type = 'button'; removeActor.className = 'scene-remove-character'; removeActor.textContent = 'Remove character';
    removeActor.setAttribute('aria-label', `Remove ${name}`);
    removeActor.addEventListener('click', () => {
      if (readOnly() || removeActor.disabled) return;
      wrapper.remove(); updateCast(); applyCutscene();
    });
    wrapper.append(heading, speakingLabel, accessoryButton, accessorySummary, removeActor, accessoryDialog); cast.append(wrapper);
  };
  const newActor = character => {
    const occupied = [...cast.children].map(card => card.sceneActor.x);
    const slots = [.1, .26, .42, .58, .74, .9];
    const x = occupied.length ? slots.reduce((best, slot) =>
      Math.min(...occupied.map(value => Math.abs(value - slot)))
        > Math.min(...occupied.map(value => Math.abs(value - best))) ? slot : best) : .5;
    return { character, x, y: .65 };
  };
  line.actors.forEach(addActor);
  updateCast();
  addCharacter.addEventListener('click', () => {
    if (readOnly()) return;
    characterDialog.showModal();
    addCharacter.setAttribute('aria-expanded', 'true');
  });
  const remove = document.createElement('button');
  remove.type = 'button'; remove.className = 'scene-remove-line'; remove.textContent = 'Remove line';
  remove.addEventListener('click', () => {
    if (readOnly()) return;
    row.remove();
    applyCutscene();
  });
  row.append(textLabel, addCharacter, characterDialog, cast, remove);
  $('#scene-lines').append(row);
}
function populateCutscene() {
  cutsceneError = null;
  $('#scene-enabled').checked = Boolean(level.cutscene);
  $('#scene-fields').disabled = !level.cutscene;
  $('#scene-theme').value = level.cutscene?.theme ?? 'garden';
  $('#scene-lines').replaceChildren();
  if (level.cutscene) level.cutscene.lines.forEach(addSceneLine);
  else addSceneLine();
}
$('#scene-enabled').addEventListener('change', () => { $('#scene-fields').disabled = !$('#scene-enabled').checked; });
$('#scene-add-line').addEventListener('click', () => {
  if (readOnly()) return;
  if ($('#scene-lines').children.length >= 100) { message('Cutscenes support at most 100 dialogue lines.', true); return; }
  const previous = $('#scene-lines').lastElementChild;
  addSceneLine(previous ? { ...readSceneLine(previous), text: '' } : undefined);
  applyCutscene();
});
function applyCutscene() {
  if (readOnly()) return;
  attempt(() => {
    const candidate = { ...level };
    if ($('#scene-enabled').checked) {
      candidate.cutscene = {
        theme: $('#scene-theme').value,
        lines: [...$('#scene-lines').children].map(readSceneLine),
      };
    } else delete candidate.cutscene;
    level = validateDraft(candidate);
    cutsceneError = null;
    markChanged(); message('Cutscene updated. Playtest to watch it before the level starts.');
  }, () => {
    cutsceneError = new Error($('#editor-message').textContent);
    dirty = true;
  });
}
for (const type of ['input', 'change']) $('#cutscene-form').addEventListener(type, applyCutscene);
$('#cutscene-form').addEventListener('submit', event => {
  event.preventDefault();
  applyCutscene();
});
function addInfoPage(page = { title: 'New concept', text: '', graphics: [] }) {
  const row = document.createElement('fieldset');
  row.className = 'info-page';
  const legend = document.createElement('legend'); legend.textContent = 'Information page';
  const titleLabel = document.createElement('label'); titleLabel.textContent = 'Title';
  const title = document.createElement('input');
  title.className = 'info-title'; title.maxLength = 80; title.required = true; title.value = page.title;
  titleLabel.append(title);
  const textLabel = document.createElement('label'); textLabel.textContent = 'Explanation';
  const text = document.createElement('textarea');
  text.className = 'info-text'; text.maxLength = 2000; text.required = true; text.rows = 5; text.value = page.text;
  textLabel.append(text);
  const graphicsLabel = document.createElement('label'); graphicsLabel.textContent = 'Component graphics (up to six; select multiple)';
  const graphics = document.createElement('select'); graphics.className = 'info-graphics-select'; graphics.multiple = true; graphics.size = 8;
  for (const [id, name] of Object.entries(INFO_GRAPHICS)) {
    const option = document.createElement('option'); option.value = id; option.textContent = `${id.split(':')[0]} - ${name}`;
    option.selected = page.graphics.includes(id); graphics.append(option);
  }
  graphicsLabel.append(graphics);
  const preview = document.createElement('div'); preview.className = 'info-graphics-preview';
  const updatePreview = () => {
    preview.replaceChildren(...[...graphics.selectedOptions].map(option => {
      const [kind, type] = option.value.split(':');
      const control = kind === 'slime' ? 'info-slime'
        : kind === 'brick' && Object.hasOwn(COOLDOWNS, type) ? 'info-steering'
          : ['brick', 'special'].includes(kind) ? 'brick-kind' : 'brick-spawn-item';
      const image = picture(['brick', 'slime', 'special'].includes(kind) ? type : option.value, control);
      image.title = option.textContent;
      return image;
    }));
  };
  graphics.addEventListener('change', updatePreview); updatePreview();
  const actions = document.createElement('div'); actions.className = 'file-actions';
  for (const [label, action] of [
    ['Move up', () => { if (row.previousElementSibling) row.parentElement.insertBefore(row, row.previousElementSibling); }],
    ['Move down', () => { if (row.nextElementSibling) row.parentElement.insertBefore(row.nextElementSibling, row); }],
    ['Remove page', () => row.remove()],
  ]) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
    if (label === 'Remove page') button.className = 'info-remove-page';
    button.addEventListener('click', () => {
      if (readOnly()) return;
      action(); applyLevelInfo();
    }); actions.append(button);
  }
  row.append(legend, titleLabel, textLabel, graphicsLabel, preview, actions);
  $('#info-pages').append(row);
}

function populateLevelInfo() {
  levelInfoError = null;
  $('#info-enabled').checked = Boolean(level.levelInfo);
  $('#info-fields').disabled = !level.levelInfo;
  $('#info-pages').replaceChildren();
  (level.levelInfo?.pages ?? [{ title: 'New concept', text: '', graphics: [] }]).forEach(addInfoPage);
}
$('#info-enabled').addEventListener('change', () => { $('#info-fields').disabled = !$('#info-enabled').checked; });
$('#info-add-page').addEventListener('click', () => {
  if (readOnly()) return;
  if ($('#info-pages').children.length >= 20) { message('Level information supports at most 20 pages.', true); return; }
  addInfoPage();
  applyLevelInfo();
});
function applyLevelInfo() {
  if (readOnly()) return;
  attempt(() => {
    const candidate = { ...level };
    if ($('#info-enabled').checked) {
      candidate.levelInfo = { pages: [...$('#info-pages').children].map(row => ({
        title: row.querySelector('.info-title').value,
        text: row.querySelector('.info-text').value,
        graphics: [...row.querySelector('.info-graphics-select').selectedOptions].map(option => option.value),
      })) };
    } else delete candidate.levelInfo;
    level = validateDraft(candidate);
    levelInfoError = null;
    markChanged(); message('Level information updated. Playtest to view it before the objectives.');
  }, () => {
    levelInfoError = new Error($('#editor-message').textContent);
    dirty = true;
  });
}
for (const type of ['input', 'change']) $('#level-info-form').addEventListener(type, applyLevelInfo);
$('#level-info-form').addEventListener('submit', event => {
  event.preventDefault();
  applyLevelInfo();
});

function replaceLevel(value) {
  const candidate = validateDraft(value);
  pausePreview();
  level = candidate; selectedTrackId = ''; populateTrackForm();
  selectedTerrainId = ''; terrainDrawing = false; terrainDrawNodes = [];
  placing = true; markChanged(); populateSettings(); populateCutscene(); populateLevelInfo(); setSelection([], []);
}
let previewPlayback = null;

function pausePreview() {
  if (previewPlayback) cancelAnimationFrame(previewPlayback.frame);
  previewPlayback = null;
  $('#preview-play').textContent = 'Play';
  $('#preview-play').setAttribute('aria-pressed', 'false');
}

function previewFrame(timestamp) {
  if (!previewPlayback) return;
  const time = previewPlayback.time + Math.max(0, timestamp - previewPlayback.timestamp) / 1000 * previewPlayback.speed;
  renderPreviewTime(time, true);
  if (previewPlayback) previewPlayback.frame = requestAnimationFrame(previewFrame);
}

$('#preview-play').addEventListener('click', () => {
  if (previewPlayback) { pausePreview(); return; }
  const time = Number($('#timeline').value);
  if (time >= Number($('#timeline').max)) return;
  previewPlayback = { time, timestamp: performance.now(), speed: Number($('#preview-speed').value) };
  $('#preview-play').textContent = 'Pause';
  $('#preview-play').setAttribute('aria-pressed', 'true');
  previewPlayback.frame = requestAnimationFrame(previewFrame);
});
$('#preview-speed').addEventListener('input', () => {
  if (previewPlayback) {
    const timestamp = performance.now();
    const time = previewPlayback.time + (timestamp - previewPlayback.timestamp) / 1000 * previewPlayback.speed;
    renderPreviewTime(time, true);
    if (previewPlayback) Object.assign(previewPlayback, { time, timestamp, speed: Number($('#preview-speed').value) });
  }
  $('#preview-speed-label').textContent = `${$('#preview-speed').value}x`;
});
$('#timeline').addEventListener('input', () => {
  pausePreview();
  renderPreviewTime(discretePreviewTime(Number($('#timeline').value)), true);
});
$('#timeline-min').addEventListener('input', () => {
  pausePreview();
  $('#timeline-min').value = Math.min(Number($('#timeline').value), discretePreviewTime(Number($('#timeline-min').value)));
  renderPreviewTime();
});
function discretePreviewTime(time) {
  const step = Number($('#timeline-discretization').value);
  if (!step) return time;
  return Math.max(0, Math.min(Math.floor(Number($('#timeline').max) / step), Math.round(time / step))) * step;
}
$('#timeline').addEventListener('keydown', event => {
  const step = Number($('#timeline-discretization').value);
  if (!step) return;
  const direction = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[event.key];
  if (!direction && !['Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  pausePreview();
  const time = Number($('#timeline').value);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? Number($('#timeline').max)
    : ((direction > 0 ? Math.floor(time / step) : Math.ceil(time / step)) + direction) * step;
  renderPreviewTime(discretePreviewTime(next), true);
});
$('#timeline-min').addEventListener('keydown', event => {
  const step = Number($('#timeline-discretization').value);
  if (!step) return;
  const direction = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[event.key];
  if (!direction && !['Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  pausePreview();
  const time = Number($('#timeline-min').value);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? Number($('#timeline').value)
    : ((direction > 0 ? Math.floor(time / step) : Math.ceil(time / step)) + direction) * step;
  $('#timeline-min').value = Math.min(Number($('#timeline').value), discretePreviewTime(next));
  renderPreviewTime();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pausePreview(); });
window.addEventListener('pagehide', pausePreview);
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, event => {
  if (event.target.closest('#editor-board, #event-list, #inspector-access')) pausePreview();
}, true);
$('#show-all').addEventListener('change', renderBoard);
$('#event-timeline-view').addEventListener('change', renderList);
$('#event-list').addEventListener('pointermove', moveTimelineGesture);
$('#event-list').addEventListener('pointerup', event => finishTimelineGesture(event));
$('#event-list').addEventListener('pointercancel', event => finishTimelineGesture(event, true));
$('#event-list').addEventListener('lostpointercapture', event => finishTimelineGesture(event, true));
function moveTimelineCursorFromPointer(event) {
  if (timelineCursorPointerId !== event.pointerId) return;
  const scale = Number($('#event-timeline-viewport').dataset.scale);
  const left = $('#event-timeline-plot').getBoundingClientRect().left;
  pausePreview();
  renderPreviewTime(discretePreviewTime((event.clientX - left) / scale), true);
}
$('#event-timeline-cursor').addEventListener('pointerdown', event => {
  if (event.button !== 0 || $('#event-timeline-viewport').dataset.view !== 'relative') return;
  event.preventDefault();
  timelineCursorPointerId = event.pointerId;
  event.currentTarget.setPointerCapture(event.pointerId);
  moveTimelineCursorFromPointer(event);
});
$('#event-timeline-cursor').addEventListener('pointermove', moveTimelineCursorFromPointer);
$('#event-timeline-cursor').addEventListener('pointerup', event => {
  if (timelineCursorPointerId !== event.pointerId) return;
  moveTimelineCursorFromPointer(event);
  timelineCursorPointerId = null;
  if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
});
$('#event-timeline-cursor').addEventListener('pointercancel', () => { timelineCursorPointerId = null; });
$('#event-timeline-cursor').addEventListener('lostpointercapture', () => { timelineCursorPointerId = null; });
$('#event-timeline-cursor').addEventListener('keydown', event => {
  const step = Number($('#timeline-discretization').value) || 1;
  const direction = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[event.key];
  if (!direction && !['Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  pausePreview();
  const time = Number($('#timeline').value);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? Number($('#timeline').max) : time + direction * step;
  renderPreviewTime(discretePreviewTime(next), true);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !timelineGesture) return;
  event.preventDefault();
  finishTimelineGesture({ pointerId: timelineGesture.pointerId }, true);
});
$('#show-random').addEventListener('change', renderBoard);
$('#dynamic-view').addEventListener('change', () => renderPreviewTime());
$('#orientation').addEventListener('change', renderBoard);
$('#full-grid').addEventListener('change', renderBoard);
$('#centerlines').addEventListener('change', renderBoard);
$('#coordinate-discretization').addEventListener('change', renderBoard);
$('#discretize-xy').addEventListener('change', syncSelectionTransforms);
new ResizeObserver(renderBoard).observe($('#editor-board-scroll'));
function validateSavedLevel() {
  if (trackDrawing) throw new Error('Apply the Cat Track or Cancel edits before printing JSON or playtesting.');
  if (terrainDrawing) throw new Error('Apply the terrain region or Cancel edits before printing JSON or playtesting.');
  if (cutsceneError) throw cutsceneError;
  if (levelInfoError) throw levelInfoError;
  if (selectedEvents.size && touched.size) throw new Error('Finish or correct the selected event changes before printing JSON or playtesting.');
  return validateCustomLevel(level, { requireCatBlockConsistency: true });
}
$('#generate-json').addEventListener('click', () => attempt(() => {
  const valid = validateSavedLevel();
  $('#level-json').value = JSON.stringify(valid, null, 2); message('Full JSON printed from the current level settings and events.');
}));
$('#import-json').addEventListener('click', () => attempt(() => {
  if (!confirm('Are you sure you want to update the editor with the input JSON? Any unsaved data will be lost.')) return;
  replaceLevel(JSON.parse($('#level-json').value)); message('JSON loaded. Review the placements or playtest the level.');
}));
$('#import-file-button').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', async () => {
  const input = $('#import-file');
  const file = input.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    replaceLevel(JSON.parse(text));
    $('#level-json').value = text;
    message(`${file.name} loaded. Review the placements or playtest the level.`);
  } catch (error) {
    console.error('Level editor:', error);
    message(`Could not load ${file.name}: ${error.message}`, true);
  } finally {
    input.value = '';
  }
});
$('#new-level').addEventListener('click', () => {
  if (dirty && !confirm('Discard this unsaved level and start a new one?')) return;
  $('#dynamic-view').checked = true;
  replaceLevel(blank()); message('New level created.');
});
$('#playtest').addEventListener('click', event => {
  event.preventDefault();
  attempt(() => {
    if (readOnly()) { location.href = $('#playtest').href; return; }
    validateSavedLevel();
    const input = $('#playtest-start-time'), time = Number(input.value);
    if (!input.value.trim() || !Number.isFinite(time) || time < 0 || (!level.bossLevel && time >= level.duration)) {
      throw new RangeError('Start time must be nonnegative and before the end of the level.');
    }
    if (time > 0) { choosePlaytestSpawn(time); return; }
    // The fragment carries the snapshot without requiring storage access or a server.
    launchPlaytest();
  });
});
$('#playtest-spawn-cancel').addEventListener('click', () => $('#playtest-spawn-dialog').close());
$('#playtest-spawn-dialog').addEventListener('close', restorePlaytestSpawnView);
$('#playtest-spawn-dialog').addEventListener('pointerdown', pickPlaytestSpawn, true);
window.addEventListener('beforeunload', event => {
  if (readOnly() ? customWorkspace?.dirty : dirty) { event.preventDefault(); event.returnValue = ''; }
});

board.addEventListener('pointerdown', addTrackNode, true);
board.addEventListener('pointermove', dragTrackNode, true);
board.addEventListener('pointerup', finishTrackNodeDrag, true);
board.addEventListener('pointercancel', finishTrackNodeDrag, true);
board.addEventListener('pointermove', dragTerrainNode, true);
board.addEventListener('pointerup', finishTerrainNodeDrag, true);
board.addEventListener('pointercancel', finishTerrainNodeDrag, true);
setupPalettes();
setupObstructionColors();
typeOptions();
if (location.hash.startsWith('#level=')) {
  attempt(() => {
    level = validateDraft(JSON.parse(decodeURIComponent(location.hash.slice(7))));
    committed = JSON.stringify(level); message('Playtest snapshot restored. Continue editing or import a different level.');
  });
}
populateSettings(); populateCutscene(); populateLevelInfo(); updatePlaytest(); populateEventForm(); render();
campaignMode.setup({
  reportError: error => message(`Game selection could not be saved or restored: ${error.message}`, true),
  beforeSwitch: () => !(readOnly() ? customWorkspace?.dirty : dirty)
    || confirm('Discard this unsaved editor level and switch games? Print JSON and save the text first to keep it.'),
  onSwitch: () => {
    dirty = false;
    if (customWorkspace) customWorkspace.dirty = false;
  },
});
})();
