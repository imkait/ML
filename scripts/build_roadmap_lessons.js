const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const topics = JSON.parse(fs.readFileSync(path.join(root, 'lesson-assets', 'roadmap-topics.json'), 'utf8'));
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const highlight = (value, keywords = {}) => escape(value).replace(/\*\*([^*]+)\*\*/g, (_, term) => (
  '<strong class="keyword term-' + escape(keywords[term] ?? 'detail') + '">' + term + '</strong>'
));
const legacyControls = {
  Fairness: `<div class="control"><label for="groupB">B 組樣本比例 (%)<output id="groupBValue">30</output></label><input id="groupB" type="range" min="10" max="80" value="30"></div>
<div class="control"><label for="shift">B 組分數偏移 (%)<output id="shiftValue">-15</output></label><input id="shift" type="range" min="-30" max="20" value="-15"></div>
<div class="control"><label for="fairThreshold">分類閾值 (%)<output id="fairThresholdValue">50</output></label><input id="fairThreshold" type="range" min="10" max="90" value="50"></div>`
};

function renderPipeline(phases) {
  let start = 1;
  const sections = phases.map((phase, index) => {
    const steps = phase.steps.map(step => `
            <li>
              <h4>${escape(step.title)}</h4>
              <p>${highlight(step.summary)}</p>
              <ul>
                ${step.details.map(detail => `<li>${highlight(detail)}</li>`).join('\n                ')}
              </ul>
            </li>`).join('');
    const section = `
        <section class="pipeline-phase term-${escape(phase.color)}">
          <h3>階段 ${index + 1}　${escape(phase.title)}</h3>
          <ol start="${start}">${steps}
          </ol>
        </section>`;
    start += phase.steps.length;
    return section;
  }).join('');
  return `      <section class="card pipeline-guide" aria-labelledby="pipelineGuideTitle">
        <h2 id="pipelineGuideTitle">AI 工作流程的四大階段與七個核心步驟</h2>${sections}
      </section>
`;
}

function renderDefinitionTable(table, format) {
  const headers = table.columns.map(({ name, role }) => {
    const caption = role ? `<small>${format(`**${role}**`)}</small>` : '';
    return `<th scope="col">${escape(name)}${caption}</th>`;
  }).join('');
  const rows = table.rows.map(([label, ...cells]) => (
    `<tr><th scope="row">${escape(label)}</th>${cells.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`
  )).join('\n              ');
  return `
        <div class="table-wrap">
          <table class="data-table">
            <caption>${escape(table.caption)}</caption>
            <thead><tr>${headers}</tr></thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>`;
}

function renderDefinitions(sections, format, keywords) {
  return sections.map(section => {
    const example = section.example ? `
        <div class="model-function">
          <h3>${escape(section.example.title)}</h3>
          <p>${format(section.example.rule)}</p>
          <p class="formula">${escape(section.example.formula)}</p>
          <p>${format(section.example.result)}</p>
        </div>` : '';
    const figure = section.figure ? `
        <figure class="model-figure">
          <img src="${escape(section.figure.src)}" width="${escape(section.figure.width)}" height="${escape(section.figure.height)}" alt="${escape(section.figure.alt)}">
          <figcaption>${format(section.figure.caption)}</figcaption>
        </figure>` : '';
    const table = section.table ? renderDefinitionTable(section.table, format) : '';
    const terms = section.terms.map(term => {
      const name = keywords?.[term.name] ? format(`**${term.name}**`) : escape(term.name);
      const label = term.url ? `<a href="${escape(term.url)}">${name}</a>` : name;
      return `          <div class="step"><dt>${label}</dt><dd>${format(term.definition)}</dd></div>`;
    }).join('\n');
    return `      <section class="card model-guide">
        <h2>${format(section.title)}</h2>
        <p>${format(section.intro)}</p>${example}${figure}${table}
        <dl class="steps">
${terms}
        </dl>${section.note ? `\n        <p class="model-guide__note">${format(section.note)}</p>` : ''}
      </section>
`;
  }).join('');
}

function renderVideos(videos) {
  const links = videos.map(({ youtubeId, title }) => (
    `        <a href="https://www.youtube.com/watch?v=${escape(youtubeId)}" target="_blank" rel="noopener noreferrer">${escape(title)}</a>`
  )).join('\n');
  return `      <topic-videos id="videoTitle">
${links}
      </topic-videos>
`;
}

