import { createResultPopup, preloadResultIcons } from './result-popup.js';
import { CHECKIN_RESULTS, showCheckinResult } from './checkin-results.js';
import { createSuccessToasts } from './toast.js';

const popup = createResultPopup(document.querySelector('.camera-area'));
const toasts = createSuccessToasts(document.querySelector('.camera-area'));
document.querySelector('#preview-success').addEventListener('click', () => { popup.hide(); toasts.show(); });
document.querySelector('#preview-series').addEventListener('click', () => {
  popup.hide();
  toasts.show();
  setTimeout(() => toasts.show(), 400);
  setTimeout(() => toasts.show(), 800);
});
preloadResultIcons(Object.values(CHECKIN_RESULTS).map(result => result.iconSrc));
document.querySelectorAll('[data-result]').forEach(button => {
  button.addEventListener('click', () => showCheckinResult(popup, button.dataset.result));
});

