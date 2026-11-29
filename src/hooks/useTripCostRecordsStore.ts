import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppUser } from '../types/auth';
import type { LogAuditEventInput } from './useAuditLogStore';
import type { TripFinancialRecord } from '../types/tripCostRecord';
import { fetchDomainStore, saveDomainStore } from '../services/serverStoreSync';

const TRIP_COST_RECORDS_STORAGE_KEY = 'zanoza_trip_cost_records_v1';

function readLocalRecords(): TripFinancialRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(TRIP_COST_RECORDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useTripCostRecordsStore(
  currentUser?: AppUser,
  onAuditLog?: (input: LogAuditEventInput) => void
) {
  const [tripCostRecords, setTripCostRecords] = useState<TripFinancialRecord[]>(readLocalRecords);
  const hasHydratedServer = useRef(false);

  useEffect(() => {
    let active = true;
    fetchDomainStore<TripFinancialRecord[]>('trip_cost_records')
      .then((serverRecords) => {
        if (!active) return;
        if (Array.isArray(serverRecords)) {
          setTripCostRecords(serverRecords);
        }
        hasHydratedServer.current = true;
      })
      .catch(() => {
        if (active) hasHydratedServer.current = true;
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(TRIP_COST_RECORDS_STORAGE_KEY, JSON.stringify(tripCostRecords));
    } catch {
      // ignore storage errors
    }
    if (hasHydratedServer.current) {
      void saveDomainStore('trip_cost_records', tripCostRecords);
    }
  }, [tripCostRecords]);

  const upsertTripCostRecord = useCallback(
    (record: TripFinancialRecord): TripFinancialRecord => {
      setTripCostRecords((prev) => {
        const idx = prev.findIndex((r) => r.id === record.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = record;
          return next;
        }
        return [record, ...prev];
      });
      if (currentUser) {
        onAuditLog?.({
          actor: currentUser,
          action: 'approve',
          domain: 'finance',
          entityId: record.id,
          entityName: record.entityName,
          summary: `اعتمد ${currentUser.name} سجل التكلفة والأرباح لـ «${record.entityName}» بتاريخ ${record.recordDate}`
        });
      }
      return record;
    },
    [currentUser, onAuditLog]
  );

  const markRecordCostsTransferred = useCallback(
    (
      recordId: string,
      summary: { transferredItemsCount: number; transferredSummary: string }
    ) => {
      const nowIso = new Date().toISOString();
      let updatedName = recordId;
      setTripCostRecords((prev) =>
        prev.map((rec) => {
          if (rec.id !== recordId) return rec;
          updatedName = rec.entityName;
          return {
            ...rec,
            status: 'completed_transferred',
            costTransferredToOwners: true,
            transferredAt: nowIso,
            transferredItemsCount: summary.transferredItemsCount,
            transferredSummary: summary.transferredSummary,
            updatedAt: nowIso
          };
        })
      );
      if (currentUser) {
        onAuditLog?.({
          actor: currentUser,
          action: 'approve',
          domain: 'finance',
          entityId: recordId,
          entityName: updatedName,
          summary: `رحّل ${currentUser.name} بنود التكلفة التشغيلية لـ «${updatedName}» إلى أصحابها الفعليين بعد إتمام التنفيذ`
        });
      }
    },
    [currentUser, onAuditLog]
  );

  const deleteTripCostRecord = useCallback((recordId: string) => {
    setTripCostRecords((prev) => prev.filter((r) => r.id !== recordId));
  }, []);

  return {
    tripCostRecords,
    upsertTripCostRecord,
    markRecordCostsTransferred,
    deleteTripCostRecord
  };
}
