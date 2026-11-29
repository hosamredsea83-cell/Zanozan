import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  Calendar,
  CheckCircle2,
  FolderTree,
  Users
} from 'lucide-react';
import type { Activity } from '../../types/activity';
import type { AppUser } from '../../types/auth';
import type { EquipmentItem } from '../../types/equipment';
import type { PersonProfile } from '../../types/personProfile';
import type { TripRecord } from '../../types/trip';
import type {
  TripCostRecordItemLine,
  TripFinancialRecord,
  TripRecordCurrencyTotals
} from '../../types/tripCostRecord';
import type { BookingRequest } from '../trips/BookingQueueModal';
import type { TripBooking } from '../bookings/BookingsManagerView';
import { activityBelongsToOwner } from '../../db/localActivitiesDb';
import { tripBelongsToOwner } from '../../db/localTripsDb';
import {
  type ActivityCostProfile,
  type CostEntityType,
  COST_CATEGORY_META,
  createEmptyCurrencyTotals,
  doesCostProfileMatchEntity,
  formatCostProfileDateRange,
  formatMultiCurrencyTotals,
  getCostProfileEffectiveDate,
  getCostProfileLinkedEntities,
  getCostProfilesForEntity
} from '../../types/operationalCost';
import {
  OperationalCostTableCard,
  type OperationalCostPaxCounts,
  computeOperationalCostSummary
} from './OperationalCostTableCard';

interface OperationalCostsSummaryViewProps {
  currentUser: AppUser;
  activities: Activity[];
  trips: TripRecord[];
  costProfiles: ActivityCostProfile[];
  activityBookings?: BookingRequest[];
  tripBookings?: TripBooking[];
  personProfiles?: PersonProfile[];
  equipments?: EquipmentItem[];
  onOpenOperationalCostsForEntity?: (entityType: CostEntityType, entityId: string) => void;
  onApproveRecordAndNavigate?: (record: TripFinancialRecord) => void;
}

interface ProductItem {
  id: string;
  entityType: CostEntityType;
  name: string;
  city: string;
  categoryLabel: string;
}

