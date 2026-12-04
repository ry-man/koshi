const test = require('node:test');
const assert = require('node:assert/strict');
const { Game, CAT_BLOCK_MESSAGES, CAT_BLOCK_TRIGGERS, catBlockDescription, validateCustomLevel, levelObjective, snapWheel, FOODS, ITEMS, SHIELDS, SWORDS, WEAPONS, OBJECTS, CHARACTERS, SCENE_ACCESSORIES, SCENE_ACCESSORY_GROUPS, brickRegions, brickEditRegions, COOLDOWNS, makeBricks, boardDimensions, brickPerimeter, obstructionGeometry, obstructionVertices, obstructionSpikes } = require('../src/game.js');
const { isBossType, allowsBoundaryPlacement, boundaryPlacementMargins } = require('../src/game.js');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const blank = () => ({ version: 1, id: 'Designer level', duration: 30, goal: 50, heartCost: null, brickSet: 3, events: [] });
const event = (kind = 'food', type = 'S', time = 2) => ({ kind, type, time, x: .2, y: .7, ...(kind === 'food' ? { lifetime: 5 } : {}) });

test('screen-crossing inspector creates, edits and converts events while preserving mixed percentages', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const inputs = new Map();
  const $ = selector => {
    if (!inputs.has(selector)) inputs.set(selector, {
      value: '', placeholder: '', dataset: {}, querySelector: () => null, prepend() {},
    });
    return inputs.get(selector);
  };
  const context = vm.createContext({
    $, OBJECTS, snapWheel, MIXED: '', document: { createElement: () => ({}) },
    level: { ...blank(), autoscroll: { length: 24, speed: .5, events: [] } },
    selectedEvents: new Set(), selectedBricks: new Set(), touched: new Set(), placing: false,
    common: values => values.every(value => value === values[0]) ? values[0] : '',
    selectedList: () => [...context.selectedEvents],
    mixedOption: select => { select.value = ''; },
    typeOptions() {}, syncPalettes() {}, validateDraft: validateCustomLevel, readOnly: () => false,
    markChanged() {}, setSelection() {}, message() {}, plural: count => `${count} events`,
  });
  vm.runInContext(source.slice(source.indexOf('function readEvent('), source.indexOf('function setSelection(')), context);
  vm.runInContext(source.slice(source.indexOf('function applyToSelected('), source.indexOf('function applyEventChanges(')), context);
  for (const [id, value] of Object.entries({
    'event-kind': 'food', 'event-type': 'S', 'event-time': '2', 'event-lifetime': '5',
    'event-x': '50', 'event-y': '40', 'event-location': 'fixed', 'event-formation': 'single',
    'event-trigger': 'position', 'event-spawn-percent': '25',
  })) $(`#${id}`).value = value;
  context.updateEventPlacement();
  assert.equal($('#event-time').disabled, true);
  assert.equal($('#event-spawn-percent').required, true);
  const placement = context.readEvent();
  assert.equal(placement.spawnPercent, 25);
  assert.equal(placement.time, 0);
  context.level = validateCustomLevel({ ...context.level, events: [placement, { ...placement, spawnPercent: 75 }] });
  context.selectedEvents = new Set([0, 1]); context.populateEventForm();
  assert.equal($('#event-spawn-percent').placeholder, 'Mixed');
  context.touched.add('#event-spawn-percent'); $('#event-spawn-percent').value = '50';
  context.applyToSelected();
  assert.deepEqual(Array.from(context.level.events, event => event.spawnPercent), [50, 50]);
  context.touched.clear(); context.touched.add('#event-trigger'); $('#event-trigger').value = 'time';
  $('#event-time').value = '4'; context.updateEventTrigger(); context.applyToSelected();
  assert.equal($('#event-spawn-percent').disabled, true);
  assert.ok(context.level.events.every(event => event.time === 4 && !Object.hasOwn(event, 'spawnPercent')));
  context.level.events[0].spawnPercent = 25;
  context.populateEventForm();
  assert.equal($('#event-trigger').value, '', 'different triggers display Mixed');
  $('#event-trigger').value = 'position'; context.touched.add('#event-trigger'); context.applyToSelected();
  assert.deepEqual(Array.from(context.level.events, event => event.spawnPercent), [25, 0],
    'switching mixed events preserves an existing percentage and defaults only timed events');
});

test('new editor levels default to a heart cost of 15 without changing imported levels', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const context = vm.createContext({});
  vm.runInContext(source.slice(source.indexOf('const blank ='), source.indexOf('const validateDraft ='))
    + '\nglobalThis.createBlank = blank;', context);
  assert.equal(validateCustomLevel(context.createBlank()).heartCost, 15);
  assert.equal(validateCustomLevel(blank()).heartCost, null, 'explicitly disabled heart spawning stays disabled');
  assert.equal(validateCustomLevel({ ...blank(), heartCost: 7 }).heartCost, 7);
});

test('built-in level choices start with their world-level number', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const { LEVELS } = require('../src/game.js');
  const select = { options: [], append(option) { this.options.push(option); } };
  const context = vm.createContext({
    LEVELS,
    document: { createElement: () => ({}) },
    $: selector => { assert.equal(selector, '#editor-level'); return select; },
  });
  vm.runInContext(source.slice(source.indexOf('for (const [index, campaign] of LEVELS.entries())'),
    source.indexOf('function campaignPreview(')), context);
  assert.deepEqual(select.options.map(({ value, textContent }) => [value, textContent]),
    LEVELS.map((campaign, index) => [String(index),
      `${campaign.worldId}-${campaign.number} - ${campaign.name} (read-only)`]));
});

test('obstruction rotation controls accept 5-degree increments', () => {
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  for (const id of ['brick-spawn-rotation', 'event-rotation']) {
    assert.ok(html.includes(`Rotation (degrees, 5° steps)<input id="${id}" type="number" step="5"`));
  }
});

test('enemy palette separates bosses without changing category, selection, or read-only controls', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const node = () => ({
    children: [], dataset: {}, attributes: {},
    append(...children) {
      for (const child of children) {
        if (child.parent) child.parent.children = child.parent.children.filter(item => item !== child);
        child.parent = this;
        this.children.push(child);
      }
    },
    replaceChildren(...children) { this.children = []; this.append(...children); },
    setAttribute(name, value) { this.attributes[name] = value; },
    querySelectorAll() { return []; },
  });
  const palette = node();
  const select = { value: 'boss', disabled: false, parentElement: {},
    options: [{ value: 'mouse', textContent: 'Robo Mouse' }, { value: 'boss', textContent: 'Tom the Toaster' },
      { value: 'tom-frog', textContent: 'Tom the Frog' }] };
  const entry = { select, palette, signature: null, buttons: [] };
  const context = vm.createContext({
    palettes: new Map([['event-type', entry]]), MIXED: '', isBossType, OBJECTS,
    readOnly: () => false,
    $: () => ({ value: 'enemy', parentElement: {} }),
    document: { createElement: node, querySelectorAll: () => [] },
    choiceButton: (value, name, control, action) => Object.assign(node(), { action }),
  });
  vm.runInContext(source.slice(source.indexOf('function syncPalettes('), source.indexOf('function message(')), context);
  context.syncPalettes();
  assert.equal(palette.children[0].dataset.value, 'mouse');
  const section = palette.children[1];
  assert.equal(section.attributes['aria-label'], 'Bosses');
  assert.equal(section.children[0].textContent, 'Bosses');
  assert.equal(section.children[1].children[0], entry.buttons[1]);
  assert.equal(section.children[1].children[1], entry.buttons[2]);
  assert.equal(entry.buttons[1].attributes['aria-pressed'], 'true');
  assert.equal(select.value, 'boss');
  select.disabled = true;
  context.syncPalettes();
  assert.ok(entry.buttons.every(button => button.disabled));
});

test('event inspector applies edits automatically while preserving validation and selection', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const listeners = {};
  let valid = true, applied = 0, error;
  const context = vm.createContext({
    selectedEvents: new Set([0]), touched: new Set(['#event-x']), readOnly: () => false,
    form: { checkValidity: () => valid, reportValidity() {}, addEventListener: (type, handler) => { listeners[type] = handler; } },
    attempt: action => { try { action(); } catch (failure) { error = failure.message; } },
    applyToSelected: () => { applied++; },
  });
  vm.runInContext(source.slice(source.indexOf('function applyEventChanges('), source.indexOf("$('#new-event').addEventListener")), context);
  listeners.change();
  assert.equal(applied, 1);
  valid = false;
  listeners.change();
  assert.equal(applied, 1);
  assert.match(error, /invalid value/);
  valid = true;
  context.selectedEvents.clear();
  listeners.change();
  assert.equal(applied, 1, 'placement settings never create an event until board placement');
  context.selectedEvents.add(0);
  context.readOnly = () => true;
  listeners.change();
  assert.equal(applied, 1);
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  assert.doesNotMatch(html, /id="apply-event"/);
});

test('choosing another palette object or category closes open color menus before applying the choice', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  for (const control of ['event-type', 'event-kind', 'brick-spawn-item']) {
    const menus = [{ open: true }, { open: true }];
    let click, applied = 0, synced = 0, locked = false;
    const context = vm.createContext({
      document: {
        createElement: () => ({ setAttribute() {}, append() {}, addEventListener(type, handler) { click = handler; } }),
        querySelectorAll(selector) { assert.equal(selector, '.variant-menu[open]'); return menus; },
      },
      picture() {}, readOnly: () => locked, placing: false, syncTool() { synced++; },
    });
    vm.runInContext(source.slice(source.indexOf('function choiceButton('), source.indexOf('function setupPalettes(')), context);
    context.choiceButton('battery', 'Battery', control, () => {
      assert.ok(menus.every(menu => !menu.open), 'menus close before changing object settings');
      applied++;
    });
    click({});
    assert.equal(applied, 1);
    assert.equal(synced, 1);
    assert.equal(context.placing, true);
    locked = true;
    menus[0].open = true;
    click({});
    assert.equal(applied, 1, 'read-only choices remain blocked');
    assert.equal(menus[0].open, true);
  }
});

test('color variants share a tile, preserve their types and start a fresh placement', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const node = tag => ({
    tag, children: [], dataset: {}, attributes: {}, listeners: {},
    append(...children) {
      for (const child of children) {
        if (child && typeof child === 'object') {
          if (child.parent) child.parent.children = child.parent.children.filter(item => item !== child);
          child.parent = this;
        }
        this.children.push(child);
      }
    },
    before(child) { const index = this.parent.children.indexOf(this); child.parent = this.parent; this.parent.children.splice(index, 0, child); },
    replaceChildren(...children) { this.children = []; this.append(...children); },
    get classList() { return { add: name => { this.className += ` ${name}`; } }; },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(type, action) { (this.listeners[type] ??= []).push(action); },
    querySelectorAll(selector) {
      return this.children.filter(child => child && typeof child === 'object').flatMap(child => [
        ...(selector === '.variant-menu' ? child.className?.split(' ').includes('variant-menu') ? [child] : [] : child.tag === selector ? [child] : []),
        ...child.querySelectorAll(selector),
      ]);
    },
    querySelector(selector) { return this.querySelectorAll(selector)[0]; },
  });
  for (const id of ['event-type', 'brick-spawn-item']) for (const [kind, types] of [
    ['item', ['stopwatch', 'stopwatch-green', 'stopwatch-blue']],
    ['item', ['mitt-red', 'mitt-green', 'mitt-blue']],
    ['object', ['soccer-ball', 'soccer-ball-blue', 'soccer-ball-green', 'soccer-ball-red',
      'soccer-ball-jumbo', 'soccer-ball-jumbo-blue', 'soccer-ball-jumbo-green', 'soccer-ball-jumbo-red',
      'soccer-ball-yarn-red', 'soccer-ball-yarn-green', 'soccer-ball-yarn-blue',
      'soccer-ball-paint-red', 'soccer-ball-paint-green', 'soccer-ball-paint-blue', 'soccer-ball-beanbag',
      'soccer-ball-spike', 'soccer-ball-electro', 'soccer-ball-eight', 'soccer-ball-chaos',
      'soccer-ball-paint-jumbo-red', 'soccer-ball-paint-jumbo-green', 'soccer-ball-paint-jumbo-blue', 'soccer-ball-beanbag-jumbo',
      'soccer-ball-spike-jumbo', 'soccer-ball-electro-jumbo', 'soccer-ball-eight-jumbo', 'soccer-ball-chaos-jumbo']],
  ]) {
    const values = types.map(type => id === 'event-type' ? type : `${kind}:${type}`);
    const select = { value: values[1], disabled: false, parentElement: {},
      options: values.map(value => ({ value, textContent: value })), dispatchEvent() { this.dispatched = this.value; } };
    const palette = node('div'), entry = { select, palette, signature: null, buttons: [] };
    let placements = 0, locked = false;
    const context = vm.createContext({
      palettes: new Map([[id, entry]]), MIXED: '', OBJECTS, readOnly: () => locked,
      $: () => ({ value: kind, disabled: false, parentElement: {} }),
      document: { createElement: node, querySelectorAll: () => [] }, Event: class {},
      picture: () => node('span'), startPlacement: () => placements++,
      choiceButton: (value, name, control, action) => Object.assign(node('button'), { action }),
    });
    vm.runInContext(source.slice(source.indexOf('function syncPalettes('), source.indexOf('function message(')), context);
    context.syncPalettes();
    assert.equal(palette.children.length, 1);
    const menu = palette.children[0], summary = menu.children[0];
    assert.ok(menu.className.split(' ').includes('variant-menu'));
    assert.equal(menu.dataset.selected, 'true');
    assert.deepEqual(menu.children[1].children.map(button => button.dataset.value), values);
    summary.listeners.click[0]({ preventDefault() { throw new Error('Unexpected block'); } });
    assert.equal(placements, id === 'event-type' ? 1 : 0);
    entry.buttons.at(-1).action();
    assert.equal(select.dispatched, values.at(-1), 'the actual colored type is dispatched');
    entry.buttons.at(-1).listeners.click[0]();
    assert.equal(menu.open, false);
    locked = true; menu.open = true; context.syncPalettes();
    assert.equal(menu.open, false);
    let prevented = false;
    summary.listeners.click[0]({ preventDefault() { prevented = true; } });
    assert.equal(prevented, true, 'campaign palettes cannot start a placement');
  }
});

test('Cat Circle palette and timeline artwork use the shared circle renderer', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const canvases = [], calls = [];
  const context = vm.createContext({
    $: () => ({ value: 'object' }), OBJECTS,
    document: { createElement(tag) {
      const node = { className: '', append(child) { this.child = child; }, setAttribute() {}, getContext: () => 'context' };
      if (tag === 'canvas') canvases.push(node);
      return node;
    } },
    drawCatCircle: (ctx, circle) => calls.push([ctx, circle]),
  });
  vm.runInContext(source.slice(source.indexOf('function picture('), source.indexOf('function choiceButton(')), context);
  context.picture('cat-circle', 'event-type');
  context.picture('object:cat-circle', 'brick-spawn-item');
  assert.equal(canvases.length, 2);
  assert.ok(canvases.every(canvas => canvas.width === 64 && canvas.height === 64));
  assert.ok(calls.every(([ctx, circle]) => ctx === 'context' && circle.radius === OBJECTS['cat-circle'].radius));
});

test('board placement selects the new event and inspector changes edit it instead of a future placement', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  for (const [kind, type] of [['food', 'S'], ['enemy', 'mouse'], ['weapon', 'wood'], ['item', 'key'], ['object', 'soccer-ball']]) {
    const nodes = new Map(), listeners = {};
    let reject = false, failure, populated = 0, rendered = 0, changed = 0;
    const context = vm.createContext({
      level: { ...blank(), events: [event()] }, activeCategory: kind, placing: true,
      selectedEvents: new Set([0]), selectedBricks: new Set(['old-brick']), touched: new Set(),
      MIXED: '', OBJECTS, snapWheel, readOnly: () => false,
      $: selector => {
        if (!nodes.has(selector)) nodes.set(selector, { value: '', disabled: false });
        return nodes.get(selector);
      },
      form: {
        reportValidity: () => true, checkValidity: () => true,
        addEventListener(type, handler) { listeners[type] = handler; },
      },
      pointerPosition: () => ({ x: .35, y: .65 }),
      placementPosition: (x, y) => ({ x, y }),
      discretePreviewTime: Math.round,
      readEvent: () => ({ ...event(kind, type), x: .1, y: .1 }),
      validateDraft: draft => {
        if (reject) throw new Error('Rejected placement');
        return validateCustomLevel(draft);
      },
      attempt: action => { try { action(); } catch (error) { failure = error; } },
      selectedList: () => [...context.selectedEvents],
      common: values => values[0],
      showCategory(category) { context.activeCategory = category; },
      populateEventForm() {
        populated++;
        const selected = context.level.events[[...context.selectedEvents][0]];
        context.$('#event-time').value = String(selected.time);
        context.$('#event-x').value = String(selected.x * 100);
        context.$('#event-y').value = String(selected.y * 100);
        context.touched.clear();
      },
      markChanged() { changed++; }, render() { rendered++; },
      message() {}, description: () => type, plural: (count, noun) => `${count} ${noun}`,
    });
    vm.runInContext(source.slice(source.indexOf('function setSelection('), source.indexOf('function toggled(')), context);
    vm.runInContext(source.slice(source.indexOf('function placeAt('), source.indexOf("board.addEventListener('pointerdown'")), context);
    vm.runInContext(source.slice(source.indexOf('function applyToSelected('), source.indexOf("$('#new-event').addEventListener")), context);
    context.$('#timeline').value = '7.3';
    const original = { ...context.level.events[0] };
    context.placeAt({});
    assert.ifError(failure);
    assert.equal(context.level.events.length, 2);
    assert.deepEqual([...context.selectedEvents], [1]);
    assert.equal(context.selectedBricks.size, 0);
    assert.equal(context.placing, true);
    assert.equal(context.activeCategory, kind);
    assert.equal(context.$('#event-time').value, '7');
    assert.equal(context.$('#event-x').value, '35');
    assert.equal(context.$('#event-y').value, '65');
    assert.equal(populated, 1);
    assert.equal(rendered, 1);
    assert.equal(changed, 1);

    context.$('#event-x').value = '80';
    context.touched.add('#event-x');
    listeners.change();
    assert.ifError(failure);
    assert.equal(context.level.events.length, 2, 'inspector changes do not append events');
    assert.equal(context.level.events[1].x, .8);
    assert.deepEqual(context.level.events[0], original);
    assert.deepEqual([...context.selectedEvents], [1]);
    assert.equal(context.placing, true, 'detail edits retain placement mode');

    context.placeAt({});
    context.placeAt({});
    assert.equal(context.level.events.length, 4);
    assert.deepEqual([...context.selectedEvents], [3]);
    context.$('#event-x').value = '90';
    context.touched.add('#event-x');
    listeners.change();
    assert.equal(context.level.events[3].x, .9);
    assert.equal(context.level.events[2].x, .35, 'only the newest placement receives detail changes');
    assert.equal(context.placing, true);

    const before = JSON.stringify(context.level);
    reject = true;
    context.placeAt({});
    assert.match(failure.message, /Rejected placement/);
    assert.equal(JSON.stringify(context.level), before);
    assert.deepEqual([...context.selectedEvents], [3], 'failed placements preserve selection');
    assert.equal(populated, 5);
    assert.equal(rendered, 5);
    assert.equal(changed, 5);
  }
});

test('Discretize X, Y snaps placements and moves to rendered dot centers without changing existing data', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const checkbox = { checked: false };
  const area = { clientLeft: 1, clientTop: 1, getBoundingClientRect: () => ({ width: 503.5, height: 301.25 }) };
  const level = blank();
  level.events = [event(), event('enemy', 'wheel')];
  const context = vm.createContext({
    $: selector => selector === '#discretize-xy' ? checkbox : area,
    getComputedStyle: () => ({ backgroundSize: '18px 18px' }),
    level, previewGame: new Game(() => .5, { customLevel: blank() }), readOnly: () => false, snapWheel, allowsBoundaryPlacement,
  });
  vm.runInContext(source.slice(source.indexOf('function placementGrid('), source.indexOf('function pointerPosition(')), context);
  assert.equal(context.placementPosition(.237, .641).x, .237);
  assert.equal(context.placementPosition(.237, .641).y, .641);
  const before = JSON.stringify(level);
  checkbox.checked = true;
  assert.equal(JSON.stringify(level), before);
  for (const dimensions of [{ width: 503.5, height: 301.25 }, { width: 185.75, height: 487.5 }]) {
    area.getBoundingClientRect = () => dimensions;
    for (const [x, y] of [[.237, .641], [0, 0], [1, 1], [-2, 3]]) {
      const point = context.placementPosition(x, y);
      for (const [axis, length] of [['x', dimensions.width], ['y', dimensions.height]]) {
        const dotIndex = (point[axis] * length - 10) / 18;
        assert.ok(Math.abs(dotIndex - Math.round(dotIndex)) < 1e-10);
        assert.ok(point[axis] > 0 && point[axis] < 1);
      }
    }
    const start = context.placementPosition(.237, .641);
    const next = context.placementPosition(start.x + 18 / dimensions.width, start.y);
    assert.ok(Math.abs((next.x - start.x) * dimensions.width - 18) < 1e-10, 'arrow step advances exactly one dot');
    context.moveEvent(0, .237, .641);
    assert.equal(level.events[0].x, start.x);
    assert.equal(level.events[0].y, start.y);
  }
  context.moveEvent(1, .237, .641);
  assert.ok([level.events[1].x, level.events[1].y].some(value => value === 0 || value === 1), 'perimeter enemies keep edge snapping');
  checkbox.checked = false;
  context.moveEvent(0, .237, .641);
  assert.equal(level.events[0].x, .237);
  assert.equal(level.events[0].y, .641);
  const placed = [];
  Object.assign(context, {
    activeCategory: 'food', form: { reportValidity: () => true },
    pointerPosition: () => ({ x: .237, y: .641 }),
    readEvent: () => event(), attempt: action => action(),
    discretePreviewTime: value => Math.round(value),
    validateDraft: candidate => { placed.push(candidate.events.at(-1)); return candidate; },
    markChanged() {}, setSelection() {}, render() {}, message() {}, description: () => 'food',
  });
  vm.runInContext(source.slice(source.indexOf('function placeAt('), source.indexOf("board.addEventListener('pointerdown'")), context);
  context.$ = selector => selector === '#timeline' ? { value: 7.3 } : selector === '#discretize-xy' ? checkbox : area;
  context.placeAt({});
  assert.equal(placed[0].x, .237);
  assert.equal(placed[0].time, 7);
  checkbox.checked = true;
  context.placeAt({});
  assert.equal(placed[1].x, context.placementPosition(.237, .641).x);
  assert.equal(placed[1].y, context.placementPosition(.237, .641).y);
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  assert.match(html, /<input id="discretize-xy" type="checkbox" checked> Discretize X, Y/);
  assert.match(html, /<option value="1" selected>1s<\/option>/);
});

