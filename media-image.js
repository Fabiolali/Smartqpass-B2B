export const MAX_AD_IMAGE_BYTES = 10 * 1024 * 1024;
export function advertisementFileError(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return '請上傳 JPG、PNG 或 WebP 圖片';
  if (!file.size) return '圖片檔案是空的，請重新選擇';
  if (file.size > MAX_AD_IMAGE_BYTES) return '圖片大小上限為10MB';
  return '';
}
