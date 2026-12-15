// Uloženie handle na cieľový priečinok. FileSystemDirectoryHandle sa nedá
// serializovať do chrome.storage, ale prežije structured clone v IndexedDB.

const DB_NAME = 'sitetoepub';
const STORE = 'handles';
const KEY = 'targetDirectory';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transact(mode, run) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const request = run(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(request ? request.result : undefined);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
      })
  );
}

export function saveDirectoryHandle(handle) {
  return transact('readwrite', (store) => store.put(handle, KEY));
}

export function loadDirectoryHandle() {
  return transact('readonly', (store) => store.get(KEY));
}

export function clearDirectoryHandle() {
  return transact('readwrite', (store) => store.delete(KEY));
}
