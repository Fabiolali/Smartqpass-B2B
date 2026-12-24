// 後端接手：設定正式端點並關閉 demoMode。展示模式不傳送帳密。
export const API_CONFIG = { demoMode: true, loginUrl: null, dashboardUrl: null, profileUrl: null, accountUrl: null, passwordUrl: null, advertisementUrl: null };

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
export const CALL_NUMBER_LIMIT = 9999;
export const nextCallNumber = (current, increment) => Math.min(CALL_NUMBER_LIMIT, current + increment);
const demoBoothNumber = value => !value || /^\d+$/.test(String(value).trim()) ? 'A-13' : value;
const initialQueue = { merchantName: 'ASES', booth: 'A-13攤位', currentNumber: 30, issuedCount: 56, redeemedCount: 27, isOpen: true, allowRepeat: false };
async function dashboardRequest(action, payload = {}) {
  if (API_CONFIG.demoMode) {
    let state = { ...initialQueue };
    if (action !== 'get') {
      try { state = { ...state, ...JSON.parse(sessionStorage.getItem(demoKey) || 'null') }; } catch {}
    }
    if (action === 'call') state.currentNumber = nextCallNumber(state.currentNumber, payload.increment);
    if (action === 'settings') Object.assign(state, payload);
    // 已發布資料優先於展示隊列的初始值；重新整理只重置叫號等測試資料。
    try {
      const profile = JSON.parse(localStorage.getItem('smartqpass.demo.profile'));
      if (profile) {
        state.merchantName = profile.merchantName;
        state.booth = `${demoBoothNumber(profile.boothNumber)}攤位`;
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
    let profile;
    try { profile = JSON.parse(localStorage.getItem('smartqpass.demo.profile')); } catch {}
    return { merchantName: 'ASES', ...profile, boothNumber: demoBoothNumber(profile?.boothNumber) };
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

export async function getAccountInfo() {
  if (API_CONFIG.demoMode) return { account: sessionStorage.getItem('smartqpass.merchant.loginAccount') || 'acer' };
  if (!API_CONFIG.accountUrl) throw new Error('帳號資訊 API 尚未設定。');
  const response = await fetch(API_CONFIG.accountUrl, { credentials: 'include', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(response.status === 401 ? '登入已逾時，請重新登入。' : '無法讀取帳號資訊，請稍後重試。');
  const result = await response.json();
  if (typeof result.account !== 'string' || !result.account) throw new Error('帳號資訊格式不正確，請聯絡平台客服。');
  return { account: result.account };
}
export async function changeAccountPassword({ currentPassword, newPassword }) {
  // 展示模式只模擬回應；密碼不寫入儲存、不做前端持久化。
  if (API_CONFIG.demoMode) return { demo: true };
  if (!API_CONFIG.passwordUrl) throw new Error('密碼修改 API 尚未設定。');
  const response = await fetch(API_CONFIG.passwordUrl, {
    method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword }), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    let code; try { code = (await response.json()).code; } catch {}
    if (code === 'INVALID_CURRENT_PASSWORD') {
      const error = new Error('舊密碼不正確，請重新輸入'); error.field = 'currentPassword'; throw error;
    }
    if (response.status === 401) throw new Error('登入已逾時，請重新登入。');
    if (response.status === 429) throw new Error('嘗試次數過多，請稍後再試。');
    throw new Error('密碼修改失敗，請稍後重試。');
  }
  return { demo: false };
}

export async function getAdvertisement() {
  if (API_CONFIG.demoMode) return (await import('./media-store.js')).readDemoAdvertisement();
  if (!API_CONFIG.advertisementUrl) throw new Error('廣告看板 API 尚未設定');
  const response = await fetch(API_CONFIG.advertisementUrl, { credentials: 'include', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('無法讀取廣告看板，請稍後重試');
  return response.status === 204 ? null : response.json();
}
export async function publishAdvertisement(record) {
  if (API_CONFIG.demoMode) return (await import('./media-store.js')).saveDemoAdvertisement(record);
  if (!API_CONFIG.advertisementUrl) throw new Error('廣告看板 API 尚未設定');
  const body = record ? new FormData() : undefined;
  if (record) body.append('image', record.blob, record.fileName);
  const response = await fetch(API_CONFIG.advertisementUrl, {
    method: record ? 'PUT' : 'DELETE', credentials: 'include', body, signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error('廣告發布失敗，請稍後重試');
  return response.status === 204 ? record : response.json();
}
