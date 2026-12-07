import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppUser } from '../types/auth';
import type {
  PartnerDocumentItem,
  PartnerDocumentStatus,
  PartnerEquipmentRequestStatus,
  PartnerRequestDecisionRecord
} from '../types/partnerPortal';
import type { LogAuditEventInput } from './useAuditLogStore';
import { fetchDomainStore, saveDomainStore } from '../services/serverStoreSync';

const PARTNER_DOCS_STORAGE_KEY = 'zanoza_partner_documents_v1';
const PARTNER_DECISIONS_STORAGE_KEY = 'zanoza_partner_request_decisions_v1';

const INITIAL_PARTNER_DOCUMENTS: PartnerDocumentItem[] = [
  {
    id: 'doc-karim-drv-lic',
    ownerUserId: 'user-karim-driver',
    docType: 'driver_license',
    title: 'رخصة قيادة مهنية درجة أولى',
    documentNumber: 'DRV-2026-88412',
    issueDate: '2024-03-10',
    expiryDate: '2027-03-10',
    status: 'valid',
    notes: 'معتمدة للنقل السياحي والرحلات بين المحافظات',
    createdAt: '2025-01-12',
    updatedAt: '2025-01-12'
  },
  {
    id: 'doc-tarek-eq-permit',
    ownerUserId: 'user-tarek',
    docType: 'equipment_permit',
    title: 'ترخيص تشغيل وملاحة بحرية',
    documentNumber: 'MAR-2026-4410',
    issueDate: '2025-01-05',
    expiryDate: '2027-01-05',
    status: 'valid',
    notes: 'ساري لجميع الرحلات اليومية بمرسى البحر الأحمر',
    createdAt: '2025-01-15',
    updatedAt: '2025-01-15'
  }
];

