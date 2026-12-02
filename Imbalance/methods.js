(() => {
  // The legacy lesson script provides the seeded RNG and the classification metrics.
  const method = $('balance-method');
  const parameter = $('balance-parameter');
  const slider = $('balance-value');
  const prevalence = $('balance-prevalence');
  const canvas = $('balance-plot');
  const ctx = canvas.getContext('2d');

  function samples(majority, minority, seed) {
    const random = rng(seed);
    const noise = () => (random() + random() + random() - 1.5) * 1.5;
    return Array.from({ length: majority + minority }, (_, index) => {
      const label = Number(index >= majority);
      return { label, x: noise() + (label ? .64 : -.64), y: noise() + (label ? .46 : -.46) };
    });
  }

  const training = samples(48, 8, 42);
  const validationPool = [...samples(144, 24, 913), ...samples(24, 60, 914)];
  const validationNormal = validationPool.filter(row => !row.label);
  const validationDefective = validationPool.filter(row => row.label);
  const validationSize = 168;
  const majority = training.filter(row => !row.label);
  const minority = training.filter(row => row.label);
  const settings = {
    under: { label: '保留的正常品筆數', min: minority.length, max: majority.length, initial: 16, unit: ' 筆' },
    over: { label: '重採樣後的瑕疵品筆數', min: minority.length, max: majority.length, initial: 32, unit: ' 筆' },
    smote: { label: '重採樣後的瑕疵品筆數', min: minority.length, max: majority.length, initial: 32, unit: ' 筆' },
    weight: { label: '瑕疵品的訓練權重', min: 1, max: 10, initial: 6, unit: ' 倍' },
    threshold: { label: '判為瑕疵品的分數門檻', min: 5, max: 95, initial: 30, unit: '%' }
  };
  const notes = {
    baseline: '對照組使用原始訓練資料，兩類權重皆為 1，分類門檻為 50%。',
    under: '叉號是被拿掉的正常品。使用保留的資料重新訓練。',
    over: '環圈標記被複製的瑕疵品。複製品與原樣本完全重疊。',
    smote: '菱形是合成的瑕疵品。圖中短線連接最後一個合成點所用的兩筆原始樣本。',
    weight: '樣本位置和筆數不變。提高瑕疵品的權重，會加重這一類的訓練誤差。',
    threshold: '沿用原始模型的分數和訓練資料。移動門檻只改變哪些樣本被判為瑕疵品。'
  };

  const randomOrder = rng(17);
  const shuffledMajority = [...majority];
  for (let index = shuffledMajority.length - 1; index > 0; index--) {
    const other = Math.floor(randomOrder() * (index + 1));
    [shuffledMajority[index], shuffledMajority[other]] = [shuffledMajority[other], shuffledMajority[index]];
  }

  const distance = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const neighbors = minority.map(point => minority.filter(other => other !== point)
    .sort((a, b) => distance(point, a) - distance(point, b)).slice(0, 5));

  function sampling(kind, target) {
    if (kind === 'under') return [...shuffledMajority.slice(0, target), ...minority];
    if (kind !== 'over' && kind !== 'smote') return training;

    const random = rng(79);
    const added = Array.from({ length: target - minority.length }, () => {
      const index = Math.floor(random() * minority.length);
      const first = minority[index];
      if (kind === 'over') return first;
      const nearby = neighbors[index];
      const second = nearby[Math.floor(random() * nearby.length)];
      const factor = random();
      return {
        label: 1,
        x: first.x + (second.x - first.x) * factor,
        y: first.y + (second.y - first.y) * factor,
        parents: [first, second]
      };
    });
    return [...training, ...added];
  }

  const score = (row, [x, y, bias]) => 1 / (1 + Math.exp(-(x * row.x + y * row.y + bias)));

  function train(rows, positiveWeight) {
    const model = [0, 0, 0];
    const totalWeight = rows.reduce((sum, row) => sum + (row.label ? positiveWeight : 1), 0);
    const step = .35 / totalWeight;
    for (let iteration = 0; iteration < 300; iteration++) {
      let x = 0, y = 0, bias = 0;
      for (const row of rows) {
        const error = (score(row, model) - row.label) * (row.label ? positiveWeight : 1);
        x += error * row.x;
        y += error * row.y;
        bias += error;
      }
      model[0] -= step * x;
      model[1] -= step * y;
      model[2] -= step * bias;
    }
    return model;
  }

  const baseline = train(training, 1);
  const predict = (model, rows) => rows.map(row => ({ label: row.label, score: score(row, model) }));

  function draw(rows, model, threshold, kind) {
    if (!ctx) return;
    const left = 42, top = 14, width = canvas.width - 60, height = canvas.height - 54;
    const x = value => left + (value + 3) * width / 6;
    const y = value => top + (3 - value) * height / 6;
    const line = (x1, y1, x2, y2) => {
      ctx.beginPath();
      ctx.moveTo(x(x1), y(y1));
      ctx.lineTo(x(x2), y(y2));
      ctx.stroke();
    };
    function boundary([a, b, bias], cutoff, dashed) {
      const offset = Math.log(cutoff / (1 - cutoff)) - bias;
      ctx.strokeStyle = dashed ? '#b6c7d6' : '#ffc176';
      ctx.lineWidth = 2.5;
      ctx.setLineDash(dashed ? [7, 6] : []);
      if (Math.abs(a) > Math.abs(b)) line((offset + 3 * b) / a, -3, (offset - 3 * b) / a, 3);
      else if (b !== 0) line(-3, (offset + 3 * a) / b, 3, (offset - 3 * a) / b);
      ctx.setLineDash([]);
    }
    const occurrences = new Map();
    for (const row of rows) occurrences.set(row, (occurrences.get(row) ?? 0) + 1);
    ctx.fillStyle = '#0d1d30';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();
    ctx.strokeStyle = '#304760';
    ctx.lineWidth = 1;
    for (let tick = -3; tick <= 3; tick++) {
      line(tick, -3, tick, 3);
      line(-3, tick, 3, tick);
    }
    boundary(baseline, .5, true);
    if (kind !== 'baseline') boundary(model, threshold, false);

    const last = rows.at(-1);
    if (last.parents) {
      const [first, second] = last.parents;
      ctx.strokeStyle = '#fff0ab';
      ctx.lineWidth = 2;
      line(first.x, first.y, second.x, second.y);
    }
    for (const point of [...majority, ...minority, ...rows.filter(row => row.parents)]) {
      const px = x(point.x), py = y(point.y), count = occurrences.get(point);
      ctx.fillStyle = point.label ? '#5de0c3' : '#81b8ff';
      if (!count) {
        ctx.strokeStyle = '#7b91a7';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px - 4, py - 4);
        ctx.lineTo(px + 4, py + 4);
        ctx.moveTo(px + 4, py - 4);
        ctx.lineTo(px - 4, py + 4);
        ctx.stroke();
      } else if (point.parents) {
        ctx.beginPath();
        ctx.moveTo(px, py - 5);
        ctx.lineTo(px + 5, py);
        ctx.lineTo(px, py + 5);
        ctx.lineTo(px - 5, py);
        ctx.closePath();
        ctx.strokeStyle = '#fff0ab';
        ctx.lineWidth = 1.7;
        ctx.stroke();
      } else if (point.label) {
        ctx.fillRect(px - 4, py - 4, 8, 8);
        if (count > 1) {
          ctx.beginPath();
          ctx.arc(px, py, 6 + Math.min(count, 8), 0, 2 * Math.PI);
          ctx.strokeStyle = '#5de0c3';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.fillStyle = '#b6c7d6';
    ctx.font = '16px sans-serif';
    ctx.fillText('特徵 1', canvas.width - 68, canvas.height - 12);
    ctx.save();
    ctx.translate(19, 74);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('特徵 2', 0, 0);
    ctx.restore();
  }

  function showMetrics(reference, current) {
    const precision = result => result.tp + result.fp ? percent(result.precision) : '—';
    const metrics = [
      ['準確率', result => percent(result.accuracy)],
      ['精確率', precision],
      ['召回率', result => percent(result.recall)],
      ['F1', result => percent(result.f1)],
      ['漏判（FN）', result => result.fn],
      ['誤判（FP）', result => result.fp],
      ['正確判為瑕疵（TP）', result => result.tp],
      ['正確判為正常（TN）', result => result.tn]
    ];
    $('balance-metrics').innerHTML = metrics.map(([label, value]) =>
      `<tr><th scope="row">${label}</th><td>${value(reference)}</td><td>${value(current)}</td></tr>`
    ).join('');
  }

  function render() {
    const kind = method.value, amount = Number(slider.value);
    const rows = sampling(kind, amount);
    const weight = kind === 'weight' ? amount : 1;
    const threshold = kind === 'threshold' ? amount / 100 : .5;
    const model = rows === training && weight === 1 ? baseline : train(rows, weight);
    const positiveCount = Number(prevalence.value), negativeCount = validationSize - positiveCount;
    const validation = [...validationNormal.slice(0, negativeCount), ...validationDefective.slice(0, positiveCount)];
    const originalScores = predict(baseline, validation);
    const reference = confusion(originalScores, .5);
    const current = confusion(model === baseline ? originalScores : predict(model, validation), threshold);
    const positiveRate = percent(positiveCount / validationSize);
    $('balance-prevalence-display').textContent = positiveRate;
    prevalence.setAttribute('aria-valuetext', `${positiveRate}，${positiveCount} 筆瑕疵品`);
    $('balance-majority-baseline').textContent = `驗證集有 ${negativeCount} 筆正常品、${positiveCount} 筆瑕疵品。若全部猜正常，準確率仍有 ${percent(negativeCount / validationSize)}，但瑕疵品召回率是 0%。`;
    const positives = rows.filter(row => row.label).length;
    const counts = `訓練資料為正常品 ${rows.length - positives} 筆、瑕疵品 ${positives} 筆。`;
    const note = kind === 'smote' && positives === minority.length
      ? '目前沒有合成點。提高瑕疵品筆數後，就能看到用近鄰插值產生的樣本。'
      : notes[kind];
    if (settings[kind]) $('balance-value-display').textContent = amount + settings[kind].unit;
    $('balance-status').textContent = note + counts;
    $('balance-legend').innerHTML = '<span class="balance-majority">● 正常品</span><span class="balance-minority">■ 瑕疵品</span>'
      + (kind === 'under' ? '<span>× 移除</span>' : '')
      + (kind === 'over' ? '<span class="balance-minority">○ 複製</span>' : '')
      + (kind === 'smote' ? '<span class="balance-new">◇ SMOTE 合成點</span>' : '')
      + '<span>┄ 原始邊界</span>'
      + (kind === 'baseline' ? '' : '<span class="balance-current">━ 目前邊界</span>');
    canvas.setAttribute('aria-label', counts + note);
    showMetrics(reference, current);
    draw(rows, model, threshold, kind);
  }

  function selectMethod() {
    const setting = settings[method.value];
    parameter.hidden = !setting;
    if (setting) {
      slider.min = setting.min;
      slider.max = setting.max;
      slider.value = setting.initial;
      $('balance-parameter-label').textContent = setting.label;
    }
    render();
  }

  method.addEventListener('change', selectMethod);
  slider.addEventListener('input', render);
  prevalence.addEventListener('input', render);
  selectMethod();
})();
