export function validatePasswordChange({ currentPassword, newPassword, confirmPassword }) {
  return {
    currentPassword: currentPassword ? '' : '請輸入舊密碼',
    newPassword: !newPassword ? '請輸入新密碼' : [...newPassword].length < 8 ? '新密碼至少需8碼' : '',
    confirmPassword: !confirmPassword ? '請再次輸入新密碼' : confirmPassword !== newPassword ? '兩次輸入的新密碼不一致' : '',
  };
}
export const passwordChangeIsValid = values => Object.values(validatePasswordChange(values)).every(error => !error);