test('full grid toggle shows alignment guides and highlights markers sharing an axis', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const start = source.indexOf('function alignmentAxes(');
  const end = source.indexOf('\nfunction ', start + 1);
  const context = vm.createContext({});
  vm.runInContext(source.slice(start, end), context);
  assert.deepEqual(JSON.parse(JSON.stringify(context.alignmentAxes(
    { x: 100, y: 200 }, [{ x: 101, y: 240 }, { x: 150, y: 201 }], 2, 2))),
  { vertical: true, horizontal: true });
  assert.deepEqual(JSON.parse(JSON.stringify(context.alignmentAxes(
    { x: 100, y: 200 }, [{ x: 104, y: 240 }, { x: 150, y: 204 }], 2, 2))),
  { vertical: false, horizontal: false });
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  const css = readFileSync(path.join(__dirname, '..', 'editor.css'), 'utf8');
  const editor = source.slice(source.indexOf("$('#full-grid').addEventListener"), source.indexOf("new ResizeObserver"));
  assert.match(html, /id="full-grid" type="checkbox"> Full Grid/);
  assert.match(html, /id="alignment-guides"/);
  assert.match(editor, /renderBoard/);
  assert.match(source, /gesture\?\.type === 'marker' && gesture\.moved/);
  assert.match(source, /marker\.classList\.toggle\('alignment-highlight'/);
  assert.match(css, /#full-grid-overlay\s*\{[^}]*inset: 0;[^}]*background-image:/);
  assert.match(css, /#alignment-guides line\s*\{[^}]*stroke:/);
  assert.match(css, /\.marker\.alignment-highlight\s*\{[^}]*drop-shadow/);
});

test('board gestures draw terrain and place fixed enemies and items on the boundary bricks', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  for (const portrait of [false, true]) {
    const level = blank(), previewGame = new Game(() => .5, { customLevel: level, portrait });
    const b = previewGame.bounds(), listeners = {}, selected = [];
    const board = {
      clientWidth: previewGame.width, clientHeight: previewGame.height, clientLeft: 0, clientTop: 0,
      getBoundingClientRect: () => ({ left: 0, top: 0 }),
      addEventListener(type, handler) { listeners[type] = handler; },
      setPointerCapture() {}, hasPointerCapture: () => false,
    };
    const controls = {
      '#discretize-xy': { checked: true }, '#centerlines': { checked: false },
      '#playable-area': { clientLeft: 1, clientTop: 1,
        getBoundingClientRect: () => ({ width: b.right - b.left, height: b.bottom - b.top }) },
      '#event-location': { value: 'fixed' }, '#event-formation': { value: 'single' },
      '#event-type': { value: 'mouse' }, '#timeline': { value: 2 }, '#selection-box': {},
    };
    const context = vm.createContext({
      level, previewGame, board, $: selector => controls[selector],
      allowsBoundaryPlacement, boundaryPlacementMargins, getComputedStyle: () => ({ backgroundSize: '18px' }),
      readOnly: () => false, form: { reportValidity: () => true }, validateDraft: validateCustomLevel,
      readEvent: () => event(context.activeCategory, controls['#event-type'].value),
      attempt: action => action(), isAdditive: () => false, discretePreviewTime: Math.round,
      gesture: null, placing: true, activeCategory: 'terrain', terrainDrawing: true, terrainDrawNodes: [],
      choose: (kind, key) => selected.push([kind, key]), focusBrick() {},
      renderBoard() {}, markChanged() {}, setSelection() {}, message() {}, description() {},
    });
    vm.runInContext(source.slice(source.indexOf('function placementGrid('), source.indexOf("board.addEventListener('keydown'")), context);
    const clickBrick = (clientX, clientY) => {
      const input = { button: 0, pointerId: 1, clientX, clientY, target: { closest: () => ({ dataset: { region: 'brick' } }) } };
      listeners.pointerdown(input);
      listeners.pointerup(input);
    };
    const point = node => previewGame.campaignEventPoint(node.x, node.y);
    for (const xy of [[30, 30], [previewGame.width - 30, 30],
      [previewGame.width - 30, previewGame.height - 30], [30, previewGame.height - 30]]) clickBrick(...xy);
    const water = { id: 'shore-to-shore', type: 'water', nodes: [...context.terrainDrawNodes] };
    const game = new Game(() => .5, { customLevel: { ...level, terrains: [water] }, portrait });
    for (const x of [b.left - 10, b.right + 10]) {
      assert.equal(game.terrainAt(x, b.top + 10).type, 'water');
    }

    for (const [kind, type] of [['enemy', 'mouse'], ['item', 'key']]) {
      context.activeCategory = kind; controls['#event-type'].value = type;
      clickBrick(30, previewGame.height / 2);
      const placed = context.level.events.at(-1), position = point(placed);
      assert.equal(placed.kind, kind);
      assert.ok(position.x >= 8 && position.x <= 53, `${kind} center overlaps the left brick strip`);
      const { x, y } = previewGame.campaignSourceCoordinates(2, .5);
      context.moveEvent(context.level.events.length - 1, x, y);
      assert.ok(Math.abs(point(context.level.events.at(-1)).x - (previewGame.width - 8)) < 1e-9);
    }
    assert.deepEqual(selected, []);
    context.placing = false;
    clickBrick(30, previewGame.height / 2);
    assert.deepEqual(selected, [['brick', 'brick']]);
  }
});

test('coordinate spacing controls keep dots, full-board lines, steps and centerline snapping aligned', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const controls = {
    '#discretize-xy': { checked: true },
    '#coordinate-discretization': { value: '1' },
    '#full-grid': { checked: true },
    '#centerlines': { checked: false },
    '#full-grid-overlay': { style: {} },
    '#centerline-guides': {
      setAttribute(name, value) { this[name] = value; },
      replaceChildren() { this.lines = []; },
      append(line) { this.lines.push(line); },
    },
    '#playable-area': {
      clientLeft: 1, clientTop: 1,
      getBoundingClientRect: () => ({ left: 37.25, top: 65.5, width: 503.5, height: 301.25 }),
    },
  };
  const board = {
    clientLeft: 1, clientTop: 1, style: { setProperty(name, value) { this[name] = value; } },
    getBoundingClientRect: () => ({ left: 10, top: 20 }),
  };
  const context = vm.createContext({
    $: selector => controls[selector], board,
    getComputedStyle: () => ({ backgroundSize: board.style['--grid-spacing'] }),
    document: { createElementNS: () => ({ setAttribute(name, value) { this[name] = value; } }) },
  });
  vm.runInContext(source.slice(source.indexOf('function placementGrid('), source.indexOf('function moveEvent(')), context);
  for (const portrait of [false, true]) {
    context.previewGame = new Game(() => .5, { customLevel: blank(), portrait });
    for (const multiplier of [.25, .5, 1, 2, 4, 8]) {
      controls['#coordinate-discretization'].value = String(multiplier);
      controls['#centerlines'].checked = false;
      context.renderPlacementGuides();
      const spacing = 18 * multiplier;
      assert.equal(board.style['--grid-spacing'], `${spacing}px`);
      assert.equal(controls['#full-grid-overlay'].style.backgroundPosition, `${27.25 + spacing / 2}px ${45.5 + spacing / 2}px`);
      const snapped = context.placementPosition(.237, .641);
      const displayed = context.previewGame.campaignEventCoordinates(snapped.x, snapped.y);
      for (const [axis, length] of [['x', 503.5], ['y', 301.25]]) {
        const index = (displayed[axis] * length - 1 - spacing / 2) / spacing;
        assert.ok(Math.abs(index - Math.round(index)) < 1e-10);
      }
      const step = context.placementStep([1, 0]);
      const origin = context.previewGame.campaignEventCoordinates(0, 0);
      const displayedStep = context.previewGame.campaignEventCoordinates(step.x, step.y);
      assert.ok(Math.abs(displayedStep.x - origin.x - spacing / 503.5) < 1e-10);
      controls['#centerlines'].checked = true;
      context.renderPlacementGuides();
      const guides = controls['#centerline-guides'];
      assert.equal(guides.hidden, false);
      assert.equal(guides.lines.length, 2);
      assert.equal(guides.lines[0].y1, 0);
      assert.equal(guides.lines[0].y2, context.previewGame.height);
      assert.equal(guides.lines[1].x1, 0);
      assert.equal(guides.lines[1].x2, context.previewGame.width);
      for (const [x, y, axis, other] of [[.5, .23, 'x', 'y'], [.23, .5, 'y', 'x']]) {
        const input = context.previewGame.campaignSourceCoordinates(x, y);
        const result = context.placementPosition(input.x, input.y);
        const output = context.previewGame.campaignEventCoordinates(result.x, result.y);
        assert.equal(output[axis], .5, 'centerline is available even when not a grid coordinate');
        const length = other === 'x' ? 503.5 : 301.25;
        const index = (output[other] * length - 1 - spacing / 2) / spacing;
        assert.ok(Math.abs(index - Math.round(index)) < 1e-10, 'the coordinate along the axis still uses the grid');
      }
    }
  }
  controls['#full-grid'].checked = false;
  controls['#centerlines'].checked = false;
  context.renderPlacementGuides();
  assert.equal(controls['#full-grid-overlay'].hidden, true);
  assert.equal(controls['#centerline-guides'].hidden, true);
});

test('selection discretization and symmetry preserve random placements, relative spacing and atomic validation', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const checkbox = { checked: false };
  const area = { clientLeft: 1, clientTop: 1, getBoundingClientRect: () => ({ width: 503.5, height: 301.25 }) };
  const context = vm.createContext({
    $: selector => selector === '#discretize-xy' ? checkbox : area,
    getComputedStyle: () => ({ backgroundSize: '9px 9px' }),
    activeCategory: 'food', readOnly: () => false, snapWheel, allowsBoundaryPlacement,
    selectedList: () => [0, 1, 2], selectedBricks: new Set(['spawner']),
    spawnTemplates: () => [{ event: { ...event(), x: .31, y: .41 }, spawnKey: 'spawner' }],
    updateSpawnTemplateDraft: (key, spawn, draft) => { draft.spawn = spawn; },
    validateDraft: candidate => validateCustomLevel(candidate),
    pausePreview() {}, markChanged() {}, populateEventForm() {}, renderBoard() {},
  });
  vm.runInContext(source.slice(source.indexOf('function selectedPlacementTargets('), source.indexOf('function relativeTimelineLayout(')), context);
  vm.runInContext(source.slice(source.indexOf('function placementGrid('), source.indexOf('function pointerPosition(')), context);
  for (const portrait of [false, true]) {
    const initial = { ...blank(), events: [
      { ...event(), x: .21, y: .32 }, { ...event(), x: .61, y: .53 },
      { ...event(), random: true },
    ] };
    delete initial.events[2].x; delete initial.events[2].y;
    context.level = initial;
    context.previewGame = new Game(() => .5, { customLevel: initial, portrait });
    checkbox.checked = false;
    context.transformSelection('discretize');
    assert.equal(context.level, initial, 'disabled discretization is a true no-op');
    checkbox.checked = true;
    context.validateDraft = candidate => candidate;
    const expected = context.placementPosition(.21, .32);
    context.transformSelection('discretize');
    assert.deepEqual(JSON.parse(JSON.stringify(context.level.events[0])), { ...initial.events[0], ...expected });
    assert.deepEqual(context.level.events[2], initial.events[2]);
    assert.ok(context.level.spawn.x !== .31, 'selected spawning-brick template is discretized too');
    for (const [mode, axis] of [['vertical', 'x'], ['horizontal', 'y']]) {
      context.level = initial;
      const before = context.selectedPlacementTargets().map(({ point }) =>
        context.previewGame.campaignEventCoordinates(point.x, point.y));
      context.transformSelection(mode);
      const after = [...context.level.events.slice(0, 2), context.level.spawn].map(point =>
        context.previewGame.campaignEventCoordinates(point.x, point.y));
      assert.ok(Math.abs(after.reduce((sum, point) => sum + point[axis], 0) / after.length - .5) < 1e-10);
      for (let i = 1; i < after.length; i++) for (const dimension of ['x', 'y']) {
        assert.ok(Math.abs((after[i][dimension] - after[0][dimension]) - (before[i][dimension] - before[0][dimension])) < 1e-10);
      }
      assert.deepEqual(context.level.events[2], initial.events[2]);
    }
  }
  context.spawnTemplates = () => [];
  context.selectedList = () => [0, 1, 2];
  context.level = { ...blank(), events: [0, .1, 1].map(x => ({ ...event(), x })) };
  context.previewGame = new Game(() => .5, { customLevel: context.level });
  const before = JSON.stringify(context.level);
  assert.throws(() => context.transformSelection('vertical'), /outside the playable area/);
  assert.equal(JSON.stringify(context.level), before);
  context.selectedList = () => [0];
  context.level = { ...blank(), events: [{ ...event('enemy', 'wheel'), x: 0, y: .3 }] };
  assert.throws(() => context.transformSelection('vertical'), /perimeter enemy off its required edge/);
  context.readOnly = () => true;
  const locked = context.level;
  context.transformSelection('horizontal');
  assert.equal(context.level, locked, 'read-only levels cannot be transformed');
});

test('selection transforms update a chosen track or terrain node, all outline nodes, and pending drawing nodes', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const context = vm.createContext({
    $: () => ({ checked: true }),
    readOnly: () => false, pausePreview() {}, markChanged() {}, renderBoard() {},
    validateDraft: candidate => validateCustomLevel(candidate),
    placementPosition: (x, y) => ({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }),
    allowsBoundaryPlacement, boundaryPlacementMargins,
  });
  vm.runInContext(source.slice(source.indexOf('function selectedPlacementTargets('), source.indexOf('function relativeTimelineLayout(')), context);
  for (const [category, key, idKey, nodesKey, selectedKey, drawingKey] of [
    ['tracks', 'tracks', 'selectedTrackId', 'trackDrawNodes', 'selectedTrackNode', 'trackDrawing'],
    ['terrain', 'terrains', 'selectedTerrainId', 'terrainDrawNodes', 'selectedTerrainNode', 'terrainDrawing'],
  ]) {
    const nodes = [{ x: .23, y: .31 }, { x: .63, y: .31 }, { x: .43, y: .71 }];
    context.activeCategory = category;
    context[idKey] = 'outline'; context[drawingKey] = false;
    context.level = { ...blank(), [key]: [{ id: 'outline', type: 'water', speed: 60, power: 'yellow', closed: false, nodes }] };
    context.previewGame = new Game(() => .5, { customLevel: context.level });
    context[nodesKey] = nodes;
    context[selectedKey] = 1;
    context.transformSelection('discretize');
    assert.deepEqual(JSON.parse(JSON.stringify(context.level[key][0].nodes)), [nodes[0], { x: .6, y: .3 }, nodes[2]]);
    assert.deepEqual(JSON.parse(JSON.stringify(context[nodesKey])), JSON.parse(JSON.stringify(context.level[key][0].nodes)));
    context[selectedKey] = -1;
    const before = context.level[key][0].nodes;
    context.transformSelection('vertical');
    const result = context.level[key][0].nodes;
    assert.ok(Math.abs(result.reduce((sum, node) => sum + node.x, 0) / result.length - .5) < 1e-10);
    assert.ok(Math.abs(result[1].x - result[0].x - (before[1].x - before[0].x)) < 1e-10);
    context[drawingKey] = true;
    const saved = JSON.stringify(context.level);
    context.transformSelection('horizontal');
    assert.equal(JSON.stringify(context.level), saved, 'drawing nodes stay in the unapplied draft');
    assert.ok(Math.abs(context[nodesKey].reduce((sum, node) => sum + node.y, 0) / nodes.length - .5) < 1e-10);
    context[drawingKey] = false;
    context[nodesKey] = context.level[key][0].nodes;
    context[selectedKey] = 0;
    const savedNodes = JSON.stringify(context[nodesKey]);
    context.validateDraft = () => { throw new Error('Invalid outline'); };
    assert.throws(() => context.transformSelection('discretize'), /Invalid outline/);
    assert.equal(JSON.stringify(context[nodesKey]), savedNodes, 'failed validation leaves node drafts unchanged');
    assert.equal(JSON.stringify(context.level), saved);
    context.validateDraft = candidate => validateCustomLevel(candidate);
  }
});

test('the event timeline grows with its contents without changing overlap-dialog scrolling', () => {
  const css = readFileSync(path.join(__dirname, '..', 'editor.css'), 'utf8');
  assert.match(css, /#event-list\s*\{[^}]*max-height: none;[^}]*overflow: visible;/);
  assert.match(css, /\.event-timeline\s*\{[^}]*grid-template-columns: repeat\(auto-fill,/);
  assert.match(css, /\.overlap-picker\s*\{[^}]*max-height: calc\(100dvh - 24px\);[^}]*overflow-y: auto;/);
});

test('the event timeline defaults to Time Plot while keeping Detailed available', () => {
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  const select = html.match(/<select id="event-timeline-view">([\s\S]*?)<\/select>/)[1];
  assert.match(select, /<option value="relative" selected>Time Plot<\/option>/);
  assert.match(select, /<option value="compact">Detailed<\/option>/);
});

test('new levels reset Dynamic View only after confirming unsaved changes', () => {
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  const library = html.match(/<section class="editor-panel" aria-label="Level library">([\s\S]*?)<\/section>/)[1];
  assert.doesNotMatch(library, /data-campaign-label/);
  assert.match(library, /<button id="new-level" type="button">New level<\/button>\s*<label>Game version/);
  assert.equal((html.match(/id="new-level"/g) ?? []).length, 1);
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const toggle = { checked: false };
  let create, replacements = 0;
  const context = vm.createContext({
    $: selector => selector === '#dynamic-view' ? toggle : {
      addEventListener: (_, callback) => { create = callback; },
    },
    dirty: true, confirm: () => false, blank: () => blank(),
    replaceLevel: () => { replacements++; assert.equal(toggle.checked, true); },
    message() {},
  });
  vm.runInContext(source.slice(source.indexOf("$('#new-level').addEventListener"),
    source.indexOf("$('#playtest').addEventListener")), context);
  create();
  assert.equal(toggle.checked, false);
  assert.equal(replacements, 0);
  context.confirm = () => true;
  create();
  assert.equal(toggle.checked, true);
  assert.equal(replacements, 1);
  toggle.checked = false;
  context.dirty = false;
  create();
  assert.equal(toggle.checked, true);
  assert.equal(replacements, 2);
});

test('Print, paste, and open JSON files use validated level import without draft controls', async () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, {
      value: '',
      listeners: {}, addEventListener(type, action) { this.listeners[type] = action; },
      click() { this.clicked = true; },
    });
    return nodes.get(selector);
  };
  const messages = [], errors = [], confirmations = [];
  let allowImport = true;
  const context = vm.createContext({
    $, level: blank(), validateCustomLevel, cutsceneError: null, levelInfoError: null, trackDrawing: false, terrainDrawing: false, selectedEvents: new Set(), touched: new Set(),
    confirm: text => { confirmations.push(text); return allowImport; },
    message: (text, error = false) => messages.push({ text, error }),
    console: { error: (...args) => errors.push(args) },
  });
  vm.runInContext(source.slice(source.indexOf('function attempt('), source.indexOf('function markChanged(')), context);
  context.replaceLevel = candidate => { context.level = validateCustomLevel(candidate); };
  vm.runInContext(source.slice(source.indexOf('function validateSavedLevel('), source.indexOf("$('#new-level').addEventListener")), context);
  $('#generate-json').listeners.click();
  assert.equal($('#level-json').value, JSON.stringify(validateCustomLevel(blank()), null, 2));
  const loaded = { ...blank(), id: 'Pasted level', events: [event()] };
  $('#level-json').value = JSON.stringify(loaded);
  const beforeCancelledImport = context.level;
  allowImport = false;
  $('#import-json').listeners.click();
  assert.equal(context.level, beforeCancelledImport, 'cancelled confirmation leaves the level unchanged');
  assert.equal(confirmations.at(-1), 'Are you sure you want to update the editor with the input JSON? Any unsaved data will be lost.');
  allowImport = true;
  $('#import-json').listeners.click();
  assert.deepEqual(JSON.parse(JSON.stringify(context.level)), validateCustomLevel(loaded));
  const fileInput = $('#import-file');
  fileInput.files = [{ name: '1-1.json', text: async () => JSON.stringify(loaded) }];
  await fileInput.listeners.change();
  assert.deepEqual(JSON.parse(JSON.stringify(context.level)), validateCustomLevel(loaded));
  assert.equal($('#level-json').value, JSON.stringify(loaded));
  assert.equal(fileInput.value, '');
  $('#import-file-button').listeners.click();
  assert.equal(fileInput.clicked, true, 'the visible button opens the file picker');
  const before = context.level;
  const invalidFiles = [
    { name: 'invalid.json', text: async () => '{' },
    { name: 'invalid-level.json', text: async () => JSON.stringify({ ...loaded, duration: -1 }) },
  ];
  for (const file of invalidFiles) {
    fileInput.files = [file];
    await fileInput.listeners.change();
    assert.equal(context.level, before, 'invalid files leave the level unchanged');
    assert.equal(fileInput.value, '');
    assert.equal(messages.at(-1).error, true);
  }
  for (const invalid of ['{', JSON.stringify({ ...loaded, duration: -1 })]) {
    $('#level-json').value = invalid;
    $('#import-json').listeners.click();
    assert.equal(context.level, before, 'invalid JSON leaves the level unchanged');
    assert.equal(messages.at(-1).error, true);
  }
  assert.equal(errors.length, 4);
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  const panel = html.slice(html.indexOf('<fieldset id="files-access"'), html.indexOf('</fieldset>', html.indexOf('<fieldset id="files-access"')));
  assert.equal((panel.match(/<button /g) ?? []).length, 3);
  assert.equal((panel.match(/<textarea /g) ?? []).length, 1);
  for (const label of ['Print JSON', 'Load JSON', 'Open JSON file']) assert.ok(panel.includes(`>${label}</button>`));
  assert.match(panel, /id="import-file" type="file" accept="\.json,application\/json"/);
  assert.doesNotMatch(panel, /json-filename|json-directory|save-draft|load-draft|download-json/);
  assert.doesNotMatch(source, /showDirectoryPicker|createWritable|#save-draft|#load-draft|#download-json/);
});