function render(topic) {
  const legacy = topic.mode === 'legacy';
  const title = escape(topic.title.replace(/\*\*/g, '')), lead = escape(topic.lead.replace(/\*\*/g, ''));
  const englishTitle = escape(topic.englishTitle ?? topic.id);
  const format = topic.phases || topic.sections ? value => highlight(value, topic.keywords) : escape;
  const pipelineGuide = topic.phases ? renderPipeline(topic.phases) : '';
  const definitions = topic.sections ? renderDefinitions(topic.sections, format, topic.keywords) : '';
  const experiment = topic.extraExperiment;
  const experimentMarkup = experiment ? fs.readFileSync(path.join(root, topic.id, experiment.template), 'utf8') : '';
  const experimentStyle = experiment ? `  <link rel="stylesheet" href="${escape(experiment.stylesheet)}">\n` : '';
  const experimentScript = experiment ? `  <script src="${escape(experiment.script)}" defer></script>\n` : '';
  const videos = topic.videos?.length ? renderVideos(topic.videos) : '';
  const videoScript = videos ? '  <script src="../lesson-assets/topic-videos.js" defer></script>\n' : '';
  const concepts = topic.concepts.map(line => `<li>${format(line)}</li>`).join('');
  const controls = legacy ? legacyControls[topic.id] : '<p class="note">正在載入互動控制…</p>';
  const defaultExperiment = experiment?.replaceDefault ? '' : `      <div class="layout">
        <section class="card stage" aria-labelledby="stageTitle"><h2 id="stageTitle">互動實驗</h2><div id="stage" aria-live="polite"><p class="note">正在載入實驗…</p></div><div id="insight" class="callout" role="status" aria-live="polite"></div></section>
        <aside class="card"><h2>動手試一試</h2><div class="controls" id="controls">${controls}</div></aside>
      </div>
`;
  const configJson = JSON.stringify(topic).replace(/<\//g, '<\\/');
  const config = legacy ? '' : `<script id="lesson-config" type="application/json">${configJson}</script>`;
  const script = legacy ? '../lesson-assets/lessons.js' : '../lesson-assets/roadmap-lessons.js';
  const bodyAttr = legacy ? `data-lesson="${topic.id}"` : `data-topic="${topic.id}"`;
  return `<!doctype html>
<html lang="zh-TW">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${lead}">
  <title>${title}｜楠梓高中 AI 互動教學</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../lesson-assets/style.css">
  <link rel="stylesheet" href="../lesson-assets/roadmap-style.css">
${experimentStyle}  <link rel="stylesheet" href="../lesson-assets/topic-header.css">
</head>
<body ${bodyAttr}>
  <div class="shell">
    <header class="topic-hero">
      <span class="topic-hero__eyebrow" lang="en">Interactive lesson / ${englishTitle}</span>
      <h1>${format(topic.title)}</h1>
      <p class="topic-hero__lead">${format(topic.lead)}</p>
    </header>
    <main>
${pipelineGuide}${definitions}${experimentMarkup}${defaultExperiment}      <div class="lesson"><section class="card"><h2>核心概念</h2><ul>${concepts}</ul></section><section class="card"><h2>課堂任務與提醒</h2><p><strong>試試看：</strong>${format(topic.task)}</p><p class="note"><strong>閱讀結果前：</strong>${format(topic.caution)}</p></section></div>
${videos}    </main>
    <p class="lesson-note">教學示範以理解原理為目標，請依頁面說明解讀結果。</p>
    <topic-footer></topic-footer>
  </div>
  ${config}
  <script src="${script}" defer></script>
${experimentScript}${videoScript}  <script src="../lesson-assets/topic-footer.js" defer></script>
</body>
</html>
`;
}

if (new Set(topics.map(topic => topic.id)).size !== topics.length) throw new Error('Expected unique roadmap topics');
const topicId = process.argv[2];
const selected = topicId ? topics.filter(topic => topic.id === topicId) : topics;
if (!selected.length) throw new Error(`Unknown roadmap topic: ${topicId}`);
for (const topic of selected) {
  const folder = path.join(root, topic.id);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, 'index.html'), render(topic), 'utf8');
}
console.log(`Generated ${selected.length} roadmap lesson page(s)`);
