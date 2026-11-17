const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const topics = JSON.parse(fs.readFileSync(path.join(root, 'lesson-assets', 'roadmap-topics.json'), 'utf8'));
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const legacyControls = {
  Imbalance: `<div class="control"><label for="prevalence">正樣本比例 (%)<output id="prevalenceValue">20</output></label><input id="prevalence" type="range" min="1" max="50" value="20"></div>
<div class="control"><label for="threshold">分類閾值 (%)<output id="thresholdValue">50</output></label><input id="threshold" type="range" min="10" max="90" value="50"></div>`,
  Fairness: `<div class="control"><label for="groupB">B 組樣本比例 (%)<output id="groupBValue">30</output></label><input id="groupB" type="range" min="10" max="80" value="30"></div>
<div class="control"><label for="shift">B 組分數偏移 (%)<output id="shiftValue">-15</output></label><input id="shift" type="range" min="-30" max="20" value="-15"></div>
<div class="control"><label for="fairThreshold">分類閾值 (%)<output id="fairThresholdValue">50</output></label><input id="fairThreshold" type="range" min="10" max="90" value="50"></div>`
};

function render(topic) {
  const legacy = topic.mode === 'legacy';
  const title = escape(topic.title), lead = escape(topic.lead);
  const concepts = topic.concepts.map(line => `<li>${escape(line)}</li>`).join('');
  const controls = legacy ? legacyControls[topic.id] : '<p class="note">正在載入互動控制…</p>';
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
</head>
<body ${bodyAttr}>
  <div class="shell">
    <nav class="topline" aria-label="教材導覽"><a class="home" href="../aimap/index.html">← 回 AI 學習地圖</a><a href="../index.html">課程首頁 ↗</a></nav>
    <header class="hero"><span class="eyebrow">AI Learning Map / Interactive Lesson</span><h1>${title}</h1><p class="lead">${lead}</p></header>
    <main>
      <div class="layout">
        <section class="card stage" aria-labelledby="stageTitle"><h2 id="stageTitle">互動實驗</h2><div id="stage" aria-live="polite"><p class="note">正在載入實驗…</p></div><div id="insight" class="callout" role="status" aria-live="polite"></div></section>
        <aside class="card"><h2>動手試一試</h2><div class="controls" id="controls">${controls}</div></aside>
      </div>
      <div class="lesson"><section class="card"><h2>核心概念</h2><ul>${concepts}</ul></section><section class="card"><h2>課堂任務與提醒</h2><p><strong>試試看：</strong>${escape(topic.task)}</p><p class="note"><strong>閱讀結果前：</strong>${escape(topic.caution)}</p></section></div>
    </main>
    <footer class="footer">楠梓高中 AI LAB · 教學示範以理解原理為目標，請依頁面說明解讀結果。</footer>
  </div>
  ${config}
  <script src="${script}" defer></script>
</body>
</html>
`;
}

if (topics.length !== 20 || new Set(topics.map(topic => topic.id)).size !== 20) throw new Error('Expected 20 unique topics');
for (const topic of topics) {
  const folder = path.join(root, topic.id);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, 'index.html'), render(topic), 'utf8');
}
console.log(`Generated ${topics.length} roadmap lesson pages`);
