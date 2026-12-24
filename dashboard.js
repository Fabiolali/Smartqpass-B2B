import { confirmAction, skipBatchReminder, resetBatchReminder, bindLogout } from './ui.js';
import { API_CONFIG, CALL_NUMBER_LIMIT, nextCallNumber, getDashboard, callNumbers, updateQueueSettings, getMerchantProfile } from './api.js';

if (!sessionStorage.getItem('smartqpass.merchant.session')) window.location.replace('index.html');
const $ = (selector) => document.querySelector(selector);
let state;
let busy = false;

if (API_CONFIG.demoMode) resetBatchReminder();
function render() {
  $('#merchant-name').textContent = state.merchantName;
  $('#booth').textContent = state.booth;
  $('#current-number').textContent = String(state.currentNumber).padStart(4, '0');
  $('#issued-count').textContent = state.issuedCount;
  $('#redeemed-count').textContent = state.redeemedCount;
  const status = $('#queue-status');
  status.classList.toggle('paused', !state.isOpen);
  status.querySelector('img').src = state.isOpen ? 'assets/status-dot.svg' : 'assets/status-dot-paused.svg';
  status.querySelector('span').textContent = state.isOpen ? '開放取號' : '暫停取號';
  for (const [selector, checked] of [['#open-switch', state.isOpen], ['#repeat-switch', state.allowRepeat]]) {
    $(selector).setAttribute('aria-checked', String(checked));

  }
  document.querySelectorAll('[data-increment]').forEach(button => { button.disabled = busy || state.currentNumber >= CALL_NUMBER_LIMIT; });
  $('#open-switch').disabled = busy;
  $('#repeat-switch').disabled = busy;
}
async function mutate(operation) {
  if (busy || !state) return;
  busy = true;
  render();
  try { state = await operation();  }
  catch (error) { console.error(error); }
  finally { busy = false; render(); }
}
document.querySelectorAll('[data-increment]').forEach(button => button.addEventListener('click', async () => {
  if (!state || busy || state.currentNumber >= CALL_NUMBER_LIMIT) return;
  const increment = Number(button.dataset.increment);
  const target = nextCallNumber(state.currentNumber, increment);
  if (increment > 1 && !skipBatchReminder() && !await confirmAction(`確認一次叫 ${increment} 號？`, `目前跳號將由 ${String(state.currentNumber).padStart(4, '0')} 推進到 ${String(target).padStart(4, '0')}`, '確定', true, true)) return;
  await mutate(() => callNumbers(increment));
}));
$('#open-switch').addEventListener('click', async () => {
  if (!state || busy) return;
  const isOpen = !state.isOpen;
  if (!await confirmAction(isOpen ? '開放取號' : '暫停取號', isOpen ? '開放後，參觀者可以領取整理券。' : '暫停後，參觀者將無法領取新券；已發票券仍可依叫號進場。')) return;
  await mutate(() => updateQueueSettings({ isOpen }));
});
$('#repeat-switch').addEventListener('click', () => {
  if (!state || busy) return;
  const allowRepeat = !state.allowRepeat;
  mutate(() => updateQueueSettings({ allowRepeat }));
});
document.querySelectorAll('[data-coming]').forEach(button => button.addEventListener('click', () => confirmAction(button.dataset.coming, '此頁面尚待提供設計，後續將接上完整操作流程。', '知道了', false)));
bindLogout();
try { state = await getDashboard(); render(); await refreshPublishedProfile(); }
catch (error) { console.error(error); document.querySelectorAll('[data-increment], .switch').forEach(button => { button.disabled = true; }); }
async function refreshPublishedProfile() {
  if (!state) return;
  try {
    const profile = await getMerchantProfile();
    state.merchantName = profile.merchantName;
    if (profile.boothNumber) state.booth = `${profile.boothNumber}攤位`;
    render();
  } catch (error) { console.error(error); }
}
window.addEventListener('pageshow', event => { if (event.persisted) refreshPublishedProfile(); });
window.addEventListener('storage', event => { if (event.key === 'smartqpass.demo.profile') refreshPublishedProfile(); });