function readStoredArray<T>(key: string, fallback: T[]): T[] {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function resolveDocumentExpiryStatus(
  expiryDate?: string,
  fallbackStatus: PartnerDocumentStatus = 'valid'
): PartnerDocumentStatus {
  if (!expiryDate) return fallbackStatus;
  const expMs = Date.parse(expiryDate);
  if (Number.isNaN(expMs)) return fallbackStatus;
  const daysLeft = Math.ceil((expMs - Date.now()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return 'expired';
  if (daysLeft <= 30) return 'expiring_soon';
  return fallbackStatus === 'pending_review' ? 'pending_review' : 'valid';
}

export function usePartnerPortalStore(
  currentUser: AppUser,
  onAuditLog?: (input: LogAuditEventInput) => void
) {
  const [documents, setDocuments] = useState<PartnerDocumentItem[]>(() =>
    readStoredArray<PartnerDocumentItem>(PARTNER_DOCS_STORAGE_KEY, INITIAL_PARTNER_DOCUMENTS)
  );
  const [requestDecisions, setRequestDecisions] = useState<PartnerRequestDecisionRecord[]>(() =>
    readStoredArray<PartnerRequestDecisionRecord>(PARTNER_DECISIONS_STORAGE_KEY, [])
  );
  const hydratedRef = useRef({ docs: false, decisions: false });

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchDomainStore<PartnerDocumentItem[]>('partner_documents'),
      fetchDomainStore<PartnerRequestDecisionRecord[]>('partner_request_decisions')
    ])
      .then(([srvDocs, srvDecisions]) => {
        if (!active) return;
        if (Array.isArray(srvDocs) && srvDocs.length > 0) setDocuments(srvDocs);
        if (Array.isArray(srvDecisions)) setRequestDecisions(srvDecisions);
        hydratedRef.current = { docs: true, decisions: true };
      })
      .catch(() => {
        if (active) hydratedRef.current = { docs: true, decisions: true };
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(PARTNER_DOCS_STORAGE_KEY, JSON.stringify(documents));
    } catch {
      // ignore storage quota errors
    }
    if (hydratedRef.current.docs) {
      void saveDomainStore('partner_documents', documents);
    }
  }, [documents]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PARTNER_DECISIONS_STORAGE_KEY, JSON.stringify(requestDecisions));
    } catch {
      // ignore storage quota errors
    }
    if (hydratedRef.current.decisions) {
      void saveDomainStore('partner_request_decisions', requestDecisions);
    }
  }, [requestDecisions]);

  const addPartnerDocument = useCallback(
    (
      input: Omit<
        PartnerDocumentItem,
        'id' | 'ownerUserId' | 'createdAt' | 'updatedAt' | 'status'
      > & { status?: PartnerDocumentStatus; ownerUserId?: string }
    ) => {
      const today = new Date().toISOString().split('T')[0];
      const computedStatus = resolveDocumentExpiryStatus(
        input.expiryDate,
        input.status || 'valid'
      );
      const { ownerUserId: explicitOwnerId, ...rest } = input;
      const item: PartnerDocumentItem = {
        ...rest,
        id: `doc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ownerUserId: explicitOwnerId || currentUser.id,
        status: computedStatus,
        createdAt: today,
        updatedAt: today
      };
      setDocuments((prev) => [item, ...prev]);
      onAuditLog?.({
        actor: currentUser,
        action: 'create',
        domain: 'partner',
        entityId: item.id,
        entityName: item.title,
        summary: `أضاف ${currentUser.name} مستنداً جديداً «${item.title}» (${item.documentNumber})`
      });
      return item;
    },
    [currentUser, onAuditLog]
  );

  const updatePartnerDocumentsStatusForUser = useCallback(
    (ownerUserId: string, nextStatus: PartnerDocumentStatus) => {
      const today = new Date().toISOString().split('T')[0];
      setDocuments((prev) =>
        prev.map((d) =>
          d.ownerUserId === ownerUserId
            ? {
                ...d,
                status: resolveDocumentExpiryStatus(d.expiryDate, nextStatus),
                updatedAt: today
              }
            : d
        )
      );
    },
    []
  );

  const updatePartnerDocument = useCallback(
    (updated: PartnerDocumentItem) => {
      const today = new Date().toISOString().split('T')[0];
      const next: PartnerDocumentItem = {
        ...updated,
        status: resolveDocumentExpiryStatus(updated.expiryDate, updated.status),
        updatedAt: today
      };
      setDocuments((prev) => prev.map((d) => (d.id === next.id ? next : d)));
      onAuditLog?.({
        actor: currentUser,
        action: 'update',
        domain: 'partner',
        entityId: next.id,
        entityName: next.title,
        summary: `حدّث ${currentUser.name} المستند «${next.title}» (${next.documentNumber})`
      });
    },
    [currentUser, onAuditLog]
  );

  const deletePartnerDocument = useCallback(
    (docId: string) => {
      const target = documents.find((d) => d.id === docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      if (target) {
        onAuditLog?.({
          actor: currentUser,
          action: 'delete',
          domain: 'partner',
          entityId: docId,
          entityName: target.title,
          summary: `حذف ${currentUser.name} المستند «${target.title}»`
        });
      }
    },
    [currentUser, documents, onAuditLog]
  );

  const updateRequestDecision = useCallback(
    (
      bookingId: string,
      status: PartnerEquipmentRequestStatus,
      assignedAsset?: { id: string; label: string }
    ) => {
      const updatedAt = new Date().toISOString();
      setRequestDecisions((prev) => {
        const idx = prev.findIndex(
          (r) => r.bookingId === bookingId && r.partnerUserId === currentUser.id
        );
        const record: PartnerRequestDecisionRecord = {
          bookingId,
          partnerUserId: currentUser.id,
          assignedAssetId:
            assignedAsset?.id || (idx >= 0 ? prev[idx].assignedAssetId : undefined),
          assignedAssetLabel:
            assignedAsset?.label || (idx >= 0 ? prev[idx].assignedAssetLabel : undefined),
          status,
          updatedAt
        };
        if (idx >= 0) {
          return prev.map((r, i) => (i === idx ? record : r));
        }
        return [record, ...prev];
      });
      onAuditLog?.({
        actor: currentUser,
        action: 'status_change',
        domain: 'booking',
        entityId: bookingId,
        entityName: assignedAsset?.label || bookingId,
        summary: `حدّث ${currentUser.name} حالة الطلب (${bookingId}) إلى «${status}»`
      });
    },
    [currentUser, onAuditLog]
  );

  return {
    partnerDocuments: documents,
    partnerRequestDecisions: requestDecisions,
    addPartnerDocument,
    updatePartnerDocument,
    updatePartnerDocumentsStatusForUser,
    deletePartnerDocument,
    updateRequestDecision
  };
}
