const reminderKey = 'smartqpass.batch-reminder-date';
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export function resetBatchReminder() {
  try { localStorage.removeItem(reminderKey); } catch {}
}
export function skipBatchReminder() {
  try { return localStorage.getItem(reminderKey) === today(); } catch { return false; }
}

// 全站共用同一確認視窗；相機權限不經由此元件。
export function confirmAction(title, description, confirmText = '確定', cancellable = true, showReminder = false, { compact = false } = {}) {
  let dialog = document.querySelector('#action-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'action-dialog';
    dialog.setAttribute('aria-labelledby', 'dialog-title');
    dialog.setAttribute('aria-describedby', 'dialog-description');
    dialog.innerHTML = '<div class="dialog-copy"><h2 id="dialog-title"></h2><p id="dialog-description"></p><label class="remember dialog-reminder" id="dialog-reminder" hidden><input type="checkbox" id="skip-today"><span>今日不再提示</span></label></div><div class="dialog-actions"><button id="dialog-cancel">取消</button><button class="submit-button" id="dialog-confirm">確定</button></div>';
    document.body.append(dialog);
  }
  if (dialog.open) return Promise.resolve(false);
  dialog.classList.toggle('compact-confirm', compact);
  const find = selector => dialog.querySelector(selector);
  find('#dialog-title').textContent = title.replace(/。+$/u, '');
  find('#dialog-description').textContent = description.replace(/。+$/u, '');
  find('#dialog-confirm').textContent = confirmText;
  find('#dialog-cancel').hidden = !cancellable;
  find('#dialog-reminder').hidden = !showReminder;
  find('#skip-today').checked = false;
  return new Promise(resolve => {
    dialog.returnValue = '';
    find('#dialog-confirm').onclick = () => dialog.close('confirm');
    find('#dialog-cancel').onclick = () => dialog.close('cancel');
    dialog.addEventListener('close', () => {
      const confirmed = dialog.returnValue === 'confirm';
      if (confirmed && showReminder && find('#skip-today').checked) {
        try { localStorage.setItem(reminderKey, today()); } catch {}
      }
      resolve(confirmed);
    }, { once: true });
    dialog.showModal();
  });
}

export function bindLogout(beforeLeave = () => {}) {
  document.querySelector('#logout')?.addEventListener('click', async () => {
    if (!await confirmAction('確認登出', '是否登出攤商後台？')) return;
    beforeLeave();
    sessionStorage.removeItem('smartqpass.merchant.session');
    sessionStorage.removeItem('smartqpass.merchant.loginAccount');
    window.location.replace('index.html');
  });
}
