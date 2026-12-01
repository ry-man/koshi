const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { Game, validateCustomLevel, validateLevelInfo, INFO_GRAPHICS } = require('../src/game.js');
const campaignMode = require('../src/campaign-mode.js');

const blank = () => ({ version: 1, id: 'Info test', duration: 30, goal: 50, heartCost: null, brickSet: 3, events: [] });
const information = () => ({ pages: [
  { title: 'Spring bricks', text: 'Jump farther.\nPlan your landing!', graphics: ['brick:springs', 'food:S'] },
  { title: 'Pick up a heart', text: 'Hearts restore health.', graphics: ['heart:heart'] },
] });
const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');

test('optional information survives JSON round trips and engine construction without changing legacy levels', () => {
  const legacy = validateCustomLevel(blank());
  assert.equal(Object.hasOwn(legacy, 'levelInfo'), false);
  const input = { ...blank(), levelInfo: information() };
  const level = validateCustomLevel(JSON.parse(JSON.stringify(input)));
  assert.deepEqual(level.levelInfo, input.levelInfo);
  assert.deepEqual(new Game(0, { customLevel: level }).level.levelInfo, input.levelInfo);
  const normalized = validateLevelInfo({ pages: [{ title: '  Title  ', text: ' Text\nLine ', graphics: ['food:S'] }] });
  assert.deepEqual(normalized.pages[0], { title: 'Title', text: 'Text\nLine', graphics: ['food:S'] });
  input.levelInfo.pages[0].graphics.push('food:H');
  input.levelInfo.pages[0].title = 'Changed';
  assert.equal(level.levelInfo.pages[0].title, 'Spring bricks');
  assert.equal(level.levelInfo.pages[0].graphics.length, 2);
});

test('information schema checks exact page, text and artwork limits and rejects malformed data', () => {
  const page = { title: 't'.repeat(80), text: 'x'.repeat(2000), graphics: Object.keys(INFO_GRAPHICS).slice(0, 6) };
  assert.equal(validateLevelInfo({ pages: Array.from({ length: 20 }, () => page) }).pages.length, 20);
  assert.deepEqual(validateLevelInfo({ pages: [{ title: 't', text: 'x' }] }).pages[0].graphics, []);
  for (const value of [null, [], {}, { pages: [] }, { pages: Array(21).fill(page) },
    { pages: [null] }, { pages: [[]] }, ...[
      { title: ' ' }, { title: 1 }, { title: 't'.repeat(81) }, { text: '' }, { text: 'x'.repeat(2001) },
      { graphics: 'food:S' }, { graphics: ['no:such-graphic'] }, { graphics: ['__proto__'] },
      { graphics: [null] }, { graphics: Array(7).fill('food:S') },
    ].map(invalid => ({ pages: [{ ...page, ...invalid }] })),
  ]) assert.throws(() => validateLevelInfo(value), /Level information:/);
  assert.throws(() => validateCustomLevel({ ...blank(), levelInfo: { pages: [] } }), /Level information:/);
});

function runtime(custom = false, storage = new Map()) {
  const nodes = new Map();
  function node(tagName) {
    return {
      tagName,
      open: false, hidden: false, textContent: '', disabled: false, scrollTop: 0, children: [],
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      focus() { this.focused = true; },
      showModal() { this.open = true; }, close() { this.open = false; },
    };
  }
  const get = selector => {
    if (!nodes.has(selector)) nodes.set(selector, node());
    return nodes.get(selector);
  };
  const calls = [];
  const context = {
    game: { level: { id: 'shared-id', levelInfo: information() }, customLevel: custom },
    runSave: custom ? null : { id: 'slot-a' },
    validateLevelInfo, INFO_GRAPHICS, campaignMode, campaignId: 'beta', viewedLevelInfo: new Map(),
    infoPages: null, infoPage: 0, lastTime: 100,
    levelInfoDialog: get('#level-info'), overlay: node(), play: node(),
    document: { querySelector: get, createElement: node },
    guidePicture: (id, label) => ({ id, label }),
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
    console: { error: (...args) => calls.push(['error', ...args]) },
    showLevelBriefing: () => calls.push(['objectives']),
  };
  vm.createContext(context);
  vm.runInContext(source.slice(source.indexOf('function showLevelInformation('), source.indexOf("levelInfoReplay.addEventListener(")), context);
  return { context, get, calls, storage };
}

