import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Filter,
  ListChecks,
  MapPin,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  XCircle
} from 'lucide-react';
import type { Activity } from '../../types/activity';
import type { AppUser } from '../../types/auth';
import { resolveUserRoleKey } from '../../types/auth';
import {
  CREW_TARGET_ROLE_LABELS,
  CoordinatorNotification,
  CrewTargetRoleKey,
  PartnerPenaltyRecord,
  PlatformGovernanceSettings,
  TripCrewDispatchOffer
} from '../../types/coordinator';
import type { EquipmentItem } from '../../types/equipment';
import type { LogisticsVehicle } from '../../types/logistics';
import type { PersonProfile, PersonProfileRole } from '../../types/personProfile';
import type { TripRecord } from '../../types/trip';
import type { SubscriberActivityProfitEntry } from '../../hooks/useSubscriberResaleStore';
import { computeHoursUntilTrip } from '../../hooks/useCoordinatorStore';
import type { TripBooking } from '../bookings/BookingsManagerView';
import type { BookingRequest } from '../trips/BookingQueueModal';

interface CoordinatorDispatchViewProps {
  currentUser: AppUser;
  allUsers: AppUser[];
  activities: Activity[];
  trips: TripRecord[];
  activityBookings: BookingRequest[];
  tripBookings: TripBooking[];
  resaleMarkupsByKey: Record<string, SubscriberActivityProfitEntry>;
  personProfiles: PersonProfile[];
  equipments: EquipmentItem[];
  logisticsVehicles: LogisticsVehicle[];
  dispatches: TripCrewDispatchOffer[];
  penalties: PartnerPenaltyRecord[];
  notifications: CoordinatorNotification[];
  governance: PlatformGovernanceSettings;
  onCreateBroadcastDispatch: (input: {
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
      isSubscribedMember: boolean;
      belongsToCompany: boolean;
    }>;
    notes?: string;
  }) => TripCrewDispatchOffer;
  onCreateInternalAgreement: (input: {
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
  }) => TripCrewDispatchOffer;
  onCancelAndReassignDispatch: (
    dispatchId: string,
    reason: string,
    applyPenaltyToAcceptedPartner: boolean,
    governance: PlatformGovernanceSettings
  ) => { cancelled?: TripCrewDispatchOffer; penalty?: PartnerPenaltyRecord };
  onMarkDispatchCompleted: (dispatchId: string) => void;
  onMarkNotificationRead: (notificationId: string) => void;
  onMarkAllNotificationsRead: (companyOwnerId?: string) => void;
  onCreateCompanyPersonProfile?: (input: {
    id: string;
    name: string;
    phone: string;
    companyName: string;
    roles: PersonProfileRole[];
    notes?: string;
  }) => Promise<PersonProfile> | PersonProfile;
}

interface ScopedBookingItem {
  id: string;
  bookingCode: string;
  bookingKind: 'activity_booking' | 'trip_booking';
  activityId?: string;
  title: string;
  customerName: string;
  customerPhone: string;
  tripDate: string;
  slotLabel: string;
  pickupLocation: string;
  dropoffLocation: string;
  paxCount: number;
  customerType: 'egyptian' | 'foreigner';
  totalNative: number;
  statusLabel: string;
  scopeType: 'company_own' | 'resale_markup';
  ownerCompanyName: string;
}

interface CandidateOption {
  candidateId: string;
  candidateName: string;
  candidatePhone?: string;
  candidateRoleKey: CrewTargetRoleKey;
  roleBadgeLabel: string;
  isSubscribedMember: boolean;
  belongsToCompany: boolean;
  verificationStatus?: 'verified' | 'pending_review' | 'rejected';
  defaultPriceEGP?: number;
  assetSummary?: string;
  isBusyOnSlot: boolean;
  busyReason?: string;
}

function mapUserOrProfileToCrewRole(
  userRoleKey: string,
  personRoles: PersonProfileRole[] = [],
  notes = ''
): CrewTargetRoleKey {
  if (userRoleKey === 'driver' || personRoles.includes('driver_vehicle_owner')) return 'driver';
  if (userRoleKey === 'equipment_owner' || personRoles.includes('equipment_owner') || personRoles.includes('quad_owner')) {
    return 'equipment_owner';
  }
  if (userRoleKey === 'tour_guide') {
    return notes.includes('غطاس') || notes.toLowerCase().includes('div') ? 'diver' : 'tour_guide';
  }
  if (userRoleKey === 'bazaar_owner') return 'bazaar_owner';
  if (userRoleKey === 'delegate' || personRoles.includes('crew_rep')) return 'delegate';
  return 'tour_guide';
}

