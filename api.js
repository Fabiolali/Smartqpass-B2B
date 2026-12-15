// 後端接手：設定正式端點並關閉 demoMode。展示模式不傳送帳密。
export const API_CONFIG = { demoMode: true, loginUrl: null, dashboardUrl: null, profileUrl: null };

export async function login({ account, password }, { signal } = {}) {
  if (API_CONFIG.demoMode) return { demo: true };
  if (!API_CONFIG.loginUrl) throw new Error('登入服務尚未串接，請待後端設定 API 後再登入。');
  const response = await fetch(API_CONFIG.loginUrl, {
    method: 'POST', credentials: 'include', signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ account, password }),
  });
  if (!response.ok) {
    if (response.status === 401) throw new Error('帳號或密碼錯誤，請重新輸入。');
    if (response.status === 429) throw new Error('嘗試次數過多，請稍後再試。');
    throw new Error('目前無法登入，請稍後再試。');
  }
  return response.status === 204 ? null : response.json();
}

const demoKey = 'smartqpass.demo.queue';
const initialQueue = { merchantName: 'ASES', booth: 'A-13攤位', currentNumber: 30, issuedCount: 56, redeemedCount: 27, isOpen: true, allowRepeat: false };
async function dashboardRequest(action, payload = {}) {
  if (API_CONFIG.demoMode) {
    let state = { ...initialQueue };
    if (action !== 'get') {
      try { state = { ...state, ...JSON.parse(sessionStorage.getItem(demoKey) || 'null') }; } catch {}
    }
    if (action === 'call') state.currentNumber = Math.min(state.issuedCount, state.currentNumber + payload.increment);
    if (action === 'settings') Object.assign(state, payload);
    // 已發布資料優先於展示隊列的初始值；重新整理只重置叫號等測試資料。
    try {
      const profile = JSON.parse(localStorage.getItem('smartqpass.demo.profile'));
      if (profile) {
        state.merchantName = profile.merchantName;
        state.booth = `${profile.boothNumber}攤位`;
      }
    } catch {}
    sessionStorage.setItem(demoKey, JSON.stringify(state));
    return state;
  }
  if (!API_CONFIG.dashboardUrl) throw new Error('首頁 API 尚未設定。');
  const response = await fetch(`${API_CONFIG.dashboardUrl}${action === 'get' ? '' : '/' + action}`, {
    method: action === 'get' ? 'GET' : 'POST', credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...(action === 'get' ? {} : { body: JSON.stringify(payload) }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('操作失敗，請稍後重試。');
  return response.json();
}
export const getDashboard = () => dashboardRequest('get');
export const callNumbers = (increment) => dashboardRequest('call', { increment });
export const updateQueueSettings = (settings) => dashboardRequest('settings', settings);

export async function getMerchantProfile() {
  if (API_CONFIG.demoMode) {
    try { return JSON.parse(localStorage.getItem('smartqpass.demo.profile')) || { merchantName: 'ASES', boothNumber: '' }; } catch { return { merchantName: 'ASES', boothNumber: '' }; }
  }
  return profileRequest('GET');
}
export async function publishMerchantProfile(profile) {
  if (API_CONFIG.demoMode) {
    localStorage.setItem('smartqpass.demo.profile', JSON.stringify(profile));
    return { ...profile };
  }
  return profileRequest('PUT', profile);
}
async function profileRequest(method, profile) {
  if (!API_CONFIG.profileUrl) throw new Error('設定頁 API 尚未設定。');
  const response = await fetch(API_CONFIG.profileUrl, {
    method, credentials: 'include', headers: { 'Content-Type': 'application/json' },
    ...(profile ? { body: JSON.stringify(profile) } : {}), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('無法更新攤商資訊，請稍後重試。');
  return response.json();
}