test('pages render safe text and actual component identifiers, finish before objectives, and permit replay', () => {
  const { context, get, calls } = runtime();
  context.game.level.levelInfo.pages[0].text = '<script>not markup</script>';
  context.showLevelInformation();
  assert.equal(context.levelInfoDialog.open, true);
  assert.equal(context.overlay.hidden, true);
  assert.equal(get('#level-info-text').textContent, '<script>not markup</script>');
  assert.equal(get('#level-info-back').disabled, true);
  assert.equal(get('#level-info-next').disabled, false);
  assert.equal(get('#level-info-page').textContent, '1 / 2');
  assert.equal(get('#level-info-graphics').children[0].children[0].id, 'brick:springs');
  assert.equal(calls.length, 0);
  context.infoPage++;
  context.renderLevelInfoPage();
  assert.equal(get('#level-info-title').textContent, 'Pick up a heart');
  assert.equal(get('#level-info-back').disabled, false);
  assert.equal(get('#level-info-next').disabled, true);
  context.finishLevelInformation();
  assert.equal(context.levelInfoDialog.open, false);
  assert.equal(context.lastTime, null);
  assert.deepEqual(calls, [['objectives']]);
  assert.equal(context.play.focused, true);
  context.showLevelInformation();
  assert.equal(context.levelInfoDialog.open, false);
  context.showLevelInformation(true);
  assert.equal(context.levelInfoDialog.open, true);
  assert.equal(context.infoPage, 0);
});

test('first visits persist across reloads, isolate campaigns, and reappear when content changes', () => {
  const first = runtime();
  first.context.showLevelInformation();
  first.context.finishLevelInformation();
  const repeat = runtime(false, first.storage);
  repeat.context.showLevelInformation();
  assert.equal(repeat.context.levelInfoDialog.open, false);
  repeat.context.game.level.levelInfo.pages[0].text = 'Updated explanation';
  repeat.context.showLevelInformation();
  assert.equal(repeat.context.levelInfoDialog.open, true);
  const official = runtime(false, first.storage);
  official.context.campaignId = 'official';
  official.context.showLevelInformation();
  assert.equal(official.context.levelInfoDialog.open, true);
  assert.notEqual(campaignMode.levelInfoKey('same', 'beta', 'slot-a'), campaignMode.levelInfoKey('same', 'official', 'slot-a'));
  assert.throws(() => campaignMode.levelInfoKey('same', 'invalid'));
  assert.equal(campaignMode.levelInfoKey('a:b', 'official', 'slot:a'), 'koshi-official-level-info-viewed:slot%3Aa:a%3Ab');
  assert.throws(() => campaignMode.levelInfoKey('same'), /save slot/);
});

test('custom playtests always show information without persisting campaign preferences', () => {
  const { context, storage } = runtime(true);
  context.showLevelInformation(); context.finishLevelInformation();
  context.showLevelInformation();
  assert.equal(context.levelInfoDialog.open, true);
  assert.equal(storage.size, 0);
  delete context.game.level.levelInfo;
  context.levelInfoDialog.close();
  context.showLevelInformation();
  assert.equal(context.levelInfoDialog.open, false);
});

test('hints viewing is isolated by save identity and unsaved play never remembers viewing', () => {
  const { context, storage } = runtime();
  storage.set('koshi-beta-level-info-viewed:shared-id', JSON.stringify(information()));
  context.showLevelInformation();
  assert.equal(context.levelInfoDialog.open, true, 'legacy global viewing does not belong to a slot');
  context.finishLevelInformation();
  context.runSave = { id: 'slot-b' };
  context.showLevelInformation();
  assert.equal(context.levelInfoDialog.open, true);
  context.finishLevelInformation();
  context.runSave = { id: 'replacement-slot-a' };
  context.showLevelInformation();
  assert.equal(context.levelInfoDialog.open, true, 'reusing a slot position does not inherit viewing');
  context.finishLevelInformation();
  context.runSave = { id: 'slot-a' };
  context.showLevelInformation();
  assert.equal(context.levelInfoDialog.open, false, 'returning to the original slot remembers hints');
  context.runSave = null;
  const storedCount = storage.size;
  for (let attempt = 0; attempt < 2; attempt++) {
    context.showLevelInformation();
    assert.equal(context.levelInfoDialog.open, true);
    context.finishLevelInformation();
  }
  assert.equal(storage.size, storedCount, 'unsaved play does not write viewed state');
});

