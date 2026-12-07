import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  Copy,
  Edit3,
  Eye,
  FileText,
  LayoutDashboard,
  MapPin,
  Navigation,
  Phone,
  PlusCircle,
  Save,
  ShieldCheck,
  Store,
  Trash2,
  Truck,
  UserCheck,
  Users,
  Wallet as WalletIcon,
  Wrench,
  X,
  XCircle
} from 'lucide-react';
import type { Activity } from '../../types/activity';
import type { AppUser } from '../../types/auth';
import { resolveUserRoleKey, USER_ROLE_LABELS } from '../../types/auth';
import {
  CREW_TARGET_ROLE_LABELS,
  DEFAULT_PLATFORM_GOVERNANCE_SETTINGS,
  PartnerPenaltyRecord,
  PlatformGovernanceSettings,
  TripCrewDispatchOffer
} from '../../types/coordinator';
import { computeHoursUntilTrip } from '../../hooks/useCoordinatorStore';
import type { EquipmentItem, EquipmentStatus, EquipmentTypeDefinition } from '../../types/equipment';
import type {
  BookingFinancialAllocation,
  DriverMissionRecord,
  DriverMissionStatus,
  FinancialSettlement,
  Wallet
} from '../../types/finance';
import {
  LOGISTICS_CATEGORY_LABELS,
  LOGISTICS_STATUS_LABELS,
  LogisticsVehicle,
  LogisticsVehicleStatus
} from '../../types/logistics';
import type { BilateralLedgerEntry, PersonProfile } from '../../types/personProfile';
import { normalizePhoneNumber } from '../../types/personProfile';
import {
  PARTNER_DOC_STATUS_LABELS,
  PARTNER_DOC_TYPE_LABELS,
  PartnerDocumentItem,
  PartnerDocumentType,
  PartnerEquipmentRequestStatus,
  PartnerRequestDecisionRecord
} from '../../types/partnerPortal';
import type { TripRecord } from '../../types/trip';
import { equipmentBelongsToEditableUser } from '../../utils/assetCustodyHelpers';
import { findWalletForParty } from '../../utils/financialSettlementEngine';
import type { TripBooking } from '../bookings/BookingsManagerView';
import { PartnerEarningsPortalView } from '../finance/PartnerEarningsPortalView';
import type { NavigationItemKey } from '../layout/Sidebar';
import type { BookingRequest } from '../trips/BookingQueueModal';
import { PartnerAssetFormModal } from './PartnerAssetFormModal';
import { DeviceFilePickerButton } from '../shared';

export function vehicleBelongsToPartner(v: LogisticsVehicle, user: AppUser): boolean {
  if (v.ownerId === user.id || v.partnerId === user.id) return true;
  if (v.personCustody?.claimedUserId === user.id) return true;
  const userName = user.name.trim().toLowerCase();
  if ((v.driverName || '').trim().toLowerCase() === userName) return true;
  const userPhone = normalizePhoneNumber(user.phone);
  const vehPhone = normalizePhoneNumber(v.driverPhone);
  return Boolean(userPhone && vehPhone && userPhone === vehPhone);
}

interface PartnerPortalHubProps {
  activeNavKey: NavigationItemKey;
  onNavigate: (key: NavigationItemKey) => void;
  currentUser: AppUser;
  wallets: Wallet[];
  allocations: BookingFinancialAllocation[];
  bilateralLedger: BilateralLedgerEntry[];
  personProfiles: PersonProfile[];
  settlements: FinancialSettlement[];
  activities: Activity[];
  trips: TripRecord[];
  activityBookings: BookingRequest[];
  tripBookings: TripBooking[];
  logisticsVehicles: LogisticsVehicle[];
  equipments: EquipmentItem[];
  equipmentTypes: EquipmentTypeDefinition[];
  driverMissions: DriverMissionRecord[];
  partnerDocuments: PartnerDocumentItem[];
  partnerRequestDecisions: PartnerRequestDecisionRecord[];
  openAddAssetTrigger?: number;
  onUpdateMissionStatus: (
    bookingId: string,
    bookingKind: 'activity_booking' | 'trip_booking',
    status: DriverMissionStatus
  ) => void;
  onUpdateRequestDecision: (
    bookingId: string,
    status: PartnerEquipmentRequestStatus,
    assignedAsset?: { id: string; label: string }
  ) => void;
  onRequestSettlement: (
    settlement: Omit<FinancialSettlement, 'id' | 'createdAt' | 'status'>
  ) => void;
  onCreateVehicle: (vehicle: LogisticsVehicle) => void;
  onUpdateVehicle: (vehicle: LogisticsVehicle) => void;
  onDeleteVehicle: (vehicleId: string) => void;
  onChangeVehicleStatus: (vehicleId: string, status: LogisticsVehicleStatus) => void;
  onCreateEquipment: (item: EquipmentItem) => void;
  onUpdateEquipment: (item: EquipmentItem) => void;
  onDeleteEquipment: (equipmentId: string) => void;
  onChangeEquipmentStatus: (equipmentId: string, status: EquipmentStatus) => void;
  onSaveProfile: (patch: {
    name: string;
    phone: string;
    email: string;
    companyName: string;
    notes: string;
  }) => void;
  onAddDocument: (
    doc: Omit<PartnerDocumentItem, 'id' | 'ownerUserId' | 'createdAt' | 'updatedAt' | 'status'>
  ) => void;
  onUpdateDocument: (doc: PartnerDocumentItem) => void;
  onDeleteDocument: (docId: string) => void;
  coordinatorDispatches?: TripCrewDispatchOffer[];
  governanceSettings?: PlatformGovernanceSettings;
  partnerPenalties?: PartnerPenaltyRecord[];
  onAcceptCoordinatorOffer?: (
    dispatchId: string,
    candidateIdentifiers: string[],
    assetInfo?: { assetId?: string; assetLabel?: string }
  ) => { ok: boolean; error?: string };
  onRejectCoordinatorOffer?: (
    dispatchId: string,
    candidateIdentifiers: string[],
    reason?: string
  ) => void;
  onWithdrawCoordinatorOffer?: (
    dispatchId: string,
    candidateIdentifiers: string[],
    reason: string,
    governance: PlatformGovernanceSettings
  ) => { penalty?: PartnerPenaltyRecord; graceExempt: boolean };
  onOpenCustomerBooking?: () => void;
}

const DRIVER_STATUS_STEPS: Array<{
  key: DriverMissionStatus;
  label: string;
  activeClass: string;
}> = [
  { key: 'en_route', label: 'في الطريق', activeClass: 'bg-cyan-600 text-white border-cyan-500' },
  { key: 'picked_up', label: 'تم الاستلام', activeClass: 'bg-amber-600 text-white border-amber-500' },
  { key: 'arrived', label: 'وصل للنشاط', activeClass: 'bg-indigo-600 text-white border-indigo-500' },
  { key: 'completed', label: 'مكتملة', activeClass: 'bg-emerald-600 text-white border-emerald-500' }
];

const EQ_REQUEST_STEPS: Array<{
  key: PartnerEquipmentRequestStatus;
  label: string;
  activeClass: string;
}> = [
  { key: 'accepted', label: 'قبول وتخصيص', activeClass: 'bg-cyan-600 text-white border-cyan-500' },
  { key: 'in_operation', label: 'قيد التشغيل', activeClass: 'bg-amber-600 text-white border-amber-500' },
  { key: 'completed', label: 'تم التسليم', activeClass: 'bg-emerald-600 text-white border-emerald-500' }
];

