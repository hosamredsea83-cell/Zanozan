import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CREW_TARGET_ROLE_LABELS,
  CoordinatorNotification,
  CrewTargetRoleKey,
  PartnerPenaltyRecord,
  PlatformGovernanceSettings,
  TripCrewCandidateOffer,
  TripCrewDispatchOffer
} from '../types/coordinator';
import { fetchDomainStore, saveDomainStore } from '../services/serverStoreSync';

const STORAGE_KEYS = {
  dispatches: 'zanoza_coordinator_dispatches_v1',
  penalties: 'zanoza_partner_penalties_v1',
  notifications: 'zanoza_coordinator_notifications_v1'
};

function readStorageArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as T[];
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

/**
 * Parse Arabic/24h time label + YYYY-MM-DD tripDate into a local timestamp and return hours remaining.
 */
export function computeHoursUntilTrip(tripDate?: string, slotLabel?: string): number {
  if (!tripDate || !/^\d{4}-\d{2}-\d{2}$/.test(tripDate)) return 48;
  let hours = 9;
  let minutes = 0;
  if (slotLabel) {
    const match = slotLabel.match(/(\d{1,2}):(\d{2})/);
    if (match) {
      hours = Number(match[1]) || 9;
      minutes = Number(match[2]) || 0;
      const isPM = slotLabel.includes('م') || /pm/i.test(slotLabel);
      const isAM = slotLabel.includes('ص') || /am/i.test(slotLabel);
      if (isPM && hours < 12) hours += 12;
      if (isAM && hours === 12) hours = 0;
    }
  }
  const [y, m, d] = tripDate.split('-').map(Number);
  const tripTs = new Date(y, (m || 1) - 1, d || 1, hours, minutes, 0).getTime();
  return (tripTs - Date.now()) / (1000 * 60 * 60);
}

export function buildInitialCoordinatorDispatches(): TripCrewDispatchOffer[] {
  return [
    {
      id: 'disp-demo-101',
      bookingId: 'req-101',
      bookingCode: 'ZN-84920',
      bookingKind: 'activity_booking',
      activityId: 'act-yacht-01',
      activityName: 'رحلة يخت ملكي VIP خاص - جزيرة الجفتون',
      companyOwnerId: 'user-ahmed',
      companyName: 'الشناوي مارين لليخوت والرحلات البحرية',
      sourceType: 'company_own',
      coordinatorUserId: 'user-omar-coordinator',
      coordinatorName: 'عمر جمال (منسق الرحلات)',
      tripDate: '2026-12-20',
      slotLabel: '09:00 ص - الرحلة الصباحية',
      routeFrom: 'فندق شتايجنبرجر ألدو بيتش - الغردقة',
      routeTo: 'مارينا الغردقة الجديدة (اليخت الملكي)',
      targetRole: 'driver',
      targetRoleLabel: CREW_TARGET_ROLE_LABELS.driver,
      offeredAmountEGP: 350,
      offeredAmountEUR: 0,
      currency: 'EGP',
      dispatchMode: 'subscriber_broadcast',
      overallStatus: 'open_broadcast',
      candidates: [
        {
          candidateId: 'user-karim-driver',
          candidateName: 'كريم عبد العزيز',
          candidatePhone: '+201144556677',
          candidateRoleKey: 'driver',
          isSubscriber: true,
          isExternalToCompany: true,
          status: 'pending'
        }
      ],
      notes: 'توصيل 4 بالغين وطفلين من الفندق إلى المارينا قبل الإبحار بـ 20 دقيقة',
      createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000).toISOString()
    }
  ];
}

export function buildInitialCoordinatorNotifications(): CoordinatorNotification[] {
  return [
    {
      id: 'notif-demo-101',
      kind: 'new_booking',
      companyOwnerId: 'user-ahmed',
      bookingId: 'req-101',
      title: 'حجز جديد جاهز لتنسيق الطاقم (#ZN-84920)',
      body: 'حجز #ZN-84920 لرحلة يخت ملكي VIP خاص - جزيرة الجفتون — يرجى مراجعة السائقين والمرشدين وإرسال عرض السعر.',
      read: false,
      createdAt: new Date(Date.now() - 1800 * 1000).toISOString()
    }
  ];
}

