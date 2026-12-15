// 狀態代碼待後端 API 契約確認；核銷資格由伺服器判定。
export const CHECKIN_RESULTS = Object.freeze({
  NOT_CALLED: Object.freeze({
    iconSrc: 'assets/icon-popup-bell.svg',
    iconBackground: 'transparent',
    title: '尚未叫號',
    description: '此號碼還沒叫到，無法核銷',
    buttonText: '確定',
  }),
  ALREADY_REDEEMED: Object.freeze({
    iconSrc: 'assets/icon-popup-alert.svg',
    iconBackground: 'transparent',
    title: '重複入場',
    description: '此整理券已核銷過，勿重複入場',
    buttonText: '確定',
  }),
  WRONG_BOOTH: Object.freeze({
    iconSrc: 'assets/icon-popup-prohibited.svg',
    iconBackground: 'transparent',
    title: '非本攤位的整理券',
    description: '此整理券屬於其他攤位，無法在此核銷',
    buttonText: '確定',
  }),
});

export function showCheckinResult(popup, code, onConfirm) {
  if (!Object.hasOwn(CHECKIN_RESULTS, code)) return false;
  popup.show({ ...CHECKIN_RESULTS[code], onConfirm });
  return true;
}

