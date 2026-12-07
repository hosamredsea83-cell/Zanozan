import React, { useMemo, useState } from 'react';
import {
  Activity as ActivityIcon,
  ArrowLeft,
  CheckCircle2,
  Coins,
  Compass,
  FolderPlus,
  Plus,
  Truck,
  UserPlus,
  Wrench,
  X
} from 'lucide-react';
import type { Activity, CategoryRecord, PricingPropertyItem } from '../../types/activity';
import type { AppUser } from '../../types/auth';
import type {
  EquipmentItem,
  EquipmentPropertyItem,
  EquipmentTypeDefinition
} from '../../types/equipment';
import type { LogisticsVehicle } from '../../types/logistics';
import type {
  AssetCatalogScope,
  CityRecord,
  CostCatalogRefItem,
  CountryRecord,
  EquipmentUnitKindItem,
  ManufacturerModelRecord,
  ManufacturerRecord,
  MeetingPointRecord,
  SpecGroupRecord
} from '../../types/masterReference';
import {
  type ActivityCostProfile,
  type CostCalculationMethod,
  type CostCategory,
  type CostCurrency,
  type CostEntityType,
  type CostScope,
  type OperationalCostLineItem,
  type PerPersonCostBreakdown,
  COST_CATEGORY_META,
  COST_SCOPE_LABELS,
  computeLineItemCostEGP,
  createEmptyPerPersonBreakdown,
  getCostProfilesForEntity,
  hasPerPersonConfiguredRates
} from '../../types/operationalCost';
import type { PartnerRecord } from '../../types/partner';
import type { PersonProfile, PersonProfileRole } from '../../types/personProfile';
import type { FixedRoleGroupId, SubscriptionTypeId } from '../../types/permissions';
import type { TripRecord } from '../../types/trip';
import type { CreateOrUpdateProfileInput } from '../../hooks/usePersonProfilesStore';
import type { NavigationItemKey } from '../layout/Sidebar';
import { activityBelongsToOwner } from '../../db/localActivitiesDb';
import { tripBelongsToOwner } from '../../db/localTripsDb';
import {
  SharedAssetForm,
  SharedCostCalculationBlock,
  SharedVehicleOperationalBlock,
  buildInitialAssetDraft,
  mapAssetDraftToLogisticsVehicle
} from '../shared';
import {
  CUSTOMER_LANGUAGE_OPTIONS,
  type CustomerLanguageCode,
  normalizeCustomerLanguage
} from '../../utils/i18nJson';

export type AdditionBlockId =
  | 'equipment'
  | 'vehicle'
  | 'person'
  | 'operational_cost';

type PersonRolePresetId =
  | 'customer'
  | 'driver_vehicle_owner'
  | 'activity_owner'
  | 'equipment_owner'
  | 'quad_owner'
  | 'crew_rep'
  | 'tour_guide'
  | 'employee';

interface PersonRolePreset {
  id: PersonRolePresetId;
  title: string;
  subtitle: string;
  targetKind: 'customer' | 'profile' | 'managed_user_and_profile';
  profileRoles: PersonProfileRole[];
  fixedRole?: FixedRoleGroupId;
  subscriptionType?: SubscriptionTypeId;
  defaultTier: string;
}

const PERSON_ROLE_PRESETS: PersonRolePreset[] = [
  {
    id: 'customer',
    title: 'عميل / سائح',
    subtitle: 'تسجيل بيانات عميل جديد وتحديد جنسيته للحجوزات والفواتير',
    targetKind: 'customer',
    profileRoles: [],
    defaultTier: 'حساب عميل / سائح'
  },
  {
    id: 'driver_vehicle_owner',
    title: 'سائق / مالك سيارة',
    subtitle: 'سائق نقل سياحي أو مالك مركبات مرتبط بالتوصيل والرحلات',
    targetKind: 'profile',
    profileRoles: ['driver_vehicle_owner'],
    defaultTier: 'سائق نقل سياحي'
  },
  {
    id: 'activity_owner',
    title: 'صاحب نشاط / رحلة',
    subtitle: 'مالك أو مشغل أنشطة سياحية وبحرية ومورد رحلات',
    targetKind: 'profile',
    profileRoles: ['activity_owner'],
    defaultTier: 'صاحب نشاط ومورد'
  },
  {
    id: 'equipment_owner',
    title: 'صاحب معدة',
    subtitle: 'مؤجر أو مالك معدات بحرية أو صحراوية للتشغيل المشترك',
    targetKind: 'profile',
    profileRoles: ['equipment_owner'],
    defaultTier: 'مالك معدة تشغيلية'
  },
  {
    id: 'quad_owner',
    title: 'صاحب باتش باجي',
    subtitle: 'مالك ومورد دراجات صحراوية وباتش باجي لسفاري الصحراء',
    targetKind: 'profile',
    profileRoles: ['quad_owner'],
    defaultTier: 'مالك باتش باجي'
  },
  {
    id: 'crew_rep',
    title: 'مندوب مبيعات / طاقم',
    subtitle: 'مندوب حجز وعمولات أو فرد طاقم تشغيل ميداني',
    targetKind: 'profile',
    profileRoles: ['crew_rep'],
    defaultTier: 'مندوب مبيعات وتشغيل'
  },
  {
    id: 'tour_guide',
    title: 'مرشد / مرافق سياحي',
    subtitle: 'مرشد مرافق للرحلات والأنشطة مع ملف شخصي وحساب تشغيل',
    targetKind: 'managed_user_and_profile',
    profileRoles: ['crew_rep'],
    fixedRole: 'tour_guide',
    subscriptionType: 'guide_field',
    defaultTier: 'مرشد سياحي معتمد'
  },
  {
    id: 'employee',
    title: 'موظف تشغيل وحجز',
    subtitle: 'موظف متابعة الحجوزات والتحصيل والتشغيل اليومي',
    targetKind: 'managed_user_and_profile',
    profileRoles: ['platform_member'],
    fixedRole: 'employee',
    subscriptionType: 'employee_seat',
    defaultTier: 'موظف تشغيل'
  }
];

const INTERNAL_COST_CATEGORIES: CostCategory[] = ['crew', 'fuel', 'other'];
const EXTERNAL_COST_CATEGORIES: CostCategory[] = ['transport', 'reps', 'external_crew'];

