// 掃碼區共用結果模板；內容以純文字設定，不插入外部 HTML。
const iconCache = new Map();
export function preloadResultIcons(sources) {
  return Promise.all(sources.map(src => {
    if (!iconCache.has(src)) {
      const image = new Image();
      image.src = src;
      const ready = image.decode().then(() => image).catch(() => {
        iconCache.delete(src);
        return null;
      });
      iconCache.set(src, ready);
    }
    return iconCache.get(src);
  }));
}

export function createResultPopup(container) {
  const overlay = document.createElement('div');
  overlay.className = 'result-overlay';
  overlay.hidden = true;
  overlay.innerHTML = '<section class="result-popup" role="dialog" aria-labelledby="result-title" aria-describedby="result-description"><div class="result-content"><div class="result-icon"><img alt=""></div><div class="result-copy"><h2 id="result-title"></h2><p id="result-description"></p></div></div><button type="button" class="submit-button result-action"></button></section>';
  container.append(overlay);
  let icon = overlay.querySelector('img');
  const action = overlay.querySelector('button');
  let previousFocus;
  let onAction;
  let revision = 0;
  function hide({ restoreFocus = true } = {}) {
    revision++;
    overlay.hidden = true;
    onAction = null;
    if (restoreFocus && previousFocus?.isConnected) previousFocus.focus();
  }
  action.addEventListener('click', () => {
    const callback = onAction;
    hide();
    callback?.();
  });
  return {
    async show({ iconSrc, iconBackground = '#d5e0ef', title, description, buttonText = '確定', onConfirm }) {
      const currentRevision = ++revision;
      if (overlay.hidden) previousFocus = document.activeElement;
      overlay.hidden = true;
      const [loadedIcon] = await preloadResultIcons([iconSrc]);
      if (currentRevision !== revision) return;
      // 換入已解碼的新節點，不沿用上一個 src 的畫面。
      const nextIcon = loadedIcon || document.createElement('img');
      nextIcon.alt = '';
      nextIcon.hidden = !loadedIcon;
      icon.replaceWith(nextIcon);
      icon = nextIcon;
      overlay.querySelector('.result-icon').style.backgroundColor = iconBackground;
      overlay.querySelector('#result-title').textContent = title.replace(/。+$/u, '');
      overlay.querySelector('#result-description').textContent = description.replace(/。+$/u, '');
      action.textContent = buttonText;
      onAction = onConfirm;
      overlay.hidden = false;
      action.focus({ preventScroll: true });
    },
    hide,
  };
}

