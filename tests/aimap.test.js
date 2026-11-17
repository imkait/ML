const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'aimap', 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'aimap', 'script.js'), 'utf8');
let printCalls = 0;
const elements = {
  'print-button': { addEventListener(_event, handler) { this.click = handler; } }
};
const route = {
  innerHTML: ''
};
elements['route-list'] = route;
const document = {
  getElementById(id) { return elements[id]; }
};

vm.runInNewContext(script, {
  document,
  window: { print() { printCalls++; } }
});

const stageCount = (route.innerHTML.match(/<article class="stage/g) || []).length;
const pendingCount = (route.innerHTML.match(/class="pending-topic"/g) || []).length;
const links = [...route.innerHTML.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
assert.equal(stageCount, 15);
assert.equal(links.length + pendingCount, 48);
assert.equal(links.length, 48);
assert.equal(pendingCount, 0);
assert.ok(!html.includes('id="supplement"'));
assert.ok(!html.includes('id="method"'));
assert.ok(!html.includes('completed-count'));
assert.ok(!route.innerHTML.includes('stage-check'));
for (const link of links) assert.ok(fs.existsSync(path.join(root, 'aimap', link)), `Missing lesson: ${link}`);

elements['print-button'].click();
assert.equal(printCalls, 1);
console.log('AI map: 15 stages, 48 working lesson links, no progress controls');
