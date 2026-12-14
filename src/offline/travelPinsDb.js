// 照片與錄音存成 ArrayBuffer、不存 Blob:有的瀏覽器的 IndexedDB 存不了 Blob,存不進去等於離線記的東西不見(決策 24vsz-1)。

const DB_NAME = 'travel-pins-offline';
const DB_VERSION = 1;
const QUEUE = 'queue';
const SNAPSHOTS = 'snapshots';

let opening = null;

const available = () => typeof indexedDB !== 'undefined';

const openDb = () => {
    if (!available()) return Promise.reject(new Error('IndexedDB is not available'));
    if (!opening) {
        opening = new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);
            request.onupgradeneeded = () => {
                const db = request.result;
                if (!db.objectStoreNames.contains(QUEUE)) db.createObjectStore(QUEUE, {keyPath: 'id'});
                if (!db.objectStoreNames.contains(SNAPSHOTS)) db.createObjectStore(SNAPSHOTS, {keyPath: 'key'});
            };
            request.onsuccess = () => {
                const db = request.result;
                db.onversionchange = () => {
                    db.close();
                    opening = null;
                };
                resolve(db);
            };
            request.onerror = () => {
                opening = null;
                reject(request.error);
            };
        });
    }
    return opening;
};

const run = async (storeName, mode, work) => {
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        let result;
        const request = work(store);
        if (request) request.onsuccess = () => { result = request.result; };
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
    });
};

export const listQueued = async () => {
    if (!available()) return [];
    const all = (await run(QUEUE, 'readonly', (store) => store.getAll())) || [];
    return all.sort((a, b) => (a.queuedAt < b.queuedAt ? -1 : a.queuedAt > b.queuedAt ? 1 : 0));
};

export const getQueued = (id) => run(QUEUE, 'readonly', (store) => store.get(id));
export const putQueued = (entry) => run(QUEUE, 'readwrite', (store) => store.put(entry));
export const deleteQueued = (id) => run(QUEUE, 'readwrite', (store) => store.delete(id));

export const saveSnapshot = (key, data) => run(SNAPSHOTS, 'readwrite', (store) => store.put({key, data, savedAt: new Date().toISOString()}));

export const loadSnapshot = async (key) => {
    if (!available()) return null;
    const row = await run(SNAPSHOTS, 'readonly', (store) => store.get(key));
    return row ? row.data : null;
};

export const deleteSnapshot = (key) => run(SNAPSHOTS, 'readwrite', (store) => store.delete(key));

export const resetTravelPinsDb = async () => {
    if (!available()) return;
    if (opening) {
        try { (await opening).close(); } catch { opening = null; }
        opening = null;
    }
    await new Promise((resolve) => {
        const request = indexedDB.deleteDatabase(DB_NAME);
        request.onsuccess = request.onerror = request.onblocked = () => resolve();
    });
};
