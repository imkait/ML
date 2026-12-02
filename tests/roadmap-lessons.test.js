const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const topics = JSON.parse(fs.readFileSync(path.join(root, 'lesson-assets', 'roadmap-topics.json'), 'utf8'));
const source = fs.readFileSync(path.join(root, 'lesson-assets', 'roadmap-lessons.js'), 'utf8');
const defaults = {
  question: '0', missing: 'keep', duplicate: 'keep',
  pred0: '2', pred1: '4', pred2: '6', filter: 'raw', claim: '0',
  epsilon: '20', rounds: '100', drift: '0', alert: '0.8'
};

function load(topic) {
  const file = path.join(root, topic.id, 'index.html');
  const html = fs.readFileSync(file, 'utf8');
  assert.match(html, /<topic-footer><\/topic-footer>/);
  for (const match of html.matchAll(/(?:href|src)="(\.\.\/[^"#]+)"/g)) {
    assert.ok(fs.existsSync(path.join(root, topic.id, match[1])), `${topic.id}: missing ${match[1]}`);
  }
  if (topic.mode === 'legacy') {
    assert.match(html, new RegExp(`data-lesson="${topic.id}"`));
    assert.match(html, /lesson-assets\/lessons\.js/);
    return;
  }
  const match = html.match(/<script id="lesson-config" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(match, `${topic.id}: missing lesson config`);
  const config = JSON.parse(match[1]);
  assert.equal(config.id, topic.id);
  const nodes = new Map();
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, {
      value: defaults[id] ?? '', checked: id === 'goal', textContent: '', innerHTML: '',
      handlers: {}, classList: { toggle() {} },
      addEventListener(event, callback) { this.handlers[event] = callback; }
    });
    return nodes.get(id);
  }
  node('lesson-config').textContent = match[1];
  const document = { getElementById: node };
  vm.runInNewContext(source, { document });
  assert.ok(node('stage').innerHTML.length > 80, `${topic.id}: empty interactive stage`);
  assert.ok(node('insight').innerHTML.length > 0, `${topic.id}: missing feedback`);
  assert.ok(node('controls').innerHTML.length > 40, `${topic.id}: missing controls`);

  const fire = (area, type, target = {}) => {
    const callback = node(area).handlers[type];
    assert.ok(callback, `${topic.id}: no ${type} handler on ${area}`);
    callback({ target });
  };
  switch (topic.mode) {
    case 'quiz':
    case 'claims':
      if (topic.id === 'model') {
        assert.ok(html.includes('常見模型與架構'));
        assert.ok(html.indexOf('常見開發框架與工具') < html.indexOf('id="stageTitle"'));
        for (const [index, term] of ['訓練', '推論', '模型架構', '開發框架'].entries()) {
          fire('controls', 'change', { id: 'question', value: String(index) });
          fire('stage', 'click', { closest: () => ({ dataset: { choice: String(index) } }) });
          assert.match(node('insight').innerHTML, /^答對了。/);
          assert.ok(node('insight').innerHTML.includes(`>${term}</strong>`));
        }
        break;
      }
      fire('stage', 'click', { closest: () => ({ dataset: { choice: '0' } }) });
      break;
    case 'sequence':
      if (topic.id === 'AIPipeline') {
        assert.ok(html.indexOf('id="pipelineGuideTitle"') < html.indexOf('id="stageTitle"'));
        assert.deepEqual([...html.matchAll(/<ol start="(\d+)">/g)].map(match => Number(match[1])), [1, 4, 6, 7]);
        const steps = topic.phases.flatMap(phase => phase.steps.map(step => step.title));
        assert.equal(steps.length, 7);
        const choose = step => fire('stage', 'click', { closest: () => ({ dataset: { step } }) });
        const progress = () => node('stage').innerHTML;
        assert.equal((progress().match(/data-step=/g) ?? []).length, 7);
        choose(steps[1]);
        assert.match(progress(), /已完成 0 \/ 7 步/);
        assert.ok(node('insight').innerHTML.includes(`<strong class="keyword term-data">${steps[0]}</strong>`));
        for (const [index, step] of steps.entries()) {
          assert.ok(html.includes(`<h4>${step}</h4>`));
          choose(step);
          assert.ok(progress().includes(`已完成 ${index + 1} / 7 步`));
        }
        assert.match(progress(), /流程完成/);
      }
      fire('controls', 'click', { id: 'reset' });
      if (topic.id === 'AIPipeline') assert.match(node('stage').innerHTML, /已完成 0 \/ 7 步/);
      break;
    case 'quality':
      node('missing').value = 'drop'; fire('controls', 'change');
      break;
    case 'regression':
      node('pred0').value = '8'; fire('controls', 'input');
      assert.match(node('stage').innerHTML, /12\.00/);
      break;
    case 'pixels':
      fire('stage', 'click', { closest: () => ({ dataset: { pixel: '0' } }) });
      break;
    case 'prompt':
      node('context').checked = true; fire('controls', 'change');
      assert.match(node('stage').innerHTML, /高中一年級/);
      break;
    case 'bandit':
      fire('controls', 'click', { id: 'simulate' });
      assert.match(node('stage').innerHTML, /平均獎勵/);
      break;
    case 'monitor':
      node('drift').value = '100'; fire('controls', 'input');
      assert.match(node('insight').innerHTML, /警示/);
      break;
    default: throw new Error(`Untested mode: ${topic.mode}`);
  }
  assert.ok(node('stage').innerHTML.length > 80, `${topic.id}: stage disappeared after interaction`);
}

assert.equal(topics.length, 20);
for (const topic of topics) load(topic);
console.log(`${topics.length} roadmap lesson pages and their primary interactions passed`);
