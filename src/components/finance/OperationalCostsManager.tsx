import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  Coins,
  Edit3,
  FolderTree,
  Fuel,
  Link2,
  Plus,
  Search,
  Trash2,
  Truck,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import type { Activity } from '../../types/activity';
import type { AppUser } from '../../types/auth';
import type { EquipmentItem } from '../../types/equipment';
import type { BookingFinancialAllocation } from '../../types/finance';
import {
  PERSON_ROLE_LABELS,
  type PersonProfile
} from '../../types/personProfile';
import type { TripRecord } from '../../types/trip';
import type { PlatformPricingSettings } from '../pricing/PricingToolManager';
import type { BookingRequest } from '../trips/BookingQueueModal';
import type { TripBooking } from '../bookings/BookingsManagerView';
import { activityBelongsToOwner } from '../../db/localActivitiesDb';
import { tripBelongsToOwner } from '../../db/localTripsDb';
import type { CostCatalogRefItem } from '../../types/masterReference';
import { getTodayIsoDate } from '../../utils/bookingPricing';
import { SharedCostCalculationBlock } from '../shared';
import {
  type ActivityCostProfile,
  type CostCalculationMethod,
  type CostCategory,
  type CostEntityType,
  type CostProfileEntityRef,
  type CostScope,
  type CurrencyTotals,
  type DepositSettlementMode,
  type OperationalCostLineItem,
  COST_CATEGORY_META,
  addCurrencyAmount,
  computeLineItemCostEGP,
  createEmptyCurrencyTotals,
  createEmptyPerPersonBreakdown,
  doesCostProfileMatchEntity,
  formatCostProfileDateRange,
  formatCurrencyAmount,
  formatMultiCurrencyTotals,
  getCostProfileEffectiveDate,
  getCostProfileLinkedEntities,
  getCostProfilesForEntity,
  getPerPersonConfiguredRatesSummary,
  mergeCurrencyTotals
} from '../../types/operationalCost';

interface ProductCandidate {
  id: string;
  entityType: CostEntityType;
  name: string;
  city: string;
  categoryPath: string[];
  categoryLabel: string;
  minPax: number;
  maxPax: number;
  raw: Activity;
}

interface OperationalCostsManagerProps {
  currentUser: AppUser;
  activities: Activity[];
  trips: TripRecord[];
  equipments?: EquipmentItem[];
  costCatalogRef?: CostCatalogRefItem[];
  costProfiles: ActivityCostProfile[];
  platformPricingSettings?: PlatformPricingSettings;
  onSaveCostProfile: (
    draft: Omit<ActivityCostProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'auditTrail'> & {
      id?: string;
    }
  ) => ActivityCostProfile;
  onDeleteCostProfile: (profileId: string) => void;
  onDeleteMultipleCostProfiles: (profileIds: string[]) => void;
  personProfiles?: PersonProfile[];
  activityBookings?: BookingRequest[];
  tripBookings?: TripBooking[];
  allocations?: BookingFinancialAllocation[];
  onSyncCostItemsToLedger?: (input: {
    entityId: string;
    entityName: string;
    computedItems: Array<{ item: OperationalCostLineItem; impactEGP: number }>;
  }) => Promise<number>;
  initialProductKey?: string | null;
  onConsumeInitialProductKey?: () => void;
}

const INTERNAL_CATEGORIES: CostCategory[] = ['crew', 'fuel', 'other'];
const EXTERNAL_CATEGORIES: CostCategory[] = ['reps', 'transport', 'external_crew'];

const EXTERNAL_CATEGORY_PARTNER_LABELS: Record<'reps' | 'transport' | 'external_crew', string> = {
  reps: 'مندوب مبيعات / وسيط',
  transport: 'سائق / وسيلة نقل خارجية',
  external_crew: 'صاحب معدة / باجي / طاقم متعاقد'
};

function resolveProductCategoryLabel(act: Activity): string {
  const path = (act.categoryPath || []).map((s) => s.trim()).filter(Boolean);
  if (path.length > 0) return path.join(' / ');
  if (act.primaryCategory) return act.primaryCategory;
  return 'عام / بدون فئة محددة';
}

function buildQuickItem(
  scope: CostScope,
  category: CostCategory,
  method: CostCalculationMethod = 'fixed_per_run',
  refItem?: CostCatalogRefItem
): OperationalCostLineItem {
  const meta = COST_CATEGORY_META[category];
  return {
    id: `oci-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 5)}`,
    scope,
    category: refItem ? refItem.baseCategory : category,
    catalogRefId: refItem?.id,
    catalogRefName: refItem?.name,
    title: refItem?.name || '',
    calculationMethod: method,
    currency: 'EGP',
    unitAmount: 0,
    quantity: 1,
    unitLabel: method === 'per_person' ? 'فرد' : meta.defaultUnitLabel,
    perPersonBreakdown:
      method === 'per_person' ? createEmptyPerPersonBreakdown('EUR', 'EGP') : undefined,
    notes: ''
  };
}

function summarizeFixedTripTotals(list: OperationalCostLineItem[]): CurrencyTotals {
  const totals = createEmptyCurrencyTotals();
  for (const item of list) {
    if (item.calculationMethod !== 'fixed_per_run') continue;
    const amt = Math.max(0, item.unitAmount || 0);
    if (amt > 0) {
      addCurrencyAmount(totals, item.currency, amt);
    }
  }
  return totals;
}

