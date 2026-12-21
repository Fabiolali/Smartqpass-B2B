const DATABASE = 'smartqpass-demo';
const STORE = 'advertisements';
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE); };
    request.onsuccess = () => { const db = request.result; db.onversionchange = () => db.close(); resolve(db); };
    request.onerror = () => reject(new Error('無法開啟圖片儲存空間，請確認瀏覽器允許網站儲存資料'));
    request.onblocked = () => reject(new Error('圖片儲存空間正在更新，請關閉其他測試分頁後再試'));
  });
}
export async function readDemoAdvertisement() {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readonly');
      const request = transaction.objectStore(STORE).get('current');
      let result = null;
      request.onsuccess = () => { result = request.result ?? null; };
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(new Error('無法讀取已發布圖片，請稍後重試'));
      transaction.onerror = () => reject(new Error('無法讀取已發布圖片，請稍後重試'));
    });
  } finally { db.close(); }
}
export async function saveDemoAdvertisement(record) {
  const db = await openDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      if (record) store.put({ blob: record.blob, fileName: record.fileName, width: record.width, height: record.height }, 'current');
      else store.delete('current');
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(new Error('圖片發布失敗，請確認儲存空間後再試'));
      transaction.onerror = () => reject(new Error('圖片發布失敗，請確認儲存空間後再試'));
    });
    return record;
  } finally { db.close(); }
}
