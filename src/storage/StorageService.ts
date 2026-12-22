import { createInitialData } from "../core/defaults";
import type { AppData } from "../core/types";

const DB_NAME = "github-zero-to-pro";
const STORE_NAME = "academy-state";
const STATE_KEY = "main";
const FALLBACK_KEY = "gztp-state-v1";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB is unavailable in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local storage."));
  });
}

export async function loadAppData(): Promise<AppData> {
  try {
    const db = await openDatabase();
    const saved = await new Promise<AppData | undefined>((resolve, reject) => {
      const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(STATE_KEY);
      request.onsuccess = () => resolve(request.result as AppData | undefined);
      request.onerror = () => reject(request.error);
    });
    db.close();
    if (saved?.schemaVersion === 1) return saved;
  } catch (error) {
    console.warn("IndexedDB could not be read; trying local fallback.", error);
  }

  try {
    const fallback = localStorage.getItem(FALLBACK_KEY);
    if (fallback) {
      const parsed = JSON.parse(fallback) as AppData;
      if (parsed.schemaVersion === 1) return parsed;
    }
  } catch (error) {
    console.warn("The local fallback could not be read.", error);
  }
  return createInitialData();
}

export async function saveAppData(data: AppData): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(data, STATE_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error ?? new Error("Storage transaction aborted."));
    });
    db.close();
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(data));
    } catch {
      // IndexedDB remains the primary durable store if local storage is full.
    }
  } catch (error) {
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(data));
    } catch {
      throw new Error(`Could not save learning data locally: ${String(error)}`);
    }
  }
}