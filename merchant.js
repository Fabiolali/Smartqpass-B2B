import { API_CONFIG, getMerchantProfile, publishMerchantProfile } from './api.js';
import { confirmAction } from './ui.js';
import { createSuccessToasts } from './toast.js';
import { normalizeProfile, characters, validateProfile, profileIsValid, editableValues, TEXT_LIMITS } from './merchant-profile.js';

if (!sessionStorage.getItem('smartqpass.merchant.session')) window.location.replace('index.html');
const $ = selector => document.querySelector(selector);
const form = $('#merchant-form');
const fields = $('#merchant-fields');
const publish = $('#publish');
const message = $('#merchant-message');
const controls = { merchantName: $('#merchant-name'), introduction: $('#introduction'), experience: $('#experience'), location: $('#location') };
const toast = createSuccessToasts($('.merchant-content'), { message: '發布更新成功', iconSrc: 'assets/Icon-checkcircle.svg', variant: 'publish-toast' });
let baseline, draft, saving = false, leaving = false, checkingLeave = false, composing = false;
const dirty = () => !!baseline && JSON.stringify(editableValues(draft)) !== JSON.stringify(editableValues(baseline));
const tagIcon = filename => {
  const icon = document.createElement('span');
  icon.className = 'tag-icon'; icon.setAttribute('aria-hidden', 'true');
  icon.style.maskImage = `url("assets/${filename}.svg")`;
  icon.style.webkitMaskImage = `url("assets/${filename}.svg")`;
  return icon;
};
function setExpanded(expanded) {
  $('#toggle-tags').setAttribute('aria-expanded', String(expanded));
  $('#tag-options').hidden = !expanded;
}
function updateTags() {
  const selected = $('#selected-tags');
  selected.replaceChildren();
  if (!draft.tags.length) {
    const placeholder = document.createElement('span'); placeholder.className = 'tags-placeholder'; placeholder.textContent = '選擇適合此攤位的標籤（可複選）';
    selected.append(placeholder);
  }
  draft.tags.forEach(tag => {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'selected-tag'; button.textContent = tag;
    button.setAttribute('aria-label', `移除${tag}`); button.append(tagIcon('icon-X'));
    button.addEventListener('click', () => { draft.tags = draft.tags.filter(item => item !== tag); updateTags(); update(); $('#toggle-tags').focus(); }); selected.append(button);
  });
  const options = $('#available-tags'); options.replaceChildren();
  draft.availableTags.forEach(tag => {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'tag-option'; button.dataset.tag = tag;
    const checked = draft.tags.includes(tag); button.setAttribute('aria-pressed', String(checked));
    button.append(tagIcon(checked ? 'icon-selected' : 'icon-+'), document.createTextNode(tag));
    button.addEventListener('click', () => {
      draft.tags = draft.tags.includes(tag) ? draft.tags.filter(item => item !== tag) : [...draft.tags, tag];
      updateTags(); update();
      [...options.children].find(item => item.dataset.tag === tag)?.focus();
    }); options.append(button);
  });
  if (!draft.availableTags.length) $('#tags-help').textContent = '主辦方尚未提供可選標籤';
}
function updateCounter(key, limit) {
  const count = characters(draft[key]).length;
  const counter = $(`#${key}-count`); counter.textContent = `${count} / ${limit}`; counter.classList.toggle('over-limit', count > limit);
}
function updateTextControls() {
  for (const [key, limit] of Object.entries(TEXT_LIMITS)) {
    const parts = characters(draft?.[key] ?? '');
    const excess = document.createElement('span'); excess.className = 'excess'; excess.textContent = parts.slice(limit).join('');
    $(`#${key}-mirror`).replaceChildren(document.createTextNode(parts.slice(0, limit).join('')), excess, document.createTextNode('\n'));
    const textarea = controls[key];
    textarea.style.height = '0px';
    const minimumHeight = parseFloat(getComputedStyle(textarea).minHeight) || 48;
    textarea.style.height = `${Math.max(minimumHeight, textarea.scrollHeight)}px`;
    syncMirrorLayout(key);
  }
}
function syncMirrorLayout(key) {
  const textarea = controls[key];
  const mirror = $(`#${key}-mirror`);
  const style = getComputedStyle(textarea);
  // clientWidth 排除原生捲軸，讓顯示文字與原生游標使用相同換行寬度。
  mirror.style.width = `${textarea.clientWidth}px`;
  mirror.style.height = `${textarea.clientHeight}px`;
  for (const property of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'fontKerning', 'fontVariantLigatures', 'lineHeight', 'letterSpacing', 'wordSpacing', 'textIndent', 'textTransform', 'tabSize', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft']) mirror.style[property] = style[property];
  mirror.scrollTop = textarea.scrollTop;
  mirror.scrollLeft = textarea.scrollLeft;
}
function updatePreview() {
  $('#booth-number').value = draft.boothNumber;
  $('#preview-name').textContent = draft.merchantName.trim() || '攤商名稱';
  $('#preview-address').textContent = draft.location || '尚未填寫位置說明';
  $('#preview-introduction').textContent = draft.introduction || '尚未填寫攤商介紹';
  $('#preview-experience').textContent = draft.experience || '尚未填寫現場體驗亮點';
  $('#preview-booth').textContent = draft.boothNumber || 'A-13';
  $('#preview-category').textContent = draft.category || '電腦與筆電';
  const tags = $('#preview-tags'); tags.replaceChildren();
  draft.tags.forEach(tag => { const chip = document.createElement('span'); chip.textContent = `#${tag}`; tags.append(chip); });
  if (!draft.tags.length) { const empty = document.createElement('span'); empty.textContent = '尚未選擇標籤'; tags.append(empty); }
}
function update() {
  if (!draft) return;
  const errors = validateProfile(draft);
  for (const [key, selector] of Object.entries({ merchantName: '#name-error', introduction: '#introduction-error', experience: '#experience-error' })) {
    controls[key].setAttribute('aria-invalid', String(!!errors[key]));
    $(selector).textContent = errors[key]; $(selector).hidden = !errors[key];
  }
  for (const [key, limit] of Object.entries(TEXT_LIMITS)) updateCounter(key, limit);
  updateTextControls(); updatePreview();
  $('#reset-location').disabled = saving || draft.location === draft.defaultLocation;
  publish.disabled = saving || composing || !dirty() || !profileIsValid(draft);
}
for (const [key, control] of Object.entries(controls)) {
  control.addEventListener('input', () => { if (!draft) return; draft[key] = control.value; message.hidden = true; update(); });
  control.addEventListener('compositionstart', () => { composing = true; update(); });
  control.addEventListener('compositionend', () => { composing = false; draft[key] = control.value; update(); });
}
const textWidths = new WeakMap();
const textResizeObserver = new ResizeObserver(entries => {
  let widthChanged = false;
  for (const entry of entries) {
    if (textWidths.get(entry.target) !== entry.contentRect.width) { textWidths.set(entry.target, entry.contentRect.width); widthChanged = true; }
  }
  if (widthChanged) updateTextControls();
});
for (const key of Object.keys(TEXT_LIMITS)) {
  controls[key].addEventListener('scroll', () => syncMirrorLayout(key));
  textResizeObserver.observe(controls[key]);
}
document.fonts.ready.then(updateTextControls);
$('#toggle-tags').addEventListener('click', () => setExpanded($('#tag-options').hidden));
$('.tag-selection').addEventListener('click', event => {
  // 移除標籤與箭頭各自處理；其餘空白區域切換選單一次。
  if (fields.disabled || event.target.closest('button')) return;
  setExpanded($('#tag-options').hidden);
  $('#toggle-tags').focus();
});
$('#tag-selector').addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); setExpanded(false); $('#toggle-tags').focus(); } });
document.addEventListener('click', event => { if (!event.composedPath().includes($('#tag-selector'))) setExpanded(false); });
$('#reset-location').addEventListener('click', () => { draft.location = draft.defaultLocation; controls.location.value = draft.location; update(); });
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (publish.disabled || !profileIsValid(draft)) return;
  saving = true; fields.disabled = true; message.hidden = true; publish.textContent = '發布中…'; setExpanded(false); update();
  try {
    const saved = await publishMerchantProfile({ ...draft, tags: [...draft.tags], merchantName: draft.merchantName.trim() });
    draft = normalizeProfile({ ...draft, ...saved }, API_CONFIG.demoMode);
    baseline = structuredClone(draft);
    for (const [key, control] of Object.entries(controls)) control.value = draft[key];
    updateTags(); toast.show();
  } catch (error) { message.textContent = error.message; message.hidden = false; }
  finally { saving = false; fields.disabled = false; publish.textContent = '發布更新'; update(); }
});
async function mayLeave() {
  if (saving || checkingLeave) return false;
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
window.addEventListener('beforeunload', event => { if (!leaving && (dirty() || saving)) { event.preventDefault(); event.returnValue = ''; } });
window.addEventListener('pagehide', () => { toast.clear(); });
window.addEventListener('pageshow', event => {
  if (!event.persisted || !baseline) return;
  leaving = false; draft = structuredClone(baseline);
  for (const [key, control] of Object.entries(controls)) control.value = draft[key];
  updateTags(); setExpanded(false); update();
});
try {
  draft = normalizeProfile(await getMerchantProfile(), API_CONFIG.demoMode); baseline = structuredClone(draft);
  for (const [key, control] of Object.entries(controls)) control.value = draft[key];
  fields.disabled = false; updateTags(); update();
} catch (error) { message.textContent = error.message; message.hidden = false; }

// Resize only the phone viewport, preserving all existing text and control sizes.
const merchantPhonePreview = document.querySelector('.merchant-sheet-preview');
function fitMerchantPhonePreview() {
  const card = document.querySelector('.preview-card');
  const cardStyle = getComputedStyle(card);
  const zoom = 1.2;
  const availableWidth = card.clientWidth - parseFloat(cardStyle.paddingLeft) - parseFloat(cardStyle.paddingRight);
  if (window.innerWidth <= 800) {
    merchantPhonePreview.style.width = '300px';
    merchantPhonePreview.style.height = '656px';
    merchantPhonePreview.style.zoom = String(Math.min(1.2, availableWidth / 300));
    return;
  }
  merchantPhonePreview.style.zoom = String(zoom);
  const documentTop = merchantPhonePreview.getBoundingClientRect().top + window.scrollY;
  const availableHeight = window.innerHeight - documentTop - parseFloat(cardStyle.paddingBottom) - 24;
  const height = Math.max(120, Math.min(656 * zoom, availableHeight, availableWidth * 656 / 300));
  merchantPhonePreview.style.height = `${height / zoom}px`;
  merchantPhonePreview.style.width = `${height * 300 / 656 / zoom}px`;
}
window.addEventListener('resize', fitMerchantPhonePreview);
document.fonts.ready.then(fitMerchantPhonePreview);
fitMerchantPhonePreview();