test('cutscene cards preserve individual actors and new lines inherit the full scene', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  class Node {
    constructor(tag) {
      this.tag = tag; this.children = []; this.listeners = {}; this.value = ''; this.checked = false; this.disabled = false;
      this.classList = { add() {}, remove() {} };
    }
    append(...children) {
      for (const child of children) if (typeof child !== 'string') {
        if (child.parentElement) child.remove();
        child.parentElement = this; this.children.push(child);
      }
    }
    replaceChildren(...children) { this.children = []; this.append(...children); }
    insertBefore(child, reference) {
      child.remove();
      child.parentElement = this;
      const index = reference ? this.children.indexOf(reference) : this.children.length;
      this.children.splice(index, 0, child);
    }
    addEventListener(type, handler) { this.listeners[type] = handler; }
    setAttribute(name, value) { this[name] = value; }
    remove() { this.parentElement.children = this.parentElement.children.filter(child => child !== this); }
    focus() {}
    showModal() { this.open = true; }
    close() { this.open = false; }
    setPointerCapture(id) { this.pointerId = id; }
    hasPointerCapture(id) { return this.pointerId === id; }
    releasePointerCapture() { this.pointerId = null; }
    getBoundingClientRect() { return { left: 0, width: 190 }; }
    get nextSibling() { return this.parentElement.children[this.parentElement.children.indexOf(this) + 1] ?? null; }
    closest(selector) {
      if (selector === '.scene-character') return this.className === 'scene-character' ? this : this.parentElement?.closest(selector);
      return selector.split(', ').includes(this.tag) ? this : this.parentElement?.closest(selector);
    }
    get lastElementChild() { return this.children.at(-1); }
    querySelector(selector) { return this.querySelectorAll(selector)[0]; }
    querySelectorAll(selector) {
      if (selector.startsWith('.scene-cast ')) return this.querySelector('.scene-cast').querySelectorAll(selector.split(' ')[1]);
      return this.children.flatMap(child => [
        ...(selector.startsWith('.') ? child.className === selector.slice(1) ? [child] : []
          : child.tag === selector ? [child] : []),
        ...child.querySelectorAll(selector),
      ]);
    }
  }
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, new Node());
    return nodes.get(selector);
  };
  let changes = 0;
  let dropTarget;
  const context = vm.createContext({
    $, level: blank(), CHARACTERS: {
      koshi: 'Koshi', mouse: 'Mouse', wheel: 'Wheel', ram: 'Ram', boss: 'Boss', 'tom-frog': 'Frog', tom: 'Tom',
    },
    isBossType: character => ['boss', 'tom-frog'].includes(character),
    SCENE_ACCESSORIES, SCENE_ACCESSORY_GROUPS,
    document: { createElement: tag => new Node(tag), elementFromPoint: () => dropTarget },
    validateDraft: value => validateCustomLevel(value, { allowUnpairedPortals: true, allowIncompleteBoss: true }),
    validateCustomLevel, readOnly: () => false, markChanged: () => changes++, selectedEvents: new Set(), touched: new Set(),
    message: (text, error) => { $('#editor-message').textContent = text; $('#editor-message').error = Boolean(error); },
    console: { error() {} }, dirty: false, trackDrawing: false, terrainDrawing: false,
  });
  vm.runInContext(source.slice(source.indexOf('function attempt('), source.indexOf('function markChanged(')), context);
  vm.runInContext(source.slice(source.indexOf('let cutsceneError = null;'), source.indexOf('function addInfoPage(')), context);
  vm.runInContext(source.slice(source.indexOf('function validateSavedLevel('), source.indexOf("$('#generate-json').addEventListener")), context);
  const actors = [
    { character: 'mouse', x: .42, y: .7, accessories: ['top-hat'] },
    { character: 'mouse', x: .6, y: .8, accessories: ['sunglasses'] },
    { character: 'koshi', x: .2, y: .5 },
  ];
  context.level = validateCustomLevel({ ...blank(), cutscene: {
    theme: 'garden', lines: [{ speaker: 'mouse', text: 'First line', actors }],
  } });
  context.populateCutscene();
  $('#scene-add-line').listeners.click();
  const row = $('#scene-lines').lastElementChild;
  assert.equal(row.querySelector('.scene-text').value, '');
  const cast = row.querySelector('.scene-cast');
  assert.deepEqual(cast.children.map(card => card.sceneActor.character), ['mouse', 'mouse', 'koshi']);
  const initialSpeaking = cast.querySelectorAll('.scene-speaking').filter(input => input.checked);
  assert.equal(initialSpeaking.length, 1);
  assert.equal(initialSpeaking[0].parentElement.parentElement.sceneActor.character, 'mouse');
  assert.deepEqual(JSON.parse(JSON.stringify(context.readSceneLine(row).actors)), actors);
  const mouseAccessories = cast.children[0].querySelector('.scene-accessories');
  assert.equal(mouseAccessories.tag, 'fieldset');
  const accessoryDialog = cast.children[0].querySelector('.scene-accessory-dialog');
  const accessoryButton = cast.children[0].querySelector('.scene-edit-accessories');
  const summary = cast.children[0].querySelector('.scene-accessory-summary');
  assert.equal(mouseAccessories.parentElement, accessoryDialog, 'checkboxes live inside the popup');
  assert.ok(!accessoryDialog.open, 'accessory choices are hidden until opened');
  assert.equal(summary.textContent, 'Big black top hat');
  assert.equal(accessoryButton.disabled, false, 'speakers can edit accessories');
  accessoryButton.listeners.click();
  assert.equal(accessoryDialog.open, true);
  const accessoryInputs = mouseAccessories.querySelectorAll('input');
  assert.ok(accessoryInputs.every(input => input.type === 'checkbox'));
  const groups = mouseAccessories.querySelectorAll('.scene-accessory-group');
  assert.deepEqual(groups.map(group => group.children[0].textContent), ['Other', 'Weapons', 'Items']);
  assert.deepEqual(groups[1].querySelectorAll('input').map(input => input.value), Object.keys(WEAPONS).map(id => `weapon:${id}`));
  assert.deepEqual(groups[2].querySelectorAll('input').map(input => input.value), Object.keys(ITEMS).map(id => `item:${id}`));
  const hat = accessoryInputs.find(input => input.value === 'top-hat');
  const wand = accessoryInputs.find(input => input.value === 'magic-wand');
  wand.checked = true;
  mouseAccessories.listeners.change();
  assert.equal(summary.textContent, 'Big black top hat\nMagic wand');
  const css = readFileSync(path.join(__dirname, '..', 'editor.css'), 'utf8');
  assert.match(css, /\.scene-accessory-summary\s*\{[^}]*white-space:\s*pre-line;/);
  assert.deepEqual(JSON.parse(JSON.stringify(context.readSceneLine(row).actors[0].accessories)), ['top-hat', 'magic-wand'],
    'checking a second accessory leaves the first selected');
  hat.checked = false;
  mouseAccessories.listeners.change();
  assert.equal(summary.textContent, 'Magic wand');
  assert.equal(wand.checked, true, 'unchecking one accessory leaves others selected');
  assert.throws(() => context.validateSavedLevel(), /dialogue/);
  row.querySelector('.scene-text').value = 'Next line';
  $('#cutscene-form').listeners.input();
  assert.equal(context.level.cutscene.lines.length, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(context.level.cutscene.lines[1].actors)), [
    { ...actors[0], accessories: ['magic-wand'] }, actors[1], actors[2],
  ]);
  wand.checked = false;
  mouseAccessories.listeners.change();
  assert.equal(summary.textContent, 'No accessories');
  cast.children[0].querySelector('.scene-accessories-done').listeners.click();
  assert.equal(accessoryDialog.open, false);
  $('#cutscene-form').listeners.change();
  assert.equal(context.level.cutscene.lines[1].actors[0].accessories, undefined, 'removing every accessory clears saved accessories');
  assert.deepEqual(JSON.parse(JSON.stringify(context.level.cutscene.lines[0].actors)), actors, 'editing the next line does not mutate the source');
  const weapon = accessoryInputs.find(input => input.value === 'weapon:gold');
  const item = accessoryInputs.find(input => input.value === 'item:battery');
  const otherWeapon = accessoryInputs.find(input => input.value === 'weapon:wood');
  hat.checked = true; wand.checked = true; weapon.checked = true;
  mouseAccessories.listeners.change({ target: weapon });
  assert.equal(summary.textContent, 'Big black top hat\nMagic wand\nGold Sword');
  item.checked = true;
  mouseAccessories.listeners.change({ target: item });
  $('#cutscene-form').listeners.change();
  assert.equal(weapon.checked, false);
  assert.equal(summary.textContent, 'Big black top hat\nMagic wand\nBattery');
  assert.deepEqual(JSON.parse(JSON.stringify(context.level.cutscene.lines[1].actors[0].accessories)), ['top-hat', 'magic-wand', 'item:battery']);
  otherWeapon.checked = true;
  mouseAccessories.listeners.change({ target: otherWeapon });
  assert.equal(item.checked, false);
  assert.equal(summary.textContent, 'Big black top hat\nMagic wand\nWood Sword');
  otherWeapon.checked = false;
  mouseAccessories.listeners.change({ target: otherWeapon });
  assert.equal(summary.textContent, 'Big black top hat\nMagic wand');
  assert.doesNotThrow(() => context.validateSavedLevel());
  assert.equal($('#scene-lines').lastElementChild, row, 'typing does not rebuild the focused row');
  $('#scene-theme').value = 'workshop';
  $('#cutscene-form').listeners.change();
  assert.equal(context.level.cutscene.theme, 'workshop');
  const addCharacter = row.querySelector('.scene-add-character');
  assert.equal(addCharacter.textContent, 'Character Select');
  addCharacter.listeners.click();
  const characterDialog = row.querySelector('.scene-character-dialog');
  assert.equal(characterDialog.open, true);
  const characterGroups = characterDialog.querySelectorAll('.scene-character-group');
  assert.deepEqual(characterGroups.map(group => group.children[0].textContent), ['Koshi', 'Non-boss enemies', 'Bosses']);
  const characterInputs = characterDialog.querySelectorAll('.scene-character-select');
  const select = character => characterInputs.find(input => input.value === character);
  select('wheel').checked = true;
  select('wheel').listeners.change();
  assert.equal(cast.children.length, 4);
  assert.equal(new Set(cast.children.map(card => card.sceneActor.x)).size, 4, 'added actors have distinct stage positions');
  const wheelCard = cast.children.find(card => card.sceneActor.character === 'wheel');
  wheelCard.querySelector('.scene-speaking').checked = true;
  wheelCard.querySelector('.scene-speaking').listeners.change();
  assert.equal(context.readSceneLine(row).speaker, 'wheel');
  assert.equal(cast.querySelectorAll('.scene-speaking').filter(input => input.checked).length, 1);
  select('ram').checked = true;
  select('ram').listeners.change();
  assert.equal(cast.children.length, 5);
  assert.equal(select('boss').disabled, false, 'a sixth actor is available');
  select('boss').checked = true;
  select('boss').listeners.change();
  assert.equal(cast.children.length, 6);
  assert.equal(select('tom-frog').disabled, true, 'six actors including repeated characters reach the limit');
  select('tom-frog').checked = true;
  select('tom-frog').listeners.change();
  assert.equal(select('tom-frog').checked, false, 'a seventh actor cannot be selected');
  assert.equal(cast.children.length, 6);
  assert.match($('#editor-message').textContent, /6 characters/);
  select('ram').checked = false;
  select('ram').listeners.change();
  assert.equal(cast.children.length, 5);
  assert.equal(select('tom-frog').disabled, false, 'removing an actor enables another selection');
  select('tom-frog').checked = true;
  select('tom-frog').listeners.change();
  assert.equal(cast.children.length, 6);
  assert.doesNotThrow(() => context.validateSavedLevel());
  const koshiCard = cast.children.find(card => card.sceneActor.character === 'koshi');
  koshiCard.querySelector('.scene-speaking').checked = true;
  koshiCard.querySelector('.scene-speaking').listeners.change();
  assert.equal(context.readSceneLine(row).speaker, 'koshi');
  assert.equal(cast.querySelectorAll('.scene-speaking').filter(input => input.checked).length, 1);
  const checkedSpeaking = koshiCard.querySelector('.scene-speaking');
  checkedSpeaking.checked = false;
  checkedSpeaking.listeners.change();
  assert.equal(checkedSpeaking.checked, true, 'the scene retains one speaking character');
  const originalCards = cast.children.slice();
  const movedCard = originalCards[0], targetCard = originalCards.at(-1);
  const grip = movedCard.querySelector('.scene-character-grip');
  assert.equal(grip.role, 'button');
  dropTarget = targetCard;
  const pointer = { button: 0, pointerId: 7, clientX: 20, clientY: 20, target: grip };
  movedCard.listeners.pointerdown(pointer);
  cast.listeners.pointermove({ ...pointer, clientX: 180 });
  cast.listeners.pointerup({ ...pointer, clientX: 180 });
  assert.equal(cast.children.at(-1), movedCard, 'dragging a card moves its complete box');
  assert.equal(context.level.cutscene.lines[1].actors.at(-1).character, movedCard.sceneActor.character);
  assert.deepEqual(JSON.parse(JSON.stringify(context.readSceneLine(row).actors.at(-1).accessories)), ['top-hat', 'magic-wand'],
    'dragging preserves this actor’s selected accessories');
  assert.equal(context.readSceneLine(row).speaker, 'koshi', 'ordering leaves the speaker unchanged');
  const draggedOrder = cast.children.slice();
  dropTarget = cast.children[0];
  movedCard.listeners.pointerdown(pointer);
  cast.listeners.pointermove({ ...pointer, clientX: 0 });
  cast.listeners.pointercancel(pointer);
  assert.deepEqual(cast.children, draggedOrder, 'cancelled pointer gestures restore card order');
  grip.listeners.keydown({ key: 'ArrowLeft', preventDefault() {} });
  assert.equal(cast.children.at(-2), movedCard, 'keyboard ordering moves the complete card');
  context.readOnly = () => true;
  const readOnlyOrder = cast.children.slice();
  grip.listeners.keydown({ key: 'ArrowRight', preventDefault() {} });
  movedCard.listeners.pointerdown(pointer);
  cast.listeners.pointermove({ ...pointer, clientX: 180 });
  cast.listeners.pointerup(pointer);
  assert.deepEqual(cast.children, readOnlyOrder, 'read-only cards cannot be reordered');
  context.readOnly = () => false;
  $('#scene-add-line').listeners.click();
  const inherited = $('#scene-lines').lastElementChild;
  assert.deepEqual(JSON.parse(JSON.stringify(context.readSceneLine(inherited).actors)),
    JSON.parse(JSON.stringify(context.readSceneLine(row).actors)), 'new lines inherit reordered cards and their accessories');
  inherited.querySelector('.scene-remove-line').listeners.click();
  characterDialog.querySelector('.scene-character-done').listeners.click();
  assert.equal(characterDialog.open, false);
  row.children.at(-1).listeners.click();
  assert.equal(context.level.cutscene.lines.length, 1);
  context.readOnly = () => true;
  const before = changes;
  $('#scene-add-line').listeners.click();
  $('#cutscene-form').listeners.input();
  assert.equal(changes, before);
  context.readOnly = () => false;
  $('#scene-enabled').checked = false;
  $('#scene-enabled').listeners.change();
  $('#cutscene-form').listeners.change();
  assert.equal(context.level.cutscene, undefined);
  assert.equal($('#scene-fields').disabled, true);
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  assert.doesNotMatch(html, /Apply cutscene/);
});

test('information edits apply automatically, preserve focused controls, and block saving invalid drafts', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  class Node {
    constructor(tag) { this.tag = tag; this.children = []; this.listeners = {}; this.value = ''; }
    append(...children) {
      for (const child of children) { child.remove(); child.parentElement = this; this.children.push(child); }
    }
    remove() {
      if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(child => child !== this);
    }
    insertBefore(child, reference) {
      child.remove(); child.parentElement = this;
      this.children.splice(this.children.indexOf(reference), 0, child);
    }
    replaceChildren(...children) { this.children = []; this.append(...children); }
    addEventListener(type, handler) { this.listeners[type] = handler; }
    get previousElementSibling() { return this.parentElement.children[this.parentElement.children.indexOf(this) - 1]; }
    get nextElementSibling() { return this.parentElement.children[this.parentElement.children.indexOf(this) + 1]; }
    get selectedOptions() { return this.children.filter(child => child.selected); }
    querySelector(selector) {
      for (const child of this.children) {
        if (child.className === selector.slice(1)) return child;
        const found = child.querySelector(selector);
        if (found) return found;
      }
    }
  }
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, new Node());
    return nodes.get(selector);
  };
  let changes = 0;
  const context = vm.createContext({
    $, document: { createElement: tag => new Node(tag) }, INFO_GRAPHICS: { 'enemy:mouse': 'Mouse' },
    COOLDOWNS: {}, picture: () => new Node(), level: blank(), levelInfoError: null,
    validateDraft: validateCustomLevel, validateCustomLevel, readOnly: () => false,
    markChanged: () => changes++, message: text => { $('#editor-message').textContent = text; },
    console: { error() {} }, cutsceneError: null, trackDrawing: false, terrainDrawing: false,
    selectedEvents: new Set(), touched: new Set(),
  });
  vm.runInContext(source.slice(source.indexOf('function attempt('), source.indexOf('function markChanged(')), context);
  vm.runInContext(source.slice(source.indexOf('function addInfoPage('), source.indexOf('function replaceLevel(')), context);
  vm.runInContext(source.slice(source.indexOf('function validateSavedLevel('), source.indexOf("$('#generate-json').addEventListener")), context);
  context.level.levelInfo = { pages: [{ title: 'First', text: 'Explanation', graphics: [] }] };
  context.populateLevelInfo();
  const form = $('#level-info-form'), pages = $('#info-pages');
  const first = pages.children[0];
  first.querySelector('.info-title').value = 'Edited';
  form.listeners.input();
  assert.equal(context.level.levelInfo.pages[0].title, 'Edited');
  assert.equal(pages.children[0], first, 'editing does not rebuild focused controls');
  first.querySelector('.info-graphics-select').children[0].selected = true;
  form.listeners.change();
  assert.equal(context.level.levelInfo.pages[0].graphics[0], 'enemy:mouse');
  $('#info-add-page').listeners.click();
  assert.throws(() => context.validateSavedLevel(), /page 2 text/i);
  const second = pages.children[1];
  second.querySelector('.info-text').value = 'Second explanation';
  form.listeners.input();
  assert.equal(context.validateSavedLevel().levelInfo.pages.length, 2);
  second.querySelector('.file-actions').children[0].listeners.click();
  assert.equal(context.level.levelInfo.pages[0].title, 'New concept');
  second.querySelector('.file-actions').children[1].listeners.click();
  assert.equal(context.level.levelInfo.pages[0].title, 'Edited');
  second.querySelector('.file-actions').children[2].listeners.click();
  assert.equal(context.level.levelInfo.pages.length, 1);
  context.readOnly = () => true;
  const before = changes;
  first.querySelector('.file-actions').children[2].listeners.click();
  form.listeners.input();
  $('#info-add-page').listeners.click();
  assert.equal(pages.children.length, 1);
  assert.equal(changes, before);
  context.readOnly = () => false;
  first.querySelector('.file-actions').children[2].listeners.click();
  assert.throws(() => context.validateSavedLevel(), /page/i);
  $('#info-enabled').checked = false;
  $('#info-enabled').listeners.change();
  form.listeners.change();
  assert.equal(context.validateSavedLevel().levelInfo, undefined);
  context.populateLevelInfo();
  assert.doesNotThrow(() => context.validateSavedLevel());
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  assert.doesNotMatch(html, /Apply information/);
});

