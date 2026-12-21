import { getMerchantProfile } from './api.js';
import { bindLogout } from './ui.js';
if (!sessionStorage.getItem('smartqpass.merchant.session')) window.location.replace('index.html');
bindLogout();
const message = document.querySelector('#settings-message');
const buttons = [...document.querySelectorAll('[data-qr-mode]')];
let profile;
buttons.forEach(button => {
 button.disabled = true;
 button.addEventListener('click', () => {
  let queue;
  try { queue = JSON.parse(sessionStorage.getItem('smartqpass.demo.queue') || 'null'); } catch {}
  const query = new URLSearchParams({from:'settings',mode:button.dataset.qrMode,name:profile.merchantName||'ASES',booth:profile.boothNumber||'A-13',number:String(queue?.currentNumber??30)});
  window.open('qr.html?'+query, '_blank', 'noopener');
 });
});
try { profile = await getMerchantProfile(); buttons.forEach(button => { button.disabled = false; }); }
catch(error) { message.textContent = error.message; message.hidden = false; }
