const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'Imbalance', 'index.html'), 'utf8');
const canvasContext = new Proxy({}, { get: () => () => {} });
const nodes = new Map();

function element(id) {
  if (!nodes.has(id)) nodes.set(id, {
    value: { 'balance-prevalence': '24', 'balance-method': 'baseline' }[id] ?? '',
    handlers: {}, width: 640, height: 340,
    addEventListener(type, handler) { this.handlers[type] = handler; },
    getContext() { return canvasContext; },
    setAttribute() {}
  });
  return nodes.get(id);
}

const document = { body: { dataset: { lesson: 'Imbalance' } }, getElementById: element };
const context = vm.createContext({ document });
assert.match(html, /href="methods\.css"/);
assert.ok(fs.existsSync(path.join(root, 'Imbalance', 'methods.css')));
const scripts = [...html.matchAll(/src="(\.\.\/lesson-assets\/lessons\.js|methods\.js)" defer/g)].map(match => match[1]);
assert.deepEqual(scripts, ['../lesson-assets/lessons.js', 'methods.js']);
for (const script of scripts) {
  vm.runInContext(fs.readFileSync(path.join(root, 'Imbalance', script), 'utf8'), context);
}

const select = method => {
  element('balance-method').value = method;
  element('balance-method').handlers.change();
};
const slide = value => {
  element('balance-value').value = String(value);
  element('balance-value').handlers.input();
};
const status = () => element('balance-status').textContent;
const results = () => [...element('balance-metrics').innerHTML.matchAll(/<td>([^<]+)<\/td><td>([^<]+)<\/td>/g)].map(([, raw, current]) => [raw, current]);

assert.doesNotMatch(html, /id="stageTitle"|id="prevalence"/);
assert.ok(element('balance-parameter').hidden);
const baseline = results().map(([value]) => value);
assert.deepEqual(results().map(([, value]) => value), baseline);

for (const [method, counts, legend] of [
  ['under', /正常品 16 筆、瑕疵品 8 筆/, /× 移除/],
  ['over', /正常品 48 筆、瑕疵品 32 筆/, /○ 複製/],
  ['smote', /正常品 48 筆、瑕疵品 32 筆/, /◇ SMOTE 合成點/],
  ['weight', /正常品 48 筆、瑕疵品 8 筆/, /目前邊界/],
  ['threshold', /正常品 48 筆、瑕疵品 8 筆/, /目前邊界/]
]) {
  assert.match(html, new RegExp(`<option value="${method}">`));
  select(method);
  assert.equal(element('balance-parameter').hidden, false);
  assert.match(status(), counts);
  assert.match(element('balance-legend').innerHTML, legend);
  assert.deepEqual(results().map(([value]) => value), baseline);
  assert.notDeepEqual(results().map(([, value]) => value), baseline);
}

slide(50);
assert.deepEqual(results().map(([, value]) => value), baseline);
slide(95);
const highThreshold = results();
slide(5);
const lowThreshold = results();
assert.ok(Number(lowThreshold[4][1]) < Number(highThreshold[4][1])); // Missed positives
assert.ok(Number(lowThreshold[5][1]) > Number(highThreshold[5][1])); // False positives

select('smote');
slide(8);
assert.match(status(), /目前沒有合成點/);
assert.deepEqual(results().map(([, value]) => value), baseline);

select('weight');
slide(1);
assert.deepEqual(results().map(([, value]) => value), baseline);

const prevalence = element('balance-prevalence');
assert.match(element('balance-majority-baseline').textContent, /正常品、24 筆瑕疵品.*85\.7%.*0%/);
prevalence.value = '2';
prevalence.handlers.input();
assert.equal(element('balance-prevalence-display').textContent, '1.2%');
assert.match(element('balance-majority-baseline').textContent, /166 筆正常品、2 筆瑕疵品.*98\.8%.*0%/);
assert.match(status(), /正常品 48 筆、瑕疵品 8 筆/);
assert.deepEqual(results().map(([reference]) => reference), results().map(([, current]) => current));
for (const column of [0, 1]) {
  const [, , , , fn, fp, tp, tn] = results().map(result => Number(result[column]));
  assert.equal(fn + tp, 2);
  assert.equal(fp + tn, 166);
}

console.log('All five imbalance methods, the adjustable validation mix, and the majority-class baseline passed');