test('palette image artwork fits its icon slot in menus, markers, and information previews', () => {
  const css = readFileSync(path.join(__dirname, '..', 'editor.css'), 'utf8');
  assert.match(css, /\.palette-picture > img\s*\{[^}]*display:\s*block;[^}]*width:\s*100%;[^}]*height:\s*100%;[^}]*object-fit:\s*contain;/);
  assert.match(css, /\.palette-picture\s*\{[^}]*width:\s*44px;[^}]*height:\s*28px;/);
  assert.match(css, /\.marker \.palette-picture\s*\{[^}]*width:\s*26px;[^}]*height:\s*26px;/);
  assert.match(css, /\.info-graphics-preview \.palette-picture\s*\{[^}]*width:\s*64px;[^}]*height:\s*52px;/);
});

test('settings and introductions share a collapsible frame, and board controls are grouped above the board', () => {
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  const settings = html.slice(html.indexOf('<details class="editor-panel level-settings-panel"'), html.indexOf('<div class="editor-workspace">'));
  assert.match(settings, /aria-label="Level settings" open>/);
  for (const id of ['settings-form', 'cutscene-form', 'level-info-form']) assert.ok(settings.includes(`id="${id}"`));
  assert.doesNotMatch(settings, /Apply settings|point-reference/);
  const toolbar = html.slice(html.indexOf('<div class="stage-toolbar">'), html.indexOf('<div id="editor-board-scroll"'));
  const groups = [
    ['view-settings', ['orientation', 'full-grid', 'dynamic-view']],
    ['point-reference', ['available-soccer', 'point-warnings']],
    ['texture-mapping', ['obstruction-eyedropper', 'obstruction-texture-swatch', 'obstruction-paint']],
    ['placement-settings', ['place-mode', 'select-mode', 'discretize-xy', 'selection-summary', 'additive-select', 'select-all', 'clear-selection']],
  ];
  let previous = -1;
  for (const [name, ids] of groups) {
    const section = toolbar.match(new RegExp(`<section class="stage-control-group ${name}"[\\s\\S]*?<\\/section>`));
    assert.ok(section, `${name} group exists above the board`);
    assert.ok(section.index > previous, `${name} follows the preceding group`);
    previous = section.index;
    for (const id of ids) assert.match(section[0], new RegExp(`id="${id}"`));
  }
  const reference = toolbar.match(/<section class="stage-control-group point-reference"[\s\S]*?<\/section>/)[0];
  assert.match(reference, /axes assume one successful strike per active second/);
  assert.match(reference, /id="point-warnings"/);
  const assumptions = reference.match(/<details class="point-assumptions">([\s\S]*?)<\/details>/);
  assert.ok(assumptions, 'assumptions are collapsed by default');
  assert.match(assumptions[1], /<summary>See assumptions<\/summary>/);
  assert.equal((assumptions[1].match(/<p>/g) ?? []).length, 2, 'both assumption paragraphs are preserved');
  const table = reference.match(/<table[\s\S]*?<\/table>/)[0];
  assert.doesNotMatch(table, /<small>|\b[ FES]_[tlw]\b/);
  assert.equal((table.match(/<output\b/g) ?? []).length, 7, 'all numeric totals remain');
  const time = reference.match(/<div class="time-reference">([\s\S]*?)<\/details>/)[1];
  assert.ok(reference.indexOf('id="point-reference-heading"') < reference.indexOf('<div class="time-reference">'));
  for (const id of ['time-start', 'time-in-level', 'time-total']) assert.match(time, new RegExp(`id="${id}"`));
  assert.match(time, /<details class="point-assumptions">/);
  assert.match(html, /id="show-random" type="checkbox" checked/);
});

test('settings changes automatically update the level, report invalid fields, and respect read-only access', () => {
  const nodes = new Map(), messages = [];
  let locked = false, valid = true, reported = 0, changed = 0;
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { value: '', listeners: {}, replaceChildren() {},
      checkValidity: () => valid, reportValidity: () => { reported++; },
      addEventListener(type, listener) { this.listeners[type] = listener; } });
    return nodes.get(selector);
  };
  const context = vm.createContext({ $, level: blank(), CAT_BLOCK_TRIGGERS, catBlockDescription,
    Game, OBJECTS, makeBricks, boardDimensions, brickPerimeter, obstructionGeometry, obstructionVertices, obstructionSpikes,
    immutableBrick: kind => ['cinder', 'goal'].includes(kind), selectedBricks: new Set(), connectingSpawn: null,
    validateDraft: validateCustomLevel, readOnly: () => locked,
    attempt: action => { try { action(); } catch (error) { messages.push(error.message); } },
    markChanged() { changed++; }, render() {}, message: text => messages.push(text) });
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  vm.runInContext(source.slice(source.indexOf('function brickEntry('), source.indexOf('function saveBrick(')), context);
  vm.runInContext(source.slice(source.indexOf("$('#settings-form').addEventListener"), source.indexOf('function addSceneLine(')), context);
  context.populateSettings();
  assert.equal($('#power-start').value, 'off');
  for (const [selector, value, field, expected] of [
    ['#level-name', 'Renamed', 'id', 'Renamed'], ['#duration', '45', 'duration', 45],
    ['#goal', '10', 'goal', 10], ['#kill-goal', '5', 'killGoal', 5],
    ['#goals-goal', '2', 'goalsGoal', 2], ['#heart-cost', '7', 'heartCost', 7],
    ['#activation-limit', '12', 'activationLimit', 12], ['#activation-limit', '', 'activationLimit', null],
    ['#power-start', 'on', 'powerOn', true], ['#power-start', 'off', 'powerOn', false],
  ]) {
    $(selector).value = value;
    $('#settings-form').listeners.change();
    assert.equal(context.level[field], expected);
    if (field === 'powerOn') assert.equal($('#power-start').value, value);
  }
  $('#autoscroll-enabled').checked = true;
  $('#autoscroll-enabled').listeners.change();
  $('#settings-form').listeners.change();
  assert.equal(context.level.autoscroll.length, 16);
  $('#win-condition').value = 'survive';
  $('#win-condition').listeners.change();
  $('#settings-form').listeners.change();
  assert.equal(context.level.survive, true);
  assert.equal(context.level.goal, 0);
  const before = JSON.stringify(context.level);
  valid = false;
  $('#duration').value = '';
  $('#settings-form').listeners.change();
  assert.equal(reported, 1);
  assert.match(messages.at(-1), /invalid value/);
  assert.equal(JSON.stringify(context.level), before);
  valid = true;
  $('#duration').value = '-1';
  $('#settings-form').listeners.change();
  assert.match(messages.at(-1), /duration/i);
  assert.equal(JSON.stringify(context.level), before);
  locked = true;
  $('#duration').value = '60';
  const previousChanged = changed;
  $('#settings-form').listeners.change();
  assert.equal(changed, previousChanged);
  assert.equal(JSON.stringify(context.level), before);
});

test('random-spawn visibility filters random groups, multi-count events, and campaign examples without changing totals', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const start = source.indexOf('  [...level.events.map');
  const pipeline = source.slice(start, source.indexOf('    .forEach(', start));
  const events = [
    event(), { ...event(), random: true },
    { ...event(), random: true, group: { shape: 'line', count: 3, size: .2 } },
    { ...event(), kind: 'enemy', random: true, randomCount: 4 },
    { ...event(), previewRandom: true },
    { ...event(), group: { shape: 'circle', count: 3, size: .2 } },
  ];
  const templates = [{ event: event(), spawnKey: 'fixed-spawner' }];
  const before = JSON.stringify(events);
  let showRandom = true;
  const context = vm.createContext({
    level: { events }, templates, $: () => ({ checked: showRandom }),
    previewGame: { customEventPoints: item => Array(item.group?.count ?? item.randomCount ?? 1).fill({ x: 100, y: 100 }) },
    FOODS, OBJECTS, SHIELDS, WEAPONS, isBossType,
  });
  vm.runInContext(source.slice(source.indexOf('function pointReference('), source.indexOf('function render()')), context);
  const totals = JSON.stringify(context.pointReference(events, []));
  assert.equal(vm.runInContext(pipeline, context).length, 14);
  showRandom = false;
  const visible = vm.runInContext(pipeline, context);
  assert.equal(visible.length, 5);
  assert.ok(visible.every(({ event }) => !event.random && !event.previewRandom));
  assert.equal(visible.at(-1).spawnKey, 'fixed-spawner');
  assert.equal(JSON.stringify(events), before);
  assert.equal(JSON.stringify(context.pointReference(events, [])), totals);
});

test('point reference counts event groups, independent random events, shield values and spawners', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const nodes = new Map();
  const context = vm.createContext({ FOODS, OBJECTS, SHIELDS, WEAPONS, isBossType, level: blank(),
    document: { createElement: () => ({ dataset: {} }) }, $: selector => {
    if (!nodes.has(selector)) nodes.set(selector, { replaceChildren(...children) { this.children = children; this.childElementCount = children.length; } });
    return nodes.get(selector);
  } });
  vm.runInContext(source.slice(source.indexOf('function pointReference('), source.indexOf('function render()')), context);
  const events = [
    { kind: 'food', type: 'H', group: { count: 3 } },
    { kind: 'food', type: 'S' },
    { kind: 'enemy', type: 'mouse', shield: 'blue', group: { count: 2 } },
    { kind: 'enemy', type: 'mouse', shield: 'red', randomCount: 4 },
    { kind: 'enemy', type: 'boss' },
    { kind: 'object', type: 'soccer-ball-jumbo-red', group: { count: 4 } },
    { kind: 'item', type: 'battery' },
  ];
  const bricks = [
    { absorbedBy: null, spawner: { kind: 'food', type: 'L' } },
    { absorbedBy: null, spawner: { kind: 'enemy', type: 'wheel', shield: 'green' } },
    { absorbedBy: null, spawner: { kind: 'object', type: 'soccer-ball-blue' } },
    { absorbedBy: 1, spawner: { kind: 'food', type: 'H' } },
    { absorbedBy: null, spawner: null },
  ];
  context.renderPointReference(events, bricks);
  assert.equal(nodes.get('#available-food').textContent, '27');
  assert.equal(nodes.get('#available-enemy').textContent, '20');
  assert.equal(nodes.get('#available-soccer').textContent, '5');
  assert.equal(context.pointReference(events, bricks).extra, true);
  context.renderPointReference([], []);
  for (const kind of ['food', 'enemy', 'soccer']) assert.equal(nodes.get(`#available-${kind}`).textContent, '0');
  assert.equal(context.pointReference([], []).extra, false);
  assert.equal(context.pointReference([{ kind: 'item', type: 'ditto-stamp' }], bricks).extra, true);
  assert.equal(context.pointReference([{ kind: 'item', type: 'battery' }], [{ absorbedBy: null, spawner: { kind: 'heart', type: 'heart' } }]).extra, false);
});

test('weapon budget includes grouped pickups, hammers, enemy drops and active spawning bricks without mutating levels', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const nodes = new Map();
  const context = vm.createContext({ FOODS, OBJECTS, SHIELDS, WEAPONS, isBossType, level: blank(),
    document: { createElement: () => ({ dataset: {} }) }, $: selector => {
    if (!nodes.has(selector)) nodes.set(selector, { replaceChildren(...children) { this.children = children; this.childElementCount = children.length; } });
    return nodes.get(selector);
  } });
  vm.runInContext(source.slice(source.indexOf('function pointReference('), source.indexOf('function render()')), context);
  const events = [
    { kind: 'weapon', type: 'wood', group: { count: 2 } },
    { kind: 'weapon', type: 'hammer-silver', randomCount: 3 },
    { kind: 'enemy', type: 'mouse', shield: 'blue', group: { count: 2 }, carriesItem: 'bronze' },
    { kind: 'enemy', type: 'ram', shield: 'red', randomCount: 4, carriesItem: 'battery' },
    { kind: 'enemy', type: 'boss' },
    { kind: 'enemy', type: 'robo-love-bug', shield: 'green' },
  ];
  const bricks = [
    { absorbedBy: null, spawner: { kind: 'weapon', type: 'gold' } },
    { absorbedBy: null, spawner: { kind: 'enemy', type: 'mouse', carriesItem: 'hammer-gold' } },
    { absorbedBy: 1, spawner: { kind: 'weapon', type: 'gold' } },
  ];
  const before = JSON.stringify({ events, bricks });
  const totals = context.pointReference(events, bricks);
  assert.equal(totals.weapons, 9);
  assert.equal(totals.weaponHits, 43);
  assert.equal(totals.enemy, 21);
  assert.equal(totals.weaponEnemyPoints, 17);
  assert.equal(totals.specialEnemies, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(totals.weaponSources)), {
    scheduled: { count: 5, hits: 17 }, spawner: { count: 1, hits: 10 }, drop: { count: 3, hits: 16 },
  });
  assert.deepEqual(JSON.parse(JSON.stringify(totals.shields)), { none: 2, red: 4, green: 1, blue: 2 });
  assert.equal(totals.extra, true, 'dropped batteries can recharge weapon sources');
  context.renderPointReference(events, bricks);
  assert.equal(nodes.get('#available-weapon-hits').textContent, '43');
  assert.equal(nodes.size, 8, 'level totals, target totals and warnings are rendered');
  context.renderPointReference([{ kind: 'enemy', type: 'mouse', shield: 'blue' }], []);
  assert.equal(nodes.get('#available-enemy').textContent, '4');
  context.renderPointReference([], []);
  assert.equal(nodes.get('#available-weapon-hits').textContent, '0');
  assert.equal(JSON.stringify({ events, bricks }), before);
});

test('point targets include Cat Block goals and warnings use strict thresholds and exact messages', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const context = vm.createContext({});
  vm.runInContext(source.slice(source.indexOf('function pointTargets('), source.indexOf('function renderPointReference(')), context);
  const parse = value => JSON.parse(JSON.stringify(value));
  const level = { goal: 10, killGoal: 5, goalsGoal: 3 };
  assert.deepEqual(parse(context.pointTargets(level)), { food: 10, enemy: 5, soccer: 3 });
  for (const [type, kind] of [['food', 'food'], ['enemyPoints', 'enemy'], ['enemyMin', 'enemy'], ['goals', 'soccer']]) {
    const withTarget = { ...level, catBlock: { trigger: { type, amount: 20 } } };
    assert.equal(context.pointTargets(withTarget)[kind], 20);
    assert.equal(context.pointTargets({ ...withTarget, survive: true })[kind], 20);
    assert.equal(context.pointTargets({ ...withTarget, bossLevel: true })[kind], 20);
    assert.equal(context.pointTargets({ ...level, catBlock: { trigger: { type, amount: 1 } } })[kind], level[{ food: 'goal', enemy: 'killGoal', soccer: 'goalsGoal' }[kind]]);
  }
  assert.deepEqual(parse(context.pointTargets({ ...level, survive: true })), { food: 0, enemy: 0, soccer: 0 });
  const targets = { food: 10, enemy: 5, soccer: 3 };
  assert.deepEqual(parse(context.pointWarnings({ food: 10, enemy: 5, soccer: 3, weaponHits: 5 }, targets)), []);
  assert.deepEqual(parse(context.pointWarnings({ food: 9, enemy: 4, soccer: 2, weaponHits: 3 }, targets)), [
    { color: 'red', text: 'Not sufficient food in level to reach food target' },
    { color: 'red', text: 'Not sufficient enemies in level to reach enemy target' },
    { color: 'red', text: 'Not sufficient weapons in level to reach enemy target' },
    { color: 'yellow', text: 'Not sufficient weapons in level to reach defeat all enemies' },
    { color: 'red', text: 'Not sufficient soccer balls in level to reach soccer goal target' },
  ]);
  assert.deepEqual(parse(context.pointWarnings({ food: 10, enemy: 6, soccer: 3, weaponHits: 5 }, targets)), [
    { color: 'yellow', text: 'Not sufficient weapons in level to reach defeat all enemies' },
  ]);
});

test('overlap picker deduplicates visible events, shares timeline details and selects events or spawn templates', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const node = () => ({
    children: [], dataset: {}, attributes: {}, listeners: {}, classList: { add() {} },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, handler) { this.listeners[name] = handler; },
  });
  const marker = (dataset, hidden = false, left = 10) => ({ dataset, hidden,
    getBoundingClientRect: () => ({ left, right: left + 40, top: 10, bottom: 50 }) });
  const markers = [marker({ index: '0' }), marker({ index: '0' }), marker({ index: '1' }),
    marker({ index: '2' }, true), marker({ index: '3' }, false, 80), marker({ spawnKey: 'left-1' })];
  const events = [
    { ...event(), kind: 'enemy', type: 'mouse', time: 8, random: true, shield: 'blue', randomCount: 4 },
    { ...event(), kind: 'food', type: 'H', time: 5, lifetime: 10, group: { shape: 'circle', count: 4, size: .6 } },
    event(), event(),
  ];
  const template = { ...event(), kind: 'heart', type: 'heart' };
  const dialog = { open: false, showModal() { this.open = true; }, close() { this.open = false; } };
  const list = node(), close = node(), choices = [], focused = [], selections = [];
  const before = JSON.stringify(events);
  const context = vm.createContext({
    document: { createElement: node }, level: { events }, selectedEvents: new Set(), selectedBricks: new Set(),
    OBJECTS, FOODS, SHIELDS, WEAPONS, isBossType,
    $: selector => ({ '#markers': { querySelectorAll: () => markers }, '#overlap-picker': dialog,
      '#overlap-events': list, '#overlap-close': close })[selector],
    description: event => `${event.type} · ${event.shield ?? 'no'} shield`,
    picture: (value, control) => Object.assign(node(), { value, control }),
    isAdditive: input => Boolean(input.shiftKey),
    choose: (...args) => choices.push(args), focusMarker: index => focused.push(index),
    focusSpawnTemplate: key => focused.push(key), spawnTemplate: () => ({ event: template }),
    setSelection: (...args) => selections.push(args),
  });
  vm.runInContext(source.slice(source.indexOf('function pointReference('), source.indexOf('function renderPointReference(')), context);
  vm.runInContext(source.slice(source.indexOf('function appendEventPoints('), source.indexOf('function renderBrickInspector(')), context);
  assert.equal(context.overlappingMarkers(25, 25).length, 3);
  markers[2].obstructionHitTest = (x, y) => x + y >= 70;
  assert.equal(context.overlappingMarkers(25, 25).length, 2, 'empty obstruction corners do not appear in the picker');
  assert.equal(context.overlappingMarkers(40, 40).length, 3, 'the obstruction appears when its shape is hit');
  delete markers[2].obstructionHitTest;
  assert.equal(context.pickOverlappingMarker({ clientX: 90, clientY: 25 }), false);
  assert.equal(dialog.open, false);
  assert.equal(context.pickOverlappingMarker({ clientX: 25, clientY: 25, shiftKey: true },
    null, true, { events: [3], bricks: [] }), true);
  assert.deepEqual(selections, [[[3], []]], 'opening restores selection before the pointer press');
  assert.equal(list.children.length, 3);
  const contents = button => button.children.map(child => typeof child === 'string'
    ? child : { text: child.textContent, className: child.className, value: child.value, attributes: child.attributes });
  for (const [index, li] of list.children.slice(0, 2).entries()) {
    const timeline = context.eventTimelineButton(events[index], index, () => {});
    assert.deepEqual(contents(li.children[0]), contents(timeline), 'picker contains every timeline detail');
  }
  list.children[1].children[0].listeners.click();
  assert.equal(dialog.open, false);
  assert.deepEqual(choices.pop(), ['event', 1, true]);
  assert.equal(focused.pop(), 1);
  assert.equal(context.pickOverlappingMarker({ detail: 0 }, markers[0]), true, 'keyboard activation finds overlaps');
  list.children[2].children[0].listeners.click();
  assert.deepEqual(choices.pop(), ['brick', 'left-1', false]);
  assert.equal(focused.pop(), 'left-1');
  assert.equal(context.pickOverlappingMarker({ clientX: 25, clientY: 25 }), true);
  close.listeners.click();
  assert.equal(dialog.open, false);
  assert.equal(JSON.stringify(events), before, 'picking never modifies level content');
});

test('timeline selection does not scroll the board or change preview time', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  assert.doesNotMatch(source, /centerEventMarker|scrollIntoView/);
  assert.doesNotMatch(source, /if \(common\(items\.map\(event => event\.time\)\) !== MIXED\) \$\('#timeline'\)\.value/);
  assert.match(source, /renderPreviewTime\(Number\(\$\('#timeline'\)\.value\), false, false\)/);
});

test('drag and nudge origins for random events use their displayed spawn-time screen center', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const game = new Game(() => .5, { customLevel: { ...blank(), autoscroll: { length: 56, speed: 2, events: [] } } });
  const context = vm.createContext({ previewGame: game });
  vm.runInContext(source.slice(source.indexOf('function eventPlacementPosition('), source.indexOf('function resizedObstruction(')), context);
  for (const time of [0, 5, 30]) {
    const position = context.eventPlacementPosition({ time, random: true });
    const point = game.pointFromRelative(position.x, position.y), camera = game.camera(time);
    assert.equal(point.x, camera.x + camera.width / 2);
    assert.equal(point.y, camera.y + camera.height / 2);
  }
  assert.equal(JSON.stringify(context.eventPlacementPosition({ x: .1, y: .7 })), '{"x":0.1,"y":0.7}');
});

