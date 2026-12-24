import { API_CONFIG, getAccountInfo, changeAccountPassword } from './api.js';
import { confirmAction } from './ui.js';
import { createSuccessToasts } from './toast.js';
import { validatePasswordChange, passwordChangeIsValid } from './account-validation.js';

if (!sessionStorage.getItem('smartqpass.merchant.session')) window.location.replace('index.html');
const $ = selector => document.querySelector(selector);
const form = $('#password-form'), fields = $('#password-fields'), submit = $('#change-password'), message = $('#account-message');
const inputs = { currentPassword: $('#current-password'), newPassword: $('#new-password'), confirmPassword: $('#confirm-password') };
const labels = { 'current-password': '舊密碼', 'new-password': '新密碼', 'confirm-password': '再次輸入新密碼' };
const toggles = [...document.querySelectorAll('[data-password]')];
const touched = new Set();
let ready = false, saving = false, leaving = false, checkingLeave = false, composing = false;
const values = () => Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.value]));
const dirty = () => Object.values(inputs).some(input => !!input.value);
const toast = createSuccessToasts($('.account-content'), { message: API_CONFIG.demoMode ? '修改成功（展示）' : '密碼修改成功', iconSrc: 'assets/Icon-checkcircle.svg', variant: 'account-toast' });
function showError(key, error) {
  const input = inputs[key], element = $(`#${input.id}-error`);
  input.setAttribute('aria-invalid', String(!!error)); element.textContent = error; element.hidden = !error;
}
function sync() {
  const errors = validatePasswordChange(values());
  for (const key of Object.keys(inputs)) if (touched.has(key)) showError(key, errors[key]);
  submit.disabled = !ready || saving || composing || !passwordChangeIsValid(values());
}
function resetPasswords() {
  form.reset(); touched.clear();
  for (const key of Object.keys(inputs)) { inputs[key].type = 'password'; showError(key, ''); }
  for (const button of toggles) {
    button.setAttribute('aria-pressed', 'false'); button.setAttribute('aria-label', `顯示${labels[button.dataset.password]}`);
    button.querySelector('[data-eye="hidden"]').hidden = false;
    button.querySelector('[data-eye="visible"]').hidden = true;
  }
  sync();
}
const iconsReady = Promise.allSettled(toggles.flatMap(button => [...button.querySelectorAll('img')].map(image => image.decode()))).then(() => { toggles.forEach(button => { button.disabled = false; }); });
for (const button of toggles) button.addEventListener('click', () => {
  const input = document.getElementById(button.dataset.password);
  const start = input.selectionStart, end = input.selectionEnd;
  const visible = input.type === 'password'; input.type = visible ? 'text' : 'password';
  button.setAttribute('aria-pressed', String(visible)); button.setAttribute('aria-label', `${visible ? '隱藏' : '顯示'}${labels[input.id]}`);
  button.querySelector('[data-eye="hidden"]').hidden = visible;
  button.querySelector('[data-eye="visible"]').hidden = !visible;
  input.focus({ preventScroll: true }); input.setSelectionRange(start, end);
});
for (const [key, input] of Object.entries(inputs)) {
  input.addEventListener('input', () => { message.hidden = true; sync(); });
  input.addEventListener('blur', () => { if (input.value || dirty()) touched.add(key); sync(); });
  input.addEventListener('compositionstart', () => { composing = true; sync(); });
  input.addEventListener('compositionend', () => { composing = false; sync(); });
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled || !passwordChangeIsValid(values())) return;
  saving = true; fields.disabled = true; submit.textContent = '修改中…'; message.hidden = true; sync();
  try {
    const { currentPassword, newPassword } = values();
    await changeAccountPassword({ currentPassword, newPassword });
    resetPasswords(); toast.show();
    if (API_CONFIG.demoMode) { message.textContent = '目前為展示模式，未變更實際登入密碼'; message.dataset.kind = 'info'; message.hidden = false; }
  } catch (error) {
    if (error.field && inputs[error.field]) showError(error.field, error.message);
    else { message.textContent = error.name === 'TimeoutError' ? '連線逾時，請稍後再試。' : error.message; message.dataset.kind = 'error'; message.hidden = false; }
  } finally { saving = false; fields.disabled = false; submit.textContent = '確定修改'; submit.disabled = !ready || composing || !passwordChangeIsValid(values()); }
});
async function mayLeave() {
  if (saving || checkingLeave) return false;
  if (!dirty()) return true;
  checkingLeave = true;
  try { return await confirmAction('尚未儲存修改', '是否要離開此頁面？', '離開', true, false, { compact: true }); }
  finally { checkingLeave = false; }
}
document.querySelectorAll('.sidebar a, #back-settings').forEach(link => link.addEventListener('click', async event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault(); if (!await mayLeave()) return;
  leaving = true; resetPasswords(); window.location.assign(link.href);
}));
$('#logout')?.addEventListener('click', async () => {
  const changed = dirty(); if (!await mayLeave()) return;
  if (!changed && !await confirmAction('確認登出', '是否登出攤商後台？')) return;
  leaving = true; resetPasswords(); sessionStorage.removeItem('smartqpass.merchant.session'); sessionStorage.removeItem('smartqpass.merchant.loginAccount'); window.location.replace('index.html');
});
window.addEventListener('beforeunload', event => { if (!leaving && (dirty() || saving)) { event.preventDefault(); event.returnValue = ''; } });
window.addEventListener('pagehide', () => { resetPasswords(); toast.clear(); });
window.addEventListener('pageshow', event => { if (event.persisted) { leaving = false; resetPasswords(); message.hidden = true; } });
try {
  const account = await getAccountInfo(); $('#login-account').value = account.account;
  await iconsReady; ready = true; fields.disabled = false; sync();
} catch (error) { message.textContent = error.message; message.dataset.kind = 'error'; message.hidden = false; }
