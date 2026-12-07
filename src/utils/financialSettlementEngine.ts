import type { Activity } from '../types/activity';
import type { AppUser } from '../types/auth';
import type { TripCrewDispatchOffer } from '../types/coordinator';
import {
  computeExternalEquipmentFee,
  isExternalEquipmentForOwner,
  type EquipmentItem
} from '../types/equipment';
import type {
  BookingFinancialAllocation,
  BookingPartnerPayoutItem,
  BookingPayoutPartnerRole,
  FinancialPartyRole,
  Wallet
} from '../types/finance';
import type { LogisticsVehicle } from '../types/logistics';
import {
  type ActivityCostProfile,
  computeLineItemCostEGP
} from '../types/operationalCost';
import type { PersonProfile } from '../types/personProfile';
import type { PlatformPricingSettings } from '../components/pricing/PricingToolManager';
import type { BookingRequest } from '../components/trips/BookingQueueModal';
import type { TripBooking } from '../components/bookings/BookingsManagerView';
import { extractFeeAndTaxFromCustomerTotal } from './bookingPricing';

function mapUserRoleToWalletRole(user: AppUser): FinancialPartyRole {
  const rk = user.roleKey;
  if (rk === 'platform_admin') return 'company';
  if (rk === 'driver') return 'driver';
  if (rk === 'tour_guide') return 'tour_guide';
  if (rk === 'delegate') return 'delegate';
  if (rk === 'employee') return 'employee';
  if (rk === 'equipment_owner') return 'operator';
  return 'activity_owner';
}

function mapProfileRoleToWalletRole(profile: PersonProfile): FinancialPartyRole {
  if (profile.roles.includes('driver_vehicle_owner')) return 'driver';
  if (profile.roles.includes('crew_rep')) return 'delegate';
  if (profile.roles.includes('equipment_owner') || profile.roles.includes('quad_owner')) {
    return 'operator';
  }
  return 'activity_owner';
}

function makeWalletQrToken(partyId: string): string {
  const clean = partyId.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase().slice(0, 18);
  return `ZN-WLT-${clean || 'PARTY'}`;
}

export function ensurePartyWallets(params: {
  existingWallets: Wallet[];
  users: AppUser[];
  personProfiles: PersonProfile[];
}): Wallet[] {
  const { existingWallets, users, personProfiles } = params;
  const result = [...existingWallets];

  const hasWalletForParty = (partyId: string, name?: string) =>
    result.some(
      (w) =>
        w.partyId === partyId ||
        (name && w.partyName.trim().toLowerCase() === name.trim().toLowerCase())
    );

  // Always ensure Central Platform Treasury Wallet
  if (!result.some((w) => w.partyId === 'platform_treasury' || w.id === 'wlt-platform')) {
    result.push({
      id: 'wlt-platform',
      partyId: 'platform_treasury',
      partyName: 'خزينة منصة Siyahia المركزية',
      role: 'company',
      organization: 'SanoSa / Siyahia Platform',
      balanceEUR: 0,
      cashOnHandEGP: 0,
      cashOnHandEUR: 0,
      pendingTransfersEUR: 0,
      creditLimitEUR: 5000,
      minRequiredBalanceEUR: 0,
      warningThresholdEUR: 50,
      isBlockedDueToDeficit: false,
      qrToken: 'ZN-WLT-PLATFORM-TREASURY'
    });
  }

  for (const user of users) {
    if (user.roleKey === 'customer') continue;
    if (hasWalletForParty(user.id, user.name)) continue;
    result.push({
      id: `wlt-${user.id}`,
      partyId: user.id,
      partyName: user.name,
      role: mapUserRoleToWalletRole(user),
      organization: user.companyName || 'منصة SanoSa',
      balanceEUR: 0,
      cashOnHandEGP: 0,
      cashOnHandEUR: 0,
      pendingTransfersEUR: 0,
      creditLimitEUR: 500,
      minRequiredBalanceEUR: 0,
      warningThresholdEUR: 25,
      isBlockedDueToDeficit: false,
      qrToken: makeWalletQrToken(user.id),
      phone: user.phone
    });
  }

  for (const prof of personProfiles) {
    const pid = prof.linkedUserId || prof.id;
    if (hasWalletForParty(pid, prof.name) || hasWalletForParty(prof.id, prof.name)) continue;
    result.push({
      id: `wlt-${prof.id}`,
      partyId: pid,
      partyName: prof.name,
      role: mapProfileRoleToWalletRole(prof),
      organization: prof.companyName || 'شريك خارجي بالمنصة',
      balanceEUR: 0,
      cashOnHandEGP: 0,
      cashOnHandEUR: 0,
      pendingTransfersEUR: 0,
      creditLimitEUR: 300,
      minRequiredBalanceEUR: 0,
      warningThresholdEUR: 20,
      isBlockedDueToDeficit: false,
      qrToken: makeWalletQrToken(prof.id),
      phone: prof.phone
    });
  }

  return result;
}

