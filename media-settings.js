import { getAdvertisement, publishAdvertisement, getMerchantProfile } from './api.js';
import { advertisementFileError } from './media-image.js';
import { confirmAction } from './ui.js';
import { createSuccessToasts } from './toast.js';

if (!sessionStorage.getItem('smartqpass.merchant.session')) window.location.replace('index.html');
const $ = selector => document.querySelector(selector);
const fileInput = $('#media-file'), upload = $('#upload-media'), remove = $('#remove-media'), publish = $('#publish-media'), message = $('#media-settings-message');
let baseline = null, draft = null, ready = false, saving = false, uploading = false, leaving = false, checkingLeave = false;
let imageURL = null, ownedURL = false, generation = 0;
const dirty = () => ready && draft !== baseline;
const normalize = record => record?.blob || record?.imageUrl ? record : null;
const toast = createSuccessToasts($('.media-settings-content'), { message: '發布更新成功', iconSrc: 'assets/Icon-checkcircle.svg', variant: 'media-toast' });
function showError(error) { message.textContent = error.message || String(error); message.hidden = false; }
function syncControls() {
  const blocked = !ready || saving || uploading;
  upload.disabled = fileInput.disabled = blocked;
  remove.disabled = blocked || !draft;
  publish.disabled = blocked || !dirty();
  upload.textContent = uploading ? '讀取中…' : '上傳圖片';
}
function releaseImageURL() {
  if (ownedURL && imageURL) URL.revokeObjectURL(imageURL);
  imageURL = null; ownedURL = false;
}
async function paint(record) {
  const token = ++generation;
  const owned = record?.blob instanceof Blob;
  const url = record ? (owned ? URL.createObjectURL(record.blob) : record.imageUrl) : null;
  if (url) {
    try { const image = new Image(); image.src = url; await image.decode(); }
    catch { if (owned) URL.revokeObjectURL(url); throw new Error('無法讀取圖片，請重新選擇 JPG、PNG 或 WebP 圖片'); }
  }
  if (token !== generation) { if (owned) URL.revokeObjectURL(url); return false; }
  for (const selector of ['#media-image', '#preview-media-image']) {
    const image = $(selector);
    if (url) image.src = url; else image.removeAttribute('src');
    image.hidden = !url;
  }
  $('#media-placeholder').hidden = $('#preview-media-placeholder').hidden = !!url;
  remove.hidden = !url;
  $('#media-image-slot').classList.toggle('has-image', !!url);
  releaseImageURL(); imageURL = url; ownedURL = owned;
  return true;
}
upload.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0]; fileInput.value = '';
  if (!file || !ready || saving || uploading) return;
  const error = advertisementFileError(file);
  if (error) { showError(error); return; }
  uploading = true; message.hidden = true; syncControls();
  try {
    const record = { blob: file, fileName: file.name };
    if (await paint(record)) draft = record;
  } catch (error) { showError(error); }
  finally { uploading = false; syncControls(); }
});
remove.addEventListener('click', async () => {
  if (remove.disabled) return;
  message.hidden = true; await paint(null); draft = null; syncControls();
});
publish.addEventListener('click', async () => {
  if (publish.disabled) return;
  saving = true; message.hidden = true; publish.textContent = '發布中…'; syncControls();
  try { await publishAdvertisement(draft); baseline = draft; toast.show(); }
  catch (error) { showError(error); }
  finally { saving = false; publish.textContent = '發布更新'; syncControls(); }
});
async function mayLeave() {
  if (saving || uploading || checkingLeave) return false;
  if (!dirty()) return true;
  checkingLeave = true;
  try { return await confirmAction('尚未發布更新', '是否要離開此頁面？', '離開', true, false, { compact: true }); }
  finally { checkingLeave = false; }
}
document.querySelectorAll('.sidebar a, #back-settings').forEach(link => link.addEventListener('click', async event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault(); if (!await mayLeave()) return;
  leaving = true; window.location.assign(link.href);
}));
$('#logout')?.addEventListener('click', async () => {
  const changed = dirty(); if (!await mayLeave()) return;
  if (!changed && !await confirmAction('確認登出', '是否登出攤商後台？')) return;
  leaving = true; sessionStorage.removeItem('smartqpass.merchant.session'); sessionStorage.removeItem('smartqpass.merchant.loginAccount'); window.location.replace('index.html');
});
window.addEventListener('beforeunload', event => { if (!leaving && (dirty() || saving || uploading)) { event.preventDefault(); event.returnValue = ''; } });
window.addEventListener('pagehide', () => { generation++; releaseImageURL(); toast.clear(); });
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  leaving = false; draft = baseline; paint(draft).catch(showError); syncControls();
});
getMerchantProfile().then(profile => {
  $('#preview-merchant-name').textContent = profile.merchantName || '攤商名稱';
  $('#preview-merchant-introduction').textContent = profile.introduction || '尚未填寫攤商介紹';
  $('#preview-merchant-meta').textContent = `${profile.boothNumber || 'A-13'}・${profile.location || '南港展覽館1館 1F A區第 1 排'}・${profile.category || '電腦與筆電'}`;
}).catch(() => { $('#preview-merchant-name').textContent = '攤商名稱'; });
try {
  baseline = draft = normalize(await getAdvertisement());
  try { await paint(draft); } catch (error) { showError(error); }
  ready = true; syncControls();
} catch (error) { showError(error); }

// Preview-only queue snapshot; consumer services are integrated separately.
try { const queue = JSON.parse(sessionStorage.getItem('smartqpass.demo.queue') || 'null'); $('#preview-merchant-number').textContent = String(queue?.currentNumber ?? 0).padStart(4, '0'); } catch {}

// Fit the whole phone inside the desktop viewport; keep its content scrollable.
const phonePreview = $('.exhibition-preview');
function fitPhonePreview() {
  if (window.innerWidth <= 600) { phonePreview.style.zoom = ''; return; }
  const card = $('.media-preview-card');
  const cardStyle = getComputedStyle(card);
  const availableWidth = card.clientWidth - parseFloat(cardStyle.paddingLeft) - parseFloat(cardStyle.paddingRight);
  if (window.innerWidth <= 800) {
    phonePreview.style.zoom = String(Math.min(1.2, availableWidth / 300));
    return;
  }
  const documentTop = phonePreview.getBoundingClientRect().top + window.scrollY;
  const availableHeight = window.innerHeight - documentTop - parseFloat(cardStyle.paddingBottom) - 24;
  phonePreview.style.zoom = String(Math.max(0.1, Math.min(1.2, availableWidth / 300, availableHeight / 656)));
}
window.addEventListener('resize', fitPhonePreview);
document.fonts.ready.then(fitPhonePreview);
fitPhonePreview();
