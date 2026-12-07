import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Calculator,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Layers,
  Lock,
  LogIn,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
  UserCheck,
  Users,
  Wallet,
  Wrench
} from 'lucide-react';
import type { AppUser, PartnerPayoutDetails, UserRoleKey } from '../../types/auth';
import type { EquipmentItem, EquipmentTypeDefinition } from '../../types/equipment';
import type { LogisticsVehicle, LogisticsVehicleCategory } from '../../types/logistics';
import {
  mergePartnerRoleRequirements,
  type AboutZanozaProfile,
  type CityRecord,
  type CountryRecord,
  type EquipmentUnitKindItem,
  type ManufacturerModelRecord,
  type ManufacturerRecord,
  type MeetingPointRecord,
  type PartnerCategoryScope,
  type PartnerRoleTypeDefinition
} from '../../types/masterReference';
import type { PartnerDocumentItem } from '../../types/partnerPortal';
import {
  normalizePhoneNumber,
  type PersonProfile,
  type PersonProfileRole
} from '../../types/personProfile';
import {
  buildInitialAboutZanozaProfile,
  buildInitialCitiesRef,
  buildInitialCountriesRef,
  buildInitialEquipmentUnitKinds,
  buildInitialManufacturerModels,
  buildInitialManufacturers,
  buildInitialMeetingPointsRef
} from '../../db/localMasterReferenceDb';
import { DeviceFilePickerButton } from '../shared';

const HERO_MARINA_IMAGE_URL = '/src/assets/images/hero_zanoza_partner_1796458447499.jpg';

export interface PartnerPortalOnboardingPayload {
  token: string;
  user: AppUser;
  selectedRoles: PartnerRoleTypeDefinition[];
  personRoles: PersonProfileRole[];
  country?: string;
  city: string;
  bioNotes: string;
  onboardingFields: Record<string, string>;
  uploadedDocuments: Array<
    Omit<PartnerDocumentItem, 'id' | 'ownerUserId' | 'createdAt' | 'updatedAt' | 'status'>
  >;
  inviteSubscriberId?: string;
  inviteCompanyName?: string;
  payoutDetails?: PartnerPayoutDetails;
  defaultServicePriceEGP?: number;
  createdVehicle?: LogisticsVehicle;
  createdEquipment?: EquipmentItem;
}

interface PartnerWelcomePortalProps {
  aboutZanoza?: AboutZanozaProfile;
  partnerRoleTypes: PartnerRoleTypeDefinition[];
  allPlatformUsers: AppUser[];
  personProfiles: PersonProfile[];
  countriesRef?: CountryRecord[];
  citiesRef?: CityRecord[];
  meetingPointsRef?: MeetingPointRecord[];
  equipmentUnitKinds?: EquipmentUnitKindItem[];
  equipmentTypes?: EquipmentTypeDefinition[];
  manufacturers?: ManufacturerRecord[];
  manufacturerModels?: ManufacturerModelRecord[];
  portalVariantLabel?: string;
  inviteSubscriberId?: string;
  inviteCompanyNameParam?: string;
  preselectedRoleCodes?: string[];
  isAdminPreview?: boolean;
  onExitPortal?: () => void;
  onLoginSuccess: (token: string, user: AppUser) => void;
  onCompletePartnerOnboarding: (payload: PartnerPortalOnboardingPayload) => Promise<void>;
}

interface UploadedDocDraft {
  fileName: string;
  fileDataUrl: string;
  documentNumber: string;
  expiryDate: string;
  notes: string;
}

const SCOPE_LABELS: Record<PartnerCategoryScope, string> = {
  operating_partner: 'Operating Partner · شريك تشغيل',
  service_partner: 'Service Partner · شريك خدمة وأصول',
  platform_subscriber: 'Platform Subscriber · مشترك ومنظم'
};

function resolvePrimaryAuthRoleKey(
  selectedRoles: PartnerRoleTypeDefinition[]
): UserRoleKey {
  const keys = new Set(selectedRoles.map((r) => r.authRoleKey));
  if (keys.has('subscriber_owner')) return 'subscriber_owner';
  if (keys.has('trip_coordinator')) return 'trip_coordinator';
  if (keys.has('equipment_owner')) return 'equipment_owner';
  if (keys.has('driver')) return 'driver';
  if (keys.has('tour_guide')) return 'tour_guide';
  if (keys.has('bazaar_owner')) return 'bazaar_owner';
  if (keys.has('delegate')) return 'delegate';
  return 'driver';
}

function mapUnitKindToLogisticsCategory(
  unitKind?: EquipmentUnitKindItem
): LogisticsVehicleCategory {
  if (!unitKind) return 'limousine_sedan';
  const id = unitKind.id.toLowerCase();
  const name = unitKind.name.toLowerCase();
  if (id.includes('hiace') || name.includes('فان') || name.includes('هاي إس')) return 'hiace_van';
  if (id.includes('coaster') || name.includes('كوستر') || name.includes('ميني باص'))
    return 'coaster_minibus';
  if (id.includes('tourist-bus') || name.includes('أتوبيس')) return 'tourist_bus';
  if (id.includes('4x4') || name.includes('رباعي') || name.includes('4x4')) return 'suv_4x4';
  if (id.includes('boat') || name.includes('قارب') || name.includes('لنش')) return 'boat_shuttle';
  return 'limousine_sedan';
}

const CURRENT_YEAR = new Date().getFullYear();
const STANDARD_MODEL_YEARS = Array.from({ length: 24 }, (_, idx) => String(CURRENT_YEAR + 1 - idx));

