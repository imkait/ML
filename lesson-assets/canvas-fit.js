// 讓畫布跟著版面縮放（視窗縮放、平板直橫轉向）。
(() => {
  const baseSizes = new WeakMap();

  // 依目前版面重設畫布尺寸，回傳 CSS 像素的寬高。
  window.fitCanvas = canvas => {
    if (!baseSizes.has(canvas)) baseSizes.set(canvas, [canvas.width, canvas.height]);
    // 先還原成 HTML 原始尺寸再量測，否則會量到上一次寫死的大小。
    canvas.style.transition = 'none';
    canvas.style.width = '';
    canvas.style.height = '';
    [canvas.width, canvas.height] = baseSizes.get(canvas);
    const { width, height } = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height };
  };

  // 視窗寬度真的改變時才呼叫；平板網址列收合只改變高度，不處理。
  window.onLayoutResize = callback => {
    let lastWidth = window.innerWidth;
    let timer;
    window.addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (window.innerWidth === lastWidth) return;
        lastWidth = window.innerWidth;
        callback();
      }, 200);
    });
  };
})();
