const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'aimap', 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'aimap', 'script.js'), 'utf8');
const footerScript = fs.readFileSync(path.join(root, 'lesson-assets', 'topic-footer.js'), 'utf8');
let printCalls = 0;
let scrolledStage;
const elements = {
  'print-button': { addEventListener(_event, handler) { this.click = handler; } }
};
const route = {
  innerHTML: ''
};
elements['route-list'] = route;
const document = {
  getElementById(id) {
    if (id.startsWith('stage-')) return { scrollIntoView() { scrolledStage = id; } };
    return elements[id];
  }
};

function renderMap(search = '') {
  scrolledStage = undefined;
  vm.runInNewContext(script, {
    document, URLSearchParams,
    window: { location: { search }, print() { printCalls++; } }
  });
}

renderMap();

const stageCount = (route.innerHTML.match(/<article class="stage/g) || []).length;
const pendingCount = (route.innerHTML.match(/class="pending-topic"/g) || []).length;
const links = [...route.innerHTML.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
assert.equal(stageCount, 15);
assert.equal(links.length, 48);
assert.equal(pendingCount, 0);
assert.match(route.innerHTML.split('</article>')[0], /href="\.\.\/model\/index\.html">什麼是模型/);
assert.ok(!html.includes('id="supplement"'));
assert.ok(!html.includes('id="method"'));
assert.ok(!html.includes('completed-count'));
assert.ok(!route.innerHTML.includes('stage-check'));
const stages = [...route.innerHTML.matchAll(/<article[^>]*id="(stage-\d+)"[^>]*>([\s\S]*?)<\/article>/g)];
const order = links.map(link => link.split('/')[1]);
const labels = [...route.innerHTML.matchAll(/<a href="[^"]+">([^<]+) ↗<\/a>/g)].map(match => match[1]);
for (const [, stageId, content] of stages) {
  for (const [, link] of content.matchAll(/href="([^"]+)"/g)) {
    const lessonPath = path.join(root, 'aimap', link);
    const lessonHtml = fs.readFileSync(lessonPath, 'utf8');
    assert.match(lessonHtml, /href="\.\.\/lesson-assets\/topic-header\.css"/, link);
    assert.match(lessonHtml, /<header class="topic-hero">\s*<span class="topic-hero__eyebrow" lang="en">Interactive lesson \/ [^<]+<\/span>\s*<h1>[\s\S]+?<\/h1>\s*<p class="topic-hero__lead">[\s\S]+?<\/p>/, link);
    assert.match(lessonHtml, /<topic-footer><\/topic-footer>/, link);
    assert.match(lessonHtml, /src="\.\.\/lesson-assets\/topic-footer\.js" defer/, link);
    const videoLinks = lessonHtml.match(/href="https:\/\/www\.youtube\.com\/watch\?v=[\w-]+"/g) ?? [];
    if (videoLinks.length) {
      const block = lessonHtml.match(/<topic-videos\b[^>]*>([\s\S]*?)<\/topic-videos>/)?.[1];
      assert.ok(block, link);
      assert.match(lessonHtml, /src="\.\.\/lesson-assets\/topic-videos\.js" defer/, link);
      assert.doesNotMatch(lessonHtml, /<iframe\b[^>]+youtube(?:-nocookie)?\.com\/embed\//, link);
      assert.deepEqual([...block.matchAll(/(href="https:\/\/www\.youtube\.com\/watch\?v=[\w-]+") target="_blank" rel="noopener noreferrer"/g)].map(match => match[1]), videoLinks, link);
    }
    const anchors = [{}, {}];
    let footerHtml;
    vm.runInNewContext(footerScript, {
      URL,
      window: { location: { href: new URL(link, 'https://example.com/ML/aimap/index.html').href } },
      HTMLElement: class {
        attachShadow() { return (this.shadowRoot = { set innerHTML(value) { footerHtml = value; }, querySelectorAll: () => anchors }); }
      },
      customElements: { define(name, Footer) {
        assert.equal(name, 'topic-footer');
        new Footer().connectedCallback();
      } }
    });
    assert.equal(anchors[1].href, 'https://example.com/ML/index.html#course-index');
    const position = order.indexOf(link.split('/')[1]);
    for (const [rel, neighbour] of [['prev', position - 1], ['next', position + 1]]) {
      const sequenceLink = footerHtml.match(new RegExp(`<a rel="${rel}" href="([^"]+)"><small>[^<]+</small>([^<]+)</a>`));
      assert.equal(sequenceLink?.[1], links[neighbour], `${link}: ${rel}`);
      assert.equal(sequenceLink?.[2], labels[neighbour], `${link}: ${rel} title`);
    }
    const mapUrl = new URL(anchors[0].href);
    assert.equal(mapUrl.pathname, '/ML/aimap/index.html');
    renderMap(mapUrl.search);
    assert.equal(scrolledStage, stageId, link);
  }
}

elements['print-button'].click();
assert.equal(printCalls, 1);
console.log(`AI map: ${stageCount} stages, ${links.length} lesson links with shared return navigation`);