export interface CreateBroadcastDispatchInput {
  bookingId: string;
  bookingCode: string;
  bookingKind: 'activity_booking' | 'trip_booking';
  activityId?: string;
  activityName: string;
  companyOwnerId: string;
  companyName: string;
  sourceType?: 'company_own' | 'resale_markup';
  coordinatorUserId: string;
  coordinatorName: string;
  tripDate: string;
  slotLabel: string;
  routeFrom: string;
  routeTo: string;
  targetRole: CrewTargetRoleKey;
  offeredAmountEGP: number;
  offeredAmountEUR: number;
  currency: 'EGP' | 'EUR';
  candidates: Array<{
    candidateId: string;
    candidateName: string;
    candidatePhone?: string;
    candidateRoleKey: string;
    isSubscribedMember?: boolean;
    belongsToCompany?: boolean;
    isSubscriber?: boolean;
    isExternalToCompany?: boolean;
  }>;
  notes?: string;
}

export interface CreateInternalAgreementInput {
  bookingId: string;
  bookingCode: string;
  bookingKind: 'activity_booking' | 'trip_booking';
  activityId?: string;
  activityName: string;
  companyOwnerId: string;
  companyName: string;
  sourceType?: 'company_own' | 'resale_markup';
  coordinatorUserId: string;
  coordinatorName: string;
  tripDate: string;
  slotLabel: string;
  routeFrom: string;
  routeTo: string;
  targetRole: CrewTargetRoleKey;
  offeredAmountEGP: number;
  offeredAmountEUR: number;
  currency: 'EGP' | 'EUR';
  personProfileId: string;
  personName: string;
  personPhone?: string;
  notes?: string;
}

