// 展示用主辦方標籤；正式環境可由 profile.availableTags 提供。
export const DEMO_TAGS = ['筆電','電競周邊','穿戴裝置','AI應用','影音設備','智慧家居','機器人','互動體驗','教育科技','創作者工具','桌上型電腦','專業螢幕','電腦零組件','儲存設備','網通設備','資安軟體','虛擬實境','綠色科技'];
export const DEMO_LOCATION = '南港展覽館1館 1F A區第 1 排';
export const TEXT_LIMITS = { introduction: 126, experience: 63 };
const segmenter = new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' });
export const characters = text => [...segmenter.segment(text)].map(item => item.segment);
export function normalizeProfile(profile = {}, demo = false) {
  const availableTags = [...new Set((profile.availableTags ?? (demo ? DEMO_TAGS : [])).filter(tag => typeof tag === 'string'))];
  return { ...profile, merchantName: profile.merchantName ?? '', boothNumber: profile.boothNumber ?? '',
    introduction: profile.introduction ?? '', experience: profile.experience ?? '',
    location: profile.location ?? profile.defaultLocation ?? (demo ? DEMO_LOCATION : ''),
    defaultLocation: profile.defaultLocation ?? (demo ? DEMO_LOCATION : ''),
    availableTags, tags: [...new Set((profile.tags ?? []).filter(tag => availableTags.includes(tag)))] };
}
export function validateProfile(profile) {
  return { merchantName: profile.merchantName.trim() ? '' : '請輸入攤商名稱',
    introduction: characters(profile.introduction).length > TEXT_LIMITS.introduction ? `此欄位上限${TEXT_LIMITS.introduction}字` : '',
    experience: characters(profile.experience).length > TEXT_LIMITS.experience ? `此欄位上限${TEXT_LIMITS.experience}字` : '' };
}
export const profileIsValid = profile => Object.values(validateProfile(profile)).every(error => !error);
export function editableValues(profile) {
  return { merchantName: profile.merchantName, introduction: profile.introduction,
    experience: profile.experience, tags: [...profile.tags].sort(), location: profile.location };
}
