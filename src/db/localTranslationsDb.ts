import type {
  ActivityTranslationRecord,
  TranslatedLanguageCode,
  TranslationEntityType
} from '../types/translations';
import {
  ACTIVITY_TRANSLATIONS_STORE_NAME as STORE_NAME,
  openUnifiedLocalDb
} from './unifiedLocalDb';

const LS_FALLBACK_KEY = 'zanoza_activity_translations_v1';

export function buildTranslationRowId(
  entityType: TranslationEntityType,
  activityId: string,
  languageCode: TranslatedLanguageCode
): string {
  return `${entityType}:${activityId}:${languageCode}`;
}

async function readTranslationsFromLocalDb(): Promise<ActivityTranslationRecord[]> {
  try {
    const db = await openUnifiedLocalDb();
    const rows = await new Promise<ActivityTranslationRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as ActivityTranslationRecord[]) ?? []);
      req.onerror = () =>
        reject(req.error ?? new Error('Failed to read translations from IndexedDB'));
    });
    return rows;
  } catch {
    try {
      const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ActivityTranslationRecord[];
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {
      // ignore parse errors
    }
    return [];
  }
}

async function writeAllTranslationsToLocalDb(rows: ActivityTranslationRecord[]): Promise<void> {
  try {
    const db = await openUnifiedLocalDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const row of rows) {
        store.put(row);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(reqError(tx.error, 'Failed to write translations to IndexedDB'));
    });
  } catch {
    try {
      window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(rows));
    } catch {
      // ignore quota errors
    }
  }
}

function reqError(err: DOMException | null, msg: string): Error {
  return err ?? new Error(msg);
}

async function putTranslationInLocalDb(row: ActivityTranslationRecord): Promise<void> {
  try {
    const db = await openUnifiedLocalDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(row);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(reqError(tx.error, 'Failed to save translation row to IndexedDB'));
    });
  } catch {
    const existing = await readTranslationsFromLocalDb();
    const idx = existing.findIndex((r) => r.id === row.id);
    const next = idx >= 0 ? existing.map((r, i) => (i === idx ? row : r)) : [row, ...existing];
    try {
      window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
}

async function deleteEntityTranslationsFromLocalDb(
  entityType: TranslationEntityType,
  activityId: string
): Promise<void> {
  const existing = await readTranslationsFromLocalDb();
  const remaining = existing.filter(
    (r) => !(r.entityType === entityType && r.activityId === activityId)
  );
  await writeAllTranslationsToLocalDb(remaining);
}

export async function loadAllTranslationsFromDb(filters?: {
  lang?: TranslatedLanguageCode;
  entityType?: TranslationEntityType;
  activityId?: string;
}): Promise<ActivityTranslationRecord[]> {
  const localRows = await readTranslationsFromLocalDb();

  try {
    const params = new URLSearchParams();
    if (filters?.lang) params.set('lang', filters.lang);
    if (filters?.entityType) params.set('entityType', filters.entityType);
    if (filters?.activityId) params.set('activityId', filters.activityId);
    const qs = params.toString();
    const res = await fetch(qs ? `/api/translations?${qs}` : '/api/translations');
    if (res.ok) {
      const payload = (await res.json()) as { translations?: ActivityTranslationRecord[] };
      const serverRows = Array.isArray(payload.translations) ? payload.translations : [];

      if (!filters?.lang && !filters?.entityType && !filters?.activityId) {
        const serverIds = new Set(serverRows.map((r) => r.id));
        const missingOnServer = localRows.filter((r) => !serverIds.has(r.id));
        if (missingOnServer.length > 0) {
          await Promise.all(
            missingOnServer.map((row) =>
              fetch('/api/translations/upsert', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(row)
              }).catch(() => undefined)
            )
          );
        }
        const merged = [...missingOnServer, ...serverRows];
        await writeAllTranslationsToLocalDb(merged);
        return merged;
      }

      return serverRows;
    }
  } catch {
    // Fall back to local DB
  }

  return localRows.filter((r) => {
    if (filters?.lang && r.languageCode !== filters.lang) return false;
    if (filters?.entityType && r.entityType !== filters.entityType) return false;
    if (filters?.activityId && r.activityId !== filters.activityId) return false;
    return true;
  });
}

export async function upsertTranslationRecordToDb(
  record: ActivityTranslationRecord
): Promise<ActivityTranslationRecord> {
  await putTranslationInLocalDb(record);

  try {
    const res = await fetch('/api/translations/upsert', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    });
    if (res.ok) {
      const data = (await res.json()) as { translation?: ActivityTranslationRecord };
      if (data.translation) {
        await putTranslationInLocalDb(data.translation);
        return data.translation;
      }
    }
  } catch {
    // Local IndexedDB already saved
  }

  return record;
}

export async function deleteTranslationsForEntityFromDb(
  entityType: TranslationEntityType,
  activityId: string
): Promise<void> {
  await deleteEntityTranslationsFromLocalDb(entityType, activityId);
  try {
    await fetch(
      `/api/translations/${encodeURIComponent(entityType)}/${encodeURIComponent(activityId)}`,
      { method: 'DELETE' }
    );
  } catch {
    // Local deletion completed
  }
}
