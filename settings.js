import { getMerchantProfile, publishMerchantProfile } from './api.js';
import { confirmAction } from './ui.js';
import { createSuccessToasts } from './toast.js';

if (!sessionStorage.getItem('smartqpass.merchant.session')) window.location.replace('index.html');
const form = document.querySelector('#settings-form');
const name = document.querySelector('#merchant-name');
const booth = document.querySelector('#booth-number');
const publish = document.querySelector('#publish');
const message = document.querySelector('#settings-message');
const toast = createSuccessToasts(document.querySelector('.settings-content'), { message: '發布更新成功', iconSrc: 'assets/Icon-checkcircle.svg', variant: 'publish-toast' });
let baseline;
let saving = false;
let submitted = false;
const values = () => ({ merchantName: name.value, boothNumber: booth.value });
const isDirty = () => !!baseline && JSON.stringify(values()) !== JSON.stringify(baseline);
function syncButton() { publish.disabled = !baseline || saving || !isDirty(); }
function validate(input, errorId, label) {
  const valid = !!input.value.trim();
  input.setAttribute('aria-invalid', String(!valid));
  const error = document.querySelector(errorId);
  error.hidden = valid;
  error.textContent = valid ? '' : `請輸入${label}`;
  return valid;
}
function validateForm() {
  const validName = validate(name, '#merchant-error', '攤商名稱');
  const validBooth = validate(booth, '#booth-error', '攤位編號');
  return validName && validBooth;
}
form.addEventListener('input', () => { syncButton(); message.hidden = true; if (submitted) validateForm(); });
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (publish.disabled) return;
  submitted = true;
  if (!validateForm()) { form.querySelector('[aria-invalid="true"]').focus(); return; }
  saving = true;
  syncButton();
  name.disabled = booth.disabled = true;
  publish.textContent = '發布中…';
  try {
    const saved = await publishMerchantProfile({ merchantName: name.value.trim(), boothNumber: booth.value.trim() });
    name.value = saved.merchantName;
    booth.value = saved.boothNumber;
    baseline = values();
    message.hidden = true;
    toast.show();
  } catch (error) { message.textContent = error.message; message.hidden = false; }
  finally { saving = false; name.disabled = booth.disabled = false; publish.textContent = '發布更新'; syncButton(); }
});
let leaving = false;
let checkingLeave = false;
function discardChanges() {
  if (baseline) {
    name.value = baseline.merchantName;
    booth.value = baseline.boothNumber;
  }
  submitted = false;
  for (const [input, errorId] of [[name, '#merchant-error'], [booth, '#booth-error']]) {
    input.removeAttribute('aria-invalid');
    document.querySelector(errorId).hidden = true;
  }
  syncButton();
}
async function mayLeave() {
  if (saving || checkingLeave) return false;
  if (!isDirty()) return true;
  checkingLeave = true;
  try {
    return await confirmAction('尚未發布更新', '是否要離開此頁面？', '確定', true, false, { compact: true });
  } finally { checkingLeave = false; }
}
document.querySelectorAll('.sidebar a').forEach(link => link.addEventListener('click', async event => {
  event.preventDefault();
  if (!await mayLeave()) return;
  discardChanges();
  leaving = true;
  window.location.assign(link.href);
}));
document.querySelector('#logout').addEventListener('click', async () => {
  const dirty = isDirty();
  if (!await mayLeave()) return;
  if (!dirty && !await confirmAction('確認登出', '是否登出攤商後台？')) return;
  discardChanges();
  leaving = true;
  sessionStorage.removeItem('smartqpass.merchant.session');
  window.location.replace('index.html');
});
window.addEventListener('beforeunload', event => {
  if (!leaving && (isDirty() || saving)) {
    event.preventDefault();
    event.returnValue = '';
  }
});
window.addEventListener('pagehide', () => { toast.clear(); discardChanges(); });
window.addEventListener('pageshow', event => { if (event.persisted) { leaving = false; discardChanges(); } });
try {
  const profile = await getMerchantProfile();
  name.value = profile.merchantName;
  booth.value = profile.boothNumber;
  baseline = values();
  name.disabled = booth.disabled = false;
  syncButton();
} catch (error) { message.textContent = error.message; message.hidden = false; }
// QR 工具使用已發布資訊，另開頁面不影響尚未儲存的表單。
document.querySelectorAll('[data-qr-mode]').forEach(button=>button.addEventListener('click',()=>{
 let queue;try{queue=JSON.parse(sessionStorage.getItem('smartqpass.demo.queue')||'null')}catch{}
 const query=new URLSearchParams({from:'settings',mode:button.dataset.qrMode,name:baseline?.merchantName||'ASES',booth:baseline?.boothNumber||'A-13',number:String(queue?.currentNumber??30)});
 window.open(`qr.html?${query}`,'_blank','noopener');
}));

