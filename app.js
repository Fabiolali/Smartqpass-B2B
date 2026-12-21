import { login } from './api.js';

const form = document.querySelector('#login-form');
const account = document.querySelector('#account');
const password = document.querySelector('#password');
const remember = document.querySelector('#remember');
const submit = document.querySelector('#submit');
const message = document.querySelector('#form-message');
const storageKey = 'smartqpass.merchant.account';
try { account.value = localStorage.getItem(storageKey) || ''; remember.checked = !!account.value; } catch { /* 可在停用儲存時登入 */ }

function validate(input) {
  const error = document.querySelector(`#${input.id}-error`);
  const valid = input === account ? !!input.value.trim() : !!input.value;
  input.setAttribute('aria-invalid', String(!valid));
  error.textContent = valid ? '' : `請輸入${input === account ? '帳號' : '密碼'}`;
  error.hidden = valid;
  return valid;
}
for (const input of [account, password]) {
  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') === 'true') validate(input);
    message.hidden = true;
  });
}
account.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault();
    password.focus();
  }
});
const passwordToggle = document.querySelector('#toggle-password');
const closedEye = passwordToggle.querySelector('[data-eye="closed"]');
const openEye = passwordToggle.querySelector('[data-eye="open"]');
// 兩張圖先載入並解碼，切換時只改可見性，不再更換 src。
Promise.allSettled([closedEye.decode(), openEye.decode()]).then(() => {
  passwordToggle.disabled = false;
});
passwordToggle.addEventListener('click', (event) => {
  const visible = password.type === 'password';
  password.type = visible ? 'text' : 'password';
  closedEye.hidden = visible;
  openEye.hidden = !visible;
  event.currentTarget.setAttribute('aria-pressed', String(visible));
  event.currentTarget.setAttribute('aria-label', visible ? '隱藏密碼' : '顯示密碼');
});
document.querySelector('#forgot-password').addEventListener('click', () => {
  document.querySelector('#support-info').focus();
  message.textContent = '請聯絡智序遊平台客服，由客服協助重設密碼。';
  message.dataset.kind = 'info';
  message.hidden = false;
});
remember.addEventListener('change', () => { if (!remember.checked) { try { localStorage.removeItem(storageKey); } catch {} } });
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  message.hidden = true;
  const valid = [account, password].map(validate);
  if (valid.includes(false)) { [account, password][valid.indexOf(false)].focus(); return; }
  try {
    if (remember.checked) localStorage.setItem(storageKey, account.value.trim());
    else localStorage.removeItem(storageKey);
  } catch { /* 記住帳號為選用功能，不儲存密碼 */ }
  submit.disabled = true;
  submit.textContent = '登入中…';
  try {
    const result = await login({ account: account.value.trim(), password: password.value }, { signal: AbortSignal.timeout(15000) });
    sessionStorage.setItem('smartqpass.merchant.session', 'active');
    sessionStorage.setItem('smartqpass.merchant.loginAccount', account.value.trim());
    message.textContent = '';

    form.dispatchEvent(new CustomEvent('merchant:login', { detail: result, bubbles: true }));
    window.location.assign('dashboard.html');
  } catch (error) {
    message.textContent = error.name === 'TimeoutError' ? '連線逾時，請稍後再試。' : error instanceof TypeError ? '連線失敗，請確認網路後再試。' : error.message;
    message.dataset.kind = 'error';
  } finally {
    message.hidden = !message.textContent;
    submit.disabled = false;
    submit.textContent = '登入';
  }
});