export const PartnerWelcomePortal: React.FC<PartnerWelcomePortalProps> = ({
  aboutZanoza,
  partnerRoleTypes,
  allPlatformUsers,
  personProfiles,
  countriesRef,
  citiesRef,
  meetingPointsRef,
  equipmentUnitKinds,
  equipmentTypes = [],
  manufacturers,
  manufacturerModels,
  portalVariantLabel = 'Service & Operating Partner Portal',
  inviteSubscriberId,
  inviteCompanyNameParam,
  preselectedRoleCodes = [],
  isAdminPreview = false,
  onExitPortal,
  onLoginSuccess,
  onCompletePartnerOnboarding
}) => {
  const companyProfile = useMemo(
    () => aboutZanoza || buildInitialAboutZanozaProfile(),
    [aboutZanoza]
  );

  // Strict Unified Master Reference Sources
  const masterCountries = useMemo(
    () =>
      (countriesRef && countriesRef.length > 0 ? countriesRef : buildInitialCountriesRef()).filter(
        (c) => c.isActive !== false
      ),
    [countriesRef]
  );
  const masterCities = useMemo(
    () =>
      (citiesRef && citiesRef.length > 0 ? citiesRef : buildInitialCitiesRef()).filter(
        (c) => c.isActive !== false
      ),
    [citiesRef]
  );
  const masterMeetingPoints = useMemo(
    () =>
      (meetingPointsRef && meetingPointsRef.length > 0
        ? meetingPointsRef
        : buildInitialMeetingPointsRef()
      ).filter((m) => m.isActive !== false),
    [meetingPointsRef]
  );
  const masterUnitKinds = useMemo(
    () =>
      (equipmentUnitKinds && equipmentUnitKinds.length > 0
        ? equipmentUnitKinds
        : buildInitialEquipmentUnitKinds()
      ).filter((u) => u.isActive !== false),
    [equipmentUnitKinds]
  );
  const masterManufacturers = useMemo(
    () =>
      (manufacturers && manufacturers.length > 0
        ? manufacturers
        : buildInitialManufacturers()
      ).filter((m) => m.isActive !== false),
    [manufacturers]
  );
  const masterManufacturerModels = useMemo(
    () =>
      (manufacturerModels && manufacturerModels.length > 0
        ? manufacturerModels
        : buildInitialManufacturerModels()
      ).filter((m) => m.isActive !== false),
    [manufacturerModels]
  );

  const vehicleUnitKinds = useMemo(
    () => masterUnitKinds.filter((u) => u.domainScope === 'logistics'),
    [masterUnitKinds]
  );
  const equipmentOnlyUnitKinds = useMemo(
    () => masterUnitKinds.filter((u) => u.domainScope === 'equipment'),
    [masterUnitKinds]
  );

  const activeBenefits = useMemo(
    () =>
      [...(companyProfile.benefits || [])]
        .filter((b) => b.isActive)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [companyProfile.benefits]
  );

  const activeRoles = useMemo(
    () =>
      [...partnerRoleTypes]
        .filter((r) => r.isActive)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [partnerRoleTypes]
  );

  const invitingUser = useMemo(() => {
    if (!inviteSubscriberId) return undefined;
    return allPlatformUsers.find((u) => u.id === inviteSubscriberId);
  }, [allPlatformUsers, inviteSubscriberId]);

  const effectiveInviteCompanyName =
    invitingUser?.companyName ||
    inviteCompanyNameParam ||
    (inviteSubscriberId ? 'أحد شركاء المنصة المعتمدين' : '');

  // Strictly show ONLY Company Description + Benefits + Registration CTA on entry.
  // Role choices ("من أنت؟") and onboarding/login forms stay hidden until user clicks the button.
  const [showAuthGate, setShowAuthGate] = useState(false);
  const [mode, setMode] = useState<'onboarding' | 'login'>('onboarding');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>(() => {
    if (preselectedRoleCodes.length === 0) return [];
    const lowerSet = new Set(preselectedRoleCodes.map((c) => c.trim().toLowerCase()));
    return activeRoles
      .filter((r) => lowerSet.has(r.code.toLowerCase()) || lowerSet.has(r.id.toLowerCase()))
      .map((r) => r.id);
  });

  // Step 2: Basic Identity & Standardized Geo Reference
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [countryId, setCountryId] = useState<string>(() => masterCountries[0]?.id || 'cnt-eg');
  const [cityId, setCityId] = useState<string>(() => {
    const firstCountryId = masterCountries[0]?.id || 'cnt-eg';
    return (
      masterCities.find((c) => c.countryId === firstCountryId)?.id ||
      masterCities[0]?.id ||
      ''
    );
  });
  const [companyName, setCompanyName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [payoutMethod, setPayoutMethod] = useState<PartnerPayoutDetails['method']>('vodafone_cash');
  const [payoutAccount, setPayoutAccount] = useState('');
  const [bioNotes, setBioNotes] = useState('');
  const [selectedParentCompanyId, setSelectedParentCompanyId] = useState<string>(
    inviteSubscriberId || ''
  );

  const availableOperatingCompanies = useMemo(
    () =>
      allPlatformUsers.filter((u) => {
        const rk = u.roleKey;
        return rk === 'subscriber_owner' || rk === 'platform_admin';
      }),
    [allPlatformUsers]
  );

  const citiesForSelectedCountry = useMemo(() => {
    const matches = masterCities.filter((c) => c.countryId === countryId);
    return matches.length > 0 ? matches : masterCities;
  }, [masterCities, countryId]);

  const selectedCountryRecord = useMemo(
    () => masterCountries.find((c) => c.id === countryId) || masterCountries[0],
    [masterCountries, countryId]
  );
  const selectedCityRecord = useMemo(
    () =>
      citiesForSelectedCountry.find((c) => c.id === cityId) ||
      citiesForSelectedCountry[0] ||
      masterCities[0],
    [citiesForSelectedCountry, cityId, masterCities]
  );
  const city = selectedCityRecord?.name || '';
  const countryName = selectedCountryRecord?.name || '';

  useEffect(() => {
    if (citiesForSelectedCountry.length > 0 && !citiesForSelectedCountry.some((c) => c.id === cityId)) {
      setCityId(citiesForSelectedCountry[0].id);
    }
  }, [citiesForSelectedCountry, cityId]);

  // Step 3: Dynamic Conditional Fields & Documents
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [docDrafts, setDocDrafts] = useState<Record<string, UploadedDocDraft>>({});

  // Initial Vehicle Reference State (Strict Master Reference Selection)
  const [vehicleUnitKindId, setVehicleUnitKindId] = useState<string>(
    () => vehicleUnitKinds[0]?.id || ''
  );
  const [vehicleManufacturerId, setVehicleManufacturerId] = useState<string>('');
  const [vehicleModelId, setVehicleModelId] = useState<string>('');
  const [vehicleModelYear, setVehicleModelYear] = useState<string>(String(CURRENT_YEAR));

  // Initial Equipment Reference State (Strict Master Reference Selection)
  const [equipmentUnitKindId, setEquipmentUnitKindId] = useState<string>(
    () => equipmentOnlyUnitKinds[0]?.id || ''
  );
  const [equipmentTypeId, setEquipmentTypeId] = useState<string>(
    () => equipmentOnlyUnitKinds[0]?.defaultTypeId || equipmentTypes[0]?.id || ''
  );
  const [equipmentManufacturerId, setEquipmentManufacturerId] = useState<string>('');
  const [equipmentModelId, setEquipmentModelId] = useState<string>('');
  const [equipmentModelYear, setEquipmentModelYear] = useState<string>(String(CURRENT_YEAR));

  const [assetCodeOrPlate, setAssetCodeOrPlate] = useState('');
  const [assetCapacity, setAssetCapacity] = useState('4');
  const [defaultServicePriceEGP, setDefaultServicePriceEGP] = useState('350');
  const [deferDocuments, setDeferDocuments] = useState(false);

  // Dependent Master Reference lists for Vehicle
  const selectedVehicleUnitKind = useMemo(
    () => vehicleUnitKinds.find((u) => u.id === vehicleUnitKindId) || vehicleUnitKinds[0],
    [vehicleUnitKinds, vehicleUnitKindId]
  );
  const vehicleManufacturersOptions = useMemo(() => {
    const logisticsEligible = masterManufacturers.filter(
      (m) => m.applicableTo === 'logistics' || m.applicableTo === 'both'
    );
    const kindLinked = logisticsEligible.filter(
      (m) =>
        selectedVehicleUnitKind &&
        (m.linkedUnitKindIds || []).includes(selectedVehicleUnitKind.id)
    );
    return kindLinked.length > 0 ? kindLinked : logisticsEligible;
  }, [masterManufacturers, selectedVehicleUnitKind]);

  useEffect(() => {
    if (
      vehicleManufacturersOptions.length > 0 &&
      !vehicleManufacturersOptions.some((m) => m.id === vehicleManufacturerId)
    ) {
      setVehicleManufacturerId(vehicleManufacturersOptions[0].id);
    }
  }, [vehicleManufacturersOptions, vehicleManufacturerId]);

  const vehicleModelsOptions = useMemo(() => {
    const byMfg = masterManufacturerModels.filter(
      (mdl) =>
        mdl.manufacturerId === vehicleManufacturerId &&
        (mdl.applicableTo === 'logistics' || mdl.applicableTo === 'both')
    );
    const byKind = byMfg.filter(
      (mdl) => selectedVehicleUnitKind && mdl.unitKindId === selectedVehicleUnitKind.id
    );
    return byKind.length > 0 ? byKind : byMfg;
  }, [masterManufacturerModels, vehicleManufacturerId, selectedVehicleUnitKind]);

  useEffect(() => {
    if (
      vehicleModelsOptions.length > 0 &&
      !vehicleModelsOptions.some((mdl) => mdl.id === vehicleModelId)
    ) {
      setVehicleModelId(vehicleModelsOptions[0].id);
    } else if (vehicleModelsOptions.length === 0 && vehicleModelId) {
      setVehicleModelId('');
    }
  }, [vehicleModelsOptions, vehicleModelId]);

  // Dependent Master Reference lists for Equipment
  const selectedEquipmentUnitKind = useMemo(
    () =>
      equipmentOnlyUnitKinds.find((u) => u.id === equipmentUnitKindId) ||
      equipmentOnlyUnitKinds[0],
    [equipmentOnlyUnitKinds, equipmentUnitKindId]
  );
  const equipmentManufacturersOptions = useMemo(() => {
    const eqEligible = masterManufacturers.filter(
      (m) => m.applicableTo === 'equipment' || m.applicableTo === 'both'
    );
    const kindLinked = eqEligible.filter(
      (m) =>
        selectedEquipmentUnitKind &&
        (m.linkedUnitKindIds || []).includes(selectedEquipmentUnitKind.id)
    );
    return kindLinked.length > 0 ? kindLinked : eqEligible;
  }, [masterManufacturers, selectedEquipmentUnitKind]);

  useEffect(() => {
    if (
      equipmentManufacturersOptions.length > 0 &&
      !equipmentManufacturersOptions.some((m) => m.id === equipmentManufacturerId)
    ) {
      setEquipmentManufacturerId(equipmentManufacturersOptions[0].id);
    }
  }, [equipmentManufacturersOptions, equipmentManufacturerId]);

  const equipmentModelsOptions = useMemo(() => {
    const byMfg = masterManufacturerModels.filter(
      (mdl) =>
        mdl.manufacturerId === equipmentManufacturerId &&
        (mdl.applicableTo === 'equipment' || mdl.applicableTo === 'both')
    );
    const byKind = byMfg.filter(
      (mdl) => selectedEquipmentUnitKind && mdl.unitKindId === selectedEquipmentUnitKind.id
    );
    return byKind.length > 0 ? byKind : byMfg;
  }, [masterManufacturerModels, equipmentManufacturerId, selectedEquipmentUnitKind]);

  useEffect(() => {
    if (
      equipmentModelsOptions.length > 0 &&
      !equipmentModelsOptions.some((mdl) => mdl.id === equipmentModelId)
    ) {
      setEquipmentModelId(equipmentModelsOptions[0].id);
    } else if (equipmentModelsOptions.length === 0 && equipmentModelId) {
      setEquipmentModelId('');
    }
  }, [equipmentModelsOptions, equipmentModelId]);

  const selectedVehicleMfg = vehicleManufacturersOptions.find(
    (m) => m.id === vehicleManufacturerId
  );
  const selectedVehicleModel = vehicleModelsOptions.find((m) => m.id === vehicleModelId);
  const selectedEquipmentMfg = equipmentManufacturersOptions.find(
    (m) => m.id === equipmentManufacturerId
  );
  const selectedEquipmentModel = equipmentModelsOptions.find((m) => m.id === equipmentModelId);
  const selectedEquipmentTypeObj =
    equipmentTypes.find((t) => t.id === equipmentTypeId) ||
    equipmentTypes.find((t) => t.id === selectedEquipmentUnitKind?.defaultTypeId);

  // Login State
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedRoles = useMemo(
    () => activeRoles.filter((r) => selectedRoleIds.includes(r.id)),
    [activeRoles, selectedRoleIds]
  );

  const mergedRequirements = useMemo(
    () => mergePartnerRoleRequirements(selectedRoles),
    [selectedRoles]
  );

  const requiresVehicleSetup = selectedRoles.some((r) => r.requiresAssetCreation === 'vehicle');
  const requiresEquipmentSetup = selectedRoles.some((r) => r.requiresAssetCreation === 'equipment');

  // Keep vehicle_model_year & operating_base synced with Unified Master Reference defaults
  useEffect(() => {
    if (!requiresVehicleSetup) return;
    const composed = [
      selectedVehicleMfg?.name,
      selectedVehicleModel?.name,
      vehicleModelYear
    ]
      .filter(Boolean)
      .join(' · ');
    if (composed) {
      setFieldValues((prev) =>
        prev.vehicle_model_year === composed ? prev : { ...prev, vehicle_model_year: composed }
      );
    }
  }, [
    requiresVehicleSetup,
    selectedVehicleMfg?.name,
    selectedVehicleModel?.name,
    vehicleModelYear
  ]);

  const rawDocTotalCount = useMemo(
    () => selectedRoles.reduce((sum, r) => sum + (r.requiredDocuments?.length || 0), 0),
    [selectedRoles]
  );
  const savedDuplicateDocsCount = Math.max(
    0,
    rawDocTotalCount - mergedRequirements.documents.length
  );

  const matchedExistingProfile = useMemo(() => {
    const clean = normalizePhoneNumber(phone);
    if (!clean || clean.length < 8) return null;
    return personProfiles.find((p) => normalizePhoneNumber(p.phone) === clean) || null;
  }, [personProfiles, phone]);

  const openAuthGate = (targetMode: 'onboarding' | 'login') => {
    setErrorMsg(null);
    setMode(targetMode);
    setShowAuthGate(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const toggleRoleSelection = (roleId: string) => {
    setErrorMsg(null);
    setSelectedRoleIds((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]
    );
  };

  const handleContinueFromStep1 = () => {
    if (selectedRoles.length === 0) {
      setErrorMsg('يرجى اختيار صفة واحدة على الأقل (أو أكثر) للمتابعة');
      return;
    }
    setErrorMsg(null);
    setStep(2);
  };

  const handleContinueFromStep2 = () => {
    if (!fullName.trim() || !phone.trim()) {
      setErrorMsg('يرجى إدخال الاسم الكامل ورقم الهاتف للتواصل والتحقق');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('كلمة المرور يجب أن لا تقل عن 6 أحرف');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('تأكيد كلمة المرور غير مطابق لكلمة المرور');
      return;
    }
    setErrorMsg(null);
    setStep(3);
  };

  const updateDocDraft = (dedupKey: string, patch: Partial<UploadedDocDraft>) => {
    setDocDrafts((prev) => {
      const curr = prev[dedupKey] || {
        fileName: '',
        fileDataUrl: '',
        documentNumber: '',
        expiryDate: '',
        notes: ''
      };
      return {
        ...prev,
        [dedupKey]: { ...curr, ...patch }
      };
    });
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (selectedRoles.length === 0) {
      setErrorMsg('يرجى اختيار صفتك التشغيلية أولاً');
      setStep(1);
      return;
    }

    for (const reqField of mergedRequirements.fields) {
      if (
        requiresVehicleSetup &&
        (reqField.field.key === 'vehicle_model_year' || reqField.field.key === 'vehicle_plate_no')
      ) {
        continue;
      }
      if (reqField.required) {
        const val = (fieldValues[reqField.field.key] || '').trim();
        if (!val) {
          setErrorMsg(`يرجى استكمال الحقل الإجباري: «${reqField.field.label}»`);
          return;
        }
      }
    }

    for (const reqDoc of mergedRequirements.documents) {
      const k = (reqDoc.doc.dedupKey || reqDoc.doc.docType || reqDoc.doc.id).trim().toLowerCase();
      const draft = docDrafts[k];
      if (!deferDocuments && reqDoc.required && !draft?.fileDataUrl) {
        setErrorMsg(`يرجى رفع صورة المستند الإجباري: «${reqDoc.doc.label}» أو تفعيل خيار الإرفاق لاحقاً`);
        return;
      }
      if (draft?.fileDataUrl) {
        const validPrefix =
          draft.fileDataUrl.startsWith('data:image/') ||
          draft.fileDataUrl.startsWith('data:application/pdf');
        if (!validPrefix) {
          setErrorMsg(
            `صيغة الملف المرفوع في «${reqDoc.doc.label}» غير مدعومة (صور أو PDF فقط).`
          );
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const primaryAuthRoleKey: UserRoleKey = resolvePrimaryAuthRoleKey(selectedRoles);
      const combinedRoleLabel = selectedRoles.map((r) => r.name).join(' + ');
      const effectiveInviteSubscriberId =
        inviteSubscriberId || selectedParentCompanyId || undefined;
      const pickedCompanyUser = effectiveInviteSubscriberId
        ? allPlatformUsers.find((u) => u.id === effectiveInviteSubscriberId)
        : undefined;
      const resolvedCompanyTitle =
        pickedCompanyUser?.companyName || effectiveInviteCompanyName || '';

      const effectiveCompany =
        companyName.trim() ||
        (resolvedCompanyTitle &&
        selectedRoles.every((r) => r.categoryScope === 'operating_partner')
          ? `${fullName.trim()} (${resolvedCompanyTitle})`
          : fullName.trim());

      const cleanedFields: Record<string, string> = {};
      for (const reqField of mergedRequirements.fields) {
        const val = (fieldValues[reqField.field.key] || '').trim();
        if (val) cleanedFields[reqField.field.key] = val;
      }

      const payoutPayload: PartnerPayoutDetails = {
        method: payoutMethod,
        accountRef: payoutAccount.trim()
      };
      const parsedDefaultPrice =
        requiresVehicleSetup || requiresEquipmentSetup
          ? Math.max(0, Number(defaultServicePriceEGP) || 0)
          : undefined;

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          companyName: effectiveCompany,
          password,
          roleKey: primaryAuthRoleKey,
          roleLabel: combinedRoleLabel,
          partnerVerificationStatus: 'pending_review',
          partnerRoleTypeIds: selectedRoles.map((r) => r.id),
          partnerOnboardingFields: cleanedFields,
          partnerInviteRef: effectiveInviteSubscriberId,
          parentSubscriberId: effectiveInviteSubscriberId,
          payoutDetails: payoutPayload,
          defaultServicePriceEGP: parsedDefaultPrice
        })
      });

      const data = (await res.json()) as {
        token?: string;
        user?: AppUser;
        error?: string;
      };

      if (!res.ok || !data.token || !data.user) {
        setErrorMsg(data.error || 'تعذر إتمام تسجيل حساب الشريك');
        setSubmitting(false);
        return;
      }

      const personRoleSet = new Set<PersonProfileRole>(['platform_member']);
      selectedRoles.forEach((r) => r.personProfileRoles.forEach((pr) => personRoleSet.add(pr)));

      const uploadedDocuments: PartnerPortalOnboardingPayload['uploadedDocuments'] = [];
      for (const reqDoc of mergedRequirements.documents) {
        const k = (reqDoc.doc.dedupKey || reqDoc.doc.docType || reqDoc.doc.id).trim().toLowerCase();
        const draft = docDrafts[k];
        if (!draft || (!draft.fileDataUrl && !draft.documentNumber.trim())) continue;
        uploadedDocuments.push({
          docType: reqDoc.doc.docType,
          title: reqDoc.doc.label,
          documentNumber: draft.documentNumber.trim() || 'مرفق توثيق',
          expiryDate: draft.expiryDate || undefined,
          fileName: draft.fileName || undefined,
          fileDataUrl: draft.fileDataUrl || undefined,
          notes:
            draft.notes.trim() ||
            `تم رفعه أثناء التوثيق المبدئي (${reqDoc.sourceRoleNames.join(' · ')})`
        });
      }

      const todayIso = new Date().toISOString().split('T')[0];
      let createdVehicle: LogisticsVehicle | undefined;
      if (requiresVehicleSetup) {
        const composedVehicleName = [
          selectedVehicleUnitKind?.name,
          selectedVehicleMfg?.name,
          selectedVehicleModel?.name,
          vehicleModelYear
        ]
          .filter(Boolean)
          .join(' - ');
        const vName = composedVehicleName || `سيارة ${fullName.trim()}`;
        const vPlate = (
          assetCodeOrPlate.trim() ||
          cleanedFields.vehicle_plate_no ||
          'PLT-NEW'
        ).trim();
        createdVehicle = {
          id: `LOG-${Date.now().toString().slice(-5)}`,
          ownerId: data.user.id,
          ownerName: data.user.name,
          ownerCompanyName: data.user.companyName,
          name: vName,
          category: mapUnitKindToLogisticsCategory(selectedVehicleUnitKind),
          manufacturerId: selectedVehicleMfg?.id,
          manufacturerName: selectedVehicleMfg?.name,
          modelId: selectedVehicleModel?.id,
          modelName: selectedVehicleModel?.name,
          plateOrCode: vPlate,
          modelYear: vehicleModelYear || String(CURRENT_YEAR),
          country: countryName,
          city: city.trim() || masterCities[0]?.name || 'الغردقة',
          zone: 'جميع المناطق السياحية',
          passengerCapacity: Math.max(1, Number(assetCapacity) || 4),
          driverName: data.user.name,
          driverPhone: data.user.phone,
          ownershipType: 'owned',
          pricePerTripEGP: parsedDefaultPrice || 0,
          pricePerTripEUR: parsedDefaultPrice ? Math.round(parsedDefaultPrice / 52) : 0,
          status: 'available',
          hasAC: true,
          hasGPS: true,
          notes: 'مسجلة عبر بوابة ترحيب الشركاء من إدارة المرجع (قيد المراجعة)',
          media: [],
          createdAt: todayIso,
          updatedAt: todayIso
        };
      }

      let createdEquipment: EquipmentItem | undefined;
      if (requiresEquipmentSetup) {
        const composedEquipmentName = [
          selectedEquipmentUnitKind?.name,
          selectedEquipmentMfg?.name,
          selectedEquipmentModel?.name
        ]
          .filter(Boolean)
          .join(' - ');
        const resolvedTypeId =
          selectedEquipmentTypeObj?.id ||
          selectedEquipmentUnitKind?.defaultTypeId ||
          equipmentTypes[0]?.id ||
          'eq-type-custom';
        const resolvedClassification =
          selectedEquipmentTypeObj?.name ||
          selectedEquipmentUnitKind?.name ||
          'معدات الشريك المسجلة';

        createdEquipment = {
          id: `EQ-${Date.now().toString().slice(-5)}`,
          ownerId: data.user.id,
          ownerName: data.user.name,
          ownerCompanyName: data.user.companyName,
          name: composedEquipmentName || resolvedClassification,
          typeId: resolvedTypeId,
          classification: resolvedClassification,
          manufacturerId: selectedEquipmentMfg?.id,
          manufacturerName: selectedEquipmentMfg?.name,
          modelId: selectedEquipmentModel?.id,
          modelName: selectedEquipmentModel?.name,
          linkedCategoryIds: selectedEquipmentUnitKind?.linkedCategoryIds,
          description: `معدة مسجلة من إدارة المرجع — ${cleanedFields.operating_base || city.trim()}`,
          operationalData: {
            serialOrRegistrationNo:
              assetCodeOrPlate.trim() || `REG-${Date.now().toString().slice(-4)}`,
            modelYear: equipmentModelYear || String(CURRENT_YEAR),
            capacityOrUnitLabel: `${Math.max(1, Number(assetCapacity) || 4)} فرد`,
            maintenanceStatus: 'ready',
            internalNotes: 'مسجلة عبر بوابة ترحيب الشركاء من إدارة المرجع (قيد المراجعة)'
          },
          status: 'available',
          ownershipType: 'owned',
          dynamicSpecs: [],
          extraData: [],
          media: [],
          linkedActivityIds: [],
          showToClientDefault: true,
          createdAt: todayIso,
          updatedAt: todayIso
        };
      }

      await onCompletePartnerOnboarding({
        token: data.token,
        user: data.user,
        selectedRoles,
        personRoles: Array.from(personRoleSet),
        country: countryName,
        city: city.trim(),
        bioNotes: bioNotes.trim(),
        onboardingFields: cleanedFields,
        uploadedDocuments,
        inviteSubscriberId: effectiveInviteSubscriberId,
        inviteCompanyName: resolvedCompanyTitle || undefined,
        payoutDetails: payoutPayload,
        defaultServicePriceEGP: parsedDefaultPrice,
        createdVehicle,
        createdEquipment
      });
    } catch {
      setErrorMsg('تعذر الاتصال بالخادم لإتمام تسجيل الشريك');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePartnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!loginIdentifier.trim() || !loginPassword) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني أو رقم الهاتف وكلمة المرور');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: loginIdentifier.trim(),
          password: loginPassword
        })
      });
      const data = (await res.json()) as {
        token?: string;
        user?: AppUser;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setErrorMsg(data.error || 'بيانات الدخول غير صحيحة');
        return;
      }
      onLoginSuccess(data.token, data.user);
    } catch {
      setErrorMsg('تعذر الاتصال بالخادم');
    } finally {
      setSubmitting(false);
    }
  };

  const storyParagraphs = useMemo(
    () =>
      (companyProfile.aboutStory || '')
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean),
    [companyProfile.aboutStory]
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col" dir="rtl">
      {/* Three-Zone Top Bar Contract (Brand wordmark — concise nav links — 1 primary CTA) */}
      <header className="border-b border-slate-800 bg-slate-950/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top-welcome"
            onClick={(e) => {
              e.preventDefault();
              setShowAuthGate(false);
            }}
            className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            SanoSa Partner
          </a>

          {!showAuthGate ? (
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
              <a
                href="#partner-benefits"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                مميزات المشتركين
              </a>
              <a
                href="#about-sanosa"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                من نحن
              </a>
              <a
                href="#partner-contact"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                التواصل
              </a>
              {isAdminPreview && onExitPortal && (
                <button
                  type="button"
                  onClick={onExitPortal}
                  className="text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  العودة للإدارة
                </button>
              )}
            </nav>
          ) : (
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setShowAuthGate(false);
                }}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <ArrowRight className="w-4 h-4" />
                <span>العودة لصفحة «من نحن»</span>
              </button>
              {isAdminPreview && onExitPortal && (
                <button
                  type="button"
                  onClick={onExitPortal}
                  className="text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  العودة للإدارة
                </button>
              )}
            </nav>
          )}

          <div className="flex items-center gap-3 shrink-0">
            {!showAuthGate ? (
              <button
                type="button"
                onClick={() => openAuthGate('onboarding')}
                className="zanoza-accent-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>تسجيل الدخول</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setShowAuthGate(false);
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>تعريف الشركة</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* VIEW 1: CLEAN LANDING VIEW (About ZanoZa + Subscriber Benefits + CTA) */}
      {/* Strictly hides role choices ("من أنت؟") and forms until CTA click     */}
      {/* ===================================================================== */}
      {!showAuthGate && (
        <main id="top-welcome" className="flex-1 w-full">
          {/* 1. Hero Welcome & Invitation Split */}
          <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-10 pb-12 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8">
              {/* Right Narrative Column */}
              <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-cyan-300">
                    <span>{companyProfile.companyName}</span>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr">{portalVariantLabel}</span>
                  </div>

                  <h1
                    className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-white tracking-tight leading-[1.25]"
                    style={{ textWrap: 'balance' }}
                  >
                    {companyProfile.welcomeHeadline}
                  </h1>

                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                    {companyProfile.heroSummary}
                  </p>

                  {effectiveInviteCompanyName && (
                    <div className="border border-amber-500/40 bg-slate-900/70 rounded-xl p-4 space-y-1 max-w-xl">
                      <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 shrink-0" />
                        <span>دعوة انضمام مباشر من: {effectiveInviteCompanyName}</span>
                      </div>
                      <p className="text-xs text-slate-300">
                        عند إتمام التسجيل سيتم ربط ملفك التشغيلي مع الجهة الداعية تلقائياً مع احتفاظك باستقلالية حسابك.
                      </p>
                    </div>
                  )}
                </div>

                {/* Single Primary CTA */}
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => openAuthGate('onboarding')}
                    className="zanoza-accent-btn px-7 py-3.5 rounded-xl text-sm font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>تسجيل الشريك / الدخول</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  {isAdminPreview && onExitPortal && (
                    <button
                      type="button"
                      onClick={onExitPortal}
                      className="md:hidden px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      العودة للوحة الإدارة
                    </button>
                  )}
                </div>
              </div>

              {/* Left Visual Asset Column (16:9 Architectural Marina Showcase with Fallback) */}
              <div className="lg:col-span-5">
                <div className="relative h-64 sm:h-80 lg:h-full min-h-[260px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 zanoza-media-overlay">
                  {!heroImgFailed ? (
                    <img
                      src={HERO_MARINA_IMAGE_URL}
                      alt={companyProfile.companyName}
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-900 via-cyan-950/60 to-slate-950 flex flex-col items-center justify-center p-6 text-center gap-3">
                      <ShieldCheck className="w-12 h-12 text-cyan-400" />
                      <div className="text-base font-bold text-white">
                        {companyProfile.companyName}
                      </div>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent pointer-events-none" />
                  <div className="absolute bottom-0 inset-x-0 p-5 space-y-1">
                    <div className="text-xs font-bold text-cyan-300">SanoSa Operations Network</div>
                    <div className="text-sm font-bold text-white leading-snug">
                      {companyProfile.tagline}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-Width 3-Column Operational Highlights Strip below Hero Split */}
            {companyProfile.highlights.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 border border-slate-800 rounded-2xl bg-slate-900/60 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-slate-800">
                {companyProfile.highlights.map((item) => (
                  <div key={item.id} className="p-5 space-y-1">
                    <div className="text-xs font-medium text-cyan-300">{item.label}</div>
                    <div className="text-sm font-bold text-white">{item.value}</div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 2. Subscriber & Partner Benefits Section (Asymmetric Editorial Numbered List) */}
          <section id="partner-benefits" className="border-t border-slate-800/80 py-14">
            <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-8">
              <div className="max-w-2xl space-y-2">
                <div className="text-xs font-bold text-cyan-300">القيمة المضافة للشركاء</div>
                <h2
                  className="text-2xl sm:text-3xl font-extrabold text-white leading-snug"
                  style={{ textWrap: 'balance' }}
                >
                  {companyProfile.benefitsSectionTitle}
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {companyProfile.benefitsSectionSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {activeBenefits.map((benefit, idx) => {
                  const BENEFIT_ICONS = [Globe, Layers, Calculator, Wallet, Store, ShieldCheck];
                  const BenefitIcon = BENEFIT_ICONS[idx % BENEFIT_ICONS.length];
                  return (
                    <div
                      key={benefit.id}
                      className="bg-slate-900 border border-slate-800 hover:border-cyan-500/40 transition-colors rounded-2xl p-6 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs text-cyan-300 font-medium">
                            <span className="font-mono font-bold tabular-nums">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            {benefit.targetAudience && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{benefit.targetAudience}</span>
                              </>
                            )}
                          </div>
                          <div className="w-9 h-9 rounded-xl bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center text-cyan-300 shrink-0">
                            <BenefitIcon className="w-4 h-4" />
                          </div>
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
                          {benefit.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {benefit.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. Closing Action Band (Single Focused CTA) */}
          <section className="border-t border-slate-800/80 bg-slate-900/40 py-12">
            <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-2xl">
                <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                  مستعد للانضمام أو الدخول إلى لوحة الشريك؟
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  اضغط على زر التسجيل لفتح خطوات الانضمام واختيار صفتك التشغيلية أو تسجيل الدخول لحسابك الحالي.
                </p>
              </div>

              <button
                type="button"
                onClick={() => openAuthGate('onboarding')}
                className="zanoza-accent-btn px-8 py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>تسجيل الدخول / الانضمام الآن</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </section>

          {/* 4. Full "من نحن" Company Story Section (Bottom of Landing Page) */}
          <section
            id="about-sanosa"
            className="border-t border-slate-800/80 bg-slate-900/35 py-14"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 space-y-2">
                <div className="text-xs font-bold text-cyan-300">التعريف بالشركة</div>
                <h2
                  className="text-2xl sm:text-3xl font-extrabold text-white leading-snug"
                  style={{ textWrap: 'balance' }}
                >
                  {companyProfile.aboutTitle}
                </h2>
              </div>

              <div className="lg:col-span-8 space-y-5">
                <div className="space-y-4 text-sm sm:text-base text-slate-200 leading-loose max-w-3xl">
                  {storyParagraphs.map((para, index) => (
                    <p key={index}>{para}</p>
                  ))}
                </div>

                {companyProfile.missionStatement && (
                  <div className="pt-5 border-t border-slate-800 max-w-3xl space-y-1.5">
                    <div className="text-xs font-bold text-cyan-300">رؤية ورسالة المنصة</div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {companyProfile.missionStatement}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 5. Quiet Contact Footer */}
          <footer id="partner-contact" className="border-t border-slate-800 py-6">
            <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-400">
              <div className="font-semibold text-slate-200">{companyProfile.companyName}</div>
              <div className="flex flex-wrap items-center gap-4">
                {companyProfile.headquarters && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{companyProfile.headquarters}</span>
                  </span>
                )}
                {companyProfile.contactEmail && (
                  <span className="inline-flex items-center gap-1.5 font-mono" dir="ltr">
                    <Mail className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{companyProfile.contactEmail}</span>
                  </span>
                )}
                {companyProfile.contactPhone && (
                  <span className="inline-flex items-center gap-1.5 font-mono" dir="ltr">
                    <Phone className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{companyProfile.contactPhone}</span>
                  </span>
                )}
              </div>
            </div>
          </footer>
        </main>
      )}

      {/* ===================================================================== */}
      {/* VIEW 2: PARTNER AUTH & MULTI-ROLE ONBOARDING (Shown AFTER CTA click)  */}
      {/* ===================================================================== */}
      {showAuthGate && (
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
          {/* Segmented Gate Header: Switch between New Partner Registration & Existing Partner Login */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-cyan-300">{companyProfile.companyName}</div>
              <h1 className="text-lg sm:text-xl font-extrabold text-white">
                {mode === 'onboarding'
                  ? 'انضمام شريك أو مشترك جديد في المنصة'
                  : 'تسجيل دخول الشريك / المشترك'}
              </h1>
              {effectiveInviteCompanyName && (
                <p className="text-xs text-amber-300">
                  دعوة انضمام مباشر من: {effectiveInviteCompanyName}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setMode('onboarding');
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === 'onboarding'
                    ? 'zanoza-accent-btn'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                تسجيل شريك جديد
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setMode('login');
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === 'login' ? 'zanoza-accent-btn' : 'text-slate-300 hover:text-white'
                }`}
              >
                لدي حساب — دخول
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="bg-rose-950/60 border border-rose-500/40 rounded-xl p-3.5 flex items-center gap-2.5 text-xs text-rose-200 font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form
              onSubmit={handlePartnerLogin}
              className="max-w-lg mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-cyan-400" />
                <span>بيانات الدخول لحسابك</span>
              </h2>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">
                  البريد الإلكتروني أو رقم الهاتف
                </label>
                <input
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="example@sanosa.com أو +2010..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">كلمة المرور</label>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 pl-10 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((p) => !p)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="zanoza-accent-btn w-full py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'جاري التحقق والدخول...' : 'دخول إلى لوحة الشريك'}
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              {/* Step Progress Rail */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-900 border border-slate-800 rounded-2xl p-2 text-xs">
                {[
                  { num: 1 as const, title: '1. من أنت؟ (تحديد الصفة)', icon: Users },
                  { num: 2 as const, title: '2. البيانات الأساسية وكلمة المرور', icon: UserCheck },
                  { num: 3 as const, title: '3. البيانات التخصصية وصور التوثيق', icon: FileText }
                ].map((s) => {
                  const Icon = s.icon;
                  const active = step === s.num;
                  const done = step > s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => {
                        if (s.num === 1 || (s.num === 2 && selectedRoles.length > 0)) {
                          setStep(s.num);
                        }
                      }}
                      className={`flex items-center justify-between px-4 py-3 rounded-xl font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40'
                          : done
                            ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-700/40'
                            : 'bg-slate-950/60 text-slate-400 border border-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="w-4 h-4" />
                        <span>{s.title}</span>
                      </span>
                      {done && <Check className="w-4 h-4 text-emerald-400" />}
                    </button>
                  );
                })}
              </div>

              {/* STEP 1: Role Selection */}
              {step === 1 && (
                <div className="space-y-5">
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold text-white">
                          اختر صفتك التشغيلية أو الخدمية (يمكنك اختيار أكثر من صفة)
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          يتم تخصيص حقول التسجيل وصور التوثيق ديناميكياً حسب اختياراتك فقط دون طلب مستندات لا تخصك أو تكرار المستندات المشتركة.
                        </p>
                      </div>
                      <span className="text-xs font-mono font-bold text-cyan-300 shrink-0 tabular-nums">
                        المختار: {selectedRoles.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {activeRoles.map((role) => {
                        const isSelected = selectedRoleIds.includes(role.id);
                        return (
                          <button
                            key={role.id}
                            type="button"
                            onClick={() => toggleRoleSelection(role.id)}
                            className={`text-right rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                              isSelected
                                ? 'bg-cyan-950/40 border-cyan-400 shadow-lg shadow-cyan-950/30'
                                : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-sm font-extrabold text-white">
                                    {role.name}
                                  </div>
                                  <div className="text-[10px] font-semibold text-cyan-300 mt-0.5">
                                    {SCOPE_LABELS[role.categoryScope]}
                                  </div>
                                </div>
                                <div
                                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? 'bg-cyan-500 border-cyan-400 text-slate-950'
                                      : 'border-slate-600 bg-slate-900'
                                  }`}
                                >
                                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                </div>
                              </div>
                              <p className="text-xs text-slate-400 leading-relaxed">
                                {role.description}
                              </p>
                            </div>

                            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                              <span>بيانات: {role.onboardingFields?.length || 0}</span>
                              <span>مستندات: {role.requiredDocuments?.length || 0}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {selectedRoles.length > 0 && (
                    <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1 text-xs">
                        <div className="font-bold text-white">
                          الصفات المختارة: {selectedRoles.map((r) => r.name).join(' + ')}
                        </div>
                        <div className="text-slate-300">
                          سيُطلب منك{' '}
                          <strong className="text-amber-300 font-mono">
                            {mergedRequirements.fields.length}
                          </strong>{' '}
                          بيان تخصصي و{' '}
                          <strong className="text-emerald-300 font-mono">
                            {mergedRequirements.documents.length}
                          </strong>{' '}
                          مستند توثيق فريد
                          {savedDuplicateDocsCount > 0 && (
                            <span className="text-cyan-300 font-semibold">
                              {' '}
                              (تم منع تكرار {savedDuplicateDocsCount} مستند مشترك تلقائياً)
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleContinueFromStep1}
                        className="zanoza-accent-btn px-6 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <span>متابعة للبيانات الأساسية</span>
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: Basic Profile */}
              {step === 2 && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h2 className="text-base font-bold text-white">
                        البيانات الأساسية وإنشاء حساب الشريك
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        الصفة المختارة: {selectedRoles.map((r) => r.name).join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-xs text-cyan-300 hover:underline font-bold cursor-pointer"
                    >
                      تعديل الصفات
                    </button>
                  </div>

                  {matchedExistingProfile && (
                    <div className="bg-amber-950/50 border border-amber-500/40 rounded-xl p-3.5 text-xs text-amber-200 flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <strong>تم العثور على سجل تشغيلي مطابق لرقم هاتفك:</strong> «
                        {matchedExistingProfile.name}» ({matchedExistingProfile.companyName}). عند
                        إتمام التسجيل سيتم ربط حسابك وتفعيله قيد المراجعة تلقائياً.
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1.5">
                        الاسم الكامل *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="الاسم الثلاثي كما في الهوية أو الرخصة"
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold mb-1.5">
                        رقم الهاتف / واتساب *
                      </label>
                      <input
                        type="tel"
                        required
                        dir="ltr"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+2010xxxxxxxx"
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold mb-1.5">
                        اسم الشركة / النشاط / المسمى التشغيلي
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder={
                          effectiveInviteCompanyName
                            ? `العمل تحت مظلة ${effectiveInviteCompanyName} أو اسم شركتك`
                            : 'مثال: الشناوي للنقل السياحي / فردي مستقل'
                        }
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    {!inviteSubscriberId &&
                      selectedRoles.some((r) => r.categoryScope === 'operating_partner') &&
                      availableOperatingCompanies.length > 0 && (
                        <div>
                          <label className="block text-slate-300 font-semibold mb-1.5">
                            الشركة المشغلة التابع لها (موصى به لمنسقي الرحلات والفريق الداخلي)
                          </label>
                          <select
                            value={selectedParentCompanyId}
                            onChange={(e) => setSelectedParentCompanyId(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                          >
                            <option value="">شريك عام حر على منصة SanoSa</option>
                            {availableOperatingCompanies.map((comp) => (
                              <option key={comp.id} value={comp.id}>
                                {comp.companyName || comp.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-300 font-semibold mb-1.5">
                          الدولة (من إدارة المرجع) *
                        </label>
                        <select
                          required
                          value={countryId}
                          onChange={(e) => setCountryId(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                        >
                          {masterCountries.map((cnt) => (
                            <option key={cnt.id} value={cnt.id}>
                              {cnt.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-300 font-semibold mb-1.5">
                          المدينة / نطاق التشغيل (من إدارة المرجع) *
                        </label>
                        <div className="relative">
                          <MapPin className="w-4 h-4 text-cyan-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            required
                            value={selectedCityRecord?.id || cityId}
                            onChange={(e) => setCityId(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl pr-9 pl-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                          >
                            {citiesForSelectedCountry.map((cty) => (
                              <option key={cty.id} value={cty.id}>
                                {cty.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold mb-1.5">
                        البريد الإلكتروني (اختياري)
                      </label>
                      <input
                        type="email"
                        dir="ltr"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="partner@domain.com"
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold mb-1.5">
                        كلمة المرور للدخول *
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="6 أحرف أو أرقام على الأقل"
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 pl-10 text-white focus:outline-none focus:border-cyan-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((p) => !p)}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold mb-1.5">
                        تأكيد كلمة المرور *
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="أعد كتابة كلمة المرور للتأكيد"
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold mb-1.5">
                        طريقة استلام المستحقات المالية
                      </label>
                      <select
                        value={payoutMethod}
                        onChange={(e) =>
                          setPayoutMethod(e.target.value as PartnerPayoutDetails['method'])
                        }
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                      >
                        <option value="vodafone_cash">محفظة إلكترونية (فودافون / أورانج / اتصالات)</option>
                        <option value="instapay">InstaPay إنستا باي</option>
                        <option value="bank_transfer">تحويل بنكي (IBAN)</option>
                        <option value="cash">تحصيل نقدي من المقر</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold mb-1.5">
                        بيانات حساب التحويل (رقم المحفظة / IBAN / InstaPay)
                      </label>
                      <input
                        type="text"
                        value={payoutAccount}
                        onChange={(e) => setPayoutAccount(e.target.value)}
                        placeholder="مثال: 010xxxxxxx أو alias@instapay"
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold mb-1.5">
                        نبذة عن خبرتك أو مواعيد العمل المتاحة (اختياري)
                      </label>
                      <input
                        type="text"
                        value={bioNotes}
                        onChange={(e) => setBioNotes(e.target.value)}
                        placeholder="مثال: متاح يومياً لرحلات السفاري والنقل السياحي..."
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                      <span>السابق</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleContinueFromStep2}
                      className="zanoza-accent-btn px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>متابعة للبيانات التخصصية وصور التوثيق</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: Conditional Deduplicated Fields & Verification Docs */}
              {step === 3 && (
                <form onSubmit={handleFinalSubmit} className="space-y-5">
                  {mergedRequirements.fields.length > 0 && (
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                      <div className="border-b border-slate-800 pb-3">
                        <h2 className="text-base font-bold text-white flex items-center gap-2">
                          <Compass className="w-4 h-4 text-amber-400" />
                          <span>البيانات التخصصية المطلوبة لصفتك</span>
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          تظهر هذه الحقول فقط بناءً على اختيارك لـ (
                          {selectedRoles.map((r) => r.name).join(' + ')}).
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        {mergedRequirements.fields
                          .filter(
                            ({ field }) =>
                              !(
                                requiresVehicleSetup &&
                                (field.key === 'vehicle_model_year' ||
                                  field.key === 'vehicle_plate_no')
                              )
                          )
                          .map(({ field, required, sourceRoleNames }) => {
                            const fk = field.key.toLowerCase();
                            const fl = field.label.toLowerCase();

                            // Bind standardized master-reference dropdowns automatically
                            const isMeetingPointField =
                              fk === 'operating_base' ||
                              fk.includes('marina') ||
                              fk.includes('meeting_point') ||
                              fl.includes('مرسى') ||
                              fl.includes('التمركز');
                            const isCityField =
                              fk === 'city' ||
                              fk.includes('operating_city') ||
                              fk.includes('work_city');
                            const isCountryField = fk === 'country';

                            const cityScopedPoints = masterMeetingPoints.filter(
                              (mp) => mp.cityId === selectedCityRecord?.id
                            );
                            const otherPoints = masterMeetingPoints.filter(
                              (mp) => mp.cityId !== selectedCityRecord?.id
                            );

                            return (
                              <div key={field.key}>
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                  <label className="text-slate-200 font-semibold">
                                    {field.label} {required && <span className="text-rose-400">*</span>}
                                  </label>
                                  <span className="text-[10px] text-cyan-300">
                                    {sourceRoleNames.join(' · ')}
                                  </span>
                                </div>
                                {isMeetingPointField ? (
                                  <select
                                    required={required}
                                    value={fieldValues[field.key] || ''}
                                    onChange={(e) =>
                                      setFieldValues((prev) => ({
                                        ...prev,
                                        [field.key]: e.target.value
                                      }))
                                    }
                                    className="w-full bg-slate-950 border border-cyan-500/40 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                                  >
                                    <option value="">-- اختر من مراسي ونقاط التجمع بإدارة المرجع --</option>
                                    {cityScopedPoints.length > 0 && (
                                      <optgroup label={`مراسي ونقاط ${city}`}>
                                        {cityScopedPoints.map((mp) => (
                                          <option key={mp.id} value={mp.name}>
                                            {mp.name}
                                          </option>
                                        ))}
                                      </optgroup>
                                    )}
                                    {otherPoints.length > 0 && (
                                      <optgroup label="مراسي ونقاط تجمع مدن أخرى">
                                        {otherPoints.map((mp) => (
                                          <option key={mp.id} value={mp.name}>
                                            {mp.name}
                                          </option>
                                        ))}
                                      </optgroup>
                                    )}
                                  </select>
                                ) : isCityField ? (
                                  <select
                                    required={required}
                                    value={fieldValues[field.key] || ''}
                                    onChange={(e) =>
                                      setFieldValues((prev) => ({
                                        ...prev,
                                        [field.key]: e.target.value
                                      }))
                                    }
                                    className="w-full bg-slate-950 border border-cyan-500/40 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                                  >
                                    <option value="">-- اختر المدينة من إدارة المرجع --</option>
                                    {masterCities.map((cty) => (
                                      <option key={cty.id} value={cty.name}>
                                        {cty.name}
                                      </option>
                                    ))}
                                  </select>
                                ) : isCountryField ? (
                                  <select
                                    required={required}
                                    value={fieldValues[field.key] || ''}
                                    onChange={(e) =>
                                      setFieldValues((prev) => ({
                                        ...prev,
                                        [field.key]: e.target.value
                                      }))
                                    }
                                    className="w-full bg-slate-950 border border-cyan-500/40 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                                  >
                                    <option value="">-- اختر الدولة من إدارة المرجع --</option>
                                    {masterCountries.map((cnt) => (
                                      <option key={cnt.id} value={cnt.name}>
                                        {cnt.name}
                                      </option>
                                    ))}
                                  </select>
                                ) : field.fieldType === 'select' && (field.options?.length || 0) > 0 ? (
                                  <select
                                    required={required}
                                    value={fieldValues[field.key] || ''}
                                    onChange={(e) =>
                                      setFieldValues((prev) => ({
                                        ...prev,
                                        [field.key]: e.target.value
                                      }))
                                    }
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                                  >
                                    <option value="">-- اختر --</option>
                                    {field.options?.map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type={
                                      field.fieldType === 'number'
                                        ? 'number'
                                        : field.fieldType === 'date'
                                          ? 'date'
                                          : 'text'
                                    }
                                    required={required}
                                    value={fieldValues[field.key] || ''}
                                    onChange={(e) =>
                                      setFieldValues((prev) => ({
                                        ...prev,
                                        [field.key]: e.target.value
                                      }))
                                    }
                                    placeholder={field.placeholder || ''}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                                  />
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {requiresVehicleSetup && (
                    <div className="bg-slate-900 border border-cyan-500/35 rounded-2xl p-6 space-y-4">
                      <div className="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-bold text-white flex items-center gap-2">
                          <Car className="w-4 h-4 text-cyan-400" />
                          <span>مواصفات السيارة (مرتبطة بإدارة المرجع)</span>
                        </h2>
                        <span className="text-[11px] text-cyan-300 font-semibold">
                          النوع · الماركة · الموديل · سنة الصنع
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            نوع السيارة (من إدارة المرجع) *
                          </label>
                          <select
                            required
                            value={selectedVehicleUnitKind?.id || vehicleUnitKindId}
                            onChange={(e) => setVehicleUnitKindId(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                          >
                            {vehicleUnitKinds.map((uk) => (
                              <option key={uk.id} value={uk.id}>
                                {uk.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            الماركة / الشركة المصنعة (من إدارة المرجع) *
                          </label>
                          <select
                            required
                            value={vehicleManufacturerId}
                            onChange={(e) => setVehicleManufacturerId(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                          >
                            {vehicleManufacturersOptions.map((mfg) => (
                              <option key={mfg.id} value={mfg.id}>
                                {mfg.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            الموديل (من إدارة المرجع) *
                          </label>
                          <select
                            required={vehicleModelsOptions.length > 0}
                            value={vehicleModelId}
                            onChange={(e) => setVehicleModelId(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                          >
                            {vehicleModelsOptions.length === 0 ? (
                              <option value="">-- لا توجد موديلات مسجلة لهذه الماركة --</option>
                            ) : (
                              vehicleModelsOptions.map((mdl) => (
                                <option key={mdl.id} value={mdl.id}>
                                  {mdl.name}
                                </option>
                              ))
                            )}
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">سنة الصنع *</label>
                          <select
                            required
                            value={vehicleModelYear}
                            onChange={(e) => setVehicleModelYear(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                          >
                            {STANDARD_MODEL_YEARS.map((yr) => (
                              <option key={yr} value={yr}>
                                {yr}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">رقم اللوحة</label>
                          <input
                            type="text"
                            value={assetCodeOrPlate}
                            onChange={(e) => setAssetCodeOrPlate(e.target.value)}
                            placeholder="مثال: ط ر م 4812"
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            السعة (عدد الأفراد)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={assetCapacity}
                            onChange={(e) => setAssetCapacity(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            السعر المبدئي للرحلة / المشوار (ج.م)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={defaultServicePriceEGP}
                            onChange={(e) => setDefaultServicePriceEGP(e.target.value)}
                            placeholder="مثال: 350"
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {requiresEquipmentSetup && (
                    <div className="bg-slate-900 border border-amber-500/35 rounded-2xl p-6 space-y-4">
                      <div className="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-bold text-white flex items-center gap-2">
                          <Wrench className="w-4 h-4 text-amber-400" />
                          <span>مواصفات المعدة (مرتبطة بإدارة المرجع)</span>
                        </h2>
                        <span className="text-[11px] text-amber-300 font-semibold">
                          نوع المعدة · التصنيف · الماركة · الموديل
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            نوع المعدة (من إدارة المرجع) *
                          </label>
                          <select
                            required
                            value={selectedEquipmentUnitKind?.id || equipmentUnitKindId}
                            onChange={(e) => {
                              const nextKindId = e.target.value;
                              setEquipmentUnitKindId(nextKindId);
                              const matchedKind = equipmentOnlyUnitKinds.find(
                                (uk) => uk.id === nextKindId
                              );
                              if (matchedKind?.defaultTypeId) {
                                setEquipmentTypeId(matchedKind.defaultTypeId);
                              }
                            }}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                          >
                            {equipmentOnlyUnitKinds.map((uk) => (
                              <option key={uk.id} value={uk.id}>
                                {uk.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {equipmentTypes.length > 0 && (
                          <div>
                            <label className="block text-slate-300 font-semibold mb-1">
                              تصنيف المعدة المرجعي *
                            </label>
                            <select
                              required
                              value={selectedEquipmentTypeObj?.id || equipmentTypeId}
                              onChange={(e) => setEquipmentTypeId(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                            >
                              {equipmentTypes.map((et) => (
                                <option key={et.id} value={et.id}>
                                  {et.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            الماركة / الترسانة المصنعة (من إدارة المرجع) *
                          </label>
                          <select
                            required
                            value={equipmentManufacturerId}
                            onChange={(e) => setEquipmentManufacturerId(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                          >
                            {equipmentManufacturersOptions.map((mfg) => (
                              <option key={mfg.id} value={mfg.id}>
                                {mfg.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            الموديل / الطراز (من إدارة المرجع) *
                          </label>
                          <select
                            required={equipmentModelsOptions.length > 0}
                            value={equipmentModelId}
                            onChange={(e) => setEquipmentModelId(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                          >
                            {equipmentModelsOptions.length === 0 ? (
                              <option value="">-- لا توجد موديلات مسجلة لهذه الماركة --</option>
                            ) : (
                              equipmentModelsOptions.map((mdl) => (
                                <option key={mdl.id} value={mdl.id}>
                                  {mdl.name}
                                </option>
                              ))
                            )}
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">سنة الصنع</label>
                          <select
                            value={equipmentModelYear}
                            onChange={(e) => setEquipmentModelYear(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                          >
                            {STANDARD_MODEL_YEARS.map((yr) => (
                              <option key={yr} value={yr}>
                                {yr}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            رقم التسجيل / الكود
                          </label>
                          <input
                            type="text"
                            value={assetCodeOrPlate}
                            onChange={(e) => setAssetCodeOrPlate(e.target.value)}
                            placeholder="مثال: REG-4410"
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            السعة (عدد الأفراد)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={assetCapacity}
                            onChange={(e) => setAssetCapacity(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            سعر التشغيل المبدئي للمعدة (ج.م)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={defaultServicePriceEGP}
                            onChange={(e) => setDefaultServicePriceEGP(e.target.value)}
                            placeholder="مثال: 500"
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                      <div>
                        <h2 className="text-base font-bold text-white flex items-center gap-2">
                          <BadgeCheck className="w-4 h-4 text-emerald-400" />
                          <span>رفع صور ومستندات توثيق الحساب</span>
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          يتم توحيد المستندات المشتركة بين الأدوار المختارة لترفعها مرة واحدة فقط، وسيدخل حسابك بحالة «قيد المراجعة».
                        </p>
                      </div>
                      <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5 shrink-0">
                        <Clock className="w-4 h-4" />
                        <span>الدخول الفوري بحالة: قيد المراجعة</span>
                      </div>
                    </div>

                    {mergedRequirements.documents.length > 0 && (
                      <label className="flex items-center gap-2.5 bg-slate-950 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={deferDocuments}
                          onChange={(e) => setDeferDocuments(e.target.checked)}
                          className="rounded border-slate-600"
                        />
                        <span>
                          رفع المستندات لاحقاً (مهلة 48 ساعة — يتم تسجيل الحساب فوراً بحالة «قيد المراجعة» لحين إرفاقها من لوحة الشريك)
                        </span>
                      </label>
                    )}

                    {mergedRequirements.documents.length === 0 ? (
                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-slate-300">
                        لا توجد مستندات إضافية مطلوبة لهذه الشخصية وفق إعدادات إدارة المرجع، يمكنك إرسال الطلب مباشرة.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {mergedRequirements.documents.map(
                          ({
                            doc,
                            required,
                            requiresDocNumber,
                            requiresExpiryDate,
                            sourceRoleNames
                          }) => {
                          const effectiveRequired = required && !deferDocuments;
                          const key = (doc.dedupKey || doc.docType || doc.id)
                            .trim()
                            .toLowerCase();
                          const draft = docDrafts[key] || {
                            fileName: '',
                            fileDataUrl: '',
                            documentNumber: '',
                            expiryDate: '',
                            notes: ''
                          };
                          return (
                            <div
                              key={key}
                              className={`bg-slate-950 border rounded-2xl p-4 space-y-3 text-xs ${
                                draft.fileDataUrl
                                  ? 'border-emerald-500/40'
                                  : effectiveRequired
                                    ? 'border-slate-700'
                                    : 'border-slate-800'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-bold text-white">
                                    {doc.label}{' '}
                                    {effectiveRequired ? (
                                      <span className="text-rose-400">*</span>
                                    ) : (
                                      <span className="text-slate-500 font-normal">(اختياري / مؤجل)</span>
                                    )}
                                  </div>
                                  {doc.description && (
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                      {doc.description}
                                    </p>
                                  )}
                                </div>
                                <span className="text-[10px] text-cyan-300 font-semibold shrink-0">
                                  {sourceRoleNames.length > 1
                                    ? `موحد لـ (${sourceRoleNames.join(' · ')})`
                                    : sourceRoleNames[0]}
                                </span>
                              </div>

                              <DeviceFilePickerButton
                                label="رفع صورة المستند من الجهاز"
                                changeLabel="تغيير الصورة"
                                accept="image/*,.pdf"
                                fileName={draft.fileName}
                                previewUrl={draft.fileDataUrl}
                                onFileSelected={(file) =>
                                  updateDocDraft(key, {
                                    fileName: file.fileName,
                                    fileDataUrl: file.dataUrl
                                  })
                                }
                                onClear={() =>
                                  updateDocDraft(key, {
                                    fileName: '',
                                    fileDataUrl: ''
                                  })
                                }
                              />

                              {(requiresDocNumber || requiresExpiryDate) && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                  {requiresDocNumber && (
                                    <div>
                                      <label className="block text-[10px] text-slate-400 mb-1">
                                        رقم المستند / الرخصة
                                      </label>
                                      <input
                                        type="text"
                                        value={draft.documentNumber}
                                        onChange={(e) =>
                                          updateDocDraft(key, { documentNumber: e.target.value })
                                        }
                                        placeholder="الرقم المرجعي..."
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                                      />
                                    </div>
                                  )}
                                  {requiresExpiryDate && (
                                    <div>
                                      <label className="block text-[10px] text-slate-400 mb-1">
                                        تاريخ الانتهاء
                                      </label>
                                      <input
                                        type="date"
                                        value={draft.expiryDate}
                                        onChange={(e) =>
                                          updateDocDraft(key, { expiryDate: e.target.value })
                                        }
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                                      />
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        }
                      )}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ArrowRight className="w-4 h-4" />
                        <span>السابق</span>
                      </button>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="zanoza-accent-btn px-7 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {submitting
                            ? 'جاري توثيق البيانات والدخول...'
                            : 'إرسال طلب التوثيق والدخول إلى لوحتي'}
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}
        </main>
      )}
    </div>
  );
};