export interface AdditionsHubViewProps {
  currentUser: AppUser;
  activities: Activity[];
  trips: TripRecord[];
  equipments: EquipmentItem[];
  equipmentTypes: EquipmentTypeDefinition[];
  equipmentProperties: EquipmentPropertyItem[];
  pricingProperties: PricingPropertyItem[];
  specGroups: SpecGroupRecord[];
  categoryRecords: CategoryRecord[];
  partners: PartnerRecord[];
  personProfiles: PersonProfile[];
  logisticsVehicles: LogisticsVehicle[];
  equipmentUnitKinds: EquipmentUnitKindItem[];
  manufacturers: ManufacturerRecord[];
  manufacturerModels: ManufacturerModelRecord[];
  countriesRef: CountryRecord[];
  citiesRef: CityRecord[];
  meetingPointsRef: MeetingPointRecord[];
  costCatalogRef?: CostCatalogRefItem[];
  costProfiles: ActivityCostProfile[];
  onCreateEquipment: (item: EquipmentItem) => void;
  onSyncEquipmentActivities?: (equipmentId: string, linkedActivityIds: string[]) => void;
  onCreateVehicle: (vehicle: LogisticsVehicle) => void;
  onCreateOrUpdateProfile: (input: CreateOrUpdateProfileInput) => Promise<PersonProfile>;
  onCreateCustomer: (input: {
    name: string;
    phone: string;
    nationality: string;
    preferredLanguage?: CustomerLanguageCode;
  }) => void;
  onCreateManagedPersonAccount: (input: {
    personName: string;
    phone: string;
    email?: string;
    companyName: string;
    fixedRole: FixedRoleGroupId;
    subscriptionType: SubscriptionTypeId;
  }) => { userId: string };
  onSaveCostProfile: (
    draft: Omit<ActivityCostProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'auditTrail'> & {
      id?: string;
    }
  ) => ActivityCostProfile;
  onSyncCostItemsToLedger?: (input: {
    entityId: string;
    entityName: string;
    computedItems: Array<{ item: OperationalCostLineItem; impactEGP: number }>;
  }) => Promise<number>;
  onCreateEquipmentUnitKind?: (input: {
    name: string;
    domainScope?: AssetCatalogScope;
    defaultCategoryId?: string;
    defaultTypeId?: string;
    description?: string;
  }) => EquipmentUnitKindItem;
  onCreateManufacturer?: (input: {
    name: string;
    applicableTo?: AssetCatalogScope;
    linkedUnitKindIds?: string[];
  }) => ManufacturerRecord;
  onCreateManufacturerModel?: (input: {
    manufacturerId: string;
    name: string;
    applicableTo?: AssetCatalogScope;
    unitKindId?: string;
  }) => ManufacturerModelRecord;
  onCreateCountryRef?: (input: { name: string; code?: string }) => CountryRecord;
  onCreateCityRef?: (input: { countryId: string; name: string }) => CityRecord;
  onCreateMeetingPointRef?: (input: {
    countryId?: string;
    cityId: string;
    name: string;
    pointType?: 'meeting_point' | 'site' | 'both';
  }) => MeetingPointRecord;
  onNavigate: (key: NavigationItemKey) => void;
  onSetPreselectedProfileForAsset?: (profile: PersonProfile) => void;
  initialBlock?: AdditionBlockId;
  initialPersonPreset?: PersonRolePresetId;
  presetSeed?: number;
}

