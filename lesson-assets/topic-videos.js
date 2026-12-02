(() => {
  class TopicVideos extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;

      const videos = [...this.querySelectorAll(':scope > a')].flatMap(link => {
        const url = new URL(link.href);
        const id = url.searchParams.get('v');
        if (url.origin !== 'https://www.youtube.com' || url.pathname !== '/watch' || !/^[\w-]{11}$/.test(id ?? '')) return [];
        return [{ id, href: link.href, title: link.textContent.trim() }];
      });
      if (!videos.length) return;

      const shadow = this.attachShadow({ mode: 'open' });
      shadow.innerHTML = `
        <style>
          :host { display: block; margin-top: 20px; }
          section {
            padding: clamp(14px, 2.2vw, 24px);
            border: 1px solid var(--line, rgba(127, 127, 127, .4));
            border-radius: 16px;
          }
          h2 { margin: 0 0 14px; font-size: 1.25rem; }
          ::slotted(p) { margin: 0 0 14px; }
          .grid { display: grid; gap: 20px; }
          article { position: relative; min-width: 0; }
          h3 { margin: 0 0 8px; font-size: 1rem; }
          iframe {
            display: block;
            box-sizing: border-box;
            width: 100%;
            height: auto;
            min-height: 200px;
            aspect-ratio: 16 / 9;
            background: var(--bg, #121821);
            border: 1px solid var(--line, rgba(127, 127, 127, .4));
            border-radius: 10px;
            pointer-events: none;
          }
          a { display: inline-block; margin-top: 8px; color: inherit; text-underline-offset: 3px; }
          a::after { content: ''; position: absolute; inset: 0; border-radius: 10px; }
          a:focus-visible::after { outline: 2px solid currentColor; outline-offset: 4px; }
          @media (min-width: 760px) {
            .grid.multiple { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          }
        </style>
        <section aria-labelledby="title">
          <h2 id="title">延伸影片</h2>
          <slot name="intro"></slot>
          <div class="grid"></div>
        </section>
        <template>
          <article>
            <h3 hidden></h3>
            <iframe loading="lazy" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1" aria-hidden="true" inert></iframe>
            <a target="_blank" rel="noopener noreferrer">在 YouTube 開啟新分頁 <span aria-hidden="true">↗</span></a>
          </article>
        </template>`;

      const grid = shadow.querySelector('.grid');
      grid.classList.toggle('multiple', videos.length > 1);
      const template = shadow.querySelector('template');
      for (const { id, href, title } of videos) {
        const item = template.content.firstElementChild.cloneNode(true);
        const heading = item.querySelector('h3');
        heading.hidden = videos.length === 1;
        heading.textContent = title;
        const preview = item.querySelector('iframe');
        preview.src = `https://www.youtube-nocookie.com/embed/${id}?controls=0`;
        preview.title = `${title}預覽`;
        const link = item.querySelector('a');
        link.href = href;
        link.setAttribute('aria-label', `在 YouTube 開啟新分頁觀看${title}`);
        grid.append(item);
      }
    }
  }

  customElements.define('topic-videos', TopicVideos);
})();
