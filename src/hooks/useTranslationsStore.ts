import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActivityTranslationRecord,
  TranslatedLanguageCode,
  TranslationEntityType
} from '../types/translations';
import {
  buildTranslationRowId,
  deleteTranslationsForEntityFromDb,
  loadAllTranslationsFromDb,
  upsertTranslationRecordToDb
} from '../db/localTranslationsDb';
import {
  syncTranslationRowsOnEntitySave,
  type TranslatableEntityShape
} from '../utils/i18nJson';

export function useTranslationsStore() {
  const [translationRecords, setTranslationRecords] = useState<ActivityTranslationRecord[]>([]);
  const [hasLoadedTranslations, setHasLoadedTranslations] = useState(false);
  const recordsRef = useRef<ActivityTranslationRecord[]>([]);
  recordsRef.current = translationRecords;

  useEffect(() => {
    let active = true;
    loadAllTranslationsFromDb()
      .then((rows) => {
        if (!active) return;
        setTranslationRecords(rows);
        setHasLoadedTranslations(true);
      })
      .catch((err) => {
        console.error('Failed to load activity_translations:', err);
        if (active) setHasLoadedTranslations(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const translationsMap = useMemo(() => {
    const map = new Map<string, ActivityTranslationRecord>();
    translationRecords.forEach((row) => {
      const key = buildTranslationRowId(row.entityType, row.activityId, row.languageCode);
      map.set(key, row);
    });
    return map;
  }, [translationRecords]);

  const getTranslationRow = useCallback(
    (
      entityType: TranslationEntityType,
      activityId: string,
      languageCode: TranslatedLanguageCode
    ): ActivityTranslationRecord | undefined => {
      return translationsMap.get(buildTranslationRowId(entityType, activityId, languageCode));
    },
    [translationsMap]
  );

  const getRowsForEntity = useCallback(
    (entityType: TranslationEntityType, activityId: string): ActivityTranslationRecord[] => {
      return recordsRef.current.filter(
        (r) => r.entityType === entityType && r.activityId === activityId
      );
    },
    []
  );

  const upsertTranslationRecord = useCallback(
    async (record: ActivityTranslationRecord): Promise<ActivityTranslationRecord> => {
      setTranslationRecords((prev) => {
        const idx = prev.findIndex((r) => r.id === record.id);
        return idx >= 0 ? prev.map((r, i) => (i === idx ? record : r)) : [record, ...prev];
      });
      const persisted = await upsertTranslationRecordToDb(record);
      setTranslationRecords((prev) => {
        const idx = prev.findIndex((r) => r.id === persisted.id);
        return idx >= 0
          ? prev.map((r, i) => (i === idx ? persisted : r))
          : [persisted, ...prev];
      });
      return persisted;
    },
    []
  );

  const upsertManyTranslationRecords = useCallback(
    async (records: ActivityTranslationRecord[]): Promise<void> => {
      if (records.length === 0) return;
      setTranslationRecords((prev) => {
        const map = new Map(prev.map((r) => [r.id, r]));
        records.forEach((r) => map.set(r.id, r));
        return Array.from(map.values());
      });
      const persisted = await Promise.all(records.map((r) => upsertTranslationRecordToDb(r)));
      setTranslationRecords((prev) => {
        const map = new Map(prev.map((r) => [r.id, r]));
        persisted.forEach((r) => map.set(r.id, r));
        return Array.from(map.values());
      });
    },
    []
  );

  const syncEntityTranslationsOnSave = useCallback(
    async (
      entity: TranslatableEntityShape & { id: string },
      entityType: TranslationEntityType
    ): Promise<void> => {
      const existingRows = recordsRef.current.filter(
        (r) => r.entityType === entityType && r.activityId === entity.id
      );
      const updatedRows = await syncTranslationRowsOnEntitySave(entity, entityType, existingRows);
      if (updatedRows.length > 0) {
        await upsertManyTranslationRecords(updatedRows);
      }
    },
    [upsertManyTranslationRecords]
  );

  const removeEntityTranslations = useCallback(
    async (entityType: TranslationEntityType, activityId: string): Promise<void> => {
      setTranslationRecords((prev) =>
        prev.filter((r) => !(r.entityType === entityType && r.activityId === activityId))
      );
      await deleteTranslationsForEntityFromDb(entityType, activityId);
    },
    []
  );

  return {
    translationRecords,
    translationsMap,
    hasLoadedTranslations,
    getTranslationRow,
    getRowsForEntity,
    upsertTranslationRecord,
    upsertManyTranslationRecords,
    syncEntityTranslationsOnSave,
    removeEntityTranslations
  };
}