export function findWalletForParty(
  wallets: Wallet[],
  partyUserId?: string,
  partyProfileId?: string,
  partyName?: string,
  fallbackRole?: FinancialPartyRole
): Wallet | undefined {
  if (partyUserId) {
    const byUid = wallets.find((w) => w.partyId === partyUserId || w.id === `wlt-${partyUserId}`);
    if (byUid) return byUid;
  }
  if (partyProfileId) {
    const byPid = wallets.find(
      (w) => w.partyId === partyProfileId || w.id === `wlt-${partyProfileId}`
    );
    if (byPid) return byPid;
  }
  if (partyName) {
    const norm = partyName.trim().toLowerCase();
    const byName = wallets.find((w) => w.partyName.trim().toLowerCase() === norm);
    if (byName) return byName;
  }
  if (fallbackRole) {
    return wallets.find((w) => w.role === fallbackRole);
  }
  return undefined;
}

function roundMoney(v: number): number {
  return Math.round(v * 100) / 100;
}

export function computeBookingPartnerAllocations(params: {
  booking: BookingRequest | TripBooking;
  bookingKind: 'activity_booking' | 'trip_booking';
  activity?: Activity;
  costProfile?: ActivityCostProfile;
  equipments?: EquipmentItem[];
  logisticsVehicles?: LogisticsVehicle[];
  personProfiles: PersonProfile[];
  users: AppUser[];
  wallets: Wallet[];
  platformPricingSettings: PlatformPricingSettings;
  eurRate?: number;
  coordinatorDispatches?: TripCrewDispatchOffer[];
}): BookingFinancialAllocation {
  const {
    booking,
    bookingKind,
    activity,
    costProfile,
    equipments = [],
    logisticsVehicles = [],
    personProfiles,
    users,
    wallets,
    platformPricingSettings,
    coordinatorDispatches = []
  } = params;

  const rate = Math.max(1, costProfile?.eurToEgpRate || params.eurRate || 52);
  const isEgp = booking.customerType === 'egyptian';
  const currency: 'EGP' | 'EUR' = isEgp ? 'EGP' : 'EUR';

  const grossTotalEGP = isEgp
    ? Math.max(0, booking.totalPriceEGP || 0)
    : roundMoney((booking.totalPriceEUR || 0) * rate);
  const grossTotalEUR = isEgp
    ? roundMoney((booking.totalPriceEGP || 0) / rate)
    : Math.max(0, booking.totalPriceEUR || 0);

  // Determine how much of the booking is actually collected/earned
  let effectiveRatio = 0;
  const isCancelledOrRejected =
    booking.status === 'rejected' ||
    booking.status === 'auto_cancelled' ||
    booking.status === 'cancelled';

  if (isCancelledOrRejected) {
    const refEGP = isEgp ? booking.refundAmountEGP || 0 : (booking.refundAmountEUR || 0) * rate;
    const paidBaseEGP =
      booking.paymentStatus === 'pending'
        ? 0
        : booking.paymentStatus === 'deposit'
          ? isEgp
            ? booking.depositAmountEGP || grossTotalEGP * 0.3
            : (booking.depositAmountEUR || grossTotalEUR * 0.3) * rate
          : grossTotalEGP;
    const retainedEGP = Math.max(0, paidBaseEGP - refEGP);
    effectiveRatio = grossTotalEGP > 0 ? Math.min(1, retainedEGP / grossTotalEGP) : 0;
  } else if (booking.status === 'completed' || booking.paymentStatus === 'paid') {
    effectiveRatio = 1;
  } else if (booking.paymentStatus === 'deposit') {
    if (isEgp) {
      const dep = booking.depositAmountEGP || grossTotalEGP * 0.3;
      effectiveRatio = grossTotalEGP > 0 ? Math.min(1, Math.max(0, dep / grossTotalEGP)) : 0.3;
    } else {
      const dep = booking.depositAmountEUR || grossTotalEUR * 0.3;
      effectiveRatio = grossTotalEUR > 0 ? Math.min(1, Math.max(0, dep / grossTotalEUR)) : 0.3;
    }
  }

  const paidNowEGP = roundMoney(grossTotalEGP * effectiveRatio);
  const paidNowEUR = roundMoney(grossTotalEUR * effectiveRatio);

  // Extract customer-added platform fee + VAT without cutting into owner's base price
  const feeBreakdown = extractFeeAndTaxFromCustomerTotal(
    isEgp ? paidNowEGP : paidNowEUR,
    platformPricingSettings,
    currency
  );
  const totalFeePlusTaxNative = feeBreakdown.fee + feeBreakdown.tax;
  const platformFeeEGP = isEgp
    ? roundMoney(totalFeePlusTaxNative)
    : roundMoney(totalFeePlusTaxNative * rate);
  const platformFeeEUR = isEgp
    ? roundMoney(totalFeePlusTaxNative / rate)
    : roundMoney(totalFeePlusTaxNative);

  // Full base revenue before customer-added platform fee + VAT (used for %-based commissions)
  const fullOrderFeeBreakdown = extractFeeAndTaxFromCustomerTotal(
    isEgp ? grossTotalEGP : grossTotalEUR,
    platformPricingSettings,
    currency
  );
  const fullBaseRevenueEGP = isEgp
    ? roundMoney(fullOrderFeeBreakdown.base)
    : roundMoney(fullOrderFeeBreakdown.base * rate);

  const paxCount = Math.max(
    1,
    (booking.adultsCount || 0) + (booking.childrenCount || 0)
  );
  const isPrivateBooking =
    'bookingMode' in booking ? booking.bookingMode === 'private_group' : false;
  const isDelegateBooking =
    'delegateUserId' in booking && Boolean(booking.delegateUserId || booking.delegateName);
  const requiresTransfer =
    'requiresPickup' in booking
      ? Boolean(booking.requiresPickup)
      : Boolean(activity?.logistics?.requiresTransfer);
  const holdPartnersForFullPayment =
    !isCancelledOrRejected &&
    booking.paymentStatus === 'deposit' &&
    costProfile?.depositSettlementMode === 'on_full_payment';

  const ownerUserId = activity?.owner?.id || 'user-ahmed';
  const ownerName = activity?.owner?.name || 'صاحب النشاط';

  const payouts: BookingPartnerPayoutItem[] = [];
  const usedRoles = new Set<string>();
  const coordinatorCoveredRoles = new Set<string>();
  const allocatedEquipIds = new Set<string>();

  if (paidNowEGP > 0) {
    // Platform Wallet Payout
    const platformWallet = findWalletForParty(
      wallets,
      'platform_treasury',
      undefined,
      undefined,
      'company'
    );
    if (platformFeeEGP > 0) {
      const feeDesc =
        platformPricingSettings.serviceFee.feeType === 'percentage'
          ? `${platformPricingSettings.serviceFee.percentage}%`
          : `${platformPricingSettings.serviceFee.fixedAmounts?.[currency] ?? platformPricingSettings.serviceFee.fixedAmount} ${currency}`;
      payouts.push({
        id: `po-${booking.id}-platform`,
        partnerKey: 'platform',
        partnerRole: 'platform',
        partyUserId: 'platform_treasury',
        partyName: 'عمولة منصة SanoSa / Siyahia والضريبة',
        walletId: platformWallet?.id || 'wlt-platform',
        amountEGP: platformFeeEGP,
        amountEUR: platformFeeEUR,
        calculationNote: `رسوم المنصة والضريبة المضافة على العميل (${feeDesc})`,
        status: 'credited'
      });
    }

    // 0. Priority: Active Coordinator Crew Dispatches (Accepted offers & pre-trip agreements)
    const activeDispatchesForBooking = coordinatorDispatches.filter(
      (d) =>
        d.bookingId === booking.id &&
        (d.overallStatus === 'assigned' ||
          d.overallStatus === 'internal_agreed' ||
          d.overallStatus === 'completed') &&
        Boolean(d.winnerCandidateId)
    );
    for (const disp of activeDispatchesForBooking) {
      const baseDispEGP =
        disp.currency === 'EUR'
          ? Math.max(0, (disp.offeredAmountEUR || 0) * rate)
          : Math.max(0, disp.offeredAmountEGP || 0);
      const scaledDispEGP = holdPartnersForFullPayment
        ? 0
        : roundMoney(baseDispEGP * effectiveRatio);
      if (!holdPartnersForFullPayment && scaledDispEGP <= 0) continue;
      if (holdPartnersForFullPayment && baseDispEGP <= 0) continue;

      let partnerRole: BookingPayoutPartnerRole = 'tour_guide';
      let fallbackWalletRole: FinancialPartyRole = 'tour_guide';
      if (disp.targetRole === 'driver') {
        partnerRole = 'driver';
        fallbackWalletRole = 'driver';
      } else if (disp.targetRole === 'equipment_owner') {
        partnerRole = 'equipment_owner';
        fallbackWalletRole = 'operator';
      } else if (disp.targetRole === 'delegate' || disp.targetRole === 'bazaar_owner') {
        partnerRole = 'delegate';
        fallbackWalletRole = 'delegate';
      }

      const matchedProfile = personProfiles.find(
        (p) => p.id === disp.winnerCandidateId || p.linkedUserId === disp.winnerCandidateId
      );
      const targetUserId = matchedProfile?.linkedUserId || disp.winnerCandidateId;
      const targetProfileId = matchedProfile?.id || disp.winnerCandidateId;
      const matchedWallet = findWalletForParty(
        wallets,
        targetUserId,
        targetProfileId,
        disp.winnerCandidateName,
        fallbackWalletRole
      );

      usedRoles.add(partnerRole);
      coordinatorCoveredRoles.add(partnerRole);
      if (disp.winnerAssetId) allocatedEquipIds.add(disp.winnerAssetId);

      payouts.push({
        id: `po-${booking.id}-disp-${disp.id}`,
        partnerKey: `coordinator:${disp.id}`,
        partnerRole,
        partyUserId: targetUserId,
        partyProfileId: targetProfileId,
        partyName: disp.winnerCandidateName || 'عضو طاقم معين',
        walletId: matchedWallet?.id,
        amountEGP: scaledDispEGP,
        amountEUR: roundMoney(scaledDispEGP / rate),
        calculationNote: holdPartnersForFullPayment
          ? `تكليف منسق الرحلات (${disp.routeFrom} ← ${disp.routeTo}) — معلق لحين التحصيل الكامل`
          : disp.dispatchMode === 'internal_agreement'
            ? `اتفاق ما قبل الرحلة: ${disp.routeFrom} ← ${disp.routeTo}`
            : `عرض منسق مقبول: ${disp.routeFrom} ← ${disp.routeTo}`,
        status: holdPartnersForFullPayment ? 'pending_collection' : 'credited'
      });
    }

    // 1. Primary: Cost Profile External Partner Items (Internal expenses are never credited to external wallets)
    if (costProfile && costProfile.items.length > 0) {
      for (const item of costProfile.items) {
        if (item.scope === 'internal' || item.category === 'fuel' || item.category === 'other') {
          continue;
        }

        // Strict conditional eligibility checks:
        if ((item.category === 'reps' || item.delegateBookingOnly) && !isDelegateBooking) {
          continue; // Direct booking without delegate -> zero delegate commission
        }
        if ((item.category === 'transport' || item.requiresPickupOnly) && !requiresTransfer) {
          continue; // Customer chose self-arrival without pickup -> zero driver transfer cost
        }

        // Strict external equipment ownership check: owner's own equipment = 0 expense
        let baseImpactEGP = 0;
        if (item.pricingRule === 'external_equipment_tiered' && item.tieredRates) {
          const linkedEq = item.externalEquipmentId
            ? equipments.find((e) => e.id === item.externalEquipmentId)
            : undefined;
          if (linkedEq && !isExternalEquipmentForOwner(linkedEq, ownerUserId)) {
            continue;
          }
          if (item.externalEquipmentId) allocatedEquipIds.add(item.externalEquipmentId);
          baseImpactEGP = computeLineItemCostEGP(item, paxCount, fullBaseRevenueEGP, rate, {
            segment: isPrivateBooking
              ? 'privateGroup'
              : isEgp
                ? 'egyptianB2C'
                : 'foreignerB2C',
            adultsCount: booking.adultsCount || 0,
            childrenCount: booking.childrenCount || 0,
            infantsCount: booking.infantsCount || 0,
            isPrivate: isPrivateBooking
          });
        } else {
          baseImpactEGP = computeLineItemCostEGP(item, paxCount, fullBaseRevenueEGP, rate, {
            segment: isPrivateBooking
              ? 'privateGroup'
              : isEgp
                ? 'egyptianB2C'
                : 'foreignerB2C',
            adultsCount: booking.adultsCount || 0,
            childrenCount: booking.childrenCount || 0,
            infantsCount: booking.infantsCount || 0,
            isPrivate: isPrivateBooking
          });
        }

        const scaledEGP = holdPartnersForFullPayment ? 0 : roundMoney(baseImpactEGP * effectiveRatio);
        if (!holdPartnersForFullPayment && scaledEGP <= 0) continue;
        if (holdPartnersForFullPayment && baseImpactEGP <= 0) continue;

        const profile = item.assignedProfileId
          ? personProfiles.find((p) => p.id === item.assignedProfileId)
          : undefined;

        let partnerRole: BookingPayoutPartnerRole = 'activity_owner';
        if (item.category === 'transport') {
          partnerRole = 'driver';
        } else if (item.category === 'reps') {
          partnerRole = 'delegate';
        } else if (item.category === 'crew' || item.category === 'external_crew') {
          if (
            item.externalEquipmentId ||
            profile?.roles.includes('equipment_owner') ||
            profile?.roles.includes('quad_owner')
          ) {
            partnerRole = 'equipment_owner';
          } else if (
            item.title.includes('معدة') ||
            item.title.includes('يخت') ||
            item.title.includes('باجي') ||
            item.title.includes('غوص')
          ) {
            partnerRole = 'equipment_owner';
          } else {
            partnerRole = 'tour_guide';
          }
        }

        // Resolve matching user/profile
        let targetUserId = profile?.linkedUserId;
        let targetName = profile?.name || item.title;
        if (partnerRole === 'delegate' && isDelegateBooking) {
          targetUserId = ('delegateUserId' in booking ? booking.delegateUserId : undefined) || targetUserId;
          targetName = ('delegateName' in booking ? booking.delegateName : undefined) || targetName;
        }
        if (!targetUserId) {
          if (partnerRole === 'driver') {
            const drv = users.find((u) => u.roleKey === 'driver');
            targetUserId = drv?.id || 'user-karim-driver';
            targetName = item.title || drv?.name || 'السائق الميداني';
          } else if (partnerRole === 'tour_guide') {
            const gd = users.find((u) => u.roleKey === 'tour_guide');
            targetUserId = gd?.id || 'user-hassan-guide';
            targetName = item.title || gd?.name || 'المرشد السياحي';
          } else if (partnerRole === 'delegate') {
            const del = users.find((u) => u.roleKey === 'delegate');
            targetUserId = del?.id || 'user-youssef-delegate';
            targetName = item.title || del?.name || 'مندوب المبيعات';
          } else if (partnerRole === 'equipment_owner') {
            const eqOwner = users.find((u) => u.roleKey === 'equipment_owner');
            targetUserId = eqOwner?.id || 'user-tarek';
            targetName = item.title || eqOwner?.name || 'صاحب المعدة';
          }
        }

        const matchedWallet = findWalletForParty(
          wallets,
          targetUserId,
          profile?.id,
          targetName,
          partnerRole === 'driver'
            ? 'driver'
            : partnerRole === 'tour_guide'
              ? 'tour_guide'
              : partnerRole === 'delegate'
                ? 'delegate'
                : 'operator'
        );

        if (coordinatorCoveredRoles.has(partnerRole)) {
          continue;
        }

        usedRoles.add(partnerRole);
        payouts.push({
          id: `po-${booking.id}-${item.id}`,
          partnerKey: `${partnerRole}:${item.id}`,
          partnerRole,
          partyUserId: targetUserId,
          partyProfileId: profile?.id,
          partyName: targetName,
          walletId: matchedWallet?.id,
          amountEGP: scaledEGP,
          amountEUR: roundMoney(scaledEGP / rate),
          calculationNote: holdPartnersForFullPayment
            ? `${item.title} — معلق لحين التحصيل الكامل (سياسة العربون)`
            : `${item.title} (${Math.round(effectiveRatio * 100)}% محصل)`,
          status: holdPartnersForFullPayment ? 'pending_collection' : 'credited'
        });
      }
    }

    // 2. Fallback: Driver Transfer Fee if transfer is required & no transport item allocated
    if (!usedRoles.has('driver') && requiresTransfer) {
      const assignedRef =
        ('assignedDriverName' in booking ? booking.assignedDriverName : undefined) ||
        activity?.logistics?.assignedDriverOrVehicle;
      const linkedVeh = logisticsVehicles.find(
        (v) =>
          (assignedRef &&
            (v.id === assignedRef || v.name === assignedRef || v.driverName === assignedRef)) ||
          (activity?.location?.city && v.city === activity.location.city)
      );
      const driverUser = users.find(
        (u) =>
          u.id === ('assignedDriverId' in booking ? booking.assignedDriverId : undefined) ||
          (linkedVeh && u.name.includes(linkedVeh.driverName.split(' ')[0])) ||
          u.roleKey === 'driver'
      );
      const feeBaseEGP =
        activity?.logistics?.separateTransferFeeEGP ||
        (activity?.logistics?.separateTransferFeeEUR
          ? activity.logistics.separateTransferFeeEUR * rate
          : 0) ||
        linkedVeh?.pricePerTripEGP ||
        250;
      const availableBasePoolEGP = Math.max(0, paidNowEGP - platformFeeEGP);
      const scaledDriverEGP = holdPartnersForFullPayment
        ? 0
        : roundMoney(Math.min(availableBasePoolEGP * 0.25, feeBaseEGP * effectiveRatio));
      if (scaledDriverEGP > 0 || holdPartnersForFullPayment) {
        const driverWallet = findWalletForParty(
          wallets,
          driverUser?.id || 'user-karim-driver',
          linkedVeh?.partnerId,
          driverUser?.name || linkedVeh?.driverName,
          'driver'
        );
        payouts.push({
          id: `po-${booking.id}-driver-auto`,
          partnerKey: 'driver:auto',
          partnerRole: 'driver',
          partyUserId: driverUser?.id || 'user-karim-driver',
          partyProfileId: linkedVeh?.personCustody?.personProfileId || 'prof-user-karim-driver',
          partyName: driverUser?.name || linkedVeh?.driverName || 'كريم عبد العزيز (السائق)',
          walletId: driverWallet?.id,
          amountEGP: scaledDriverEGP,
          amountEUR: roundMoney(scaledDriverEGP / rate),
          calculationNote: holdPartnersForFullPayment
            ? 'بدل توصيل ونقل — معلق لحين التحصيل الكامل'
            : 'بدل توصيل ونقل سياحي تلقائي للحجز',
          status: holdPartnersForFullPayment ? 'pending_collection' : 'credited'
        });
      }
    }

    // 3. Fallback: External Equipment Owner Share (0 for owner-owned, tiered Adult/Child/Infant EGP/EUR for external)
    if (activity?.equipmentIds?.length) {
      const externalEquips = equipments.filter(
        (eq) =>
          activity.equipmentIds?.includes(eq.id) &&
          !allocatedEquipIds.has(eq.id) &&
          isExternalEquipmentForOwner(eq, ownerUserId)
      );
      for (const partnerEquip of externalEquips) {
        if (usedRoles.has('equipment_owner') && !partnerEquip.externalFeeTier) continue;
        const tieredNativeFee = computeExternalEquipmentFee({
          equipment: partnerEquip,
          activityOwnerId: ownerUserId,
          audience: isEgp ? 'egyptian' : 'foreigner',
          adultsCount: booking.adultsCount || 0,
          childrenCount: booking.childrenCount || 0,
          infantsCount: booking.infantsCount || 0,
          isPrivate: isPrivateBooking
        });
        const hasConfiguredTier = Boolean(
          partnerEquip.externalFeeTier &&
            (partnerEquip.externalFeeTier.adultEGP > 0 ||
              partnerEquip.externalFeeTier.childEGP > 0 ||
              partnerEquip.externalFeeTier.infantEGP > 0 ||
              partnerEquip.externalFeeTier.privateEGP ||
              partnerEquip.externalFeeTier.adultEUR > 0 ||
              partnerEquip.externalFeeTier.childEUR > 0 ||
              partnerEquip.externalFeeTier.infantEUR > 0 ||
              partnerEquip.externalFeeTier.privateEUR)
        );
        const rawShareEGP = hasConfiguredTier
          ? tieredNativeFee * (isEgp ? 1 : rate) * effectiveRatio
          : Math.max(0, paidNowEGP - platformFeeEGP) * 0.15;
        const eqShareEGP = holdPartnersForFullPayment ? 0 : roundMoney(rawShareEGP);
        if (!holdPartnersForFullPayment && eqShareEGP <= 0) continue;

        const targetEquipUserId =
          partnerEquip.personCustody?.claimedUserId || partnerEquip.ownerId;
        const equipUser = users.find((u) => u.id === targetEquipUserId);
        const eqOwnerName =
          equipUser?.name ||
          partnerEquip.partnerName ||
          partnerEquip.personCustody?.personName ||
          partnerEquip.ownerName ||
          'صاحب المعدة';
        const eqWallet = findWalletForParty(
          wallets,
          targetEquipUserId,
          partnerEquip.personCustody?.personProfileId || partnerEquip.partnerId,
          eqOwnerName,
          'operator'
        );
        payouts.push({
          id: `po-${booking.id}-equip-${partnerEquip.id}`,
          partnerKey: `equipment_owner:${partnerEquip.id}`,
          partnerRole: 'equipment_owner',
          partyUserId: targetEquipUserId,
          partyProfileId:
            partnerEquip.personCustody?.personProfileId ||
            partnerEquip.partnerId ||
            `prof-${targetEquipUserId}`,
          partyName: eqOwnerName,
          walletId: eqWallet?.id,
          amountEGP: eqShareEGP,
          amountEUR: roundMoney(eqShareEGP / rate),
          calculationNote: holdPartnersForFullPayment
            ? `رسوم معدة خارجية «${partnerEquip.name}» — معلق لحين التحصيل الكامل`
            : hasConfiguredTier
              ? `رسوم تشغيل المعدة الخارجية «${partnerEquip.name}» (بالغ/طفل/رضيع)`
              : `حصة تشغيل المعدة «${partnerEquip.name}» (15%)`,
          status: holdPartnersForFullPayment ? 'pending_collection' : 'credited'
        });
      }
    }

    // 4. Fallback: Sales Delegate Commission ONLY if booking came through a delegate
    if (!usedRoles.has('delegate') && isDelegateBooking) {
      const delUserId = 'delegateUserId' in booking ? booking.delegateUserId : undefined;
      const delName = 'delegateName' in booking ? booking.delegateName : undefined;
      const delUser = users.find((u) => u.id === delUserId || u.roleKey === 'delegate');
      const availablePool = Math.max(0, paidNowEGP - platformFeeEGP);
      const delShareEGP = holdPartnersForFullPayment ? 0 : roundMoney(availablePool * 0.1);
      if (delShareEGP > 0 || holdPartnersForFullPayment) {
        const delWallet = findWalletForParty(
          wallets,
          delUser?.id || delUserId || 'user-youssef-delegate',
          undefined,
          delUser?.name || delName,
          'delegate'
        );
        payouts.push({
          id: `po-${booking.id}-delegate-auto`,
          partnerKey: 'delegate:auto',
          partnerRole: 'delegate',
          partyUserId: delUser?.id || delUserId || 'user-youssef-delegate',
          partyProfileId: `prof-${delUser?.id || delUserId || 'user-youssef-delegate'}`,
          partyName: delUser?.name || delName || 'يوسف المنصور (مندوب مبيعات)',
          walletId: delWallet?.id,
          amountEGP: delShareEGP,
          amountEUR: roundMoney(delShareEGP / rate),
          calculationNote: holdPartnersForFullPayment
            ? 'عمولة المندوب (10%) — معلقة لحين التحصيل الكامل'
            : 'عمولة مبيعات وحجز المندوب (10%)',
          status: holdPartnersForFullPayment ? 'pending_collection' : 'credited'
        });
      }
    }

    // 5. Optional Supplier Costs on Selected Paid Add-ons
    if (booking.selectedPaidAddons?.length && activity?.inclusions?.paidAddons?.length) {
      for (const selAddon of booking.selectedPaidAddons) {
        const qty = Math.max(0, Number(selAddon.quantity) || 0);
        if (qty <= 0) continue;
        const catalogAddon = activity.inclusions.paidAddons.find(
          (a) => a.id === selAddon.id || (selAddon.addonId && a.addonId === selAddon.addonId)
        );
        const supplierProfId = selAddon.supplierProfileId || catalogAddon?.supplierProfileId;
        const supplierName = selAddon.supplierName || catalogAddon?.supplierName;
        if (!supplierProfId) continue;

        const unitCostNative = isEgp
          ? Number(selAddon.costEGP ?? catalogAddon?.costEGP ?? 0)
          : Number(selAddon.costEUR ?? catalogAddon?.costEUR ?? 0);
        if (unitCostNative <= 0) continue;

        const addonCostEGP = holdPartnersForFullPayment
          ? 0
          : roundMoney(unitCostNative * qty * (isEgp ? 1 : rate) * effectiveRatio);
        if (!holdPartnersForFullPayment && addonCostEGP <= 0) continue;

        const prof = personProfiles.find((p) => p.id === supplierProfId);
        const targetUid = prof?.linkedUserId;
        const wallet = findWalletForParty(wallets, targetUid, supplierProfId, supplierName, 'operator');
        payouts.push({
          id: `po-${booking.id}-addon-${selAddon.id}`,
          partnerKey: `addon_supplier:${selAddon.id}`,
          partnerRole: 'equipment_owner',
          partyUserId: targetUid,
          partyProfileId: supplierProfId,
          partyName: prof?.name || supplierName || selAddon.title,
          walletId: wallet?.id,
          amountEGP: addonCostEGP,
          amountEUR: roundMoney(addonCostEGP / rate),
          calculationNote: holdPartnersForFullPayment
            ? `تكلفة إضافة «${selAddon.title}» (${qty}×) — معلق لحين التحصيل الكامل`
            : `مستحق مورد الإضافة «${selAddon.title}» (${qty}×)`,
          status: holdPartnersForFullPayment ? 'pending_collection' : 'credited'
        });
      }
    }
  }

  // Clamp partner payouts so total payouts + platformFee never exceed paidNowEGP
  const nonPlatformPayouts = payouts.filter((p) => p.partnerRole !== 'platform');
  const partnerSumEGP = nonPlatformPayouts.reduce((s, p) => s + p.amountEGP, 0);
  const availableAfterPlatformEGP = Math.max(0, paidNowEGP - platformFeeEGP);
  if (partnerSumEGP > availableAfterPlatformEGP && partnerSumEGP > 0) {
    const scaleFactor = availableAfterPlatformEGP / partnerSumEGP;
    nonPlatformPayouts.forEach((p) => {
      p.amountEGP = roundMoney(p.amountEGP * scaleFactor);
      p.amountEUR = roundMoney(p.amountEGP / rate);
    });
  }

  const finalPartnerSumEGP = payouts
    .filter((p) => p.partnerRole !== 'platform')
    .reduce((s, p) => s + p.amountEGP, 0);

  // Allocate Direct Profit Margin for the page creator when the activity/trip owner is external
  let creatorMarginEGP = 0;
  const remainingPoolBeforeCreatorEGP = roundMoney(
    Math.max(0, paidNowEGP - platformFeeEGP - finalPartnerSumEGP)
  );
  const directMargin = activity?.supplierCustody?.creatorProfitMargin;
  const creatorUserId =
    activity?.supplierCustody?.addedByUserId || activity?.createdById;
  const creatorName =
    activity?.supplierCustody?.addedByUserName ||
    activity?.createdByName ||
    'منشئ النشاط (صاحب الصفحة)';

  if (
    paidNowEGP > 0 &&
    activity?.supplierCustody?.isExternalSupplier &&
    directMargin &&
    creatorUserId &&
    creatorUserId !== ownerUserId &&
    remainingPoolBeforeCreatorEGP > 0
  ) {
    const baseCollectAfterPlatformEGP = Math.max(0, paidNowEGP - platformFeeEGP);
    let rawMarginEGP = 0;
    if (directMargin.profitType === 'percentage') {
      const pct = Math.max(
        0,
        Math.min(
          100,
          isEgp
            ? Number(directMargin.profitValueEGP || 0)
            : Number(directMargin.profitValueEUR || directMargin.profitValueEGP || 0)
        )
      );
      rawMarginEGP = roundMoney(baseCollectAfterPlatformEGP * (pct / 100));
    } else {
      const unitNative = Math.max(
        0,
        isEgp ? Number(directMargin.profitValueEGP || 0) : Number(directMargin.profitValueEUR || 0)
      );
      const billableUnits = isPrivateBooking
        ? 1
        : Math.max(1, (booking.adultsCount || 0) + (booking.childrenCount || 0) * 0.6);
      rawMarginEGP = roundMoney(unitNative * billableUnits * (isEgp ? 1 : rate) * effectiveRatio);
    }

    creatorMarginEGP = holdPartnersForFullPayment
      ? 0
      : roundMoney(Math.min(remainingPoolBeforeCreatorEGP, rawMarginEGP));

    if (creatorMarginEGP > 0 || (holdPartnersForFullPayment && rawMarginEGP > 0)) {
      const creatorWallet = findWalletForParty(
        wallets,
        creatorUserId,
        `prof-${creatorUserId}`,
        creatorName,
        'activity_owner'
      );
      payouts.push({
        id: `po-${booking.id}-creator-margin`,
        partnerKey: 'creator_margin',
        partnerRole: 'creator_margin',
        partyUserId: creatorUserId,
        partyProfileId: `prof-${creatorUserId}`,
        partyName: creatorName,
        walletId: creatorWallet?.id,
        amountEGP: creatorMarginEGP,
        amountEUR: roundMoney(creatorMarginEGP / rate),
        calculationNote: holdPartnersForFullPayment
          ? 'هامش الربح المباشر لصاحب الصفحة — معلق لحين التحصيل الكامل'
          : directMargin.profitType === 'percentage'
            ? `هامش الربح المباشر لصاحب الصفحة (${isEgp ? directMargin.profitValueEGP : directMargin.profitValueEUR || directMargin.profitValueEGP}%)`
            : `هامش الربح المباشر الثابت لصاحب الصفحة (${isEgp ? `${directMargin.profitValueEGP} ج.م` : `€${directMargin.profitValueEUR}`})`,
        status: holdPartnersForFullPayment ? 'pending_collection' : 'credited'
      });
    }
  }

  const ownerNetEGP = roundMoney(Math.max(0, remainingPoolBeforeCreatorEGP - creatorMarginEGP));
  const ownerNetEUR = roundMoney(ownerNetEGP / rate);

  if (ownerNetEGP > 0) {
    const ownerWallet = findWalletForParty(
      wallets,
      ownerUserId,
      `prof-${ownerUserId}`,
      ownerName,
      'activity_owner'
    );
    payouts.push({
      id: `po-${booking.id}-owner`,
      partnerKey: 'activity_owner',
      partnerRole: 'activity_owner',
      partyUserId: ownerUserId,
      partyProfileId: `prof-${ownerUserId}`,
      partyName: ownerName,
      walletId: ownerWallet?.id,
      amountEGP: ownerNetEGP,
      amountEUR: ownerNetEUR,
      calculationNote: holdPartnersForFullPayment
        ? 'محصل العربون لصاحب النشاط (حصص الشركاء معلقة لحين التحصيل الكامل)'
        : creatorMarginEGP > 0
          ? 'صافي عائد المالك الفعلي للنشاط بعد خصم حصص الشركاء وهامش الربح المباشر'
          : 'صافي عائد مالك النشاط على السعر الأساسي بعد خصم حصص الشركاء',
      status: 'credited'
    });
  }

  const refundedEGP = isEgp
    ? booking.refundAmountEGP || 0
    : roundMoney((booking.refundAmountEUR || 0) * rate);
  const refundedEUR = isEgp
    ? roundMoney((booking.refundAmountEGP || 0) / rate)
    : booking.refundAmountEUR || 0;

  let status: BookingFinancialAllocation['status'] = 'pending_payment';
  if (isCancelledOrRejected && refundedEGP > 0) {
    status = paidNowEGP > 0 ? 'partially_refunded' : 'refunded';
  } else if (paidNowEGP > 0) {
    status = 'posted';
  }

  const entityName =
    'activityName' in booking ? booking.activityName : booking.tripTitle;
  const entityId =
    'activityId' in booking && booking.activityId
      ? booking.activityId
      : activity?.id || booking.id;
  const tripDate =
    'tripDate' in booking ? booking.tripDate : booking.departureDate;

  return {
    bookingId: booking.id,
    bookingCode: booking.bookingCode,
    bookingKind,
    entityId,
    entityName,
    tripDate,
    customerName: booking.customerName,
    currency,
    eurToEgpRate: rate,
    grossTotalEGP,
    grossTotalEUR,
    paidNowEGP,
    paidNowEUR,
    platformFeeEGP,
    platformFeeEUR,
    ownerUserId,
    ownerName,
    ownerNetEGP,
    ownerNetEUR,
    payouts,
    status,
    refundedEGP,
    refundedEUR,
    updatedAt: new Date().toISOString()
  };
}