export const AdditionsHubView: React.FC<AdditionsHubViewProps> = ({
  currentUser,
  activities,
  trips,
  equipments,
  equipmentTypes,
  equipmentProperties,
  pricingProperties,
  specGroups,
  categoryRecords,
  partners,
  personProfiles,
  logisticsVehicles,
  equipmentUnitKinds,
  manufacturers,
  manufacturerModels,
  countriesRef,
  citiesRef,
  meetingPointsRef,
  costCatalogRef = [],
  costProfiles,
  onCreateEquipment,
  onSyncEquipmentActivities,
  onCreateVehicle,
  onCreateOrUpdateProfile,
  onCreateCustomer,
  onCreateManagedPersonAccount,
  onSaveCostProfile,
  onSyncCostItemsToLedger,
  onCreateEquipmentUnitKind,
  onCreateManufacturer,
  onCreateManufacturerModel,
  onCreateCountryRef,
  onCreateCityRef,
  onCreateMeetingPointRef,
  onNavigate,
  onSetPreselectedProfileForAsset,
  initialBlock,
  initialPersonPreset,
  presetSeed
}) => {
  const [activeBlock, setActiveBlock] = useState<AdditionBlockId>(initialBlock || 'equipment');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    actionLabel?: string;
    actionNav?: NavigationItemKey;
    secondaryProfile?: PersonProfile;
  } | null>(null);

  // 1) Equipment State (via SharedAssetForm)
  const [eqDraft, setEqDraft] = useState<EquipmentItem | null>(() => ({
    ...buildInitialAssetDraft('equipment', currentUser.name, currentUser.companyName),
    ownerId: currentUser.id
  }));
  const [eqValidationError, setEqValidationError] = useState<string | null>(null);

  // 2) Vehicle State (via SharedAssetForm + SharedVehicleOperationalBlock)
  const [vehDraft, setVehDraft] = useState<EquipmentItem | null>(() => ({
    ...buildInitialAssetDraft('vehicle', currentUser.name, currentUser.companyName),
    ownerId: currentUser.id
  }));
  const [vehValidationError, setVehValidationError] = useState<string | null>(null);
  const [vehCountry, setVehCountry] = useState('مصر');
  const [vehCity, setVehCity] = useState('الغردقة');
  const [vehZone, setVehZone] = useState('الممشى السياحي');
  const [vehDriverName, setVehDriverName] = useState('');
  const [vehDriverPhone, setVehDriverPhone] = useState('');
  const [vehHasAC, setVehHasAC] = useState(true);
  const [vehHasGPS, setVehHasGPS] = useState(true);

  // 3) Person State (Client, Driver, Activity Owner, Equipment Owner, Guide, Rep, Employee)
  const [personPresetId, setPersonPresetId] = useState<PersonRolePresetId>(
    initialPersonPreset || 'customer'
  );

  React.useEffect(() => {
    if (initialBlock) {
      setActiveBlock(initialBlock);
    }
    if (initialPersonPreset) {
      setPersonPresetId(initialPersonPreset);
    }
  }, [initialBlock, initialPersonPreset, presetSeed]);
  const [personName, setPersonName] = useState('');
  const [personPhone, setPersonPhone] = useState('');
  const [personEmail, setPersonEmail] = useState('');
  const [personCompany, setPersonCompany] = useState('');
  const [personNationalityType, setPersonNationalityType] = useState<'egyptian' | 'foreigner'>(
    'egyptian'
  );
  const [personNationalityText, setPersonNationalityText] = useState('ألماني');
  const [personPreferredLanguage, setPersonPreferredLanguage] =
    useState<CustomerLanguageCode>('en');
  const [personTier, setPersonTier] = useState('');
  const [personNotes, setPersonNotes] = useState('');
  const [isSavingPerson, setIsSavingPerson] = useState(false);

  // 4) Operational Cost State (strictly scoped to current subscriber)
  const productCandidates = useMemo(() => {
    const resolveCatLabel = (act: Activity) => {
      const path = (act.categoryPath || []).map((s) => s.trim()).filter(Boolean);
      if (path.length > 0) return path.join(' / ');
      if (act.primaryCategory) return act.primaryCategory;
      return 'عام / بدون فئة محددة';
    };

    const ownedActivities = activities.filter((a) => activityBelongsToOwner(a, currentUser));
    const ownedTrips = trips.filter((t) => tripBelongsToOwner(t, currentUser));
    return [
      ...ownedActivities.map((a) => ({
        id: a.id,
        entityType: 'activity' as CostEntityType,
        name: a.name || 'نشاط بدون اسم',
        city: a.location?.city || '—',
        categoryLabel: resolveCatLabel(a),
        maxPax: Math.max(1, a.maxPax || 8),
        raw: a
      })),
      ...ownedTrips.map((t) => ({
        id: t.id,
        entityType: 'trip' as CostEntityType,
        name: t.name || 'رحلة بدون اسم',
        city: t.location?.city || '—',
        categoryLabel: resolveCatLabel(t),
        maxPax: Math.max(1, t.maxPax || 8),
        raw: t
      }))
    ];
  }, [activities, trips, currentUser]);

  const [costKindFilter, setCostKindFilter] = useState<'all' | CostEntityType>('all');
  const [costProductCategoryFilter, setCostProductCategoryFilter] = useState<string>('ALL');

  const availableCostProductCategories = useMemo(() => {
    const set = new Set<string>();
    productCandidates.forEach((p) => {
      if (costKindFilter !== 'all' && p.entityType !== costKindFilter) return;
      set.add(p.categoryLabel);
    });
    return Array.from(set);
  }, [productCandidates, costKindFilter]);

  const filteredCostProductCandidates = useMemo(() => {
    return productCandidates.filter((p) => {
      if (costKindFilter !== 'all' && p.entityType !== costKindFilter) return false;
      if (costProductCategoryFilter !== 'ALL' && p.categoryLabel !== costProductCategoryFilter) {
        return false;
      }
      return true;
    });
  }, [productCandidates, costKindFilter, costProductCategoryFilter]);

  const [costProductKey, setCostProductKey] = useState<string>(() =>
    productCandidates.length > 0
      ? `${productCandidates[0].entityType}:${productCandidates[0].id}`
      : ''
  );
  const selectedCostProduct = useMemo(() => {
    const pool =
      filteredCostProductCandidates.length > 0 ? filteredCostProductCandidates : productCandidates;
    if (!costProductKey) return pool[0] || null;
    const [t, id] = costProductKey.split(':');
    return pool.find((p) => p.entityType === t && p.id === id) || pool[0] || null;
  }, [costProductKey, filteredCostProductCandidates, productCandidates]);

  const existingCostProfileForSelected = useMemo(() => {
    if (!selectedCostProduct) return undefined;
    return getCostProfilesForEntity(
      costProfiles,
      selectedCostProduct.id,
      selectedCostProduct.entityType
    )[0];
  }, [costProfiles, selectedCostProduct]);

  const [costScope, setCostScope] = useState<CostScope>('internal');
  const [costCategory, setCostCategory] = useState<CostCategory>('crew');
  const [costCatalogRefId, setCostCatalogRefId] = useState<string>('');
  const [costTitle, setCostTitle] = useState('');
  const [costMethod, setCostMethod] = useState<CostCalculationMethod>('fixed_per_run');
  const [costCurrency, setCostCurrency] = useState<CostCurrency>('EGP');
  const [costUnitAmount, setCostUnitAmount] = useState<string>('');
  const [costPerPersonBreakdown, setCostPerPersonBreakdown] = useState<PerPersonCostBreakdown>(() =>
    createEmptyPerPersonBreakdown('EUR', 'EGP')
  );
  const [costAssignedProfileId, setCostAssignedProfileId] = useState<string>('');
  const [costRequiresPickupOnly, setCostRequiresPickupOnly] = useState<boolean>(false);
  const [costDelegateOnly, setCostDelegateOnly] = useState<boolean>(false);
  const [costNotes, setCostNotes] = useState('');
  const [isSavingCost, setIsSavingCost] = useState(false);

  const activeCostRefItems = useMemo(
    () => costCatalogRef.filter((c) => c.scope === costScope && c.isActive),
    [costCatalogRef, costScope]
  );

  const selectedPersonPreset = useMemo(
    () => PERSON_ROLE_PRESETS.find((p) => p.id === personPresetId) || PERSON_ROLE_PRESETS[0],
    [personPresetId]
  );

  const handleSelectBlock = (block: AdditionBlockId) => {
    setActiveBlock(block);
    setFeedback(null);
    setEqValidationError(null);
    setVehValidationError(null);
  };

  // Save Equipment
  const handleSaveEquipmentBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eqDraft || !eqDraft.name.trim()) {
      setFeedback({ type: 'error', text: 'يرجى إدخال اسم المعدة بالعربية أولاً.' });
      return;
    }
    if (
      categoryRecords.length > 0 &&
      (!eqDraft.linkedCategoryIds || eqDraft.linkedCategoryIds.length === 0)
    ) {
      const msg =
        'لابد من اختيار فئة واحدة على الأقل لربط المعدة بها، حتى تظهر تلقائياً في الأنشطة والرحلات.';
      setEqValidationError(msg);
      setFeedback({ type: 'error', text: msg });
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const newItem: EquipmentItem = {
      ...eqDraft,
      id: `EQ-${Date.now().toString().slice(-4)}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      ownerCompanyName: currentUser.companyName,
      createdAt: today,
      updatedAt: today
    };

    onCreateEquipment(newItem);
    if (newItem.linkedActivityIds && newItem.linkedActivityIds.length > 0) {
      onSyncEquipmentActivities?.(newItem.id, newItem.linkedActivityIds);
    }

    setEqValidationError(null);
    setEqDraft({
      ...buildInitialAssetDraft('equipment', currentUser.name, currentUser.companyName),
      ownerId: currentUser.id
    });
    setFeedback({
      type: 'success',
      text: `تمت إضافة المعدة «${newItem.name}» بنجاح وربطها بسجل المعدات.`,
      actionLabel: 'فتح سجل المعدات',
      actionNav: 'activity_equipment_manage'
    });
  };

  // Save Transport Vehicle
  const handleSaveVehicleBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehDraft || !vehDraft.name.trim()) {
      setFeedback({ type: 'error', text: 'يرجى إدخال اسم وسيلة النقل بالعربية أولاً.' });
      return;
    }
    if (!vehDraft.operationalData.serialOrRegistrationNo?.trim()) {
      setFeedback({ type: 'error', text: 'يرجى إدخال رقم اللوحة أو الكود التشغيلي لوسيلة النقل.' });
      return;
    }
    if (
      categoryRecords.length > 0 &&
      (!vehDraft.linkedCategoryIds || vehDraft.linkedCategoryIds.length === 0)
    ) {
      const msg = 'لابد من اختيار فئة واحدة على الأقل لربط وسيلة النقل بها.';
      setVehValidationError(msg);
      setFeedback({ type: 'error', text: msg });
      return;
    }

    const mappedVehicle = mapAssetDraftToLogisticsVehicle({
      draft: vehDraft,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      ownerCompanyName: currentUser.companyName,
      country: vehCountry,
      city: vehCity,
      zone: vehZone,
      driverName: vehDriverName || currentUser.name,
      driverPhone: vehDriverPhone || currentUser.phone,
      hasAC: vehHasAC,
      hasGPS: vehHasGPS,
      fallbackCity: 'الغردقة'
    });

    onCreateVehicle(mappedVehicle);
    setVehValidationError(null);
    setVehDraft({
      ...buildInitialAssetDraft('vehicle', currentUser.name, currentUser.companyName),
      ownerId: currentUser.id
    });
    setVehDriverName('');
    setVehDriverPhone('');
    setFeedback({
      type: 'success',
      text: `تمت إضافة وسيلة النقل «${mappedVehicle.name}» (${mappedVehicle.plateOrCode}) إلى أسطول اللوجستيات.`,
      actionLabel: 'عرض سجل وسائل النقل',
      actionNav: 'logistics_manage'
    });
  };

  // Save Person
  const handleSavePersonBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = personName.trim();
    const cleanPhone = personPhone.trim();
    if (!cleanName) {
      setFeedback({ type: 'error', text: 'يرجى إدخال اسم الشخص الكامل.' });
      return;
    }
    if (!cleanPhone) {
      setFeedback({ type: 'error', text: 'يرجى إدخال رقم الهاتف للتعريف والمطابقة.' });
      return;
    }

    setIsSavingPerson(true);
    setFeedback(null);
    try {
      const preset = selectedPersonPreset;

      if (preset.targetKind === 'customer') {
        const resolvedNat =
          personNationalityType === 'egyptian'
            ? 'مصر'
            : personNationalityText.trim() || 'جنسية أجنبية';
        const resolvedLang: CustomerLanguageCode =
          personNationalityType === 'egyptian'
            ? 'ar'
            : personPreferredLanguage === 'ar'
              ? 'en'
              : personPreferredLanguage;
        onCreateCustomer({
          name: cleanName,
          phone: cleanPhone,
          nationality: resolvedNat,
          preferredLanguage: resolvedLang
        });
        setPersonName('');
        setPersonPhone('');
        setPersonEmail('');
        setPersonCompany('');
        setPersonPreferredLanguage('en');
        setPersonNotes('');
        setFeedback({
          type: 'success',
          text: `تم تسجيل العميل «${cleanName}» (${resolvedNat}) في سجل عملاء الشركة والحجوزات.`,
          actionLabel: 'إدارة المستخدمين',
          actionNav: 'user_management'
        });
        return;
      }

      let linkedUserId: string | undefined;
      if (
        preset.targetKind === 'managed_user_and_profile' &&
        preset.fixedRole &&
        preset.subscriptionType
      ) {
        const createdAccount = onCreateManagedPersonAccount({
          personName: cleanName,
          phone: cleanPhone,
          email: personEmail.trim() || undefined,
          companyName: personCompany.trim() || currentUser.companyName,
          fixedRole: preset.fixedRole,
          subscriptionType: preset.subscriptionType
        });
        linkedUserId = createdAccount.userId;
      }

      const savedProfile = await onCreateOrUpdateProfile({
        name: cleanName,
        companyName: personCompany.trim() || currentUser.companyName || preset.defaultTier,
        phone: cleanPhone,
        email: personEmail.trim() || undefined,
        tier: personTier.trim() || preset.defaultTier,
        roles: preset.profileRoles,
        notes: personNotes.trim() || `تمت إضافته من مركز الإضافات بصفة: ${preset.title}`,
        linkedUserId
      });

      setPersonName('');
      setPersonPhone('');
      setPersonEmail('');
      setPersonCompany('');
      setPersonTier('');
      setPersonNotes('');

      setFeedback({
        type: 'success',
        text: `تم إنشاء الملف الشخصي لـ «${savedProfile.name}» بصفة (${preset.title}) بنجاح.`,
        actionLabel: 'فتح الملفات الشخصية',
        actionNav: 'person_profiles',
        secondaryProfile: savedProfile
      });
    } finally {
      setIsSavingPerson(false);
    }
  };

  // Save Operational Cost
  const handleSaveOperationalCostBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCostProduct) {
      setFeedback({
        type: 'error',
        text: 'لا يوجد نشاط أو رحلة متاحة لربط التكلفة التشغيلية بها. أنشئ نشاطاً أو رحلة أولاً.'
      });
      return;
    }
    const cleanTitle = costTitle.trim();
    if (!cleanTitle) {
      setFeedback({ type: 'error', text: 'يرجى اختيار أو كتابة اسم بند التكلفة التشغيلية.' });
      return;
    }
    const unitAmt = Number(costUnitAmount) || 0;
    if (costMethod === 'fixed_per_run' && (!Number.isFinite(unitAmt) || unitAmt <= 0)) {
      setFeedback({
        type: 'error',
        text: 'يرجى إدخال التكلفة الإجمالية للرحلة بقيمة أكبر من صفر.'
      });
      return;
    }
    if (
      costMethod === 'per_person' &&
      !hasPerPersonConfiguredRates(costPerPersonBreakdown)
    ) {
      setFeedback({
        type: 'error',
        text: 'يرجى إدخال تكلفة الفرد لفئة واحدة على الأقل (مصري أو أجنبي).'
      });
      return;
    }

    setIsSavingCost(true);
    setFeedback(null);
    try {
      const rate = existingCostProfileForSelected?.eurToEgpRate || 52;
      const pax =
        existingCostProfileForSelected?.defaultExpectedPax || selectedCostProduct.maxPax || 6;
      const assignedProfile = personProfiles.find((p) => p.id === costAssignedProfileId);
      const matchedRef = costCatalogRef.find((r) => r.id === costCatalogRefId);

      const newItem: OperationalCostLineItem = {
        id: `oci-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5)}`,
        scope: costScope,
        category: matchedRef ? matchedRef.baseCategory : costCategory,
        catalogRefId: matchedRef?.id,
        catalogRefName: matchedRef?.name,
        title: cleanTitle,
        calculationMethod: costMethod,
        currency: costCurrency,
        unitAmount: costMethod === 'fixed_per_run' ? unitAmt : 0,
        quantity: 1,
        unitLabel:
          costMethod === 'per_person' ? 'فرد' : COST_CATEGORY_META[costCategory].defaultUnitLabel,
        perPersonBreakdown: costMethod === 'per_person' ? costPerPersonBreakdown : undefined,
        assignedProfileId: assignedProfile?.id,
        assignedProfileName: assignedProfile?.name,
        requiresPickupOnly: costCategory === 'transport' ? costRequiresPickupOnly : undefined,
        delegateBookingOnly: costCategory === 'reps' ? costDelegateOnly : undefined,
        notes: costNotes.trim() || undefined
      };

      const prevItems = existingCostProfileForSelected?.items || [];
      const nextItems = [...prevItems, newItem];

      onSaveCostProfile({
        id: existingCostProfileForSelected?.id,
        profileName: existingCostProfileForSelected?.profileName,
        effectiveDate:
          existingCostProfileForSelected?.effectiveDate ||
          new Date().toISOString().slice(0, 10),
        effectiveEndDate: existingCostProfileForSelected?.effectiveEndDate,
        linkedEntities: existingCostProfileForSelected?.linkedEntities || [
          {
            entityId: selectedCostProduct.id,
            entityType: selectedCostProduct.entityType,
            entityName: selectedCostProduct.name
          }
        ],
        entityId: existingCostProfileForSelected?.entityId || selectedCostProduct.id,
        entityType: existingCostProfileForSelected?.entityType || selectedCostProduct.entityType,
        entityName: existingCostProfileForSelected?.entityName || selectedCostProduct.name,
        eurToEgpRate: rate,
        defaultExpectedPax: pax,
        depositSettlementMode:
          existingCostProfileForSelected?.depositSettlementMode || 'proportional',
        items: nextItems,
        actualRuns: existingCostProfileForSelected?.actualRuns || [],
        notes: existingCostProfileForSelected?.notes
      });

      if (assignedProfile && onSyncCostItemsToLedger) {
        const fixedImpactEGP =
          costMethod === 'fixed_per_run'
            ? computeLineItemCostEGP(newItem, 1, 0, rate)
            : 0;
        await onSyncCostItemsToLedger({
          entityId: selectedCostProduct.id,
          entityName: selectedCostProduct.name,
          computedItems: [{ item: newItem, impactEGP: fixedImpactEGP }]
        });
      }

      setCostTitle('');
      setCostCatalogRefId('');
      setCostUnitAmount('');
      setCostPerPersonBreakdown(createEmptyPerPersonBreakdown('EUR'));
      setCostNotes('');
      setCostAssignedProfileId('');

      setFeedback({
        type: 'success',
        text: `تمت إضافة بند «${newItem.title}» إلى التكلفة التشغيلية لـ «${selectedCostProduct.name}» بنجاح.`,
        actionLabel: 'فتح حاسبة التكلفة التشغيلية',
        actionNav: 'operational_costs'
      });
    } finally {
      setIsSavingCost(false);
    }
  };

  const BLOCK_CARDS: Array<{
    id: AdditionBlockId;
    title: string;
    subtitle: string;
    metricLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    accentText: string;
    accentIconBg: string;
  }> = [
    {
      id: 'equipment',
      title: 'إضافة معدة',
      subtitle: 'معدات بحرية، غوص، سفاري، وباتش باجي بالاسم المزدوج والتسعير',
      metricLabel: `${equipments.length} معدة مسجلة`,
      icon: Wrench,
      accentText: 'text-amber-300',
      accentIconBg: 'bg-amber-500/15 border-amber-500/30 text-amber-400'
    },
    {
      id: 'vehicle',
      title: 'إضافة وسيلة نقل',
      subtitle: 'أتوبيسات، فانات، سيارات ليموزين، أو لنشات مع السائق والمنطقة',
      metricLabel: `${logisticsVehicles.length} وسيلة نقل`,
      icon: Truck,
      accentText: 'text-emerald-300',
      accentIconBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
    },
    {
      id: 'person',
      title: 'إضافة شخص',
      subtitle: 'عميل، سائق، صاحب نشاط، صاحب معدة، مندوب مبيعات، أو مرشد',
      metricLabel: `${personProfiles.length} ملف شخصي`,
      icon: UserPlus,
      accentText: 'text-cyan-300',
      accentIconBg: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400'
    },
    {
      id: 'operational_cost',
      title: 'إضافة تكلفة تشغيلية',
      subtitle: 'وقود، طاقم داخلي، نقل خارجي، أو عمولات مربوطة بنشاط أو رحلة',
      metricLabel: `${costProfiles.length} ملف تكلفة`,
      icon: Coins,
      accentText: 'text-rose-300',
      accentIconBg: 'bg-rose-500/15 border-rose-500/30 text-rose-400'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>مركز الإدخال السريع</span>
            <span aria-hidden="true">·</span>
            <span>تجهيز الأصول والأفراد والتكاليف من شاشة واحدة</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
            <FolderPlus className="w-6 h-6 text-cyan-400 shrink-0" />
            <span>الإضافات</span>
          </h1>
        </div>

        {/* Quick launcher links for Activities & Trips alongside the 4 embedded blocks */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('activity_add')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/50 text-xs font-bold text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-cyan-400" />
            <span>+ إضافة نشاط</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('trip_add')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 text-xs font-bold text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ActivityIcon className="w-4 h-4 text-emerald-400" />
            <span>+ إنشاء رحلة</span>
          </button>
        </div>
      </div>

      {/* Interactive Blocks Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {BLOCK_CARDS.map((card) => {
          const Icon = card.icon;
          const isActive = activeBlock === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleSelectBlock(card.id)}
              className={`text-right rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                isActive
                  ? 'bg-slate-900 border-cyan-500/70 ring-1 ring-cyan-500/30'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.accentIconBg}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {card.metricLabel}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className={`text-base font-bold ${
                      isActive ? 'text-white' : 'text-slate-100'
                    }`}
                  >
                    {card.title}
                  </h2>
                  <ArrowLeft
                    className={`w-4 h-4 transition-transform ${
                      isActive ? 'text-cyan-400' : 'text-slate-600'
                    }`}
                  />
                </div>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  {card.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
              : 'bg-rose-950/60 border-rose-700/60 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${
                feedback.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
              }`}
            />
            <span>{feedback.text}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {feedback.secondaryProfile && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const prof = feedback.secondaryProfile!;
                    onSetPreselectedProfileForAsset?.(prof);
                    setEqDraft({
                      ...buildInitialAssetDraft('equipment', prof.name, prof.companyName),
                      ownerId: currentUser.id,
                      ownershipType: 'partner_shared',
                      partnerId: prof.id,
                      partnerName: prof.name,
                      partnerCompanyName: prof.companyName,
                      ownershipDetails: `شريك تشغيل: ${prof.name} (${prof.companyName})`,
                      personCustody:
                        prof.subscriptionStatus === 'external_pending' ||
                        prof.subscriptionStatus === 'claim_requested' ||
                        prof.subscriptionStatus === 'subscribed_isolated'
                          ? {
                              personProfileId: prof.id,
                              personName: prof.name,
                              personStatus: prof.subscriptionStatus,
                              addedByUserId: currentUser.id,
                              addedByUserName: currentUser.name
                            }
                          : undefined
                    });
                    setActiveBlock('equipment');
                    setFeedback(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  + إضافة معدة له
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const prof = feedback.secondaryProfile!;
                    onSetPreselectedProfileForAsset?.(prof);
                    setVehDraft({
                      ...buildInitialAssetDraft('vehicle', prof.name, prof.companyName),
                      ownerId: currentUser.id,
                      ownershipType: 'partner_shared',
                      partnerId: prof.id,
                      partnerName: prof.name,
                      partnerCompanyName: prof.companyName,
                      ownershipDetails: `سائق / شريك نقل: ${prof.name} (${prof.companyName})`,
                      personCustody:
                        prof.subscriptionStatus === 'external_pending' ||
                        prof.subscriptionStatus === 'claim_requested' ||
                        prof.subscriptionStatus === 'subscribed_isolated'
                          ? {
                              personProfileId: prof.id,
                              personName: prof.name,
                              personStatus: prof.subscriptionStatus,
                              addedByUserId: currentUser.id,
                              addedByUserName: currentUser.name
                            }
                          : undefined
                    });
                    setVehDriverName(prof.name);
                    setVehDriverPhone(prof.phone);
                    setActiveBlock('vehicle');
                    setFeedback(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-300 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  + إضافة وسيلة نقل له
                </button>
              </>
            )}
            {feedback.actionNav && feedback.actionLabel && (
              <button
                type="button"
                onClick={() => onNavigate(feedback.actionNav!)}
                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {feedback.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
              aria-label="إغلاق التنبيه"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Active Workspace Section */}
      {activeBlock === 'equipment' && eqDraft && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Wrench className="w-5 h-5 text-amber-400" />
                <span>نموذج إضافة معدة جديدة</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                يتضمن الاسم والوصف بالعربية والإنجليزية تحت بعض مع زر الترجمة الفورية والصور والتسعير.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('activity_equipment_manage')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              عرض كافة المعدات ({equipments.length})
            </button>
          </div>

          <SharedAssetForm
            domainMode="equipment"
            editingEquipment={eqDraft}
            setEditingEquipment={setEqDraft}
            isNewMode={true}
            activities={activities}
            equipmentTypes={equipmentTypes}
            equipmentProperties={equipmentProperties}
            pricingProperties={pricingProperties}
            specGroups={specGroups}
            categoryRecords={categoryRecords}
            categoryValidationError={eqValidationError}
            onClearCategoryValidationError={() => setEqValidationError(null)}
            currentUser={currentUser}
            partners={partners}
            personProfiles={personProfiles}
            onOpenPartnersRegistry={() => handleSelectBlock('person')}
            equipmentUnitKinds={equipmentUnitKinds}
            manufacturers={manufacturers}
            manufacturerModels={manufacturerModels}
            onCreateEquipmentUnitKind={onCreateEquipmentUnitKind}
            onCreateManufacturer={onCreateManufacturer}
            onCreateManufacturerModel={onCreateManufacturerModel}
            submitLabel="حفظ وإضافة المعدة"
            cancelLabel="إعادة تعيين الحقول"
            onSubmit={handleSaveEquipmentBlock}
            onCancel={() => {
              setEqDraft({
                ...buildInitialAssetDraft('equipment', currentUser.name, currentUser.companyName),
                ownerId: currentUser.id
              });
              setEqValidationError(null);
              setFeedback(null);
            }}
          />
        </section>
      )}

      {activeBlock === 'vehicle' && vehDraft && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-400" />
                <span>نموذج إضافة وسيلة نقل جديدة</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                تسجيل وسيلة النقل بالاسم المزدوج والوصف، اللوحة، السائق، النطاق الجغرافي، والتجهيزات.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('logistics_manage')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              عرض أسطول النقل ({logisticsVehicles.length})
            </button>
          </div>

          <SharedAssetForm
            domainMode="vehicle"
            editingEquipment={vehDraft}
            setEditingEquipment={setVehDraft}
            isNewMode={true}
            activities={activities}
            equipmentTypes={equipmentTypes}
            equipmentProperties={equipmentProperties}
            pricingProperties={pricingProperties}
            specGroups={specGroups}
            categoryRecords={categoryRecords}
            categoryValidationError={vehValidationError}
            onClearCategoryValidationError={() => setVehValidationError(null)}
            currentUser={currentUser}
            partners={partners}
            personProfiles={personProfiles}
            onOpenPartnersRegistry={() => handleSelectBlock('person')}
            equipmentUnitKinds={equipmentUnitKinds}
            manufacturers={manufacturers}
            manufacturerModels={manufacturerModels}
            onCreateEquipmentUnitKind={onCreateEquipmentUnitKind}
            onCreateManufacturer={onCreateManufacturer}
            onCreateManufacturerModel={onCreateManufacturerModel}
            extraTechnicalSection={
              <SharedVehicleOperationalBlock
                country={vehCountry}
                city={vehCity}
                zone={vehZone}
                driverName={vehDriverName}
                driverPhone={vehDriverPhone}
                hasAC={vehHasAC}
                hasGPS={vehHasGPS}
                onChangeCountry={(nextCountry, resetCity) => {
                  setVehCountry(nextCountry);
                  setVehCity(resetCity ?? '');
                  setVehZone('');
                }}
                onChangeCity={setVehCity}
                onChangeZone={setVehZone}
                onChangeDriverName={setVehDriverName}
                onChangeDriverPhone={setVehDriverPhone}
                onChangeHasAC={setVehHasAC}
                onChangeHasGPS={setVehHasGPS}
                countriesRef={countriesRef}
                citiesRef={citiesRef}
                meetingPointsRef={meetingPointsRef}
                onCreateCountryRef={onCreateCountryRef}
                onCreateCityRef={onCreateCityRef}
                onCreateMeetingPointRef={onCreateMeetingPointRef}
                className="pt-3 border-t border-slate-800/80"
              />
            }
            submitLabel="حفظ وإضافة وسيلة النقل"
            cancelLabel="إعادة تعيين الحقول"
            onSubmit={handleSaveVehicleBlock}
            onCancel={() => {
              setVehDraft({
                ...buildInitialAssetDraft('vehicle', currentUser.name, currentUser.companyName),
                ownerId: currentUser.id
              });
              setVehValidationError(null);
              setVehDriverName('');
              setVehDriverPhone('');
              setFeedback(null);
            }}
          />
        </section>
      )}

      {activeBlock === 'person' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-cyan-400" />
                <span>إضافة شخص جديد (عميل · سائق · صاحب نشاط · معدة · مندوب)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                اختر نوع الشخص أو صفته التشغيلية لتعبئة بياناته وربطه بالمنصة أو سجل الشركاء والعملاء.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('person_profiles')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              فتح سجل الملفات الشخصية ({personProfiles.length})
            </button>
          </div>

          <form onSubmit={handleSavePersonBlock} className="space-y-6">
            {/* Step 1: Choose Person Type */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-300 block">
                1. اختر صفة / نوع الشخص
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {PERSON_ROLE_PRESETS.map((preset) => {
                  const selected = personPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setPersonPresetId(preset.id)}
                      className={`text-right p-3.5 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'bg-cyan-600/15 border-cyan-500/70 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold">{preset.title}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        {preset.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Person Form Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 block">
                  الاسم الكامل <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="مثال: محمود حسن عبد الله"
                  className="w-full min-h-[42px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 block">
                  رقم الهاتف / الواتساب <span className="text-rose-400">*</span>
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={personPhone}
                  onChange={(e) => setPersonPhone(e.target.value)}
                  placeholder="+2010XXXXXXXX"
                  className="w-full min-h-[42px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white font-mono placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {selectedPersonPreset.targetKind === 'customer' ? (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 block">
                      فئة جنسية العميل (لتحديد عملة السعر تلقائياً)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPersonNationalityType('egyptian')}
                        className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                          personNationalityType === 'egyptian'
                            ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-300'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        مصري (ج.م EGP)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPersonNationalityType('foreigner')}
                        className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                          personNationalityType === 'foreigner'
                            ? 'bg-cyan-600/20 border-cyan-500/60 text-cyan-300'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        أجنبي (يورو EUR)
                      </button>
                    </div>
                  </div>

                  {personNationalityType === 'foreigner' && (
                    <>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-300 block">
                          الدولة / الجنسية
                        </label>
                        <input
                          type="text"
                          value={personNationalityText}
                          onChange={(e) => setPersonNationalityText(e.target.value)}
                          placeholder="ألماني / إنجليزي / إيطالي..."
                          className="w-full min-h-[42px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-300 block">
                          لغة العميل (إنجليزي - ألماني - روسي) *
                        </label>
                        <select
                          value={personPreferredLanguage === 'ar' ? 'en' : personPreferredLanguage}
                          onChange={(e) =>
                            setPersonPreferredLanguage(normalizeCustomerLanguage(e.target.value))
                          }
                          className="w-full min-h-[42px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                        >
                          {CUSTOMER_LANGUAGE_OPTIONS.map((opt) => (
                            <option key={opt.code} value={opt.code}>
                              {opt.labelAr}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 block">
                      اسم الشركة / النشاط / الأسطول
                    </label>
                    <input
                      type="text"
                      value={personCompany}
                      onChange={(e) => setPersonCompany(e.target.value)}
                      placeholder="مثال: شركة البحر الأحمر للنقل السياحي"
                      className="w-full min-h-[42px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 block">
                      البريد الإلكتروني (اختياري)
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      value={personEmail}
                      onChange={(e) => setPersonEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full min-h-[42px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white font-mono placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 block">
                      الصفة التفصيلية / التصنيف (اختياري)
                    </label>
                    <input
                      type="text"
                      value={personTier}
                      onChange={(e) => setPersonTier(e.target.value)}
                      placeholder={selectedPersonPreset.defaultTier}
                      className="w-full min-h-[42px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-slate-300 block">
                      ملاحظات التعاقد والتشغيل (اختياري)
                    </label>
                    <textarea
                      rows={3}
                      value={personNotes}
                      onChange={(e) => setPersonNotes(e.target.value)}
                      placeholder="تفاصيل الاتفاق، أوقات التوافر، رقم الرخصة أو المنطقة..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setPersonName('');
                  setPersonPhone('');
                  setPersonEmail('');
                  setPersonCompany('');
                  setPersonTier('');
                  setPersonNotes('');
                  setFeedback(null);
                }}
                className="min-h-[42px] px-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إفراغ الحقول
              </button>
              <button
                type="submit"
                disabled={isSavingPerson}
                className="min-h-[42px] px-6 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {isSavingPerson
                    ? 'جاري الحفظ...'
                    : `حفظ وإضافة (${selectedPersonPreset.title})`}
                </span>
              </button>
            </div>
          </form>
        </section>
      )}

      {activeBlock === 'operational_cost' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Coins className="w-5 h-5 text-rose-400" />
                <span>إضافة بند تكلفة تشغيلية جديد</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                أضف مصروفاً داخلياً (طاقم، وقود، رسوم مارينا) أو تكلفة خارجية (سائق، عمولة مندوب، معدة شريك) واربطها بالنشاط أو الرحلة.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('operational_costs')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              فتح حاسبة التكاليف الكاملة ({costProfiles.length})
            </button>
          </div>

          {productCandidates.length === 0 ? (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center space-y-3">
              <p className="text-sm text-slate-300 font-semibold">
                لا توجد أنشطة أو رحلات مسجلة حالياً لربط التكلفة التشغيلية بها.
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('activity_add')}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                >
                  + إضافة نشاط جديد
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('trip_add')}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  + إنشاء رحلة
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveOperationalCostBlock} className="space-y-6">
              {/* Step 1: Select Activity/Trip Category -> Registered Subscriber Product */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-cyan-300">
                    1) اختيار الفئة والنشاط / الرحلة المسجلة باسم المشترك فقط ({productCandidates.length})
                  </span>
                  <div className="inline-flex bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-[11px]">
                    {(
                      [
                        { id: 'all', label: 'الكل' },
                        { id: 'activity', label: 'الأنشطة' },
                        { id: 'trip', label: 'الرحلات' }
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setCostKindFilter(opt.id);
                          setCostProductCategoryFilter('ALL');
                        }}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                          costKindFilter === opt.id
                            ? 'bg-cyan-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 block">
                      فئة النشاط أو الرحلة
                    </label>
                    <select
                      value={costProductCategoryFilter}
                      onChange={(e) => {
                        const nextCat = e.target.value;
                        setCostProductCategoryFilter(nextCat);
                        const firstMatch = productCandidates.find(
                          (p) =>
                            (costKindFilter === 'all' || p.entityType === costKindFilter) &&
                            (nextCat === 'ALL' || p.categoryLabel === nextCat)
                        );
                        if (firstMatch) {
                          setCostProductKey(`${firstMatch.entityType}:${firstMatch.id}`);
                        }
                      }}
                      className="w-full min-h-[42px] bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                    >
                      <option value="ALL">
                        جميع الفئات المسجلة ({availableCostProductCategories.length})
                      </option>
                      {availableCostProductCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 block">
                      اسم النشاط / الرحلة المسجلة <span className="text-rose-400">*</span>
                    </label>
                    <select
                      value={
                        selectedCostProduct
                          ? `${selectedCostProduct.entityType}:${selectedCostProduct.id}`
                          : costProductKey
                      }
                      onChange={(e) => setCostProductKey(e.target.value)}
                      className="w-full min-h-[42px] bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                    >
                      {filteredCostProductCandidates.map((cand) => (
                        <option key={`${cand.entityType}:${cand.id}`} value={`${cand.entityType}:${cand.id}`}>
                          {cand.entityType === 'activity' ? 'نشاط' : 'رحلة'} — {cand.name} ({cand.city})
                        </option>
                      ))}
                    </select>
                    {existingCostProfileForSelected && (
                      <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                        يحتوي حالياً على {existingCostProfileForSelected.items.length} بنود مسجلة
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Step 2: Internal (Owner) vs External (Partners) Cost Scope */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">
                    2) نطاق التكلفة (داخلية أم شركاء خارجيون)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCostScope('internal');
                        setCostCategory('crew');
                        setCostCatalogRefId('');
                        setCostMethod('fixed_per_run');
                      }}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        costScope === 'internal'
                          ? 'bg-cyan-600/20 border-cyan-500/60 text-cyan-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div>{COST_SCOPE_LABELS.internal}</div>
                      <div className="text-[10px] font-normal text-slate-400">تخص صاحب النشاط</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCostScope('external');
                        setCostCategory('transport');
                        setCostCatalogRefId('');
                        setCostMethod('fixed_per_run');
                      }}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        costScope === 'external'
                          ? 'bg-amber-600/20 border-amber-500/60 text-amber-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div>{COST_SCOPE_LABELS.external}</div>
                      <div className="text-[10px] font-normal text-slate-400">مندوب · سائق · صاحب معدة</div>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">
                    أساس احتساب التكلفة (على بندين)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCostMethod('fixed_per_run')}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        costMethod === 'fixed_per_run'
                          ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div>على مستوى الرحلة</div>
                      <div className="text-[10px] font-normal text-slate-400">تكلفة إجمالية بدون عدد</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCostMethod('per_person')}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        costMethod === 'per_person'
                          ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div>بالفرد</div>
                      <div className="text-[10px] font-normal text-slate-400">
                        تكلفة الفرد فقط قبل الرحلة (مصري وأجنبي)
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              {/* Unified Master Reference Items / Partner Types */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 block">
                  {costScope === 'internal'
                    ? 'بند صاحب النشاط (مستدعى من إدارة المرجع)'
                    : 'نوع الشريك (مستدعى من إدارة المرجع)'}
                </label>
                {activeCostRefItems.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {activeCostRefItems.map((refItem) => {
                      const active = costCatalogRefId === refItem.id;
                      return (
                        <button
                          key={refItem.id}
                          type="button"
                          onClick={() => {
                            setCostCatalogRefId(refItem.id);
                            setCostCategory(refItem.baseCategory);
                            setCostTitle(refItem.name);
                          }}
                          className={`p-3 rounded-xl border text-right text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-cyan-600/15 border-cyan-500/60 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="truncate">{refItem.name}</div>
                          {refItem.description && (
                            <div className="text-[11px] font-normal text-slate-400 mt-0.5 truncate">
                              {refItem.description}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(costScope === 'internal'
                      ? INTERNAL_COST_CATEGORIES
                      : EXTERNAL_COST_CATEGORIES
                    ).map((cat) => {
                      const meta = COST_CATEGORY_META[cat];
                      const active = costCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setCostCategory(cat);
                          }}
                          className={`p-3 rounded-xl border text-right text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-cyan-600/15 border-cyan-500/60 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div>{meta.label}</div>
                          <div className="text-[11px] font-normal text-slate-400 mt-0.5 truncate">
                            {meta.placeholder}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Main Cost Item Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">
                    اسم / بيان البند <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={costTitle}
                    onChange={(e) => setCostTitle(e.target.value)}
                    placeholder={COST_CATEGORY_META[costCategory].placeholder}
                    className="w-full min-h-[42px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">
                    {costScope === 'external'
                      ? 'الشريك المستفيد (مندوب / سائق / صاحب معدة)'
                      : 'ربط بحساب مشرف أو موظف (اختياري)'}
                  </label>
                  <select
                    value={costAssignedProfileId}
                    onChange={(e) => setCostAssignedProfileId(e.target.value)}
                    className="w-full min-h-[42px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="">بدون ربط بحساب شخص محدد</option>
                    {personProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.companyName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Identical Trip-level / Per-Person Pre-Trip Block (Native Currencies) */}
              <SharedCostCalculationBlock
                scope={costScope}
                calculationMethod={costMethod}
                unitAmount={Number(costUnitAmount) || 0}
                currency={costCurrency}
                perPersonBreakdown={costPerPersonBreakdown}
                onChangeUnitAmount={(val) => setCostUnitAmount(val ? String(val) : '')}
                onChangeCurrency={(curr) => setCostCurrency(curr)}
                onChangePerPersonBreakdown={(nextBd) => setCostPerPersonBreakdown(nextBd)}
              />

              {(costCategory === 'transport' || costCategory === 'reps') && (
                <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                  {costCategory === 'transport' && (
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={costRequiresPickupOnly}
                        onChange={(e) => setCostRequiresPickupOnly(e.target.checked)}
                        className="rounded border-slate-700 bg-slate-950 text-cyan-500"
                      />
                      <span>احتساب حصة السائق فقط عند وجود توصيل فعلي بالحجز</span>
                    </label>
                  )}
                  {costCategory === 'reps' && (
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={costDelegateOnly}
                        onChange={(e) => setCostDelegateOnly(e.target.checked)}
                        className="rounded border-slate-700 bg-slate-950 text-cyan-500"
                      />
                      <span>احتساب العمولة فقط للحجوزات القادمة عبر مندوب</span>
                    </label>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 block">
                  ملاحظات البند (اختياري)
                </label>
                <input
                  type="text"
                  value={costNotes}
                  onChange={(e) => setCostNotes(e.target.value)}
                  placeholder="أي ملاحظات مالية أو شروط صرف..."
                  className="w-full min-h-[42px] bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setCostTitle('');
                    setCostCatalogRefId('');
                    setCostUnitAmount('');
                    setCostPerPersonBreakdown(createEmptyPerPersonBreakdown('EUR'));
                    setCostNotes('');
                    setCostAssignedProfileId('');
                    setFeedback(null);
                  }}
                  className="min-h-[42px] px-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  إفراغ الحقول
                </button>
                <button
                  type="submit"
                  disabled={isSavingCost}
                  className="min-h-[42px] px-6 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {isSavingCost
                      ? 'جاري الحفظ...'
                      : 'حفظ بند التكلفة التشغيلية'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
};
