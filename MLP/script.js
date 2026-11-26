/**
 * 多層感知器 (MLP) 互動教學 - JavaScript 邏輯
 * 包含兩個主要模組：
 * 1. 第一互動面板：XOR (2 → 2 → 1) 網路互動實驗室 + 即時算式 + 真值表 + Canvas 決策邊界座標圖
 * 2. 第二互動面板：進階自訂隱藏層節點數 (2~6) 前向傳播動畫
 */
(() => {
  'use strict';

  // ========================================================================
  // 模組 1：XOR 多層感知器互動實驗室（2 → 2 → 1）
  // ========================================================================

  /**
   * 任務預設與兩套激活函數（階梯函數 vs Sigmoid）對應參數
   * 觀念重點：Sigmoid 輸出變化較緩和，因此權重尺度需放大（約 ×6），
   * 才能像階梯函數一樣在 (0,1) 區間做出明確的 0 / 1 邏輯區分。
   */
  const XOR_PRESETS = {
    'xor-standard': {
      target: (a, b) => a ^ b,
      hint: 'h₁ 負責 OR、h₂ 負責 AND；輸出層 y 對 h₁ 給正權重、對 h₂ 給負權重（v₁ > 0, v₂ < 0），就能在 (1,1) 時把輸出壓回 0。',
      step: {
        h1: { w1: 1.0, w2: 1.0, b: -0.5 },
        h2: { w1: 1.0, w2: 1.0, b: -1.5 },
        y: { w1: 1.0, w2: -1.0, b: -0.5 }
      },
      sigmoid: {
        h1: { w1: 6.0, w2: 6.0, b: -2.5 },
        h2: { w1: 6.0, w2: 6.0, b: -9.0 },
        y: { w1: 6.0, w2: -6.0, b: -3.0 }
      }
    },
    'xor-or-nand': {
      target: (a, b) => a ^ b,
      hint: '另一種常見構造：h₁ 負責 OR、h₂ 負責 NAND，輸出層 y 再將兩者做 AND 結合。',
      step: {
        h1: { w1: 1.0, w2: 1.0, b: -0.5 },
        h2: { w1: -1.0, w2: -1.0, b: 1.5 },
        y: { w1: 1.0, w2: 1.0, b: -1.5 }
      },
      sigmoid: {
        h1: { w1: 6.0, w2: 6.0, b: -2.5 },
        h2: { w1: -6.0, w2: -6.0, b: 9.0 },
        y: { w1: 6.0, w2: 6.0, b: -9.0 }
      }
    },
    'xor-xnor': {
      target: (a, b) => Number(a === b),
      hint: 'XNOR 是「兩個輸入相同才輸出 1」。延續 h₁=OR 與 h₂=AND，只要將輸出層 y 的權重與偏差整體反號即可。',
      step: {
        h1: { w1: 1.0, w2: 1.0, b: -0.5 },
        h2: { w1: 1.0, w2: 1.0, b: -1.5 },
        y: { w1: -1.0, w2: 1.0, b: 0.5 }
      },
      sigmoid: {
        h1: { w1: 6.0, w2: 6.0, b: -2.5 },
        h2: { w1: 6.0, w2: 6.0, b: -9.0 },
        y: { w1: -6.0, w2: 6.0, b: 3.0 }
      }
    },
    'xor-challenge': {
      target: (a, b) => a ^ b,
      hint: '目前 h₁ 已學會 OR，但 h₂ 永遠輸出 0，導致 (1, 1) 沒有被扣掉而誤判為 1！試著點選 h₂，將 w₁、w₂ 調成正值（如 1.0 與 1.0），讓它成為 AND。',
      step: {
        h1: { w1: 1.0, w2: 1.0, b: -0.5 },
        h2: { w1: 0.0, w2: 0.0, b: -1.5 },
        y: { w1: 1.0, w2: -1.0, b: -0.5 }
      },
      sigmoid: {
        h1: { w1: 6.0, w2: 6.0, b: -2.5 },
        h2: { w1: 0.0, w2: 0.0, b: -9.0 },
        y: { w1: 6.0, w2: -6.0, b: -3.0 }
      }
    }
  };

  // 四組邏輯真值表測試資料
  const SAMPLES = [[0, 0], [0, 1], [1, 0], [1, 1]];

  // 每個神經元在右側控制面板的顯示標籤
  const NEURON_META = {
    h1: {
      roleHint: '目前編輯：隱藏神經元 h₁（負責第一條直線邊界）',
      w1Label: '權重 w₁₁ (x₁ → h₁)',
      w2Label: '權重 w₂₁ (x₂ → h₁)',
      bLabel: '偏差值 b₁'
    },
    h2: {
      roleHint: '目前編輯：隱藏神經元 h₂（負責第二條直線邊界）',
      w1Label: '權重 w₁₂ (x₁ → h₂)',
      w2Label: '權重 w₂₂ (x₂ → h₂)',
      bLabel: '偏差值 b₂'
    },
    y: {
      roleHint: '目前編輯：輸出神經元 y（在隱藏空間劃出直線合併結果）',
      w1Label: '權重 v₁ (h₁ → y)',
      w2Label: '權重 v₂ (h₂ → y)',
      bLabel: '偏差值 b_y'
    }
  };

  // XOR 實驗室狀態
  const xorState = {
    preset: 'xor-standard',
    activation: 'step',       // 'step' | 'sigmoid'
    inputs: [1, 1],
    activeNeuron: 'h1',       // 'h1' | 'h2' | 'y'
    spaceView: 'input',       // 'input' | 'hidden'
    showHiddenLines: true,
    params: {
      h1: { w1: 1.0, w2: 1.0, b: -0.5 },
      h2: { w1: 1.0, w2: 1.0, b: -1.5 },
      y: { w1: 1.0, w2: -1.0, b: -0.5 }
    },
    // Canvas 座標圖繪圖區域資訊（供點擊選點換算座標）
    plotGeom: { padLeft: 48, padTop: 22, width: 390, height: 244, low: -0.25, high: 1.25 }
  };

  // 輔助選取器與數值格式化函式
  const $ = id => document.getElementById(id);
  const fmt = (n, digits = 1) => {
    const clean = Math.abs(n) < 1e-9 ? 0 : n;
    return clean.toFixed(digits).replace('-', '−');
  };
  const fmtSigned = (n, digits = 1) => {
    const clean = Math.abs(n) < 1e-9 ? 0 : n;
    return clean < 0 ? `(−${Math.abs(clean).toFixed(digits)})` : clean.toFixed(digits);
  };

  /**
   * 激活函數運算
   * @param {number} z - 加權和與偏差的總和
   * @param {string} mode - 'step' 或 'sigmoid'
   * @returns {number} 激活後的輸出值
   */
  function activate(z, mode = xorState.activation) {
    if (mode === 'step') {
      return z >= -1e-9 ? 1 : 0;
    }
    return 1 / (1 + Math.exp(-z));
  }

  /**
   * 執行單筆二維輸入的前向傳播
   * @param {number} x1 - 輸入特徵 1
   * @param {number} x2 - 輸入特徵 2
   * @returns {object} 包含各層 z 值、激活值與二元分類結果的物件
   */
  function forwardXor(x1, x2) {
    const { h1, h2, y } = xorState.params;
    const z1 = h1.w1 * x1 + h1.w2 * x2 + h1.b;
    const a1 = activate(z1);

    const z2 = h2.w1 * x1 + h2.w2 * x2 + h2.b;
    const a2 = activate(z2);

    const zy = y.w1 * a1 + y.w2 * a2 + y.b;
    const ay = activate(zy);
    const pred = ay >= 0.5 ? 1 : 0;

    return { z1, a1, z2, a2, zy, ay, pred };
  }

  /**
   * 由隱藏層輸出 (a1, a2) 直接計算輸出層神經元 y
   * 用於繪製「隱藏空間 (h₁, h₂)」的決策區域
   */
  function forwardOutputFromHidden(a1, a2) {
    const { y } = xorState.params;
    const zy = y.w1 * a1 + y.w2 * a2 + y.b;
    return activate(zy);
  }

  /**
   * 取得目前任務預設的目標真值
   */
  function getTarget(a, b) {
    return XOR_PRESETS[xorState.preset].target(a, b);
  }

  /**
   * 計算目前四筆輸入答對了幾題
   */
  function countCorrect() {
    return SAMPLES.filter(([a, b]) => forwardXor(a, b).pred === getTarget(a, b)).length;
  }

  /**
   * 載入預設任務與對應激活模式的參數
   */
  function applyXorPreset(presetKey, activationKey) {
    xorState.preset = presetKey;
    xorState.activation = activationKey;
    const chosen = XOR_PRESETS[presetKey];
    const sourceParams = chosen[activationKey];

    // 深拷貝參數，避免滑桿修改影響原始預設表
    xorState.params = {
      h1: { ...sourceParams.h1 },
      h2: { ...sourceParams.h2 },
      y: { ...sourceParams.y }
    };

    $('presetHint').textContent = chosen.hint;
    if (presetKey === 'xor-challenge') {
      xorState.activeNeuron = 'h2';
    }
    renderXorAll();
  }

  /**
   * 更新連線樣式（正權重綠色、負權重紅色、粗細反映絕對值大小）
   */
  function styleWire(wireId, labelId, prefix, weightValue) {
    const wire = $(wireId);
    const label = $(labelId);
    if (!wire || !label) return;

    const isNeg = weightValue < 0;
    const isZero = Math.abs(weightValue) < 1e-6;
    wire.classList.toggle('neg', isNeg);
    wire.classList.toggle('dim', isZero);
    wire.style.strokeWidth = `${Math.min(7, Math.max(1.8, Math.abs(weightValue) * 0.75 + 1.8)).toFixed(1)}px`;

    label.classList.toggle('neg', isNeg);
    label.textContent = `${prefix} = ${fmt(weightValue)}`;
  }

  /**
   * 渲染左側 SVG 網路圖與即時算式面板
   */
  function renderXorDiagramAndMath() {
    const [x1, x2] = xorState.inputs;
    const res = forwardXor(x1, x2);
    const isStep = xorState.activation === 'step';
    const actName = isStep ? 'H' : 'σ';
    const valDigits = isStep ? 0 : 2;

    // 1. 更新 SVG 節點數值與權重
    $('svgX1').textContent = x1;
    $('svgX2').textContent = x2;
    $('svgH1').textContent = res.a1.toFixed(valDigits);
    $('svgH2').textContent = res.a2.toFixed(valDigits);
    $('svgY').textContent = isStep ? res.pred : res.ay.toFixed(2);

    const { h1, h2, y } = xorState.params;
    styleWire('xorWireX1H1', 'svgW11', 'w₁₁', h1.w1);
    styleWire('xorWireX2H1', 'svgW21', 'w₂₁', h1.w2);
    styleWire('xorWireX1H2', 'svgW12', 'w₁₂', h2.w1);
    styleWire('xorWireX2H2', 'svgW22', 'w₂₂', h2.w2);
    styleWire('xorWireH1Y', 'svgV1', 'v₁', y.w1);
    styleWire('xorWireH2Y', 'svgV2', 'v₂', y.w2);

    $('svgB1').textContent = `b₁ = ${fmt(h1.b)}`;
    $('svgB2').textContent = `b₂ = ${fmt(h2.b)}`;
    $('svgBY').textContent = `b_y = ${fmt(y.b)}`;

    $('xorOutputCircle').classList.toggle('off', res.pred === 0);

    // 標示目前選取的神經元
    ['h1', 'h2', 'y'].forEach(key => {
      const groupId = key === 'h1' ? 'nodeH1Group' : (key === 'h2' ? 'nodeH2Group' : 'nodeYGroup');
      $(groupId).classList.toggle('selected', xorState.activeNeuron === key);
    });

    // 2. 更新輸入切換按鈕狀態
    [x1, x2].forEach((val, idx) => {
      const btn = $(`input${idx + 1}`);
      btn.classList.toggle('on', val === 1);
      btn.setAttribute('aria-pressed', String(val === 1));
      btn.querySelector('strong').textContent = val;
    });

    // 3. 更新即時公式拆解卡片
    const a1Text = isStep ? res.a1 : res.a1.toFixed(3);
    const a2Text = isStep ? res.a2 : res.a2.toFixed(3);
    const ayText = isStep ? res.ay : res.ay.toFixed(3);

    $('mathFormulaH1').innerHTML =
      `z₁ = ${fmt(h1.w1)}×${x1} + ${fmtSigned(h1.w2)}×${x2} + ${fmtSigned(h1.b)} = ${fmt(res.z1, 2)} → ${actName}(${fmt(res.z1, 2)}) = <strong>${a1Text}</strong>`;
    $('mathFormulaH2').innerHTML =
      `z₂ = ${fmt(h2.w1)}×${x1} + ${fmtSigned(h2.w2)}×${x2} + ${fmtSigned(h2.b)} = ${fmt(res.z2, 2)} → ${actName}(${fmt(res.z2, 2)}) = <strong>${a2Text}</strong>`;
    $('mathFormulaY').innerHTML =
      `z_y = ${fmt(y.w1)}×${a1Text} + ${fmtSigned(y.w2)}×${a2Text} + ${fmtSigned(y.b)} = ${fmt(res.zy, 2)} → ${actName}(${fmt(res.zy, 2)}) = <strong>${ayText}</strong>`;

    $('mathBlockH1').classList.toggle('active', xorState.activeNeuron === 'h1');
    $('mathBlockH2').classList.toggle('active', xorState.activeNeuron === 'h2');
    $('mathBlockY').classList.toggle('active', xorState.activeNeuron === 'y');

    const expected = getTarget(x1, x2);
    const taskName = xorState.preset === 'xor-xnor' ? 'XNOR' : 'XOR';
    $('decisionText').textContent = isStep
      ? `目前輸出 ${res.pred}（目標 ${taskName} = ${expected}）`
      : `目前輸出機率 ${res.ay.toFixed(3)}（${res.pred ? '≥ 0.5 判為 1' : '< 0.5 判為 0'}，目標 ${taskName} = ${expected}）`;

    const badge = $('resultBadge');
    badge.textContent = res.pred === 1 ? '1 · 啟動' : '0 · 未啟動';
    badge.classList.toggle('off', res.pred === 0);
  }

  /**
   * 渲染右側參數滑桿與神經元分頁狀態
   */
  function renderXorControls() {
    const key = xorState.activeNeuron;
    const meta = NEURON_META[key];
    const p = xorState.params[key];

    document.querySelectorAll('.neuron-tab').forEach(tab => {
      const isSelected = tab.dataset.neuron === key;
      tab.classList.toggle('active', isSelected);
      tab.setAttribute('aria-selected', String(isSelected));
    });

    $('editorRoleHint').textContent = meta.roleHint;
    $('paramW1Label').textContent = meta.w1Label;
    $('paramW2Label').textContent = meta.w2Label;
    $('paramBLabel').textContent = meta.bLabel;

    $('paramW1').value = p.w1;
    $('paramW2').value = p.w2;
    $('paramB').value = p.b;

    $('paramW1Value').textContent = fmt(p.w1);
    $('paramW2Value').textContent = fmt(p.w2);
    $('paramBValue').textContent = fmt(p.b);
  }

  /**
   * 渲染四筆輸入真值表（仿照 Perceptron，點擊任一列即可切過去）
   */
  function renderTruthTable() {
    const body = $('truthBody');
    body.replaceChildren();
    const isStep = xorState.activation === 'step';

    for (const [a, b] of SAMPLES) {
      const res = forwardXor(a, b);
      const expected = getTarget(a, b);
      const isCorrect = res.pred === expected;

      const row = document.createElement('tr');
      row.tabIndex = 0;
      row.classList.toggle('selected', xorState.inputs[0] === a && xorState.inputs[1] === b);
      row.setAttribute(
        'aria-label',
        `輸入 ${a}、${b}，h1=${res.a1.toFixed(2)}，h2=${res.a2.toFixed(2)}，目標 ${expected}，預測 ${res.pred}，${isCorrect ? '正確' : '錯誤'}；按 Enter 選取`
      );

      const h1Disp = isStep ? res.a1 : res.a1.toFixed(2);
      const h2Disp = isStep ? res.a2 : res.a2.toFixed(2);
      const yDisp = isStep ? res.pred : `${res.pred} (${res.ay.toFixed(2)})`;

      [a, b, h1Disp, h2Disp, expected, yDisp].forEach(val => {
        const td = document.createElement('td');
        td.textContent = val;
        row.append(td);
      });

      const statusTd = document.createElement('td');
      statusTd.textContent = isCorrect ? '✓ 正確' : '✕ 錯誤';
      statusTd.className = isCorrect ? 'correct' : 'wrong';
      row.append(statusTd);

      const selectRow = () => {
        xorState.inputs = [a, b];
        renderXorAll();
      };
      row.addEventListener('click', selectRow);
      row.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectRow();
        }
      });

      body.append(row);
    }

    const correct = countCorrect();
    const accPill = $('accuracy');
    accPill.textContent = `${correct} / 4 正確`;
    accPill.classList.toggle('warn', correct < 4);
  }

  /**
   * 在二維平面繪製直線 w1*u + w2*v + b = 0 與座標矩形的交線
   */
  function drawLinearBoundaryLine(ctx, mapFn, w1, w2, b, low, high, color, labelText, labelOffset = 0) {
    const square = [[low, low], [high, low], [high, high], [low, high]];
    const val = (u, v) => w1 * u + w2 * v + b;
    const intersections = [];

    for (let i = 0; i < square.length; i++) {
      const [u1, v1] = square[i];
      const [u2, v2] = square[(i + 1) % square.length];
      const f1 = val(u1, v1);
      const f2 = val(u2, v2);

      if ((f1 < 0 && f2 > 0) || (f1 > 0 && f2 < 0)) {
        const t = f1 / (f1 - f2);
        intersections.push([u1 + (u2 - u1) * t, v1 + (v2 - v1) * t]);
      } else if (Math.abs(f1) < 1e-9 && Math.abs(f2) > 1e-9) {
        intersections.push([u1, v1]);
      }
    }

    if (intersections.length < 2) return;

    const [px1, py1] = mapFn(intersections[0][0], intersections[0][1]);
    const [px2, py2] = mapFn(intersections[1][0], intersections[1][1]);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(px1, py1);
    ctx.lineTo(px2, py2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 在線段中點附近加上精簡標籤
    if (labelText) {
      const mx = (px1 + px2) / 2;
      const my = (py1 + py2) / 2 + labelOffset;
      ctx.font = 'bold 11px Noto Sans TC, sans-serif';
      const tw = ctx.measureText(labelText).width;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(mx - tw / 2 - 4, my - 9, tw + 8, 16);
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, mx, my);
    }
    ctx.restore();
  }

  /**
   * 繪製 XOR 決策邊界座標圖（HTML5 Canvas）
   * 支援兩種視角：
   * 1. input：(x₁, x₂) 輸入平面上的非線性區域 + h₁/h₂ 兩條直線邊界
   * 2. hidden：(h₁, h₂) 隱藏特徵平面上的四點映射 + 輸出層單一直線邊界
   */
  function renderBoundaryPlot() {
    const canvas = $('boundaryCanvas');
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssWidth = rect.width > 0 ? rect.width : 460;
    const cssHeight = rect.height > 0 ? rect.height : 310;

    if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 繪圖幾何設定
    const padLeft = 48;
    const padRight = 22;
    const padTop = 20;
    const padBottom = 40;
    const plotW = cssWidth - padLeft - padRight;
    const plotH = cssHeight - padTop - padBottom;
    const low = -0.25;
    const high = 1.25;

    xorState.plotGeom = { padLeft, padTop, width: plotW, height: plotH, low, high };

    const mapToCanvas = (u, v) => [
      padLeft + ((u - low) / (high - low)) * plotW,
      padTop + plotH - ((v - low) / (high - low)) * plotH
    ];

    // 清除背景
    ctx.fillStyle = '#0f1b2e';
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    const isInputSpace = xorState.spaceView === 'input';
    const isStep = xorState.activation === 'step';

    // 1. 繪製 2D 決策熱區 / 0-1 分區（使用離屏網格確保高流暢度）
    const gridN = 110;
    const offscreen = document.createElement('canvas');
    offscreen.width = gridN;
    offscreen.height = gridN;
    const offCtx = offscreen.getContext('2d');
    const imgData = offCtx.createImageData(gridN, gridN);
    const values = new Float32Array(gridN * gridN);

    for (let py = 0; py < gridN; py++) {
      // y 軸在 Canvas 往下增加，對應數學座標往下遞減
      const v = high - (py / (gridN - 1)) * (high - low);
      for (let px = 0; px < gridN; px++) {
        const u = low + (px / (gridN - 1)) * (high - low);
        const out = isInputSpace ? forwardXor(u, v).ay : forwardOutputFromHidden(u, v);
        const idx = py * gridN + px;
        values[idx] = out;

        const base = idx * 4;
        if (isStep) {
          if (out >= 0.5) {
            // 輸出 1 區域（紫羅蘭調）
            imgData.data[base] = 88;
            imgData.data[base + 1] = 80;
            imgData.data[base + 2] = 216;
            imgData.data[base + 3] = 95;
          } else {
            // 輸出 0 區域（深藍灰）
            imgData.data[base] = 19;
            imgData.data[base + 1] = 34;
            imgData.data[base + 2] = 56;
            imgData.data[base + 3] = 255;
          }
        } else {
          // Sigmoid 連續機率配色：從深藍灰 (0) 平滑過渡到紫羅蘭 (1)
          const t = Math.max(0, Math.min(1, out));
          imgData.data[base] = Math.round(19 + t * 115);
          imgData.data[base + 1] = Math.round(34 + t * 44);
          imgData.data[base + 2] = Math.round(56 + t * 182);
          imgData.data[base + 3] = 255;
        }
      }
    }

    // 偵測 y = 0.5 等高邊界像素並標為金色輪廓
    for (let py = 0; py < gridN - 1; py++) {
      for (let px = 0; px < gridN - 1; px++) {
        const c = values[py * gridN + px] >= 0.5;
        const r = values[py * gridN + px + 1] >= 0.5;
        const d = values[(py + 1) * gridN + px] >= 0.5;
        if (c !== r || c !== d) {
          const base = (py * gridN + px) * 4;
          imgData.data[base] = 233;
          imgData.data[base + 1] = 196;
          imgData.data[base + 2] = 106;
          imgData.data[base + 3] = 240;
        }
      }
    }

    offCtx.putImageData(imgData, 0, 0);
    ctx.drawImage(offscreen, padLeft, padTop, plotW, plotH);

    // 2. 繪製格線與座標軸刻度 (0, 0.5, 1)
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Noto Sans TC, sans-serif';

    [0, 0.5, 1].forEach(tick => {
      const [tx, ty] = mapToCanvas(tick, tick);
      // 垂直格線與 X 軸刻度
      ctx.beginPath();
      ctx.moveTo(tx, padTop);
      ctx.lineTo(tx, padTop + plotH);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(String(tick), tx, padTop + plotH + 6);

      // 水平格線與 Y 軸刻度
      ctx.beginPath();
      ctx.moveTo(padLeft, ty);
      ctx.lineTo(padLeft + plotW, ty);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(tick), padLeft - 8, ty);
    });

    // 外框與軸線
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(padLeft, padTop, plotW, plotH);

    // 軸名稱
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 13px Noto Sans TC, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(isInputSpace ? 'x₁' : 'h₁', padLeft + plotW + 12, padTop + plotH + 4);
    ctx.fillText(isInputSpace ? 'x₂' : 'h₂', padLeft - 18, padTop + 10);
    ctx.restore();

    // 3. 疊加直線邊界
    if (isInputSpace && xorState.showHiddenLines) {
      const { h1, h2 } = xorState.params;
      drawLinearBoundaryLine(ctx, mapToCanvas, h1.w1, h1.w2, h1.b, low, high, '#22d3ee', 'h₁ 邊界', -10);
      drawLinearBoundaryLine(ctx, mapToCanvas, h2.w1, h2.w2, h2.b, low, high, '#f472b6', 'h₂ 邊界', 12);
    } else if (!isInputSpace) {
      const { y } = xorState.params;
      drawLinearBoundaryLine(ctx, mapToCanvas, y.w1, y.w2, y.b, low, high, '#e9c46a', '輸出層 y 直線', -12);
    }

    // 4. 繪製四筆資料點
    // 在隱藏空間中，不同輸入可能映射到相同位置（例如 (0,1) 與 (1,0) 同落在 (1,1)），
    // 因此先把相同位置的點群組起來顯示完整標籤。
    const plottedPoints = SAMPLES.map(([a, b]) => {
      const res = forwardXor(a, b);
      const u = isInputSpace ? a : res.a1;
      const v = isInputSpace ? b : res.a2;
      const isSelected = xorState.inputs[0] === a && xorState.inputs[1] === b;
      const expected = getTarget(a, b);
      return { a, b, u, v, res, isSelected, expected };
    });

    // 若在隱藏空間有座標極接近的點，稍微錯開圓心方便同時看見兩者
    const groups = new Map();
    plottedPoints.forEach(pt => {
      const key = `${pt.u.toFixed(2)},${pt.v.toFixed(2)}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(pt);
    });

    groups.forEach(list => {
      list.forEach((pt, idx) => {
        const [cxBase, cyBase] = mapToCanvas(pt.u, pt.v);
        const offsetPx = list.length > 1 ? (idx - (list.length - 1) / 2) * 11 : 0;
        const cx = cxBase + offsetPx;
        const cy = cyBase - offsetPx * 0.4;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
        ctx.fillStyle = pt.res.pred === 1 ? '#a78bfa' : '#475569';
        ctx.fill();

        const isCorrect = pt.res.pred === pt.expected;
        if (pt.isSelected) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 3.5;
        } else if (!isCorrect) {
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2.8;
        } else {
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2;
        }
        ctx.stroke();

        // 標籤位置避免超出邊界
        const label = `(${pt.a},${pt.b})`;
        const lx = cx + (pt.u > 0.75 ? -24 : 16);
        const ly = cy + (pt.v > 0.75 ? 18 : -14) + idx * 12;
        ctx.font = 'bold 11px Noto Sans TC, sans-serif';
        ctx.fillStyle = pt.isSelected ? '#fde68a' : '#e2e8f0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, lx, ly);
        ctx.restore();
      });
    });

    // 更新座標圖下方讀數說明
    const [sx, sy] = xorState.inputs;
    const sRes = forwardXor(sx, sy);
    if (isInputSpace) {
      $('boundaryReadout').textContent =
        `目前選取點 (${sx}, ${sy}) → 隱藏層 (${sRes.a1.toFixed(isStep ? 0 : 2)}, ${sRes.a2.toFixed(isStep ? 0 : 2)}) → 預測輸出 ${sRes.pred}。`;
    } else {
      $('boundaryReadout').textContent =
        `隱藏空間座標：(${sx}, ${sy}) 被映射到 (h₁=${sRes.a1.toFixed(isStep ? 0 : 2)}, h₂=${sRes.a2.toFixed(isStep ? 0 : 2)})；輸出層只需一條直線即可切開兩類。`;
    }
  }

  /**
   * 切換座標空間分頁（輸入空間 vs 隱藏空間）
   */
  function updateSpaceTabs() {
    const isInput = xorState.spaceView === 'input';
    $('spaceInputBtn').classList.toggle('active', isInput);
    $('spaceInputBtn').setAttribute('aria-selected', String(isInput));
    $('spaceHiddenBtn').classList.toggle('active', !isInput);
    $('spaceHiddenBtn').setAttribute('aria-selected', String(!isInput));

    $('hiddenLinesToggleWrap').classList.toggle('hidden', !isInput);
    $('boundaryPlotCaption').textContent = isInput
      ? '著色區代表模型輸出為 1 的區域；虛線顯示 h₁ 與 h₂ 的兩條直線邊界。可直接點擊座標點。'
      : '隱藏層把四個輸入映射到 (h₁, h₂) 新座標！注意 (0,1) 與 (1,0) 會重疊或靠近同一區，讓輸出層用一條直線就能分開。';
  }

  /**
   * 統一刷新 XOR 第一互動面板的所有 UI
   */
  function renderXorAll() {
    renderXorDiagramAndMath();
    renderXorControls();
    renderTruthTable();
    updateSpaceTabs();
    renderBoundaryPlot();
  }

  /**
   * 綁定 XOR 互動實驗室的事件監聽器
   */
  function initXorLab() {
    // 預設任務切換
    $('xorPreset').addEventListener('change', event => {
      applyXorPreset(event.target.value, $('activationMode').value);
    });

    // 激活函數切換
    $('activationMode').addEventListener('change', event => {
      applyXorPreset($('xorPreset').value, event.target.value);
    });

    // 輸入 x1, x2 切換按鈕
    [0, 1].forEach(idx => {
      $(`input${idx + 1}`).addEventListener('click', () => {
        xorState.inputs[idx] = 1 - xorState.inputs[idx];
        renderXorAll();
      });
    });

    // 神經元分頁與 SVG 節點點擊選取（雙向連動）
    const selectNeuron = neuronKey => {
      xorState.activeNeuron = neuronKey;
      renderXorDiagramAndMath();
      renderXorControls();
    };

    document.querySelectorAll('.neuron-tab').forEach(tab => {
      tab.addEventListener('click', () => selectNeuron(tab.dataset.neuron));
    });

    document.querySelectorAll('.svg-neuron-btn').forEach(nodeGroup => {
      nodeGroup.addEventListener('click', () => selectNeuron(nodeGroup.dataset.neuron));
      nodeGroup.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectNeuron(nodeGroup.dataset.neuron);
        }
      });
    });

    // 參數滑桿（對應目前選取的神經元）
    [['paramW1', 'w1'], ['paramW2', 'w2'], ['paramB', 'b']].forEach(([sliderId, field]) => {
      $(sliderId).addEventListener('input', event => {
        xorState.params[xorState.activeNeuron][field] = Number(event.target.value);
        renderXorAll();
      });
    });

    // 重設參數按鈕
    $('resetXorBtn').addEventListener('click', () => {
      applyXorPreset($('xorPreset').value, $('activationMode').value);
    });

    // 座標空間切換與輔助線顯示開關
    [$('spaceInputBtn'), $('spaceHiddenBtn')].forEach(btn => {
      btn.addEventListener('click', () => {
        xorState.spaceView = btn.dataset.space;
        updateSpaceTabs();
        renderBoundaryPlot();
      });
    });

    $('toggleHiddenLines').addEventListener('change', event => {
      xorState.showHiddenLines = event.target.checked;
      renderBoundaryPlot();
    });

    // 點擊座標圖上的資料點來切換輸入
    $('boundaryCanvas').addEventListener('click', event => {
      const canvas = $('boundaryCanvas');
      const rect = canvas.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const g = xorState.plotGeom;

      let bestSample = null;
      let bestDist = 26; // 點擊容許半徑（CSS 像素）
      const isInputSpace = xorState.spaceView === 'input';

      for (const [a, b] of SAMPLES) {
        const res = forwardXor(a, b);
        const u = isInputSpace ? a : res.a1;
        const v = isInputSpace ? b : res.a2;
        const cx = g.padLeft + ((u - g.low) / (g.high - g.low)) * g.width;
        const cy = g.padTop + g.height - ((v - g.low) / (g.high - g.low)) * g.height;
        const dist = Math.hypot(px - cx, py - cy);
        if (dist <= bestDist) {
          bestDist = dist;
          bestSample = [a, b];
        }
      }

      if (bestSample) {
        xorState.inputs = bestSample;
        renderXorAll();
      }
    });

    // 初次繪製 XOR 互動實驗室
    applyXorPreset('xor-standard', 'step');
  }

  // ========================================================================
  // 模組 2：進階探索（3 輸入 × 2~6 隱藏層 × 2 輸出，動畫前向傳播）
  // ========================================================================
  const CONFIG = {
    INPUT_NODES: 3,
    OUTPUT_NODES: 2,
    NODE_RADIUS: 24,
    ANIMATION_DURATION: 1500
  };

  const COLORS = {
    nodeInput: '#22d3ee',
    nodeHidden: '#a78bfa',
    nodeOutput: '#f472b6',
    nodeActive: '#fbbf24',
    weightPositive: '#22c55e',
    weightNegative: '#ef4444',
    text: 'rgba(255, 255, 255, 0.9)',
    textMuted: 'rgba(255, 255, 255, 0.6)'
  };

  const netState = {
    hiddenNodes: 4,
    canvas: null,
    ctx: null,
    canvasWidth: 0,
    canvasHeight: 0,
    nodes: [],
    weights: [],
    isAnimating: false,
    selectedNode: null,
    hoveredNode: null,
    inputValues: [0.25, 0.50, 0.75]
  };

  function sigmoid(x) {
    return 1 / (1 + Math.exp(-x));
  }

  function initNetworkCanvas() {
    netState.canvas = $('networkCanvas');
    if (!netState.canvas) return;
    netState.ctx = netState.canvas.getContext('2d');

    const dpr = window.devicePixelRatio || 1;
    const rect = netState.canvas.getBoundingClientRect();
    const width = rect.width > 0 ? rect.width : 700;
    const height = rect.height > 0 ? rect.height : 380;

    netState.canvas.width = Math.round(width * dpr);
    netState.canvas.height = Math.round(height * dpr);
    netState.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    netState.canvasWidth = width;
    netState.canvasHeight = height;
  }

  function buildNetwork(preserveParams = false) {
    const prevNodes = netState.nodes;
    const prevWeights = netState.weights;
    netState.nodes = [];
    netState.weights = [];

    const layers = [CONFIG.INPUT_NODES, netState.hiddenNodes, CONFIG.OUTPUT_NODES];
    const startX = 90;
    const endX = netState.canvasWidth - 90;
    const layerSpacing = (endX - startX) / (layers.length - 1);
    const gapY = Math.min(62, (netState.canvasHeight - 90) / Math.max(1, netState.hiddenNodes - 1));

    let nodeIndex = 0;
    for (let l = 0; l < layers.length; l++) {
      const count = layers[l];
      const x = startX + l * layerSpacing;
      const totalHeight = (count - 1) * gapY;
      const startY = (netState.canvasHeight - totalHeight) / 2;

      for (let i = 0; i < count; i++) {
        const prev = preserveParams ? prevNodes[nodeIndex] : null;
        netState.nodes.push({
          x,
          y: startY + i * gapY,
          layer: l,
          index: i,
          globalIndex: nodeIndex,
          value: l === 0 ? netState.inputValues[i] : (prev ? prev.value : 0),
          bias: l > 0 ? (prev ? prev.bias : (Math.random() * 2 - 1).toFixed(2)) : 0,
          activated: prev ? prev.activated : false,
          computed: prev ? prev.computed : false
        });
        nodeIndex++;
      }
    }

    if (preserveParams && prevWeights.length > 0) {
      netState.weights = prevWeights;
    } else {
      let fromStart = 0;
      for (let l = 0; l < layers.length - 1; l++) {
        const fromCount = layers[l];
        const toCount = layers[l + 1];
        const toStart = fromStart + fromCount;
        for (let i = 0; i < fromCount; i++) {
          for (let j = 0; j < toCount; j++) {
            netState.weights.push({
              from: fromStart + i,
              to: toStart + j,
              value: parseFloat((Math.random() * 2 - 1).toFixed(2))
            });
          }
        }
        fromStart = toStart;
      }
      netState.selectedNode = null;
      netState.hoveredNode = null;
    }
  }

  function findNetworkNode(x, y) {
    return netState.nodes.find(n => Math.hypot(x - n.x, y - n.y) <= CONFIG.NODE_RADIUS) || null;
  }

  function showNetworkNodeInfo(node) {
    const infoDiv = $('nodeInfo');
    if (!infoDiv) return;
    if (!node) {
      infoDiv.innerHTML = '<p class="info-hint">點擊任意節點查看詳細資訊</p>';
      return;
    }
    const layerNames = ['輸入層', '隱藏層', '輸出層'];
    const colorClass = ['input-color', 'hidden-color', 'output-color'][node.layer];
    const prefix = node.layer === 0 ? 'x' : (node.layer === 1 ? 'h' : 'y');
    const valStr = node.layer === 0 || node.computed ? parseFloat(node.value).toFixed(4) : '尚未計算';

    let html = `<div class="node-details">
      <div class="detail-row"><span class="detail-label">層別</span><span class="detail-value ${colorClass}">${layerNames[node.layer]}</span></div>
      <div class="detail-row"><span class="detail-label">節點編號</span><span class="detail-value">${prefix}${node.index + 1}</span></div>
      <div class="detail-row"><span class="detail-label">輸出值</span><span class="detail-value ${colorClass}">${valStr}</span></div>`;

    if (node.layer > 0) {
      html += `<div class="detail-row"><span class="detail-label">偏差 b</span><span class="detail-value">${node.bias}</span></div>`;
    }
    html += '</div>';
    infoDiv.innerHTML = html;
  }

  function calculateNextLayer(currentLayer) {
    const currentNodes = netState.nodes.filter(n => n.layer === currentLayer);
    const nextNodes = netState.nodes.filter(n => n.layer === currentLayer + 1);

    nextNodes.forEach(nextNode => {
      let sum = parseFloat(nextNode.bias);
      currentNodes.forEach(cur => {
        const w = netState.weights.find(item => item.from === cur.globalIndex && item.to === nextNode.globalIndex);
        if (w) sum += parseFloat(cur.value) * w.value;
      });
      nextNode.value = sigmoid(sum).toFixed(4);
      nextNode.computed = true;
    });
    showNetworkNodeInfo(netState.selectedNode);
  }

  function animateLayer(layerIndex) {
    netState.nodes.filter(n => n.layer === layerIndex).forEach(n => {
      n.activated = true;
    });
    renderNetworkCanvas();

    if (layerIndex < 2) {
      setTimeout(() => {
        calculateNextLayer(layerIndex);
        animateLayer(layerIndex + 1);
      }, CONFIG.ANIMATION_DURATION / 3);
    } else {
      setTimeout(() => {
        netState.isAnimating = false;
        $('hiddenSlider').disabled = false;
        $('inputBtn').disabled = false;
        $('resetBtn').disabled = false;
        renderNetworkCanvas();
      }, CONFIG.ANIMATION_DURATION / 3);
    }
  }

  function runForwardPropagation() {
    netState.isAnimating = true;
    $('hiddenSlider').disabled = true;
    $('inputBtn').disabled = true;
    $('resetBtn').disabled = true;

    netState.nodes.forEach(n => {
      n.activated = false;
      if (n.layer > 0) {
        n.value = 0;
        n.computed = false;
      }
    });
    showNetworkNodeInfo(netState.selectedNode);
    animateLayer(0);
  }

  function renderNetworkCanvas() {
    const ctx = netState.ctx;
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 0, netState.canvasHeight);
    grad.addColorStop(0, '#1a1a2e');
    grad.addColorStop(1, '#16213e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, netState.canvasWidth, netState.canvasHeight);

    // 繪製連線
    netState.weights.forEach(w => {
      const fromNode = netState.nodes[w.from];
      const toNode = netState.nodes[w.to];
      if (!fromNode || !toNode) return;

      const isActive = netState.isAnimating && fromNode.activated && toNode.activated;
      const lineWidth = Math.abs(w.value) * 2.8 + 0.6;

      ctx.beginPath();
      ctx.moveTo(fromNode.x, fromNode.y);
      ctx.lineTo(toNode.x, toNode.y);
      if (isActive) {
        ctx.strokeStyle = COLORS.nodeActive;
        ctx.lineWidth = lineWidth + 2;
        ctx.shadowColor = COLORS.nodeActive;
        ctx.shadowBlur = 14;
      } else {
        ctx.strokeStyle = w.value >= 0 ? COLORS.weightPositive : COLORS.weightNegative;
        ctx.lineWidth = lineWidth;
        ctx.globalAlpha = 0.58;
        ctx.shadowBlur = 0;
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    });

    // 繪製節點
    const layerColors = [COLORS.nodeInput, COLORS.nodeHidden, COLORS.nodeOutput];
    netState.nodes.forEach(node => {
      let color = layerColors[node.layer];
      const isSelected = netState.selectedNode && netState.selectedNode.globalIndex === node.globalIndex;
      const isHovered = netState.hoveredNode && netState.hoveredNode.globalIndex === node.globalIndex;
      const isActive = node.activated && netState.isAnimating;

      if (isActive) {
        color = COLORS.nodeActive;
        ctx.shadowColor = COLORS.nodeActive;
        ctx.shadowBlur = 22;
      } else if (isSelected || isHovered) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
      } else {
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
      }

      ctx.beginPath();
      ctx.arc(node.x, node.y, CONFIG.NODE_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      if (isSelected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      ctx.fillStyle = node.layer === 0 ? '#0f172a' : '#ffffff';
      ctx.font = 'bold 12px Noto Sans TC, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const disp = node.layer === 0 || node.computed ? parseFloat(node.value).toFixed(2) : '—';
      ctx.fillText(disp, node.x, node.y);
    });

    // 層標籤
    ctx.font = '13px Noto Sans TC, sans-serif';
    ctx.fillStyle = COLORS.textMuted;
    ctx.textAlign = 'center';
    ['輸入層', '隱藏層', '輸出層'].forEach((label, idx) => {
      const sample = netState.nodes.find(n => n.layer === idx);
      if (sample) ctx.fillText(label, sample.x, 22);
    });

    // 選中節點的計算細節框
    const sel = netState.selectedNode;
    if (sel && sel.layer > 0 && sel.computed) {
      const prevLayer = sel.layer - 1;
      const prevNodes = netState.nodes.filter(n => n.layer === prevLayer);
      const incoming = netState.weights.filter(w => w.to === sel.globalIndex);
      let zVal = parseFloat(sel.bias);
      const terms = [];

      prevNodes.forEach((pNode, i) => {
        const w = incoming.find(item => item.from === pNode.globalIndex);
        if (!w) return;
        const inp = parseFloat(pNode.value);
        zVal += inp * w.value;
        const sign = w.value >= 0 ? (i === 0 ? '' : ' + ') : ' − ';
        terms.push(`${sign}${Math.abs(w.value).toFixed(2)}×${inp.toFixed(2)}`);
      });

      const boxX = 18;
      const boxW = netState.canvasWidth - 36;
      const boxH = 74;
      const boxY = netState.canvasHeight - boxH - 10;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.93)';
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      const tag = sel.layer === 1 ? `h${sel.index + 1}` : `y${sel.index + 1}`;
      const bVal = parseFloat(sel.bias);
      const bStr = bVal >= 0 ? ` + ${bVal.toFixed(2)}` : ` − ${Math.abs(bVal).toFixed(2)}`;

      ctx.fillStyle = layerColors[sel.layer];
      ctx.font = 'bold 13px Noto Sans TC, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`節點 ${tag} 計算過程：`, boxX + 14, boxY + 10);

      ctx.fillStyle = COLORS.text;
      ctx.font = '12px Courier New, monospace';
      ctx.fillText(`z = ${terms.join('')}${bStr} = ${zVal.toFixed(4)}`, boxX + 14, boxY + 32);

      ctx.fillStyle = '#f472b6';
      ctx.fillText(`σ(${zVal.toFixed(4)}) = ${parseFloat(sel.value).toFixed(4)}`, boxX + 14, boxY + 50);
    }
  }

  function initForwardLab() {
    initNetworkCanvas();
    buildNetwork(false);
    renderNetworkCanvas();

    $('hiddenSlider').addEventListener('input', event => {
      if (netState.isAnimating) return;
      netState.hiddenNodes = parseInt(event.target.value, 10);
      $('hiddenValue').textContent = netState.hiddenNodes;
      buildNetwork(false);
      showNetworkNodeInfo(null);
      renderNetworkCanvas();
    });

    $('forwardBtn').addEventListener('click', () => {
      if (!netState.isAnimating) runForwardPropagation();
    });

    $('resetBtn').addEventListener('click', () => {
      if (netState.isAnimating) return;
      buildNetwork(false);
      showNetworkNodeInfo(null);
      renderNetworkCanvas();
    });

    $('inputBtn').addEventListener('click', () => {
      if (netState.isAnimating) return;
      netState.inputValues = netState.inputValues.map(() => Number(Math.random().toFixed(2)));
      netState.nodes.forEach(node => {
        node.value = node.layer === 0 ? netState.inputValues[node.index] : 0;
        node.computed = false;
        node.activated = false;
      });
      showNetworkNodeInfo(netState.selectedNode);
      renderNetworkCanvas();
    });

    netState.canvas.addEventListener('click', event => {
      const rect = netState.canvas.getBoundingClientRect();
      const hit = findNetworkNode(event.clientX - rect.left, event.clientY - rect.top);
      if (hit) {
        netState.selectedNode = hit;
        showNetworkNodeInfo(hit);
        renderNetworkCanvas();
      }
    });

    netState.canvas.addEventListener('mousemove', event => {
      const rect = netState.canvas.getBoundingClientRect();
      const hit = findNetworkNode(event.clientX - rect.left, event.clientY - rect.top);
      if (hit !== netState.hoveredNode) {
        netState.hoveredNode = hit;
        netState.canvas.style.cursor = hit ? 'pointer' : 'default';
        renderNetworkCanvas();
      }
    });

    netState.canvas.addEventListener('mouseleave', () => {
      netState.hoveredNode = null;
      renderNetworkCanvas();
    });
  }

  // ========================================================================
  // 頁面初始化與錯誤捕捉
  // ========================================================================
  document.addEventListener('DOMContentLoaded', () => {
    try {
      initXorLab();
      initForwardLab();

      let resizeTimer = null;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          renderBoundaryPlot();
          initNetworkCanvas();
          buildNetwork(true);
          renderNetworkCanvas();
        }, 180);
      });
    } catch (error) {
      console.error('MLP 互動頁面初始化失敗：', error);
    }
  });
})();
