import { bindLogout, confirmAction } from './ui.js';
import { createResultPopup, preloadResultIcons } from './result-popup.js';
import { createSuccessToasts } from './toast.js';
import { showCheckinResult } from './checkin-results.js';
import { API_CONFIG } from './api.js';

if (!sessionStorage.getItem('smartqpass.merchant.session')) window.location.replace('index.html');
const video = document.querySelector('#camera-preview');
const prompt = document.querySelector('#camera-prompt');
const title = document.querySelector('#camera-title');
const message = document.querySelector('#camera-message');
const button = document.querySelector('#enable-camera');

const resultPopup = createResultPopup(document.querySelector('.camera-area'));
const successToasts = createSuccessToasts(document.querySelector('.camera-area'));
const guide = document.querySelector('#scanner-guide');
// 後端核銷成功後呼叫；不要在只讀取到 QR Code 時觸發成功。
export function presentCheckinResult(code) {
  if (code === 'SUCCESS') {
    resultPopup.hide({ restoreFocus: false });
    successToasts.show();
    return true;
  }
  return showCheckinResult(resultPopup, code);
}
document.querySelector('#test-actions').hidden = !API_CONFIG.demoMode;
document.querySelectorAll('[data-test-result]').forEach(button => button.addEventListener('click', () => {
  if (API_CONFIG.demoMode) presentCheckinResult(button.dataset.testResult);
}));
preloadResultIcons(['assets/camera-slash.svg']);
let stream = null;
let requesting = false;
let generation = 0;
const cameraEnabledKey = 'smartqpass.camera.enabled';
let previouslyEnabled = false;
try { previouslyEnabled = localStorage.getItem(cameraEnabledKey) === 'true'; } catch {}

function stopCamera() {
  generation++;
  if (stream) stream.getTracks().forEach(track => track.stop());
  stream = null;
  video.srcObject = null;
  video.hidden = true;

  guide.hidden = true;
  successToasts.clear();
}
function showError(heading, text) {
  title.textContent = heading;
  message.textContent = text;
  prompt.hidden = false;
  button.textContent = '重試';
}
async function enableCamera() {
  if (requesting) return;
  resultPopup.hide({ restoreFocus: false });
  requesting = true;
  button.disabled = true;
  button.textContent = '等待相機授權…';
  const requestGeneration = ++generation;
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      showError('無法使用相機', window.isSecureContext ? '此瀏覽器不支援相機功能，請改用支援相機的瀏覽器。' : '相機需要安全連線，請使用 HTTPS 或本機 localhost 開啟網站。');
      return;
    }
    const acquired = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    if (requestGeneration !== generation || document.hidden) {
      acquired.getTracks().forEach(track => track.stop());
      return;
    }
    stream = acquired;
    video.srcObject = stream;
    video.hidden = false;
    await video.play();
    if (requestGeneration !== generation || !stream) return;
    previouslyEnabled = true;
    try { localStorage.setItem(cameraEnabledKey, 'true'); } catch {}
    prompt.hidden = true;

    guide.hidden = false;
    for (const track of stream.getVideoTracks()) {
      track.addEventListener('ended', () => {
        stopCamera();
        showError('相機已中斷', '相機連線已中斷，請確認裝置與網站的相機權限後重試。');
      }, { once: true });
    }
  } catch (error) {
    stopCamera();
    if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError' || error.name === 'SecurityError') {
      previouslyEnabled = false;
      try { localStorage.removeItem(cameraEnabledKey); } catch {}
      showError('相機權限未開啟', '請到瀏覽器的網站設定允許相機，再按「重試」。');
      resultPopup.show({
        iconSrc: 'assets/camera-slash.svg',
        title: '需要相機權限才能掃碼',
        description: '瀏覽器目前無法使用相機，請到瀏覽器的網站設定允許相機後重新嘗試。',
        buttonText: '重新嘗試',
        onConfirm: enableCamera,
      });
    } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
      showError('沒有可用相機', '未偵測到可用相機，請連接相機或改用有相機的裝置後重試。');
    } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
      showError('無法啟動相機', '相機可能正由其他應用程式使用，請關閉其他相機程式後重試。');
    } else {
      showError('相機啟動失敗', '無法顯示相機預覽，請確認裝置與瀏覽器設定後重試。');
    }
  } finally {
    requesting = false;
    button.disabled = false;
    if (!stream) button.textContent = '重試';
  }
}
button.addEventListener('click', enableCamera);
bindLogout(stopCamera);
window.addEventListener('pagehide', stopCamera);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopCamera();
    showError('相機已暫停', '回到此頁後，請按「重試」重新啟用相機。');
  } else if (previouslyEnabled && !stream) {
    enableCamera();
  }
});

async function autoStartCamera() {
  if (!sessionStorage.getItem('smartqpass.merchant.session') || document.hidden || stream || requesting) return;
  let permission;
  try { permission = await navigator.permissions?.query({ name: 'camera' }); } catch { /* Safari 等不支援查詢時使用成功啟用紀錄 */ }
  if (permission?.state === 'denied') {
    previouslyEnabled = false;
    try { localStorage.removeItem(cameraEnabledKey); } catch {}
    return;
  }
  if (permission?.state === 'granted' || previouslyEnabled) enableCamera();
}
window.addEventListener('pageshow', event => { if (event.persisted) autoStartCamera(); });
autoStartCamera();

