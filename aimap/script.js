(() => {
  // Every topic links to a standalone lesson page.
  const stages = [
    ['起點 · 1 節', '認識 AI：從生活問題出發',
      '區分人工智慧、機器學習、深度學習與生成式 AI，認識常見的 AI 任務，以及模型如何產生答案。',
      '比較推薦影片、照片辨識與聊天機器人：各需要什麼輸入，會產生什麼輸出？',
      '這個問題適合交給 AI 嗎？為什麼？',
      [['AI、機器學習、深度學習與生成式 AI', '../AIOverview/index.html'], ['分類、回歸、分群、生成與決策', '../TaskTypes/index.html'], ['什麼是模型', '../model/index.html'], ['AI 系統的完整流程', '../AIPipeline/index.html']]],
    ['資料概念 · 1–2 節', '認識資料：模型學習的材料',
      '理解資料集、樣本、特徵、標籤、資料型態與資料品質。',
      '用生活化資料表指出特徵與標籤，再找出缺失值、重複資料和偏差。',
      '若資料沒有涵蓋所有人，模型的結果可能受什麼影響？',
      [['樣本、特徵、標籤與資料型態', '../DataBasics/index.html'], ['資料蒐集與標註', '../DataCollection/index.html'], ['缺失值、重複資料與抽樣偏差', '../DataQuality/index.html']]],
    ['資料處理 · 1–2 節', '整理資料：先準備，再學習',
      '分清訓練、驗證、測試的用途；練習類別編碼與特徵縮放，避免資料洩漏。',
      '比較先分割與先縮放兩種流程；把文字類別轉成模型可使用的形式。',
      '測試資料為什麼要保留到最後？',
      [['資料分割與資料洩漏', '../DataSplit/index.html'], ['類別編碼', '../CgEncoding/index.html'], ['特徵縮放', '../FeatureScaling/index.html']]],
    ['監督式學習 · 1–2 節', '第一個模型：學會分類',
      '從 KNN 的鄰近例子與決策樹的條件分支，建立分類與決策邊界的直覺。',
      '先猜 K 值和樹的深度會如何改變分類結果，再調整參數驗證。',
      'KNN 和決策樹各根據什麼做判斷？',
      [['KNN 最近鄰', '../KNN/index.html'], ['決策樹', '../DecisionTree/index.html']]],
    ['模型評估 · 1–2 節', '評估分類：看懂模型犯的錯',
      '由混淆矩陣理解準確率、精確率、召回率與 F1，再討論閾值、類別不平衡及公平性。',
      '手算小型混淆矩陣；比較醫療篩檢中漏判與誤判的代價。',
      '準確率很高，為何仍可能漏掉重要個案？',
      [['混淆矩陣與指標', '../Matrix/index.html'], ['類別不平衡與分類門檻', '../Imbalance/index.html'], ['群組偏差與模型公平性', '../Fairness/index.html']]],
    ['回歸 · 1–2 節', '數值預測：誤差從哪裡來？',
      '以線性回歸預測連續數值，認識預測誤差、MAE、MSE 與損失函數。',
      '拖動預測線，比較不同位置的誤差；用幾筆資料手算平均絕對誤差。',
      '分類與回歸的輸出有何不同？',
      [['線性回歸', '../LinearRegration/index.html'], ['MAE 與 MSE', '../RegressionMetrics/index.html'], ['損失函數', '../LossFun/index.html']]],
    ['優化 · 1–2 節', '模型怎麼學：調整與泛化',
      '由梯度下降理解參數更新，再觀察過擬合、欠擬合與正則化如何影響新資料表現。',
      '調整學習率及模型複雜度，記錄訓練結果和測試結果的差別。',
      '模型在訓練資料表現好，為何仍可能不可靠？',
      [['梯度下降', '../GradientDescent/index.html'], ['過擬合與欠擬合', '../FIT/index.html'], ['L1/L2 正則化', '../L1L2/index.html']]],
    ['模型家族 · 1–2 節', '進一步比較分類模型',
      '認識機率式分類、集成學習與最大間隔分類；比較模型選擇與問題特性的關係。',
      '比較三種模型的分類邊界，說明何時需要可解釋性或更穩定的預測。',
      '隨機森林為什麼要結合多棵樹？',
      [['邏輯回歸', '../LogisticRegression/index.html'], ['隨機森林', '../RandomForest/index.html'], ['SVM 支援向量機', '../SVM/index.html']]],
    ['非監督式學習 · 1 節', '沒有標籤：從資料中找群組',
      '用 K-Means 理解分群，辨認分群結果與有標籤分類的不同。',
      '先手動分群，再比較不同 K 值與初始位置的結果。',
      '為什麼分群結果不一定是唯一正確答案？',
      [['K-Means 分群', '../KMeans/index.html'], ['分類與分群的差別', '../ClassificationVsClustering/index.html']]],
    ['資料表示 · 1 節', '看見高維資料：降維與投影',
      '從資料投影理解維度、變異量及降維的用途，也辨認視覺化可能遺失的資訊。',
      '比較不同投影方向；討論二維圖上接近的點，原本是否一定接近。',
      'PCA 保留較多變異，是否代表保留所有重要資訊？',
      [['資料降維', '../DimenRedu/index.html'], ['PCA 主成分分析', '../PCA/index.html']]],
    ['神經網路 · 2 節', '從神經元走進深度學習',
      '依序理解權重與偏差、非線性激活、前向傳播，以及反向傳播如何更新參數。',
      '嘗試用單一感知器處理 XOR，再觀察多層網路和一次權重更新。',
      '如果每一層都只有線性運算，會遇到什麼限制？',
      [['感知器', '../Perceptron/index.html'], ['激活函數', '../ActFun/index.html'], ['MLP 多層感知器', '../MLP/index.html'], ['反向傳播', '../Backprop/index.html']]],
    ['電腦視覺 · 1 節', '讓模型看影像',
      '認識像素、卷積與池化，觀察影像特徵如何逐步形成。',
      '比較不同卷積濾鏡及池化方法，說明輸出保留了哪些資訊。',
      '卷積層與池化層各做了什麼？',
      [['像素與影像資料', '../Pixels/index.html'], ['CNN 卷積層', '../CNN/index.html'], ['CNN 池化層', '../CNN_Pooling/index.html']]],
    ['生成式 AI · 2 節', '語言模型如何生成文字？',
      '從 Token、向量與注意力，走到下一個 Token 預測；再討論提示語與內容查證。',
      '比較分詞結果與注意力焦點；調整生成溫度，再查核一段模型輸出的說法。',
      '回答流暢，為什麼不等於內容正確？',
      [['Tokenizer 分詞', '../Token/index.html'], ['Embedding 詞嵌入', '../Embedding/index.html'], ['Self-Attention', '../Attention/index.html'], ['預測下一個 Token', '../NextToken/index.html'], ['提示語與生成結果查證', '../PromptVerification/index.html'], ['幻覺與模型限制', '../Hallucination/index.html']]],
    ['強化學習 · 1 節', '從獎勵學習做決定',
      '認識智能體、環境、狀態、行動與獎勵，理解探索與利用的取捨。',
      '調整探索率，觀察智能體找到路徑的過程與結果。',
      '強化學習與先前的分類模型，學習訊號有何不同？',
      [['智能體、環境、行動與獎勵', '../RLBasics/index.html'], ['Q-Learning', '../RLearning/index.html'], ['探索與利用', '../ExploreExploit/index.html']]],
    ['統整實作 · 1–2 節', '完成一個可信的 AI 專題',
      '用一個真實問題串起資料、模型、指標與風險，練習說明 AI 方案為何可信。',
      '小組製作一頁專題：問題、資料來源、模型選擇、評估方式、可能錯誤與改善方法。',
      '如果模型給了答案，你要怎麼知道它值不值得相信？',
      [['專題問題與資料倫理', '../ProjectEthics/index.html'], ['模型選擇與成果呈現', '../ModelSelection/index.html'], ['隱私、著作權與公平性', '../PrivacyCopyrightFairness/index.html'], ['部署後監測與持續改善', '../Monitoring/index.html']]]
  ];

  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const list = document.getElementById('route-list');
  list.innerHTML = stages.map(([tag, title, summary, activity, check, topics], index) => {
    const number = String(index).padStart(2, '0');
    const variant = index === 0 ? ' stage-start' : index === 12 ? ' stage-featured' : index === stages.length - 1 ? ' stage-last' : '';
    const topicHtml = topics.map(([label, href]) => `<a href="${escapeHtml(href)}">${escapeHtml(label)} ↗</a>`).join('');
    return `<article class="stage${variant}" id="stage-${number}" data-stage="${number}">
      <div class="stage-rail"><span class="rail-dot"></span><span class="stage-number">${number}</span></div>
      <div class="stage-main"><div class="stage-top"><span class="stage-tag">${escapeHtml(tag)}</span></div>
        <h3>${escapeHtml(title)}</h3><p class="stage-summary">${escapeHtml(summary)}</p>
        <div class="stage-content"><div><span class="content-label">課堂任務</span><p>${escapeHtml(activity)}</p></div><div><span class="content-label">離堂檢核</span><p>${escapeHtml(check)}</p></div></div>
        <div class="resource-row"><span class="resource-label">學習主題</span><div class="resource-links">${topicHtml}</div></div>
      </div></article>`;
  }).join('');

  const topic = new URLSearchParams(window.location.search).get('topic');
  if (topic) {
    const href = `../${encodeURIComponent(topic)}/index.html`;
    const index = stages.findIndex(stage => stage[5].some(([, link]) => link === href));
    if (index !== -1) document.getElementById(`stage-${String(index).padStart(2, '0')}`).scrollIntoView();
  }

  document.getElementById('print-button').addEventListener('click', () => window.print());
})();