test('arrow navigation stops at page boundaries and only Close or Escape exits the tips dialog', () => {
  const { context, get, calls } = runtime(true);
  const handlers = new Map();
  for (const id of ['#level-info-back', '#level-info-next', '#level-info-close', '#level-info-replay', '#level-info']) {
    get(id).addEventListener = (type, handler) => handlers.set(`${id}:${type}`, handler);
  }
  context.levelInfoReplay = get('#level-info-replay');
  vm.runInContext(source.slice(source.indexOf("levelInfoReplay.addEventListener("), source.indexOf("\nplay.addEventListener('click'")), context);
  context.showLevelInformation();
  handlers.get('#level-info-back:click')();
  assert.equal(context.infoPage, 0);
  handlers.get('#level-info-next:click')();
  handlers.get('#level-info-next:click')();
  assert.equal(context.infoPage, 1);
  assert.equal(context.levelInfoDialog.open, true);
  assert.equal(calls.length, 0);
  handlers.get('#level-info-close:click')();
  assert.equal(context.levelInfoDialog.open, false);
  assert.deepEqual(calls, [['objectives']]);
  handlers.get('#level-info-replay:click')();
  handlers.get('#level-info:keydown')({ key: 'Escape', stopPropagation() {}, preventDefault() {} });
  assert.equal(context.levelInfoDialog.open, false);
});

