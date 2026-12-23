(() => {
  // 上一課／下一課的順序，須與 aimap/script.js 的學習地圖一致（tests/aimap.test.js 會檢查）。
  const lessons = [
    ['AIOverview', 'AI、機器學習、深度學習與生成式 AI'],
    ['TaskTypes', '分類、回歸、分群、生成與決策'],
    ['model', '什麼是模型'],
    ['AIPipeline', 'AI 系統的完整流程'],
    ['DataBasics', '樣本、特徵、標籤與資料型態'],
    ['DataCollection', '資料蒐集與標註'],
    ['DataQuality', '缺失值、重複資料與抽樣偏差'],
    ['DataSplit', '資料分割與資料洩漏'],
    ['CgEncoding', '類別編碼'],
    ['FeatureScaling', '特徵縮放'],
    ['KNN', 'KNN 最近鄰'],
    ['DecisionTree', '決策樹'],
    ['Matrix', '混淆矩陣與指標'],
    ['Imbalance', '類別不平衡與分類門檻'],
    ['Fairness', '群組偏差與模型公平性'],
    ['LinearRegration', '線性回歸'],
    ['RegressionMetrics', 'MAE 與 MSE'],
    ['LossFun', '損失函數'],
    ['GradientDescent', '梯度下降'],
    ['FIT', '過擬合與欠擬合'],
    ['L1L2', 'L1/L2 正則化'],
    ['LogisticRegression', '邏輯回歸'],
    ['RandomForest', '隨機森林'],
    ['SVM', 'SVM 支援向量機'],
    ['KMeans', 'K-Means 分群'],
    ['ClassificationVsClustering', '分類與分群的差別'],
    ['DimenRedu', '資料降維'],
    ['PCA', 'PCA 主成分分析'],
    ['Perceptron', '感知器'],
    ['ActFun', '激活函數'],
    ['MLP', 'MLP 多層感知器'],
    ['Backprop', '反向傳播'],
    ['Pixels', '像素與影像資料'],
    ['CNN', 'CNN 卷積層'],
    ['CNN_Pooling', 'CNN 池化層'],
    ['Token', 'Tokenizer 分詞'],
    ['Embedding', 'Embedding 詞嵌入'],
    ['Attention', 'Self-Attention'],
    ['NextToken', '預測下一個 Token'],
    ['PromptVerification', '提示語與生成結果查證'],
    ['Hallucination', '幻覺與模型限制'],
    ['RLBasics', '智能體、環境、行動與獎勵'],
    ['RLearning', 'Q-Learning'],
    ['ExploreExploit', '探索與利用'],
    ['ProjectEthics', '專題問題與資料倫理'],
    ['ModelSelection', '模型選擇與成果呈現'],
    ['PrivacyCopyrightFairness', '隱私、著作權與公平性'],
    ['Monitoring', '部署後監測與持續改善']
  ];

  class TopicFooter extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;

      const page = new URL(window.location.href);
      const topic = page.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '').split('/').pop();
      const map = new URL('../aimap/index.html', page);
      map.searchParams.set('topic', decodeURIComponent(topic));
      const catalog = new URL('../index.html#course-index', page);

      const index = lessons.findIndex(([id]) => id === decodeURIComponent(topic));
      const lessonLink = (lesson, rel, label) => lesson
        ? `<a rel="${rel}" href="../${lesson[0]}/index.html"><small>${label}</small>${lesson[1]}</a>`
        : '<span></span>';
      const sequence = index === -1 ? '' : `
          <nav class="sequence" aria-label="上一課與下一課">
            ${lessonLink(lessons[index - 1], 'prev', '← 上一課')}
            ${lessonLink(lessons[index + 1], 'next', '下一課 →')}
          </nav>`;

      const shadow = this.attachShadow({ mode: 'open' });
      shadow.innerHTML = `
        <style>
          :host { display: block; margin-top: 24px; font-size: .875rem; }
          nav {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            align-items: center;
            gap: 10px;
            border-top: 1px solid rgba(127, 127, 127, .4);
            padding: 14px 0 0;
            text-align: center;
          }
          a {
            display: inline-flex;
            justify-content: center;
            align-items: center;
            min-height: 44px;
            box-sizing: border-box;
            padding: 7px 13px;
            border: 1px solid currentColor;
            border-radius: 999px;
            color: inherit;
            font-weight: 600;
            text-decoration: none;
          }
          a:first-child { justify-self: start; }
          a:last-child { justify-self: end; }
          a:hover { text-decoration: underline; }
          .sequence {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            border-top: 0;
            padding: 0 0 14px;
          }
          .sequence a {
            flex-direction: column;
            width: 100%;
            padding: 12px 18px;
            border-radius: 14px;
            font-size: 1rem;
          }
          .sequence small { font-size: .8rem; font-weight: 400; }
          a:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
          @media (max-width: 600px) {
            nav { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .hub span { grid-column: 1 / -1; grid-row: 1; }
            a:first-child, a:last-child { justify-self: stretch; }
          }
        </style>
        <footer>${sequence}
          <nav class="hub" aria-label="教材導覽">
            <a>← 回 AI 學習地圖</a>
            <span>楠梓高中 AI 人工智慧概論課程</span>
            <a>回互動單元總覽 →</a>
          </nav>
        </footer>`;
      const [mapLink, catalogLink] = shadow.querySelectorAll('.hub a');
      mapLink.href = map.href;
      catalogLink.href = catalog.href;
    }
  }

  customElements.define('topic-footer', TopicFooter);
})();