export const CoordinatorDispatchView: React.FC<CoordinatorDispatchViewProps> = ({
  currentUser,
  allUsers,
  activities,
  trips,
  activityBookings,
  tripBookings,
  resaleMarkupsByKey,
  personProfiles,
  equipments,
  logisticsVehicles,
  dispatches,
  penalties,
  notifications,
  governance,
  onCreateBroadcastDispatch,
  onCreateInternalAgreement,
  onCancelAndReassignDispatch,
  onMarkDispatchCompleted,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onCreateCompanyPersonProfile
}) => {
  const currentRoleKey = resolveUserRoleKey(currentUser);
  const isPlatformAdmin = currentRoleKey === 'platform_admin';

  // Resolve company owner ID (either parentSubscriberId for coordinator or own ID for subscriber/admin)
  const availableCompanyOwners = useMemo(() => {
    const owners = allUsers.filter((u) => {
      const rk = resolveUserRoleKey(u);
      return rk === 'subscriber_owner' || rk === 'platform_admin';
    });
    return owners;
  }, [allUsers]);

  const defaultCompanyOwnerId = useMemo(() => {
    if (currentUser.parentSubscriberId) return currentUser.parentSubscriberId;
    if (currentRoleKey === 'trip_coordinator') {
      const matched = allUsers.find(
        (u) =>
          (resolveUserRoleKey(u) === 'subscriber_owner' ||
            resolveUserRoleKey(u) === 'platform_admin') &&
          u.companyName.trim().toLowerCase() === currentUser.companyName.trim().toLowerCase()
      );
      if (matched) return matched.id;
    }
    return currentUser.id;
  }, [allUsers, currentRoleKey, currentUser.companyName, currentUser.id, currentUser.parentSubscriberId]);

  const [selectedCompanyOwnerId, setSelectedCompanyOwnerId] = useState<string>(defaultCompanyOwnerId);
  const effectiveCompanyOwnerId = isPlatformAdmin ? selectedCompanyOwnerId : defaultCompanyOwnerId;

  const effectiveCompanyOwner = useMemo(
    () =>
      allUsers.find((u) => u.id === effectiveCompanyOwnerId) || {
        id: effectiveCompanyOwnerId,
        name: currentUser.name,
        companyName: currentUser.companyName
      },
    [allUsers, currentUser.companyName, currentUser.name, effectiveCompanyOwnerId]
  );

  // Scope & List Filter State
  const [scopeFilter, setScopeFilter] = useState<'all' | 'company_own' | 'resale_markup'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState<string>('');
  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState(true);

  // Dispatch Form State
  const [dispatchModeTab, setDispatchModeTab] = useState<'subscriber_broadcast' | 'internal_agreement'>(
    'subscriber_broadcast'
  );
  const [targetRole, setTargetRole] = useState<CrewTargetRoleKey>('driver');
  const [candidateOriginFilter, setCandidateOriginFilter] = useState<'all' | 'company_only' | 'sanosa_public'>('all');
  const [showBusyCandidates, setShowBusyCandidates] = useState(false);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [routeFrom, setRouteFrom] = useState('');
  const [routeTo, setRouteTo] = useState('');
  const [offeredCurrency, setOfferedCurrency] = useState<'EGP' | 'EUR'>('EGP');
  const [offeredAmount, setOfferedAmount] = useState<number>(350);
  const [dispatchNotes, setDispatchNotes] = useState('');
  const [feedbackNotice, setFeedbackNotice] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Non-subscriber agreement state
  const [internalProfileId, setInternalProfileId] = useState<string>('__new__');
  const [internalNewName, setInternalNewName] = useState('');
  const [internalNewPhone, setInternalNewPhone] = useState('');

  // Reassign inline modal/drawer state
  const [reassigningDispatchId, setReassigningDispatchId] = useState<string | null>(null);
  const [reassignReason, setReassignReason] = useState('تغيير تشغيلي وتكليف بديل للرحلة');
  const [reassignApplyPenalty, setReassignApplyPenalty] = useState(false);

  // Resold entries owned by Company X
  const companyResaleMap = useMemo(() => {
    const map = new Map<string, SubscriberActivityProfitEntry>();
    Object.values(resaleMarkupsByKey).forEach((entry) => {
      if (entry && entry.enabled && entry.subscriberId === effectiveCompanyOwnerId) {
        map.set(entry.activityId, entry);
      }
    });
    return map;
  }, [effectiveCompanyOwnerId, resaleMarkupsByKey]);

  const companyOwnActivitiesCount = useMemo(
    () =>
      [...activities, ...trips].filter((a) => a.owner?.id === effectiveCompanyOwnerId).length,
    [activities, effectiveCompanyOwnerId, trips]
  );

  // Scoped Bookings: Company Own OR Resold with Profit Margin
  const scopedBookings = useMemo<ScopedBookingItem[]>(() => {
    const expMap = new Map<string, Activity | TripRecord>();
    activities.forEach((a) => expMap.set(a.id, a));
    trips.forEach((t) => expMap.set(t.id, t));

    const out: ScopedBookingItem[] = [];

    for (const b of activityBookings) {
      if (b.status === 'rejected' || b.status === 'auto_cancelled') continue;
      const exp = expMap.get(b.activityId);
      const isCompanyOwn =
        exp?.owner?.id === effectiveCompanyOwnerId ||
        b.registeredCompanyId === effectiveCompanyOwnerId ||
        (!exp && !b.registeredCompanyId && effectiveCompanyOwnerId === 'user-ahmed');
      const isResale = companyResaleMap.has(b.activityId);
      if (!isCompanyOwn && !isResale) continue;

      const scopeType: ScopedBookingItem['scopeType'] = isCompanyOwn
        ? 'company_own'
        : 'resale_markup';
      if (scopeFilter !== 'all' && scopeFilter !== scopeType) continue;

      out.push({
        id: b.id,
        bookingCode: b.bookingCode,
        bookingKind: 'activity_booking',
        activityId: b.activityId,
        title: b.activityName,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        tripDate: b.tripDate,
        slotLabel: b.slotLabel,
        pickupLocation: b.pickupLocation || exp?.logistics?.pickupPoint || 'نقطة الاستقبال بالمدينة',
        dropoffLocation: exp?.logistics?.dropoffPoint || exp?.location?.primarySite || b.activityName,
        paxCount: (b.adultsCount || 0) + (b.childrenCount || 0) + (b.infantsCount || 0),
        customerType: b.customerType,
        totalNative: b.customerType === 'egyptian' ? b.totalPriceEGP : b.totalPriceEUR,
        statusLabel:
          b.status === 'completed'
            ? 'مكتمل'
            : b.status === 'approved'
              ? 'مؤكد'
              : 'بانتظار الاعتماد',
        scopeType,
        ownerCompanyName:
          exp?.owner?.companyName ||
          b.registeredCompanyName ||
          effectiveCompanyOwner.companyName
      });
    }

    for (const tb of tripBookings) {
      if (tb.status === 'cancelled') continue;
      const linkedExp = tb.activityId
        ? expMap.get(tb.activityId)
        : trips.find((t) => t.name === tb.tripTitle) ||
          activities.find((a) => tb.linkedActivities.includes(a.name));
      const isCompanyOwn =
        linkedExp?.owner?.id === effectiveCompanyOwnerId ||
        (!linkedExp && effectiveCompanyOwnerId === 'user-ahmed');
      const isResale = Boolean(linkedExp && companyResaleMap.has(linkedExp.id));
      if (!isCompanyOwn && !isResale) continue;

      const scopeType: ScopedBookingItem['scopeType'] = isCompanyOwn
        ? 'company_own'
        : 'resale_markup';
      if (scopeFilter !== 'all' && scopeFilter !== scopeType) continue;

      out.push({
        id: tb.id,
        bookingCode: tb.bookingCode,
        bookingKind: 'trip_booking',
        activityId: linkedExp?.id,
        title: tb.tripTitle,
        customerName: tb.customerName,
        customerPhone: tb.customerPhone,
        tripDate: tb.departureDate,
        slotLabel: tb.departureTime,
        pickupLocation: tb.transportInfo || 'نقطة التجمع / الفندق',
        dropoffLocation: linkedExp?.location?.primarySite || tb.tripTitle,
        paxCount: (tb.adultsCount || 0) + (tb.childrenCount || 0) + (tb.infantsCount || 0),
        customerType: tb.customerType,
        totalNative: tb.customerType === 'egyptian' ? tb.totalPriceEGP : tb.totalPriceEUR,
        statusLabel:
          tb.status === 'completed'
            ? 'مكتمل'
            : tb.status === 'confirmed'
              ? 'مؤكد'
              : 'بانتظار الاعتماد',
        scopeType,
        ownerCompanyName: linkedExp?.owner?.companyName || effectiveCompanyOwner.companyName
      });
    }

    const q = searchQuery.trim().toLowerCase();
    return out.filter((item) => {
      if (!q) return true;
      return (
        item.bookingCode.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q)
      );
    });
  }, [
    activities,
    activityBookings,
    companyResaleMap,
    effectiveCompanyOwner.companyName,
    effectiveCompanyOwnerId,
    scopeFilter,
    searchQuery,
    tripBookings,
    trips
  ]);

  const activeBooking = useMemo(
    () => scopedBookings.find((b) => b.id === selectedBookingId) || scopedBookings[0] || null,
    [scopedBookings, selectedBookingId]
  );

  // Auto-populate routeFrom / routeTo when booking changes
  React.useEffect(() => {
    if (!activeBooking) return;
    setRouteFrom(activeBooking.pickupLocation);
    setRouteTo(activeBooking.dropoffLocation);
    setSelectedCandidateIds([]);
  }, [activeBooking?.id]);

  // Busy Candidate Detection on activeBooking.tripDate + slotLabel
  const busyCandidateMap = useMemo(() => {
    const map = new Map<string, string>();
    if (!activeBooking) return map;
    const targetDate = activeBooking.tripDate;
    const targetSlot = activeBooking.slotLabel;

    for (const d of dispatches) {
      if (
        d.bookingId !== activeBooking.id &&
        (d.overallStatus === 'assigned' || d.overallStatus === 'internal_agreed') &&
        d.tripDate === targetDate &&
        d.slotLabel === targetSlot &&
        d.winnerCandidateId
      ) {
        map.set(d.winnerCandidateId, `مشغول في حجز #${d.bookingCode} (${d.activityName})`);
      }
    }

    for (const b of activityBookings) {
      if (
        b.id !== activeBooking.id &&
        b.status !== 'rejected' &&
        b.status !== 'auto_cancelled' &&
        b.status !== 'completed' &&
        b.tripDate === targetDate &&
        b.slotLabel === targetSlot &&
        b.assignedDriverId
      ) {
        map.set(b.assignedDriverId, `معين في توصيل حجز #${b.bookingCode}`);
      }
    }
    return map;
  }, [activeBooking, activityBookings, dispatches]);

  // Candidate List (Subscribing users + Company X person profiles)
  const { subscriberCandidates, blockedUnverifiedCount } = useMemo(() => {
    const list: CandidateOption[] = [];
    let blockedCount = 0;

    for (const u of allUsers) {
      const rk = resolveUserRoleKey(u);
      if (
        rk !== 'driver' &&
        rk !== 'equipment_owner' &&
        rk !== 'tour_guide' &&
        rk !== 'delegate' &&
        rk !== 'bazaar_owner'
      ) {
        continue;
      }

      const matchingProfile = personProfiles.find(
        (p) => p.linkedUserId === u.id || p.id === `prof-${u.id}`
      );
      const roleKey = mapUserOrProfileToCrewRole(rk, matchingProfile?.roles, matchingProfile?.notes);
      if (roleKey !== targetRole) continue;

      const verStatus =
        matchingProfile?.verificationStatus || u.partnerVerificationStatus || 'verified';
      if (
        verStatus === 'pending_review' &&
        governance.unverifiedPartnerMode === 'block_until_verified'
      ) {
        blockedCount += 1;
        continue;
      }

      const belongsToCompany =
        u.parentSubscriberId === effectiveCompanyOwnerId ||
        u.companyName.trim().toLowerCase() === effectiveCompanyOwner.companyName.trim().toLowerCase();

      if (candidateOriginFilter === 'company_only' && !belongsToCompany) continue;
      if (candidateOriginFilter === 'sanosa_public' && belongsToCompany) continue;

      const userVeh = logisticsVehicles.find(
        (v) => v.ownerId === u.id || v.partnerId === u.id || v.personCustody?.claimedUserId === u.id
      );
      const userEq = equipments.find(
        (e) => e.ownerId === u.id || e.personCustody?.claimedUserId === u.id
      );

      const busyReason =
        busyCandidateMap.get(u.id) ||
        (matchingProfile ? busyCandidateMap.get(matchingProfile.id) : undefined);

      list.push({
        candidateId: u.id,
        candidateName: u.name,
        candidatePhone: u.phone,
        candidateRoleKey: roleKey,
        roleBadgeLabel: CREW_TARGET_ROLE_LABELS[roleKey],
        isSubscribedMember: true,
        belongsToCompany,
        verificationStatus: verStatus,
        defaultPriceEGP: u.defaultServicePriceEGP || userVeh?.pricePerTripEGP || undefined,
        assetSummary: userVeh
          ? `${userVeh.name} (${userVeh.plateOrCode})`
          : userEq
            ? userEq.name
            : undefined,
        isBusyOnSlot: Boolean(busyReason),
        busyReason
      });
    }

    return { subscriberCandidates: list, blockedUnverifiedCount: blockedCount };
  }, [
    allUsers,
    busyCandidateMap,
    candidateOriginFilter,
    effectiveCompanyOwner.companyName,
    effectiveCompanyOwnerId,
    equipments,
    governance.unverifiedPartnerMode,
    logisticsVehicles,
    personProfiles,
    targetRole
  ]);

  // Company X Non-subscriber Person Profiles (for Pre-trip Agreement)
  const companyInternalPeople = useMemo(() => {
    return personProfiles.filter(
      (p) =>
        !p.linkedUserId &&
        (p.addedByUserId === effectiveCompanyOwnerId ||
          p.companyName.trim().toLowerCase() ===
            effectiveCompanyOwner.companyName.trim().toLowerCase())
    );
  }, [effectiveCompanyOwner.companyName, effectiveCompanyOwnerId, personProfiles]);

  const dispatchesForActiveBooking = useMemo(() => {
    if (!activeBooking) return [];
    return dispatches.filter((d) => d.bookingId === activeBooking.id);
  }, [activeBooking, dispatches]);

  const scopedNotifications = useMemo(() => {
    return notifications.filter(
      (n) => isPlatformAdmin || n.companyOwnerId === effectiveCompanyOwnerId
    );
  }, [effectiveCompanyOwnerId, isPlatformAdmin, notifications]);

  const unreadNotificationsCount = scopedNotifications.filter((n) => !n.read).length;

  const toggleCandidateSelect = (candidateId: string, isBusy: boolean) => {
    if (isBusy) return;
    setSelectedCandidateIds((prev) =>
      prev.includes(candidateId) ? prev.filter((id) => id !== candidateId) : [...prev, candidateId]
    );
  };

  const handleSelectAllAvailable = () => {
    const availIds = subscriberCandidates
      .filter((c) => !c.isBusyOnSlot)
      .map((c) => c.candidateId);
    setSelectedCandidateIds(availIds);
  };

  const handleSubmitBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBooking) return;
    if (selectedCandidateIds.length === 0) {
      setFeedbackNotice({
        type: 'error',
        text: 'يرجى تحديد شريك أو سائق واحد على الأقل لإرسال عرض السعر.'
      });
      return;
    }
    if (!offeredAmount || offeredAmount <= 0) {
      setFeedbackNotice({
        type: 'error',
        text: 'يرجى تحديد قيمة عرض السعر بشكل واضح أكبر من صفر.'
      });
      return;
    }
    const chosen = subscriberCandidates.filter((c) => selectedCandidateIds.includes(c.candidateId));
    onCreateBroadcastDispatch({
      bookingId: activeBooking.id,
      bookingCode: activeBooking.bookingCode,
      bookingKind: activeBooking.bookingKind,
      activityId: activeBooking.activityId,
      activityName: activeBooking.title,
      companyOwnerId: effectiveCompanyOwnerId,
      companyName: effectiveCompanyOwner.companyName,
      sourceType: activeBooking.scopeType,
      coordinatorUserId: currentUser.id,
      coordinatorName: currentUser.name,
      tripDate: activeBooking.tripDate,
      slotLabel: activeBooking.slotLabel,
      routeFrom: routeFrom.trim() || activeBooking.pickupLocation,
      routeTo: routeTo.trim() || activeBooking.dropoffLocation,
      targetRole,
      offeredAmountEGP: offeredCurrency === 'EGP' ? offeredAmount : 0,
      offeredAmountEUR: offeredCurrency === 'EUR' ? offeredAmount : 0,
      currency: offeredCurrency,
      candidates: chosen.map((c) => ({
        candidateId: c.candidateId,
        candidateName: c.candidateName,
        candidatePhone: c.candidatePhone,
        candidateRoleKey: c.candidateRoleKey,
        isSubscribedMember: true,
        belongsToCompany: c.belongsToCompany
      })),
      notes: dispatchNotes.trim() || undefined
    });

    setSelectedCandidateIds([]);
    setDispatchNotes('');
    setFeedbackNotice({
      type: 'success',
      text: `تم إرسال عرض السعر (${offeredCurrency === 'EUR' ? `€${offeredAmount}` : `${offeredAmount} ج.م`}) إلى ${chosen.length} مرشحين — من يوافق أولاً يقبل أولاً.`
    });
  };

  const handleSubmitInternalAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBooking) return;
    if (!offeredAmount || offeredAmount <= 0) {
      setFeedbackNotice({
        type: 'error',
        text: 'يرجى كتابة سعر الاتفاق قبل الاعتماد.'
      });
      return;
    }

    let finalProfileId = internalProfileId;
    let finalPersonName = '';
    let finalPersonPhone = '';

    if (internalProfileId === '__new__') {
      if (!internalNewName.trim()) {
        setFeedbackNotice({
          type: 'error',
          text: 'يرجى كتابة اسم الشخص غير المشترك أو اختياره من القائمة.'
        });
        return;
      }
      finalPersonName = internalNewName.trim();
      finalPersonPhone = internalNewPhone.trim() || '+20 100 000 0000';
      finalProfileId = `prof-ext-${Date.now().toString(36)}`;
      if (onCreateCompanyPersonProfile) {
        await onCreateCompanyPersonProfile({
          id: finalProfileId,
          name: finalPersonName,
          phone: finalPersonPhone,
          companyName: effectiveCompanyOwner.companyName,
          roles: [
            targetRole === 'driver'
              ? 'driver_vehicle_owner'
              : targetRole === 'equipment_owner'
                ? 'equipment_owner'
                : 'crew_rep'
          ],
          notes: `مضاف من منسق الرحلات (${CREW_TARGET_ROLE_LABELS[targetRole]}) — غير مشترك`
        });
      }
    } else {
      const existing = companyInternalPeople.find((p) => p.id === internalProfileId);
      if (!existing) return;
      finalPersonName = existing.name;
      finalPersonPhone = existing.phone;
    }

    onCreateInternalAgreement({
      bookingId: activeBooking.id,
      bookingCode: activeBooking.bookingCode,
      bookingKind: activeBooking.bookingKind,
      activityId: activeBooking.activityId,
      activityName: activeBooking.title,
      companyOwnerId: effectiveCompanyOwnerId,
      companyName: effectiveCompanyOwner.companyName,
      sourceType: activeBooking.scopeType,
      coordinatorUserId: currentUser.id,
      coordinatorName: currentUser.name,
      tripDate: activeBooking.tripDate,
      slotLabel: activeBooking.slotLabel,
      routeFrom: routeFrom.trim() || activeBooking.pickupLocation,
      routeTo: routeTo.trim() || activeBooking.dropoffLocation,
      targetRole,
      offeredAmountEGP: offeredCurrency === 'EGP' ? offeredAmount : 0,
      offeredAmountEUR: offeredCurrency === 'EUR' ? offeredAmount : 0,
      currency: offeredCurrency,
      personProfileId: finalProfileId,
      personName: finalPersonName,
      personPhone: finalPersonPhone,
      notes: dispatchNotes.trim() || undefined
    });

    setInternalNewName('');
    setInternalNewPhone('');
    setDispatchNotes('');
    setFeedbackNotice({
      type: 'success',
      text: `تم اعتماد «تم الاتفاق قبل خروج الرحلة» مع ${finalPersonName} بمبلغ ${offeredCurrency === 'EUR' ? `€${offeredAmount}` : `${offeredAmount} ج.م`} وحفظ استحقاقه المالي.`
    });
  };

  const handleConfirmReassign = (dispatch: TripCrewDispatchOffer) => {
    const res = onCancelAndReassignDispatch(
      dispatch.id,
      reassignReason.trim() || 'إعادة تكليف من المنسق',
      reassignApplyPenalty,
      governance
    );
    // Prefill form for quick replacement dispatch
    setTargetRole(dispatch.targetRole);
    setRouteFrom(dispatch.routeFrom);
    setRouteTo(dispatch.routeTo);
    setOfferedCurrency(dispatch.currency);
    setOfferedAmount(
      dispatch.currency === 'EUR' ? dispatch.offeredAmountEUR : dispatch.offeredAmountEGP
    );
    setDispatchModeTab('subscriber_broadcast');
    setReassigningDispatchId(null);
    setFeedbackNotice({
      type: 'info',
      text: res.penalty
        ? `تم إلغاء التكليف وتوقيع غرامة ${res.penalty.amountEGP} ج.م — النموذج جاهز لتكليف البديل.`
        : 'تم إلغاء التكليف السابق والنموذج جاهز لإرسال تكليف بديل الآن.'
    });
  };

  const visibleCandidates = showBusyCandidates
    ? subscriberCandidates
    : subscriberCandidates.filter((c) => !c.isBusyOnSlot);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-600/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <ListChecks className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white flex flex-wrap items-center gap-2">
              <span>منسق الرحلات وتجهيز الطاقم</span>
              <span className="text-xs px-2.5 py-0.5 rounded-lg bg-cyan-950/70 border border-cyan-500/30 text-cyan-300 font-semibold">
                {effectiveCompanyOwner.companyName}
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              نطاق العمل: أنشطة الشركة ({companyOwnActivitiesCount}) والأنشطة المضافة بهامش ربح ({companyResaleMap.size}) · اختيار الطاقم المتاح وإرسال عروض السعر (من يوافق أولاً يقبل أولاً) أو اعتماد اتفاق ما قبل الرحلة.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPlatformAdmin && availableCompanyOwners.length > 1 && (
            <select
              value={effectiveCompanyOwnerId}
              onChange={(e) => setSelectedCompanyOwnerId(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              {availableCompanyOwners.map((o) => (
                <option key={o.id} value={o.id}>
                  شركة: {o.companyName}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setShowNotificationsDrawer((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bell className="w-4 h-4 text-amber-400" />
            <span>إشعارات الحجز والطاقم</span>
            {unreadNotificationsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono tabular-nums text-[10px]">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Live Governance Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-slate-400">حالة «قيد المراجعة»:</span>
          </div>
          <span className="font-bold text-white">
            {governance.unverifiedPartnerMode === 'block_until_verified'
              ? 'ممنوع من التكليف حتى التوثيق'
              : 'مسموح مع شارة غير موثق'}
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-slate-400">إلغاء وتكليف بديل:</span>
          </div>
          <span className="font-bold text-white">
            {governance.allowCoordinatorReassign ? 'مفعل للمنسق' : 'مغلق من الإدارة'}
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-slate-400">الغرامة / مهلة الإعفاء:</span>
          </div>
          <span className="font-bold text-white font-mono tabular-nums">
            {governance.penaltyType === 'none'
              ? 'بدون غرامة'
              : governance.penaltyType === 'fixed_egp'
                ? `${governance.penaltyValue} ج.م · مهلة ${governance.gracePeriodHours} س`
                : `${governance.penaltyValue}% · مهلة ${governance.gracePeriodHours} س`}
          </span>
        </div>
      </div>

      {/* Notifications Panel */}
      {showNotificationsDrawer && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <h2 className="text-xs font-bold text-amber-300 flex items-center gap-2">
              <Bell className="w-4 h-4" />
              <span>سجل الإشعارات الفورية ({scopedNotifications.length})</span>
            </h2>
            {unreadNotificationsCount > 0 && (
              <button
                type="button"
                onClick={() => onMarkAllNotificationsRead(isPlatformAdmin ? undefined : effectiveCompanyOwnerId)}
                className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer whitespace-nowrap"
              >
                تعليم الكل كمقروء
              </button>
            )}
          </div>

          {scopedNotifications.length === 0 ? (
            <div className="text-xs text-slate-400 py-2">
              لا توجد إشعارات جديدة حالياً. ستظهر هنا الحجوزات القادمة وردود الطاقم فور حدوثها.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto">
              {scopedNotifications.slice(0, 9).map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => {
                    onMarkNotificationRead(notif.id);
                    if (notif.bookingId) {
                      setSelectedBookingId(notif.bookingId);
                    }
                  }}
                  className={`text-right p-3 rounded-xl border transition-colors cursor-pointer ${
                    notif.read
                      ? 'bg-slate-950/60 border-slate-800 text-slate-400'
                      : 'bg-amber-950/25 border-amber-500/40 text-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-xs truncate">{notif.title}</span>
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] leading-relaxed line-clamp-2">{notif.body}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {feedbackNotice && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 ${
            feedbackNotice.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
              : feedbackNotice.type === 'error'
                ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                : 'bg-cyan-950/60 border-cyan-500/40 text-cyan-200'
          }`}
        >
          <span>{feedbackNotice.text}</span>
          <button
            type="button"
            onClick={() => setFeedbackNotice(null)}
            className="text-slate-300 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Right Column: Scoped Bookings List */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-cyan-400" />
              <span>حجوزات النطاق ({scopedBookings.length})</span>
            </h2>
          </div>

          {/* Scope Tabs */}
          <div className="grid grid-cols-3 gap-1.5 bg-slate-950 border border-slate-800 rounded-xl p-1 text-[11px]">
            {[
              { id: 'all' as const, label: 'الكل' },
              { id: 'company_own' as const, label: 'أنشطة الشركة' },
              { id: 'resale_markup' as const, label: 'بهامش ربح' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScopeFilter(tab.id)}
                className={`py-1.5 px-2 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  scopeFilter === tab.id
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث برقم الحجز، النشاط، أو العميل..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Bookings List */}
          <div className="space-y-2 max-h-[640px] overflow-y-auto pr-0.5">
            {scopedBookings.length === 0 ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 text-center text-xs text-slate-400">
                لا توجد حجوزات مطابقة لنطاق الشركة أو هامش الربح المحدد.
              </div>
            ) : (
              scopedBookings.map((b) => {
                const bookingDispatches = dispatches.filter((d) => d.bookingId === b.id);
                const assignedCount = bookingDispatches.filter(
                  (d) =>
                    d.overallStatus === 'assigned' ||
                    d.overallStatus === 'internal_agreed' ||
                    d.overallStatus === 'completed'
                ).length;
                const openCount = bookingDispatches.filter(
                  (d) => d.overallStatus === 'open_broadcast'
                ).length;
                const isSelected = activeBooking?.id === b.id;

                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBookingId(b.id)}
                    className={`w-full text-right p-3.5 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-cyan-950/35 border-cyan-500/60'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-xs text-cyan-300 tabular-nums">
                        #{b.bookingCode}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                          b.scopeType === 'company_own'
                            ? 'bg-emerald-950/60 border border-emerald-700/40 text-emerald-300'
                            : 'bg-amber-950/60 border border-amber-700/40 text-amber-300'
                        }`}
                      >
                        {b.scopeType === 'company_own' ? 'نشاط الشركة' : 'مضاف بهامش ربح'}
                      </span>
                    </div>

                    <div className="font-bold text-xs text-white line-clamp-1">{b.title}</div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono tabular-nums">
                      <span>{b.tripDate}</span>
                      <span>· {b.slotLabel}</span>
                      <span>· {b.paxCount} أفراد</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80 text-[11px]">
                      <span className="text-slate-300 truncate">{b.customerName}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {assignedCount > 0 && (
                          <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-600/40 text-emerald-300 font-bold tabular-nums">
                            {assignedCount} طاقم معين
                          </span>
                        )}
                        {openCount > 0 && (
                          <span className="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-600/40 text-amber-300 font-bold tabular-nums">
                            {openCount} بانتظار الرد
                          </span>
                        )}
                        {assignedCount === 0 && openCount === 0 && (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                            بدون تكليف بعد
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Left Column: Selected Booking Dispatch Workspace */}
        <div className="lg:col-span-7 space-y-5">
          {!activeBooking ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
              اختر حجزاً من القائمة لبدء تنسيق الطاقم وإرسال عروض الأسعار.
            </div>
          ) : (
            <>
              {/* Active Booking Header Summary */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-sm text-cyan-300 tabular-nums">
                        #{activeBooking.bookingCode}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                        {activeBooking.statusLabel}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {activeBooking.scopeType === 'company_own' ? 'نشاط الشركة' : 'مضاف بهامش ربح'}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-1">{activeBooking.title}</h3>
                  </div>

                  <div className="text-left font-mono tabular-nums">
                    <div className="text-[11px] text-slate-400">قيمة الحجز للعميل</div>
                    <div className="text-sm font-bold text-emerald-300">
                      {activeBooking.customerType === 'egyptian'
                        ? `${activeBooking.totalNative} ج.م`
                        : `€${activeBooking.totalNative}`}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5">
                    <div className="text-[10px] text-slate-400">العميل والمشاركون</div>
                    <div className="font-bold text-white mt-0.5">{activeBooking.customerName}</div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5 tabular-nums">
                      {activeBooking.paxCount} أفراد · {activeBooking.customerPhone}
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5">
                    <div className="text-[10px] text-slate-400">تاريخ وموعد الرحلة</div>
                    <div className="font-bold text-cyan-300 font-mono tabular-nums mt-0.5">
                      {activeBooking.tripDate}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">{activeBooking.slotLabel}</div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5">
                    <div className="text-[10px] text-slate-400">نقطة الاستقبال الافتراضية</div>
                    <div className="font-bold text-white mt-0.5 line-clamp-2">
                      {activeBooking.pickupLocation}
                    </div>
                  </div>
                </div>
              </div>

              {/* Existing Dispatches on Selected Booking */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-400" />
                    <span>طاقم وتكليفات هذا الحجز ({dispatchesForActiveBooking.length})</span>
                  </h3>
                </div>

                {dispatchesForActiveBooking.length === 0 ? (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-slate-400">
                    لم يتم إرسال أي عروض أسعار أو اعتماد اتفاق طاقم لهذا الحجز بعد. استخدم النموذج بالأسفل لاختيار السائق/المرشد/المعدة.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {dispatchesForActiveBooking.map((disp) => {
                      const amountLabel =
                        disp.currency === 'EUR'
                          ? `€${disp.offeredAmountEUR}`
                          : `${disp.offeredAmountEGP} ج.م`;
                      const hoursLeft = computeHoursUntilTrip(disp.tripDate, disp.slotLabel);
                      const isInsidePenaltyWindow = hoursLeft < governance.gracePeriodHours;
                      const isReassignOpen = reassigningDispatchId === disp.id;

                      return (
                        <div
                          key={disp.id}
                          className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-white">
                                {CREW_TARGET_ROLE_LABELS[disp.targetRole]}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-600/40 text-emerald-300 font-mono font-bold tabular-nums">
                                {amountLabel}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                  disp.overallStatus === 'assigned'
                                    ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                                    : disp.overallStatus === 'internal_agreed'
                                      ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40'
                                      : disp.overallStatus === 'completed'
                                        ? 'bg-emerald-700/30 text-emerald-200 border border-emerald-500/40'
                                        : disp.overallStatus === 'cancelled'
                                          ? 'bg-rose-950/60 text-rose-300 border border-rose-700/40'
                                          : 'bg-amber-950/60 text-amber-300 border border-amber-500/40'
                                }`}
                              >
                                {disp.overallStatus === 'assigned'
                                  ? `تم التعيين: ${disp.winnerCandidateName}`
                                  : disp.overallStatus === 'internal_agreed'
                                    ? `اتفاق قبل الرحلة: ${disp.winnerCandidateName}`
                                    : disp.overallStatus === 'completed'
                                      ? `مكتمل: ${disp.winnerCandidateName}`
                                      : disp.overallStatus === 'cancelled'
                                        ? 'ملغى'
                                        : `بانتظار الرد (${disp.candidates.length} مرشحين — من يوافق أولاً)`}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {(disp.overallStatus === 'assigned' ||
                                disp.overallStatus === 'internal_agreed') && (
                                <button
                                  type="button"
                                  onClick={() => onMarkDispatchCompleted(disp.id)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  اعتماد إتمام المهمة
                                </button>
                              )}

                              {governance.allowCoordinatorReassign &&
                                disp.overallStatus !== 'cancelled' &&
                                disp.overallStatus !== 'completed' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReassigningDispatchId(isReassignOpen ? null : disp.id);
                                      setReassignApplyPenalty(
                                        disp.overallStatus === 'assigned' &&
                                          isInsidePenaltyWindow &&
                                          governance.penaltyType !== 'none'
                                      );
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-950/70 border border-slate-700 hover:border-rose-500/40 text-slate-200 hover:text-rose-200 font-bold text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    إلغاء وتكليف بديل
                                  </button>
                                )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                            <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            <span>من: {disp.routeFrom}</span>
                            <ArrowLeft className="w-3 h-3 text-slate-500" />
                            <span>إلى: {disp.routeTo}</span>
                            {disp.winnerAssetLabel && (
                              <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-300 font-mono">
                                {disp.winnerAssetLabel}
                              </span>
                            )}
                          </div>

                          {/* Candidates Status Pills */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {disp.candidates.map((cand) => (
                              <span
                                key={cand.candidateId}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] ${
                                  cand.status === 'accepted'
                                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 font-bold'
                                    : cand.status === 'rejected' || cand.status === 'withdrawn' || cand.status === 'cancelled_by_coordinator'
                                      ? 'bg-rose-950/50 border-rose-700/40 text-rose-300'
                                      : cand.status === 'closed_taken'
                                        ? 'bg-slate-900 border-slate-800 text-slate-500'
                                        : 'bg-amber-950/40 border-amber-600/30 text-amber-200'
                                }`}
                              >
                                <span>{cand.candidateName}</span>
                                <span>·</span>
                                <span>
                                  {cand.status === 'accepted'
                                    ? 'وافق'
                                    : cand.status === 'rejected'
                                      ? 'رفض'
                                      : cand.status === 'withdrawn'
                                        ? 'انسحب'
                                        : cand.status === 'cancelled_by_coordinator'
                                          ? 'ألغاه المنسق'
                                          : cand.status === 'closed_taken'
                                            ? 'أغلق لسبق موافقة غيره'
                                            : 'بانتظار الرد'}
                                </span>
                              </span>
                            ))}
                          </div>

                          {isReassignOpen && (
                            <div className="mt-2 p-3 rounded-xl bg-slate-900 border border-rose-500/40 space-y-2.5">
                              <div className="font-bold text-rose-300 text-xs">
                                تأكيد إلغاء التكليف وتجهيز تكليف بديل
                              </div>
                              <input
                                type="text"
                                value={reassignReason}
                                onChange={(e) => setReassignReason(e.target.value)}
                                placeholder="سبب الإلغاء والتبديل..."
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                              />
                              {disp.overallStatus === 'assigned' &&
                                governance.penaltyType !== 'none' && (
                                  <label className="flex items-center gap-2 text-[11px] text-amber-200 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={reassignApplyPenalty}
                                      onChange={(e) => setReassignApplyPenalty(e.target.checked)}
                                    />
                                    <span>
                                      {isInsidePenaltyWindow
                                        ? `تطبيق غرامة عدم الالتزام (متبقي أقل من ${governance.gracePeriodHours} ساعة)`
                                        : `داخل مهلة الإعفاء (${Math.round(hoursLeft)} ساعة متبقية ≥ ${governance.gracePeriodHours} س)`}
                                    </span>
                                  </label>
                                )}
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setReassigningDispatchId(null)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 font-bold cursor-pointer"
                                >
                                  تراجع
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleConfirmReassign(disp)}
                                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                                >
                                  تأكيد الإلغاء وفتح تكليف جديد
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* New Crew Dispatch / Pre-Trip Agreement Form */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                {/* Mode Toggle Tabs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-950 border border-slate-800 rounded-xl p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setDispatchModeTab('subscriber_broadcast')}
                    className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      dispatchModeTab === 'subscriber_broadcast'
                        ? 'bg-cyan-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>عرض سعر للمشتركين (من يوافق أولاً)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDispatchModeTab('internal_agreement')}
                    className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      dispatchModeTab === 'internal_agreement'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>اتفاق قبل الرحلة (غير مشترك بالشركة)</span>
                  </button>
                </div>

                {/* Common Route, Role & Price Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1 font-semibold">
                      التخصص المطلوب
                    </label>
                    <select
                      value={targetRole}
                      onChange={(e) => {
                        setTargetRole(e.target.value as CrewTargetRoleKey);
                        setSelectedCandidateIds([]);
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                    >
                      {(Object.keys(CREW_TARGET_ROLE_LABELS) as CrewTargetRoleKey[]).map((rk) => (
                        <option key={rk} value={rk}>
                          {CREW_TARGET_ROLE_LABELS[rk]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1 font-semibold">
                      السعر المعروض *
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        value={offeredAmount}
                        onChange={(e) => setOfferedAmount(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono tabular-nums focus:outline-none focus:border-cyan-500"
                      />
                      <select
                        value={offeredCurrency}
                        onChange={(e) => setOfferedCurrency(e.target.value as 'EGP' | 'EUR')}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-white font-mono"
                      >
                        <option value="EGP">ج.م</option>
                        <option value="EUR">EUR</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1 font-semibold">
                      المسار: من (نقطة التحرك)
                    </label>
                    <input
                      type="text"
                      value={routeFrom}
                      onChange={(e) => setRouteFrom(e.target.value)}
                      placeholder="الفندق / نقطة التجمع..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1 font-semibold">
                      المسار: إلى (الوجهة)
                    </label>
                    <input
                      type="text"
                      value={routeTo}
                      onChange={(e) => setRouteTo(e.target.value)}
                      placeholder="المارينا / موقع النشاط..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                {dispatchModeTab === 'subscriber_broadcast' ? (
                  <form onSubmit={handleSubmitBroadcast} className="space-y-3 text-xs">
                    {/* Candidate Filters & Live Availability Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Filter className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="font-bold text-slate-200">
                          المرشحون المتاحون ({visibleCandidates.length})
                        </span>
                        <select
                          value={candidateOriginFilter}
                          onChange={(e) =>
                            setCandidateOriginFilter(
                              e.target.value as 'all' | 'company_only' | 'sanosa_public'
                            )
                          }
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-white"
                        >
                          <option value="all">داخل الشركة + مشتركو SanoSa العامون</option>
                          <option value="company_only">طاقم شركتي فقط</option>
                          <option value="sanosa_public">المشتركون العامون في منصة SanoSa</option>
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showBusyCandidates}
                            onChange={(e) => setShowBusyCandidates(e.target.checked)}
                          />
                          <span>عرض المشغولين في نفس الموعد</span>
                        </label>
                        {visibleCandidates.length > 0 && (
                          <button
                            type="button"
                            onClick={handleSelectAllAvailable}
                            className="text-[11px] font-bold text-cyan-300 hover:underline cursor-pointer whitespace-nowrap"
                          >
                            تحديد كل المتاحين ({visibleCandidates.filter((c) => !c.isBusyOnSlot).length})
                          </button>
                        )}
                      </div>
                    </div>

                    {blockedUnverifiedCount > 0 && (
                      <div className="p-2.5 rounded-xl bg-amber-950/35 border border-amber-500/30 text-amber-200 text-[11px] flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>
                          تم إخفاء {blockedUnverifiedCount} شركاء لأن حالتهم «قيد المراجعة» وسياسة المنصة الحالية تمنع تكليفهم قبل التوثيق.
                        </span>
                      </div>
                    )}

                    {/* Multi-select Candidates Grid */}
                    {visibleCandidates.length === 0 ? (
                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 text-center text-slate-400">
                        لا يوجد {CREW_TARGET_ROLE_LABELS[targetRole]} متاح في هذا الموعد أو النطاق. يمكنك تغيير النطاق أو استخدام تبويب «اتفاق قبل الرحلة (غير مشترك)».
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-0.5">
                        {visibleCandidates.map((cand) => {
                          const checked = selectedCandidateIds.includes(cand.candidateId);
                          return (
                            <button
                              key={cand.candidateId}
                              type="button"
                              disabled={cand.isBusyOnSlot}
                              onClick={() => toggleCandidateSelect(cand.candidateId, cand.isBusyOnSlot)}
                              className={`text-right p-3 rounded-xl border transition-colors flex items-start justify-between gap-2 ${
                                cand.isBusyOnSlot
                                  ? 'bg-slate-950/40 border-slate-800/70 opacity-60 cursor-not-allowed'
                                  : checked
                                    ? 'bg-cyan-950/45 border-cyan-500/60 cursor-pointer'
                                    : 'bg-slate-950 border-slate-800 hover:border-slate-700 cursor-pointer'
                              }`}
                            >
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-bold text-white truncate">
                                    {cand.candidateName}
                                  </span>
                                  <span
                                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                                      cand.belongsToCompany
                                        ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-700/40'
                                        : 'bg-slate-800 text-cyan-300'
                                    }`}
                                  >
                                    {cand.belongsToCompany ? 'داخل الشركة' : 'مشترك SanoSa'}
                                  </span>
                                  {cand.verificationStatus === 'pending_review' && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950/70 border border-amber-500/40 text-amber-300">
                                      غير موثق / قيد المراجعة
                                    </span>
                                  )}
                                </div>
                                {cand.assetSummary && (
                                  <div className="text-[11px] text-slate-400 truncate">
                                    {cand.assetSummary}
                                  </div>
                                )}
                                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                                  {cand.isBusyOnSlot ? (
                                    <span className="text-rose-300 font-bold">
                                      {cand.busyReason || 'مشغول في نفس الموعد'}
                                    </span>
                                  ) : (
                                    <span className="text-emerald-400 font-semibold">
                                      متاح في {activeBooking.tripDate} ({activeBooking.slotLabel})
                                    </span>
                                  )}
                                  {cand.defaultPriceEGP && cand.defaultPriceEGP > 0 && (
                                    <span className="text-slate-400 font-mono tabular-nums">
                                      · السعر الافتراضي: {cand.defaultPriceEGP} ج.م
                                    </span>
                                  )}
                                </div>
                              </div>

                              <span
                                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                                  checked
                                    ? 'bg-cyan-500 text-slate-950'
                                    : 'border border-slate-600 bg-slate-900'
                                }`}
                              >
                                {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div>
                      <input
                        type="text"
                        value={dispatchNotes}
                        onChange={(e) => setDispatchNotes(e.target.value)}
                        placeholder="ملاحظات تشغيلية للطاقم (مثال: الوصول قبل الإبحار بـ 20 دقيقة)..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <span className="text-[11px] text-slate-400">
                        محدد الآن: <strong className="text-cyan-300 font-mono tabular-nums">{selectedCandidateIds.length}</strong> مرشح · يعتمد أول من يوافق ويُغلق الباقي تلقائياً.
                      </span>
                      <button
                        type="submit"
                        className="zanoza-accent-btn px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>إرسال عرض السعر للمحددين</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleSubmitInternalAgreement} className="space-y-3 text-xs">
                    <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/30 text-emerald-200 text-[11px]">
                      يُستخدم هذا الوضع عندما ينفّذ المهمة شخص مسجل لدى <strong>{effectiveCompanyOwner.companyName}</strong> وغير مشترك في بوابة الشركاء؛ يُكتب سعر الاتفاق ويُعتمد «تم الاتفاق قبل خروج الرحلة» ليُحفظ استحقاقه المالي فور التنفيذ.
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-300 mb-1 font-semibold">
                        اختر شخصاً مسجلاً بالشركة (غير مشترك) أو أدخل اسماً جديداً
                      </label>
                      <select
                        value={internalProfileId}
                        onChange={(e) => setInternalProfileId(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                      >
                        <option value="__new__">+ تسجيل شخص جديد تابع للشركة الآن</option>
                        {companyInternalPeople.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.phone})
                          </option>
                        ))}
                      </select>
                    </div>

                    {internalProfileId === '__new__' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-slate-300 mb-1 font-semibold">
                            الاسم الكامل *
                          </label>
                          <input
                            type="text"
                            required
                            value={internalNewName}
                            onChange={(e) => setInternalNewName(e.target.value)}
                            placeholder="مثال: كابتن محمود (غير مشترك)"
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-300 mb-1 font-semibold">
                            رقم الهاتف
                          </label>
                          <input
                            type="text"
                            value={internalNewPhone}
                            onChange={(e) => setInternalNewPhone(e.target.value)}
                            placeholder="+20 100 ..."
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <input
                        type="text"
                        value={dispatchNotes}
                        onChange={(e) => setDispatchNotes(e.target.value)}
                        placeholder="تفاصيل الاتفاق قبل خروج الرحلة (اختياري)..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs"
                      />
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>اعتماد «تم الاتفاق قبل خروج الرحلة»</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Company Penalties Summary if any */}
      {penalties.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>سجل الغرامات المسجلة على الانسحاب أو الإلغاء ({penalties.length})</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {penalties
              .filter((p) => isPlatformAdmin || p.companyOwnerId === effectiveCompanyOwnerId)
              .slice(0, 6)
              .map((pen) => (
                <div
                  key={pen.id}
                  className="bg-slate-950 border border-rose-500/30 rounded-xl p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white truncate">{pen.partnerName}</span>
                    <span className="font-mono font-bold text-rose-300 tabular-nums">
                      -{pen.amountEGP} ج.م
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">#{pen.bookingCode} · {pen.reason}</div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