test('tips layout uses labelled compact arrows, a separate Close button and a green replay shortcut', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
  assert.doesNotMatch(html, /level-info-skip|Skip information|View level information/);
  assert.match(html, /id="level-info-replay" class="primary"[^>]*>Tips &amp; Hints/);
  assert.match(html, /<header><p class="eyebrow">Tips &amp; Hints<\/p><\/header>/);
  assert.match(html, /aria-label="Previous page">&#8592;/);
  assert.match(html, /aria-label="Next page">&#8594;/);
  assert.match(html, /id="level-info-close" type="button">Close/);
  assert.match(css, /#level-info-replay \{[^}]*background: #304438; color: #c0ccc2;/);
  assert.match(css, /#level-info-replay:hover \{ background: #3a5142; \}/);
  assert.match(css, /\.stat strong\.win-target, \.stat strong\.win-target span, \.briefing-conditions \{ color: #ffd36a; \}/);
  assert.match(css, /\.briefing-conditions \{[^}]*font-weight: 700;/);
  assert.match(css, /\.level-info-navigation \{ grid-column: 2;/);
  assert.match(css, /#level-info-close \{ grid-column: 3; justify-self: end;/);
});

test('storage failures are reported visibly and do not block objectives or session repeat tracking', () => {
  const { context, get, calls } = runtime();
  context.localStorage = {
    getItem() { throw new Error('Storage unavailable'); },
    setItem() { throw new Error('Storage unavailable'); },
  };
  context.showLevelInformation();
  assert.equal(context.levelInfoDialog.open, true);
  assert.equal(get('#level-info-error').hidden, false);
  assert.match(get('#level-error').textContent, /Storage unavailable/);
  context.finishLevelInformation();
  assert.equal(context.levelInfoDialog.open, false);
  assert.equal(calls.filter(([name]) => name === 'error').length, 2);
  assert.equal(calls.at(-1)[0], 'objectives');
  context.showLevelInformation();
  assert.equal(context.levelInfoDialog.open, false);
});

test('opening order is cutscene, information, objectives and direct links share the introduction', () => {
  const calls = [];
  const context = {
    game: { level: { id: '1', cutscene: {} } }, skipCutscene: { checked: false }, overlay: {},
    runSave: { id: 'slot-a' }, isCutsceneViewed: () => true,
    cutscene: { open: () => calls.push('cutscene') }, showLevelInformation: () => calls.push('information'),
  };
  vm.createContext(context);
  vm.runInContext(source.slice(source.indexOf('function showLevelIntroduction('), source.indexOf('function showLevelInformation(')), context);
  context.showLevelIntroduction();
  assert.deepEqual(calls, ['cutscene']);
  context.skipCutscene.checked = true;
  context.showLevelIntroduction();
  assert.deepEqual(calls, ['cutscene', 'information']);
  delete context.game.level.cutscene;
  context.showLevelIntroduction();
  assert.deepEqual(calls, ['cutscene', 'information', 'information']);
  assert.match(source, /KoshiCutscenePlayer[\s\S]*?showLevelInformation\(\)/);
  assert.match(source.slice(source.indexOf('function begin('), source.indexOf('function startLevel(')), /showLevelIntroduction\(\)/);
  assert.match(source, /if \(game && \(game\.level\.cutscene \|\| game\.level\.levelInfo\)[\s\S]*?location\.hash\.startsWith\('#level='\)[\s\S]*?showLevelIntroduction\(\);/);
});

const editorSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');

test('tips keep the title focused without a browser outline and break every steering caption after Brick', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
  assert.match(css, /#level-info-title:focus\s*\{\s*outline:\s*none;\s*\}/);
  const { context, get } = runtime(true);
  context.game.level.levelInfo = { pages: [{
    title: 'Steering colors', text: 'Choose a color.',
    graphics: ['brick:slow', 'brick:normal', 'brick:fast', 'slime:blue'],
  }] };
  context.showLevelInformation();
  assert.equal(get('#level-info-title').focused, true);
  const figures = get('#level-info-graphics').children;
  for (const [index, color] of ['Blue', 'Green', 'Red'].entries()) {
    const caption = figures[index].children[1];
    assert.equal(caption.children[0], `${color} Steering Brick`);
    assert.equal(caption.children[1].tagName, 'br');
    assert.equal(caption.children.length, 3);
    assert.match(caption.children[2], /^\((slow|normal|fast), \d+s cooldown\)$/);
    assert.equal(figures[index].children[0].label, INFO_GRAPHICS[['brick:slow', 'brick:normal', 'brick:fast'][index]]);
  }
  assert.equal(figures[3].children[1].textContent, 'Blue Slime');
  assert.equal(figures[3].children[1].children.length, 0);
  assert.match(source, /title\.focus\(\{ preventScroll: true \}\)/);
});

test('information lists separate steering, slime, bubble, and paintbrush colors using compatible IDs', () => {
  const groups = [
    ['brick:slow', 'brick:normal', 'brick:fast'],
    ['slime:blue', 'slime:green', 'slime:red'],
    ['object:bubble-blue', 'object:bubble-green', 'object:bubble-red'],
    ...['pencil', 'wide', 'roller'].map(brush => ['blue', 'green', 'red'].map(color => `item:paint-${brush}-${color}`)),
  ];
  for (const ids of groups) {
    const level = validateCustomLevel({ ...blank(), levelInfo: { pages: [{
      title: 'Colors', text: 'Compare each color.', graphics: ids,
    }] } });
    assert.deepEqual(level.levelInfo.pages[0].graphics, ids);
    assert.equal(new Set(ids.map(id => INFO_GRAPHICS[id])).size, 3);
    for (const [index, color] of ['Blue', 'Green', 'Red'].entries()) {
      assert.ok(INFO_GRAPHICS[ids[index]].includes(color));
    }
    const { context, get } = runtime(true);
    context.game.level.levelInfo = level.levelInfo;
    context.showLevelInformation();
    assert.deepEqual(Array.from(get('#level-info-graphics').children, figure => figure.children[0].id), ids);
  }
  for (const id of groups[0]) assert.match(INFO_GRAPHICS[id], /Steering Brick/);
});

test('editor information selector preserves all color variants and previews steering and slime as bricks', () => {
  const selected = ['brick:slow', 'brick:normal', 'brick:fast', 'slime:blue', 'slime:green', 'slime:red'];
  const nodes = [];
  const node = () => ({
    children: [], listeners: {},
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    addEventListener(type, listener) { this.listeners[type] = listener; },
    get selectedOptions() { return this.children.filter(child => child.selected); },
  });
  const pages = node(), pictures = [];
  const context = {
    INFO_GRAPHICS, COOLDOWNS: require('../src/game.js').COOLDOWNS,
    document: { createElement() { const element = node(); nodes.push(element); return element; } },
    $: () => pages,
    picture(value, control) { const image = { value, control }; pictures.push(image); return image; },
  };
  vm.createContext(context);
  vm.runInContext(editorSource.slice(editorSource.indexOf('function addInfoPage('), editorSource.indexOf('function populateLevelInfo(')), context);
  context.addInfoPage({ title: 'Colors', text: 'Compare.', graphics: selected });
  const select = nodes.find(element => element.className === 'info-graphics-select');
  assert.deepEqual(select.children.map(option => option.value), Object.keys(INFO_GRAPHICS));
  assert.deepEqual(select.selectedOptions.map(option => option.value), Object.keys(INFO_GRAPHICS).filter(id => selected.includes(id)));
  assert.deepEqual(pictures.map(({ control }) => control), [
    'info-slime', 'info-slime', 'info-slime', 'info-steering', 'info-steering', 'info-steering',
  ]);
});

test('editor steering and slime previews retain their kind and distinct slime colors', () => {
  const node = () => ({
    children: [], style: {}, attributes: {}, classList: { add() {} },
    append(child) { this.children.push(child); },
    setAttribute(name, value) { this.attributes[name] = value; },
  });
  const { SLIMES, brickSlime } = require('../src/game.js');
  const context = {
    document: { createElement: node, createElementNS: node },
    COLORS: { slow: '#7eacdb', normal: '#83bca1', fast: '#df8c81' }, SLIMES, brickSlime,
  };
  vm.createContext(context);
  vm.runInContext(editorSource.slice(editorSource.indexOf('function picture('), editorSource.indexOf('\nfunction ', editorSource.indexOf('function picture(') + 1)), context);
  for (const kind of ['slow', 'normal', 'fast']) {
    assert.equal(context.picture(kind, 'info-steering').style.backgroundColor, context.COLORS[kind]);
  }
  for (const color of ['blue', 'green', 'red']) {
    const image = context.picture(color, 'info-slime'), path = image.children[0].children[0];
    assert.equal(image.style.backgroundColor, context.COLORS.normal);
    assert.equal(path.style.fill, SLIMES[color].color);
    assert.match(path.attributes.d, /^M/);
    assert.doesNotMatch(path.attributes.d, /NaN|Infinity/);
  }
});

test('destructible and keydoor obstruction graphics are selectable and render badges on a circular obstruction', () => {
  const ids = ['object:obstruction-circle:destructible', 'object:obstruction-circle:keydoor'];
  assert.equal(INFO_GRAPHICS[ids[0]], 'Destructible Obstruction');
  assert.equal(INFO_GRAPHICS[ids[1]], 'Keydoor Obstruction');
  const level = validateCustomLevel({ ...blank(), levelInfo: { pages: [{ title: 'Obstructions', text: 'Blocked.', graphics: ids }] } });
  assert.deepEqual(level.levelInfo.pages[0].graphics, ids);
  const { OBJECTS } = require('../src/game.js');
  const guideCalls = [], canvasContext = { scale() {} };
  const guideContext = vm.createContext({
    document: { createElement: () => ({ getContext: () => canvasContext, setAttribute() {} }) },
    ctx: null, OBJECTS,
    drawObstruction(target, obstruction) {
      guideCalls.push([target === canvasContext, obstruction.type, Boolean(obstruction.destructible), Boolean(obstruction.keydoor)]);
    },
  });
  vm.runInContext(source.slice(source.indexOf('function guidePicture('), source.indexOf('\nfunction showGuideChapter(')), guideContext);
  for (const id of ids) guideContext.guidePicture(id, INFO_GRAPHICS[id]);
  assert.deepEqual(guideCalls, [[true, 'obstruction-circle', true, false], [true, 'obstruction-circle', false, true]]);
  const editorCalls = [];
  const node = () => ({
    children: [],
    append(...children) { this.children.push(...children); },
    setAttribute() {},
    getContext: () => 'editor-2d',
  });
  const editorContext = vm.createContext({
    document: { createElement: node }, OBJECTS,
    drawObstruction(target, obstruction) {
      editorCalls.push([target, obstruction.type, Boolean(obstruction.destructible), Boolean(obstruction.keydoor)]);
    },
  });
  vm.runInContext(editorSource.slice(editorSource.indexOf('function picture('), editorSource.indexOf('\nfunction ', editorSource.indexOf('function picture(') + 1)), editorContext);
  for (const id of ids) {
    const image = editorContext.picture(id, 'brick-spawn-item');
    assert.equal(image.children.length, 1);
  }
  assert.deepEqual(editorCalls, [['editor-2d', 'obstruction-circle', true, false], ['editor-2d', 'obstruction-circle', false, true]]);
});

test('terrain regions are selectable graphics with guide artwork that animates in the open dialog', () => {
  const ids = ['terrain:ice', 'terrain:water', 'terrain:lava'];
  assert.deepEqual(ids.map(id => INFO_GRAPHICS[id]), ['Ice Terrain', 'Water Terrain', 'Lava Terrain']);
  const level = validateCustomLevel({ ...blank(), levelInfo: { pages: [{ title: 'Terrain', text: 'Watch your step.', graphics: ids }] } });
  assert.deepEqual(level.levelInfo.pages[0].graphics, ids);
  const guideCalls = [];
  const canvas = () => ({ dataset: {}, attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    getContext: () => ({ setTransform() {}, clearRect() {} }) });
  const guideContext = vm.createContext({
    document: { createElement: canvas },
    KoshiBrickVisuals: { drawTerrain: (ctx, terrain, time) => guideCalls.push([terrain.type, time]) },
  });
  vm.runInContext(source.slice(source.indexOf('function guidePicture('), source.indexOf('\nfunction showGuideChapter(')), guideContext);
  for (const id of ids) {
    const image = guideContext.guidePicture(id, INFO_GRAPHICS[id]);
    assert.equal(image.className, 'guide-picture guide-terrain-picture');
    assert.equal(image.dataset.terrain, id.split(':')[1]);
    assert.equal(image.attributes['aria-label'], INFO_GRAPHICS[id], 'the label does not repeat the word terrain');
  }
  assert.deepEqual(guideCalls, [['ice', 0], ['water', 0], ['lava', 0]]);
  guideCalls.length = 0;
  const queried = [];
  guideContext.guide = { open: false };
  guideContext.levelInfoDialog = { open: true };
  guideContext.document.querySelectorAll = selector => {
    queried.push(selector);
    return ['water', 'ice', 'lava'].map(terrain => { const image = canvas(); image.dataset.terrain = terrain; return image; });
  };
  guideContext.animateGuideTerrains(2000);
  assert.deepEqual(queried, ['#level-info-graphics .guide-terrain-picture']);
  assert.deepEqual(guideCalls, [['water', 2], ['lava', 2]], 'water and lava animate while static ice is skipped');
  guideCalls.length = 0;
  guideContext.guide.open = true;
  guideContext.animateGuideTerrains(4000);
  assert.equal(queried[1], '#guide-content .guide-terrain-picture, #level-info-graphics .guide-terrain-picture');
  guideCalls.length = 0;
  guideContext.guide.open = false;
  guideContext.levelInfoDialog.open = false;
  guideContext.animateGuideTerrains(6000);
  assert.deepEqual(guideCalls, [], 'closed dialogs suspend terrain animation');
  const editorCalls = [];
  const node = () => ({ children: [], append(...children) { this.children.push(...children); }, setAttribute() {}, getContext: () => 'editor-2d' });
  const editorContext = vm.createContext({
    document: { createElement: node },
    TERRAIN_COLORS: require('../src/brick-visuals.js').TERRAIN_COLORS,
    drawTerrain: (target, terrain) => editorCalls.push([target, terrain.type, terrain.path.nodes.length]),
  });
  vm.runInContext(editorSource.slice(editorSource.indexOf('function picture('), editorSource.indexOf('\nfunction ', editorSource.indexOf('function picture(') + 1)), editorContext);
  for (const id of ids) {
    const image = editorContext.picture(id, 'brick-spawn-item');
    assert.equal(image.children.length, 1);
  }
  assert.deepEqual(editorCalls, [['editor-2d', 'ice', 4], ['editor-2d', 'water', 4], ['editor-2d', 'lava', 4]]);
});

test('editor applies validated information, removes it when disabled, and blocks invalid or read-only writes', () => {
  const handlers = new Map();
  const nodes = new Map();
  const fields = {
    '.info-title': { value: ' A concept ' }, '.info-text': { value: ' Explanation ' },
    '.info-graphics-select': { selectedOptions: [{ value: 'brick:springs' }, { value: 'food:S' }] },
  };
  const row = { querySelector: selector => fields[selector] };
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { checked: true, children: [row],
      addEventListener: (type, handler) => handlers.set(`${selector}:${type}`, handler) });
    return nodes.get(selector);
  };
  const messages = [];
  const context = {
    $, level: blank(), readOnly: () => false, validateDraft: validateCustomLevel,
    attempt: action => { try { action(); } catch (error) { messages.push(error.message); } },
    markChanged: () => messages.push('changed'), message: text => messages.push(text),
    populateLevelInfo() {},
  };
  vm.createContext(context);
  vm.runInContext(editorSource.slice(editorSource.indexOf("$('#info-enabled').addEventListener("), editorSource.indexOf('function replaceLevel(')), context);
  const apply = () => handlers.get('#level-info-form:submit')({ preventDefault() {} });
  apply();
  assert.equal(context.level.levelInfo.pages[0].title, 'A concept');
  assert.deepEqual(Array.from(context.level.levelInfo.pages[0].graphics), ['brick:springs', 'food:S']);
  fields['.info-text'].value = '';
  const previous = context.level;
  apply();
  assert.equal(context.level, previous);
  assert.match(messages.at(-1), /Level information:/);
  fields['.info-text'].value = 'Explanation';
  context.readOnly = () => true;
  $('#info-enabled').checked = false;
  apply();
  assert.equal(context.level, previous);
  context.readOnly = () => false;
  apply();
  assert.equal(Object.hasOwn(context.level, 'levelInfo'), false);
});

test('campaign inspection preserves unapplied custom information and every multi-selected graphic', () => {
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, {
      id: selector.slice(1), value: '', checked: false, disabled: false, isConnected: true, childNodes: [],
      replaceChildren(...children) { this.childNodes = children; },
    });
    return nodes.get(selector);
  };
  const options = ['food:S', 'enemy:mouse', 'brick:springs'].map(value => ({ value, selected: true }));
  const graphics = { id: '', multiple: true, options, isConnected: true,
    get selectedOptions() { return options.filter(option => option.selected); },
    get value() { return this.selectedOptions[0]?.value ?? ''; },
    set value(value) { for (const option of options) option.selected = option.value === value; },
  };
  $('#info-enabled').checked = true;
  $('#info-fields').disabled = false;
  const originalPages = [{ title: 'Unapplied title' }];
  $('#info-pages').childNodes = originalPages;
  const context = {
    $, document: { querySelectorAll: () => [$('#info-enabled'), graphics] },
    level: blank(), campaignIndex: null, committed: null, dirty: false, placing: true, activeCategory: 'bricks',
    selectedEvents: new Set(), selectedBricks: new Set(), customWorkspace: null, gesture: null,
    selectedTrackId: 'track-1', trackDrawing: true, trackDrawNodes: [{ x: .2, y: .3 }],
    selectedTerrainId: 'terrain-1', terrainDrawing: true, terrainDrawNodes: [{ x: .4, y: .5 }],
    readOnly: () => context.campaignIndex !== null, campaignPreview: () => ({ id: 'campaign' }),
    populateLevelInfo() { $('#info-pages').replaceChildren(); $('#info-enabled').checked = false; },
  };
  for (const name of ['populateSettings', 'populateCutscene', 'populateEventForm', 'populateTrackForm', 'updatePlaytest',
    'render', 'updateWinCondition', 'syncPalettes', 'showCategory', 'syncAccess', 'message']) context[name] = () => {};
  vm.createContext(context);
  vm.runInContext(editorSource.slice(editorSource.indexOf('function selectEditorLevel('), editorSource.indexOf("$('#editor-level').addEventListener(")), context);
  $('#editor-level').value = '0';
  context.selectEditorLevel();
  assert.equal(context.level.id, 'campaign');
  $('#editor-level').value = 'custom';
  context.selectEditorLevel();
  assert.equal(context.level.id, blank().id);
  assert.equal(context.selectedTrackId, 'track-1');
  assert.equal(context.trackDrawing, true);
  assert.deepEqual(context.trackDrawNodes, [{ x: .2, y: .3 }]);
  assert.equal(context.selectedTerrainId, 'terrain-1');
  assert.equal(context.terrainDrawing, true);
  assert.deepEqual(context.terrainDrawNodes, [{ x: .4, y: .5 }]);
  assert.equal($('#info-enabled').checked, true);
  assert.equal($('#info-fields').disabled, false);
  assert.equal($('#info-pages').childNodes[0], originalPages[0]);
  assert.deepEqual(graphics.selectedOptions.map(option => option.value), ['food:S', 'enemy:mouse', 'brick:springs']);
});