export const OperationalCostsManager: React.FC<OperationalCostsManagerProps> = ({
  currentUser,
  activities,
  trips,
  equipments = [],
  costCatalogRef = [],
  costProfiles,
  onSaveCostProfile,
  onDeleteCostProfile,
  onDeleteMultipleCostProfiles,
  personProfiles = [],
  onSyncCostItemsToLedger,
  initialProductKey,
  onConsumeInitialProductKey
}) => {
  // 1. STRICTLY subscriber-owned activities & trips registered in the system
  const productCandidates = useMemo<ProductCandidate[]>(() => {
    const ownedActivities = activities.filter((a) => activityBelongsToOwner(a, currentUser));
    const ownedTrips = trips.filter((t) => tripBelongsToOwner(t, currentUser));

    return [
      ...ownedActivities.map((a) => ({
        id: a.id,
        entityType: 'activity' as CostEntityType,
        name: a.name || 'نشاط بدون اسم',
        city: a.location?.city || '—',
        categoryPath: a.categoryPath || [],
        categoryLabel: resolveProductCategoryLabel(a),
        minPax: Math.max(1, a.minPax || 1),
        maxPax: Math.max(1, a.maxPax || 10),
        raw: a
      })),
      ...ownedTrips.map((t) => ({
        id: t.id,
        entityType: 'trip' as CostEntityType,
        name: t.name || 'رحلة بدون اسم',
        city: t.location?.city || '—',
        categoryPath: t.categoryPath || [],
        categoryLabel: resolveProductCategoryLabel(t),
        minPax: Math.max(1, t.minPax || 1),
        maxPax: Math.max(1, t.maxPax || 10),
        raw: t
      }))
    ];
  }, [activities, trips, currentUser]);

  // Step 1: Filter by record kind ('all' | 'activity' | 'trip') + Activity/Trip Category
  const [entityKindFilter, setEntityKindFilter] = useState<'all' | CostEntityType>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('__all__');
  const [productNameSearch, setProductNameSearch] = useState<string>('');

  const kindFilteredCandidates = useMemo(() => {
    return productCandidates.filter((c) =>
      entityKindFilter === 'all' ? true : c.entityType === entityKindFilter
    );
  }, [productCandidates, entityKindFilter]);

  const categoryOptions = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    for (const c of kindFilteredCandidates) {
      const prev = map.get(c.categoryLabel) || { label: c.categoryLabel, count: 0 };
      prev.count += 1;
      map.set(c.categoryLabel, prev);
    }
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, 'ar'));
  }, [kindFilteredCandidates]);

  useEffect(() => {
    if (
      selectedCategory !== '__all__' &&
      !categoryOptions.some((opt) => opt.label === selectedCategory)
    ) {
      setSelectedCategory('__all__');
    }
  }, [categoryOptions, selectedCategory]);

  const categoryFilteredCandidates = useMemo(() => {
    const q = productNameSearch.trim().toLowerCase();
    return kindFilteredCandidates.filter((c) => {
      if (selectedCategory !== '__all__' && c.categoryLabel !== selectedCategory) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [kindFilteredCandidates, selectedCategory, productNameSearch]);

  const [editingProfileId, setEditingProfileId] = useState<string | undefined>(undefined);
  const [selectedProductKey, setSelectedProductKey] = useState<string>(() => {
    if (costProfiles.length > 0) {
      const linked = getCostProfileLinkedEntities(costProfiles[0]);
      for (const ref of linked) {
        const match = productCandidates.find(
          (c) => c.entityType === ref.entityType && c.id === ref.entityId
        );
        if (match) return `${match.entityType}:${match.id}`;
      }
    }
    if (productCandidates.length > 0) {
      return `${productCandidates[0].entityType}:${productCandidates[0].id}`;
    }
    return '';
  });

  // Pre-Trip Cost Profile Editor State (Date + Multi-Entity Links + Items)
  const [profileName, setProfileName] = useState<string>('');
  const [effectiveDate, setEffectiveDate] = useState<string>(() => getTodayIsoDate());
  const [effectiveEndDate, setEffectiveEndDate] = useState<string>('');
  const [linkedEntities, setLinkedEntities] = useState<CostProfileEntityRef[]>([]);
  const [extraEntityToLink, setExtraEntityToLink] = useState<string>('');
  const [depositSettlementMode, setDepositSettlementMode] =
    useState<DepositSettlementMode>('proportional');
  const [items, setItems] = useState<OperationalCostLineItem[]>([]);
  const [profileNotes, setProfileNotes] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');

  // Saved profiles registry filter & bulk delete
  const [registrySearch, setRegistrySearch] = useState('');
  const [registryTypeFilter, setRegistryTypeFilter] = useState<'all' | CostEntityType>('all');
  const [selectedProfileIds, setSelectedProfileIds] = useState<string[]>([]);

  const loadProfileIntoEditor = (prof: ActivityCostProfile) => {
    const rawLinked = getCostProfileLinkedEntities(prof);
    const hydratedLinked = rawLinked.map((ref) => {
      const liveCand = productCandidates.find(
        (c) => c.entityType === ref.entityType && c.id === ref.entityId
      );
      return liveCand ? { ...ref, entityName: liveCand.name } : ref;
    });
    setEditingProfileId(prof.id);
    setProfileName(prof.profileName || '');
    setEffectiveDate(getCostProfileEffectiveDate(prof) || getTodayIsoDate());
    setEffectiveEndDate(prof.effectiveEndDate || '');
    setLinkedEntities(hydratedLinked);
    setExtraEntityToLink('');
    setDepositSettlementMode(prof.depositSettlementMode || 'proportional');
    setItems(prof.items || []);
    setProfileNotes(prof.notes || '');
  };

  const startNewProfileForProduct = (prod: ProductCandidate | null) => {
    setEditingProfileId(undefined);
    setProfileName('');
    setEffectiveDate(getTodayIsoDate());
    setEffectiveEndDate('');
    setLinkedEntities(
      prod
        ? [{ entityId: prod.id, entityType: prod.entityType, entityName: prod.name }]
        : []
    );
    setExtraEntityToLink('');
    setDepositSettlementMode('proportional');
    setItems([]);
    setProfileNotes('');
  };

  const didInitEditorRef = useRef<string>('');

  useEffect(() => {
    if (!initialProductKey) return;
    const matched = productCandidates.find(
      (c) => `${c.entityType}:${c.id}` === initialProductKey
    );
    if (matched) {
      setEntityKindFilter('all');
      setSelectedCategory('__all__');
      setProductNameSearch('');
      setSelectedProductKey(initialProductKey);
      const profilesForProd = getCostProfilesForEntity(
        costProfiles,
        matched.id,
        matched.entityType
      );
      if (profilesForProd.length > 0) {
        loadProfileIntoEditor(profilesForProd[0]);
      } else {
        startNewProfileForProduct(matched);
      }
      didInitEditorRef.current = `${currentUser.id}:${initialProductKey}`;
      onConsumeInitialProductKey?.();
    }
  }, [initialProductKey, productCandidates, costProfiles, currentUser.id, onConsumeInitialProductKey]);

  useEffect(() => {
    if (categoryFilteredCandidates.length === 0) return;
    const existsInFiltered = categoryFilteredCandidates.some(
      (c) => `${c.entityType}:${c.id}` === selectedProductKey
    );
    if (!existsInFiltered) {
      const first = categoryFilteredCandidates[0];
      const nextKey = `${first.entityType}:${first.id}`;
      setSelectedProductKey(nextKey);
      const profilesForProd = getCostProfilesForEntity(costProfiles, first.id, first.entityType);
      if (profilesForProd.length > 0) {
        loadProfileIntoEditor(profilesForProd[0]);
      } else {
        startNewProfileForProduct(first);
      }
    }
  }, [categoryFilteredCandidates, selectedProductKey]);

  const selectedProduct = useMemo(() => {
    if (!selectedProductKey) return categoryFilteredCandidates[0] || null;
    const [type, id] = selectedProductKey.split(':');
    return (
      productCandidates.find((p) => p.entityType === type && p.id === id) ||
      categoryFilteredCandidates[0] ||
      null
    );
  }, [productCandidates, categoryFilteredCandidates, selectedProductKey]);

  // Initialize editor once when productCandidates/user are ready
  useEffect(() => {
    if (!selectedProduct) return;
    const initToken = `${currentUser.id}:${selectedProduct.entityType}:${selectedProduct.id}`;
    if (didInitEditorRef.current.startsWith(`${currentUser.id}:`)) return;
    didInitEditorRef.current = initToken;
    const profilesForProd = getCostProfilesForEntity(
      costProfiles,
      selectedProduct.id,
      selectedProduct.entityType
    );
    if (profilesForProd.length > 0) {
      loadProfileIntoEditor(profilesForProd[0]);
    } else {
      startNewProfileForProduct(selectedProduct);
    }
  }, [selectedProduct?.id, selectedProduct?.entityType, currentUser.id]);

  const handleSelectProductKey = (nextKey: string) => {
    setSelectedProductKey(nextKey);
    const [type, id] = nextKey.split(':');
    const chosen = productCandidates.find((p) => p.entityType === type && p.id === id) || null;
    if (!chosen) return;
    // If currently editing a multi-entity file that already covers this product, keep editing it
    if (
      editingProfileId &&
      linkedEntities.some((ref) => ref.entityId === chosen.id && ref.entityType === chosen.entityType)
    ) {
      return;
    }
    const profilesForProd = getCostProfilesForEntity(costProfiles, chosen.id, chosen.entityType);
    if (profilesForProd.length > 0) {
      loadProfileIntoEditor(profilesForProd[0]);
    } else {
      startNewProfileForProduct(chosen);
    }
  };

  // All saved operational cost profiles linked to the currently selected activity/trip
  const matchedProfilesForSelectedProduct = useMemo(() => {
    if (!selectedProduct) return [];
    return getCostProfilesForEntity(costProfiles, selectedProduct.id, selectedProduct.entityType);
  }, [costProfiles, selectedProduct]);

  // Active items from Unified Master Reference (المرجع الموحد)
  const internalRefItems = useMemo(
    () => costCatalogRef.filter((c) => c.scope === 'internal' && c.isActive),
    [costCatalogRef]
  );
  const externalRefItems = useMemo(
    () => costCatalogRef.filter((c) => c.scope === 'external' && c.isActive),
    [costCatalogRef]
  );

  const internalItems = useMemo(() => items.filter((i) => i.scope === 'internal'), [items]);
  const externalItems = useMemo(() => items.filter((i) => i.scope === 'external'), [items]);

  // Pre-trip fixed trip totals by currency (NO quantity multiplication, NO EGP conversion)
  const preTripSummary = useMemo(() => {
    const internalFixed = summarizeFixedTripTotals(internalItems);
    const externalFixed = summarizeFixedTripTotals(externalItems);
    const totalFixed = mergeCurrencyTotals(internalFixed, externalFixed);
    const internalPerPersonItems = internalItems.filter(
      (i) => i.calculationMethod === 'per_person'
    );
    const externalPerPersonItems = externalItems.filter(
      (i) => i.calculationMethod === 'per_person'
    );
    return {
      internalFixed,
      externalFixed,
      totalFixed,
      internalPerPersonItems,
      externalPerPersonItems,
      allPerPersonItems: [...internalPerPersonItems, ...externalPerPersonItems]
    };
  }, [internalItems, externalItems]);

  // Linked equipments across all linked products in the current operational cost file
  const linkedEquipmentsForProduct = useMemo(() => {
    const linkedIds = new Set<string>();
    const targetRefs =
      linkedEntities.length > 0
        ? linkedEntities
        : selectedProduct
          ? [{ entityId: selectedProduct.id, entityType: selectedProduct.entityType, entityName: selectedProduct.name }]
          : [];
    for (const ref of targetRefs) {
      const cand = productCandidates.find(
        (c) => c.id === ref.entityId && c.entityType === ref.entityType
      );
      (cand?.raw.equipmentIds || []).forEach((eqId) => linkedIds.add(eqId));
    }
    return equipments.filter((eq) => linkedIds.has(eq.id));
  }, [linkedEntities, selectedProduct, productCandidates, equipments]);

  // Candidates not yet linked to the current operational cost file
  const unlinkedCandidateOptions = useMemo(() => {
    const linkedSet = new Set(linkedEntities.map((ref) => `${ref.entityType}:${ref.entityId}`));
    return productCandidates.filter((c) => !linkedSet.has(`${c.entityType}:${c.id}`));
  }, [productCandidates, linkedEntities]);

  const handleAddLinkedEntity = (candidateKey: string) => {
    if (!candidateKey) return;
    const [type, id] = candidateKey.split(':');
    const cand = productCandidates.find((c) => c.entityType === type && c.id === id);
    if (!cand) return;
    setLinkedEntities((prev) => {
      if (prev.some((r) => r.entityType === cand.entityType && r.entityId === cand.id)) {
        return prev;
      }
      return [...prev, { entityId: cand.id, entityType: cand.entityType, entityName: cand.name }];
    });
    setExtraEntityToLink('');
  };

  const handleRemoveLinkedEntity = (refToRemove: CostProfileEntityRef) => {
    setLinkedEntities((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter(
        (r) => !(r.entityId === refToRemove.entityId && r.entityType === refToRemove.entityType)
      );
    });
  };

  const notify = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? '' : prev));
    }, 3800);
  };

  const handleAddLineItem = (
    scope: CostScope,
    category: CostCategory,
    method: CostCalculationMethod = 'fixed_per_run',
    refItem?: CostCatalogRefItem
  ) => {
    setItems((prev) => [...prev, buildQuickItem(scope, category, method, refItem)]);
  };

  const handleUpdateLineItem = (id: string, patch: Partial<OperationalCostLineItem>) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, ...patch };
        if (patch.category && COST_CATEGORY_META[patch.category]) {
          next.scope = COST_CATEGORY_META[patch.category].scope;
        }
        if (patch.calculationMethod) {
          next.unitLabel =
            patch.calculationMethod === 'per_person'
              ? 'فرد'
              : COST_CATEGORY_META[next.category].defaultUnitLabel;
          if (patch.calculationMethod === 'fixed_per_run') {
            next.quantity = 1;
          } else if (patch.calculationMethod === 'per_person' && !next.perPersonBreakdown) {
            next.perPersonBreakdown = createEmptyPerPersonBreakdown('EUR', 'EGP');
          }
        }
        return next;
      })
    );
  };

  const handleRemoveLineItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePullLogisticsCost = () => {
    if (!selectedProduct) return;
    const log = selectedProduct.raw.logistics;
    const feeEgp = log?.separateTransferFeeEGP || 0;
    const feeEur = log?.separateTransferFeeEUR || 0;
    if (feeEgp <= 0 && feeEur <= 0 && !log?.requiresTransfer) {
      notify('لا توجد رسوم نقل منفصلة مسجلة في بيانات هذا النشاط أو الرحلة.');
      return;
    }

    const useEur = feeEgp <= 0 && feeEur > 0;
    const amount = useEur ? feeEur : feeEgp;
    const newItem: OperationalCostLineItem = {
      id: `oci-log-${Date.now().toString().slice(-5)}`,
      scope: 'external',
      category: 'transport',
      title: log.pickupPoint
        ? `نقل خارجي / سائق (${log.pickupPoint})`
        : 'رسوم نقل خارجي (لوجستيات)',
      calculationMethod: 'fixed_per_run',
      currency: useEur ? 'EUR' : 'EGP',
      unitAmount: amount,
      quantity: 1,
      unitLabel: 'رحلة نقل',
      notes: log.assignedDriverOrVehicle || ''
    };
    setItems((prev) => [...prev, newItem]);
    notify('تم استيراد بند النقل الخارجي إلى قسم الشركاء.');
  };

  const handleImportLinkedEquipmentCost = (eq: EquipmentItem) => {
    if (items.some((it) => it.externalEquipmentId === eq.id)) {
      notify(`المعدة «${eq.name}» مضافة بالفعل في بنود التكلفة.`);
      return;
    }
    const matchedProf = personProfiles.find(
      (p) =>
        p.id === eq.personCustody?.personProfileId ||
        p.id === eq.partnerId ||
        (eq.ownerId && p.linkedUserId === eq.ownerId)
    );
    const adultRateEGP = eq.externalFeeTier?.adultEGP || eq.pricing?.egyptianB2C?.adultEGP || 0;
    const adultRateEUR = eq.externalFeeTier?.adultEUR || eq.pricing?.foreignerB2C?.adultEUR || 0;
    const privateRateEGP = eq.externalFeeTier?.privateEGP || eq.pricing?.egyptianB2C?.privateTotalEGP || 0;
    const usePerPerson = adultRateEGP > 0 || adultRateEUR > 0;

    const breakdown = createEmptyPerPersonBreakdown('EUR', 'EGP');
    if (usePerPerson) {
      breakdown.egyptian.adultPrice = adultRateEGP;
      breakdown.egyptian.childPrice = eq.externalFeeTier?.childEGP || 0;
      breakdown.egyptian.infantPrice = eq.externalFeeTier?.infantEGP || 0;
      breakdown.foreigner.adultPrice = adultRateEUR;
      breakdown.foreigner.childPrice = eq.externalFeeTier?.childEUR || 0;
      breakdown.foreigner.infantPrice = eq.externalFeeTier?.infantEUR || 0;
    }

    const newItem: OperationalCostLineItem = {
      id: `oci-eq-${eq.id}-${Date.now().toString().slice(-4)}`,
      scope: 'external',
      category: 'external_crew',
      title: `صاحب معدة: ${eq.name}`,
      calculationMethod: usePerPerson ? 'per_person' : 'fixed_per_run',
      currency: 'EGP',
      unitAmount: usePerPerson ? 0 : privateRateEGP,
      quantity: 1,
      unitLabel: usePerPerson ? 'فرد' : 'تشغيلة كاملة',
      perPersonBreakdown: usePerPerson ? breakdown : undefined,
      externalEquipmentId: eq.id,
      assignedProfileId: matchedProf?.id,
      assignedProfileName: matchedProf?.name || eq.partnerName || eq.ownerName
    };
    setItems((prev) => [...prev, newItem]);
    notify(`تم إدراج تكلفة المعدة «${eq.name}» ضمن التكلفة الخارجية.`);
  };

  const handleSaveCurrentProfile = () => {
    const finalLinked =
      linkedEntities.length > 0
        ? linkedEntities
        : selectedProduct
          ? [
              {
                entityId: selectedProduct.id,
                entityType: selectedProduct.entityType,
                entityName: selectedProduct.name
              }
            ]
          : [];
    if (finalLinked.length === 0) {
      notify('يرجى اختيار نشاط أو رحلة واحدة على الأقل لربطها بملف التشغيل.');
      return;
    }
    const cleanDate = effectiveDate.trim().slice(0, 10) || getTodayIsoDate();
    if (!effectiveDate.trim()) {
      setEffectiveDate(cleanDate);
    }
    const cleanEndDate =
      effectiveEndDate.trim() && effectiveEndDate.trim() >= cleanDate
        ? effectiveEndDate.trim().slice(0, 10)
        : undefined;

    const cleanItems = items.map((it) => ({
      ...it,
      title: it.title.trim() || COST_CATEGORY_META[it.category].label
    }));
    setItems(cleanItems);

    const primary = finalLinked[0];
    const existingMatched = editingProfileId
      ? costProfiles.find((p) => p.id === editingProfileId)
      : undefined;

    const saved = onSaveCostProfile({
      id: editingProfileId,
      profileName: profileName.trim() || undefined,
      effectiveDate: cleanDate,
      effectiveEndDate: cleanEndDate,
      linkedEntities: finalLinked,
      entityId: primary.entityId,
      entityType: primary.entityType,
      entityName: primary.entityName,
      eurToEgpRate: existingMatched?.eurToEgpRate || 52,
      defaultExpectedPax:
        existingMatched?.defaultExpectedPax || selectedProduct?.maxPax || 6,
      depositSettlementMode,
      items: cleanItems,
      actualRuns: existingMatched?.actualRuns || [],
      notes: profileNotes.trim()
    });
    setEditingProfileId(saved.id);
    setLinkedEntities(getCostProfileLinkedEntities(saved));
    if (onSyncCostItemsToLedger && cleanItems.some((it) => Boolean(it.assignedProfileId))) {
      const computedItems = cleanItems.map((it) => ({
        item: it,
        impactEGP:
          it.calculationMethod === 'fixed_per_run'
            ? computeLineItemCostEGP(it, 1, 0, existingMatched?.eurToEgpRate || 52)
            : 0
      }));
      void onSyncCostItemsToLedger({
        entityId: primary.entityId,
        entityName: primary.entityName,
        computedItems
      });
    }
    const labelText = saved.profileName || primary.entityName;
    notify(
      `تم حفظ ملف التشغيل «${labelText}» بتاريخ ${cleanDate} (${finalLinked.length} نشاط/رحلة) بنجاح.`
    );
  };

  // Only show cost profiles where at least one linked entity belongs to current subscriber
  const subscriberOwnedProfiles = useMemo(() => {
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

  const filteredProfiles = useMemo(() => {
    const q = registrySearch.trim().toLowerCase();
    return subscriberOwnedProfiles.filter((p) => {
      const refs = getCostProfileLinkedEntities(p);
      if (
        registryTypeFilter !== 'all' &&
        !refs.some((ref) => ref.entityType === registryTypeFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (p.profileName || '').toLowerCase().includes(q) ||
        (p.effectiveDate || '').toLowerCase().includes(q) ||
        (p.effectiveEndDate || '').toLowerCase().includes(q) ||
        refs.some(
          (ref) =>
            ref.entityName.toLowerCase().includes(q) ||
            ref.entityId.toLowerCase().includes(q)
        )
      );
    });
  }, [subscriberOwnedProfiles, registrySearch, registryTypeFilter]);

  const allRegistrySelected =
    filteredProfiles.length > 0 &&
    filteredProfiles.every((p) => selectedProfileIds.includes(p.id));

  // Helper: Render either Internal (owner) or External (partners) Pre-Trip Cost Block
  const renderCostLayerBlock = (params: {
    scope: CostScope;
    title: string;
    subtitle: string;
    categories: CostCategory[];
    sectionItems: OperationalCostLineItem[];
    fixedTripTotals: CurrencyTotals;
    perPersonCount: number;
  }) => {
    const {
      scope,
      title,
      subtitle,
      categories,
      sectionItems,
      fixedTripTotals,
      perPersonCount
    } = params;
    const isInternal = scope === 'internal';

    return (
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        {/* Header — Pure Pre-Trip Rates Overview (No Equations) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              {isInternal ? (
                <Fuel className="w-4 h-4 text-cyan-400 shrink-0" />
              ) : (
                <Truck className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>{title}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 block">على مستوى الرحلة</span>
              <span
                className={`font-mono tabular-nums font-bold ${
                  isInternal ? 'text-cyan-300' : 'text-amber-300'
                }`}
              >
                {formatMultiCurrencyTotals(fixedTripTotals, '0')}
              </span>
            </div>
            <span className="text-slate-700" aria-hidden="true">|</span>
            <div>
              <span className="text-[10px] text-slate-400 block">بنود بالفرد</span>
              <span className="font-mono tabular-nums font-bold text-emerald-300">
                {perPersonCount} {perPersonCount === 1 ? 'بند' : 'بنود'}
              </span>
            </div>
          </div>
        </div>

        {/* Add Buttons Bar from Unified Master Reference (المرجع الموحد) */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {(isInternal ? internalRefItems : externalRefItems).length > 0
              ? (isInternal ? internalRefItems : externalRefItems).map((refItem) => (
                  <button
                    key={refItem.id}
                    type="button"
                    onClick={() =>
                      handleAddLineItem(scope, refItem.baseCategory, 'fixed_per_run', refItem)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus
                      className={`w-3.5 h-3.5 ${isInternal ? 'text-cyan-400' : 'text-amber-400'}`}
                    />
                    <span>{refItem.name}</span>
                  </button>
                ))
              : categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleAddLineItem(scope, cat, 'fixed_per_run')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus
                      className={`w-3.5 h-3.5 ${isInternal ? 'text-cyan-400' : 'text-amber-400'}`}
                    />
                    <span>
                      {isInternal
                        ? COST_CATEGORY_META[cat].label
                        : EXTERNAL_CATEGORY_PARTNER_LABELS[
                            cat as 'reps' | 'transport' | 'external_crew'
                          ]}
                    </span>
                  </button>
                ))}
          </div>

          {!isInternal && selectedProduct && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePullLogisticsCost}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-amber-700/50 text-amber-300 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>استيراد النقل المسجل</span>
              </button>

              {linkedEquipmentsForProduct.map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => handleImportLinkedEquipmentCost(eq)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-cyan-700/50 text-cyan-300 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>معدة: {eq.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Items List */}
        {sectionItems.length === 0 ? (
          <div className="bg-slate-950/60 border border-dashed border-slate-800 rounded-xl p-5 text-center space-y-2.5">
            <p className="text-xs text-slate-400">
              {isInternal
                ? 'لا توجد بنود تكلفة داخلية تخص صاحب النشاط مسجلة لهذا المنتج بعد.'
                : 'لا توجد بنود تكلفة خارجية (مندوب، سائق، صاحب معدة) مسجلة لهذا المنتج بعد.'}
            </p>
            <button
              type="button"
              onClick={() => {
                const defaultRef = (isInternal ? internalRefItems : externalRefItems)[0];
                handleAddLineItem(
                  scope,
                  defaultRef ? defaultRef.baseCategory : categories[0],
                  'fixed_per_run',
                  defaultRef
                );
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white transition-colors cursor-pointer ${
                isInternal
                  ? 'bg-cyan-600 hover:bg-cyan-500'
                  : 'bg-amber-600 hover:bg-amber-500'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isInternal ? 'إضافة بند داخلي' : 'إضافة حصة شريك خارجي'}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl overflow-hidden bg-slate-950/50">
            {sectionItems.map((item) => {
              const isPerPerson = item.calculationMethod === 'per_person';
              const isTripLevel = item.calculationMethod === 'fixed_per_run';
              const refPool = isInternal ? internalRefItems : externalRefItems;

              return (
                <div key={item.id} className="p-3.5 space-y-3 hover:bg-slate-900/40 transition-colors">
                  {/* Top Row: Unified Master Reference Item/Partner Type + Partner Profile (if external) + Description + Two-Mode Switcher */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                    <div className="md:col-span-3">
                      <label className="text-[10px] text-slate-400 block mb-1">
                        {isInternal
                          ? 'بند صاحب النشاط (المرجع الموحد)'
                          : 'نوع الشريك (المرجع الموحد)'}
                      </label>
                      {refPool.length > 0 ? (
                        <select
                          value={
                            item.catalogRefId && refPool.some((r) => r.id === item.catalogRefId)
                              ? item.catalogRefId
                              : ''
                          }
                          onChange={(e) => {
                            const chosen = refPool.find((r) => r.id === e.target.value);
                            if (chosen) {
                              const prevRef = refPool.find((r) => r.id === item.catalogRefId);
                              const shouldSyncTitle = !item.title || item.title === prevRef?.name;
                              handleUpdateLineItem(item.id, {
                                catalogRefId: chosen.id,
                                catalogRefName: chosen.name,
                                category: chosen.baseCategory,
                                ...(shouldSyncTitle ? { title: chosen.name } : {})
                              });
                            }
                          }}
                          className="w-full min-h-[38px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
                        >
                          {!item.catalogRefId && (
                            <option value="">
                              {COST_CATEGORY_META[item.category].label} (اختر من المرجع)
                            </option>
                          )}
                          {refPool.map((refItem) => (
                            <option key={refItem.id} value={refItem.id}>
                              {refItem.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <select
                          value={item.category}
                          onChange={(e) =>
                            handleUpdateLineItem(item.id, {
                              category: e.target.value as CostCategory
                            })
                          }
                          className="w-full min-h-[38px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
                        >
                          {categories.map((c) => (
                            <option key={c} value={c}>
                              {isInternal
                                ? COST_CATEGORY_META[c].label
                                : EXTERNAL_CATEGORY_PARTNER_LABELS[
                                    c as 'reps' | 'transport' | 'external_crew'
                                  ]}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {!isInternal && (
                      <div className="md:col-span-3">
                        <label className="text-[10px] text-slate-400 block mb-1">
                          اسم الشريك ({item.catalogRefName || 'مندوب / سائق / صاحب معدة'})
                        </label>
                        <select
                          value={item.assignedProfileId || ''}
                          onChange={(e) => {
                            const chosen = personProfiles.find((p) => p.id === e.target.value);
                            handleUpdateLineItem(item.id, {
                              assignedProfileId: chosen?.id || undefined,
                              assignedProfileName: chosen?.name || undefined
                            });
                          }}
                          className="w-full min-h-[38px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
                        >
                          <option value="">-- شريك عام / غير محدد --</option>
                          {personProfiles.map((prof) => (
                            <option key={prof.id} value={prof.id}>
                              {prof.name} (
                              {prof.roles.map((r) => PERSON_ROLE_LABELS[r]).join(' · ')})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className={isInternal ? 'md:col-span-5' : 'md:col-span-3'}>
                      <label className="text-[10px] text-slate-400 block mb-1">بيان التكلفة</label>
                      <input
                        type="text"
                        value={item.title}
                        placeholder={
                          item.catalogRefName || COST_CATEGORY_META[item.category].placeholder
                        }
                        onChange={(e) =>
                          handleUpdateLineItem(item.id, { title: e.target.value })
                        }
                        className="w-full min-h-[38px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    {/* Two-Mode Calculation Switcher: على مستوى الرحلة vs بالفرد */}
                    <div className={isInternal ? 'md:col-span-4' : 'md:col-span-3'}>
                      <label className="text-[10px] text-slate-400 block mb-1">
                        احتساب التكلفة على بندين
                      </label>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLineItem(item.id, { calculationMethod: 'fixed_per_run' })
                          }
                          className={`py-1.5 px-2 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                            isTripLevel
                              ? 'bg-cyan-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          على مستوى الرحلة
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLineItem(item.id, { calculationMethod: 'per_person' })
                          }
                          className={`py-1.5 px-2 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                            isPerPerson
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          بالفرد
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Identical Pre-Trip Calculation Block for BOTH Internal & External */}
                  <SharedCostCalculationBlock
                    scope={scope}
                    calculationMethod={item.calculationMethod}
                    unitAmount={item.unitAmount}
                    currency={item.currency}
                    perPersonBreakdown={item.perPersonBreakdown}
                    onChangeUnitAmount={(val) =>
                      handleUpdateLineItem(item.id, { unitAmount: val, quantity: 1 })
                    }
                    onChangeCurrency={(curr) =>
                      handleUpdateLineItem(item.id, { currency: curr })
                    }
                    onChangePerPersonBreakdown={(nextBd) =>
                      handleUpdateLineItem(item.id, { perPersonBreakdown: nextBd })
                    }
                  />

                  {/* Bottom Bar: Notes + Delete Only (No Equations) */}
                  <div className="flex items-center gap-2.5">
                    <input
                      type="text"
                      value={item.notes || ''}
                      placeholder="ملاحظات البند أو شروط الصرف..."
                      onChange={(e) =>
                        handleUpdateLineItem(item.id, { notes: e.target.value })
                      }
                      className="flex-1 min-h-[34px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                    />

                    <button
                      type="button"
                      onClick={() => handleRemoveLineItem(item.id)}
                      title="حذف هذا البند"
                      className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-lg text-xs text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 border border-slate-800 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2.5">
            <Coins className="w-5 h-5 text-amber-400" />
            <span>التكلفة التشغيلية (إعداد ما قبل الرحلة)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            حدد تكلفة النشاط أو الرحلة الخاصة بحساب «{currentUser.name}» قبل التنفيذ (على مستوى الرحلة أو سعر الفرد بعملته)، ليتم احتساب الكميات والأرباح تلقائياً بعد انتهاء الرحلة.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {feedbackMsg && (
            <span className="text-xs text-emerald-300 font-medium">{feedbackMsg}</span>
          )}
          {selectedProduct && (
            <button
              type="button"
              onClick={() => startNewProfileForProduct(selectedProduct)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>ملف تشغيل جديد</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSaveCurrentProfile}
            disabled={!selectedProduct && linkedEntities.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{editingProfileId ? 'تحديث ملف التشغيل' : 'حفظ ملف التشغيل الجديد'}</span>
          </button>
        </div>
      </div>

      {/* Empty Guard when subscriber has no owned activities or trips */}
      {productCandidates.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-2">
          <Building2 className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm font-bold text-white">
            لا توجد أنشطة أو رحلات مسجلة لحساب «{currentUser.name}» حالياً
          </p>
          <p className="text-xs text-slate-400">
            تظهر هنا الأنشطة والرحلات المسجلة في النظام والتي تخص المشترك الحالي فقط. أضف نشاطاً أو رحلة أولاً ثم عد لإعداد تكلفتها التشغيلية.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* =====================================================
              MAIN COLUMN (8 cols): Category -> Activity/Trip -> Date & Multi-Link -> Cost Blocks
          ===================================================== */}
          <div className="lg:col-span-8 space-y-6">
            {/* Step 1: Category + Activity/Trip + Multiple Dated Profiles + Multi-Product Linking */}
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <FolderTree className="w-4 h-4 text-cyan-400" />
                    <span>1. الفئة والنشاط / الرحلة وتاريخ ملف التشغيل</span>
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    يمكن إنشاء أكثر من ملف تشغيل لنفس النشاط/الرحلة بتواريخ مختلفة، أو ربط ملف التشغيل الواحد بأكثر من نشاط أو رحلة.
                  </p>
                </div>

                {/* Record Kind Segmented Filter */}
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
                      className={`px-3 py-1 rounded-md font-semibold transition-colors whitespace-nowrap cursor-pointer ${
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
                {/* 1A. فئة النشاط أو الرحلة */}
                <div className="md:col-span-5 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">
                    1) فئة النشاط أو الرحلة
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full min-h-[42px] bg-slate-950 border border-slate-700 hover:border-cyan-500/70 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="__all__">
                      جميع الفئات المسجلة ({kindFilteredCandidates.length})
                    </option>
                    {categoryOptions.map((opt) => (
                      <option key={opt.label} value={opt.label}>
                        {opt.label} ({opt.count})
                      </option>
                    ))}
                  </select>
                </div>

                {/* 1B. اسم النشاط / الرحلة المسجلة بالنظام للمشترك فقط */}
                <div className="md:col-span-7 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-300">
                      2) اسم النشاط / الرحلة المسجلة ({categoryFilteredCandidates.length})
                    </label>
                    {kindFilteredCandidates.length > 5 && (
                      <div className="relative w-40">
                        <Search className="w-3 h-3 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={productNameSearch}
                          onChange={(e) => setProductNameSearch(e.target.value)}
                          placeholder="تصفية بالاسم..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-md pr-6 pl-2 py-0.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                    )}
                  </div>
                  <select
                    value={
                      selectedProduct
                        ? `${selectedProduct.entityType}:${selectedProduct.id}`
                        : ''
                    }
                    onChange={(e) => handleSelectProductKey(e.target.value)}
                    className="w-full min-h-[42px] bg-slate-950 border border-slate-700 hover:border-cyan-500/70 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    {categoryFilteredCandidates.length === 0 ? (
                      <option value="">لا توجد نتائج مطابقة ضمن هذه الفئة</option>
                    ) : (
                      categoryFilteredCandidates.map((cand) => {
                        const profilesCount = subscriberOwnedProfiles.filter((p) =>
                          doesCostProfileMatchEntity(p, cand.id, cand.entityType)
                        ).length;
                        return (
                          <option
                            key={`${cand.entityType}:${cand.id}`}
                            value={`${cand.entityType}:${cand.id}`}
                          >
                            {cand.entityType === 'trip' ? 'رحلة' : 'نشاط'}: {cand.name} ·{' '}
                            {cand.city}
                            {profilesCount > 0 ? ` (${profilesCount} ملف تشغيل)` : ''}
                          </option>
                        );
                      })
                    )}
                  </select>
                </div>
              </div>

              {/* 1C. ملفات التشغيل الخاصة بهذا النشاط / الرحلة (اختيار ملف أو إنشاء ملف بتاريخ جديد) */}
              {selectedProduct && (
                <div className="pt-3 border-t border-slate-800 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        ملفات التشغيل المسجلة لـ «{selectedProduct.name}» ({matchedProfilesForSelectedProduct.length})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => startNewProfileForProduct(selectedProduct)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>إضافة ملف تشغيل جديد بتاريخ جديد</span>
                    </button>
                  </div>

                  {matchedProfilesForSelectedProduct.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {matchedProfilesForSelectedProduct.map((prof) => {
                        const isActive = editingProfileId === prof.id;
                        const refsCount = getCostProfileLinkedEntities(prof).length;
                        return (
                          <button
                            key={prof.id}
                            type="button"
                            onClick={() => loadProfileIntoEditor(prof)}
                            className={`text-right px-3 py-2 rounded-xl border text-[11px] transition-colors cursor-pointer space-y-0.5 ${
                              isActive
                                ? 'bg-cyan-950/60 border-cyan-500 text-white'
                                : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-bold">
                              <Calendar className="w-3 h-3 text-amber-400 shrink-0" />
                              <span className="font-mono">{formatCostProfileDateRange(prof)}</span>
                              {prof.profileName && (
                                <span className="text-cyan-300">· {prof.profileName}</span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-2">
                              <span>{prof.items.length} بنود</span>
                              {refsCount > 1 && (
                                <span className="text-emerald-300 font-semibold">
                                  · مرتبط بـ {refsCount} رحلات/أنشطة
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                      {!editingProfileId && (
                        <div className="px-3 py-2 rounded-xl border border-dashed border-amber-500/60 bg-amber-950/20 text-[11px] text-amber-200 flex items-center gap-1.5 font-semibold">
                          <Plus className="w-3.5 h-3.5" />
                          <span>وضع إنشاء ملف تشغيل جديد</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400 bg-slate-950/60 border border-dashed border-slate-800 rounded-xl px-3 py-2">
                      لا توجد ملفات تشغيل محفوظة لهذا النشاط/الرحلة بعد — سيتم إنشاء أول ملف تشغيل عند الحفظ.
                    </div>
                  )}
                </div>
              )}

              {/* 1D. تاريخ ملف التشغيل + ربط أكثر من رحلة/نشاط بهذا الملف */}
              <div className="pt-3 border-t border-slate-800 space-y-3 bg-slate-950/50 rounded-xl p-3.5 border border-slate-800/80">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-3 space-y-1">
                    <label className="text-[11px] font-semibold text-amber-300 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>تاريخ التشغيل (من)</span>
                    </label>
                    <input
                      type="date"
                      value={effectiveDate}
                      onChange={(e) => setEffectiveDate(e.target.value)}
                      className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="md:col-span-3 space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400 block">
                      إلى تاريخ (اختياري)
                    </label>
                    <input
                      type="date"
                      value={effectiveEndDate}
                      min={effectiveDate || undefined}
                      onChange={(e) => setEffectiveEndDate(e.target.value)}
                      className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="md:col-span-6 space-y-1">
                    <label className="text-[11px] font-semibold text-slate-300 block">
                      اسم / عنوان ملف التشغيل (اختياري)
                    </label>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      placeholder="مثال: تشغيل موسم الشتاء · تسعيرة نوفمبر · تشغيل الويك إند..."
                      className="w-full min-h-[38px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                {/* الأنشطة والرحلات المرتبطة بهذا الملف (علاقة متعدد لمتعدد) */}
                <div className="pt-2.5 border-t border-slate-800/80 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5" />
                      <span>
                        الأنشطة والرحلات المرتبطة بملف التشغيل هذا ({linkedEntities.length})
                      </span>
                    </span>
                    <span className="text-[10px] text-slate-400">
                      يمكنك ربط نفس ملف التشغيل بأكثر من نشاط أو رحلة
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {linkedEntities.map((ref) => (
                      <span
                        key={`${ref.entityType}:${ref.entityId}`}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                          ref.entityType === 'trip'
                            ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                            : 'bg-cyan-950/40 border-cyan-500/40 text-cyan-200'
                        }`}
                      >
                        <span className="text-[10px] opacity-80">
                          {ref.entityType === 'trip' ? 'رحلة:' : 'نشاط:'}
                        </span>
                        <span>{ref.entityName}</span>
                        {linkedEntities.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLinkedEntity(ref)}
                            title="إزالة الارتباط من هذا الملف"
                            className="text-slate-400 hover:text-rose-400 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>

                  {unlinkedCandidateOptions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <select
                        value={extraEntityToLink}
                        onChange={(e) => setExtraEntityToLink(e.target.value)}
                        className="flex-1 min-w-[220px] min-h-[36px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
                      >
                        <option value="">-- اختر نشاطاً أو رحلة إضافية لربطها بهذا الملف --</option>
                        {unlinkedCandidateOptions.map((cand) => (
                          <option
                            key={`${cand.entityType}:${cand.id}`}
                            value={`${cand.entityType}:${cand.id}`}
                          >
                            {cand.entityType === 'trip' ? 'رحلة' : 'نشاط'}: {cand.name} · {cand.city} ({cand.categoryLabel})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleAddLinkedEntity(extraEntityToLink)}
                        disabled={!extraEntityToLink}
                        className="inline-flex items-center gap-1 px-3 min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>ربط بالملف</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Product Metadata & Reference Selling Prices */}
              {selectedProduct && (
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div className="text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-slate-400">الفئة المختارة: </span>
                      <span className="font-semibold text-white">
                        {selectedProduct.categoryLabel}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {selectedProduct.entityType === 'trip' ? 'رحلة' : 'نشاط'} ·{' '}
                      {selectedProduct.city} · السعة {selectedProduct.minPax}–{selectedProduct.maxPax} فرد
                    </div>
                  </div>

                  {/* Selling Price Snapshot */}
                  <div className="pt-3 border-t border-slate-800/70 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">سعر بيع مصري B2C</span>
                      <span className="font-mono tabular-nums font-bold text-white">
                        {selectedProduct.raw.pricing.egyptianB2C.adultEGP.toLocaleString()} ج.م
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">سعر بيع أجنبي B2C</span>
                      <span className="font-mono tabular-nums font-bold text-cyan-300">
                        €{selectedProduct.raw.pricing.foreignerB2C.adultEUR.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">سعر شركات مصري B2B</span>
                      <span className="font-mono tabular-nums font-bold text-emerald-300">
                        {(selectedProduct.raw.pricing.egyptianB2B?.adultEGP || 0).toLocaleString()} ج.م
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">سعر شركات أجنبي B2B</span>
                      <span className="font-mono tabular-nums font-bold text-amber-300">
                        €{(selectedProduct.raw.pricing.foreignerB2B?.adultEUR || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Step 2A: Internal Cost Block (Owner) */}
            {renderCostLayerBlock({
              scope: 'internal',
              title: '2. بلوك التكلفة الداخلية (تخص صاحب النشاط)',
              subtitle:
                'مصروفات التشغيل الخاصة بصاحب النشاط: طاقم العمل الداخلي، الوقود والمواد البترولية، ومصروفات التصاريح والمارينا.',
              categories: INTERNAL_CATEGORIES,
              sectionItems: internalItems,
              fixedTripTotals: preTripSummary.internalFixed,
              perPersonCount: preTripSummary.internalPerPersonItems.length
            })}

            {/* Step 2B: External Cost Block (Partners: Rep, Driver, Equipment Owner, etc.) */}
            {renderCostLayerBlock({
              scope: 'external',
              title: '3. بلوك التكلفة الخارجية (الشركاء: مندوب · سائق · صاحب معدة · إلخ)',
              subtitle:
                'مستحقات وتكاليف الشركاء الخارجيين: عمولات المندوبين، أجور السائقين والنقل، ومعدات أو باجي مؤجرين.',
              categories: EXTERNAL_CATEGORIES,
              sectionItems: externalItems,
              fixedTripTotals: preTripSummary.externalFixed,
              perPersonCount: preTripSummary.externalPerPersonItems.length
            })}

            {/* Step 4: Notes */}
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-base font-bold text-white">4. ملاحظات هيكل التكلفة</h3>
              <textarea
                rows={2}
                value={profileNotes}
                onChange={(e) => setProfileNotes(e.target.value)}
                placeholder="أضف ملاحظات عن شروط التشغيل أو التزامات الشركاء..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </section>
          </div>

          {/* =====================================================
              SIDEBAR COLUMN (4 cols, sticky): Pure Pre-Trip Cost Reference Summary (No Equations)
          ===================================================== */}
          <aside className="lg:col-span-4 lg:sticky lg:top-4 space-y-5">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="border-b border-slate-800 pb-3 space-y-1">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Coins className="w-4 h-4 text-emerald-400" />
                  <span>ملخص ملف التشغيل قبل الرحلة</span>
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-amber-300 font-mono flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>
                      {effectiveEndDate && effectiveEndDate !== effectiveDate
                        ? `من ${effectiveDate || '—'} إلى ${effectiveEndDate}`
                        : effectiveDate || 'بدون تاريخ'}
                    </span>
                  </span>
                  {profileName.trim() && (
                    <span className="text-cyan-300 font-semibold">· {profileName.trim()}</span>
                  )}
                  <span className="text-slate-400">
                    · {linkedEntities.length} {linkedEntities.length === 1 ? 'نشاط/رحلة' : 'أنشطة ورحلات'}
                  </span>
                </div>
              </div>

              {/* 1. Fixed Trip-Level Costs by Currency (No Conversion) */}
              <div className="space-y-2 text-xs">
                <span className="text-[11px] font-bold text-emerald-300 block">
                  التكلفة الثابتة على مستوى الرحلة (لكل عملة على حدة)
                </span>
                <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/70">
                  <table className="w-full text-right text-[11px]">
                    <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-2">العملة</th>
                        <th className="p-2">داخلية</th>
                        <th className="p-2">خارجية</th>
                        <th className="p-2">الإجمالي</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                      {(['EGP', 'USD', 'EUR'] as const).map((curr) => {
                        const internalAmt = preTripSummary.internalFixed[curr] || 0;
                        const externalAmt = preTripSummary.externalFixed[curr] || 0;
                        const grandAmt = preTripSummary.totalFixed[curr] || 0;
                        const label =
                          curr === 'EGP'
                            ? 'جنيه مصري (ج.م)'
                            : curr === 'USD'
                            ? 'دولار ($)'
                            : 'يورو (€)';
                        return (
                          <tr key={curr} className={grandAmt > 0 ? 'bg-slate-900/40' : 'opacity-60'}>
                            <td className="p-2 font-sans font-semibold text-slate-200">{label}</td>
                            <td className="p-2 text-cyan-300">
                              {formatCurrencyAmount(internalAmt, curr)}
                            </td>
                            <td className="p-2 text-amber-300">
                              {formatCurrencyAmount(externalAmt, curr)}
                            </td>
                            <td className="p-2 font-bold text-white">
                              {formatCurrencyAmount(grandAmt, curr)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2. Per-Person Unit Rates Configured (No Quantity, No Equations) */}
              <div className="pt-2 border-t border-slate-800 space-y-2 text-xs">
                <div className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>
                    تكلفة الفرد المحددة قبل الرحلة ({preTripSummary.allPerPersonItems.length})
                  </span>
                </div>

                {preTripSummary.allPerPersonItems.length === 0 ? (
                  <p className="text-[11px] text-slate-500 bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                    لم تُسجل بنود احتساب بالفرد بعد.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800/70 border border-slate-800 rounded-xl bg-slate-950/60 text-[11px]">
                    {preTripSummary.allPerPersonItems.map((it) => {
                      const rates = getPerPersonConfiguredRatesSummary(it.perPersonBreakdown);
                      const isInt = it.scope === 'internal';
                      return (
                        <div key={it.id} className="p-2.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white truncate">
                              {it.title || COST_CATEGORY_META[it.category].label}
                            </span>
                            <span
                              className={`text-[10px] font-semibold shrink-0 ${
                                isInt ? 'text-cyan-300' : 'text-amber-300'
                              }`}
                            >
                              {isInt ? 'داخلية' : 'خارجية'}
                            </span>
                          </div>
                          {rates.egyptianParts.length > 0 && (
                            <div className="text-[10px] text-emerald-300 font-mono tabular-nums">
                              مصري: {rates.egyptianParts.join(' · ')}
                            </div>
                          )}
                          {rates.foreignerParts.length > 0 && (
                            <div className="text-[10px] text-cyan-300 font-mono tabular-nums">
                              أجنبي: {rates.foreignerParts.join(' · ')}
                            </div>
                          )}
                          {rates.egyptianParts.length === 0 && rates.foreignerParts.length === 0 && (
                            <div className="text-[10px] text-slate-500">لم يتم تحديد سعر الفرد بعد</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. External Partners Linked */}
              {externalItems.length > 0 && (
                <div className="pt-2 border-t border-slate-800 space-y-2 text-xs">
                  <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>بنود الشركاء الخارجيين ({externalItems.length})</span>
                  </div>
                  <div className="divide-y divide-slate-800/70 border border-slate-800 rounded-xl bg-slate-950/60 text-[11px]">
                    {externalItems.map((it) => (
                      <div key={it.id} className="px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">
                            {it.assignedProfileName ||
                              it.catalogRefName ||
                              it.title ||
                              COST_CATEGORY_META[it.category].label}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {it.calculationMethod === 'fixed_per_run'
                              ? 'على مستوى الرحلة'
                              : 'بالفرد'}
                          </div>
                        </div>
                        <span className="font-mono tabular-nums font-bold text-amber-300 shrink-0">
                          {it.calculationMethod === 'fixed_per_run'
                            ? formatCurrencyAmount(it.unitAmount || 0, it.currency)
                            : 'بسعر الفرد'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Deposit Settlement Mode */}
              <div className="space-y-1 pt-2 border-t border-slate-800/80 text-xs">
                <label className="text-[11px] text-slate-300 font-semibold block">
                  سياسة صرف حصص الشركاء عند العربون
                </label>
                <select
                  value={depositSettlementMode}
                  onChange={(e) =>
                    setDepositSettlementMode(e.target.value as DepositSettlementMode)
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-cyan-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="proportional">صرف نسبي مع كل دفعة / عربون</option>
                  <option value="on_full_payment">تعليق صرف الشركاء حتى التحصيل الكامل</option>
                </select>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-300 leading-relaxed">
                يتم احتساب الكميات الفعلية وإجمالي التكلفة وصافي الأرباح تلقائياً بعد انتهاء وتنفيذ الرحلة أو النشاط.
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* =====================================================
          SAVED COST PROFILES REGISTRY (Subscriber-Owned Only — Pre-Trip Overview)
      ===================================================== */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-white">
              سجل ملفات التكلفة التشغيلية المحفوظة ({subscriberOwnedProfiles.length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              ملفات التكلفة المحفوظة للأنشطة والرحلات الخاصة بحساب «{currentUser.name}» فقط.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={registrySearch}
                onChange={(e) => setRegistrySearch(e.target.value)}
                placeholder="بحث باسم النشاط أو الرحلة..."
                className="bg-slate-950 border border-slate-800 rounded-lg pr-8 pl-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-slate-950 border border-slate-800 rounded-lg text-[11px]">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'activity', label: 'أنشطة' },
                  { id: 'trip', label: 'رحلات' }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRegistryTypeFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    registryTypeFilter === tab.id
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {selectedProfileIds.length > 0 && (
          <div className="flex items-center justify-between bg-rose-950/30 border border-rose-800/40 rounded-xl px-4 py-2.5 text-xs">
            <span className="text-rose-200 font-semibold">
              تم تحديد {selectedProfileIds.length} ملف تكلفة
            </span>
            <button
              type="button"
              onClick={() => {
                onDeleteMultipleCostProfiles(selectedProfileIds);
                setSelectedProfileIds([]);
                if (editingProfileId && selectedProfileIds.includes(editingProfileId)) {
                  setEditingProfileId(undefined);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف المحدد</span>
            </button>
          </div>
        )}

        {filteredProfiles.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
            لا توجد ملفات تكلفة تشغيلية محفوظة حتى الآن. اختر الفئة والنشاط بالأعلى وأضف بنود التكلفة ثم اضغط «حفظ ملف التكلفة».
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3 w-10">
                    <input
                      type="checkbox"
                      checked={allRegistrySelected}
                      onChange={(e) =>
                        setSelectedProfileIds(
                          e.target.checked ? filteredProfiles.map((p) => p.id) : []
                        )
                      }
                      aria-label="تحديد الكل"
                      className="rounded border-slate-600 bg-slate-900 accent-cyan-500 cursor-pointer"
                    />
                  </th>
                  <th className="p-3">تاريخ الملف / الاسم</th>
                  <th className="p-3">الأنشطة والرحلات المرتبطة</th>
                  <th className="p-3">تكلفة على مستوى الرحلة</th>
                  <th className="p-3">بنود بالفرد</th>
                  <th className="p-3">داخلية</th>
                  <th className="p-3">خارجية</th>
                  <th className="p-3 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 bg-slate-950/30">
                {filteredProfiles.map((prof) => {
                  const refs = getCostProfileLinkedEntities(prof);
                  const primaryRef = refs[0];
                  const fixedTotals = summarizeFixedTripTotals(prof.items);
                  const perPersonCount = prof.items.filter(
                    (it) => it.calculationMethod === 'per_person'
                  ).length;
                  const intCount = prof.items.filter((it) => it.scope === 'internal').length;
                  const extCount = prof.items.filter((it) => it.scope === 'external').length;
                  const isChecked = selectedProfileIds.includes(prof.id);

                  return (
                    <tr
                      key={prof.id}
                      className={`hover:bg-slate-900/50 transition-colors align-top ${
                        editingProfileId === prof.id ? 'bg-cyan-950/20' : ''
                      }`}
                    >
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) =>
                            setSelectedProfileIds((prev) =>
                              e.target.checked
                                ? [...prev, prof.id]
                                : prev.filter((id) => id !== prof.id)
                            )
                          }
                          className="rounded border-slate-600 bg-slate-900 accent-cyan-500 cursor-pointer"
                        />
                      </td>
                      <td className="p-3">
                        <div className="font-mono font-bold text-amber-300 flex items-center gap-1">
                          <Calendar className="w-3 h-3 shrink-0" />
                          <span>{formatCostProfileDateRange(prof)}</span>
                        </div>
                        {prof.profileName && (
                          <div className="text-[11px] font-semibold text-white mt-0.5">
                            {prof.profileName}
                          </div>
                        )}
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {prof.items.length} بنود
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {refs.map((ref) => {
                            const matchedCand = productCandidates.find(
                              (c) => c.id === ref.entityId && c.entityType === ref.entityType
                            );
                            return (
                              <span
                                key={`${ref.entityType}:${ref.entityId}`}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                  ref.entityType === 'trip'
                                    ? 'bg-amber-950/40 border-amber-500/30 text-amber-200'
                                    : 'bg-cyan-950/40 border-cyan-500/30 text-cyan-200'
                                }`}
                              >
                                <span className="opacity-75">
                                  {ref.entityType === 'trip' ? 'رحلة' : 'نشاط'}:
                                </span>
                                <span>{matchedCand?.name || ref.entityName}</span>
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td className="p-3 font-mono tabular-nums text-slate-200">
                        {formatMultiCurrencyTotals(fixedTotals, '0')}
                      </td>
                      <td className="p-3 font-mono tabular-nums text-emerald-300">
                        {perPersonCount} {perPersonCount === 1 ? 'بند' : 'بنود'}
                      </td>
                      <td className="p-3 font-mono tabular-nums text-cyan-300">
                        {intCount} {intCount === 1 ? 'بند' : 'بنود'}
                      </td>
                      <td className="p-3 font-mono tabular-nums text-amber-300">
                        {extCount} {extCount === 1 ? 'بند' : 'بنود'}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEntityKindFilter('all');
                              setSelectedCategory('__all__');
                              setProductNameSearch('');
                              if (primaryRef) {
                                setSelectedProductKey(`${primaryRef.entityType}:${primaryRef.entityId}`);
                              }
                              loadProfileIntoEditor(prof);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            title="تعديل ملف التكلفة"
                            className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-300 hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteCostProfile(prof.id);
                              setSelectedProfileIds((prev) =>
                                prev.filter((id) => id !== prof.id)
                              );
                            }}
                            title="حذف ملف التكلفة"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