test('timeline categories have subdued card colors and artwork while retaining sorting and selection', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const css = readFileSync(path.join(__dirname, '..', 'editor.css'), 'utf8');
  const node = () => ({
    children: [], dataset: {}, attributes: {}, listeners: {}, classList: { add() {} },
    append(...children) { this.children.push(...children); },
    replaceChildren() { this.children = []; },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, handler) { this.listeners[name] = handler; },
  });
  const list = node(), count = node(), choices = [];
  const kinds = ['enemy', 'food', 'weapon', 'item', 'object'];
  const events = kinds.map((kind, index) => ({ kind, type: { enemy: 'mouse', food: 'S', weapon: 'wood', item: 'battery', object: 'soccer-ball' }[kind],
    time: 5 - index, x: .5, y: .5 }));
  const context = vm.createContext({
    level: { events }, selectedEvents: new Set([2]), OBJECTS, FOODS, SHIELDS, WEAPONS, isBossType,
    timelineDetailIndex: null, renderTimelineDetails() {},
    $: selector => selector === '#event-list' ? list : selector === '#event-count' ? count
      : selector === '#event-timeline-view' ? { value: 'compact' } : selector === '#event-timeline-axis' ? {} : { dataset: {}, style: {} },
    document: { createElement: node }, plural: (n, noun) => `${n} ${noun}s`,
    description: event => event.type, isAdditive: click => click.shiftKey,
    picture: (value, control) => Object.assign(node(), { value, control }),
    choose: (...args) => choices.push(args), centerEventMarker() {},
  });
  vm.runInContext(source.slice(source.indexOf('function pointReference('), source.indexOf('function renderPointReference(')), context);
  vm.runInContext(source.slice(source.indexOf('function appendEventPoints('), source.indexOf('function overlappingMarkers(')), context);
  list.style = {};
  context.renderList();
  assert.equal(count.textContent, '5 events');
  assert.deepEqual(list.children.map(li => li.children[0].dataset.kind), [...kinds].reverse());
  const colors = new Set();
  for (const [index, li] of list.children.entries()) {
    const button = li.children[0], kind = button.dataset.kind;
    const id = button.children.find(child => child.className === 'event-id');
    assert.equal(id.textContent, String(5 - index), 'ID follows original event index rather than sorted position');
    assert.equal(id.attributes['aria-label'], `Event ID ${5 - index}`);
    assert.equal(button.children[1].textContent, kind);
    assert.equal(button.children[0].textContent, `${index + 1}s`);
    assert.equal(button.attributes['aria-pressed'], String(kind === 'weapon'));
    if (kind !== 'food') {
      assert.equal(button.children[2].value, `${kind}:${events[4 - index].type}`);
      assert.equal(button.children[2].control, 'brick-spawn-item');
      assert.equal(button.children[2].attributes['aria-hidden'], 'true');
    } else assert.equal(button.children[2], 'S', 'food keeps its existing inline icon and description');
    const badge = button.children.find(child => child.className === 'event-points');
    if (['food', 'enemy', 'weapon'].includes(kind)) {
      assert.equal(badge.textContent, '1');
      assert.equal(badge.attributes['aria-label'], `1 ${{ food: 'food points', enemy: 'enemy points', weapon: 'weapon strikes' }[kind]}`);
    } else assert.equal(badge, undefined);
    if (kind === 'item') {
      assert.equal(button.children.find(child => child.className === 'event-location').textContent.includes('#'), false,
        'item event ID appears only in the left-hand ID block');
      assert.equal(id.textContent, '4');
    }
    assert.doesNotMatch(button.children.find(child => child.className === 'event-location').textContent, /#\d+/,
      'detailed event text never repeats the event ID');
    button.listeners.click({ shiftKey: true });
    const color = css.match(new RegExp(`\\[data-kind="${kind}"\\] \\{ --event-color: (#[a-f0-9]+);`));
    assert.ok(color, `${kind} has a category color`);
    colors.add(color[1]);
  }
  assert.equal(colors.size, kinds.length);
  assert.match(css, /\.event-timeline button\[data-kind\]\s*\{[^}]*border: 2px solid var\(--event-color\)/);
  assert.match(css, /\.event-timeline button\[data-kind\]\s*\{[^}]*background: color-mix\(in srgb, var\(--event-color\) 26%, #26373e\)/);
  assert.match(css, /\.event-timeline button\[data-kind\]:hover\s*\{[^}]*background: color-mix\(in srgb, var\(--event-color\) 34%, #26373e\)/);
  assert.match(css, /\.event-timeline button\[aria-pressed="true"\]\s*\{[^}]*outline: 4px solid #fff;[^}]*box-shadow: 0 0 8px 2px #ffffffb3, inset 0 0 8px #ffffff66/);
  assert.match(css, /@keyframes event-selection-glow\s*\{\s*0%, 100%\s*\{[^}]*outline-color: #fff;[^}]*box-shadow:[^}]*\}\s*50%\s*\{[^}]*outline-color: #4f4f4f;[^}]*box-shadow:/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*#event-list button\[aria-pressed="true"\]\s*\{\s*animation: event-selection-glow 2s ease-in-out infinite;/);
  assert.match(css, /\.event-timeline\s*\{[^}]*gap: 12px;[^}]*padding: 8px/);
  assert.deepEqual(choices[0], ['event', 4, true]);
  const examples = [
    { kind: 'food', type: 'H', group: { count: 5 }, expected: 35 },
    { kind: 'food', type: 'P', randomCount: 6, expected: 12 },
    { kind: 'enemy', type: 'mouse', shield: 'blue', group: { count: 3 }, expected: 12 },
    { kind: 'enemy', type: 'ram', shield: 'red', randomCount: 4, expected: 8 },
    { kind: 'enemy', type: 'boss', expected: 1 },
    { kind: 'weapon', type: 'silver', group: { count: 4 }, expected: 20 },
    { kind: 'weapon', type: 'hammer-gold', randomCount: 100, expected: 1000 },
    { kind: 'weapon', type: 'axe-silver', expected: 6 },
    { kind: 'weapon', type: 'axe-gold', group: { count: 3 }, expected: 36 },
    { kind: 'weapon', type: 'rope-dart-silver', randomCount: 2, expected: 10 },
  ];
  context.level.events = examples.map((example, time) => ({ ...example, time, x: .5, y: .5 }));
  context.renderList();
  for (const [index, li] of list.children.entries()) {
    const badge = li.children[0].children.find(child => child.className === 'event-points');
    assert.equal(badge.textContent, String(examples[index].expected));
  }
  assert.match(css, /\.event-points\s*\{[^}]*position: absolute;[^}]*top: 8px; right: 8px;[^}]*background: color-mix/);
});

test('the event category pane contains its complete form and actions', () => {
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  const pane = html.match(/<section id="event-panel"[\s\S]*?<\/section>/)?.[0];
  assert.ok(pane);
  assert.match(pane, /<\/form>/);
  for (const id of ['new-event', 'duplicate-event', 'delete-event']) {
    assert.ok(pane.includes(`id="${id}"`), `${id} must hide with the event category pane`);
  }
  assert.equal((pane.match(/<details\b/g) ?? []).length, (pane.match(/<\/details>/g) ?? []).length);
});

test('editor category navigation opens bricks or the chosen event menu exclusively', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const categories = ['koshi', 'brick', 'food', 'enemy', 'item', 'object', 'terrain', 'tracks', 'weapon'];
  const buttons = categories.map(category => ({
    dataset: { category }, setAttribute(name, value) { this[name] = value; },
  }));
  const nodes = { '#brick-panel': {}, '#event-panel': {}, '#track-panel': {}, '#terrain-panel': {}, '#koshi-panel': {},
    '#cat-tracks': { dataset: {} }, '#category-palette': { children: buttons } };
  const context = vm.createContext({ $: selector => nodes[selector], activeCategory: 'food', readOnly: () => false });
  vm.runInContext(source.slice(source.indexOf('function showCategory('), source.indexOf('function syncPalettes(')), context);
  for (const category of categories) {
    context.showCategory(category);
    assert.equal(context.activeCategory, category);
    assert.equal(nodes['#brick-panel'].hidden, category !== 'brick');
    assert.equal(nodes['#event-panel'].hidden, ['brick', 'tracks', 'terrain', 'koshi'].includes(category));
    assert.equal(nodes['#track-panel'].hidden, category !== 'tracks');
    assert.equal(nodes['#terrain-panel'].hidden, category !== 'terrain');
    assert.equal(nodes['#koshi-panel'].hidden, category !== 'koshi');
    assert.deepEqual(buttons.filter(button => button['aria-pressed'] === 'true').map(button => button.dataset.category), [category]);
  }
});

test('palette choices activate Place mode before applying their action and respect read-only access', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  let locked = false, synced = 0, applied = 0;
  const context = vm.createContext({
    placing: false, readOnly: () => locked, picture: () => ({}),
    syncTool() { synced++; },
    document: { querySelectorAll: () => [], createElement: () => ({
      setAttribute() {}, append() {}, addEventListener(type, handler) { this[type] = handler; },
    }) },
  });
  vm.runInContext(source.slice(source.indexOf('function choiceButton('), source.indexOf('function setupPalettes(')), context);
  const button = context.choiceButton('slow', 'Slow', 'brick-kind', () => {
    assert.equal(context.placing, true);
    applied++;
  });
  button.click({});
  assert.equal(applied, 1);
  assert.equal(synced, 1);
  context.placing = false;
  locked = true;
  button.click({});
  assert.equal(context.placing, false);
  assert.equal(applied, 1);
  assert.equal(synced, 1);
});

test('event palette changes start new placements without modifying selected events', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const nodes = new Map(), draft = { ...blank(), events: [event()] };
  const context = vm.createContext({
    placing: false, selectedEvents: new Set([0]), selectedBricks: new Set(), level: draft,
    touched: new Set(), readOnly: () => false,
    $: selector => {
      if (!nodes.has(selector)) nodes.set(selector, {
        value: '', dataset: { kind: 'food' },
        addEventListener(type, handler) { this[type] = handler; },
        setAttribute(name, value) { this[name] = value; },
      });
      return nodes.get(selector);
    },
    typeOptions() {}, showCategory(category) { context.activeCategory = category; },
    board: { dataset: {} },
    setSelection(events, bricks) {
      context.selectedEvents = new Set(events);
      context.selectedBricks = new Set(bricks);
    },
  });
  vm.runInContext(source.slice(source.indexOf('function resetObstructionSize('), source.indexOf('function populateObstructionFields(')), context);
  vm.runInContext(source.slice(source.indexOf('function startPlacement('), source.indexOf("$('#place-mode').addEventListener")), context);
  vm.runInContext(source.slice(source.indexOf("$('#event-kind').addEventListener('change'"), source.indexOf("for (const field of ['color', 'pattern', 'patternColor']) {", source.indexOf("$('#event-kind').addEventListener('change'"))), context);
  const before = JSON.stringify(draft);
  for (const selector of ['#event-kind', '#event-type']) {
    context.$('#event-width').value = '345'; context.$('#event-height').value = '123';
    context.selectedEvents = new Set([0]);
    context.placing = false;
    nodes.get('#event-kind').value = 'enemy';
    nodes.get(selector).change();
    assert.equal(context.placing, true);
    assert.equal(context.activeCategory, 'enemy');
    assert.equal(context.selectedEvents.size, 0);
    assert.equal(context.$('#event-width').value, '');
    assert.equal(context.$('#event-height').value, '');
    assert.equal(JSON.stringify(draft), before);
  }
  context.placing = false;
  context.selectedEvents = new Set([0]);
  nodes.get('#inspector-access').change();
  assert.equal(context.placing, false, 'editing selected events does not activate Place');
});

test('the Bricks menu never places the previously selected event on the playable area', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  let hint;
  const context = vm.createContext({
    activeCategory: 'brick', readOnly: () => false,
    message(text) { hint = text; },
    pointerPosition() { assert.fail('Brick category must not create an event'); },
  });
  vm.runInContext(source.slice(source.indexOf('function placeAt('), source.indexOf("board.addEventListener('pointerdown'")), context);
  context.placeAt({});
  assert.match(hint, /boundary brick/);
});

test('playtesting preserves the editor snapshot in history before navigating without requiring storage', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const draft = { ...blank(), events: [event()] };
  const href = `./index.html#level=${encodeURIComponent(JSON.stringify(draft))}`;
  let click, prevented = false;
  const calls = [], failures = [];
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { href, value: '0',
      addEventListener(type, handler) { if (selector === '#playtest') click = handler; } });
    return nodes.get(selector);
  };
  const context = vm.createContext({
    level: draft, committed: 'old draft', dirty: true, location: {},
    readOnly: () => false, validateCustomLevel,
    validateSavedLevel: () => validateCustomLevel(draft, { requireCatBlockConsistency: true }),
    $, URL,
    history: {
      state: { preserved: true },
      replaceState(state, title, url) { calls.push({ state, url }); },
    },
    attempt(action) { try { action(); } catch (error) { failures.push(error); } },
  });
  vm.runInContext(source.slice(source.indexOf('function launchPlaytest('), source.indexOf('const plural =')), context);
  vm.runInContext(source.slice(source.indexOf("$('#playtest').addEventListener('click'"), source.indexOf("window.addEventListener('beforeunload'")), context);
  click({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(failures.length, 0);
  assert.deepEqual(calls, [{ state: { preserved: true }, url: href.slice('./index.html'.length) }]);
  assert.equal(context.location.href, href);
  assert.equal(context.dirty, false);
  assert.equal(context.committed, JSON.stringify(draft));

  context.dirty = true;
  delete context.location.href;
  context.history.replaceState = () => { throw new Error('History unavailable'); };
  click({ preventDefault() {} });
  assert.match(failures[0].message, /History unavailable/);
  assert.equal(context.location.href, undefined, 'failed snapshot preservation does not abandon the draft');
  assert.equal(context.dirty, true);
});

test('custom playtests expose a toolbar link back to the unchanged editor snapshot', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  const hash = `#level=${encodeURIComponent(JSON.stringify({ ...blank(), events: [event()] }))}`;
  for (const [search, campaign] of [['', 'official'], ['?game=official', 'official'], ['?game=beta', 'beta']]) {
    const nodes = new Map(), failures = [];
    const context = vm.createContext({
      location: { hash, search }, customLevel: null, playtestStart: null, Game, LEVELS: [{}],
      validateCustomLevel, levelObjective, URLSearchParams,
      levelSelect: { append() {} },
      document: {
        createElement: () => ({}),
        querySelector(selector) {
          if (!nodes.has(selector)) nodes.set(selector, { hidden: true });
          return nodes.get(selector);
        },
      },
      console: { error: (...args) => failures.push(args) },
    });
    vm.runInContext(readFileSync(path.join(__dirname, '..', 'src', 'campaign-mode.js'), 'utf8'), context);
    context.campaignMode = context.KoshiCampaignMode;
    vm.runInContext(source.slice(source.indexOf('function levelBriefingText('), source.indexOf('\nfunction showDialog(')), context);
    const loadLevel = () => vm.runInContext(source.slice(source.indexOf("if (location.hash.startsWith('#level='))"),
      source.indexOf("if (location.hash.startsWith('#campaign='))")), context);
    loadLevel();
    assert.equal(failures.length, 0);
    assert.equal(nodes.get('#back-to-editor').hidden, false);
    const editorHref = `./editor.html?game=${campaign}${hash}`;
    assert.equal(nodes.get('#back-to-editor').href, editorHref);
    assert.equal(nodes.get('#editor-link').href, editorHref);
    const start = { time: 12, x: .4, y: .6 };
    context.location.search = `${search}${search ? '&' : '?'}playtestStart=${encodeURIComponent(JSON.stringify(start))}`;
    loadLevel();
    assert.deepEqual(JSON.parse(JSON.stringify(context.playtestStart)), start);
    assert.equal(nodes.get('#back-to-editor').href, editorHref,
      'returning to edit does not persist a temporary spawn');
    assert.equal(nodes.get('#editor-link').href, editorHref);
    context.location.search = `${search}${search ? '&' : '?'}playtestStart=%7B%22time%22%3A-1%7D`;
    loadLevel();
    assert.equal(context.customLevel, null);
    assert.equal(context.playtestStart, null);
    assert.equal(nodes.get('#level-error').hidden, false);
    assert.match(nodes.get('#level-error').textContent, /Invalid playtest/);
  }
});

test('nonzero playtests ask for a spawn before navigating and keep test settings outside level JSON', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const draft = blank(), nodes = new Map(), picked = [], errors = [];
  const context = vm.createContext({
    level: draft, dirty: true, committed: '', URL,
    location: { href: 'http://localhost/editor.html?game=beta' },
    history: { state: null, replaceState() {} },
    readOnly: () => false, validateSavedLevel() {},
    $: selector => {
      if (!nodes.has(selector)) nodes.set(selector, { value: '12.5',
        href: `http://localhost/index.html?game=beta#level=${encodeURIComponent(JSON.stringify(draft))}`,
        addEventListener(type, handler) { this[type] = handler; } });
      return nodes.get(selector);
    },
    attempt(action) { try { action(); } catch (error) { errors.push(error.message); } },
  });
  vm.runInContext(source.slice(source.indexOf('function launchPlaytest('), source.indexOf('const plural =')), context);
  context.choosePlaytestSpawn = time => picked.push(time);
  vm.runInContext(source.slice(source.indexOf("$('#playtest').addEventListener('click'"),
    source.indexOf("window.addEventListener('beforeunload'")), context);
  nodes.get('#playtest').click({ preventDefault() {} });
  assert.deepEqual(picked, [12.5]);
  assert.equal(context.location.href, 'http://localhost/editor.html?game=beta');
  assert.equal(context.dirty, true, 'opening the picker does not commit the draft');
  context.launchPlaytest({ time: 12.5, x: .4, y: .6 });
  const url = new URL(context.location.href);
  assert.deepEqual(JSON.parse(url.searchParams.get('playtestStart')), { time: 12.5, x: .4, y: .6 });
  assert.deepEqual(JSON.parse(decodeURIComponent(url.hash.slice(7))), draft);
  for (const value of ['-1', '', 'Infinity', '30']) {
    nodes.get('#playtest-start-time').value = value;
    nodes.get('#playtest').click({ preventDefault() {} });
  }
  assert.equal(errors.length, 4);
  assert.deepEqual(picked, [12.5]);
});

test('late playtests preload active events, skip expired pickups and preserve schedules and fresh Koshi on restart', () => {
  const draft = { ...blank(), duration: 100, autoscroll: { length: 56, speed: .25, events: [] }, events: [
    { ...event('food', 'S', 0), lifetime: 30 },
    { ...event('item', 'key', 2), lifetime: 10 },
    { ...event('weapon', 'bronze', 2), lifetime: 10 },
    { ...event('food', 'S', 20), lifetime: 20 },
    { ...event('item', 'key', 20), lifetime: 20 },
    { ...event('enemy', 'mouse', 10), x: .1, y: .2 },
    { ...event('object', 'obstruction-circle', 10), x: .1, y: .8 },
    { ...event('item', 'key', 31), x: .3, y: .3 },
  ] };
  const before = JSON.stringify(draft);
  for (const portrait of [false, true]) {
    const preview = new Game(() => .5, { customLevel: draft, portrait });
    const camera = preview.camera(30), b = preview.bounds();
    const point = preview.campaignSourceCoordinates(
      (camera.x + camera.width / 2 - b.left) / (b.right - b.left),
      (camera.y + camera.height / 2 - b.top) / (b.bottom - b.top));
    const game = new Game(() => .5, { customLevel: draft, portrait, playtestStart: { time: 30, ...point } });
    for (let attempt = 0; attempt < 2; attempt++) {
      assert.equal(game.elapsed, 30); assert.equal(game.state, 'ready');
      assert.equal(game.food.length, 1); assert.equal(game.food[0].expires, 40);
      assert.equal(game.items.length, 1); assert.equal(game.weapons.length, 0);
      assert.equal(game.robots.length, 1); assert.equal(game.obstructions.length, 1);
      assert.equal(game.robots[0].age, 0, 'no earlier combat or roaming is simulated');
      assert.equal(game.hearts, 3); assert.equal(game.keys, 0); assert.equal(game.score, 0);
      assert.deepEqual({ x: game.cat.x, y: game.cat.y }, game.campaignEventPoint(point.x, point.y));
      assert.deepEqual(game.camera(), camera);
      game.start();
      assert.equal(game.food.length, 1, 'preloaded events are not duplicated');
      game.update(1);
      assert.equal(game.items.length, 2, 'future event appears at its original time');
      game.reset();
    }
  }
  assert.equal(JSON.stringify(draft), before);
});

test('late playtests validate time and coordinates without changing ordinary starts', () => {
  for (const start of [{ time: -1, x: .5, y: .5 }, { time: 30, x: .5, y: .5 },
    { time: 5, x: 2, y: .5 }, { time: 5, x: .5 }, { time: NaN, x: .5, y: .5 }]) {
    assert.throws(() => new Game(() => .5, { customLevel: blank(), playtestStart: start }), /Invalid playtest/);
  }
  const game = new Game(() => .5, { customLevel: blank() });
  assert.equal(game.elapsed, 0);
  assert.equal(game.state, 'ready');
});

