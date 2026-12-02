(() => {
  class TopicFooter extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;

      const page = new URL(window.location.href);
      const topic = page.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '').split('/').pop();
      const map = new URL('../aimap/index.html', page);
      map.searchParams.set('topic', decodeURIComponent(topic));
      const catalog = new URL('../index.html#course-index', page);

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
          a:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
          @media (max-width: 600px) {
            nav { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            span { grid-column: 1 / -1; grid-row: 1; }
            a:first-child, a:last-child { justify-self: stretch; }
          }
        </style>
        <footer>
          <nav aria-label="教材導覽">
            <a>← 回 AI 學習地圖</a>
            <span>楠梓高中 AI 人工智慧概論課程</span>
            <a>回互動單元總覽 →</a>
          </nav>
        </footer>`;
      const [mapLink, catalogLink] = shadow.querySelectorAll('a');
      mapLink.href = map.href;
      catalogLink.href = catalog.href;
    }
  }

  customElements.define('topic-footer', TopicFooter);
})();
