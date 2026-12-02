(() => {
  const config = JSON.parse(document.getElementById('lesson-config').textContent);
  const controls = document.getElementById('controls');
  const stage = document.getElementById('stage');
  const insight = document.getElementById('insight');
  const pipelineSteps = config.phases?.flatMap(phase => phase.steps.map(step => ({ title: step.title, color: phase.color })));
  const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const keywords = {
    AIOverview: {
      '人工智慧（規則式）': 'ai', '機器學習': 'ml', '深度學習': 'dl', '生成式 AI': 'gen',
      '人工寫好': 'detail', '規則由人寫入': 'detail', '從資料學習': 'detail', '過去成績資料': 'detail',
      '多層神經網路': 'detail', '產生一張新圖片': 'detail', '產生新內容': 'detail'
    },
    TaskTypes: {
      '分類': 'classification', '回歸': 'regression', '分群': 'clustering', '生成': 'generation', '序列決策': 'decision',
      '垃圾郵件或正常郵件': 'detail', '用電量是多少度': 'detail', '未標記顧客資料': 'detail',
      '相似群組': 'detail', '新的短篇故事': 'detail', '每走一步': 'detail', '抵達出口': 'detail',
      '類別': 'detail', '連續數值': 'detail', '群組標籤': 'detail', '新產生的內容': 'detail', '行動': 'detail', '後續狀態與回報': 'detail'
    },
    AIPipeline: {
      ...Object.fromEntries((pipelineSteps ?? []).map(step => [step.title, step.color])),
      '依評估結果回頭修正': 'detail'
    },
    model: {
      '訓練': 'detail', '推論': 'detail', '模型架構': 'detail', '開發框架': 'detail'
    },
    DataBasics: {
      ...config.keywords,
      'A01': 'detail', '重量': 'detail', '外觀有無缺陷': 'detail', '分級結果': 'detail', '特級': 'detail', '平價': 'detail',
      '一筆紀錄': 'detail', '輸入': 'detail', '類別': 'detail'
    },
    DataCollection: config.keywords,
    DataQuality: config.keywords
  }[config.id];
  const keywordPattern = keywords && new RegExp(Object.keys(keywords).join('|'), 'g');
  const formatText = keywordPattern
    ? value => esc(value).replace(keywordPattern, term => `<strong class="keyword term-${keywords[term]}">${term}</strong>`)
    : esc;
  const metric = (label, value) => `<div class="metric"><strong>${esc(value)}</strong><span>${formatText(label)}</span></div>`;
  const set = (html, message, warn = false) => { stage.innerHTML = html; insight.innerHTML = formatText(message); insight.classList.toggle('warn', warn); };
  const rate = (n, d) => d ? `${(100 * n / d).toFixed(1)}%` : '—';

  const quizBank = {
    AIOverview: { choices: ['人工智慧（規則式）', '機器學習', '深度學習', '生成式 AI'], questions: [
      ['系統依照人工寫好的「如果下雨就提醒帶傘」規則工作。', 0, '規則由人寫入，無須從資料訓練。'],
      ['系統根據過去成績資料，學出預測是否及格的規則。', 1, '從資料學習規則，是機器學習的核心特徵。'],
      ['模型使用多層神經網路辨識照片中的物體。', 2, '多層神經網路是深度學習的典型方法。'],
      ['模型根據一句提示產生一張新圖片。', 3, '重點在產生新內容；背後通常也使用深度學習。']
    ] },
    TaskTypes: { choices: ['分類', '回歸', '分群', '生成', '序列決策'], questions: [
      ['預測郵件是垃圾郵件或正常郵件。', 0, '輸出是兩個類別之一。'],
      ['預測明日用電量是多少度。', 1, '輸出是連續數值。'],
      ['在未標記顧客資料中找出相似群組。', 2, '沒有預先給定群組標籤。'],
      ['依照描述寫出新的短篇故事。', 3, '輸出是新產生的內容。'],
      ['機器人每走一步都根據位置選方向，目標是抵達出口。', 4, '目前行動會影響後續狀態與回報。']
    ] },
    model: { choices: ['訓練', '推論', '模型架構', '開發框架'], questions: [
      ['系統反覆讀取標記過的回收物照片，根據答錯的結果調整參數。', 0, '用已標記的資料調整模型參數，是訓練。'],
      ['同學上傳一張新照片，系統用已學到的規律判斷它是不是鋁罐。', 1, '用訓練好的模型處理新輸入，是推論。'],
      ['老師說這個系統用了卷積層來辨認照片中的邊緣與紋理。', 2, 'CNN 組織卷積等運算來處理影像，是一種模型架構。'],
      ['同學用 PyTorch 提供的工具，把卷積層組成可訓練的神經網路。', 3, 'PyTorch 提供建立和訓練模型的工具，是一種開發框架。']
    ] },
    DataBasics: { choices: ['樣本', '特徵', '標籤', '資料型態'], questions: [
      ['資料表中 A01 的整列蘋果紀錄代表什麼？', 0, '一列是一顆蘋果的一筆紀錄，也就是一個樣本。'],
      ['預測蘋果分級時，提供給模型的重量和外觀有無缺陷扮演什麼角色？', 1, '重量和外觀有無缺陷都用來當輸入，所以是特徵。'],
      ['分級結果欄中的「特級」或「平價」，對模型來說扮演什麼角色？', 2, '分級結果是這次要預測的答案，所以是標籤。'],
      ['分辨重量是數值、外觀有無缺陷是類別，這在辨認什麼？', 3, '這是在辨認資料型態。重量是數值，「有」和「無」是兩個類別。']
    ] },
    ClassificationVsClustering: { choices: ['分類', '分群'], questions: [
      ['已有標記為「貓／狗」的照片，學習判斷新照片。', 0, '有已知標籤，用它來預測新樣本。'],
      ['只有顧客的購物記錄，想探索是否有相似的顧客群。', 1, '沒有現成的群組標籤。'],
      ['已有標記為「會／不會流失」的顧客記錄，預測新顧客。', 0, '有標籤且目標是預測類別。']
    ] },
    RLBasics: { choices: ['智能體', '環境', '狀態', '行動', '獎勵'], questions: [
      ['在網格中選擇移動方向的程式是什麼？', 0, '做決策的主體是智能體。'],
      ['網格、牆壁和終點整體是什麼？', 1, '這些構成智能體互動的環境。'],
      ['智能體目前在第 3 列、第 2 行，這個位置是什麼？', 2, '位置是狀態的一部分。'],
      ['智能體選擇「向右走」，這是什麼？', 3, '這是智能體採取的行動。'],
      ['到達終點得到 +10 分，這個分數是什麼？', 4, '分數是環境回傳的獎勵。']
    ] },
    ModelSelection: { choices: ['分類模型', '回歸模型', '分群模型', '生成模型'], questions: [
      ['已有過去借閱紀錄與「是否逾期」標籤，預測新讀者會不會逾期。', 0, '目標是預測類別；可先試決策樹或邏輯回歸，並看分類指標。'],
      ['根據面積與位置預測房價金額。', 1, '目標是連續數值；可先試線性回歸並看 MAE。'],
      ['沒有類別標籤，想找相似閱讀習慣的學生群。', 2, '目標是探索群組；可先試 K-Means 並檢視群組是否有意義。'],
      ['根據大綱寫出新的活動邀請文案。', 3, '目標是產生文字；須檢查內容是否符合需求及事實。']
    ] },
    PrivacyCopyrightFairness: { choices: ['隱私', '著作權', '公平性'], questions: [
      ['把含姓名與聯絡方式的學生資料直接貼進公開服務。', 0, '主要風險是個人資料被不當揭露。'],
      ['把未確認授權的圖片收集成公開訓練素材。', 1, '需先確認素材的權利與使用範圍。'],
      ['模型對不同群組的漏判率差距很大。', 2, '需要檢視分組錯誤率與資料代表性。']
    ] }
  };

  const sequenceBank = {
    DataCollection: ['確認目的與資料來源', '檢查權限與樣本涵蓋', '制定清楚的標註規則', '抽樣複核標註分歧', '分割資料並記錄版本'],
    ProjectEthics: ['界定問題與受影響對象', '訂出成功標準與錯誤成本', '檢查資料必要性與使用權限', '辨認偏差與可能傷害', '決定評估與回饋方式']
  };

  function initQuiz() {
    const bank = quizBank[config.id];
    let question = 0, selected = null;
    controls.innerHTML = `<div class="control"><label for="question">選擇情境</label><select id="question">${bank.questions.map((_, i) => `<option value="${i}">情境 ${i + 1}</option>`).join('')}</select></div><p class="hint">閱讀情境後，在左側選擇答案。</p>`;
    function render() {
      const [prompt, answer, reason] = bank.questions[question];
      const buttons = bank.choices.map((choice, i) => `<button type="button" class="quiz-option${selected === i ? ' selected' : ''}" data-choice="${i}">${formatText(choice)}</button>`).join('');
      set(`<p class="note">情境 ${question + 1} / ${bank.questions.length}</p><p class="scenario">${formatText(prompt)}</p><div class="quiz-options">${buttons}</div>`, selected === null ? '先做判斷，再對照概念。' : selected === answer ? `答對了。${reason}` : `再想想。${reason}`, selected !== null && selected !== answer);
    }
    controls.addEventListener('change', event => { if (event.target.id === 'question') { question = +event.target.value; selected = null; render(); } });
    stage.addEventListener('click', event => { const button = event.target.closest('[data-choice]'); if (button) { selected = +button.dataset.choice; render(); } });
    render();
  }

  function initSequence() {
    const steps = pipelineSteps?.map(step => step.title) ?? sequenceBank[config.id];
    const shuffled = [steps[2], ...steps.slice(5).reverse(), steps[0], steps[4], steps[1], steps[3]];
    let selected = [], message = '從第一步開始點選。';
    controls.innerHTML = '<button class="button" id="reset" type="button">重新排列</button><p class="hint">每次選出下一個合理步驟。</p>';
    function render() {
      const remaining = shuffled.filter(step => !selected.includes(step));
      set(`<p class="note">已完成 ${selected.length} / ${steps.length} 步</p><div class="sequence-list">${selected.map((step, i) => `<div class="sequence-done"><b>${i + 1}</b>${formatText(step)}</div>`).join('')}</div>${remaining.length ? `<h3>下一步是？</h3><div class="quiz-options">${remaining.map(step => `<button type="button" class="quiz-option" data-step="${esc(step)}">${formatText(step)}</button>`).join('')}</div>` : '<p class="finish-note">流程完成！請解釋每一步為何放在這裡。</p>'}`, message);
    }
    stage.addEventListener('click', event => {
      const button = event.target.closest('[data-step]');
      if (!button) return;
      if (button.dataset.step === steps[selected.length]) { selected.push(button.dataset.step); message = selected.length === steps.length ? '順序完成。真實專案仍會依評估結果回頭修正。' : '正確，繼續找下一步。'; }
      else message = `這一步還太早；先考慮「${steps[selected.length]}」。`;
      render();
    });
    controls.addEventListener('click', event => { if (event.target.id === 'reset') { selected = []; message = '已重設，從第一步開始。'; render(); } });
    render();
  }

  function initQuality() {
    const rows = [
      { id: '01', group: 'A', hours: 2 }, { id: '02', group: 'A', hours: 4 },
      { id: '03', group: 'A', hours: 5 }, { id: '04', group: 'A', hours: 5 },
      { id: '05', group: 'A', hours: 6 }, { id: '06', group: 'B', hours: 3 },
      { id: '07', group: 'B', hours: null }, { id: '04', group: 'A', hours: 5, duplicate: true }
    ];
    controls.innerHTML = `<div class="control"><label for="missing">${formatText('缺失值處理')}</label><select id="missing"><option value="keep">保留缺失</option><option value="drop">刪除該列</option><option value="impute">以已知平均值補入</option></select></div><div class="control"><label for="duplicate">${formatText('重複列處理')}</label><select id="duplicate"><option value="keep">保留重複列</option><option value="drop">去除重複列</option></select></div>`;
    const missingFeedback = {
      keep: '保留缺失時，缺失紀錄仍計入群組比例，平均時數只使用有填時數的紀錄。',
      drop: '刪除該列會減少筆數，也可能改變 B 組比例。',
      impute: '以已知平均值補入會保留筆數。補入的值都相同，表中的數值會看起來更集中。'
    };
    function render() {
      const missing = document.getElementById('missing').value, duplicate = document.getElementById('duplicate').value;
      const known = rows.filter(row => row.hours !== null && !(duplicate === 'drop' && row.duplicate));
      const imputed = known.reduce((sum, row) => sum + row.hours, 0) / known.length;
      const visible = rows.filter(row => !(duplicate === 'drop' && row.duplicate) && !(missing === 'drop' && row.hours === null));
      const values = visible.map(row => row.hours === null && missing === 'impute' ? imputed : row.hours).filter(value => value !== null);
      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      const missingCell = missing === 'impute' ? `${imputed.toFixed(1)}（${formatText('補值')}）` : formatText('缺失');
      const table = visible.map(row => `<tr><td>${row.id}</td><td>${row.group}</td><td>${row.hours ?? missingCell}</td></tr>`).join('');
      const duplicateFeedback = duplicate === 'drop'
        ? '去除重複列可避免同一筆紀錄重複計入統計。'
        : '保留重複列時，重複匯入的紀錄仍會計入統計。';
      set(`<div class="results">${metric('保留筆數', visible.length)}${metric('平均時數', mean.toFixed(2))}${metric('B 組比例', rate(visible.filter(row => row.group === 'B').length, visible.length))}</div><div class="table-wrap"><table class="data-table"><thead><tr><th>編號</th><th>群組</th><th>每週學習時數</th></tr></thead><tbody>${table}</tbody></table></div>`, `${missingFeedback[missing]}${duplicateFeedback}`);
    }
    controls.addEventListener('change', render);
    render();
  }

  function initRegression() {
    const actual = [2, 4, 6];
    controls.innerHTML = actual.map((_, i) => `<div class="control"><label for="pred${i}">第 ${i + 1} 筆預測 <output id="pred${i}Value">${actual[i]}</output></label><input id="pred${i}" type="range" min="0" max="10" value="${actual[i]}" step="0.5"></div>`).join('');
    function render() {
      const predicted = actual.map((_, i) => +document.getElementById(`pred${i}`).value);
      predicted.forEach((value, i) => { document.getElementById(`pred${i}Value`).textContent = value; });
      const errors = actual.map((y, i) => Math.abs(y - predicted[i]));
      const mae = errors.reduce((a, b) => a + b, 0) / errors.length;
      const mse = errors.reduce((a, b) => a + b * b, 0) / errors.length;
      set(`<div class="results">${metric('MAE', mae.toFixed(2))}${metric('MSE', mse.toFixed(2))}</div><div class="table-wrap"><table class="data-table"><thead><tr><th>樣本</th><th>真值</th><th>預測</th><th>絕對誤差</th><th>平方誤差</th></tr></thead><tbody>${actual.map((y, i) => `<tr><td>${i + 1}</td><td>${y}</td><td>${predicted[i]}</td><td>${errors[i].toFixed(1)}</td><td>${(errors[i] ** 2).toFixed(1)}</td></tr>`).join('')}</tbody></table></div>`, `MAE = (${errors.map(x => x.toFixed(1)).join(' + ')}) ÷ 3。MSE 先將每筆誤差平方，因此對較大的誤差更敏感。`);
    }
    controls.addEventListener('input', render);
    render();
  }

  function initPixels() {
    let grid = [0,0,1,0,0, 0,0,1,0,0, 1,1,1,1,1, 0,0,1,0,0, 0,0,1,0,0];
    controls.innerHTML = '<div class="control"><label for="filter">觀察方式</label><select id="filter"><option value="raw">原始像素</option><option value="blur">鄰近平均（模糊）</option><option value="edge">左右差異（邊緣）</option></select></div><div class="buttons"><button class="button" type="button" id="clear">清空</button><button class="button" type="button" id="cross">載入十字</button></div>';
    function valueAt(x, y) { return x < 0 || x > 4 || y < 0 || y > 4 ? 0 : grid[y * 5 + x]; }
    function output(x, y, mode) {
      if (mode === 'raw') return valueAt(x, y);
      if (mode === 'blur') { let sum = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += valueAt(x + dx, y + dy); return sum / 9; }
      return Math.abs(valueAt(x + 1, y) - valueAt(x - 1, y));
    }
    function render() {
      const mode = document.getElementById('filter').value;
      const input = grid.map((value, i) => `<button type="button" class="pixel ${value ? 'on' : ''}" data-pixel="${i}" aria-label="第 ${Math.floor(i / 5) + 1} 列第 ${i % 5 + 1} 行，${value ? '亮' : '暗'}"></button>`).join('');
      const processed = Array.from({ length: 25 }, (_, i) => { const value = output(i % 5, Math.floor(i / 5), mode); return `<div class="pixel-result" style="background:rgba(93,224,195,${Math.max(.08, value).toFixed(2)})">${value.toFixed(1)}</div>`; }).join('');
      set(`<p class="note">點左側格子畫圖，再切換觀察方式。</p><div class="pixel-layout"><div><h3>輸入像素</h3><div class="pixel-grid">${input}</div></div><div><h3>處理結果</h3><div class="pixel-grid">${processed}</div></div></div><div class="results">${metric('亮起的像素', grid.reduce((a, b) => a + b, 0))}${metric('像素總數', 25)}</div>`, mode === 'blur' ? '模糊把鄰近 3×3 像素取平均；邊界以 0 補齊。' : mode === 'edge' ? '左右差異大的位置被凸顯，可作為一種簡化的邊緣特徵。' : '每個格子是一個像素；此例用 0（暗）與 1（亮）表示。');
    }
    stage.addEventListener('click', event => { const button = event.target.closest('[data-pixel]'); if (button) { const i = +button.dataset.pixel; grid[i] = 1 - grid[i]; render(); } });
    controls.addEventListener('change', render);
    controls.addEventListener('click', event => { if (event.target.id === 'clear') grid = Array(25).fill(0); else if (event.target.id === 'cross') grid = [0,0,1,0,0,0,0,1,0,0,1,1,1,1,1,0,0,1,0,0,0,0,1,0,0]; else return; render(); });
    render();
  }

  function initPrompt() {
    const options = [
      ['goal', '明確任務', '請設計一份 45 分鐘的 AI 入門活動。'],
      ['context', '背景資料', '學生是高中一年級，尚未學過機器學習。'],
      ['audience', '對象限制', '使用生活例子，不預設程式能力。'],
      ['format', '輸出格式', '請以時間、活動、學習目標三欄表格呈現。'],
      ['verify', '查證要求', '若使用事實數字，請標明來源及需要再次核對之處。']
    ];
    controls.innerHTML = options.map(([id, label]) => `<label class="toggle-row"><input type="checkbox" id="${id}" ${id === 'goal' ? 'checked' : ''}><span>${label}</span></label>`).join('');
    function render() {
      const chosen = options.filter(([id]) => document.getElementById(id).checked);
      const prompt = chosen.map(([, , text]) => text).join('\n');
      set(`<div class="results">${metric('已加入要素', `${chosen.length} / ${options.length}`)}</div><h3>組合後的提示語</h3><pre class="prompt-box">${esc(prompt || '請先選擇提示語要素。')}</pre><div class="check-list"><strong>收到回答後，請查核：</strong><ul><li>是否符合任務與對象？</li><li>引用的事實與數字能否找到原始來源？</li><li>是否遺漏限制或需要修改？</li></ul></div>`, chosen.some(([id]) => id === 'verify') ? '提示語已要求標記查證處，但模型提供的來源仍要親自開啟核對。' : '提示語愈完整，回答通常愈符合需求；任何事實主張仍須查證。');
    }
    controls.addEventListener('change', render);
    render();
  }

  function initClaims() {
    const cases = [
      ['活動公告寫著「週三 15:00 在圖書館舉行」。回答說「活動在週三 15:00」。', '公告原文：週三 15:00，地點圖書館。', 0],
      ['回答說「活動在週四 15:00」。', '公告原文：週三 15:00，地點圖書館。', 1],
      ['回答說「活動提供免費餐點」。', '公告只列出日期、時間與地點，沒有餐點資訊。', 2]
    ];
    const labels = ['證據支持', '證據反駁', '資訊不足'];
    let current = 0, selected = null;
    controls.innerHTML = `<div class="control"><label for="claim">選擇說法</label><select id="claim">${cases.map((_, i) => `<option value="${i}">說法 ${i + 1}</option>`).join('')}</select></div>`;
    function render() {
      const [claim, evidence, answer] = cases[current];
      set(`<p class="note">教學用虛構公告</p><div class="claim-card"><small>模型的說法</small><p>${esc(claim)}</p></div><div class="claim-card evidence"><small>可取得的證據</small><p>${esc(evidence)}</p></div><div class="quiz-options">${labels.map((label, i) => `<button type="button" class="quiz-option${selected === i ? ' selected' : ''}" data-choice="${i}">${label}</button>`).join('')}</div>`, selected === null ? '先對照證據，再判斷說法。' : selected === answer ? '判斷正確。請練習說出證據中的關鍵句。' : `再檢查一次：目前證據對此說法是「${labels[answer]}」。`, selected !== null && selected !== answer);
    }
    controls.addEventListener('change', event => { current = +event.target.value; selected = null; render(); });
    stage.addEventListener('click', event => { const button = event.target.closest('[data-choice]'); if (button) { selected = +button.dataset.choice; render(); } });
    render();
  }

  function initBandit() {
    let result = null;
    controls.innerHTML = '<div class="control"><label for="epsilon">探索率 <output id="epsilonValue">20%</output></label><input id="epsilon" type="range" min="0" max="100" value="20" step="5"></div><div class="control"><label for="rounds">回合數</label><select id="rounds"><option value="30">30</option><option value="100" selected>100</option><option value="300">300</option></select></div><button class="button primary" type="button" id="simulate">執行模擬</button>';
    function simulate() {
      const epsilon = +document.getElementById('epsilon').value / 100, rounds = +document.getElementById('rounds').value;
      let seed = 1487; const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
      const counts = [0, 0], rewards = [0, 0]; let total = 0;
      for (let i = 0; i < rounds; i++) {
        const explore = random() < epsilon;
        const choice = explore ? Math.floor(random() * 2) : (counts[0] && counts[1] ? (rewards[1] / counts[1] > rewards[0] / counts[0] ? 1 : 0) : Math.floor(random() * 2));
        const won = random() < [0.35, 0.65][choice] ? 1 : 0;
        counts[choice]++; rewards[choice] += won; total += won;
      }
      result = { counts, rewards, total, rounds, epsilon };
      render();
    }
    function render() {
      document.getElementById('epsilonValue').textContent = document.getElementById('epsilon').value + '%';
      if (!result) { set('<p class="note">兩個選項的真實得分機率分別為 35% 與 65%，但智能體一開始不知道。</p><p class="scenario">調整探索率，按「執行模擬」觀察結果。</p>', '固定亂數種子讓不同探索率的實驗較容易比較。'); return; }
      const { counts, rewards, total, rounds, epsilon } = result;
      set(`<div class="results">${metric('平均獎勵', rate(total, rounds))}${metric('選 A 次數', counts[0])}${metric('選 B 次數', counts[1])}</div><div class="bars"><div class="score-row"><span>A（真實 35%）</span><div class="score-track"><i style="width:${counts[0] / rounds * 100}%"></i></div><em>${rate(rewards[0], counts[0])}</em></div><div class="score-row"><span>B（真實 65%）</span><div class="score-track"><i style="width:${counts[1] / rounds * 100}%"></i></div><em>${rate(rewards[1], counts[1])}</em></div></div><p class="note">長條是選擇比例；右側是觀察到的得分率。</p>`, `探索率 ${Math.round(epsilon * 100)}%，共 ${rounds} 回合。有限回合的結果可能受抽樣影響，不能只憑一次模擬判定最佳設定。`);
    }
    controls.addEventListener('input', () => { result = null; render(); });
    controls.addEventListener('change', () => { result = null; render(); });
    controls.addEventListener('click', event => { if (event.target.id === 'simulate') simulate(); });
    render();
  }

  function initMonitor() {
    controls.innerHTML = '<div class="control"><label for="drift">資料分布變化 <output id="driftValue">0%</output></label><input id="drift" type="range" min="0" max="100" value="0" step="5"></div><div class="control"><label for="alert">警示門檻</label><select id="alert"><option value="0.8">準確率低於 80%</option><option value="0.75">準確率低於 75%</option><option value="0.7">準確率低於 70%</option></select></div>';
    function render() {
      const drift = +document.getElementById('drift').value / 100;
      const threshold = +document.getElementById('alert').value;
      const accuracy = .88 - .30 * drift, groupB = .84 - .42 * drift;
      const alerted = accuracy < threshold;
      document.getElementById('driftValue').textContent = `${Math.round(drift * 100)}%`;
      set(`<div class="results">${metric('上線前測試', '88.0%')}${metric('目前整體（示意）', rate(accuracy, 1))}${metric('B 組（示意）', rate(groupB, 1))}</div><div class="bars"><div class="score-row"><span>整體準確率</span><div class="score-track"><i style="width:${accuracy * 100}%"></i><b style="left:${threshold * 100}%"></b></div><em>${rate(accuracy, 1)}</em></div><div class="score-row"><span>B 組準確率</span><div class="score-track"><i style="width:${groupB * 100}%"></i><b style="left:${threshold * 100}%"></b></div><em>${rate(groupB, 1)}</em></div></div><p class="note">直線是整體指標的警示門檻；分組差異仍須另行檢查。</p>`, alerted ? '整體指標已低於警示門檻：應先確認新資料品質及標籤，再評估是否重新訓練。' : '整體指標尚未觸發警示，但分組表現可能先下降，不能只看單一總分。', alerted);
    }
    controls.addEventListener('input', render);
    controls.addEventListener('change', render);
    render();
  }

  const initializers = { quiz: initQuiz, sequence: initSequence, quality: initQuality, regression: initRegression, pixels: initPixels, prompt: initPrompt, claims: initClaims, bandit: initBandit, monitor: initMonitor };
  if (!initializers[config.mode]) throw new Error(`Unknown lesson mode: ${config.mode}`);
  initializers[config.mode]();
})();