test('every selectable enemy has a board icon and a palette/spawner graphic', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const { spawnSymbol, spawnColor } = require('../src/brick-visuals.js');
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { value: '', dataset: {}, replaceChildren(...options) { this.options = options; } });
    return nodes.get(selector);
  };
  $('#event-kind').value = 'enemy';
  const context = vm.createContext({ $, MIXED: '', selectedEvents: new Set(), OBJECTS, isBossType, CHARACTERS: require('../src/game.js').CHARACTERS,
    document: { createElement: () => ({}) }, picture: (value, control) => ({ value, control }) });
  vm.runInContext(source.slice(source.indexOf('function typeOptions('), source.indexOf('function readEvent(')), context);
  context.typeOptions();
  const icons = new Map();
  for (const { value: type } of $('#event-type').options) {
    const enemy = { kind: 'enemy', type };
    const icon = context.icon(enemy);
    if (isBossType(type) || ['ram', 'striker', 'robo-snail', 'robo-fly', 'robo-cow', 'robo-unicorn', 'robo-crab', 'robo-octopus-red', 'robo-octopus-blue', 'robo-love-bug', 'robo-trash-bin', 'robo-moon', 'robo-sharpshooter', 'robo-cat-lady', 'robo-star'].includes(type)) {
      assert.equal(icon.value, `enemy:${type}`);
      assert.equal(icon.control, 'brick-spawn-item');
    } else {
      assert.equal(typeof icon, 'string', `${type} board icon`);
      assert.ok(icon.length > 0 && !icon.includes('undefined'), `${type} visible board icon`);
    }
    assert.match(spawnSymbol(enemy), /^M/, `${type} palette/spawner SVG path`);
    assert.match(spawnColor(enemy), /^#[0-9a-f]{6}$/i, `${type} graphic color`);
    icons.set(type, icon);
  }
  assert.equal(icons.get('robo-koshi'), '🤖');
  assert.ok(icons.has('robo-snail'));
  assert.ok(icons.has('robo-cow'));
  assert.ok(icons.has('robo-unicorn'));
  assert.ok(icons.has('robo-cat-lady'));
  assert.ok(icons.has('robo-star'));
  assert.ok(icons.has('boss'));
  assert.ok(icons.has('tom-frog'));
  $('#event-kind').value = 'object';
  context.typeOptions();
  for (const type of ['bubble-blue', 'bubble-green', 'bubble-red']) {
    assert.ok($('#event-type').options.some(option => option.value === type));
    assert.equal(context.icon({ kind: 'object', type }), OBJECTS[type].icon);
  }
});

test('campaign editor previews use every real schedule and preserve the original game levels', () => {
  const { LEVELS } = require('../src/game.js');
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const before = JSON.stringify(LEVELS);
  const context = vm.createContext({
    Game, isBossType, carriedItem: event => event.carriesItem ?? (event.carriesCatBlock ? 'cat-block' : event.carriesKey ? 'key' : ''),
  });
  vm.runInContext(source.slice(source.indexOf('function campaignPreview('), source.indexOf('function syncAccess(')), context);
  for (const [index, campaign] of LEVELS.entries()) {
    const preview = context.campaignPreview(index);
    assert.equal(preview.id, campaign.id);
    assert.equal(preview.duration, campaign.duration);
    assert.equal(preview.goal, campaign.goal);
    assert.equal(preview.killGoal, campaign.killGoal);
    assert.equal(preview.survive, campaign.survive);
    assert.equal(preview.goalsGoal, campaign.goalsGoal);
    assert.equal(preview.activationLimit, campaign.activationLimit);
    assert.equal(preview.brickTypes, campaign.brickTypes);
    assert.equal(preview.brickGroups, campaign.brickGroups);
    assert.equal(preview.cutscene, campaign.cutscene);
    assert.equal(preview.events.length,
      campaign.food.reduce((sum, [, method]) => sum + (method === 'S' ? 1 : Number(method.slice(1))), 0)
      + campaign.enemies.reduce((sum, [, , count]) => sum + count, 0)
      + campaign.items.length + campaign.weapons.length + (campaign.events?.length ?? 0));
    for (const event of campaign.events ?? []) assert.ok(preview.events.includes(event));
    for (const event of preview.events.filter(event => !campaign.events?.includes(event))) {
      assert.equal(event.previewRandom, event.kind !== 'enemy' || !isBossType(event.type));
    }
    assert.equal(preview.events.filter(event => event.carriesItem === 'key').length,
      campaign.enemies.filter(entry => entry[4]?.carriesKey).length);
    assert.equal(preview.events.filter(event => event.carriesItem === 'cat-block').length,
      campaign.enemies.filter(entry => entry[4]?.carriesCatBlock).length);
    validateCustomLevel({ ...preview, version: 1 });
    assert.equal(JSON.stringify(context.campaignPreview(index)), JSON.stringify(preview), 'representative positions stay stable');
    for (const [kind, schedule] of [['food', campaign.food], ['enemy', campaign.enemies], ['item', campaign.items], ['weapon', campaign.weapons]]) {
      for (const [time, typeOrMethod, typeOrCount, lifetimeOrShield] of schedule) {
        const type = kind === 'food' ? typeOrCount : typeOrMethod;
        const matches = preview.events.filter(event => event.kind === kind && event.time === time && event.type === type);
        assert.ok(matches.length);
        if (kind === 'food') assert.ok(matches.every(event => event.lifetime === lifetimeOrShield));
        if (kind === 'enemy' && lifetimeOrShield) assert.ok(matches.every(event => event.shield === lifetimeOrShield));
      }
    }
    assert.ok(preview.events.every(event => Number.isFinite(event.x) && Number.isFinite(event.y)));
  }
  assert.equal(JSON.stringify(LEVELS), before);
});

test('enemy editor exposes one carried-item selector and resolves legacy carrier fields', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  assert.match(html, /id="event-carries-item"/);
  assert.doesNotMatch(html, /event-carries-cat-block|event-carries-key/);
  const options = [];
  const setup = source.slice(source.indexOf("$('#event-carries-item').append"), source.indexOf('let level = blank();'));
  const optionContext = vm.createContext({
    ITEMS, WEAPONS, document: { createElement: () => ({}) },
    $: selector => ({ append: (...items) => { if (selector === '#event-carries-item') options.push(...items); } }),
  });
  vm.runInContext(setup, optionContext);
  assert.deepEqual(options.map(option => option.value), Object.keys({ ...ITEMS, ...WEAPONS }));
  assert.match(html, /<option value="">None<\/option>/);
  const context = vm.createContext({});
  vm.runInContext(`${source.slice(source.indexOf('const carriedItem ='), source.indexOf('const board ='))}\nglobalThis.testCarriedItem = carriedItem;`, context);
  assert.equal(context.testCarriedItem({ carriesItem: 'battery', carriesKey: true }), 'battery');
  assert.equal(context.testCarriedItem({ carriesCatBlock: true }), 'cat-block');
  assert.equal(context.testCarriedItem({ carriesKey: true }), 'key');
  assert.equal(context.testCarriedItem({}), '');
});

test('read-only campaign controls lock all write surfaces but leave inspection available', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { disabled: false, hidden: false, setAttribute() {} });
    return nodes.get(selector);
  };
  let locked = true;
  const accessFields = ['#settings-access', '#cutscene-access', '#level-info-access', '#inspector-access', '#files-access'];
  const writeButtons = ['#place-mode', '#new-level'];
  const board = { dataset: {} };
  const campaignMode = { active: { id: 'official' } };
  const context = vm.createContext({ $, board, accessFields, writeButtons, campaignMode,
    readOnly: () => locked, level: { id: '1-19', name: 'Finale' } });
  vm.runInContext(source.slice(source.indexOf('function syncAccess('), source.indexOf('function selectEditorLevel(')), context);
  context.syncAccess();
  for (const selector of [...accessFields, ...writeButtons]) assert.equal($(selector).disabled, true);
  for (const selector of accessFields) assert.ok(html.includes(`<fieldset id="${selector.slice(1)}"`));
  assert.equal(board.dataset.readOnly, 'true');
  assert.equal($('#playtest').textContent, 'Play game level →');
  assert.equal($('#copy-official-level').disabled, false);
  for (const selector of ['#editor-level', '#timeline', '#orientation', '#show-all', '#show-random', '#select-mode']) assert.equal($(selector).disabled, false);
  locked = false; context.syncAccess();
  for (const selector of [...accessFields, ...writeButtons]) assert.equal($(selector).disabled, false);
  assert.equal(board.dataset.readOnly, 'false');
  assert.equal($('#copy-official-level').disabled, true);
  locked = true; campaignMode.active.id = 'beta'; context.syncAccess();
  assert.equal($('#copy-official-level').disabled, true, 'Beta levels stay read-only');
  for (const fn of ['markChanged', 'moveEvent', 'placeAt', 'startPlacement', 'deleteSelected']) {
    assert.match(source.slice(source.indexOf(`function ${fn}(`)), /^function [^{]+\{\s+if \(readOnly\(\)\) return;/);
  }
  assert.ok(source.includes("if (readOnly()) { down.stopPropagation(); return; }"), 'campaign markers cannot be dragged');
});

test('Official levels copy authored JSON into an independent editable workspace and export without campaign metadata', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const bundle = require('../src/official-levels.generated.js');
  const { OFFICIAL_WORLDS, OFFICIAL_LEVEL_DATA, assembleCampaign } = require('../src/campaign.js');
  const levels = assembleCampaign(OFFICIAL_LEVEL_DATA, OFFICIAL_WORLDS);
  const before = JSON.stringify({ bundle, levels });
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { value: '', listeners: {},
      addEventListener(type, handler) { this.listeners[type] = handler; } });
    return nodes.get(selector);
  };
  let confirms = 0, allowReplace = true;
  const context = vm.createContext({
    $, LEVELS: levels, KoshiOfficialLevels: bundle,
    Game: class extends Game { constructor(random, options) { super(random, { ...options, levels }); } },
    campaignMode: { active: { id: 'official' } }, campaignIndex: 0,
    validateDraft: value => validateCustomLevel(value, { allowUnpairedPortals: true, allowIncompleteBoss: true }),
    activeCategory: 'food', customWorkspace: null, level: null, committed: '',
    confirm() { confirms++; return allowReplace; },
    syncAccess() {}, pausePreview() {}, populateTrackForm() {}, populateSettings() {}, populateCutscene() {},
    populateLevelInfo() {}, setSelection() {}, showCategory() {}, message() {}, attempt: action => action(),
  });
  context.readOnly = () => context.campaignIndex !== null;
  context.markChanged = () => { context.dirty = JSON.stringify(context.level) !== context.committed; };
  vm.runInContext(source.slice(source.indexOf('function campaignPreview('), source.indexOf('function syncAccess('))
    + source.slice(source.indexOf('function replaceLevel('), source.indexOf('let previewPlayback'))
    + source.slice(source.indexOf('function copyOfficialLevel('), source.indexOf("for (const type of ['click', 'change', 'input', 'submit'])")), context);

  for (const [index, campaign] of levels.entries()) {
    context.campaignIndex = index;
    context.customWorkspace = { dirty: false };
    $('#editor-level').value = String(index);
    $('#level-json').value = 'Stale JSON';
    $('#copy-official-level').listeners.click();
    assert.equal(context.campaignIndex, null);
    assert.equal(context.customWorkspace, null);
    assert.equal($('#editor-level').value, 'custom');
    assert.equal($('#level-json').value, '');
    assert.equal(context.dirty, true, 'copied level is unsaved');
    assert.equal(context.level.id, campaign.name, 'JSON uses the authored name, not the permanent save ID');
    const authored = bundle.find(entry => entry.id === campaign.id);
    const printed = validateCustomLevel(context.level, { requireCatBlockConsistency: true });
    assert.deepEqual(printed, context.level);
    if (authored) {
      assert.deepEqual(printed, authored.level, 'unchanged copy prints the complete authored JSON');
      assert.notEqual(context.level, authored.level);
      assert.notEqual(context.level.events, authored.level.events);
      assert.ok(context.level.events.every(event => !Object.hasOwn(event, 'previewRandom')));
    }
    for (const key of ['name', 'number', 'worldId', 'food', 'enemies', 'weapons', 'items']) {
      assert.equal(Object.hasOwn(printed, key), false, `${key} is not source-level JSON`);
    }
    context.level.id = 'Edited copy';
    if (context.level.events.length) context.level.events[0].time = 0;
    if (context.level.brickTypes?.length) context.level.brickTypes[0].kind = 'normal';
    if (context.level.cutscene?.lines.length) context.level.cutscene.lines[0].text = 'Changed dialogue';
    assert.equal(JSON.stringify({ bundle, levels }), before, 'editing nested fields never mutates the built-in game');
  }
  assert.equal(confirms, 0, 'clean custom workspace does not prompt');
  context.campaignIndex = 0;
  const workspace = { dirty: true, level: blank() };
  context.customWorkspace = workspace;
  const previous = context.level;
  allowReplace = false;
  context.copyOfficialLevel();
  assert.equal(confirms, 1);
  assert.equal(context.level, previous);
  assert.equal(context.customWorkspace, workspace);
  assert.equal(context.campaignIndex, 0);
  allowReplace = true;
  context.copyOfficialLevel();
  assert.equal(confirms, 2);
  assert.equal(context.campaignIndex, null);
  context.campaignMode.active.id = 'beta';
  context.campaignIndex = 0;
  const officialCopy = context.level;
  context.copyOfficialLevel();
  assert.equal(context.level, officialCopy, 'Beta copy attempts do not change the workspace');
});

test('campaign play links choose the original game level and malformed links report an error', () => {
  const { LEVELS } = require('../src/game.js');
  const source = readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  const start = source.indexOf("if (location.hash.startsWith('#campaign='))");
  const script = source.slice(start, source.indexOf('function layoutOptions()', start));
  for (const [hash, expected] of [
    ['#campaign=1-19', '18'], ['#campaign=1-34', '33'], ['#campaign=2-1', '10'], ['#campaign=2-9', '18'],
    ['#campaign=2-24', '33'], ['#campaign=unknown', null], ['#campaign=%', null],
  ]) {
    const levelSelect = { value: '0' }, error = { hidden: true }, failures = [];
    const context = vm.createContext({ location: { hash }, LEVELS, levelSelect,
      document: { querySelector: () => error }, console: { error: (...args) => failures.push(args) } });
    vm.runInContext(script, context);
    if (expected) { assert.equal(levelSelect.value, expected); assert.equal(error.hidden, true); }
    else { assert.equal(error.hidden, false); assert.equal(failures.length, 1); }
  }
});

test('campaign links prefer fixed IDs when reassignment reuses a former level number', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  const start = source.indexOf("if (location.hash.startsWith('#campaign='))");
  const script = source.slice(start, source.indexOf('function layoutOptions()', start));
  const levels = [
    { id: '1-2', number: '1-1', name: 'Moved mouse' },
    { id: '1-1', number: 'bonus-1', name: 'Moved breakfast' },
  ];
  for (const hash of ['#campaign=1-1', '#campaign=bonus-1']) {
    const levelSelect = { value: '0' };
    const context = vm.createContext({ location: { hash }, LEVELS: levels, levelSelect });
    vm.runInContext(script, context);
    assert.equal(levelSelect.value, '1');
  }
  const editor = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  assert.match(editor, /#campaign=\$\{encodeURIComponent\(level\.id\)\}/);
});

test('editor saves turret variants and preserves contact-surface exclusivity', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { value: '', checked: false,
      querySelector: () => null, replaceChildren() {} });
    return nodes.get(selector);
  };
  const regionKey = region => `${region.edge}:${region.start}:${region.end}`;
  const context = vm.createContext({ $, Game, OBJECTS, brickEditRegions, brickRegions, COOLDOWNS, regionKey, combineOwner: null,
    CONTACT_SURFACES: require('../src/game.js').CONTACT_SURFACES, MIXED: '',
    immutableBrick: kind => ['cinder', 'goal'].includes(kind),
    resetObstructionSize() {},
    common: values => values.every(value => value === values[0]) ? values[0] : '',
    validateDraft: value => validateCustomLevel(value, { allowUnpairedPortals: true }),
    attempt: action => action(), markChanged() {}, renderBoard() {}, setSelection() {}, message() {},
  });
  vm.runInContext(source.slice(source.indexOf('function brickEntry('), source.indexOf('function splitBricks(')), context);
  const level = blank(), game = new Game(() => .5, { customLevel: level });
  const brick = game.bricks[0], region = brickEditRegions(game.bricks).get(brick.id);
  context.level = level; context.previewGame = game; context.selectedBricks = new Set([regionKey(region)]);
  $('#brick-turret').checked = true;
  $('#brick-turret-type').value = 'fireball';
  context.saveBrick({ target: { id: 'brick-turret' } });
  assert.equal(context.level.brickTypes[0].turret, 'fireball');
  $('#brick-turret-type').value = 'laser';
  context.saveBrick({ target: { id: 'brick-turret-type' } });
  assert.equal(context.level.brickTypes[0].turret, 'laser');
  $('#brick-springs').checked = true;
  context.saveBrick({ target: { id: 'brick-springs' } });
  assert.equal(context.level.brickTypes[0].turret, null);
  assert.equal(context.level.brickTypes[0].springs, true);
  assert.equal(new Game(() => .5, { customLevel: context.level }).bricks[brick.id].springs, true);
});

test('enemy shields round-trip in placements and spawners and initialize their full score value', () => {
  for (const shield of [null, 'red', 'green', 'blue']) {
    const source = { ...blank(), events: [{ ...event('enemy', 'ram'), shield }],
      brickTypes: [{ edge: 'top', start: 0, end: .1, kind: 'normal', spawner: { kind: 'enemy', type: 'bucket', shield } }] };
    const normalized = validateCustomLevel(JSON.parse(JSON.stringify(source)));
    assert.deepEqual(normalized.events, source.events);
    assert.deepEqual(normalized.brickTypes, source.brickTypes);
    const game = new Game(() => .5, { customLevel: normalized });
    const enemy = game.createCustomSpawn(normalized.events[0])[0];
    assert.equal(enemy.shield, shield);
    assert.equal(enemy.defeatPoints, shield === 'blue' ? 4 : shield === 'green' ? 3 : shield === 'red' ? 2 : 1);
    const brick = game.bricks.find(brick => brick.spawner);
    game.spawnFromBrick(brick);
    assert.equal(game.robots[0].shield, shield);
    assert.equal(game.robots[0].defeatPoints, enemy.defeatPoints);
  }
  for (const shield of ['yellow', false, 3, {}]) {
    assert.throws(() => validateCustomLevel({ ...blank(), events: [{ ...event('enemy', 'mouse'), shield }] }), /shield/);
  }
  assert.throws(() => validateCustomLevel({ ...blank(), events: [{ ...event(), shield: 'red' }] }), /shield/);
});

test('win conditions validate and round-trip without changing older level JSON', () => {
  for (const patch of [{ goal: 20 }, { goal: 0, killGoal: 30 }, { goal: 20, killGoal: 30 },
    { goal: 0, survive: true }, { goal: 0, killGoal: 0, survive: true }]) {
    const source = { ...blank(), ...patch };
    assert.deepEqual(validateCustomLevel(JSON.parse(JSON.stringify(source))), source);
  }
  for (const patch of [{ goal: 0 }, { goal: 0, killGoal: 0 }, { killGoal: -1 },
    { killGoal: 1.5 }, { killGoal: '30' }, { killGoal: Infinity }, { killGoal: 100001 },
    { survive: 'true' }, { survive: true }, { goal: 0, killGoal: 1, survive: true }]) {
    assert.throws(() => validateCustomLevel({ ...blank(), ...patch }), TypeError);
  }
  assert.deepEqual(validateCustomLevel(blank()), blank());
});

test('food-only, enemy-only, and combined objectives win only when all required scores are met', () => {
  for (const targets of [{ goal: 2 }, { goal: 0, killGoal: 2 }, { goal: 2, killGoal: 2 }]) {
    const game = new Game(() => .5, { customLevel: { ...blank(), ...targets } });
    game.start(); game.update(.01);
    assert.equal(game.state, 'playing');
    game.score = targets.goal;
    if (targets.killGoal) {
      game.update(.01);
      assert.equal(game.state, 'playing', 'food cannot satisfy an enemy objective');
      game.enemies = targets.killGoal;
      if (targets.goal) {
        game.score = 0; game.update(.01);
        assert.equal(game.state, 'playing', 'enemy defeats cannot satisfy a food objective');
        game.score = targets.goal;
      }
    }
    game.update(.01);
    assert.equal(game.state, 'won');
    game.reset(); game.start(); game.update(30);
    assert.equal(game.state, 'lost', 'unmet scores lose at the time limit');
  }
});

test('survival wins exactly at timeout, freezes on pause, resets, and never overrides death', () => {
  const create = () => new Game(() => .5, { customLevel: { ...blank(), duration: 1, goal: 0, survive: true } });
  const game = create(); game.start(); game.update(.5);
  assert.equal(game.state, 'playing');
  game.score = 100; game.enemies = 100;
  game.pause(); game.update(10);
  assert.equal(game.elapsed, .5);
  game.resume(); game.update(.49);
  assert.equal(game.state, 'playing');
  game.update(.01);
  assert.equal(game.state, 'won');
  assert.equal(game.elapsed, 1);
  game.reset();
  assert.equal(game.elapsed, 0);
  assert.equal(game.state, 'ready');
  for (const lose of [g => { g.hearts = 0; }, g => { g.cat.x = -100; }]) {
    const dying = create(); dying.start(); dying.elapsed = 1 - 1 / 120;
    lose(dying); dying.update(1 / 120);
    assert.equal(dying.state, 'lost', 'death at the deadline takes priority over survival');
  }
});

test('briefings clearly state each available win condition', () => {
  assert.equal(levelObjective({ duration: 60, goal: 20 }), 'Collect 20 food before time runs out (60 seconds)');
  assert.equal(levelObjective({ duration: 60, goal: 0, killGoal: 30 }), 'Earn 30 enemy points before time runs out (60 seconds)');
  assert.equal(levelObjective({ duration: 60, goal: 20, killGoal: 30 }), 'Collect 20 food and earn 30 enemy points before time runs out (60 seconds)');
  assert.equal(levelObjective({ duration: 60, goal: 0, survive: true }), 'Survive for 60 seconds until the timer reaches zero');
});

