const DATABASE_NAME = "smart-lens-photos";
const DATABASE_VERSION = 1;
const PHOTO_STORE = "photos";
const FALLBACK_PREFIX = "smart-lens-photo:";
const memoryFallback = new Map<string, string>();
const photoMutationQueues = new Map<string, Promise<void>>();
const objectUrlCache = new Map<string, string>();

function getObjectUrl(id: string, blob: Blob) {
  const cached = objectUrlCache.get(id);
  if (cached) return cached;
  const url = URL.createObjectURL(blob);
  objectUrlCache.set(id, url);
  return url;
}

function enqueueMutation(id: string, mutation: () => Promise<void>): Promise<void> {
  const previous = photoMutationQueues.get(id) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(mutation);
  photoMutationQueues.set(id, next);
  return next.finally(() => {
    if (photoMutationQueues.get(id) === next) photoMutationQueues.delete(id);
  });
}

function isIndexedDbAvailable() {
  return typeof window !== "undefined" && "indexedDB" in window;
}

function fallbackGet(id: string): string | null {
  return memoryFallback.get(id) ?? window.localStorage.getItem(`${FALLBACK_PREFIX}${id}`);
}

async function saveFallback(id: string, dataUrl: string) {
  memoryFallback.set(id, dataUrl);
  try {
    window.localStorage.setItem(`${FALLBACK_PREFIX}${id}`, dataUrl);
  } catch {
    // Memory fallback remains available for the active session.
  }
}

function openPhotoDatabase(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.reject(new Error("Penyimpanan foto browser tidak tersedia."));
  }

  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(PHOTO_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Database foto gagal dibuka."));
    request.onblocked = () => reject(new Error("Database foto sedang diblokir oleh tab lain."));
  });
}

async function saveLocalPhotoInternal(id: string, dataUrl: string) {
  let blob: Blob;
  try {
    blob = await (await fetch(dataUrl)).blob();
  } catch {
    await saveFallback(id, dataUrl);
    return;
  }
  if (!isIndexedDbAvailable()) {
    await saveFallback(id, dataUrl);
    return;
  }
  let database: IDBDatabase;
  try {
    database = await openPhotoDatabase();
  } catch {
    await saveFallback(id, dataUrl);
    return;
  }

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(PHOTO_STORE, "readwrite");
      transaction.objectStore(PHOTO_STORE).put(blob, id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Foto gagal disimpan di perangkat."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Penyimpanan foto dibatalkan."));
    });
  } catch {
    await saveFallback(id, dataUrl);
  }
}

export async function saveLocalPhoto(id: string, dataUrl: string) {
  return enqueueMutation(id, () => saveLocalPhotoInternal(id, dataUrl));
}

export async function getLocalPhoto(id: string): Promise<string | null> {
  await photoMutationQueues.get(id)?.catch(() => undefined);
  if (!isIndexedDbAvailable()) return fallbackGet(id);
  let database: IDBDatabase;
  try {
    database = await openPhotoDatabase();
  } catch {
    return fallbackGet(id);
  }

  let blob: Blob | undefined;
  try {
    blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const transaction = database.transaction(PHOTO_STORE, "readonly");
      const request = transaction.objectStore(PHOTO_STORE).get(id);
      request.onsuccess = () => resolve(request.result as Blob | undefined);
      request.onerror = () => reject(request.error ?? new Error("Foto gagal dibaca dari perangkat."));
    });
  } catch {
    return fallbackGet(id);
  }
  if (!blob) return fallbackGet(id);

  try {
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") resolve(reader.result);
        else reject(new Error("Foto perangkat tidak dapat ditampilkan."));
      };
      reader.onerror = () => reject(reader.error ?? new Error("Foto perangkat tidak dapat dibaca."));
      reader.readAsDataURL(blob);
    });
  } catch {
    return fallbackGet(id);
  }
}

export async function getLocalPhotoObjectUrl(id: string): Promise<string | null> {
  await photoMutationQueues.get(id)?.catch(() => undefined);
  const cached = objectUrlCache.get(id);
  if (cached) return cached;

  if (isIndexedDbAvailable()) {
    try {
      const database = await openPhotoDatabase();
      const blob = await new Promise<Blob | undefined>((resolve, reject) => {
        const transaction = database.transaction(PHOTO_STORE, "readonly");
        const request = transaction.objectStore(PHOTO_STORE).get(id);
        request.onsuccess = () => resolve(request.result as Blob | undefined);
        request.onerror = () => reject(request.error ?? new Error("Foto gagal dibaca dari perangkat."));
      });
      if (blob) return getObjectUrl(id, blob);
    } catch {
      // Try the fallback store below.
    }
  }

  const fallback = fallbackGet(id);
  if (!fallback) return null;
  const blob = await (await fetch(fallback)).blob();
  return getObjectUrl(id, blob);
}

async function deleteLocalPhotoInternal(id: string) {
  const objectUrl = objectUrlCache.get(id);
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrlCache.delete(id);
  if (!isIndexedDbAvailable()) {
    memoryFallback.delete(id);
    try {
      window.localStorage.removeItem(`${FALLBACK_PREFIX}${id}`);
    } catch {
      // The in-memory entry is already removed.
    }
    return;
  }
  let database: IDBDatabase;
  try {
    database = await openPhotoDatabase();
  } catch {
    throw new Error("Database foto lokal tidak dapat dibuka.");
  }
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(PHOTO_STORE, "readwrite");
      transaction.objectStore(PHOTO_STORE).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Foto gagal dihapus dari perangkat."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Penghapusan foto dibatalkan."));
    });
  } catch {
    throw new Error("Foto lokal gagal dihapus.");
  }
  memoryFallback.delete(id);
  try {
    window.localStorage.removeItem(`${FALLBACK_PREFIX}${id}`);
  } catch {
    // The in-memory entry is already removed.
  }
}

export async function deleteLocalPhoto(id: string) {
  return enqueueMutation(id, () => deleteLocalPhotoInternal(id));
}