function resolveCategoryLabel(item: Activity): string {
  const path = (item.categoryPath || []).map((s) => s.trim()).filter(Boolean);
  if (path.length > 0) return path.join(' / ');
  if (item.primaryCategory) return item.primaryCategory;
  return 'عام / بدون فئة محددة';
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function subtractCurrencyTotals(
  revenue: TripRecordCurrencyTotals,
  cost: TripRecordCurrencyTotals
): TripRecordCurrencyTotals {
  return {
    EGP: Math.round(((revenue.EGP || 0) - (cost.EGP || 0)) * 100) / 100,
    USD: Math.round(((revenue.USD || 0) - (cost.USD || 0)) * 100) / 100,
    EUR: Math.round(((revenue.EUR || 0) - (cost.EUR || 0)) * 100) / 100
  };
}

export const OperationalCostsSummaryView: React.FC<OperationalCostsSummaryViewProps> = ({
  currentUser,
  activities,
  trips,
  costProfiles,
  activityBookings = [],
  tripBookings = [],
  personProfiles = [],
  equipments = [],
  onOpenOperationalCostsForEntity,
  onApproveRecordAndNavigate
}) => {
  const productCandidates = useMemo<ProductItem[]>(() => {
    const ownedActivities = activities.filter((a) => activityBelongsToOwner(a, currentUser));
    const ownedTrips = trips.filter((t) => tripBelongsToOwner(t, currentUser));
    return [
      ...ownedActivities.map((a) => ({
        id: a.id,
        entityType: 'activity' as CostEntityType,
        name: a.name || 'نشاط بدون اسم',
        city: a.location?.city || '—',
        categoryLabel: resolveCategoryLabel(a)
      })),
      ...ownedTrips.map((t) => ({
        id: t.id,
        entityType: 'trip' as CostEntityType,
        name: t.name || 'رحلة بدون اسم',
        city: t.location?.city || '—',
        categoryLabel: resolveCategoryLabel(t)
      }))
    ];
  }, [activities, trips, currentUser]);

  const ownerProfiles = useMemo(() => {
    const ownedKeySet = new Set(productCandidates.map((p) => `${p.entityType}:${p.id}`));
    return costProfiles
      .filter((p) => {
        if (p.ownerId !== currentUser.id) return false;
        if (ownedKeySet.size === 0) return true;
        return getCostProfileLinkedEntities(p).some((ref) =>
          ownedKeySet.has(`${ref.entityType}:${ref.entityId}`)
        );
      })
      .sort((a, b) => {
        const dA = getCostProfileEffectiveDate(a);
        const dB = getCostProfileEffectiveDate(b);
        if (dA !== dB) return dB.localeCompare(dA);
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });
  }, [costProfiles, productCandidates, currentUser.id]);

  const [entityKindFilter, setEntityKindFilter] = useState<'all' | CostEntityType>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('__all__');
  const [selectedProductKey, setSelectedProductKey] = useState<string>(() => {
    if (ownerProfiles.length > 0) {
      const refs = getCostProfileLinkedEntities(ownerProfiles[0]);
      if (refs[0]) return `${refs[0].entityType}:${refs[0].entityId}`;
    }
    if (productCandidates.length > 0) {
      return `${productCandidates[0].entityType}:${productCandidates[0].id}`;
    }
    return '';
  });
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [recordDate, setRecordDate] = useState<string>(getTodayIso);
  const [paxCounts, setPaxCounts] = useState<OperationalCostPaxCounts>({
    egAdult: 10,
    egChild: 0,
    egInfant: 0,
    fgAdult: 10,
    fgChild: 0,
    fgInfant: 0
  });
  const [bookingSyncNote, setBookingSyncNote] = useState<string>('');

  const kindFilteredCandidates = useMemo(
    () =>
      productCandidates.filter((c) =>
        entityKindFilter === 'all' ? true : c.entityType === entityKindFilter
      ),
    [productCandidates, entityKindFilter]
  );

  const categoryOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of kindFilteredCandidates) {
      map.set(c.categoryLabel, (map.get(c.categoryLabel) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => a.label.localeCompare(b.label, 'ar'));
  }, [kindFilteredCandidates]);

  useEffect(() => {
    if (
      selectedCategory !== '__all__' &&
      !categoryOptions.some((o) => o.label === selectedCategory)
    ) {
      setSelectedCategory('__all__');
    }
  }, [categoryOptions, selectedCategory]);

  const filteredCandidates = useMemo(
    () =>
      kindFilteredCandidates.filter((c) =>
        selectedCategory === '__all__' ? true : c.categoryLabel === selectedCategory
      ),
    [kindFilteredCandidates, selectedCategory]
  );

  useEffect(() => {
    if (filteredCandidates.length === 0) return;
    if (
      !filteredCandidates.some((c) => `${c.entityType}:${c.id}` === selectedProductKey)
    ) {
      setSelectedProductKey(`${filteredCandidates[0].entityType}:${filteredCandidates[0].id}`);
    }
  }, [filteredCandidates, selectedProductKey]);

  const selectedProduct = useMemo(() => {
    if (!selectedProductKey) return filteredCandidates[0] || null;
    const [type, id] = selectedProductKey.split(':');
    return (
      productCandidates.find((p) => p.entityType === type && p.id === id) ||
      filteredCandidates[0] ||
      null
    );
  }, [productCandidates, filteredCandidates, selectedProductKey]);

  const matchedProfiles = useMemo(() => {
    if (!selectedProduct) return [];
    return getCostProfilesForEntity(
      ownerProfiles,
      selectedProduct.id,
      selectedProduct.entityType
    );
  }, [ownerProfiles, selectedProduct]);

  const activeProfile = useMemo(() => {
    if (matchedProfiles.length === 0) return null;
    return (
      matchedProfiles.find((p) => p.id === selectedProfileId) || matchedProfiles[0]
    );
  }, [matchedProfiles, selectedProfileId]);

  // Default recordDate to the selected operational profile's effective date when available
  useEffect(() => {
    if (!activeProfile) return;
    const profDate = getCostProfileEffectiveDate(activeProfile);
    if (profDate) {
      setRecordDate(profDate);
    }
  }, [activeProfile?.id]);

  // Compute bookings stats (pax + revenues) matching selectedProduct and recordDate / profile range
  const matchedBookingsSnapshot = useMemo(() => {
    const paxFromBookings: OperationalCostPaxCounts = {
      egAdult: 0,
      egChild: 0,
      egInfant: 0,
      fgAdult: 0,
      fgChild: 0,
      fgInfant: 0
    };
    const revenueByCurrency = createEmptyCurrencyTotals();
    let matchedCount = 0;

    if (!selectedProduct) {
      return { paxFromBookings, revenueByCurrency, matchedCount };
    }

    const excludedStatuses = new Set(['cancelled', 'rejected', 'auto_cancelled']);
    const targetDate = recordDate.trim().slice(0, 10);
    const profStart = activeProfile ? getCostProfileEffectiveDate(activeProfile) : '';
    const profEnd = activeProfile?.effectiveEndDate?.trim().slice(0, 10) || '';

    const isDateMatch = (bookingDateRaw: string) => {
      const clean = bookingDateRaw?.trim().slice(0, 10) || '';
      if (!clean) return true;
      if (targetDate) {
        if (clean === targetDate) return true;
        if (profStart && profEnd && targetDate >= profStart && targetDate <= profEnd) {
          return clean >= profStart && clean <= profEnd;
        }
        return false;
      }
      if (profStart && profEnd) return clean >= profStart && clean <= profEnd;
      if (profStart) return clean >= profStart;
      return true;
    };

    if (selectedProduct.entityType === 'activity') {
      for (const b of activityBookings) {
        if (excludedStatuses.has(b.status)) continue;
        if (b.activityId !== selectedProduct.id && b.activityName !== selectedProduct.name) {
          continue;
        }
        if (!isDateMatch(b.tripDate)) continue;
        matchedCount += 1;
        if (b.customerType === 'foreigner') {
          paxFromBookings.fgAdult += Math.max(0, b.adultsCount || 0);
          paxFromBookings.fgChild += Math.max(0, b.childrenCount || 0);
          paxFromBookings.fgInfant += Math.max(0, b.infantsCount || 0);
          revenueByCurrency.EUR += Math.max(0, b.totalPriceEUR || 0);
        } else {
          paxFromBookings.egAdult += Math.max(0, b.adultsCount || 0);
          paxFromBookings.egChild += Math.max(0, b.childrenCount || 0);
          paxFromBookings.egInfant += Math.max(0, b.infantsCount || 0);
          revenueByCurrency.EGP += Math.max(0, b.totalPriceEGP || 0);
        }
      }
    } else {
      for (const b of tripBookings) {
        if (excludedStatuses.has(b.status)) continue;
        if (b.activityId !== selectedProduct.id && b.tripTitle !== selectedProduct.name) {
          continue;
        }
        if (!isDateMatch(b.departureDate)) continue;
        matchedCount += 1;
        if (b.customerType === 'foreigner') {
          paxFromBookings.fgAdult += Math.max(0, b.adultsCount || 0);
          paxFromBookings.fgChild += Math.max(0, b.childrenCount || 0);
          paxFromBookings.fgInfant += Math.max(0, b.infantsCount || 0);
          revenueByCurrency.EUR += Math.max(0, b.totalPriceEUR || 0);
        } else {
          paxFromBookings.egAdult += Math.max(0, b.adultsCount || 0);
          paxFromBookings.egChild += Math.max(0, b.childrenCount || 0);
          paxFromBookings.egInfant += Math.max(0, b.infantsCount || 0);
          revenueByCurrency.EGP += Math.max(0, b.totalPriceEGP || 0);
        }
      }
    }

    return {
      paxFromBookings,
      revenueByCurrency: {
        EGP: Math.round(revenueByCurrency.EGP * 100) / 100,
        USD: Math.round(revenueByCurrency.USD * 100) / 100,
        EUR: Math.round(revenueByCurrency.EUR * 100) / 100
      },
      matchedCount
    };
  }, [selectedProduct, activeProfile, recordDate, activityBookings, tripBookings]);

  const handlePullActualBookingCounts = () => {
    if (!selectedProduct) return;
    setPaxCounts(matchedBookingsSnapshot.paxFromBookings);
    setBookingSyncNote(
      matchedBookingsSnapshot.matchedCount > 0
        ? `تم جلب أعداد ${matchedBookingsSnapshot.matchedCount} حجز فعلي بتاريخ ${recordDate || 'النطاق المحدد'}`
        : `لا توجد حجوزات فعلية مسجلة لـ «${selectedProduct.name}» بتاريخ ${recordDate || 'هذا النطاق'}.`
    );
    window.setTimeout(() => setBookingSyncNote(''), 4000);
  };

  // Compute live cost/revenue/difference preview for the Approve button
  const computedPreview = useMemo(() => {
    if (!activeProfile) return null;
    const summary = computeOperationalCostSummary(activeProfile, paxCounts);
    const revenue = matchedBookingsSnapshot.revenueByCurrency;
    const difference = subtractCurrencyTotals(revenue, summary.overallGrandTotal);
    return {
      summary,
      revenue,
      difference
    };
  }, [activeProfile, paxCounts, matchedBookingsSnapshot.revenueByCurrency]);

  const handleApproveAndNavigate = () => {
    if (!selectedProduct || !activeProfile || !computedPreview || !onApproveRecordAndNavigate) {
      return;
    }

    const cleanDate = recordDate.trim().slice(0, 10) || getTodayIso();
    const nowIso = new Date().toISOString();

    const recordItems: TripCostRecordItemLine[] = computedPreview.summary.itemLines.map(
      ({ item, totalsByCurrency }) => {
        let resolvedProfileId = item.assignedProfileId;
        let resolvedProfileName = item.assignedProfileName;
        let resolvedProfilePhone: string | undefined;

        if (!resolvedProfileId && item.externalEquipmentId) {
          const eq = equipments.find((e) => e.id === item.externalEquipmentId);
          if (eq?.personCustody?.personProfileId) {
            resolvedProfileId = eq.personCustody.personProfileId;
            resolvedProfileName = eq.personCustody.personName;
          } else if (eq?.partnerId) {
            const matchedPartnerProf = personProfiles.find(
              (p) => p.id === eq.partnerId || p.linkedUserId === eq.partnerId
            );
            if (matchedPartnerProf) {
              resolvedProfileId = matchedPartnerProf.id;
              resolvedProfileName = matchedPartnerProf.name;
              resolvedProfilePhone = matchedPartnerProf.phone;
            }
          }
        }

        if (resolvedProfileId) {
          const prof = personProfiles.find((p) => p.id === resolvedProfileId);
          if (prof) {
            resolvedProfileName = resolvedProfileName || prof.name;
            resolvedProfilePhone = prof.phone;
          }
        } else if (item.scope === 'internal') {
          const ownerProf = personProfiles.find((p) => p.linkedUserId === currentUser.id);
          if (ownerProf) {
            resolvedProfileId = ownerProf.id;
            resolvedProfileName = ownerProf.name;
            resolvedProfilePhone = ownerProf.phone;
          } else {
            resolvedProfileName = `${currentUser.name} (صاحب النشاط)`;
            resolvedProfilePhone = currentUser.phone;
          }
        }

        return {
          itemId: item.id,
          title: item.title?.trim() || item.catalogRefName || COST_CATEGORY_META[item.category].label,
          scope: item.scope,
          pricingBasis: item.calculationMethod === 'fixed_per_run' ? 'fixed_trip' : 'per_person',
          categoryLabel: item.catalogRefName || COST_CATEGORY_META[item.category].label,
          assignedProfileId: resolvedProfileId,
          assignedProfileName: resolvedProfileName,
          assignedProfilePhone: resolvedProfilePhone,
          totalsByCurrency
        };
      }
    );

    const record: TripFinancialRecord = {
      id: `${selectedProduct.entityType}:${selectedProduct.id}:${cleanDate}`,
      entityType: selectedProduct.entityType,
      entityId: selectedProduct.id,
      entityName: selectedProduct.name,
      entityCity: selectedProduct.city,
      recordDate: cleanDate,
      effectiveEndDate: activeProfile.effectiveEndDate,
      profileId: activeProfile.id,
      profileName: activeProfile.profileName,
      paxCounts: { ...paxCounts },
      items: recordItems,
      internalCostsByCurrency: computedPreview.summary.internalSummary.grandTotals,
      externalCostsByCurrency: computedPreview.summary.externalSummary.grandTotals,
      totalCostsByCurrency: computedPreview.summary.overallGrandTotal,
      revenueByCurrency: computedPreview.revenue,
      differenceByCurrency: computedPreview.difference,
      profitByCurrency: computedPreview.difference,
      matchedBookingsCount: matchedBookingsSnapshot.matchedCount,
      status: 'approved',
      costTransferredToOwners: false,
      approvedByUserId: currentUser.id,
      approvedByUserName: currentUser.name,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    onApproveRecordAndNavigate(record);
  };

  const totalEnteredPax =
    paxCounts.egAdult +
    paxCounts.egChild +
    paxCounts.egInfant +
    paxCounts.fgAdult +
    paxCounts.fgChild +
    paxCounts.fgInfant;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2.5">
            <Calculator className="w-5 h-5 text-emerald-400" />
            <span>حساب مجمل التكاليف بعد الرحلة / النشاط</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            اختر النشاط أو الرحلة وتاريخ التشغيل، ثم راجع مجمل التكاليف واعتمده للانتقال مباشرة إلى سجل الرحلة وحساب الأرباح.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeProfile && (
            <div className="flex items-center gap-2 text-xs font-mono bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-amber-300 font-bold">
                {formatCostProfileDateRange(activeProfile)}
              </span>
            </div>
          )}

          {selectedProduct && activeProfile && onApproveRecordAndNavigate && (
            <button
              type="button"
              onClick={handleApproveAndNavigate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-lg shadow-emerald-950/50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>اعتماد والانتقال للسجل</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Product, Category & Date Selector */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <FolderTree className="w-4 h-4 text-cyan-400" />
            <span>اختيار الفئة والنشاط / الرحلة وتاريخ الاعتماد</span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg text-xs">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'activity', label: 'الأنشطة' },
                { id: 'trip', label: 'الرحلات' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEntityKindFilter(tab.id)}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  entityKindFilter === tab.id
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4 space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 block">
              فئة النشاط / الرحلة
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="__all__">
                جميع الفئات ({kindFilteredCandidates.length})
              </option>
              {categoryOptions.map((opt) => (
                <option key={opt.label} value={opt.label}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5 space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 block">
              النشاط / الرحلة المسجلة ({filteredCandidates.length})
            </label>
            <select
              value={
                selectedProduct
                  ? `${selectedProduct.entityType}:${selectedProduct.id}`
                  : ''
              }
              onChange={(e) => {
                setSelectedProductKey(e.target.value);
                setSelectedProfileId('');
              }}
              className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              {filteredCandidates.length === 0 ? (
                <option value="">لا توجد أنشطة أو رحلات مسجلة</option>
              ) : (
                filteredCandidates.map((cand) => {
                  const count = ownerProfiles.filter((p) =>
                    doesCostProfileMatchEntity(p, cand.id, cand.entityType)
                  ).length;
                  return (
                    <option
                      key={`${cand.entityType}:${cand.id}`}
                      value={`${cand.entityType}:${cand.id}`}
                    >
                      {cand.entityType === 'trip' ? 'رحلة' : 'نشاط'}: {cand.name} ·{' '}
                      {cand.city}
                      {count > 0 ? ` (${count} ملف تشغيل)` : ''}
                    </option>
                  );
                })
              )}
            </select>
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 block">
              تاريخ السجل / التنفيذ
            </label>
            <input
              type="date"
              value={recordDate}
              onChange={(e) => setRecordDate(e.target.value)}
              className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </section>

      {/* Operational Cost Table Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <OperationalCostTableCard
          costProfiles={matchedProfiles}
          currentEntityId={selectedProduct?.id}
          currentEntityType={selectedProduct?.entityType}
          entityNoun={selectedProduct?.name || 'النشاط / الرحلة'}
          isNewEntity={false}
          selectedProfileId={selectedProfileId}
          onSelectProfileId={setSelectedProfileId}
          paxCounts={paxCounts}
          onChangePaxCounts={setPaxCounts}
          extraPaxAction={
            selectedProduct ? (
              <div className="flex flex-wrap items-center gap-2">
                {bookingSyncNote && (
                  <span className="text-[11px] text-emerald-300 font-semibold">
                    {bookingSyncNote}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handlePullActualBookingCounts}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold transition-colors cursor-pointer"
                >
                  <Users className="w-3 h-3" />
                  <span>جلب أعداد الحجوزات الفعلية ({matchedBookingsSnapshot.matchedCount})</span>
                </button>
              </div>
            ) : undefined
          }
          onOpenOperationalCosts={
            selectedProduct && onOpenOperationalCostsForEntity
              ? () =>
                  onOpenOperationalCostsForEntity(
                    selectedProduct.entityType,
                    selectedProduct.id
                  )
              : undefined
          }
        />
      </div>

      {/* Bottom Approval Summary Strip */}
      {selectedProduct && activeProfile && computedPreview && onApproveRecordAndNavigate && (
        <section className="bg-slate-900 border border-emerald-500/35 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>ملخص اعتماد سجل «{selectedProduct.name}» بتاريخ</span>
              <span className="font-mono text-amber-300">{recordDate}</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
              <span>
                إجمالي الأفراد:{' '}
                <strong className="font-mono text-white">{totalEnteredPax}</strong>
                {' '}
                (بالغ {paxCounts.egAdult + paxCounts.fgAdult} · طفل{' '}
                {paxCounts.egChild + paxCounts.fgChild} · رضيع{' '}
                {paxCounts.egInfant + paxCounts.fgInfant})
              </span>
              <span>
                التكلفة المحسوبة:{' '}
                <strong className="font-mono text-amber-300">
                  {formatMultiCurrencyTotals(computedPreview.summary.overallGrandTotal, '0')}
                </strong>
              </span>
              <span>
                إيراد الحجوزات ({matchedBookingsSnapshot.matchedCount} حجز):{' '}
                <strong className="font-mono text-cyan-300">
                  {formatMultiCurrencyTotals(computedPreview.revenue, '0')}
                </strong>
              </span>
              <span>
                الفرق / الأرباح:{' '}
                <strong className="font-mono text-emerald-300">
                  {formatMultiCurrencyTotals(computedPreview.difference, '0')}
                </strong>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleApproveAndNavigate}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-lg shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>اعتماد وحفظ السجل والانتقال حسب التاريخ</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </section>
      )}
    </div>
  );
};