test('HUD marks only required score targets or the survival timer and tracks objective progress', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  const start = source.indexOf('  const { goal: GOAL');
  const nodes = new Map();
  const node = selector => {
    if (!nodes.has(selector)) {
      const classes = new Set();
      nodes.set(selector, { textContent: '', innerHTML: '', style: {}, attributes: {},
        classList: { toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); }, contains: name => classes.has(name) },
        setAttribute(name, value) { this.attributes[name] = value; } });
    }
    return nodes.get(selector);
  };
  const game = { level: {}, score: 10, enemies: 15, goals: 10, elapsed: 30, timeLimit: 60, hearts: 3, batteries: 0 };
  const context = vm.createContext({ game, levelObjective, WORLDS: require('../src/worlds.js').WORLDS, document: { querySelector: node },
    timer: node('#timer'), foodCount: node('#food-count'), hearts: node('#hearts'),
    progress: node('#progress'), progressLabel: node('#progress-label') });
  const hud = source.slice(start, source.indexOf('  const weaponCount', start));
  for (const [patch, targets, progress] of [
    [{ goal: 20 }, [false, true, false, false], '50%'],
    [{ goal: 0, killGoal: 30 }, [false, false, true, false], '50%'],
    [{ goal: 20, killGoal: 60 }, [false, true, true, false], '25%'],
    [{ goal: 0, goalsGoal: 20 }, [false, false, false, true], '50%'],
    [{ goal: 20, killGoal: 60, goalsGoal: 40 }, [false, true, true, true], '25%'],
    [{ goal: 0, survive: true }, [true, false, false, false], '50%'],
  ]) {
    game.level = { id: 'HUD preview', duration: 60, ...patch };
    vm.runInContext(`{${hud}}`, context);
    ['#timer', '#food-count', '#enemy-count', '#goal-count'].forEach((id, i) => assert.equal(node(id).classList.contains('win-target'), targets[i]));
    assert.equal(node('#progress').style.width, progress);
    assert.equal(node('#food-count').innerHTML.includes(`class="counter-denominator">${patch.goal}</span>`), targets[1]);
    assert.equal(node('#enemy-count').innerHTML.includes(`class="counter-denominator">${patch.killGoal}</span>`), targets[2]);
    assert.equal(node('#goal-count').innerHTML.includes(`class="counter-denominator">${patch.goalsGoal}</span>`), targets[3]);
    if (targets[3]) {
      assert.equal(node('#goal-count').attributes['aria-label'], `${game.goals} of ${patch.goalsGoal} goals scored`);
    }
    assert.equal(node('.objective strong').textContent, levelObjective(game.level));
  }
  game.level = { id: 'Heart progress', duration: 60, goal: 100, heartCost: 10 };
  for (const [score, nextHeart, earned] of [[0, 10, 0], [4, 10, 4], [10, 20, 0], [24, 30, 4]]) {
    game.score = score; game.nextHeart = nextHeart;
    vm.runInContext(`{${hud}}`, context);
    assert.equal(node('#heart-cost').hidden, false);
    assert.equal(node('#heart-cost-numbers').textContent, `${earned}/10`);
    assert.equal(node('#heart-cost-fill').style.width, `${earned * 10}%`);
    assert.equal(node('#heart-cost-meter').attributes['aria-valuenow'], earned);
    assert.equal(node('#heart-cost-meter').attributes['aria-valuemax'], 10);
  }
  for (const heartCost of [null, Infinity]) {
    game.level.heartCost = heartCost;
    vm.runInContext(`{${hud}}`, context);
    assert.equal(node('#heart-cost').hidden, true);
  }
});

test('editor settings select exclusive survival or score targets and preserve imported targets', () => {
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { value: '', disabled: false, listeners: {},
      replaceChildren() {}, checkValidity: () => true,
      addEventListener(type, listener) { this.listeners[type] = listener; } });
    return nodes.get(selector);
  };
  const messages = [];
  const context = vm.createContext({ $, level: blank(), CAT_BLOCK_MESSAGES, CAT_BLOCK_TRIGGERS, catBlockDescription, validateDraft: validateCustomLevel,
    readOnly: () => false,
    attempt: action => action(), markChanged() {}, render() {}, message: text => messages.push(text) });
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  vm.runInContext(source.slice(source.indexOf("$('#settings-form').addEventListener"), source.indexOf('function addSceneLine(')), context);
  context.populateSettings();
  const apply = () => $('#settings-form').listeners.submit({ preventDefault() {} });
  $('#win-condition').value = 'survive';
  $('#win-condition').listeners.change();
  assert.equal($('#goal').disabled, true);
  assert.equal($('#kill-goal').disabled, true);
  assert.equal($('#goals-goal').disabled, true);
  apply();
  assert.equal(context.level.survive, true); assert.equal(context.level.goal, 0); assert.equal(context.level.killGoal, 0);
  $('#win-condition').value = 'scores'; $('#win-condition').listeners.change();
  assert.equal($('#goal').disabled, false);
  assert.equal($('#goals-goal').disabled, false);
  $('#kill-goal').value = '30';
  apply();
  assert.equal(context.level.survive, false); assert.equal(context.level.goal, 0); assert.equal(context.level.killGoal, 30);
  context.level = { ...blank(), killGoal: 10, goalsGoal: 3 };
  context.populateSettings();
  assert.equal($('#goal').value, 50); assert.equal($('#kill-goal').value, 10);
  assert.equal($('#goals-goal').value, 3);
  assert.equal($('#win-condition').value, 'scores');
  $('#goal').value = '0'; $('#kill-goal').value = '0'; $('#goals-goal').value = '2';
  apply();
  assert.equal(context.level.goalsGoal, 2);
  assert.equal(context.level.goal, 0);
  assert.equal(context.level.killGoal, 0);
  $('#goals-goal').value = '1.5';
  const saved = JSON.stringify(context.level);
  assert.throws(apply, /soccer|goal/i);
  assert.equal(JSON.stringify(context.level), saved);
  $('#win-condition').value = 'survive';
  apply();
  assert.equal(context.level.goalsGoal, 0);
  assert.equal(context.level.survive, true);
  assert.equal(messages.length, 4);
});

test('desktop rotates phone bricks clockwise with stable IDs, edit slots, attributes, and adjacency', () => {
  const desktop = new Game(Math.random, { customLevel: blank() });
  const expected = brickEditRegions(desktop.bricks);
  const desktopRegions = brickRegions(desktop.bricks, desktop.width, desktop.height);
  const counts = { top: 0, bottom: 0, left: 0, right: 0 };
  for (const region of desktopRegions.values()) counts[region.edge]++;
  assert.deepEqual(counts, { top: 8, bottom: 8, left: 5, right: 5 });
  const rotatedEdges = { top: 'right', right: 'bottom', bottom: 'left', left: 'top' };
  for (const scale of [.31, .36, .46, .57, .64, 1]) {
    const phone = new Game(Math.random, { portrait: true, scale, customLevel: blank() });
    const phoneRegions = brickRegions(phone.bricks, phone.width, phone.height);
    const phoneCounts = { top: 0, bottom: 0, left: 0, right: 0 };
    for (const region of phoneRegions.values()) phoneCounts[region.edge]++;
    assert.deepEqual(phoneCounts, { top: 5, bottom: 5, left: 8, right: 8 });
    assert.equal(phone.bricks.length, 26);
    assert.deepEqual(brickEditRegions(phone.bricks), expected);
    assert.deepEqual(phone.bricks.map(b => b.kind), desktop.bricks.map(b => b.kind));
    for (const [id, region] of phoneRegions) {
      const actual = desktopRegions.get(id);
      assert.equal(actual.edge, rotatedEdges[region.edge]);
      const reversed = region.edge === 'right' || region.edge === 'left';
      assert.ok(Math.abs(actual.start - (reversed ? 1 - region.end : region.start)) < 1e-9);
      assert.ok(Math.abs(actual.end - (reversed ? 1 - region.start : region.end)) < 1e-9);
    }
    const next = game => new Map(game.perimeter.map((id, i) => [id, game.perimeter[(i + 1) % 26]]));
    assert.deepEqual(next(desktop), next(phone));
    for (const brick of desktop.bricks) {
      const level = { ...blank(), brickTypes: [{ ...expected.get(brick.id), kind: 'fast', crumbler: 5, warped: 15 }] };
      const editedDesktop = new Game(Math.random, { customLevel: level });
      const editedPhone = new Game(Math.random, { portrait: true, scale, customLevel: level });
      assert.deepEqual(editedPhone.bricks.map(b => b.kind), editedDesktop.bricks.map(b => b.kind));
      for (const game of [editedDesktop, editedPhone]) {
        assert.deepEqual(game.bricks.filter(b => b.crumbler === 5 && b.warped === 15).map(b => b.id), [brick.id]);
      }
    }
  }
  for (const brick of desktop.bricks) {
    assert.ok(brick.x >= 0 && brick.y >= 0 && brick.w > 0 && brick.h > 0);
    assert.ok(brick.x + brick.w <= desktop.width && brick.y + brick.h <= desktop.height);
  }
  assert.deepEqual(
    (({ x, y, w, h }) => ({ x, y, w, h }))(desktop.bricks[0]),
    { x: 907, y: 8, w: 45, h: (600 - 16 - 32) / 5 },
  );
});

test('individual brick overrides round-trip, affect only their brick, and set real cooldowns', () => {
  for (const options of [{}, { portrait: true, scale: .31 }, { portrait: true, scale: .6 }]) {
    const base = new Game(Math.random, { ...options, customLevel: blank() });
    const regions = brickEditRegions(base.bricks);
    for (const target of base.bricks) {
      for (const kind of Object.keys(COOLDOWNS)) {
        const level = { ...blank(), brickTypes: [{ ...regions.get(target.id), kind }] };
        const validated = validateCustomLevel(JSON.parse(JSON.stringify(level)));
        assert.deepEqual(validated.brickTypes, level.brickTypes);
        const game = new Game(Math.random, { ...options, customLevel: validated });
        for (const brick of game.bricks) assert.equal(brick.kind, brick.id === target.id ? kind : base.bricks[brick.id].kind);
        game.start();
        const brick = game.bricks[target.id];
        assert.equal(game.steer(brick.id, brick.x + brick.w / 2, brick.y + brick.h / 2), true);
        assert.equal(brick.readyAt, COOLDOWNS[kind]);
        game.reset();
        assert.equal(game.bricks[target.id].kind, kind);
      }
    }
  }
});

test('brick overrides map across layouts, remain on their edge, and use the latest overlapping edit', () => {
  const level = { ...blank(), brickTypes: [
    { edge: 'top', start: 0, end: 1, kind: 'slow' },
    { edge: 'top', start: .1, end: .101, kind: 'fast' },
  ] };
  for (const options of [{}, { portrait: true, scale: .31 }, { portrait: true, scale: .6 }]) {
    const base = new Game(Math.random, { ...options, customLevel: blank() });
    const game = new Game(Math.random, { ...options, customLevel: level });
    const regions = brickEditRegions(game.bricks);
    const top = game.bricks.filter(brick => regions.get(brick.id).edge === 'top');
    assert.ok(top.some(brick => brick.kind === 'fast'));
    assert.ok(top.every(brick => ['slow', 'fast'].includes(brick.kind)));
    for (const brick of game.bricks.filter(brick => regions.get(brick.id).edge !== 'top')) assert.equal(brick.kind, base.bricks[brick.id].kind);
  }
});

test('invalid brick overrides are rejected and older JSON without overrides is unchanged', () => {
  const valid = { edge: 'top', start: 0, end: .5, kind: 'fast' };
  for (const entry of [null, {}, { ...valid, edge: 'center' }, { ...valid, kind: 'toString' }, { ...valid, start: -.1 }, { ...valid, end: 2 }, { ...valid, end: NaN }, { ...valid, start: .5 }, { ...valid, start: '0' }]) {
    assert.throws(() => validateCustomLevel({ ...blank(), brickTypes: [entry] }), TypeError);
  }
  assert.throws(() => validateCustomLevel({ ...blank(), brickTypes: {} }), TypeError);
  assert.throws(() => validateCustomLevel({ ...blank(), brickTypes: Array(2001).fill(valid) }), TypeError);
  assert.deepEqual(validateCustomLevel(blank()), blank());
});

test('portable level schema round-trips JSON, normalizes input, and keeps source data independent', () => {
  const source = { ...blank(), id: '  Test level  ', events: [event()] };
  const result = validateCustomLevel(JSON.parse(JSON.stringify(source)));
  assert.equal(result.id, 'Test level');
  assert.equal(result.heartCost, null);
  assert.deepEqual(result.events, source.events);
  result.events[0].x = .9;
  assert.equal(source.events[0].x, .2);
  assert.deepEqual(validateCustomLevel(JSON.parse(JSON.stringify(result))), result);
  const fragment = encodeURIComponent(JSON.stringify(result));
  assert.deepEqual(validateCustomLevel(JSON.parse(decodeURIComponent(fragment))), result);
});

test('invalid settings and placements are rejected explicitly before mutating game state', () => {
  for (const patch of [
    { version: 2 }, { id: '' }, { id: 'x'.repeat(61) }, { duration: 0 }, { duration: Infinity },
    { goal: 0 }, { goal: 1.5 }, { heartCost: 0 }, { heartCost: -1 }, { heartCost: Infinity }, { brickSet: 2 },
    { events: null }, { events: Array.from({ length: 2001 }, () => event()) },
  ]) assert.throws(() => validateCustomLevel({ ...blank(), ...patch }), TypeError);
  for (const patch of [
    { time: -1 }, { time: NaN }, { time: Infinity }, { time: Number.MAX_SAFE_INTEGER + 1 }, { x: -1 }, { x: 1.01 }, { y: undefined }, { x: '0.5' },
    { kind: 'unknown' }, { kind: '__proto__' }, { type: 'toString' }, { lifetime: 0 }, { lifetime: Infinity },
    { kind: 'enemy', type: 'wheel' }, { kind: 'weapon', type: 'banana' },
  ]) assert.throws(() => new Game(Math.random, { customLevel: { ...blank(), events: [{ ...event(), ...patch }] } }), TypeError);
  for (const value of [null, [], 'level']) assert.throws(() => validateCustomLevel(value), TypeError);
});

test('events after the starting clock round-trip and spawn only if gameplay lasts long enough', () => {
  const level = { ...blank(), duration: 2, events: [
    { kind: 'item', type: 'stopwatch', time: 0, x: .2, y: .7 },
    { ...event('food', 'S', 4), x: .8 },
    event('weapon', 'wood', 24),
  ] };
  assert.deepEqual(validateCustomLevel(JSON.parse(JSON.stringify(level))).events, level.events);
  const short = new Game(() => .5, { customLevel: level });
  short.start(); short.update(4);
  assert.equal(short.state, 'lost');
  assert.equal(short.nextCustom, 1);
  const extended = new Game(() => .5, { customLevel: level });
  extended.start();
  const watch = extended.items.find(item => item.type === 'stopwatch');
  extended.cat.x = watch.x; extended.cat.y = watch.y;
  extended.update(.05);
  assert.equal(extended.timeBonus, 10);
  extended.update(4);
  assert.equal(extended.state, 'playing');
  assert.equal(extended.food[0].type, 'S');
  assert.equal(extended.nextCustom, 2);
  assert.doesNotThrow(() => validateCustomLevel({ ...level, events: level.events.slice(1) }),
    'removing a stopwatch does not invalidate later events');
});

test('custom events are stable-sorted, spawn once at exact times, and work at time zero', () => {
  const level = { ...blank(), events: [event('food', 'P', 4), event('weapon', 'wood', 0), event('food', 'S', 2), event('weapon', 'silver', 2)] };
  const game = new Game(() => .5, { customLevel: level });
  assert.equal(game.weapons.length, 0);
  game.start();
  assert.equal(game.weapons[0].type, 'wood');
  assert.equal(game.nextCustom, 1);
  game.update(1.99);
  assert.equal(game.food.length, 0);
  game.update(.02);
  assert.deepEqual(game.food.map(f => f.type), ['S']);
  assert.deepEqual(game.weapons.map(w => w.type), ['wood', 'silver']);
  game.update(2);
  assert.deepEqual(game.food.map(f => f.type), ['S', 'P']);
  assert.equal(game.nextCustom, 4);
  game.pause(); game.update(10);
  assert.ok(game.elapsed < 4.1);
  game.resume(); game.update(4);
  assert.deepEqual(game.food.map(f => f.type), ['P']);
  assert.equal(game.weapons.length, 2);
  game.reset(); game.start();
  assert.equal(game.weapons.length, 1);
  assert.equal(game.nextCustom, 1);
  assert.equal(game.level.id, level.id);
  assert.equal(game.levelIndex, -1);
});

test('portrait editor pointers, grids, keyboard steps and random placement centers map back to landscape JSON', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const level = { ...blank(), autoscroll: { length: 36, speed: .25, events: [] } };
  const game = new Game(() => .5, { customLevel: level, portrait: true, scale: .31 });
  const checkbox = { checked: false };
  const area = { clientLeft: 1, clientTop: 1, getBoundingClientRect: () => ({ width: 220, height: 1400 }) };
  const board = { clientWidth: 300, clientHeight: game.height / 2, clientLeft: 1, clientTop: 1,
    getBoundingClientRect: () => ({ left: 100, top: 200 }) };
  const context = vm.createContext({
    previewGame: game, board, level, readOnly: () => false, snapWheel,
    $: selector => selector === '#discretize-xy' ? checkbox : area,
    getComputedStyle: () => ({ backgroundSize: '18px 18px' }),
  });
  vm.runInContext(source.slice(source.indexOf('function placementGrid('), source.indexOf('function resizedObstruction(')), context);
  for (const [x, y] of [[.1, .7], [.3, .2], [.9, .6]]) {
    const world = game.campaignEventPoint(x, y);
    const point = context.pointerPosition({
      clientX: 101 + world.x / game.width * board.clientWidth,
      clientY: 201 + world.y / game.height * board.clientHeight,
    });
    assert.ok(Math.abs(point.x - x) < 1e-10);
    assert.ok(Math.abs(point.y - y) < 1e-10);
    checkbox.checked = true;
    const snapped = context.placementPosition(point.x, point.y);
    const displayed = game.campaignEventCoordinates(snapped.x, snapped.y);
    for (const [value, length] of [[displayed.x, 220], [displayed.y, 1400]]) {
      const dot = (value * length - 10) / 18;
      assert.ok(Math.abs(dot - Math.round(dot)) < 1e-10);
    }
    checkbox.checked = false;
  }
  const right = context.placementStep([1, 0]), up = context.placementStep([0, -1]);
  assert.ok(Math.abs(right.x) < 1e-10); assert.ok(Math.abs(right.y - .01) < 1e-10);
  assert.ok(Math.abs(up.x - .01) < 1e-10); assert.ok(Math.abs(up.y) < 1e-10);
  for (const time of [0, 30, 75, 120]) {
    const center = context.eventPlacementPosition({ time, random: true });
    const point = game.campaignEventPoint(center.x, center.y), camera = game.camera(time);
    assert.ok(Math.abs(point.x - camera.x - camera.width / 2) < 1e-8);
    assert.ok(Math.abs(point.y - camera.y - camera.height / 2) < 1e-8);
  }
});

test('custom landscape placements rotate counterclockwise into the phone safe area', () => {
  for (const options of [{}, { portrait: true, scale: .31 }, { portrait: true, scale: .6 }]) {
    const level = { ...blank(), events: [event('food', 'F', 0), event('weapon', 'gold', 0), event('enemy', 'mouse', 0), event('enemy', 'ram', 0), event('enemy', 'bucket', 0)] };
    const game = new Game(() => .5, { ...options, customLevel: level });
    game.start();
    const b = game.bounds();
    for (const item of [...game.food, ...game.weapons, ...game.robots]) {
      assert.ok(Math.abs((item.x - b.left) / (b.right - b.left) - (options.portrait ? .7 : .2)) < 1e-8);
      assert.ok(Math.abs((item.y - b.top) / (b.bottom - b.top) - (options.portrait ? .8 : .7)) < 1e-8);
      for (const brick of game.bricks) {
        const x = Math.max(brick.x, Math.min(brick.x + brick.w, item.x));
        const y = Math.max(brick.y, Math.min(brick.y + brick.h, item.y));
        assert.ok(Math.hypot(item.x - x, item.y - y) >= 25);
      }
    }
    assert.equal(game.bricks.filter(b => b.kind === 'slow').length, 3);
    assert.equal(game.bricks.filter(b => b.kind === 'fast').length, 3);
  }
});

test('fixed campaign placements rotate with the board on desktop', () => {
  const { LEVELS } = require('../src/game.js');
  const levelIndex = LEVELS.findIndex(level => level.name === 'Jackolantern junkyard');
  const positions = [];
  for (const portrait of [true, false]) {
    const game = new Game(() => .5, { level: levelIndex, portrait, scale: .625 });
    game.start();
    const bounds = game.bounds();
    positions.push(new Map(['obstruction-circle', 'obstruction-diamond'].map(type => {
      const event = game.level.events.find(entry => entry.type === type);
      const obstruction = game.obstructions.find(entry => entry.type === type);
      assert.ok(obstruction, `the time-zero ${type} spawns`);
      assert.equal(obstruction.width, 192);
      assert.equal(obstruction.height, 192);
      assert.equal(event.width, 192);
      assert.equal(event.height, 192);
      return [type, {
        x: (obstruction.x - bounds.left) / (bounds.right - bounds.left),
        y: (obstruction.y - bounds.top) / (bounds.bottom - bounds.top),
        source: [event.x, event.y],
      }];
    })));
  }
  for (const type of ['obstruction-circle', 'obstruction-diamond']) {
    const phone = positions[0].get(type), desktop = positions[1].get(type);
    assert.ok(Math.abs(phone.x - phone.source[0]) < 1e-8);
    assert.ok(Math.abs(phone.y - phone.source[1]) < 1e-8);
    assert.ok(Math.abs(desktop.x - (1 - phone.source[1])) < 1e-8);
    assert.ok(Math.abs(desktop.y - phone.source[0]) < 1e-8);
  }
});