export function useCoordinatorStore(options?: {
  onAuditSummary?: (summary: string, entityId: string, entityName: string) => void;
}) {
  const [dispatches, setDispatches] = useState<TripCrewDispatchOffer[]>(() =>
    readStorageArray(STORAGE_KEYS.dispatches, buildInitialCoordinatorDispatches())
  );
  const [penalties, setPenalties] = useState<PartnerPenaltyRecord[]>(() =>
    readStorageArray(STORAGE_KEYS.penalties, [])
  );
  const [notifications, setNotifications] = useState<CoordinatorNotification[]>(() =>
    readStorageArray(STORAGE_KEYS.notifications, buildInitialCoordinatorNotifications())
  );

  const hydratedRef = useRef({ dispatches: false, penalties: false, notifications: false });
  const dispatchesRef = useRef(dispatches);
  dispatchesRef.current = dispatches;

  useEffect(() => {
    let active = true;
    void fetchDomainStore<TripCrewDispatchOffer[]>('coordinator_dispatches').then((remote) => {
      if (!active) return;
      hydratedRef.current.dispatches = true;
      if (Array.isArray(remote) && remote.length > 0) {
        setDispatches(remote);
      }
    });
    void fetchDomainStore<PartnerPenaltyRecord[]>('partner_penalties').then((remote) => {
      if (!active) return;
      hydratedRef.current.penalties = true;
      if (Array.isArray(remote) && remote.length > 0) {
        setPenalties(remote);
      }
    });
    void fetchDomainStore<CoordinatorNotification[]>('coordinator_notifications').then((remote) => {
      if (!active) return;
      hydratedRef.current.notifications = true;
      if (Array.isArray(remote) && remote.length > 0) {
        setNotifications(remote);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.dispatches, JSON.stringify(dispatches));
    } catch {
      // ignore
    }
    if (hydratedRef.current.dispatches) {
      void saveDomainStore('coordinator_dispatches', dispatches);
    }
  }, [dispatches]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.penalties, JSON.stringify(penalties));
    } catch {
      // ignore
    }
    if (hydratedRef.current.penalties) {
      void saveDomainStore('partner_penalties', penalties);
    }
  }, [penalties]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
    } catch {
      // ignore
    }
    if (hydratedRef.current.notifications) {
      void saveDomainStore('coordinator_notifications', notifications);
    }
  }, [notifications]);

  const appendNotification = useCallback(
    (notif: Omit<CoordinatorNotification, 'id' | 'read' | 'createdAt'>) => {
      const created: CoordinatorNotification = {
        ...notif,
        id: `cnotif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        read: false,
        createdAt: new Date().toISOString()
      };
      setNotifications((prev) => [created, ...prev].slice(0, 120));
      return created;
    },
    []
  );

  const pushNewBookingNotification = useCallback(
    (input: {
      bookingId: string;
      bookingCode: string;
      activityName: string;
      companyOwnerId: string;
      companyName?: string;
      customerName?: string;
      tripDate: string;
      slotLabel?: string;
    }) => {
      setNotifications((prev) => {
        const alreadyNotified = prev.some(
          (n) => n.kind === 'new_booking' && n.bookingId === input.bookingId
        );
        if (alreadyNotified) return prev;
        const created: CoordinatorNotification = {
          id: `cnotif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'new_booking',
          companyOwnerId: input.companyOwnerId,
          bookingId: input.bookingId,
          title: `حجز جديد #${input.bookingCode}`,
          body: `حجز «${input.activityName}»${input.customerName ? ` للعميل ${input.customerName}` : ''} بتاريخ ${input.tripDate}${input.slotLabel ? ` (${input.slotLabel})` : ''} — بانتظار تجهيز الطاقم.`,
          read: false,
          createdAt: new Date().toISOString()
        };
        return [created, ...prev].slice(0, 120);
      });
    },
    []
  );

  const createBroadcastDispatch = useCallback(
    (input: CreateBroadcastDispatchInput): TripCrewDispatchOffer => {
      const nowIso = new Date().toISOString();
      const candidates: TripCrewCandidateOffer[] = input.candidates.map((c) => ({
        candidateId: c.candidateId,
        candidateName: c.candidateName,
        candidatePhone: c.candidatePhone,
        candidateRoleKey: c.candidateRoleKey,
        isSubscriber: c.isSubscriber ?? c.isSubscribedMember ?? true,
        isExternalToCompany: c.isExternalToCompany ?? !(c.belongsToCompany ?? false),
        status: 'pending'
      }));
      const created: TripCrewDispatchOffer = {
        id: `disp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        bookingId: input.bookingId,
        bookingCode: input.bookingCode,
        bookingKind: input.bookingKind,
        activityId: input.activityId,
        activityName: input.activityName,
        companyOwnerId: input.companyOwnerId,
        companyName: input.companyName,
        sourceType: input.sourceType || 'company_own',
        coordinatorUserId: input.coordinatorUserId,
        coordinatorName: input.coordinatorName,
        tripDate: input.tripDate,
        slotLabel: input.slotLabel,
        routeFrom: input.routeFrom,
        routeTo: input.routeTo,
        targetRole: input.targetRole,
        targetRoleLabel: CREW_TARGET_ROLE_LABELS[input.targetRole],
        offeredAmountEGP: input.offeredAmountEGP,
        offeredAmountEUR: input.offeredAmountEUR,
        currency: input.currency,
        dispatchMode: 'subscriber_broadcast',
        overallStatus: 'open_broadcast',
        candidates,
        notes: input.notes,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      setDispatches((prev) => [created, ...prev]);
      options?.onAuditSummary?.(
        `أرسل المنسق ${input.coordinatorName} عرض سعر (${input.currency === 'EUR' ? `€${input.offeredAmountEUR}` : `${input.offeredAmountEGP} ج.م`}) إلى ${candidates.length} مرشحين للحجز #${input.bookingCode}`,
        created.id,
        input.activityName
      );
      return created;
    },
    [options]
  );

  const createInternalAgreement = useCallback(
    (input: CreateInternalAgreementInput): TripCrewDispatchOffer => {
      const nowIso = new Date().toISOString();
      const candidate: TripCrewCandidateOffer = {
        candidateId: input.personProfileId,
        candidateName: input.personName,
        candidatePhone: input.personPhone,
        candidateRoleKey: input.targetRole,
        isSubscriber: false,
        isExternalToCompany: false,
        status: 'accepted',
        respondedAt: nowIso
      };
      const created: TripCrewDispatchOffer = {
        id: `disp-int-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        bookingId: input.bookingId,
        bookingCode: input.bookingCode,
        bookingKind: input.bookingKind,
        activityId: input.activityId,
        activityName: input.activityName,
        companyOwnerId: input.companyOwnerId,
        companyName: input.companyName,
        sourceType: input.sourceType || 'company_own',
        coordinatorUserId: input.coordinatorUserId,
        coordinatorName: input.coordinatorName,
        tripDate: input.tripDate,
        slotLabel: input.slotLabel,
        routeFrom: input.routeFrom,
        routeTo: input.routeTo,
        targetRole: input.targetRole,
        targetRoleLabel: CREW_TARGET_ROLE_LABELS[input.targetRole],
        offeredAmountEGP: input.offeredAmountEGP,
        offeredAmountEUR: input.offeredAmountEUR,
        currency: input.currency,
        dispatchMode: 'internal_agreement',
        overallStatus: 'internal_agreed',
        candidates: [candidate],
        winnerCandidateId: input.personProfileId,
        winnerCandidateName: input.personName,
        agreementApprovedByCoordinator: true,
        notes: input.notes,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      setDispatches((prev) => [created, ...prev]);
      options?.onAuditSummary?.(
        `اعتمد المنسق ${input.coordinatorName} اتفاق ما قبل الرحلة مع ${input.personName} (غير مشترك) بمبلغ ${input.currency === 'EUR' ? `€${input.offeredAmountEUR}` : `${input.offeredAmountEGP} ج.م`} للحجز #${input.bookingCode}`,
        created.id,
        input.activityName
      );
      return created;
    },
    [options]
  );

  /**
   * First-come-first-served race accept lock.
   */
  const acceptBroadcastOffer = useCallback(
    (
      dispatchId: string,
      candidateIdentifiers: string[],
      assetInfo?: { assetId?: string; assetLabel?: string }
    ): { ok: boolean; error?: string; updated?: TripCrewDispatchOffer } => {
      const target = dispatchesRef.current.find((d) => d.id === dispatchId);
      if (!target) {
        return { ok: false, error: 'العرض غير موجود أو تم حذفه.' };
      }
      if (target.overallStatus !== 'open_broadcast') {
        return {
          ok: false,
          error:
            target.overallStatus === 'assigned' || target.overallStatus === 'completed'
              ? `سبق وأن وافق ${target.winnerCandidateName || 'شريك آخر'} على هذا الطلب قبل قليل.`
              : 'هذا العرض لم يعد متاحاً للقبول.'
        };
      }
      const idSet = new Set(candidateIdentifiers.filter(Boolean));
      const matchedCandidate = target.candidates.find(
        (c) => idSet.has(c.candidateId) && c.status === 'pending'
      );
      if (!matchedCandidate) {
        return { ok: false, error: 'أنت غير مدرج كمرشح متاح لهذا العرض أو سبق ردّك عليه.' };
      }
      const nowIso = new Date().toISOString();
      const updated: TripCrewDispatchOffer = {
        ...target,
        overallStatus: 'assigned',
        winnerCandidateId: matchedCandidate.candidateId,
        winnerCandidateName: matchedCandidate.candidateName,
        winnerAssetId: assetInfo?.assetId,
        winnerAssetLabel: assetInfo?.assetLabel,
        updatedAt: nowIso,
        candidates: target.candidates.map((c) => {
          if (c.candidateId === matchedCandidate.candidateId) {
            return { ...c, status: 'accepted', respondedAt: nowIso };
          }
          if (c.status === 'pending') {
            return { ...c, status: 'closed_taken', respondedAt: nowIso };
          }
          return c;
        })
      };
      setDispatches((prev) => prev.map((d) => (d.id === dispatchId ? updated : d)));
      appendNotification({
        kind: 'offer_accepted',
        companyOwnerId: target.companyOwnerId,
        bookingId: target.bookingId,
        dispatchId: target.id,
        title: `موافقة سريعة على #${target.bookingCode}`,
        body: `قبل ${matchedCandidate.candidateName} عرض السعر (${target.currency === 'EUR' ? `€${target.offeredAmountEUR}` : `${target.offeredAmountEGP} ج.م`}) وتم غلق العرض لباقي المرشحين.`
      });
      options?.onAuditSummary?.(
        `وافق ${matchedCandidate.candidateName} أولاً على تكليف الحجز #${target.bookingCode}`,
        target.id,
        target.activityName
      );
      return { ok: true, updated };
    },
    [appendNotification, options]
  );

  const rejectBroadcastOffer = useCallback(
    (dispatchId: string, candidateIdentifiers: string[], reason?: string) => {
      const target = dispatchesRef.current.find((d) => d.id === dispatchId);
      if (!target) return;
      const idSet = new Set(candidateIdentifiers.filter(Boolean));
      const matched = target.candidates.find((c) => idSet.has(c.candidateId));
      if (!matched) return;
      const nowIso = new Date().toISOString();
      const updatedCandidates = target.candidates.map((c) =>
        idSet.has(c.candidateId)
          ? {
              ...c,
              status: 'rejected' as const,
              respondedAt: nowIso,
              rejectionReason: reason?.trim() || 'رفض العرض',
              responseNote: reason?.trim() || 'رفض العرض'
            }
          : c
      );
      const anyRemainingPending = updatedCandidates.some((c) => c.status === 'pending');
      const updated: TripCrewDispatchOffer = {
        ...target,
        candidates: updatedCandidates,
        overallStatus:
          target.overallStatus === 'open_broadcast' && !anyRemainingPending
            ? 'cancelled'
            : target.overallStatus,
        updatedAt: nowIso
      };
      setDispatches((prev) => prev.map((d) => (d.id === dispatchId ? updated : d)));
      appendNotification({
        kind: 'offer_rejected',
        companyOwnerId: target.companyOwnerId,
        bookingId: target.bookingId,
        dispatchId: target.id,
        title: `رفض عرض #${target.bookingCode}`,
        body: `رفض ${matched.candidateName} عرض التكليف (${reason?.trim() || 'غير متاح'}).${!anyRemainingPending ? ' جميع المرشحين رفضوا — يرجى إرسال عرض جديد.' : ''}`
      });
    },
    [appendNotification]
  );

  const withdrawAcceptedOffer = useCallback(
    (
      dispatchId: string,
      candidateIdentifiers: string[],
      reason: string,
      governance: PlatformGovernanceSettings
    ): { penalty?: PartnerPenaltyRecord; graceExempt: boolean } => {
      const target = dispatchesRef.current.find((d) => d.id === dispatchId);
      if (!target) return { graceExempt: true };
      const idSet = new Set(candidateIdentifiers.filter(Boolean));
      const winner =
        target.candidates.find((c) => c.candidateId === target.winnerCandidateId) ||
        target.candidates.find((c) => idSet.has(c.candidateId) && c.status === 'accepted');
      if (!winner) return { graceExempt: true };

      const hoursBefore = computeHoursUntilTrip(target.tripDate, target.slotLabel);
      const graceExempt =
        hoursBefore >= governance.gracePeriodHours || governance.penaltyType === 'none';

      let createdPenalty: PartnerPenaltyRecord | undefined;
      if (!graceExempt) {
        const baseEgp =
          target.currency === 'EUR' ? target.offeredAmountEUR * 52 : target.offeredAmountEGP;
        const rawPenalty =
          governance.penaltyType === 'percentage'
            ? Math.round((baseEgp * governance.penaltyValue) / 100)
            : Math.round(governance.penaltyValue);
        if (rawPenalty > 0) {
          createdPenalty = {
            id: `pen-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            dispatchId: target.id,
            bookingId: target.bookingId,
            bookingCode: target.bookingCode,
            partnerId: winner.candidateId,
            partnerName: winner.candidateName,
            companyOwnerId: target.companyOwnerId,
            amountEGP: rawPenalty,
            reason: `انسحاب بعد الموافقة (متبقي ${Math.max(0, Math.round(hoursBefore))} س < ${governance.gracePeriodHours} س): ${reason}`,
            hoursBeforeTrip: Math.max(0, Math.round(hoursBefore)),
            waivedByGracePeriod: false,
            createdAt: new Date().toISOString()
          };
          setPenalties((prev) => [createdPenalty!, ...prev]);
        }
      }

      const nowIso = new Date().toISOString();
      const updated: TripCrewDispatchOffer = {
        ...target,
        overallStatus: 'cancelled',
        cancellationReason: reason,
        updatedAt: nowIso,
        candidates: target.candidates.map((c) =>
          c.candidateId === winner.candidateId
            ? {
                ...c,
                status: 'withdrawn' as const,
                respondedAt: nowIso,
                responseNote: reason,
                withdrawalPenaltyEGP: createdPenalty?.amountEGP,
                penaltyWaived: graceExempt
              }
            : c
        )
      };
      setDispatches((prev) => prev.map((d) => (d.id === dispatchId ? updated : d)));
      appendNotification({
        kind: 'partner_withdrawn',
        companyOwnerId: target.companyOwnerId,
        bookingId: target.bookingId,
        dispatchId: target.id,
        title: `انسحاب شريك بعد الموافقة #${target.bookingCode}`,
        body: `انسحب ${winner.candidateName} (${reason})${createdPenalty ? ` — وُقعت غرامة ${createdPenalty.amountEGP} ج.م` : ' — معفى ضمن مهلة السماح'}.`
      });
      options?.onAuditSummary?.(
        `انسحب ${winner.candidateName} من تكليف #${target.bookingCode}${createdPenalty ? ` (غرامة ${createdPenalty.amountEGP} ج.م)` : ' (معفى)'}`,
        target.id,
        target.activityName
      );
      return { penalty: createdPenalty, graceExempt };
    },
    [appendNotification, options]
  );

  const cancelAndReassignDispatch = useCallback(
    (
      dispatchId: string,
      reason: string,
      applyPenaltyToAcceptedPartner: boolean,
      governance: PlatformGovernanceSettings
    ): { cancelled?: TripCrewDispatchOffer; penalty?: PartnerPenaltyRecord } => {
      const target = dispatchesRef.current.find((d) => d.id === dispatchId);
      if (!target) return {};
      const nowIso = new Date().toISOString();
      let createdPenalty: PartnerPenaltyRecord | undefined;

      if (
        applyPenaltyToAcceptedPartner &&
        target.winnerCandidateId &&
        (target.overallStatus === 'assigned' || target.overallStatus === 'internal_agreed') &&
        governance.penaltyType !== 'none'
      ) {
        const hoursBefore = computeHoursUntilTrip(target.tripDate, target.slotLabel);
        const graceExempt = hoursBefore >= governance.gracePeriodHours;
        if (!graceExempt) {
          const baseEgp =
            target.currency === 'EUR' ? target.offeredAmountEUR * 52 : target.offeredAmountEGP;
          const amount =
            governance.penaltyType === 'percentage'
              ? Math.round((baseEgp * governance.penaltyValue) / 100)
              : Math.round(governance.penaltyValue);
          if (amount > 0) {
            createdPenalty = {
              id: `pen-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
              dispatchId: target.id,
              bookingId: target.bookingId,
              bookingCode: target.bookingCode,
              partnerId: target.winnerCandidateId,
              partnerName: target.winnerCandidateName || 'الشريك المعين',
              companyOwnerId: target.companyOwnerId,
              amountEGP: amount,
              reason: `إلغاء تكليف بعد الموافقة: ${reason}`,
              hoursBeforeTrip: Math.max(0, Math.round(hoursBefore)),
              waivedByGracePeriod: false,
              createdAt: nowIso
            };
            setPenalties((prev) => [createdPenalty!, ...prev]);
          }
        }
      }

      const cancelled: TripCrewDispatchOffer = {
        ...target,
        overallStatus: 'cancelled',
        cancellationReason: reason,
        updatedAt: nowIso,
        candidates: target.candidates.map((c) =>
          c.candidateId === target.winnerCandidateId
            ? {
                ...c,
                status: 'cancelled_by_coordinator' as const,
                respondedAt: nowIso,
                responseNote: reason
              }
            : c
        )
      };
      setDispatches((prev) => prev.map((d) => (d.id === dispatchId ? cancelled : d)));
      appendNotification({
        kind: 'reassigned',
        companyOwnerId: target.companyOwnerId,
        bookingId: target.bookingId,
        dispatchId: target.id,
        title: `إلغاء وتكليف بديل #${target.bookingCode}`,
        body: `تم إلغاء التكليف السابق (${reason}) — جاهز لإرسال تكليف جديد.`
      });
      options?.onAuditSummary?.(
        `ألغى المنسق تكليف #${target.bookingCode} لإعادة التعيين (${reason})`,
        target.id,
        target.activityName
      );
      return { cancelled, penalty: createdPenalty };
    },
    [appendNotification, options]
  );

  const markDispatchCompleted = useCallback(
    (dispatchId: string) => {
      const nowIso = new Date().toISOString();
      setDispatches((prev) =>
        prev.map((d) =>
          d.id === dispatchId ? { ...d, overallStatus: 'completed', updatedAt: nowIso } : d
        )
      );
    },
    []
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback((companyOwnerId?: string) => {
    setNotifications((prev) =>
      prev.map((n) =>
        !companyOwnerId || n.companyOwnerId === companyOwnerId ? { ...n, read: true } : n
      )
    );
  }, []);

  return {
    dispatches,
    penalties,
    notifications,
    createBroadcastDispatch,
    createInternalAgreement,
    acceptBroadcastOffer,
    rejectBroadcastOffer,
    withdrawAcceptedOffer,
    cancelAndReassignDispatch,
    markDispatchCompleted,
    pushNewBookingNotification,
    markNotificationRead,
    markAllNotificationsRead
  };
}
