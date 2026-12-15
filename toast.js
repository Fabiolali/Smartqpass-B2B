// 每筆成功提示獨立計時；新提示在相同位置覆蓋既有提示。
export function createSuccessToasts(container, { message = '核銷成功', iconSrc = 'assets/toast-check.svg', variant = '', theme = 'light' } = {}) {
  const stack = document.createElement('div');
  stack.className = 'toast-stack';
  stack.setAttribute('aria-live', 'polite');
  stack.setAttribute('aria-relevant', 'additions');
  container.append(stack);
  const image = new Image();
  image.src = iconSrc;
  const ready = image.decode().catch(() => {});
  const timers = new Set();
  let generation = 0;
  function later(callback, delay) {
    const timer = setTimeout(() => { timers.delete(timer); callback(); }, delay);
    timers.add(timer);
  }
  return {
    async show() {
      const currentGeneration = generation;
      await ready;
      if (generation !== currentGeneration) return;
      const toast = document.createElement('div');
      toast.className = `success-toast toast-${theme} ${variant}`;
      const icon = image.cloneNode();
      icon.alt = '';
      icon.width = 28;
      icon.height = 28;
      const text = document.createElement('span');
      text.textContent = message;
      toast.append(icon, text);
      stack.append(toast);
      later(() => {
        toast.classList.add('leaving');
        toast.addEventListener('animationend', (event) => {
          if (event.animationName === 'toast-exit') toast.remove();
        });
        // 背景分頁或動畫事件未觸發時的清理保底。
        later(() => toast.remove(), 650);
      }, 2000);
    },
    clear() {
      generation++;
      timers.forEach(clearTimeout);
      timers.clear();
      stack.replaceChildren();
    },
  };
}

