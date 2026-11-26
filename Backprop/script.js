/**
 * 反向傳播與鏈式法則 (Backpropagation) 互動教學 - JavaScript 邏輯
 * 透過「2 層網路 (x → h → ŷ → Loss)」與「Canvas 損失曲線座標圖」，
 * 讓學生直觀看見誤差如何沿鏈式法則往回乘出每一層權重的梯度。
 */
(() => {
  'use strict';

  // 兩種教學模式預設參數
  const MODE_PRESETS = {
    'relu-linear': {
      hint: 'ReLU 在 z₁ > 0 時導數為 1，輸出層線性導數為 1，最容易直接心算驗證鏈式法則。',
      x: 2.0,
      y: 7.0,
      yMin: -10,
      yMax: 15,
      yStep: 0.5,
      w1: 1.5,
      b1: 0.0,
      w2: 1.0,
      b2: 0.0,
      lr: 0.05
    },
    sigmoid: {
      hint: '雙層都使用 Sigmoid，導數為 a(1 − a) ≤ 0.25，適合觀察平滑曲線與梯度變小的現象。',
      x: 1.0,
      y: 1.0,
      yMin: 0,
      yMax: 1,
      yStep: 1,
      w1: 0.8,
      b1: 0.0,
      w2: 0.8,
      b2: -0.2,
      lr: 0.50
    }
  };

  // 全域狀態管理
  const state = {
    mode: 'relu-linear', // 'relu-linear' | 'sigmoid'
    x: 2.0,
    y: 7.0,
    w1: 1.5,
    b1: 0.0,
    w2: 1.0,
    b2: 0.0,
    lr: 0.05,
    focusParam: 'w1',    // 'w1' | 'w2'
    plotMode: 'w1',      // 'w1' | 'w2' | 'history'
    stepCount: 0,
    history: [],
    demoStep: 0,         // 0 表示未在播放回傳動畫；1~4 表示目前高亮第幾關
    demoTimer: null
  };

  const $ = id => document.getElementById(id);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const fmt = (n, d = 2) => (Math.abs(n) < 1e-9 ? 0 : n).toFixed(d).replace('-', '−');
  const sigmoid = z => 1 / (1 + Math.exp(-z));

  /**
   * 執行雙層網路的前向傳播與反向傳播計算
   * 支援傳入暫時覆寫的 w1 或 w2（用來繪製 L(w₁)、L(w₂) 損失函數曲線）
   */
  function computeBackprop(overrides = {}) {
    const x = overrides.x ?? state.x;
    const y = overrides.y ?? state.y;
    const w1 = overrides.w1 ?? state.w1;
    const b1 = overrides.b1 ?? state.b1;
    const w2 = overrides.w2 ?? state.w2;
    const b2 = overrides.b2 ?? state.b2;
    const mode = overrides.mode ?? state.mode;

    // 1. 前向傳播（Forward Pass）
    const z1 = w1 * x + b1;
    let h, dhdz1;
    if (mode === 'relu-linear') {
      h = z1 > 0 ? z1 : 0;
      dhdz1 = z1 > 0 ? 1 : 0;
    } else {
      h = sigmoid(z1);
      dhdz1 = h * (1 - h);
    }

    const z2 = w2 * h + b2;
    let yHat, dyHatdz2;
    if (mode === 'relu-linear') {
      yHat = z2;
      dyHatdz2 = 1;
    } else {
      yHat = sigmoid(z2);
      dyHatdz2 = yHat * (1 - yHat);
    }

    const loss = 0.5 * (yHat - y) ** 2;

    // 2. 反向傳播（Backward Pass，依鏈式法則由右往左乘回來）
    const dLdyHat = yHat - y;              // 第一關：損失對預測輸出的斜率
    const delta2 = dLdyHat * dyHatdz2;     // 第二層局部誤差 δ₂ = ∂L/∂z₂
    const dLdw2 = delta2 * h;              // w₂ 梯度：δ₂ × h
    const dLdb2 = delta2;                  // b₂ 梯度：δ₂

    const dLdh = delta2 * w2;              // 關鍵回傳：跨過橋樑 w₂ 傳回給隱藏層 h
    const delta1 = dLdh * dhdz1;           // 第一層局部誤差 δ₁ = ∂L/∂z₁
    const dLdw1 = delta1 * x;              // w₁ 梯度：δ₁ × x
    const dLdb1 = delta1;                  // b₁ 梯度：δ₁

    return {
      z1, h, dhdz1,
      z2, yHat, dyHatdz2,
      loss,
      dLdyHat, delta2, dLdw2, dLdb2,
      dLdh, delta1, dLdw1, dLdb1
    };
  }

  /**
   * 載入指定模式（直覺模式 或 Sigmoid 模式）並重置歷史紀錄
   */
  function loadMode(modeKey) {
    stopDemoAnimation();
    const preset = MODE_PRESETS[modeKey];
    state.mode = modeKey;
    state.x = preset.x;
    state.y = preset.y;
    state.w1 = preset.w1;
    state.b1 = preset.b1;
    state.w2 = preset.w2;
    state.b2 = preset.b2;
    state.lr = preset.lr;
    state.stepCount = 0;

    // 更新目標 y 滑桿範圍（直覺模式允許實數，Sigmoid 模式限制在 0 與 1）
    const ySlider = $('targetY');
    ySlider.min = preset.yMin;
    ySlider.max = preset.yMax;
    ySlider.step = preset.yStep;

    $('modeHint').textContent = preset.hint;
    resetHistory();
    renderAll();
  }

  /**
   * 清空並寫入第 0 步初始狀態到歷史紀錄
   */
  function resetHistory() {
    state.stepCount = 0;
    const res = computeBackprop();
    state.history = [{
      step: 0,
      w1: state.w1,
      w2: state.w2,
      yHat: res.yHat,
      loss: res.loss
    }];
  }

  /**
   * 執行一次梯度下降更新（使用反向傳播算出的梯度同時更新兩層參數）
   */
  function applyOneUpdate(record = true) {
    const res = computeBackprop();
    state.w1 = clamp(state.w1 - state.lr * res.dLdw1, -5, 5);
    state.w2 = clamp(state.w2 - state.lr * res.dLdw2, -5, 5);
    state.b1 = clamp(state.b1 - state.lr * res.dLdb1, -5, 5);
    state.b2 = clamp(state.b2 - state.lr * res.dLdb2, -5, 5);
    state.stepCount += 1;

    if (record) {
      const after = computeBackprop();
      state.history.push({
        step: state.stepCount,
        w1: state.w1,
        w2: state.w2,
        yHat: after.yHat,
        loss: after.loss
      });
      // 最多保留近 60 筆以保持表格整潔
      if (state.history.length > 60) {
        state.history.shift();
      }
    }
  }

  /**
   * 渲染計算圖 SVG 與步驟高亮狀態
   */
  function renderComputeGraph(res) {
    $('svgX').textContent = fmt(state.x, 2);
    $('svgW1').textContent = `w₁ = ${fmt(state.w1, 2)}`;
    $('svgB1').textContent = `b₁ = ${fmt(state.b1, 2)}`;
    $('svgH').textContent = fmt(res.h, 2);
    $('svgZ1').textContent = `z₁ = ${fmt(res.z1, 2)}`;
    $('svgDhDz1').textContent = `f'(z₁) = ${fmt(res.dhdz1, 2)}`;

    $('svgW2').textContent = `w₂ = ${fmt(state.w2, 2)}`;
    $('svgB2').textContent = `b₂ = ${fmt(state.b2, 2)}`;
    $('svgYHat').textContent = fmt(res.yHat, 2);
    $('svgZ2').textContent = `z₂ = ${fmt(res.z2, 2)}`;
    $('svgDyDz2').textContent = `g'(z₂) = ${fmt(res.dyHatdz2, 2)}`;

    $('svgLoss').textContent = res.loss.toFixed(3);
    $('svgTarget').textContent = `目標 y = ${fmt(state.y, 1)}`;

    $('svgDLdy').textContent = fmt(res.dLdyHat, 3);
    $('svgDLdw2').textContent = fmt(res.dLdw2, 3);
    $('svgDLdh').textContent = fmt(res.dLdh, 3);
    $('svgDLdw1').textContent = fmt(res.dLdw1, 3);

    $('groupW1').classList.toggle('selected', state.focusParam === 'w1');
    $('groupW2').classList.toggle('selected', state.focusParam === 'w2');

    // 動畫步驟高亮控制
    const s = state.demoStep;
    $('bwdStage1').classList.toggle('active', s === 1);
    $('bwdStage2').classList.toggle('active', s === 2);
    $('bwdStage3').classList.toggle('active', s === 3);
    $('bwdStage4').classList.toggle('active', s === 4);

    $('connYToL').classList.toggle('active-bwd', s >= 1);
    $('connW2ToY').classList.toggle('active-bwd', s >= 2);
    $('connHToW2').classList.toggle('active-bwd', s >= 3);
    $('connW1ToH').classList.toggle('active-bwd', s >= 4);
    $('connXToW1').classList.toggle('active-bwd', s >= 4);
  }

  /**
   * 渲染鏈式法則拆解卡
   */
  function renderChainCards(res) {
    const nextW2 = clamp(state.w2 - state.lr * res.dLdw2, -5, 5);
    const nextW1 = clamp(state.w1 - state.lr * res.dLdw1, -5, 5);
    const fName = state.mode === 'relu-linear' ? 'ReLU' : 'σ';
    const gName = state.mode === 'relu-linear' ? 'g' : 'σ';

    $('forwardFormula').innerHTML =
      `z₁ = ${fmt(state.w1, 2)}×${fmt(state.x, 2)} + ${fmt(state.b1, 2)} = ${fmt(res.z1, 2)} → h = ${fName}(z₁) = <strong>${fmt(res.h, 2)}</strong> ｜ ` +
      `z₂ = ${fmt(state.w2, 2)}×${fmt(res.h, 2)} + ${fmt(state.b2, 2)} = ${fmt(res.z2, 2)} → ŷ = ${gName}(z₂) = <strong>${fmt(res.yHat, 2)}</strong>`;
    const diff = res.yHat - state.y;
    $('lossFormula').textContent =
      `L = ½ × (${fmt(res.yHat, 2)} − ${fmt(state.y, 2)})² = ½ × (${fmt(diff, 2)})² = ${res.loss.toFixed(3)}（∂L/∂ŷ = ŷ − y = ${fmt(res.dLdyHat, 2)}）`;

    $('chainFormulaW2').innerHTML =
      `∂L/∂w₂ = (ŷ − y) × g'(z₂) × h = (${fmt(res.dLdyHat, 2)}) × ${fmt(res.dyHatdz2, 2)} × ${fmt(res.h, 2)} = <strong>${fmt(res.dLdw2, 3)}</strong>`;
    $('chainUpdateW2').textContent =
      `按下更新後：w₂ = ${fmt(state.w2, 2)} − ${state.lr.toFixed(2)} × (${fmt(res.dLdw2, 3)}) = ${fmt(nextW2, 3)}`;

    $('chainFormulaW1').innerHTML =
      `∂L/∂w₁ = (∂L/∂h) × f'(z₁) × x = [ (${fmt(res.delta2, 2)}) × ${fmt(state.w2, 2)} ] × ${fmt(res.dhdz1, 2)} × ${fmt(state.x, 2)} = <strong>${fmt(res.dLdw1, 3)}</strong>`;
    $('chainUpdateW1').textContent =
      `按下更新後：w₁ = ${fmt(state.w1, 2)} − ${state.lr.toFixed(2)} × (${fmt(res.dLdw1, 3)}) = ${fmt(nextW1, 3)}`;

    $('chainCardW1').classList.toggle('active', state.focusParam === 'w1');
    $('chainCardW2').classList.toggle('active', state.focusParam === 'w2');

    // 貼心教學提示（偵測常見觀念現象：ReLU 死亡、橋樑 w2=0、已收斂）
    let insight = '';
    if (res.loss < 1e-4) {
      insight = '目前損失已非常接近 0，代表模型預測 ŷ 已幾乎吻合目標 y！';
    } else if (state.mode === 'relu-linear' && res.z1 <= 0) {
      insight = '注意：目前 z₁ ≤ 0，ReLU 的導數 f\'(z₁) = 0，導致第一層梯度 ∂L/∂w₁ 歸零（俗稱 ReLU 死亡現象）。';
    } else if (Math.abs(state.w2) < 1e-4) {
      insight = '注意：第二層權重 w₂ = 0，誤差無法往回傳給隱藏層（∂L/∂h = 0），因此 w₁ 的梯度也變成 0！';
    } else {
      insight = res.dLdw1 < 0
        ? `目前 ∂L/∂w₁ 為負，代表把 w₁ 調大能讓誤差下降；更新後 w₁ 會往右增加。`
        : `目前 ∂L/∂w₁ 為正，代表把 w₁ 調小能讓誤差下降；更新後 w₁ 會往左減少。`;
    }
    $('gradientInsight').textContent = insight;
  }

  /**
   * 同步右側控制台滑桿數值顯示
   */
  function renderControls() {
    const mapping = [
      ['inputX', state.x, 2],
      ['targetY', state.y, state.mode === 'sigmoid' ? 0 : 1],
      ['learningRate', state.lr, 2],
      ['w1Slider', state.w1, 2],
      ['w2Slider', state.w2, 2],
      ['b1Slider', state.b1, 2],
      ['b2Slider', state.b2, 2]
    ];
    mapping.forEach(([id, val, d]) => {
      $(id).value = val;
      $(`${id}Value`).textContent = fmt(val, d);
    });
  }

  /**
   * 渲染右側訓練歷史紀錄表
   */
  function renderHistoryTable() {
    const body = $('historyBody');
    body.replaceChildren();
    state.history.forEach(item => {
      const tr = document.createElement('tr');
      [
        item.step,
        fmt(item.w1, 2),
        fmt(item.w2, 2),
        fmt(item.yHat, 3),
        item.loss.toFixed(4)
      ].forEach(txt => {
        const td = document.createElement('td');
        td.textContent = txt;
        tr.append(td);
      });
      body.append(tr);
    });
    $('stepCountPill').textContent = `第 ${state.stepCount} 步`;
  }

  /**
   * 繪製 Canvas 座標圖（L(w₁)、L(w₂) 或 Loss 歷史下降折線圖）
   */
  function renderLossPlot() {
    const canvas = $('lossCanvas');
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width > 0 ? rect.width : 520;
    const cssH = rect.height > 0 ? rect.height : 290;

    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padL = 52;
    const padR = 24;
    const padT = 22;
    const padB = 38;
    const plotW = cssW - padL - padR;
    const plotH = cssH - padT - padB;

    ctx.fillStyle = '#0f1b2e';
    ctx.fillRect(0, 0, cssW, cssH);

    // 切換標籤樣式
    [$('plotW1Btn'), $('plotW2Btn'), $('plotHistoryBtn')].forEach(btn => {
      const active = btn.dataset.plot === state.plotMode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (state.plotMode === 'history') {
      drawHistoryCurve(ctx, padL, padT, plotW, plotH);
      return;
    }

    // 繪製 L(w₁) 或 L(w₂) 曲線
    const targetParam = state.plotMode; // 'w1' | 'w2'
    const minW = -4;
    const maxW = 4;
    const samples = 120;
    const pts = [];
    let maxLoss = 0.5;

    for (let i = 0; i <= samples; i++) {
      const wVal = minW + (i / samples) * (maxW - minW);
      const res = computeBackprop({ [targetParam]: wVal });
      pts.push({ w: wVal, loss: res.loss });
      if (res.loss > maxLoss) maxLoss = res.loss;
    }
    maxLoss = Math.min(Math.max(maxLoss * 1.1, 0.5), 60);

    const mapX = w => padL + ((w - minW) / (maxW - minW)) * plotW;
    const mapY = l => padT + plotH - (Math.min(l, maxLoss) / maxLoss) * plotH;

    // 繪製格線與座標軸
    drawAxes(ctx, padL, padT, plotW, plotH, minW, maxW, 0, maxLoss, targetParam === 'w1' ? 'w₁' : 'w₂', 'Loss L');

    // 繪製損失曲線
    ctx.save();
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const cx = mapX(p.w);
      const cy = mapY(p.loss);
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();

    // 繪製目前所在位置、切線方向與更新箭頭
    const curW = clamp(state[targetParam], minW, maxW);
    const curRes = computeBackprop();
    const grad = targetParam === 'w1' ? curRes.dLdw1 : curRes.dLdw2;
    const cx = mapX(curW);
    const cy = mapY(curRes.loss);

    // 切線段（顯示局部斜率）
    const dw = 0.7;
    const lLeft = curRes.loss - grad * dw;
    const lRight = curRes.loss + grad * dw;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(mapX(curW - dw), mapY(lLeft));
    ctx.lineTo(mapX(curW + dw), mapY(lRight));
    ctx.stroke();
    ctx.setLineDash([]);

    // 更新方向箭頭（沿負梯度方向移動）
    const nextW = clamp(state[targetParam] - state.lr * grad, minW, maxW);
    const nx = mapX(nextW);
    if (Math.abs(nx - cx) > 3) {
      ctx.strokeStyle = '#4ade80';
      ctx.fillStyle = '#4ade80';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, cy);
      ctx.stroke();
      const dir = nx > cx ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(nx, cy);
      ctx.lineTo(nx - dir * 7, cy - 4);
      ctx.lineTo(nx - dir * 7, cy + 4);
      ctx.closePath();
      ctx.fill();
    }

    // 目前位置亮點
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const dirText = Math.abs(grad) < 1e-4 ? '已在平坦處（梯度 ≈ 0）' : (grad > 0 ? '斜率為正 → 下一步往左減少' : '斜率為負 → 下一步往右增加');
    $('plotCaption').textContent = `固定其他參數時，${targetParam === 'w1' ? 'w₁' : 'w₂'} 變化對應的誤差山坡。青色虛線是切線斜率，綠色箭頭是下坡方向。`;
    $('plotReadout').textContent = `目前 ${targetParam === 'w1' ? 'w₁' : 'w₂'} = ${fmt(state[targetParam], 2)}，Loss = ${curRes.loss.toFixed(3)}，梯度 = ${fmt(grad, 3)}（${dirText}）。`;
  }

  function drawHistoryCurve(ctx, padL, padT, plotW, plotH) {
    const maxStep = Math.max(5, state.history[state.history.length - 1]?.step || 5);
    const minStep = state.history[0]?.step || 0;
    let maxLoss = Math.max(0.2, ...state.history.map(h => h.loss)) * 1.15;

    drawAxes(ctx, padL, padT, plotW, plotH, minStep, maxStep, 0, maxLoss, '訓練步數', 'Loss L');

    const mapX = s => padL + ((s - minStep) / Math.max(1, maxStep - minStep)) * plotW;
    const mapY = l => padT + plotH - (l / maxLoss) * plotH;

    ctx.save();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    state.history.forEach((pt, idx) => {
      const x = mapX(pt.step);
      const y = mapY(pt.loss);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    state.history.forEach(pt => {
      ctx.beginPath();
      ctx.arc(mapX(pt.step), mapY(pt.loss), 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
    });
    ctx.restore();

    const latest = state.history[state.history.length - 1];
    $('plotCaption').textContent = '記錄每一次權重更新後的誤差變化；如果學習率合適，曲線會穩定往下掉。';
    $('plotReadout').textContent = `目前共訓練 ${state.stepCount} 步，最新損失 L = ${latest ? latest.loss.toFixed(4) : '0.0000'}。`;
  }

  function drawAxes(ctx, padL, padT, plotW, plotH, xMin, xMax, yMin, yMax, xLabel, yLabel) {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Noto Sans TC, sans-serif';

    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      const gx = padL + t * plotW;
      const gy = padT + (1 - t) * plotH;
      const xVal = xMin + t * (xMax - xMin);
      const yVal = yMin + t * (yMax - yMin);

      ctx.beginPath();
      ctx.moveTo(gx, padT);
      ctx.lineTo(gx, padT + plotH);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(fmt(xVal, 1), gx, padT + plotH + 6);

      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + plotW, gy);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(yVal >= 10 ? yVal.toFixed(0) : yVal.toFixed(2), padL - 7, gy);
    }

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(padL, padT, plotW, plotH);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px Noto Sans TC, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(xLabel, padL + plotW, padT + plotH + 34);
    ctx.textAlign = 'left';
    ctx.fillText(yLabel, padL + 6, padT + 16);
    ctx.restore();
  }

  /**
   * 示範誤差如何一關關往回傳（4 步高亮動畫）
   */
  function stopDemoAnimation() {
    if (state.demoTimer) {
      clearTimeout(state.demoTimer);
      state.demoTimer = null;
    }
    state.demoStep = 0;
  }

  function startDemoAnimation() {
    stopDemoAnimation();
    const messages = [
      '',
      '① 比較預測 ŷ 與目標 y，算出輸出端誤差 ∂L/∂ŷ',
      '② 誤差乘上 g\'(z₂) 與前一層輸出 h，算出 w₂ 的梯度 ∂L/∂w₂',
      '③ 誤差跨越橋樑 w₂ 往回傳給隱藏層：∂L/∂h = δ₂ × w₂',
      '④ 再乘上 f\'(z₁) 與輸入 x，得出第一層權重的梯度 ∂L/∂w₁！'
    ];

    const advance = step => {
      state.demoStep = step;
      $('demoMessage').textContent = messages[step];
      renderComputeGraph(computeBackprop());
      if (step < 4) {
        state.demoTimer = setTimeout(() => advance(step + 1), 1250);
      } else {
        state.demoTimer = setTimeout(() => {
          state.demoStep = 0;
          renderComputeGraph(computeBackprop());
        }, 2200);
      }
    };
    advance(1);
  }

  /**
   * 統一刷新全頁顯示
   */
  function renderAll() {
    const res = computeBackprop();
    renderComputeGraph(res);
    renderChainCards(res);
    renderControls();
    renderHistoryTable();
    renderLossPlot();
  }

  /**
   * 綁定所有互動事件
   */
  function init() {
    $('modeSelect').addEventListener('change', event => {
      loadMode(event.target.value);
    });

    $('demoBackpropBtn').addEventListener('click', startDemoAnimation);

    $('stepBtn').addEventListener('click', () => {
      stopDemoAnimation();
      applyOneUpdate(true);
      $('demoMessage').textContent = `已完成第 ${state.stepCount} 步更新：w₁ 與 w₂ 已往下降方向移動！`;
      renderAll();
    });

    $('train10Btn').addEventListener('click', () => {
      stopDemoAnimation();
      for (let i = 0; i < 10; i++) {
        applyOneUpdate(true);
      }
      $('demoMessage').textContent = `已完成連續 10 步訓練（目前共 ${state.stepCount} 步），請看誤差大幅下降！`;
      renderAll();
    });

    $('resetBtn').addEventListener('click', () => {
      loadMode(state.mode);
      $('demoMessage').textContent = '已重設為初始參數，可重新開始實驗。';
    });

    // 點擊圖中第一層 / 第二層模組可切換聚焦與座標圖
    const focusParam = key => {
      state.focusParam = key;
      if (state.plotMode !== 'history') {
        state.plotMode = key;
      }
      renderAll();
    };

    [$('groupW1'), $('groupW2')].forEach(el => {
      el.addEventListener('click', () => focusParam(el.dataset.focus));
      el.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          focusParam(el.dataset.focus);
        }
      });
    });

    // 座標圖切換分頁
    [$('plotW1Btn'), $('plotW2Btn'), $('plotHistoryBtn')].forEach(btn => {
      btn.addEventListener('click', () => {
        state.plotMode = btn.dataset.plot;
        if (state.plotMode === 'w1' || state.plotMode === 'w2') {
          state.focusParam = state.plotMode;
        }
        renderAll();
      });
    });

    // 滑桿即時連動
    [
      ['inputX', 'x'],
      ['targetY', 'y'],
      ['learningRate', 'lr'],
      ['w1Slider', 'w1'],
      ['w2Slider', 'w2'],
      ['b1Slider', 'b1'],
      ['b2Slider', 'b2']
    ].forEach(([id, field]) => {
      $(id).addEventListener('input', event => {
        stopDemoAnimation();
        state[field] = Number(event.target.value);
        if (field === 'w1' || field === 'w2') {
          state.focusParam = field;
          if (state.plotMode !== 'history') state.plotMode = field;
        }
        renderAll();
      });
    });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(renderLossPlot, 180);
    });

    loadMode('relu-linear');
  }

  document.addEventListener('DOMContentLoaded', () => {
    try {
      init();
    } catch (error) {
      console.error('Backprop 互動頁面初始化失敗：', error);
    }
  });
})();
