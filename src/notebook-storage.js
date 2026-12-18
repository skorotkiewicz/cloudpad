const databaseName = 'cloudpad';
const pagesStore = 'pages';
const metadataStore = 'metadata';
const activeKey = 'activePageId';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    let blocked = false;
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore(pagesStore, { keyPath: 'id' });
      db.createObjectStore(metadataStore);
    };
    request.onblocked = () => {
      blocked = true;
      reject(new Error('Cloudpad storage is blocked by another tab.'));
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) db.close();
      else {
        db.onversionchange = () => db.close();
        resolve(db);
      }
    };
  });
}

function committed(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Cloudpad storage transaction aborted.'));
  });
}

export async function openNotebookStorage(initialPages) {
  const db = await openDatabase();
  try {
    // Seed only once, even if two tabs are opening the notebook simultaneously.
    const transaction = db.transaction([pagesStore, metadataStore], 'readwrite');
    const pages = transaction.objectStore(pagesStore);
    const metadata = transaction.objectStore(metadataStore);
    const loadedPages = pages.getAll();
    const selection = metadata.get(activeKey);
    loadedPages.onsuccess = () => {
      if (loadedPages.result.length) return;
      for (const page of initialPages) pages.add(page);
      metadata.put(initialPages[0].id, activeKey);
    };
    await committed(transaction);
    return {
      db,
      pages: loadedPages.result.length ? loadedPages.result.sort((a, b) => a.order - b.order) : initialPages,
      activeId: selection.result
    };
  } catch (error) {
    db.close();
    throw error;
  }
}

export async function saveNotebookChange(db, { page, activeId }) {
  const stores = [];
  if (page) stores.push(pagesStore);
  if (activeId !== undefined) stores.push(metadataStore);
  const transaction = db.transaction(stores, 'readwrite');
  if (page) transaction.objectStore(pagesStore).put(page);
  if (activeId !== undefined) transaction.objectStore(metadataStore).put(activeId, activeKey);
  await committed(transaction);
}