test('wheel and snake placements snap to an edge and begin at that exact perimeter position', () => {
  for (const options of [{}, { portrait: true, scale: .35 }]) {
    for (const type of ['wheel', 'snake']) {
      for (const [x, y] of [[.1, .5], [.9, .5], [.5, .1], [.5, .9], [0,0], [1,1]]) {
        const snapped = snapWheel(x, y);
        const level = { ...blank(), events: [{ ...event('enemy', type, 0), ...snapped }] };
        const game = new Game(() => .5, { ...options, customLevel: level });
        game.start();
        const point = game.campaignEventPoint(snapped.x, snapped.y);
        assert.ok(Math.abs(game.robots[0].x - point.x) < 1e-8, type);
        assert.ok(Math.abs(game.robots[0].y - point.y) < 1e-8, type);
        game.update(.1);
        assert.notDeepEqual({ x: game.robots[0].x, y: game.robots[0].y }, point);
      }
    }
  }
});

test('birthday cake works in custom placements, spawners and the food guide without changing campaign food', () => {
  const { GUIDE } = require('../src/learning.js');
  const { spawnColor, spawnSymbol } = require('../src/brick-visuals.js');
  const region = new Game(() => .5, { customLevel: blank() }).bricks[0].region;
  const spawn = { kind: 'food', type: 'K', lifetime: 5 };
  const source = { ...blank(), events: [event('food', 'K')],
    brickTypes: [{ ...region, kind: 'normal', spawner: spawn }] };
  const copy = validateCustomLevel(source);
  assert.equal(copy.events[0].type, 'K');
  assert.deepEqual(copy.brickTypes[0].spawner, spawn);
  assert.deepEqual(validateCustomLevel(JSON.parse(JSON.stringify(copy))), copy);
  assert.equal(FOODS.K.value, 8);
  assert.equal(FOODS.K.name, 'Birthday cake');
  assert.ok(spawnSymbol(spawn));
  assert.match(spawnColor(spawn), /^#[0-9a-f]{6}$/i);
  assert.ok(GUIDE.find(chapter => chapter.title === 'Food & healing').sections
    .some(([title, , picture]) => /Birthday cake.*\+8/.test(title) && picture === 'food:K'));
  for (const level of require('../src/game.js').LEVELS) {
    assert.ok(!(level.food ?? []).some(([, , type]) => type === 'K'), level.id);
    assert.ok(!(level.events ?? []).some(entry => entry.kind === 'food' && entry.type === 'K'), level.id);
    assert.ok(!(level.brickTypes ?? []).some(brick => brick.spawner?.kind === 'food' && brick.spawner.type === 'K'), level.id);
  }
});

test('custom objectives, duration, heart costs, and every pickup type use the real engine', () => {
  for (const type of Object.keys(FOODS)) {
    const game = new Game(() => .1, { customLevel: { ...blank(), goal: FOODS[type].value, heartCost: 1, events: [{ ...event('food', type, 0), x: .5, y: .5 }] } });
    game.start(); game.update(.01);
    assert.equal(game.state, 'won');
    assert.equal(game.score, FOODS[type].value);
    assert.equal(game.healing.length, 0);
    assert.equal(game.spawnCues.filter(cue => cue.kind === 'heart').length, FOODS[type].value);
  }
  for (const type of Object.keys(WEAPONS)) {
    const game = new Game(() => .1, { customLevel: { ...blank(), events: [{ ...event('weapon', type, 0), x: .5, y: .5 }] } });
    game.start(); game.update(.01);
    assert.equal(game.weapon.type, type);
  }
  const game = new Game(() => .5, { customLevel: { ...blank(), duration: 1.5 } });
  game.start(); game.update(2);
  assert.equal(game.elapsed, 1.5);
  assert.equal(game.state, 'lost');
  assert.equal(game.nextHeart, Infinity);
});

test('editor lifetime fields omit blank values, preserve mixed durations, and explicitly clear optional lifetimes', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const inputs = new Map();
  const $ = selector => {
    if (!inputs.has(selector)) inputs.set(selector, {
      value: '', placeholder: '', disabled: false, required: false,
      dataset: {},
      querySelector: () => null, replaceChildren() {}, prepend() {},
    });
    return inputs.get(selector);
  };
  const context = vm.createContext({
    $, FOODS, SWORDS, WEAPONS, ITEMS: require('../src/game.js').ITEMS, OBJECTS: require('../src/game.js').OBJECTS, CHARACTERS, SHIELDS: {},
    carriedItem: event => event.carriesItem ?? (event.carriesCatBlock ? 'cat-block' : event.carriesKey ? 'key' : ''),
    CARRIED_ITEM_MIXED: '__mixed-carried-item__',
    snapWheel,
    document: { createElement: () => ({}) }, MIXED: '',
    level: blank(), selectedEvents: new Set(), selectedBricks: new Set(), placing: false, touched: new Set(),
    common: values => values.every(value => value === values[0]) ? values[0] : '',
    selectedList: () => [...context.selectedEvents],
    mixedOption: () => {}, syncPalettes() {}, readOnly: () => false,
    validateDraft: validateCustomLevel, markChanged() {}, setSelection() {}, message() {},
    plural: (count, word) => `${count} ${word}s`,
  });
  vm.runInContext(source.slice(source.indexOf('function typeOptions('), source.indexOf('function description(')), context);
  vm.runInContext(source.slice(source.indexOf('function readEvent('), source.indexOf('function setSelection(')), context);
  vm.runInContext(source.slice(source.indexOf('function applyToSelected('), source.indexOf('function applyEventChanges(')), context);
  $('#event-location').value = 'fixed'; $('#event-formation').value = 'single';
  $('#event-time').value = '2'; $('#event-x').value = '20'; $('#event-y').value = '70';
  $('#event-kind').value = 'food';
  context.populateEventForm();
  assert.equal($('#event-lifetime').value, 8, 'food lifetime defaults to eight seconds');
  $('#event-lifetime').value = '';
  for (const [kind, type] of [['item', 'battery'], ['weapon', 'gold']]) {
    $('#event-kind').value = kind; context.typeOptions(type);
    $('#event-type').value = type;
    assert.equal($('#event-lifetime').disabled, false);
    assert.equal($('#event-lifetime').required, false);
    assert.ok(!Object.hasOwn(context.readEvent(), 'lifetime'));
    $('#event-lifetime').value = '3.5';
    assert.equal(context.readEvent().lifetime, 3.5);
    context.level = { ...blank(), events: [
      { ...event(kind, type), lifetime: 4 },
      { ...event(kind, type), lifetime: 8 },
    ] };
    context.selectedEvents = new Set([0, 1]);
    context.populateEventForm();
    assert.equal($('#event-lifetime').value, '');
    assert.equal($('#event-lifetime').placeholder, 'Mixed');
    $('#event-x').value = '40'; context.touched.add('#event-x');
    context.applyToSelected();
    assert.deepEqual(Array.from(context.level.events, event => event.lifetime), [4, 8], 'untouched mixed field preserves values');
    context.touched.clear(); context.touched.add('#event-lifetime');
    context.applyToSelected();
    assert.ok(context.level.events.every(event => !Object.hasOwn(event, 'lifetime')), 'touched blank removes optional lifetime');
    context.selectedEvents = new Set([0]); context.populateEventForm();
    assert.equal($('#event-lifetime').value, '', 'single indefinite event must not default to five seconds');
    assert.equal($('#event-lifetime').required, false);
    context.selectedEvents.clear();
  }
  $('#event-kind').value = 'food'; context.typeOptions('S');
  assert.equal($('#event-lifetime').required, true);
  context.level = { ...blank(), events: [event(), event()] };
  context.selectedEvents = new Set([0, 1]); context.touched = new Set(['#event-lifetime']);
  $('#event-lifetime').value = '';
  assert.throws(() => context.applyToSelected(), /Food needs a lifetime/);
  context.selectedEvents.clear();
  $('#event-kind').value = 'object'; context.typeOptions('soccer-ball');
  $('#event-type').value = 'soccer-ball';
  $('#event-lifetime').value = '10'; $('#event-shield').value = 'blue';
  assert.equal($('#event-lifetime').disabled, true);
  assert.equal($('#lifetime-label').hidden, true);
  assert.equal($('#event-shield').disabled, true);
  assert.equal($('#shield-label').hidden, true);
  const ball = context.readEvent();
  assert.equal(ball.kind, 'object');
  assert.equal(ball.type, 'soccer-ball');
  assert.ok(!Object.hasOwn(ball, 'lifetime'));
  assert.ok(!Object.hasOwn(ball, 'shield'));
  context.level = { ...blank(), events: [event(), { ...event('enemy', 'mouse'), shield: 'blue' }] };
  context.selectedEvents = new Set([0, 1]);
  context.touched = new Set(['#event-kind', '#event-type']);
  context.applyToSelected();
  assert.ok(context.level.events.every(event => event.kind === 'object' && event.type === 'soccer-ball'));
  assert.ok(context.level.events.every(event => !Object.hasOwn(event, 'lifetime') && !Object.hasOwn(event, 'shield')));
  context.populateEventForm();
  assert.equal($('#event-lifetime').disabled, true);
  assert.equal($('#event-shield').disabled, true);
  context.level = { ...blank(), events: [
    { ...event('enemy', 'mouse'), carriesItem: 'key' },
    { ...event('enemy', 'mouse'), carriesItem: 'cat-block' },
  ] };
  context.selectedEvents = new Set([0, 1]);
  context.populateEventForm();
  assert.equal($('#event-carries-item').value, '__mixed-carried-item__');
  context.level = { ...blank(), events: [event('enemy', 'mouse')] };
  context.selectedEvents = new Set([0]);
  context.populateEventForm();
  assert.equal($('#event-carries-item').value, '', 'None remains distinct from Mixed');
});

test('snake event selectors and editor placements use Wheel edge snapping', () => {
  const { spawnSymbol, spawnColor, specialLabel } = require('../src/brick-visuals.js');
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const inputs = new Map();
  const $ = selector => {
    if (!inputs.has(selector)) inputs.set(selector, { value: '', dataset: {}, querySelector: () => null, replaceChildren() {}, prepend() {} });
    return inputs.get(selector);
  };
  const context = vm.createContext({
    $, FOODS, SWORDS, WEAPONS, CHARACTERS: require('../src/game.js').CHARACTERS, ITEMS: require('../src/game.js').ITEMS, OBJECTS: require('../src/game.js').OBJECTS, SHIELDS: {}, snapWheel,
    document: { createElement: () => ({}) }, MIXED: '', selectedEvents: new Set(), selectedBricks: new Set(),
    touched: new Set(), level: blank(), readOnly: () => false, syncPalettes() {},
  });
  vm.runInContext(source.slice(source.indexOf('function typeOptions('), source.indexOf('function description(')), context);
  vm.runInContext(source.slice(source.indexOf('function readEvent('), source.indexOf('function setSelection(')), context);
  $('#event-kind').value = 'enemy';
  context.typeOptions('snake');
  $('#event-type').value = 'snake';
  $('#event-time').value = '0'; $('#event-x').value = '20'; $('#event-y').value = '70';
  $('#event-shield').value = 'none';
  $('#event-location').value = 'fixed'; $('#event-formation').value = 'single';
  const placement = context.readEvent();
  assert.deepEqual(JSON.parse(JSON.stringify(placement)), { kind: 'enemy', type: 'snake', time: 0, ...snapWheel(.2, .7), shield: null });
  const snakeSpawner = { kind: 'enemy', type: 'snake' };
  const saved = validateCustomLevel({ ...blank(), events: [placement], brickTypes: [
    { edge: 'top', start: 0, end: .125, kind: 'normal', spawner: snakeSpawner },
  ] });
  assert.deepEqual(saved.brickTypes[0].spawner, snakeSpawner);
  assert.deepEqual(saved.events[0], JSON.parse(JSON.stringify(placement)));
  assert.ok(source.includes("['wheel', 'snake', 'robo-cow'].includes(event.type)"));
  assert.ok(source.includes("['wheel', 'snake', 'robo-cow'].includes(item.type)"));
  assert.ok(source.includes("['wheel', 'snake', 'robo-cow'].includes(next.type)"));
  assert.match(source, /snake: \{ name: 'Robo Snake' \}/);
  assert.match(spawnSymbol({ kind: 'enemy', type: 'snake' }), /M-25 5/);
  assert.equal(spawnColor({ kind: 'enemy', type: 'snake' }), '#bbc5ca');
  assert.match(specialLabel({ spawner: { kind: 'enemy', type: 'snake' } }), /Spawning: Robo Snake/);
});

test('soccer editor drafts round-trip scoring targets, balls, goal bricks and ball spawners', () => {
  const source = { ...blank(), goal: 0, goalsGoal: 2,
    events: [event('object', 'soccer-ball', 0)],
    brickTypes: [
      { edge: 'top', start: 0, end: .125, kind: 'goal' },
      { edge: 'bottom', start: 0, end: .125, kind: 'normal', spawner: { kind: 'object', type: 'soccer-ball' } },
    ] };
  const validateDraft = value => validateCustomLevel(value, { allowUnpairedPortals: true });
  const draft = validateDraft(source);
  assert.deepEqual(draft, source);
  assert.deepEqual(validateDraft(JSON.parse(JSON.stringify(draft))), draft);
  assert.deepEqual(validateDraft(JSON.parse(decodeURIComponent(encodeURIComponent(JSON.stringify(draft))))), draft);
  for (const goalsGoal of [-1, 1.5, '2', Infinity, 100001]) {
    assert.throws(() => validateDraft({ ...source, goalsGoal }), TypeError);
  }
  assert.throws(() => validateDraft({ ...source, survive: true }), TypeError);
  for (const field of [{ lifetime: 5 }, { shield: 'blue' }]) {
    assert.throws(() => validateDraft({ ...source, events: [{ ...source.events[0], ...field }] }), TypeError);
    assert.throws(() => validateDraft({ ...source, brickTypes: [
      { ...source.brickTypes[1], spawner: { ...source.brickTypes[1].spawner, ...field } },
    ] }), TypeError);
  }
  const html = readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8');
  const editor = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  assert.match(html, /<option value="object">Object<\/option>/);
  assert.match(html, /<option value="goal">Goal/);
  assert.match(editor, /object: OBJECTS/);
});

test('editor goal bricks clear attributes, reject surface edits, and combine only with goals', () => {
  const source = readFileSync(path.join(__dirname, '..', 'src', 'editor.js'), 'utf8');
  const nodes = new Map();
  const $ = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { value: '', checked: false,
      parentElement: {}, querySelector: () => null, replaceChildren() {}, setAttribute() {} });
    return nodes.get(selector);
  };
  const regionKey = region => `${region.edge}:${region.start}:${region.end}`;
  const context = vm.createContext({ $, Game, OBJECTS, brickEditRegions, brickRegions, COOLDOWNS, regionKey, combineOwner: null, connectingSpawn: null,
    CONTACT_SURFACES: require('../src/game.js').CONTACT_SURFACES, MIXED: '',
    immutableBrick: kind => ['cinder', 'goal'].includes(kind),
    resetObstructionSize() {},
    common: values => values.every(value => value === values[0]) ? values[0] : '',
    validateDraft: value => validateCustomLevel(value, { allowUnpairedPortals: true }),
    attempt: action => action(), markChanged() {}, renderBoard() {}, setSelection() {}, message() {},
    choiceButton: () => ({ setAttribute() {} }), specialLabel: () => '', mixedOption() {},
  });
  vm.runInContext(source.slice(source.indexOf('function brickEntry('), source.indexOf('function splitBricks(')), context);
  vm.runInContext(source.slice(source.indexOf('function renderBrickInspector('), source.indexOf('function renderBoard(')), context);
  const setup = custom => {
    context.level = custom;
    context.previewGame = new Game(() => .5, { customLevel: custom, editorPreview: true });
    context.selectedBricks = new Set();
    return context.previewGame;
  };
  let game = setup(blank());
  const target = game.bricks[game.perimeter[0]], region = brickEditRegions(game.bricks).get(target.id);
  target.crumbler = 5; target.warped = 15; target.power = true; target.spawner = { kind: 'food', type: 'S', lifetime: 5 };
  context.selectedBricks.add(regionKey(region));
  $('#brick-kind').value = 'goal';
  context.saveBrick({ target: { id: 'brick-kind' } });
  assert.deepEqual(JSON.parse(JSON.stringify(context.level.brickTypes)), [{ ...region, kind: 'goal' }]);
  game = setup(context.level); context.selectedBricks.add(regionKey(region));
  context.renderBrickInspector(game.bricks);
  assert.equal($('#brick-kind').disabled, false, 'goal type remains editable');
  assert.equal($('#brick-goal-team').disabled, false);
  assert.equal($('#brick-goal-team').value, 'none');
  $('#brick-goal-team').value = 'koshi';
  context.saveBrick({ target: { id: 'brick-goal-team' } });
  assert.equal(context.level.brickTypes[0].goalTeam, 'koshi');
  game = setup(context.level); context.selectedBricks.add(regionKey(region));
  assert.equal(game.bricks[target.id].goalTeam, 'koshi');
  context.renderBrickInspector(game.bricks);
  assert.equal($('#brick-goal-team').value, 'koshi');
  for (const id of ['crumbler', 'warped', 'springs', 'spikes', 'conveyor', 'portal', 'spawner', 'boost', 'barrier', 'toggle', 'power']) {
    assert.equal($(`#brick-${id}`).disabled, true, `${id} is unavailable for goals`);
  }
  const saved = JSON.stringify(context.level);
  assert.throws(() => context.saveBrick({ target: { id: 'brick-springs' } }), /cannot have modifiers or contact surfaces/);
  assert.equal(JSON.stringify(context.level), saved);
  $('#brick-kind').value = 'normal';
  context.saveBrick({ target: { id: 'brick-kind' } });
  assert.equal(context.level.brickTypes[0].kind, 'normal');
  assert.equal(context.level.brickTypes[0].goalTeam, undefined);
  game = setup(context.level); context.selectedBricks.add(regionKey(region));
  $('#brick-power').checked = true;
  context.saveBrick({ target: { id: 'brick-power' } });
  assert.equal(context.level.brickTypes[0].power, true);
  game = setup(context.level); context.selectedBricks.add(regionKey(region));
  context.renderBrickInspector(game.bricks);
  assert.equal($('#brick-power').disabled, false);
  assert.equal($('#brick-power').checked, true);
  assert.equal(context.brickEntry(game.bricks[target.id], region).powerOn, undefined, 'runtime state is not exported');
  $('#brick-spawn-item').value = 'object:soccer-ball';
  $('#brick-spawn-lifetime').value = '10'; $('#brick-spawn-shield').value = 'blue';
  context.saveBrick({ target: { id: 'brick-spawn-item' } });
  assert.deepEqual(JSON.parse(JSON.stringify(context.level.brickTypes[0].spawner)), { kind: 'object', type: 'soccer-ball' });
  assert.equal(context.level.brickTypes[0].power, true, 'changing contact surfaces preserves Power');
  game = setup(context.level); context.selectedBricks.add(regionKey(region));
  $('#brick-power').checked = false;
  context.saveBrick({ target: { id: 'brick-power' } });
  assert.equal(context.level.brickTypes[0].power, false);
  assert.equal(context.level.brickTypes[0].spawner.type, 'soccer-ball', 'removing Power preserves contact surfaces');
  game = setup(context.level); context.selectedBricks.add(regionKey(region));
  context.renderBrickInspector(game.bricks);
  assert.equal($('#brick-spawn-item').disabled, false);
  assert.equal($('#brick-spawn-lifetime').disabled, true);
  assert.equal($('#brick-spawn-shield').disabled, true);
  for (const otherKind of ['normal', 'cinder', 'goal']) {
    const base = new Game(() => .5, { customLevel: blank() });
    const ids = base.perimeter.slice(0, 2), regions = brickEditRegions(base.bricks);
    game = setup({ ...blank(), brickTypes: ids.map((id, index) => ({
      ...regions.get(id), kind: index ? otherKind : 'goal',
    })) });
    context.selectedBricks = new Set(ids.map(id => regionKey(regions.get(id))));
    context.combineOwner = ids[0];
    context.renderBrickInspector(game.bricks);
    assert.equal($('#combine-bricks').disabled, otherKind !== 'goal');
    if (otherKind === 'goal') {
      context.combineBricks();
      assert.equal(context.level.brickGroups.length, 1);
      assert.ok(context.level.brickTypes.every(entry => Object.keys(entry).sort().join(',') === 'edge,end,kind,start'));
      assert.deepEqual(validateCustomLevel(JSON.parse(JSON.stringify(context.level))), JSON.parse(JSON.stringify(context.level)));
    } else {
      const before = JSON.stringify(context.level);
      assert.throws(() => context.combineBricks(), /same kind/);
      assert.equal(JSON.stringify(context.level), before);
    }
  }
  game = setup({ ...blank(), brickTypes: [{ ...region, kind: 'normal', warped: 7 }] });
  context.selectedBricks.add(regionKey(region));
  context.renderBrickInspector(game.bricks);
  assert.equal($('#brick-warped').checked, true);
  $('#brick-power').checked = true;
  context.saveBrick({ target: { id: 'brick-power' } });
  assert.equal(context.level.brickTypes[0].warped, 7, 'unrelated edits preserve the legacy value');
  game = setup(context.level); context.selectedBricks.add(regionKey(region));
  $('#brick-warped').checked = false;
  context.saveBrick({ target: { id: 'brick-warped' } });
  assert.equal(context.level.brickTypes[0].warped, null);
  game = setup(context.level); context.selectedBricks.add(regionKey(region));
  $('#brick-warped').checked = true;
  context.saveBrick({ target: { id: 'brick-warped' } });
  assert.equal(context.level.brickTypes[0].warped, 15);
  assert.doesNotMatch(readFileSync(path.join(__dirname, '..', 'editor.html'), 'utf8'), /brick-warp-seconds/);
});