export const PartnerPortalHub: React.FC<PartnerPortalHubProps> = ({
  activeNavKey,
  onNavigate,
  currentUser,
  wallets,
  allocations,
  bilateralLedger,
  personProfiles,
  settlements,
  activities,
  trips,
  activityBookings,
  tripBookings,
  logisticsVehicles,
  equipments,
  equipmentTypes,
  driverMissions,
  partnerDocuments,
  partnerRequestDecisions,
  openAddAssetTrigger = 0,
  onUpdateMissionStatus,
  onUpdateRequestDecision,
  onRequestSettlement,
  onCreateVehicle,
  onUpdateVehicle,
  onDeleteVehicle,
  onChangeVehicleStatus,
  onCreateEquipment,
  onUpdateEquipment,
  onDeleteEquipment,
  onChangeEquipmentStatus,
  onSaveProfile,
  onAddDocument,
  onUpdateDocument,
  onDeleteDocument,
  coordinatorDispatches = [],
  governanceSettings = DEFAULT_PLATFORM_GOVERNANCE_SETTINGS,
  partnerPenalties = [],
  onAcceptCoordinatorOffer,
  onRejectCoordinatorOffer,
  onWithdrawCoordinatorOffer,
  onOpenCustomerBooking
}) => {
  const roleKey = resolveUserRoleKey(currentUser);
  const isDriver = roleKey === 'driver';
  const isEquipmentOwner = roleKey === 'equipment_owner';
  const isTourGuide = roleKey === 'tour_guide';
  const isDelegate = roleKey === 'delegate';
  const isBazaarOwner = roleKey === 'bazaar_owner';
  const usesAssets = isDriver || isEquipmentOwner;

  // Coordinator offers UI state
  const [dispatchNotice, setDispatchNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [rejectingDispatchId, setRejectingDispatchId] = useState<string | null>(null);
  const [rejectReasonText, setRejectReasonText] = useState('غير متاح في هذا التوقيت');
  const [withdrawingDispatchId, setWithdrawingDispatchId] = useState<string | null>(null);
  const [withdrawReasonText, setWithdrawReasonText] = useState('ظرف طارئ حال دون تنفيذ المهمة');
  const [selectedAssetByDispatch, setSelectedAssetByDispatch] = useState<Record<string, string>>({});
  const [copiedReferral, setCopiedReferral] = useState(false);

  // Requests filters
  const [reqFilter, setReqFilter] = useState<'all' | 'available' | 'completed'>('all');
  const [reqTodayOnly, setReqTodayOnly] = useState(false);

  // Asset modal state
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<LogisticsVehicle | null>(null);
  const [editingEquipment, setEditingEquipment] = useState<EquipmentItem | null>(null);
  const [confirmDeleteAssetId, setConfirmDeleteAssetId] = useState<string | null>(null);

  // Documents modal / inline form state
  const [showDocForm, setShowDocForm] = useState(false);
  const [editingDoc, setEditingDoc] = useState<PartnerDocumentItem | null>(null);
  const [docType, setDocType] = useState<PartnerDocumentType>(
    isDriver ? 'driver_license' : 'equipment_permit'
  );
  const [docTitle, setDocTitle] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [docAssetId, setDocAssetId] = useState('');
  const [docIssueDate, setDocIssueDate] = useState('');
  const [docExpiryDate, setDocExpiryDate] = useState('');
  const [docFileName, setDocFileName] = useState('');
  const [docFileUrl, setDocFileUrl] = useState('');
  const [docNotes, setDocNotes] = useState('');
  const [docError, setDocError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PartnerDocumentItem | null>(null);
  const [confirmDeleteDocId, setConfirmDeleteDocId] = useState<string | null>(null);

  // Profile form state
  const myPersonProfile = useMemo(
    () =>
      personProfiles.find(
        (p) =>
          p.linkedUserId === currentUser.id ||
          p.id === `prof-${currentUser.id}` ||
          (currentUser.phone &&
            normalizePhoneNumber(p.phone) === normalizePhoneNumber(currentUser.phone))
      ),
    [personProfiles, currentUser.id, currentUser.phone]
  );

  const [profName, setProfName] = useState(currentUser.name);
  const [profPhone, setProfPhone] = useState(currentUser.phone);
  const [profEmail, setProfEmail] = useState(currentUser.email || '');
  const [profCompany, setProfCompany] = useState(currentUser.companyName || '');
  const [profNotes, setProfNotes] = useState(myPersonProfile?.notes || '');
  const [profileSavedNotice, setProfileSavedNotice] = useState(false);

  useEffect(() => {
    setProfName(currentUser.name);
    setProfPhone(currentUser.phone);
    setProfEmail(currentUser.email || '');
    setProfCompany(currentUser.companyName || '');
    setProfNotes(myPersonProfile?.notes || '');
    setProfileSavedNotice(false);
  }, [currentUser, myPersonProfile?.notes]);

  useEffect(() => {
    if (openAddAssetTrigger > 0) {
      setEditingVehicle(null);
      setEditingEquipment(null);
      setAssetModalOpen(true);
    }
  }, [openAddAssetTrigger]);

  // Partner Assets
  const myVehicles = useMemo(
    () => logisticsVehicles.filter((v) => vehicleBelongsToPartner(v, currentUser)),
    [logisticsVehicles, currentUser]
  );

  const myEquipments = useMemo(
    () => equipments.filter((eq) => equipmentBelongsToEditableUser(eq, currentUser)),
    [equipments, currentUser]
  );

  const totalAssetsCount = myVehicles.length + myEquipments.length;

  // Partner Documents
  const myDocuments = useMemo(
    () => partnerDocuments.filter((d) => d.ownerUserId === currentUser.id),
    [partnerDocuments, currentUser.id]
  );

  const docStats = useMemo(() => {
    const valid = myDocuments.filter((d) => d.status === 'valid').length;
    const pendingReview = myDocuments.filter((d) => d.status === 'pending_review').length;
    const attention = myDocuments.filter(
      (d) => d.status === 'expiring_soon' || d.status === 'expired'
    ).length;
    return { total: myDocuments.length, valid, pendingReview, attention };
  }, [myDocuments]);

  const partnerVerificationStatus =
    myPersonProfile?.verificationStatus || currentUser.partnerVerificationStatus;
  const isBlockedByUnverifiedGovernance =
    partnerVerificationStatus === 'pending_review' &&
    governanceSettings.unverifiedPartnerMode === 'block_until_verified';

  const myIdentifiers = useMemo(
    () =>
      [currentUser.id, myPersonProfile?.id].filter((x): x is string => Boolean(x)),
    [currentUser.id, myPersonProfile?.id]
  );

  const myCoordinatorDispatches = useMemo(() => {
    const idSet = new Set(myIdentifiers);
    return coordinatorDispatches
      .map((d) => {
        const myCandidate = d.candidates.find((c) => idSet.has(c.candidateId));
        if (!myCandidate) return null;
        return { dispatch: d, myCandidate };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [coordinatorDispatches, myIdentifiers]);

  const pendingCoordinatorOffersCount = myCoordinatorDispatches.filter(
    (x) => x.dispatch.overallStatus === 'open_broadcast' && x.myCandidate.status === 'pending'
  ).length;

  const referralCode = useMemo(() => {
    const prefix = isBazaarOwner ? 'BAZ' : 'DEL';
    const suffix = currentUser.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-5) || 'SANOS';
    return `${prefix}-${suffix}`;
  }, [currentUser.id, isBazaarOwner]);

  const myPenaltiesTotalEGP = useMemo(() => {
    const idSet = new Set(myIdentifiers);
    return partnerPenalties
      .filter((p) => idSet.has(p.partnerId))
      .reduce((sum, p) => sum + p.amountEGP, 0);
  }, [myIdentifiers, partnerPenalties]);

  // Wallet & Earnings
  const myWallet = useMemo(
    () =>
      findWalletForParty(
        wallets,
        currentUser.id,
        myPersonProfile?.id || `prof-${currentUser.id}`,
        currentUser.name,
        isDriver
          ? 'driver'
          : isTourGuide
            ? 'tour_guide'
            : isDelegate || isBazaarOwner
              ? 'delegate'
              : 'operator'
      ),
    [wallets, currentUser.id, currentUser.name, isBazaarOwner, isDelegate, isDriver, isTourGuide, myPersonProfile?.id]
  );

  const partnerEarnedEGP = useMemo(() => {
    let total = 0;
    const targetRoles = isDriver
      ? new Set(['driver'])
      : isEquipmentOwner
        ? new Set(['equipment_owner'])
        : isTourGuide
          ? new Set(['tour_guide'])
          : new Set(['delegate', 'bazaar_owner']);
    for (const alloc of allocations) {
      if (alloc.status === 'refunded') continue;
      for (const p of alloc.payouts) {
        if (
          targetRoles.has(p.partnerRole) &&
          (p.partyUserId === currentUser.id ||
            (myPersonProfile && p.partyProfileId === myPersonProfile.id) ||
            (myWallet && p.walletId === myWallet.id) ||
            p.partyName.trim().toLowerCase() === currentUser.name.trim().toLowerCase())
        ) {
          total += p.amountEGP;
        }
      }
    }
    return Math.round(total);
  }, [allocations, currentUser.id, currentUser.name, isDriver, isEquipmentOwner, isTourGuide, myPersonProfile, myWallet]);

  // Available Requests (for Driver and Equipment Owner)
  const todayIso = new Date().toISOString().split('T')[0];

  const availableRequests = useMemo(() => {
    const missionMap = new Map(driverMissions.map((m) => [m.bookingId, m]));
    const decisionMap = new Map(
      partnerRequestDecisions
        .filter((r) => r.partnerUserId === currentUser.id)
        .map((r) => [r.bookingId, r])
    );
    const allocMap = new Map(allocations.map((a) => [a.bookingId, a]));
    const myEqIdSet = new Set(myEquipments.map((e) => e.id));

    const items: Array<{
      bookingId: string;
      bookingKind: 'activity_booking' | 'trip_booking';
      bookingCode: string;
      title: string;
      customerName: string;
      customerPhone: string;
      date: string;
      timeLabel: string;
      pickupLocation: string;
      dropoffLocation: string;
      pax: number;
      assetLabel: string;
      expectedPayoutEGP: number;
      driverStatus: DriverMissionStatus;
      equipmentStatus: PartnerEquipmentRequestStatus;
      isCompleted: boolean;
    }> = [];

    for (const b of activityBookings) {
      if (b.status === 'rejected' || b.status === 'auto_cancelled') continue;
      const act = activities.find((a) => a.id === b.activityId);
      const linkedEqs = equipments.filter((eq) => (act?.equipmentIds || []).includes(eq.id));
      const matchedMyEq = linkedEqs.find((eq) => myEqIdSet.has(eq.id));
      const matchedMyVeh = myVehicles.find((v) => {
        const assignedRef = act?.logistics?.assignedDriverOrVehicle;
        return (
          (assignedRef &&
            (v.id === assignedRef || v.name === assignedRef || v.plateOrCode === assignedRef)) ||
          (act?.location?.city && v.city === act.location.city)
        );
      });

      const relevantForDriver = isDriver && (b.requiresPickup || Boolean(matchedMyVeh));
      const relevantForEqOwner =
        isEquipmentOwner && (Boolean(matchedMyEq) || myEquipments.length === 0 || linkedEqs.length > 0);
      const relevantForTourGuide = isTourGuide;
      const relevantForDelegateOrBazaar =
        (isDelegate || isBazaarOwner) &&
        (b.delegateUserId === currentUser.id ||
          (b.delegateName && b.delegateName.trim().toLowerCase() === currentUser.name.trim().toLowerCase()));
      if (
        !relevantForDriver &&
        !relevantForEqOwner &&
        !relevantForTourGuide &&
        !relevantForDelegateOrBazaar
      ) {
        continue;
      }

      const mission = missionMap.get(b.id);
      const decision = decisionMap.get(b.id);
      const alloc = allocMap.get(b.id);
      const payoutRoleFilter = isDriver
        ? 'driver'
        : isEquipmentOwner
          ? 'equipment_owner'
          : isTourGuide
            ? 'tour_guide'
            : 'delegate';
      const payoutRow = alloc?.payouts.find(
        (p) =>
          p.partnerRole === payoutRoleFilter &&
          (p.partyUserId === currentUser.id ||
            p.partyName.trim().toLowerCase() === currentUser.name.trim().toLowerCase())
      );

      const drvStatus = mission?.status || 'assigned';
      const eqStatus = decision?.status || (b.status === 'completed' ? 'completed' : 'available');
      const isCompleted = isDriver
        ? drvStatus === 'completed' || b.status === 'completed'
        : eqStatus === 'completed' || b.status === 'completed';

      items.push({
        bookingId: b.id,
        bookingKind: 'activity_booking',
        bookingCode: b.bookingCode,
        title: b.activityName,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        date: b.tripDate,
        timeLabel: b.slotLabel,
        pickupLocation: b.pickupLocation || act?.logistics?.pickupPoint || 'نقطة الالتقاء الرئيسية',
        dropoffLocation: act?.logistics?.dropoffPoint || act?.location?.primarySite || b.activityName,
        pax: b.adultsCount + b.childrenCount + b.infantsCount,
        assetLabel: isDriver
          ? matchedMyVeh
            ? `${matchedMyVeh.name} (${matchedMyVeh.plateOrCode})`
            : myVehicles[0]
              ? `${myVehicles[0].name} (${myVehicles[0].plateOrCode})`
              : act?.logistics?.assignedDriverOrVehicle || 'طلب نقل مفتوح'
          : decision?.assignedAssetLabel ||
            (matchedMyEq
              ? `${matchedMyEq.name} (${matchedMyEq.operationalData.serialOrRegistrationNo || matchedMyEq.id})`
              : myEquipments[0]
                ? `${myEquipments[0].name}`
                : 'طلب تشغيل معدة'),
        expectedPayoutEGP: payoutRow?.amountEGP || (isDriver ? myVehicles[0]?.pricePerTripEGP || 0 : 0),
        driverStatus: drvStatus,
        equipmentStatus: eqStatus,
        isCompleted
      });
    }

    for (const tb of tripBookings) {
      if (tb.status === 'cancelled') continue;
      const trp = trips.find((t) => t.id === tb.activityId || t.name === tb.tripTitle);
      const linkedEqs = equipments.filter((eq) => (trp?.equipmentIds || []).includes(eq.id));
      const matchedMyEq = linkedEqs.find((eq) => myEqIdSet.has(eq.id));
      const relevantForEqOwner =
        isEquipmentOwner && (Boolean(matchedMyEq) || linkedEqs.length > 0 || myEquipments.length === 0);
      const relevantForDelegateOrBazaar =
        (isDelegate || isBazaarOwner) &&
        (tb.delegateUserId === currentUser.id ||
          (tb.delegateName &&
            tb.delegateName.trim().toLowerCase() === currentUser.name.trim().toLowerCase()));
      if (!isDriver && !isTourGuide && !relevantForEqOwner && !relevantForDelegateOrBazaar) {
        continue;
      }

      const mission = missionMap.get(tb.id);
      const decision = decisionMap.get(tb.id);
      const alloc = allocMap.get(tb.id);
      const payoutRoleFilter = isDriver
        ? 'driver'
        : isEquipmentOwner
          ? 'equipment_owner'
          : isTourGuide
            ? 'tour_guide'
            : 'delegate';
      const payoutRow = alloc?.payouts.find(
        (p) =>
          p.partnerRole === payoutRoleFilter &&
          (p.partyUserId === currentUser.id ||
            p.partyName.trim().toLowerCase() === currentUser.name.trim().toLowerCase())
      );

      const drvStatus = mission?.status || 'assigned';
      const eqStatus = decision?.status || (tb.status === 'completed' ? 'completed' : 'available');
      const isCompleted = isDriver
        ? drvStatus === 'completed' || tb.status === 'completed'
        : eqStatus === 'completed' || tb.status === 'completed';

      items.push({
        bookingId: tb.id,
        bookingKind: 'trip_booking',
        bookingCode: tb.bookingCode,
        title: tb.tripTitle,
        customerName: tb.customerName,
        customerPhone: tb.customerPhone,
        date: tb.departureDate,
        timeLabel: tb.departureTime,
        pickupLocation: tb.transportInfo || 'نقطة الانطلاق المتفق عليها',
        dropoffLocation: tb.tripTitle,
        pax: tb.adultsCount + tb.childrenCount + tb.infantsCount,
        assetLabel: isDriver
          ? myVehicles[0]
            ? `${myVehicles[0].name} (${myVehicles[0].plateOrCode})`
            : tb.transportInfo || 'نقل رحلة سياحية'
          : matchedMyEq?.name || myEquipments[0]?.name || 'تجهيز معدة رحلة',
        expectedPayoutEGP: payoutRow?.amountEGP || 0,
        driverStatus: drvStatus,
        equipmentStatus: eqStatus,
        isCompleted
      });
    }

    return items.filter((item) => {
      if (reqTodayOnly && item.date !== todayIso) return false;
      if (reqFilter === 'available' && item.isCompleted) return false;
      if (reqFilter === 'completed' && !item.isCompleted) return false;
      return true;
    });
  }, [
    activityBookings,
    tripBookings,
    activities,
    trips,
    equipments,
    myEquipments,
    myVehicles,
    driverMissions,
    partnerRequestDecisions,
    allocations,
    currentUser.id,
    currentUser.name,
    isBazaarOwner,
    isDelegate,
    isDriver,
    isEquipmentOwner,
    isTourGuide,
    reqFilter,
    reqTodayOnly,
    todayIso
  ]);

  const activeRequestsCount =
    availableRequests.filter((r) => !r.isCompleted).length + pendingCoordinatorOffersCount;

  const assetOptionsForDocs = useMemo(
    () => [
      ...myVehicles.map((v) => ({
        id: v.id,
        label: `سيارة: ${v.name} (${v.plateOrCode})`
      })),
      ...myEquipments.map((eq) => ({
        id: eq.id,
        label: `معدة: ${eq.name} (${eq.operationalData.serialOrRegistrationNo || eq.id})`
      }))
    ],
    [myVehicles, myEquipments]
  );

  const openCreateDocumentForm = (presetType?: PartnerDocumentType, presetTitle?: string) => {
    setEditingDoc(null);
    setDocType(presetType || (isDriver ? 'driver_license' : 'equipment_permit'));
    setDocTitle(presetTitle || '');
    setDocNumber('');
    setDocAssetId(assetOptionsForDocs[0]?.id || '');
    setDocIssueDate(todayIso);
    setDocExpiryDate('');
    setDocFileName('');
    setDocFileUrl('');
    setDocNotes('');
    setDocError(null);
    setShowDocForm(true);
  };

  const openEditDocumentForm = (doc: PartnerDocumentItem) => {
    setEditingDoc(doc);
    setDocType(doc.docType);
    setDocTitle(doc.title);
    setDocNumber(doc.documentNumber);
    setDocAssetId(doc.relatedAssetId || '');
    setDocIssueDate(doc.issueDate || '');
    setDocExpiryDate(doc.expiryDate || '');
    setDocFileName(doc.fileName || '');
    setDocFileUrl(doc.fileDataUrl || '');
    setDocNotes(doc.notes || '');
    setDocError(null);
    setShowDocForm(true);
  };

  const handleSaveDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() && !PARTNER_DOC_TYPE_LABELS[docType]) {
      setDocError('يرجى تحديد عنوان المستند.');
      return;
    }
    if (!docNumber.trim()) {
      setDocError('يرجى إدخال رقم المستند أو الرخصة.');
      return;
    }
    const matchedAsset = assetOptionsForDocs.find((a) => a.id === docAssetId);
    const payload = {
      docType,
      title: docTitle.trim() || PARTNER_DOC_TYPE_LABELS[docType],
      documentNumber: docNumber.trim(),
      relatedAssetId: matchedAsset?.id,
      relatedAssetLabel: matchedAsset?.label,
      issueDate: docIssueDate || undefined,
      expiryDate: docExpiryDate || undefined,
      fileName: docFileName || undefined,
      fileDataUrl: docFileUrl || undefined,
      notes: docNotes.trim() || undefined
    };

    if (editingDoc) {
      onUpdateDocument({
        ...editingDoc,
        ...payload
      });
    } else {
      onAddDocument(payload);
    }
    setShowDocForm(false);
    setEditingDoc(null);
  };

  const handleSubmitProfileForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profName.trim() || !profPhone.trim()) return;
    onSaveProfile({
      name: profName.trim(),
      phone: profPhone.trim(),
      email: profEmail.trim(),
      companyName: profCompany.trim(),
      notes: profNotes.trim()
    });
    setProfileSavedNotice(true);
    window.setTimeout(() => setProfileSavedNotice(false), 4000);
  };

  const openAddAnotherAsset = (kind?: 'vehicle' | 'equipment') => {
    setEditingVehicle(null);
    setEditingEquipment(null);
    if (kind === 'vehicle' || kind === 'equipment') {
      // modal reads defaultAssetKind prop; we can handle via local state if needed
    }
    setAssetModalOpen(true);
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* 1. الرئيسية */}
      {activeNavKey === 'partner_portal_home' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                <LayoutDashboard className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">
                  مرحباً، {currentUser.name}
                </h1>
                <p className="text-xs text-slate-400 mt-1">
                  {USER_ROLE_LABELS[roleKey]} · {currentUser.companyName} ·{' '}
                  <span className="font-mono text-cyan-300">{currentUser.phone}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('partner_portal_requests')}
                className="min-h-[42px] px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Navigation className="w-4 h-4" />
                <span>
                  {pendingCoordinatorOffersCount > 0
                    ? `عروض الأسعار والطلبات (${pendingCoordinatorOffersCount} عرض جديد)`
                    : `الطلبات المتوفرة (${activeRequestsCount})`}
                </span>
              </button>
              {usesAssets && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('partner_portal_assets');
                    openAddAnotherAsset();
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{isDriver ? 'إضافة سيارة أخرى' : 'إضافة معدة أخرى'}</span>
                </button>
              )}
              {(isDelegate || isBazaarOwner) && onOpenCustomerBooking && (
                <button
                  type="button"
                  onClick={onOpenCustomerBooking}
                  className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Store className="w-4 h-4" />
                  <span>حجز نشاط لعميل</span>
                </button>
              )}
            </div>
          </div>

          {(partnerVerificationStatus === 'pending_review' ||
            partnerVerificationStatus === 'rejected') && (
            <div
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                partnerVerificationStatus === 'rejected'
                  ? 'bg-rose-950/35 border-rose-500/40'
                  : 'bg-amber-950/30 border-amber-500/40'
              }`}
            >
              <div className="flex items-start gap-3">
                <Clock
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    partnerVerificationStatus === 'rejected' ? 'text-rose-400' : 'text-amber-400'
                  }`}
                />
                <div className="space-y-1 text-xs">
                  <div className="font-extrabold text-white">
                    {partnerVerificationStatus === 'rejected'
                      ? 'حالة الحساب: يتطلب تحديث مستندات التوثيق'
                      : isBlockedByUnverifiedGovernance
                        ? 'حالة الحساب: قيد المراجعة (موقوف قبول الطلبات حتى الاعتماد)'
                        : 'حالة الحساب: قيد المراجعة (مسموح بالعمل مع شارة غير موثق)'}
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {partnerVerificationStatus === 'rejected'
                      ? 'يرجى مراجعة المستندات المرفوعة في قسم المستندات وإعادة رفع صور واضحة سارية الصلاحية ليتم تفعيل حسابك بالكامل.'
                      : isBlockedByUnverifiedGovernance
                        ? `تم استلام بياناتك (${docStats.total} مستند / ${docStats.pendingReview} قيد الفحص). حسب سياسة المنصة الحالية لا يمكن قبول تكليفات جديدة قبل اعتماد المستندات من الإدارة.`
                        : `تم استلام بياناتك (${docStats.total} مستند). سياسة المنصة تسمح لك بقبول عروض الأسعار مؤقتاً مع إظهار شارة «غير موثق» لحين إتمام الفحص.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('partner_portal_documents')}
                className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-cyan-300 shrink-0 cursor-pointer"
              >
                مراجعة مستنداتي ({docStats.total})
              </button>
            </div>
          )}

          {/* 4 Main KPIs (Unbundled per role) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('partner_portal_wallet')}
              className="bg-slate-900 hover:bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-5 text-right transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>رصيد المحفظة</span>
                <WalletIcon className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-emerald-400 font-mono tabular-nums mt-2">
                €{(myWallet?.balanceEUR ?? 0).toFixed(2)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                عوائد الحجوزات: {partnerEarnedEGP.toLocaleString('en-US')} ج.م
                {myPenaltiesTotalEGP > 0 ? ` · غرامات: -${myPenaltiesTotalEGP} ج.م` : ''}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('partner_portal_requests')}
              className="bg-slate-900 hover:bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-5 text-right transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>عروض الأسعار والطلبات</span>
                <Navigation className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold text-white font-mono tabular-nums mt-2">
                {activeRequestsCount}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                عروض منسق بانتظارك: {pendingCoordinatorOffersCount} · طلبات: {availableRequests.length}
              </div>
            </button>

            {usesAssets ? (
              <button
                type="button"
                onClick={() => onNavigate('partner_portal_assets')}
                className="bg-slate-900 hover:bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-5 text-right transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>{isDriver ? 'سياراتي المسجلة' : 'معداتي المسجلة'}</span>
                  {isDriver ? (
                    <Truck className="w-4 h-4 text-cyan-400" />
                  ) : (
                    <Wrench className="w-4 h-4 text-cyan-400" />
                  )}
                </div>
                <div className="text-2xl font-bold text-cyan-300 font-mono tabular-nums mt-2">
                  {totalAssetsCount}
                </div>
                <div className="text-[11px] text-slate-400 font-mono truncate mt-1">
                  {myVehicles[0]?.plateOrCode ||
                    myEquipments[0]?.operationalData.serialOrRegistrationNo ||
                    'اضغط لإضافة وسيلة'}
                </div>
              </button>
            ) : isTourGuide ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-right">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>مهام الإرشاد والغوص</span>
                  <Compass className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="text-2xl font-bold text-cyan-300 font-mono tabular-nums mt-2">
                  {myCoordinatorDispatches.filter((x) => x.dispatch.overallStatus === 'assigned').length + availableRequests.length}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  قوائم الأفواج ومواعيد التجمع واللغة
                </div>
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-right">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>كود الإحالة والعمولة</span>
                  <Store className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-xl font-bold text-amber-300 font-mono tabular-nums mt-2">
                  {referralCode}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {isBazaarOwner ? 'كود خصم وإحالة البازار السياحي' : 'كود المندوب لحساب العمولات'}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('partner_portal_documents')}
              className="bg-slate-900 hover:bg-slate-900/80 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-5 text-right transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>المستندات والتراخيص</span>
                <FileText className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="text-2xl font-bold text-white font-mono tabular-nums mt-2">
                {docStats.total}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                سارية: {docStats.valid} · تحتاج تحديث: {docStats.attention}
              </div>
            </button>
          </div>

          {/* Dedicated Delegate / Bazaar Referral Card */}
          {(isDelegate || isBazaarOwner) && (
            <div className="bg-slate-900 border border-amber-500/35 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-amber-300 flex items-center gap-2">
                  <Store className="w-4 h-4" />
                  <span>
                    {isBazaarOwner
                      ? 'نظام عمولات البازار السياحي واستقبال الوفود'
                      : 'كود المندوب وإحالة الحجوزات المباشرة'}
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  شارك كود الإحالة <strong className="font-mono text-white">{referralCode}</strong> مع السياح أو سجّل الحجز مباشرة ليُضاف نصيبك تلقائياً إلى محفظتك.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator !== 'undefined' && navigator.clipboard) {
                      void navigator.clipboard.writeText(referralCode);
                    }
                    setCopiedReferral(true);
                    window.setTimeout(() => setCopiedReferral(false), 2000);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedReferral ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedReferral ? 'تم النسخ' : 'نسخ الكود'}</span>
                </button>
                {onOpenCustomerBooking && (
                  <button
                    type="button"
                    onClick={onOpenCustomerBooking}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    + فتح المتجر لحجز عميل
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Quick preview of Coordinator Offers / Active Requests + Role-Specific Card */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h2 className="text-sm font-bold text-white">
                  أقرب عروض الأسعار والطلبات ({myCoordinatorDispatches.length + availableRequests.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('partner_portal_requests')}
                  className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
                >
                  عرض الكل والرد
                </button>
              </div>
              {myCoordinatorDispatches.length === 0 && availableRequests.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">
                  لا توجد عروض أسعار أو طلبات متوفرة حالياً في جدول التشغيل.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {myCoordinatorDispatches.slice(0, 3).map(({ dispatch, myCandidate }) => (
                    <div
                      key={dispatch.id}
                      className="bg-slate-950 border border-amber-500/30 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">
                          {dispatch.activityName} ·{' '}
                          <span className="text-emerald-400 font-mono">
                            {dispatch.currency === 'EUR'
                              ? `€${dispatch.offeredAmountEUR}`
                              : `${dispatch.offeredAmountEGP} ج.م`}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          من: {dispatch.routeFrom} ← إلى: {dispatch.routeTo}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('partner_portal_requests')}
                        className="px-3 py-1.5 rounded-lg bg-amber-600/20 text-amber-300 border border-amber-500/40 font-bold shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        {myCandidate.status === 'pending' && dispatch.overallStatus === 'open_broadcast'
                          ? 'قبول / رفض'
                          : 'التفاصيل'}
                      </button>
                    </div>
                  ))}
                  {availableRequests.slice(0, 2).map((req) => (
                    <div
                      key={req.bookingId}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{req.title}</div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                          #{req.bookingCode} · {req.date} · {req.timeLabel} · {req.pax} فرد
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('partner_portal_requests')}
                        className="px-3 py-1.5 rounded-lg bg-cyan-600/20 text-cyan-300 border border-cyan-500/30 font-bold shrink-0 cursor-pointer"
                      >
                        فتح
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {usesAssets ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h2 className="text-sm font-bold text-white">
                    {isDriver ? 'سياراتي المسجلة بالمنصة' : 'معداتي وأصولي المسجلة'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('partner_portal_assets');
                      openAddAnotherAsset();
                    }}
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>{isDriver ? 'إضافة سيارة أخرى' : 'إضافة معدة أخرى'}</span>
                  </button>
                </div>

                {totalAssetsCount === 0 ? (
                  <div className="py-6 text-center space-y-2">
                    <p className="text-xs text-slate-400">
                      {isDriver ? 'لم يتم تسجيل سيارة في حسابك بعد.' : 'لم يتم تسجيل معدة في حسابك بعد.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => openAddAnotherAsset()}
                      className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                    >
                      + إضافة الآن
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {myVehicles.map((v) => (
                      <div
                        key={v.id}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">{v.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            رقم السيارة: <span className="text-cyan-300 font-bold">{v.plateOrCode}</span> · {v.passengerCapacity} راكب
                          </div>
                        </div>
                        <span className={`text-[11px] font-bold shrink-0 ${LOGISTICS_STATUS_LABELS[v.status].textCls}`}>
                          {LOGISTICS_STATUS_LABELS[v.status].label}
                        </span>
                      </div>
                    ))}
                    {myEquipments.map((eq) => (
                      <div
                        key={eq.id}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">{eq.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            رقم المعدة: <span className="text-cyan-300 font-bold">{eq.operationalData.serialOrRegistrationNo || eq.id}</span> · {eq.classification}
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-emerald-400 shrink-0">
                          {eq.status === 'available' ? 'متاحة' : eq.status === 'in_use' ? 'قيد التشغيل' : 'صيانة'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h2 className="text-sm font-bold text-white">
                    {isTourGuide
                      ? 'ملف المرشد / الغطاس واللغات'
                      : isBazaarOwner
                        ? 'بيانات البازار واستقبال الوفود'
                        : 'بيانات المندوب ونطاق الفنادق'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('partner_portal_profile')}
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-bold cursor-pointer"
                  >
                    تعديل الملف
                  </button>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs space-y-2">
                  <div className="text-slate-300">
                    الشركة / المرجع: <strong className="text-white">{currentUser.companyName}</strong>
                  </div>
                  <div className="text-slate-300">
                    الدور المعتمد: <strong className="text-cyan-300">{USER_ROLE_LABELS[roleKey]}</strong>
                  </div>
                  {myPersonProfile?.notes && (
                    <div className="text-slate-400 leading-relaxed">{myPersonProfile.notes}</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. الطلبات المتوفرة */}
      {activeNavKey === 'partner_portal_requests' && (
        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Navigation className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">الطلبات المتوفرة</h1>
                <p className="text-xs text-slate-400">
                  {isDriver
                    ? 'طلبات التوصيل المتاحة والمخصصة، الموقع على الخريطة، وتحديث حالة الرحلة.'
                    : 'طلبات تشغيل المعدات المرتبطة بحجوزات الأنشطة والرحلات ومتابعة التسليم.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setReqTodayOnly((p) => !p)}
                className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  reqTodayOnly
                    ? 'bg-cyan-600/20 border-cyan-500/50 text-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>{reqTodayOnly ? 'اليوم فقط' : 'كل المواعيد'}</span>
              </button>

              <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                {[
                  { id: 'all', label: 'الكل' },
                  { id: 'available', label: 'متاحة / جارية' },
                  { id: 'completed', label: 'مكتملة' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setReqFilter(tab.id as 'all' | 'available' | 'completed')}
                    className={`min-h-[34px] px-3 rounded-lg font-bold cursor-pointer ${
                      reqFilter === tab.id ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {dispatchNotice && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 ${
                dispatchNotice.type === 'success'
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                  : dispatchNotice.type === 'error'
                    ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                    : 'bg-cyan-950/60 border-cyan-500/40 text-cyan-200'
              }`}
            >
              <span>{dispatchNotice.text}</span>
              <button
                type="button"
                onClick={() => setDispatchNotice(null)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Coordinator Dispatches (Price Offers with First-Come-First-Served & Route) */}
          {myCoordinatorDispatches.length > 0 && (
            <div className="bg-slate-900 border border-amber-500/35 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Coins className="w-4 h-4" />
                  <span>عروض الأسعار والتكليفات الواردة من منسق الرحلات ({myCoordinatorDispatches.length})</span>
                </h2>
                <span className="text-[11px] text-slate-400">
                  سعر واضح قبل التنفيذ · الأولوية لمن يوافق أولاً
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {myCoordinatorDispatches.map(({ dispatch, myCandidate }) => {
                  const amountText =
                    dispatch.currency === 'EUR'
                      ? `€${dispatch.offeredAmountEUR}`
                      : `${dispatch.offeredAmountEGP} ج.م`;
                  const isPendingForMe =
                    dispatch.overallStatus === 'open_broadcast' && myCandidate.status === 'pending';
                  const isAcceptedByMe =
                    (dispatch.overallStatus === 'assigned' || dispatch.overallStatus === 'completed') &&
                    myCandidate.status === 'accepted';
                  const isTakenByOther =
                    myCandidate.status === 'closed_taken' ||
                    (dispatch.overallStatus === 'assigned' && myCandidate.status !== 'accepted');
                  const hoursLeft = computeHoursUntilTrip(dispatch.tripDate, dispatch.slotLabel);
                  const isGraceExempt =
                    hoursLeft >= governanceSettings.gracePeriodHours ||
                    governanceSettings.penaltyType === 'none';

                  return (
                    <div
                      key={dispatch.id}
                      className={`bg-slate-950 border rounded-2xl p-4 space-y-3 text-xs ${
                        isPendingForMe
                          ? 'border-amber-500/50'
                          : isAcceptedByMe
                            ? 'border-emerald-500/50'
                            : 'border-slate-800 opacity-85'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[11px] font-mono text-cyan-300 tabular-nums">
                            #{dispatch.bookingCode} · {dispatch.tripDate} · {dispatch.slotLabel}
                          </div>
                          <h3 className="text-sm font-bold text-white mt-0.5 truncate">
                            {dispatch.activityName}
                          </h3>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            الشركة: {dispatch.companyName} · المنسق: {dispatch.coordinatorName}
                          </div>
                        </div>

                        <div className="text-left shrink-0">
                          <div className="px-3 py-1 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-mono font-bold text-sm tabular-nums">
                            {amountText}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1 text-center">
                            {CREW_TARGET_ROLE_LABELS[dispatch.targetRole]}
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-slate-200">
                          <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>من: <strong>{dispatch.routeFrom}</strong></span>
                          <ArrowLeft className="w-3 h-3 text-slate-500" />
                          <span>إلى: <strong>{dispatch.routeTo}</strong></span>
                        </div>
                        {dispatch.notes && (
                          <div className="text-[11px] text-slate-400">{dispatch.notes}</div>
                        )}
                      </div>

                      {isPendingForMe && (
                        <div className="space-y-2.5 pt-1">
                          {usesAssets && assetOptionsForDocs.length > 0 && (
                            <select
                              value={selectedAssetByDispatch[dispatch.id] || assetOptionsForDocs[0]?.id || ''}
                              onChange={(e) =>
                                setSelectedAssetByDispatch((prev) => ({
                                  ...prev,
                                  [dispatch.id]: e.target.value
                                }))
                              }
                              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                            >
                              {assetOptionsForDocs.map((a) => (
                                <option key={a.id} value={a.id}>
                                  تنفيذ عبر: {a.label}
                                </option>
                              ))}
                            </select>
                          )}

                          {isBlockedByUnverifiedGovernance ? (
                            <div className="p-2.5 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-[11px]">
                              حسابك «قيد المراجعة» — سياسة المنصة تمنع قبول العروض لحين اعتماد مستنداتك.
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const assetId =
                                    selectedAssetByDispatch[dispatch.id] || assetOptionsForDocs[0]?.id;
                                  const assetLabel = assetOptionsForDocs.find((a) => a.id === assetId)?.label;
                                  const res = onAcceptCoordinatorOffer?.(
                                    dispatch.id,
                                    myIdentifiers,
                                    assetId ? { assetId, assetLabel } : undefined
                                  );
                                  if (res && !res.ok) {
                                    setDispatchNotice({
                                      type: 'error',
                                      text: res.error || 'تعذر قبول العرض.'
                                    });
                                  } else {
                                    setDispatchNotice({
                                      type: 'success',
                                      text: `تم قبول العرض (${amountText}) وتعيينك للرحلة #${dispatch.bookingCode} بنجاح!`
                                    });
                                  }
                                }}
                                className="flex-1 min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>قبول العرض ({amountText})</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setRejectingDispatchId(
                                    rejectingDispatchId === dispatch.id ? null : dispatch.id
                                  )
                                }
                                className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/40 text-rose-300 font-bold cursor-pointer whitespace-nowrap"
                              >
                                رفض
                              </button>
                            </div>
                          )}

                          {rejectingDispatchId === dispatch.id && (
                            <div className="p-2.5 rounded-xl bg-slate-900 border border-rose-500/40 space-y-2">
                              <input
                                type="text"
                                value={rejectReasonText}
                                onChange={(e) => setRejectReasonText(e.target.value)}
                                placeholder="سبب الرفض (اختياري)..."
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setRejectingDispatchId(null)}
                                  className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                                >
                                  إلغاء
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onRejectCoordinatorOffer?.(
                                      dispatch.id,
                                      myIdentifiers,
                                      rejectReasonText
                                    );
                                    setRejectingDispatchId(null);
                                    setDispatchNotice({
                                      type: 'info',
                                      text: `تم تسجيل رفضك لعرض #${dispatch.bookingCode}.`
                                    });
                                  }}
                                  className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                                >
                                  تأكيد الرفض
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {isAcceptedByMe && (
                        <div className="space-y-2 pt-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 font-bold">
                            <span>
                              {dispatch.overallStatus === 'completed'
                                ? '✓ تم تنفيذ الرحلة واحتساب مستحقك'
                                : '✓ تم تأكيد تكليفك بهذه الرحلة'}
                            </span>
                            {dispatch.overallStatus === 'assigned' && onWithdrawCoordinatorOffer && (
                              <button
                                type="button"
                                onClick={() =>
                                  setWithdrawingDispatchId(
                                    withdrawingDispatchId === dispatch.id ? null : dispatch.id
                                  )
                                }
                                className="text-[11px] text-rose-300 hover:underline cursor-pointer"
                              >
                                اعتذار / انسحاب
                              </button>
                            )}
                          </div>

                          {withdrawingDispatchId === dispatch.id && (
                            <div className="p-3 rounded-xl bg-slate-900 border border-rose-500/40 space-y-2">
                              <div className="text-[11px] text-amber-200 flex items-start gap-1.5">
                                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                                <span>
                                  {isGraceExempt
                                    ? `معفى من الغرامة: متبقي ${Math.round(hoursLeft)} ساعة (ضمن مهلة الإعفاء ${governanceSettings.gracePeriodHours} س).`
                                    : `تنبيه غرامة: الانسحاب الآن قبل الرحلة بأقل من ${governanceSettings.gracePeriodHours} ساعة سيطبق غرامة (${governanceSettings.penaltyType === 'percentage' ? `${governanceSettings.penaltyValue}%` : `${governanceSettings.penaltyValue} ج.م`}).`}
                                </span>
                              </div>
                              <input
                                type="text"
                                value={withdrawReasonText}
                                onChange={(e) => setWithdrawReasonText(e.target.value)}
                                placeholder="سبب الاعتذار بعد الموافقة..."
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setWithdrawingDispatchId(null)}
                                  className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                                >
                                  تراجع
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = onWithdrawCoordinatorOffer?.(
                                      dispatch.id,
                                      myIdentifiers,
                                      withdrawReasonText,
                                      governanceSettings
                                    );
                                    setWithdrawingDispatchId(null);
                                    setDispatchNotice({
                                      type: res?.penalty ? 'error' : 'info',
                                      text: res?.penalty
                                        ? `تم الانسحاب وتوقيع غرامة بقيمة ${res.penalty.amountEGP} ج.م وإشعار المنسق.`
                                        : 'تم تسجيل الاعتذار (معفى من الغرامة ضمن مهلة السماح) وإشعار المنسق.'
                                    });
                                  }}
                                  className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                                >
                                  تأكيد الانسحاب
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {!isPendingForMe && !isAcceptedByMe && (
                        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400">
                          {isTakenByOther
                            ? `تم شغل الطلب بواسطة شريك آخر (${dispatch.winnerCandidateName || 'موافق أولاً'})`
                            : myCandidate.status === 'rejected'
                              ? 'قمت برفض هذا العرض مسبقاً'
                              : myCandidate.status === 'withdrawn'
                                ? 'قمت بالانسحاب من هذا التكليف'
                                : 'تم إلغاء هذا التكليف من المنسق'}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {availableRequests.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400">
              {myCoordinatorDispatches.length > 0
                ? 'تظهر عروض منسق الرحلات أعلاه.'
                : 'لا توجد طلبات متوفرة مطابقة للفلتر المحدد حالياً.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {availableRequests.map((req) => {
                const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  req.pickupLocation
                )}`;
                const cleanTel = req.customerPhone.replace(/[^\d+]/g, '');

                return (
                  <div
                    key={req.bookingId}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-cyan-400 font-mono tabular-nums">
                            #{req.bookingCode} · {req.date} · {req.timeLabel}
                          </div>
                          <h3 className="text-base font-bold text-white mt-0.5 truncate">
                            {req.customerName}
                          </h3>
                          <div className="text-xs text-slate-400 truncate">{req.title}</div>
                        </div>

                        <div className="text-left shrink-0 space-y-1">
                          <div className="text-xs font-mono font-bold text-white tabular-nums flex items-center gap-1 justify-end">
                            <Users className="w-3.5 h-3.5 text-cyan-400" />
                            <span>{req.pax} فرد</span>
                          </div>
                          {req.expectedPayoutEGP > 0 && (
                            <div className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                              {req.expectedPayoutEGP.toLocaleString('en-US')} ج.م
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-slate-400 block text-[10px]">
                              {isDriver ? 'نقطة الاستلام:' : 'موقع التشغيل / الانطلاق:'}
                            </span>
                            <span className="text-white font-semibold">{req.pickupLocation}</span>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Clock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-slate-400 block text-[10px]">
                              {isDriver ? 'الوجهة ووسيلة التنقل:' : 'المعدة المخصصة:'}
                            </span>
                            <span className="text-slate-200">{req.dropoffLocation}</span>
                            <span className="block text-[11px] text-cyan-300 mt-0.5 font-mono">
                              {req.assetLabel}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <a
                          href={`tel:${cleanTel}`}
                          className="min-h-[42px] px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                        >
                          <Phone className="w-4 h-4 shrink-0" />
                          <span className="font-mono tabular-nums truncate">{req.customerPhone}</span>
                        </a>
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[42px] px-3 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                        >
                          <Navigation className="w-4 h-4 shrink-0" />
                          <span>فتح الخريطة</span>
                        </a>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800">
                      {isDriver ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {DRIVER_STATUS_STEPS.map((st) => {
                            const active = req.driverStatus === st.key;
                            return (
                              <button
                                key={st.key}
                                type="button"
                                onClick={() =>
                                  onUpdateMissionStatus(req.bookingId, req.bookingKind, st.key)
                                }
                                className={`min-h-[40px] px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                                  active
                                    ? st.activeClass
                                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                                }`}
                              >
                                {active && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                                <span>{st.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : isEquipmentOwner ? (
                        <div className="grid grid-cols-3 gap-2">
                          {EQ_REQUEST_STEPS.map((st) => {
                            const active = req.equipmentStatus === st.key;
                            const firstEq = myEquipments[0];
                            return (
                              <button
                                key={st.key}
                                type="button"
                                onClick={() =>
                                  onUpdateRequestDecision(
                                    req.bookingId,
                                    st.key,
                                    firstEq
                                      ? { id: firstEq.id, label: firstEq.name }
                                      : undefined
                                  )
                                }
                                className={`min-h-[40px] px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                                  active
                                    ? st.activeClass
                                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                                }`}
                              >
                                {active && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                                <span>{st.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-400">
                            {isTourGuide
                              ? 'كشف الفوج ومتابعة تنفيذ البرنامج السياحي'
                              : 'حجز مرتبط بكود الإحالة الخاص بك'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateRequestDecision(
                                req.bookingId,
                                req.equipmentStatus === 'completed' ? 'accepted' : 'completed'
                              )
                            }
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                              req.equipmentStatus === 'completed'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-cyan-600/20 border border-cyan-500/40 text-cyan-300'
                            }`}
                          >
                            {req.equipmentStatus === 'completed' ? '✓ تم التأكيد' : 'تأكيد التنفيذ'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. المحفظة */}
      {activeNavKey === 'partner_portal_wallet' && (
        <PartnerEarningsPortalView
          currentUser={currentUser}
          wallets={wallets}
          allocations={allocations}
          bilateralLedger={bilateralLedger}
          personProfiles={personProfiles}
          settlements={settlements}
          onRequestSettlement={onRequestSettlement}
          onNavigate={onNavigate}
        />
      )}

      {/* 4. الإدارة -> الملف الشخصي */}
      {activeNavKey === 'partner_portal_profile' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 max-w-3xl">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">الملف الشخصي</h1>
              <p className="text-xs text-slate-400">
                تحديث بيانات التواصل، اسم الشركة أو المكتب، وملاحظات التسوية البنكية / المحفظة
              </p>
            </div>
          </div>

          {profileSavedNotice && (
            <div className="bg-emerald-950/50 border border-emerald-700/50 rounded-xl px-4 py-3 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>تم حفظ وتحديث بيانات الملف الشخصي بنجاح.</span>
            </div>
          )}

          <form onSubmit={handleSubmitProfileForm} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">الاسم الكامل *</label>
                <input
                  type="text"
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">رقم الهاتف *</label>
                <input
                  type="text"
                  required
                  value={profPhone}
                  onChange={(e) => setProfPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-cyan-300 font-mono focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={profEmail}
                  onChange={(e) => setProfEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  الشركة / الأسطول / المسمى التشغيلي
                </label>
                <input
                  type="text"
                  value={profCompany}
                  onChange={(e) => setProfCompany(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">
                نطاق العمل وطريقة التحويل المفضلة (إنستا باي / محفظة / حساب بنكي)
              </label>
              <textarea
                rows={3}
                value={profNotes}
                onChange={(e) => setProfNotes(e.target.value)}
                placeholder="مثال: الغردقة والجونة · تحويل مستحقاتي على إنستا باي أو فودافون كاش..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <div className="text-[11px] text-slate-400">
                الصفة المعتمدة: <span className="text-cyan-300 font-bold">{USER_ROLE_LABELS[roleKey]}</span>
              </div>
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>حفظ بيانات الملف الشخصي</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 5. الإدارة -> وسيلة التنقل (رقم السيارة - المعدة / زر إضافة وسيلة أخرى) */}
      {activeNavKey === 'partner_portal_assets' && (
        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                {isDriver ? <Truck className="w-5 h-5" /> : <Wrench className="w-5 h-5" />}
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">
                  وسيلة التنقل (رقم السيارة / المعدة)
                </h1>
                <p className="text-xs text-slate-400">
                  إدارة السيارات والمعدات المسجلة، أرقام اللوحات والتراخيص، وإضافة وسيلة أخرى بسهولة
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openAddAnotherAsset()}
              className="min-h-[42px] px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>إضافة وسيلة أخرى</span>
            </button>
          </div>

          {totalAssetsCount === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-3">
              <Car className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-400">
                لا توجد سيارات أو معدات مسجلة حتى الآن. اضغط على «إضافة وسيلة أخرى» لتسجيل وسيلتك الأولى برقم السيارة أو المعدة.
              </p>
              <button
                type="button"
                onClick={() => openAddAnotherAsset()}
                className="min-h-[40px] px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>إضافة وسيلة أخرى</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {myVehicles.map((v) => (
                <div
                  key={v.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] text-cyan-400 font-mono">
                        سيارة / وسيلة نقل · {LOGISTICS_CATEGORY_LABELS[v.category]}
                      </div>
                      <h3 className="text-base font-bold text-white mt-0.5 truncate">{v.name}</h3>
                      <div className="text-xs text-slate-300 mt-1 font-mono">
                        رقم السيارة / اللوحة:{' '}
                        <span className="text-cyan-300 font-bold">{v.plateOrCode}</span>
                      </div>
                    </div>

                    <select
                      value={v.status}
                      onChange={(e) =>
                        onChangeVehicleStatus(v.id, e.target.value as LogisticsVehicleStatus)
                      }
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="available">متاحة وجاهزة</option>
                      <option value="on_route">في مهمة نقل</option>
                      <option value="maintenance">تحت الصيانة</option>
                      <option value="inactive">متوقفة مؤقتاً</option>
                    </select>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 space-y-1 font-mono tabular-nums">
                    <div>
                      السعة: {v.passengerCapacity} راكب · المدينة: {v.city} · موديل {v.modelYear || 'حديث'}
                    </div>
                    <div>
                      السائق: {v.driverName} · {v.driverPhone} · الأجر: {v.pricePerTripEGP} ج.م / €{v.pricePerTripEUR}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEquipment(null);
                        setEditingVehicle(v);
                        setAssetModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>تعديل</span>
                    </button>

                    {confirmDeleteAssetId === v.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteVehicle(v.id);
                            setConfirmDeleteAssetId(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                        >
                          تأكيد الحذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAssetId(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAssetId(v.id)}
                        className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-rose-950/50 border border-slate-800 text-rose-400 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {myEquipments.map((eq) => (
                <div
                  key={eq.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] text-emerald-400 font-mono">
                        معدة تشغيلية · {eq.classification}
                      </div>
                      <h3 className="text-base font-bold text-white mt-0.5 truncate">{eq.name}</h3>
                      <div className="text-xs text-slate-300 mt-1 font-mono">
                        رقم المعدة / الترخيص:{' '}
                        <span className="text-cyan-300 font-bold">
                          {eq.operationalData.serialOrRegistrationNo || eq.id}
                        </span>
                      </div>
                    </div>

                    <select
                      value={eq.status}
                      onChange={(e) =>
                        onChangeEquipmentStatus(eq.id, e.target.value as EquipmentStatus)
                      }
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="available">متاحة للتشغيل</option>
                      <option value="in_use">قيد التشغيل</option>
                      <option value="maintenance">تحت الصيانة</option>
                      <option value="inactive">متوقفة مؤقتاً</option>
                    </select>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 space-y-1 font-mono tabular-nums">
                    <div>
                      السعة: {eq.operationalData.capacityOrUnitLabel || 'قياسية'} · موديل{' '}
                      {eq.operationalData.modelYear || 'حديث'}
                    </div>
                    <div>
                      رسوم التشغيل للأنشطة: بالغ {eq.externalFeeTier?.adultEGP || 0} ج.م / €
                      {eq.externalFeeTier?.adultEUR || 0} · طفل {eq.externalFeeTier?.childEGP || 0} ج.م
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVehicle(null);
                        setEditingEquipment(eq);
                        setAssetModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>تعديل</span>
                    </button>

                    {confirmDeleteAssetId === eq.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteEquipment(eq.id);
                            setConfirmDeleteAssetId(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                        >
                          تأكيد الحذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAssetId(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAssetId(eq.id)}
                        className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-rose-950/50 border border-slate-800 text-rose-400 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. الإدارة -> المستندات */}
      {activeNavKey === 'partner_portal_documents' && (
        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">المستندات والتراخيص</h1>
                <p className="text-xs text-slate-400">
                  رفع وحفظ رخص القيادة، رخص السيارات، تراخيص المعدات، وثائق التأمين وشهادات الفحص الفني
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openCreateDocumentForm()}
              className="min-h-[42px] px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>إضافة مستند جديد</span>
            </button>
          </div>

          {partnerVerificationStatus === 'pending_review' && (
            <div className="bg-amber-950/30 border border-amber-500/40 rounded-2xl p-4 flex items-center gap-3 text-xs text-amber-200">
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                جميع مستندات التسجيل المرفوعة بحالة <strong>«قيد المراجعة»</strong> لدى فريق التوثيق. يمكنك إضافة أو تحديث أي مستند في أي وقت.
              </span>
            </div>
          )}

          {/* Quick Required Document Templates */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 font-semibold ml-2">إضافة سريعة لمستند مطلوب:</span>
            {(isDriver
              ? [
                  { type: 'driver_license' as const, label: 'رخصة القيادة' },
                  { type: 'vehicle_license' as const, label: 'رخصة السيارة' },
                  { type: 'insurance' as const, label: 'وثيقة التأمين' },
                  { type: 'national_id' as const, label: 'البطاقة الشخصية' }
                ]
              : [
                  { type: 'equipment_permit' as const, label: 'ترخيص المعدة' },
                  { type: 'technical_inspection' as const, label: 'الفحص الفني' },
                  { type: 'insurance' as const, label: 'وثيقة التأمين' },
                  { type: 'commercial_register' as const, label: 'السجل التجاري' }
                ]
            ).map((tpl) => (
              <button
                key={tpl.type}
                type="button"
                onClick={() => openCreateDocumentForm(tpl.type, tpl.label)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold cursor-pointer"
              >
                + {tpl.label}
              </button>
            ))}
          </div>

          {showDocForm && (
            <form
              onSubmit={handleSaveDocument}
              className="bg-slate-900 border border-cyan-500/40 rounded-2xl p-5 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-white">
                  {editingDoc ? 'تحديث بيانات المستند' : 'تسجيل ورفع مستند جديد'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowDocForm(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {docError && (
                <div className="bg-rose-950/50 border border-rose-700/50 rounded-xl px-4 py-2 text-rose-300 font-semibold">
                  {docError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">نوع المستند</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as PartnerDocumentType)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    {(Object.keys(PARTNER_DOC_TYPE_LABELS) as PartnerDocumentType[]).map((dt) => (
                      <option key={dt} value={dt}>
                        {PARTNER_DOC_TYPE_LABELS[dt]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">اسم / عنوان المستند *</label>
                  <input
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder={PARTNER_DOC_TYPE_LABELS[docType]}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">رقم المستند / الرخصة *</label>
                  <input
                    type="text"
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                    placeholder="مثال: LIC-2026-9910"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-cyan-300 font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">مرتبط بسيارة / معدة</label>
                  <select
                    value={docAssetId}
                    onChange={(e) => setDocAssetId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="">مستند عام لصاحب الحساب</option>
                    {assetOptionsForDocs.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">تاريخ الإصدار</label>
                  <input
                    type="date"
                    value={docIssueDate}
                    onChange={(e) => setDocIssueDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">تاريخ الانتهاء</label>
                  <input
                    type="date"
                    value={docExpiryDate}
                    onChange={(e) => setDocExpiryDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <DeviceFilePickerButton
                  label="رفع صورة أو PDF للمستند"
                  changeLabel="تغيير ملف المستند"
                  accept="image/*,.pdf"
                  fileName={docFileName}
                  previewUrl={docFileUrl}
                  onFileSelected={({ dataUrl, fileName }) => {
                    setDocFileName(fileName);
                    setDocFileUrl(dataUrl);
                  }}
                  onClear={() => {
                    setDocFileName('');
                    setDocFileUrl('');
                  }}
                />

                <input
                  type="text"
                  value={docNotes}
                  onChange={(e) => setDocNotes(e.target.value)}
                  placeholder="ملاحظات إضافية..."
                  className="flex-1 min-w-[200px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowDocForm(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ المستند</span>
                </button>
              </div>
            </form>
          )}

          {myDocuments.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400">
              لا توجد مستندات مسجلة في حسابك بعد. استخدم أزرار الإضافة أعلاه لرفع الرخص والمستندات الرسمية.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {myDocuments.map((doc) => {
                const stMeta = PARTNER_DOC_STATUS_LABELS[doc.status];
                return (
                  <div
                    key={doc.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-400">
                          {PARTNER_DOC_TYPE_LABELS[doc.docType]}
                        </div>
                        <h3 className="text-sm font-bold text-white mt-0.5 truncate">{doc.title}</h3>
                        <div className="text-xs text-cyan-300 font-mono mt-1">
                          رقم المستند: {doc.documentNumber}
                        </div>
                      </div>
                      <span className={`text-xs font-bold shrink-0 ${stMeta.textCls}`}>
                        {stMeta.label}
                      </span>
                    </div>

                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 space-y-1">
                      {doc.relatedAssetLabel && (
                        <div className="text-cyan-300">{doc.relatedAssetLabel}</div>
                      )}
                      <div className="font-mono tabular-nums text-[11px] text-slate-400">
                        الإصدار: {doc.issueDate || '—'} · الانتهاء: {doc.expiryDate || 'غير محدد'}
                      </div>
                      {doc.fileName && (
                        <div className="text-[11px] text-emerald-400">المرفق: {doc.fileName}</div>
                      )}
                      {doc.notes && <div className="text-[11px] text-slate-400">{doc.notes}</div>}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800 text-xs">
                      {doc.fileDataUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>معاينة</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditDocumentForm(doc)}
                        className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>تعديل</span>
                      </button>

                      {confirmDeleteDocId === doc.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteDocument(doc.id);
                              setConfirmDeleteDocId(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDocId(null)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDocId(doc.id)}
                          className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-rose-950/50 border border-slate-800 text-rose-400 font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {previewDoc && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h3 className="text-sm font-bold text-white">
                    معاينة المستند: {previewDoc.title} ({previewDoc.documentNumber})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(null)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {previewDoc.fileDataUrl?.startsWith('data:image/') ? (
                  <img
                    src={previewDoc.fileDataUrl}
                    alt={previewDoc.title}
                    className="max-h-[70vh] w-full object-contain rounded-xl bg-slate-950"
                  />
                ) : (
                  <div className="p-6 text-center space-y-3 bg-slate-950 rounded-xl text-xs text-slate-300">
                    <FileText className="w-10 h-10 text-cyan-400 mx-auto" />
                    <p>الملف المرفق: {previewDoc.fileName || previewDoc.title}</p>
                    {previewDoc.fileDataUrl && (
                      <a
                        href={previewDoc.fileDataUrl}
                        download={previewDoc.fileName || `${previewDoc.documentNumber}.pdf`}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 text-white font-bold"
                      >
                        تنزيل المستند
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Shared Add / Edit Vehicle or Equipment Modal */}
      <PartnerAssetFormModal
        isOpen={assetModalOpen}
        onClose={() => {
          setAssetModalOpen(false);
          setEditingVehicle(null);
          setEditingEquipment(null);
        }}
        currentUser={currentUser}
        defaultAssetKind={isDriver ? 'vehicle' : 'equipment'}
        editingVehicle={editingVehicle}
        editingEquipment={editingEquipment}
        equipmentTypes={equipmentTypes}
        onSaveVehicle={(vehicle, isNew) => {
          if (isNew) onCreateVehicle(vehicle);
          else onUpdateVehicle(vehicle);
        }}
        onSaveEquipment={(equipment, isNew) => {
          if (isNew) onCreateEquipment(equipment);
          else onUpdateEquipment(equipment);
        }}
      />
    </div>
  );
};
