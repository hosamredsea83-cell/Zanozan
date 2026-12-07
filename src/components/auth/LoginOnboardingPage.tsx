import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Anchor,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  Car,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  EyeOff,
  FileText,
  Globe,
  KeyRound,
  ListChecks,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  ShieldCheck,
  Sparkles,
  Store,
  UserCheck,
  UserPlus,
  Wrench,
  X
} from 'lucide-react';
import type { AppUser, PartnerPayoutDetails, UserRoleKey } from '../../types/auth';
import { USER_ROLE_LABELS, resolveUserRoleKey } from '../../types/auth';
import type { Activity, CategoryRecord, PricingPropertyItem } from '../../types/activity';
import type {
  EquipmentItem,
  EquipmentPropertyItem,
  EquipmentTypeDefinition
} from '../../types/equipment';
import type { LogisticsVehicle } from '../../types/logistics';
import type {
  AssetCatalogScope,
  CityRecord,
  CountryRecord,
  EquipmentUnitKindItem,
  ManufacturerModelRecord,
  ManufacturerRecord,
  MeetingPointRecord,
  PartnerOnboardingDocDef,
  PartnerOnboardingFieldDef,
  PartnerRoleTypeDefinition,
  SpecGroupRecord
} from '../../types/masterReference';
import type { PartnerDocumentItem } from '../../types/partnerPortal';
import type { PartnerRecord } from '../../types/partner';
import type { PersonProfile, PersonProfileRole } from '../../types/personProfile';
import { buildDynamicSpecsFromType } from '../equipment/equipmentHelpers';
import {
  DeviceFilePickerButton,
  SharedAssetForm,
  SharedVehicleOperationalBlock,
  buildInitialAssetDraft,
  mapAssetDraftToLogisticsVehicle
} from '../shared';
import {
  CUSTOMER_NATIONALITY_OPTIONS,
  isEgyptianNationality
} from '../../utils/customerEligibility';
import {
  CUSTOMER_LANGUAGE_OPTIONS,
  type CustomerLanguageCode,
  normalizeCustomerLanguage
} from '../../utils/i18nJson';

export interface ServerAuthStatus {
  adminConfigured: boolean;
  envPasscodeConfigured: boolean;
  claimedAdmin: boolean;
  accounts: AppUser[];
}

export interface AuthCompanyOption {
  id: string;
  companyName: string;
  ownerName: string;
  siteName?: string;
  siteTagline?: string;
  domain?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  sitePolicy?: string;
}

export interface SubscriberTypeBlock {
  id: string;
  title: string;
  subtitle: string;
  roleKey: UserRoleKey;
  roleLabel: string;
  defaultAssetKind: 'vehicle' | 'equipment' | 'none';
  allowsSkipAsset: boolean;
  personRoles: PersonProfileRole[];
  companyFieldLabel: string;
  companyFieldPlaceholder: string;
  licenseFieldLabel: string;
  licenseFieldPlaceholder: string;
  step3Heading: string;
  step3Subheading: string;
  accentClass: string;
  partnerRoleTypeId?: string;
  onboardingFields?: PartnerOnboardingFieldDef[];
  requiredDocuments?: PartnerOnboardingDocDef[];
}

export const SUBSCRIBER_TYPE_BLOCKS: SubscriberTypeBlock[] = [
  {
    id: 'driver',
    title: 'سائق',
    subtitle: 'نقل وتوصيل السياح والوفود وتنفيذ خطوط التحرك السياحي',
    roleKey: 'driver',
    roleLabel: 'سائق',
    defaultAssetKind: 'vehicle',
    allowsSkipAsset: false,
    personRoles: ['platform_member', 'driver_vehicle_owner'],
    companyFieldLabel: 'اسم المكتب / الجراج أو الاسم التشغيلي',
    companyFieldPlaceholder: 'مثال: أسطول الكابتن أحمد للتوصيل السياحي',
    licenseFieldLabel: 'رقم رخصة القيادة المهنية',
    licenseFieldPlaceholder: 'مثال: DRV-HRG-4821',
    step3Heading: 'بيانات السيارة ووسيلة النقل الخاصة بك',
    step3Subheading: 'أدخل بيانات السيارة ورقم اللوحة والسعة والأجر المرجعي لربطها بحسابك فوراً.',
    accentClass: 'border-cyan-500/40 bg-cyan-950/25 text-cyan-300'
  },
  {
    id: 'delegate',
    title: 'مندوب',
    subtitle: 'تسويق الأنشطة والرحلات وتحصيل الحجوزات للسياح والشركات',
    roleKey: 'delegate',
    roleLabel: 'مندوب مبيعات وحجز',
    defaultAssetKind: 'vehicle',
    allowsSkipAsset: true,
    personRoles: ['platform_member', 'crew_rep'],
    companyFieldLabel: 'المكتب السياحي أو نطاق العمل',
    companyFieldPlaceholder: 'مثال: مكتب مبيعات المارينا والممشى',
    licenseFieldLabel: 'كود المندوب / رقم البطاقة المهنية',
    licenseFieldPlaceholder: 'مثال: DEL-2049',
    step3Heading: 'وسيلة التنقل الميدانية الخاصة بالمندوب',
    step3Subheading: 'يمكنك تسجيل وسيلة تنقلك أو مركبتك الميدانية أو تخطي هذه الخطوة وإضافتها لاحقاً.',
    accentClass: 'border-amber-500/40 bg-amber-950/25 text-amber-300'
  },
  {
    id: 'activity_owner',
    title: 'صاحب نشاط',
    subtitle: 'إنشاء وإدارة الأنشطة والرحلات البحرية والصحراوية وتسعيرها',
    roleKey: 'subscriber_owner',
    roleLabel: 'صاحب نشاط',
    defaultAssetKind: 'equipment',
    allowsSkipAsset: true,
    personRoles: ['platform_member', 'activity_owner'],
    companyFieldLabel: 'اسم النشاط أو العلامة التجارية *',
    companyFieldPlaceholder: 'مثال: بلو ويف للغوص والرحلات البحرية',
    licenseFieldLabel: 'رقم السجل أو ترخيص النشاط السياحي',
    licenseFieldPlaceholder: 'مثال: ACT-LIC-9910',
    step3Heading: 'تسجيل المعدة أو وسيلة التشغيل الأولى للنشاط',
    step3Subheading: 'اربط معدة تشغيلية أو وسيلة نقل بملف نشاطك لتسهيل الجدولة والتسعير الفوري.',
    accentClass: 'border-emerald-500/40 bg-emerald-950/25 text-emerald-300'
  },
  {
    id: 'executor',
    title: 'منفّذ',
    subtitle: 'تنفيذ البرامج السياحية والمهام الميدانية والإشراف على التشغيل',
    roleKey: 'tour_guide',
    roleLabel: 'منفّذ تشغيل',
    defaultAssetKind: 'vehicle',
    allowsSkipAsset: true,
    personRoles: ['platform_member', 'crew_rep'],
    companyFieldLabel: 'فريق التشغيل أو الشركة المتعاقد معها',
    companyFieldPlaceholder: 'مثال: فريق تشغيل سفاري البحر الأحمر',
    licenseFieldLabel: 'كود الاعتماد التشغيلي',
    licenseFieldPlaceholder: 'مثال: OPS-3180',
    step3Heading: 'وسيلة النقل أو المعدة المرافقة للتنفيذ',
    step3Subheading: 'سجّل وسيلة التنقل أو المعدة التي تديرها أثناء تنفيذ المهام الميدانية.',
    accentClass: 'border-indigo-500/40 bg-indigo-950/25 text-indigo-300'
  },
  {
    id: 'equipment_owner',
    title: 'صاحب معدة',
    subtitle: 'توفير اليخوت واللانشات والبيتش باجي ومعدات الغوص والأنشطة',
    roleKey: 'equipment_owner',
    roleLabel: 'صاحب معدة',
    defaultAssetKind: 'equipment',
    allowsSkipAsset: false,
    personRoles: ['platform_member', 'equipment_owner'],
    companyFieldLabel: 'اسم المرسى / الكراج أو الشركة المالكة',
    companyFieldPlaceholder: 'مثال: الشناوي مارين للانشات والبيتش باجي',
    licenseFieldLabel: 'رقم ترخيص المعدات / الملاحة',
    licenseFieldPlaceholder: 'مثال: MAR-EQ-774',
    step3Heading: 'بيانات المعدة الأولى الخاصة بك',
    step3Subheading: 'أدخل اسم المعدة ورقم الترخيص والسعة وتسعير التشغيل (ج.م / €) لربطها بأسطولك.',
    accentClass: 'border-teal-500/40 bg-teal-950/25 text-teal-300'
  },
  {
    id: 'company_owner',
    title: 'صاحب شركة',
    subtitle: 'إدارة شركة سياحية متكاملة بأسطول مركبات ومعدات وحسابات فريق',
    roleKey: 'subscriber_owner',
    roleLabel: 'صاحب شركة سياحية',
    defaultAssetKind: 'vehicle',
    allowsSkipAsset: true,
    personRoles: ['platform_member', 'activity_owner', 'driver_vehicle_owner'],
    companyFieldLabel: 'الاسم التجاري الرسمي للشركة *',
    companyFieldPlaceholder: 'مثال: شركة صن رايز للسياحة والنقل السياحي',
    licenseFieldLabel: 'رقم السجل التجاري / ترخيص وزارة السياحة',
    licenseFieldPlaceholder: 'مثال: TRV-CO-5501',
    step3Heading: 'إضافة أول وسيلة نقل أو معدة بأسطول الشركة',
    step3Subheading: 'ابدأ بإضافة مركبة نقل سياحي أو معدة تشغيلية ضمن أصول الشركة (أو أكمل لاحقاً).',
    accentClass: 'border-sky-500/40 bg-sky-950/25 text-sky-300'
  },
  {
    id: 'tour_guide',
    title: 'مرشد سياحي',
    subtitle: 'مرافقة الوفود السياحية والشرح الإرشادي باللغات المعتمدة',
    roleKey: 'tour_guide',
    roleLabel: 'مرشد سياحي',
    defaultAssetKind: 'vehicle',
    allowsSkipAsset: true,
    personRoles: ['platform_member', 'crew_rep'],
    companyFieldLabel: 'النطاق الإرشادي أو المكتب المتعاون',
    companyFieldPlaceholder: 'مثال: إرشاد ثقافي وبحري · الغردقة والأقصر',
    licenseFieldLabel: 'رقم ترخيص الإرشاد السياحي',
    licenseFieldPlaceholder: 'مثال: GDE-8812',
    step3Heading: 'وسيلة التنقل الخاصة بالمرشد (اختياري)',
    step3Subheading: 'إذا كنت تستخدم سيارة خاصة أو معدة مصاحبة يمكنك تسجيلها الآن أو التخطي.',
    accentClass: 'border-violet-500/40 bg-violet-950/25 text-violet-300'
  },
  {
    id: 'trip_coordinator',
    title: 'منسق رحلات / أنشطة',
    subtitle: 'تنسيق وتجهيز طاقم الرحلات (سائقين، مرشدين، معدات) وإرسال عروض الأسعار واعتماد الاتفاقات',
    roleKey: 'trip_coordinator',
    roleLabel: 'منسق الرحلات والأنشطة',
    defaultAssetKind: 'none',
    allowsSkipAsset: true,
    personRoles: ['platform_member', 'crew_rep'],
    companyFieldLabel: 'اسم الشركة / الجهة المشغلة *',
    companyFieldPlaceholder: 'مثال: شركة سياحية الغردقة VIP',
    licenseFieldLabel: 'الكود الوظيفي أو المرجعي',
    licenseFieldPlaceholder: 'مثال: CRD-2026',
    step3Heading: 'مستندات اعتماد منسق الرحلات والأنشطة',
    step3Subheading: 'ارفع بطاقة التعريف أو التوثيق المرتبطة بدور منسق الرحلات.',
    accentClass: 'border-cyan-500/40 bg-cyan-950/25 text-cyan-300'
  },
  {
    id: 'bazaar_owner',
    title: 'صاحب بازار / متجر سياحي',
    subtitle: 'شريك عرض وترويج الرحلات والأنشطة داخل البازار أو الفندق بكود إحالة وعمولة متفق عليها',
    roleKey: 'bazaar_owner',
    roleLabel: 'صاحب بازار سياحي',
    defaultAssetKind: 'none',
    allowsSkipAsset: true,
    personRoles: ['platform_member', 'crew_rep'],
    companyFieldLabel: 'اسم البازار أو المتجر السياحي *',
    companyFieldPlaceholder: 'مثال: بازار الملكة بالمارينا',
    licenseFieldLabel: 'رقم السجل التجاري للبازار',
    licenseFieldPlaceholder: 'مثال: BAZ-904',
    step3Heading: 'مستندات توثيق البازار السياحي',
    step3Subheading: 'ارفع صورة السجل أو الهوية ليتم تفعيل كود الإحالة الخاص بالبازار.',
    accentClass: 'border-amber-500/40 bg-amber-950/25 text-amber-300'
  },
  {
    id: 'customer',
    title: 'عميل / سائح',
    subtitle: 'استعراض الأنشطة والرحلات المتاحة والحجز المباشر ومتابعة التذاكر',
    roleKey: 'customer',
    roleLabel: 'عميل / سائح',
    defaultAssetKind: 'none',
    allowsSkipAsset: true,
    personRoles: [],
    companyFieldLabel: 'نطاق التسجيل',
    companyFieldPlaceholder: '',
    licenseFieldLabel: '',
    licenseFieldPlaceholder: '',
    step3Heading: '',
    step3Subheading: '',
    accentClass: 'border-rose-500/40 bg-rose-950/25 text-rose-300'
  }
];

function getBlockIcon(blockId: string, roleKey?: UserRoleKey) {
  switch (blockId) {
    case 'driver':
      return Car;
    case 'delegate':
      return Briefcase;
    case 'activity_owner':
      return Compass;
    case 'executor':
      return UserCheck;
    case 'equipment_owner':
      return Wrench;
    case 'company_owner':
      return Building2;
    case 'tour_guide':
      return BadgeCheck;
    case 'trip_coordinator':
      return ListChecks;
    case 'bazaar_owner':
      return Store;
    case 'customer':
      return Globe;
    default:
      if (roleKey === 'driver') return Car;
      if (roleKey === 'equipment_owner') return Wrench;
      if (roleKey === 'delegate') return Briefcase;
      if (roleKey === 'tour_guide') return BadgeCheck;
      if (roleKey === 'trip_coordinator') return ListChecks;
      if (roleKey === 'bazaar_owner') return Store;
      if (roleKey === 'customer') return Globe;
      return Building2;
  }
}

export interface OnboardingRegistrationPayload {
  token: string;
  user: AppUser;
  selectedBlock: SubscriberTypeBlock;
  country?: string;
  city: string;
  licenseId: string;
  bioNotes: string;
  partnerRoleTypeId?: string;
  partnerOnboardingFields?: Record<string, string>;
  payoutDetails?: PartnerPayoutDetails;
  defaultServicePriceEGP?: number;
  uploadedDocuments?: Array<
    Omit<PartnerDocumentItem, 'id' | 'ownerUserId' | 'createdAt' | 'updatedAt' | 'status'>
  >;
  createdVehicle?: LogisticsVehicle;
  createdEquipment?: EquipmentItem;
}

export interface LoginOnboardingPageProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AppUser;
  isAuthenticatedSession: boolean;
  authStatus: ServerAuthStatus;
  companies?: AuthCompanyOption[];
  partnerRoleTypes?: PartnerRoleTypeDefinition[];
  activities?: Activity[];
  equipmentTypes?: EquipmentTypeDefinition[];
  equipmentProperties?: EquipmentPropertyItem[];
  pricingProperties?: PricingPropertyItem[];
  specGroups?: SpecGroupRecord[];
  categoryRecords?: CategoryRecord[];
  partners?: PartnerRecord[];
  personProfiles?: PersonProfile[];
  equipmentUnitKinds?: EquipmentUnitKindItem[];
  onCreateEquipmentUnitKind?: (input: {
    name: string;
    domainScope?: AssetCatalogScope;
    defaultCategoryId?: string;
    defaultTypeId?: string;
    description?: string;
  }) => EquipmentUnitKindItem;
  manufacturers?: ManufacturerRecord[];
  manufacturerModels?: ManufacturerModelRecord[];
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
  countriesRef?: CountryRecord[];
  citiesRef?: CityRecord[];
  meetingPointsRef?: MeetingPointRecord[];
  onCreateCountryRef?: (input: { name: string; code?: string }) => CountryRecord;
  onCreateCityRef?: (input: { countryId: string; name: string }) => CityRecord;
  onCreateMeetingPointRef?: (input: {
    countryId?: string;
    cityId: string;
    name: string;
    pointType?: 'meeting_point' | 'site' | 'both';
  }) => MeetingPointRecord;
  onAuthSuccess: (token: string, user: AppUser) => void;
  onCompleteOnboarding?: (payload: OnboardingRegistrationPayload) => void | Promise<void>;
  onLogout: () => void;
  onRefreshStatus: () => void;
}

export const LoginOnboardingPage: React.FC<LoginOnboardingPageProps> = ({
  isOpen,
  onClose,
  currentUser,
  isAuthenticatedSession,
  authStatus,
  companies = [],
  partnerRoleTypes = [],
  activities = [],
  equipmentTypes = [],
  equipmentProperties = [],
  pricingProperties = [],
  specGroups = [],
  categoryRecords = [],
  partners = [],
  personProfiles = [],
  equipmentUnitKinds = [],
  onCreateEquipmentUnitKind,
  manufacturers = [],
  manufacturerModels = [],
  onCreateManufacturer,
  onCreateManufacturerModel,
  countriesRef = [],
  citiesRef = [],
  meetingPointsRef = [],
  onCreateCountryRef,
  onCreateCityRef,
  onCreateMeetingPointRef,
  onAuthSuccess,
  onCompleteOnboarding,
  onLogout,
  onRefreshStatus
}) => {
  const [tab, setTab] = useState<'login' | 'register' | 'bootstrap'>(() =>
    !authStatus.adminConfigured ? 'bootstrap' : 'login'
  );
  const [regStep, setRegStep] = useState<'select_block' | 'profile' | 'asset'>('select_block');
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  // Login form state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Registration Step 2: Personal Profile state
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regCountry, setRegCountry] = useState(() => countriesRef[0]?.name || 'مصر');
  const [regCity, setRegCity] = useState(() => citiesRef[0]?.name || 'الغردقة');
  const [regLicenseId, setRegLicenseId] = useState('');
  const [regBioNotes, setRegBioNotes] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regPayoutMethod, setRegPayoutMethod] =
    useState<PartnerPayoutDetails['method']>('vodafone_cash');
  const [regPayoutAccount, setRegPayoutAccount] = useState('');
  const [deferDocuments, setDeferDocuments] = useState(false);
  const [defaultServicePriceEGP, setDefaultServicePriceEGP] = useState('350');

  // Dynamic persona onboarding fields & document uploads
  const [dynamicFieldValues, setDynamicFieldValues] = useState<Record<string, string>>({});
  const [docDrafts, setDocDrafts] = useState<
    Record<
      string,
      {
        fileName: string;
        fileDataUrl: string;
        documentNumber: string;
        expiryDate: string;
        notes: string;
      }
    >
  >({});

  // Customer-specific fields in Step 2
  const [regNationality, setRegNationality] = useState<string>('مصر');
  const [regCustomNationality, setRegCustomNationality] = useState<string>('');
  const [regPreferredLanguage, setRegPreferredLanguage] = useState<CustomerLanguageCode>('ar');
  const [regCustomerScope, setRegCustomerScope] = useState<'platform' | 'company'>('platform');
  const [regCompanyId, setRegCompanyId] = useState<string>(() => companies[0]?.id || 'user-ahmed');

  // Registration Step 3: Transport / Equipment state
  const [assetKind, setAssetKind] = useState<'vehicle' | 'equipment' | 'none'>('vehicle');

  // Vehicle fields (full SharedAssetForm draft in vehicle mode + location/AC/GPS)
  const [vehDraft, setVehDraft] = useState<EquipmentItem | null>(() =>
    buildInitialAssetDraft('vehicle', '', '')
  );
  const [vehValidationError, setVehValidationError] = useState<string | null>(null);
  const [vehCountry, setVehCountry] = useState('مصر');
  const [vehCity, setVehCity] = useState('الغردقة');
  const [vehZone, setVehZone] = useState('الممشى السياحي');
  const [vehDriverName, setVehDriverName] = useState('');
  const [vehDriverPhone, setVehDriverPhone] = useState('');
  const [vehHasAC, setVehHasAC] = useState(true);
  const [vehHasGPS, setVehHasGPS] = useState(true);

  // Equipment fields (full SharedAssetForm draft)
  const [eqDraft, setEqDraft] = useState<EquipmentItem | null>(() =>
    buildInitialAssetDraft('equipment', '', '')
  );
  const [eqValidationError, setEqValidationError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    if (!regCompanyId && companies.length > 0) {
      setRegCompanyId(companies[0].id);
    }
  }, [companies, regCompanyId]);

  useEffect(() => {
    if (authStatus.adminConfigured && tab === 'bootstrap') {
      setTab('login');
    }
  }, [authStatus.adminConfigured, tab]);

  const effectiveBlocks = React.useMemo<SubscriberTypeBlock[]>(() => {
    const activePersonas = partnerRoleTypes.filter((r) => r.isActive);
    const customerBlock =
      SUBSCRIBER_TYPE_BLOCKS.find((b) => b.id === 'customer') || SUBSCRIBER_TYPE_BLOCKS[7];

    if (activePersonas.length === 0) {
      return SUBSCRIBER_TYPE_BLOCKS;
    }

    const ACCENT_PALETTE = [
      'border-cyan-500/40 bg-cyan-950/25 text-cyan-300',
      'border-amber-500/40 bg-amber-950/25 text-amber-300',
      'border-emerald-500/40 bg-emerald-950/25 text-emerald-300',
      'border-teal-500/40 bg-teal-950/25 text-teal-300',
      'border-sky-500/40 bg-sky-950/25 text-sky-300',
      'border-violet-500/40 bg-violet-950/25 text-violet-300'
    ];

    const dynamicPartnerBlocks: SubscriberTypeBlock[] = activePersonas.map((role, idx) => {
      const reqAsset = role.requiresAssetCreation || 'none';
      return {
        id: role.id,
        title: role.name,
        subtitle: role.description,
        roleKey: role.authRoleKey,
        roleLabel: role.name,
        defaultAssetKind: reqAsset,
        allowsSkipAsset: reqAsset === 'none',
        personRoles: role.personProfileRoles,
        companyFieldLabel:
          role.authRoleKey === 'subscriber_owner'
            ? 'الاسم التجاري / اسم النشاط أو المنشأة *'
            : 'اسم الجهة / النشاط أو المنشأة',
        companyFieldPlaceholder: 'مثال: الاسم التجاري أو المكتب أو البازار...',
        licenseFieldLabel: 'رقم الترخيص / الكود المرجعي (اختياري)',
        licenseFieldPlaceholder: 'مثال: LIC-2026-01',
        step3Heading:
          reqAsset === 'vehicle'
            ? `بيانات السيارة والمستندات المطلوبة (${role.name})`
            : reqAsset === 'equipment'
              ? `بيانات المعدة والمستندات المطلوبة (${role.name})`
              : `صور ومستندات توثيق شخصية «${role.name}»`,
        step3Subheading:
          role.requiredDocuments.length > 0
            ? `يرجى إرفاق ${role.requiredDocuments.length} مستنداً محدداً في إدارة المرجع لهذه الشخصية.`
            : 'أكمل الخطوة لتفعيل الحساب مباشرة.',
        accentClass: ACCENT_PALETTE[idx % ACCENT_PALETTE.length],
        partnerRoleTypeId: role.id,
        onboardingFields: role.onboardingFields,
        requiredDocuments: role.requiredDocuments
      };
    });

    return [...dynamicPartnerBlocks, customerBlock];
  }, [partnerRoleTypes]);

  const activeCountries = React.useMemo(
    () => countriesRef.filter((c) => c.isActive),
    [countriesRef]
  );

  const selectedCountryRecord = React.useMemo(
    () =>
      activeCountries.find((c) => c.name === regCountry) ||
      activeCountries[0] ||
      null,
    [activeCountries, regCountry]
  );

  const activeCitiesForCountry = React.useMemo(() => {
    const active = citiesRef.filter((c) => c.isActive);
    if (!selectedCountryRecord) return active;
    const filtered = active.filter((c) => c.countryId === selectedCountryRecord.id);
    return filtered.length > 0 ? filtered : active;
  }, [citiesRef, selectedCountryRecord]);

  const activeMeetingPoints = React.useMemo(
    () => meetingPointsRef.filter((m) => m.isActive),
    [meetingPointsRef]
  );

  if (!isOpen) return null;

  const currentRoleKey = resolveUserRoleKey(currentUser);
  const selectedBlock =
    effectiveBlocks.find((b) => b.id === selectedBlockId) || effectiveBlocks[0];

  const resolvedRegNationality =
    regNationality === 'أخرى' ? regCustomNationality.trim() : regNationality;
  const selectedRegCompany = companies.find((c) => c.id === regCompanyId) || companies[0];

  const handleSelectSubscriberBlock = (block: SubscriberTypeBlock) => {
    setSelectedBlockId(block.id);
    setTab('register');
    setAssetKind(block.defaultAssetKind);
    setDynamicFieldValues({});
    setDocDrafts({});
    setMessage(null);
    setRegStep('profile');
  };

  const updateDocDraft = (
    key: string,
    patch: Partial<{
      fileName: string;
      fileDataUrl: string;
      documentNumber: string;
      expiryDate: string;
      notes: string;
    }>
  ) => {
    setDocDrafts((prev) => ({
      ...prev,
      [key]: {
        fileName: prev[key]?.fileName || '',
        fileDataUrl: prev[key]?.fileDataUrl || '',
        documentNumber: prev[key]?.documentNumber || '',
        expiryDate: prev[key]?.expiryDate || '',
        notes: prev[key]?.notes || '',
        ...patch
      }
    }));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password })
      });
      const json = (await res.json()) as { token?: string; user?: AppUser; error?: string };
      if (!res.ok || !json.token || !json.user) {
        setMessage({ type: 'error', text: json.error || 'تعذر تسجيل الدخول، تأكد من البيانات' });
        return;
      }
      onAuthSuccess(json.token, json.user);
      setPassword('');
      setMessage({ type: 'success', text: `مرحباً ${json.user.name}، تم تفعيل الجلسة بنجاح.` });
      onRefreshStatus();
      onClose();
    } catch {
      setMessage({ type: 'error', text: 'تعذر الاتصال بالخادم للتحقق من الدخول' });
    } finally {
      setLoading(false);
    }
  };

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/bootstrap-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName || 'أحمد الشناوي',
          phone: regPhone || '+201099234812',
          email: regEmail || 'admin@sanosa.com',
          companyName: regCompany || 'إدارة منصة SanoSa',
          password: regPassword
        })
      });
      const json = (await res.json()) as { token?: string; user?: AppUser; error?: string };
      if (!res.ok || !json.token || !json.user) {
        setMessage({ type: 'error', text: json.error || 'تعذر إعداد كلمة مرور المسؤول' });
        return;
      }
      onAuthSuccess(json.token, json.user);
      setRegPassword('');
      setMessage({ type: 'success', text: 'تم تأمين حساب صاحب الموقع وتفعيل الجلسة.' });
      onRefreshStatus();
      onClose();
    } catch {
      setMessage({ type: 'error', text: 'تعذر الاتصال بالخادم' });
    } finally {
      setLoading(false);
    }
  };

  const validateProfileStep = (): boolean => {
    setMessage(null);
    if (!regName.trim()) {
      setMessage({ type: 'error', text: 'يرجى إدخال الاسم الكامل في الملف الشخصي.' });
      return false;
    }
    if (!regPhone.trim() || regPhone.trim().length < 6) {
      setMessage({ type: 'error', text: 'يرجى إدخال رقم هاتف صحيح للتواصل والمطابقة.' });
      return false;
    }
    if (!regPassword || regPassword.length < 6) {
      setMessage({ type: 'error', text: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' });
      return false;
    }
    if (regPassword !== regConfirmPassword) {
      setMessage({ type: 'error', text: 'تأكيد كلمة المرور غير مطابق لكلمة المرور.' });
      return false;
    }
    if (
      (selectedBlock.id === 'company_owner' ||
        selectedBlock.id === 'activity_owner' ||
        selectedBlock.roleKey === 'subscriber_owner') &&
      !regCompany.trim()
    ) {
      setMessage({ type: 'error', text: `يرجى إدخال ${selectedBlock.companyFieldLabel.replace('*', '').trim()}.` });
      return false;
    }
    if (selectedBlock.roleKey !== 'customer' && selectedBlock.onboardingFields) {
      for (const field of selectedBlock.onboardingFields) {
        if (field.required && !(dynamicFieldValues[field.key] || '').trim()) {
          setMessage({ type: 'error', text: `يرجى استيفاء الحقل المطلوب: ${field.label}` });
          return false;
        }
      }
    }
    if (selectedBlock.roleKey === 'customer' && !resolvedRegNationality) {
      setMessage({ type: 'error', text: 'يرجى تحديد الجنسية لحساب العميل.' });
      return false;
    }
    if (
      selectedBlock.roleKey === 'customer' &&
      regCustomerScope === 'company' &&
      !selectedRegCompany
    ) {
      setMessage({ type: 'error', text: 'يرجى اختيار الشركة التابع لها حساب العميل.' });
      return false;
    }
    return true;
  };

  const handleEquipmentTypeChange = (newTypeId: string) => {
    setEqDraft((prev) => {
      if (!prev) return prev;
      const typeDef = equipmentTypes.find((t) => t.id === newTypeId);
      return {
        ...prev,
        typeId: newTypeId,
        dynamicSpecs: typeDef
          ? buildDynamicSpecsFromType(typeDef, prev.dynamicSpecs)
          : prev.dynamicSpecs
      };
    });
  };

  const handleVehicleTypeChange = (newTypeId: string) => {
    setVehDraft((prev) => {
      if (!prev) return prev;
      const typeDef = equipmentTypes.find((t) => t.id === newTypeId);
      return {
        ...prev,
        typeId: newTypeId,
        dynamicSpecs: typeDef
          ? buildDynamicSpecsFromType(typeDef, prev.dynamicSpecs)
          : prev.dynamicSpecs
      };
    });
  };

  const handleContinueToAssetStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateProfileStep()) return;
    if (selectedBlock.roleKey === 'customer') {
      void executeRegistrationSubmission();
      return;
    }
    if (!vehDriverName.trim()) setVehDriverName(regName.trim());
    if (!vehDriverPhone.trim()) setVehDriverPhone(regPhone.trim());
    if (regCity.trim()) setVehCity(regCity.trim());
    const ownerLabel = regName.trim();
    const companyLabel = regCompany.trim() || `${selectedBlock.title} · ${regName.trim()}`;
    setVehDraft((prev) => {
      const base = prev || buildInitialAssetDraft('vehicle', ownerLabel, companyLabel);
      return {
        ...base,
        ownerName: ownerLabel || base.ownerName,
        ownerCompanyName: companyLabel,
        ownershipDetails:
          base.ownershipType === 'owned'
            ? `صاحب النشاط: ${ownerLabel}${regCompany.trim() ? ` — ${regCompany.trim()}` : ''}`
            : base.ownershipDetails
      };
    });
    setEqDraft((prev) => {
      const base = prev || buildInitialAssetDraft('equipment', ownerLabel, companyLabel);
      return {
        ...base,
        ownerName: ownerLabel || base.ownerName,
        ownerCompanyName: companyLabel,
        ownershipDetails:
          base.ownershipType === 'owned'
            ? `صاحب النشاط: ${ownerLabel}${regCompany.trim() ? ` — ${regCompany.trim()}` : ''}`
            : base.ownershipDetails
      };
    });
    setVehValidationError(null);
    setEqValidationError(null);
    setRegStep('asset');
  };

  const executeRegistrationSubmission = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateProfileStep()) return;

    if (selectedBlock.roleKey !== 'customer') {
      if (assetKind === 'vehicle') {
        if (!vehDraft || !vehDraft.name.trim()) {
          setMessage({ type: 'error', text: 'يرجى إدخال اسم السيارة أو وسيلة النقل.' });
          return;
        }
        if (!vehDraft.operationalData.serialOrRegistrationNo?.trim()) {
          setMessage({ type: 'error', text: 'يرجى إدخال رقم اللوحة / الكود التشغيلي لوسيلة النقل.' });
          return;
        }
        if (
          categoryRecords.length > 0 &&
          (!vehDraft.linkedCategoryIds || vehDraft.linkedCategoryIds.length === 0)
        ) {
          const catErrorMsg =
            'لابد من اختيار فئة واحدة على الأقل من قائمة البحث لربط وسيلة النقل بها.';
          setVehValidationError(catErrorMsg);
          setMessage({ type: 'error', text: catErrorMsg });
          return;
        }
        setVehValidationError(null);
      } else if (assetKind === 'equipment') {
        if (!eqDraft || !eqDraft.name.trim()) {
          setMessage({ type: 'error', text: 'يرجى إدخال اسم المعدة التشغيلية.' });
          return;
        }
        if (
          categoryRecords.length > 0 &&
          (!eqDraft.linkedCategoryIds || eqDraft.linkedCategoryIds.length === 0)
        ) {
          const catErrorMsg =
            'لابد من اختيار فئة واحدة على الأقل من قائمة البحث لربط المعدة بها، حتى تظهر تلقائياً عند إنشاء نشاط جديد.';
          setEqValidationError(catErrorMsg);
          setMessage({ type: 'error', text: catErrorMsg });
          return;
        }
        setEqValidationError(null);
      } else if (!selectedBlock.allowsSkipAsset) {
        setMessage({
          type: 'error',
          text: `تخصص «${selectedBlock.title}» يتطلب تسجيل بيانات ${
            selectedBlock.defaultAssetKind === 'vehicle' ? 'السيارة' : 'المعدة'
          } لإتمام التفعيل.`
        });
        return;
      }
    }

    if (selectedBlock.roleKey !== 'customer' && selectedBlock.requiredDocuments?.length) {
      for (const doc of selectedBlock.requiredDocuments) {
        const docKey = (doc.dedupKey || doc.docType || doc.id).trim().toLowerCase();
        const draft = docDrafts[docKey];
        if (!deferDocuments && doc.required && !draft?.fileDataUrl) {
          setMessage({
            type: 'error',
            text: `يرجى رفع صورة المستند المطلوب: «${doc.label}» أو تفعيل خيار الإرفاق لاحقاً.`
          });
          return;
        }
      }
    }

    setLoading(true);
    setMessage(null);
    try {
      const resolvedCompanyName =
        selectedBlock.roleKey === 'customer'
          ? regCustomerScope === 'company'
            ? selectedRegCompany?.companyName || 'حساب عميل شركة'
            : 'حساب عميل منصة'
          : regCompany.trim() || `${selectedBlock.title} · ${regName.trim()}`;

      const payoutPayload: PartnerPayoutDetails | undefined =
        selectedBlock.roleKey !== 'customer'
          ? {
              method: regPayoutMethod,
              accountRef: regPayoutAccount.trim()
            }
          : undefined;
      const parsedDefaultPrice =
        selectedBlock.roleKey !== 'customer' && assetKind !== 'none'
          ? Math.max(0, Number(defaultServicePriceEGP) || 0)
          : undefined;

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName.trim(),
          phone: regPhone.trim(),
          email: regEmail.trim() || undefined,
          companyName: resolvedCompanyName,
          roleKey: selectedBlock.roleKey,
          roleLabel: selectedBlock.roleLabel,
          ...(selectedBlock.roleKey !== 'customer'
            ? {
                partnerVerificationStatus: 'pending_review',
                payoutDetails: payoutPayload,
                defaultServicePriceEGP: parsedDefaultPrice
              }
            : {}),
          ...(selectedBlock.roleKey === 'customer'
            ? {
                nationality: resolvedRegNationality,
                preferredLanguage: isEgyptianNationality(resolvedRegNationality)
                  ? 'ar'
                  : regPreferredLanguage === 'ar'
                    ? 'en'
                    : regPreferredLanguage,
                customerScope: regCustomerScope,
                registeredCompanyId:
                  regCustomerScope === 'company' ? selectedRegCompany?.id : undefined,
                registeredCompanyName:
                  regCustomerScope === 'company' ? selectedRegCompany?.companyName : undefined,
                registrationSource:
                  regCustomerScope === 'company' ? 'company_page' : 'platform_signup'
              }
            : {}),
          password: regPassword
        })
      });

      const json = (await res.json()) as { token?: string; user?: AppUser; error?: string };
      if (!res.ok || !json.token || !json.user) {
        setMessage({ type: 'error', text: json.error || 'تعذر إنشاء الحساب' });
        return;
      }

      const today = new Date().toISOString().split('T')[0];
      let createdVehicle: LogisticsVehicle | undefined;
      let createdEquipment: EquipmentItem | undefined;

      if (selectedBlock.roleKey !== 'customer' && assetKind === 'vehicle') {
        const vehToSave =
          vehDraft || buildInitialAssetDraft('vehicle', json.user.name, json.user.companyName);
        createdVehicle = mapAssetDraftToLogisticsVehicle({
          draft: vehToSave,
          ownerId: json.user.id,
          ownerName: json.user.name,
          ownerCompanyName: json.user.companyName,
          country: vehCountry,
          city: vehCity,
          zone: vehZone,
          driverName: vehDriverName,
          driverPhone: vehDriverPhone || json.user.phone,
          hasAC: vehHasAC,
          hasGPS: vehHasGPS,
          fallbackCity: regCity.trim() || 'الغردقة'
        });
        if (parsedDefaultPrice && createdVehicle.pricePerTripEGP <= 0) {
          createdVehicle = {
            ...createdVehicle,
            pricePerTripEGP: parsedDefaultPrice,
            pricePerTripEUR: Math.round(parsedDefaultPrice / 52)
          };
        }
      } else if (selectedBlock.roleKey !== 'customer' && assetKind === 'equipment') {
        const draftToSave =
          eqDraft || buildInitialAssetDraft('equipment', json.user.name, json.user.companyName);
        createdEquipment = {
          ...draftToSave,
          ownerId: json.user.id,
          ownerName: json.user.name,
          ownerCompanyName: json.user.companyName,
          ownershipDetails:
            draftToSave.ownershipType === 'owned'
              ? `صاحب النشاط: ${json.user.name} — ${json.user.companyName}`
              : draftToSave.ownershipDetails,
          updatedAt: today
        };
      }

      const uploadedDocuments: OnboardingRegistrationPayload['uploadedDocuments'] = [];
      if (selectedBlock.roleKey !== 'customer' && selectedBlock.requiredDocuments?.length) {
        for (const doc of selectedBlock.requiredDocuments) {
          const docKey = (doc.dedupKey || doc.docType || doc.id).trim().toLowerCase();
          const draft = docDrafts[docKey];
          if (draft?.fileDataUrl) {
            uploadedDocuments.push({
              docType: doc.docType,
              title: doc.label,
              documentNumber: draft.documentNumber.trim() || '',
              expiryDate: draft.expiryDate || undefined,
              fileName: draft.fileName,
              fileDataUrl: draft.fileDataUrl,
              notes: draft.notes.trim() || undefined
            });
          }
        }
      }

      if (onCompleteOnboarding) {
        await onCompleteOnboarding({
          token: json.token,
          user: json.user,
          selectedBlock,
          country: regCountry.trim(),
          city: regCity.trim() || 'الغردقة',
          licenseId: regLicenseId.trim(),
          bioNotes: regBioNotes.trim(),
          partnerRoleTypeId: selectedBlock.partnerRoleTypeId,
          partnerOnboardingFields: dynamicFieldValues,
          payoutDetails: payoutPayload,
          defaultServicePriceEGP: parsedDefaultPrice,
          uploadedDocuments,
          createdVehicle,
          createdEquipment
        });
      } else {
        onAuthSuccess(json.token, json.user);
      }

      setRegPassword('');
      setRegConfirmPassword('');
      onRefreshStatus();
      onClose();
    } catch {
      setMessage({ type: 'error', text: 'تعذر الاتصال بالخادم لإتمام التسجيل' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-slate-950 text-slate-100 overflow-y-auto flex flex-col"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center shrink-0">
              <Anchor className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-white truncate">
                بوابة تسجيل الدخول واشتراك التخصصات
              </h1>
              <p className="text-[11px] text-slate-400 truncate">
                SanoSa · Siyahia — دخول آمن وتسجيل موجه للملف الشخصي ووسيلة التشغيل
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticatedSession && (
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                <span className="text-emerald-300 font-semibold">
                  {currentUser.name} · {USER_ROLE_LABELS[currentRoleKey]}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setMessage({ type: 'success', text: 'تم تسجيل الخروج من الجلسة الموثّقة.' });
                  }}
                  className="text-rose-300 hover:text-rose-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>خروج</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4 text-slate-400" />
              <span className="hidden sm:inline">العودة للنظام</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Top Mode Tabs */}
        <div className="max-w-3xl mx-auto flex flex-wrap items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setMessage(null);
            }}
            className={`flex-1 min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              tab === 'login' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>تسجيل الدخول</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('register');
              setMessage(null);
              if (!selectedBlockId) setRegStep('select_block');
            }}
            className={`flex-1 min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              tab === 'register' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>تسجيل مشترك جديد (بلوكات التخصص)</span>
          </button>

          {!authStatus.adminConfigured && (
            <button
              type="button"
              onClick={() => {
                setTab('bootstrap');
                setMessage(null);
              }}
              className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                tab === 'bootstrap' ? 'bg-amber-600 text-white' : 'text-amber-300 hover:text-white'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>تأمين المسؤول</span>
            </button>
          )}
        </div>

        {/* Status Alert */}
        {message && (
          <div
            className={`max-w-4xl mx-auto px-4 py-3 rounded-xl border text-xs sm:text-sm flex items-center gap-2.5 ${
              message.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                : 'bg-rose-950/60 border-rose-700/60 text-rose-200'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* TAB 1: LOGIN */}
        {tab === 'login' && (
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="space-y-1.5 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>دخول المشتركين والعملاء والإدارة</span>
                </div>
                <h2 className="text-xl font-bold text-white">تسجيل الدخول إلى حسابك</h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  أدخل البريد الإلكتروني أو رقم الهاتف المسجل وكلمة المرور للوصول مباشرةً إلى لوحة تخصصك.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    البريد الإلكتروني أو رقم الهاتف أو admin *
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="example@domain.com أو +2010..."
                    className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    كلمة المرور *
                  </label>
                  <div className="relative">
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      aria-label="إظهار أو إخفاء كلمة المرور"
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
                  disabled={loading}
                  className="w-full min-h-[44px] rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{loading ? 'جاري التحقق والدخول...' : 'دخول إلى الحساب'}</span>
                </button>
              </form>

              <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-400">
                  ليس لديك حساب بعد؟ اختر تخصصك وسجّل ملفك ووسيلتك مباشرةً
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setRegStep('select_block');
                    setMessage(null);
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  اختيار نوع المشترك ←
                </button>
              </div>
            </div>

            {/* Right-side / Opposite column: Quick Subscriber Blocks Preview */}
            <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-bold text-white">انضم الآن حسب تخصصك</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    اضغط على أي بلوك للانتقال فوراً إلى تعبئة الملف الشخصي ووسيلة النقل أو المعدة
                  </p>
                </div>
                <Sparkles className="w-5 h-5 text-cyan-400 shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {effectiveBlocks.map((block) => {
                  const Icon = getBlockIcon(block.id, block.roleKey);
                  return (
                    <button
                      key={block.id}
                      type="button"
                      onClick={() => handleSelectSubscriberBlock(block)}
                      className="group text-right bg-slate-950 hover:bg-slate-800/70 border border-slate-800 hover:border-cyan-500/50 rounded-xl p-3.5 transition-all cursor-pointer flex items-start gap-3"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${block.accentClass}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                            {block.title}
                          </span>
                          <ArrowLeft className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 shrink-0" />
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          {block.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: BOOTSTRAP ADMIN */}
        {tab === 'bootstrap' && !authStatus.adminConfigured && (
          <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-xs sm:text-sm text-amber-200 flex items-start gap-3">
              <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-amber-300 mb-1">الإعداد الأولي لحساب صاحب المنصة</div>
                <span>
                  اختر كلمة مرور قوية لحماية لوحة التحكم وسيتوقف هذا النموذج تلقائياً فور التفعيل.
                </span>
              </div>
            </div>

            <form onSubmit={handleBootstrapAdmin} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    اسم المسؤول
                  </label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="أحمد الشناوي"
                    className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    رقم الهاتف
                  </label>
                  <input
                    type="text"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+201099234812"
                    className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  كلمة مرور المسؤول (6 أحرف على الأقل) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="اختر كلمة مرور قوية"
                  className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'جاري التفعيل...' : 'تعيين كلمة مرور المسؤول وتأمين المنصة'}
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: SUBSCRIBER TYPE BLOCKS & GUIDED REGISTRATION */}
        {tab === 'register' && (
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Stepper Progress */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setRegStep('select_block');
                    setMessage(null);
                  }}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-right flex items-center gap-3 transition-colors cursor-pointer ${
                    regStep === 'select_block'
                      ? 'bg-cyan-600/20 border-cyan-500/60 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-300 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold">تحديد نوع المشترك</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {selectedBlockId ? `المختار: ${selectedBlock.title}` : 'اختر تخصصك من البلوكات'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!selectedBlockId}
                  onClick={() => {
                    if (selectedBlockId) {
                      setRegStep('profile');
                      setMessage(null);
                    }
                  }}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-right flex items-center gap-3 transition-colors ${
                    regStep === 'profile'
                      ? 'bg-cyan-600/20 border-cyan-500/60 text-white cursor-pointer'
                      : selectedBlockId
                        ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700 cursor-pointer'
                        : 'bg-slate-950/50 border-slate-800/60 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <span className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-300 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold">تعبئة الملف الشخصي</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      البيانات الأساسية والترخيص والمدينة
                    </div>
                  </div>
                </button>

                <div
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-right flex items-center gap-3 transition-colors ${
                    regStep === 'asset'
                      ? 'bg-cyan-600/20 border-cyan-500/60 text-white'
                      : 'bg-slate-950/70 border-slate-800/80 text-slate-400'
                  }`}
                >
                  <span className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-300 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                    3
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold">
                      {selectedBlockId && selectedBlock.roleKey === 'customer'
                        ? 'تفعيل حساب العميل'
                        : 'وسيلة النقل / المعدة حسب التخصص'}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {selectedBlockId && selectedBlock.roleKey === 'customer'
                        ? 'يتم التفعيل مباشرةً بعد الخطوة 2'
                        : selectedBlockId
                          ? selectedBlock.defaultAssetKind === 'equipment'
                            ? 'المعدة والترخيص والتسعير'
                            : 'المركبة ورقم اللوحة والسعة'
                          : 'تُخصص تلقائياً حسب اختيارك'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 1: SELECT SUBSCRIBER BLOCK */}
            {regStep === 'select_block' && (
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-white">
                      اختر نوع المشترك للانتقال لتعبئة ملفك الشخصي ووسيلتك
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      كل بلوك يوجّهك تلقائياً إلى نموذج الملف الشخصي ثم نموذج وسيلة النقل أو المعدة الموافقة لتخصصك.
                    </p>
                  </div>
                  <div className="text-xs font-mono text-cyan-300">
                    {effectiveBlocks.length} تخصصات متاحة
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {effectiveBlocks.map((block) => {
                    const Icon = getBlockIcon(block.id, block.roleKey);
                    const isSelected = selectedBlockId === block.id;
                    const nextFlowLabel =
                      block.roleKey === 'customer'
                        ? 'ملف العميل والجنسية ← تفعيل مباشر'
                        : block.defaultAssetKind === 'equipment'
                          ? 'ملف شخصي ← بيانات المعدة'
                          : block.allowsSkipAsset
                            ? 'ملف شخصي ← وسيلة التنقل (اختياري)'
                            : 'ملف شخصي ← بيانات السيارة';

                    return (
                      <button
                        key={block.id}
                        type="button"
                        onClick={() => handleSelectSubscriberBlock(block)}
                        className={`group text-right rounded-2xl border p-5 transition-all flex flex-col justify-between gap-4 cursor-pointer min-h-[188px] ${
                          isSelected
                            ? 'bg-slate-900 border-cyan-400'
                            : 'bg-slate-900 border-slate-800 hover:border-cyan-500/60 hover:bg-slate-900/90'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div
                              className={`w-12 h-12 rounded-xl border flex items-center justify-center ${block.accentClass}`}
                            >
                              <Icon className="w-6 h-6" />
                            </div>
                            <span className="text-[11px] font-bold text-cyan-300 group-hover:translate-x-[-2px] transition-transform flex items-center gap-1">
                              <span>اختيار</span>
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </span>
                          </div>

                          <div>
                            <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                              {block.title}
                            </h3>
                            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                              {block.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-800/90 text-[11px] text-slate-300 font-medium">
                          {nextFlowLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* STEP 2: PERSONAL PROFILE */}
            {regStep === 'profile' && (
              <form
                onSubmit={handleContinueToAssetStep}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6"
              >
                {/* Selected Block Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    {(() => {
                      const SelectedIcon = getBlockIcon(selectedBlock.id, selectedBlock.roleKey);
                      return (
                        <div
                          className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${selectedBlock.accentClass}`}
                        >
                          <SelectedIcon className="w-5 h-5" />
                        </div>
                      );
                    })()}
                    <div>
                      <div className="text-xs text-cyan-300 font-semibold">
                        الخطوة 2 · تعبئة الملف الشخصي لتخصص: {selectedBlock.title}
                      </div>
                      <div className="text-sm font-bold text-white mt-0.5">
                        {selectedBlock.subtitle}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setRegStep('select_block');
                      setMessage(null);
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 whitespace-nowrap cursor-pointer"
                  >
                    تغيير نوع المشترك
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      الاسم الكامل *
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="الاسم الثلاثي كما يظهر في العقود والحجوزات"
                      className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      رقم الهاتف (واتساب / اتصال) *
                    </label>
                    <input
                      type="text"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+2010..."
                      className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      البريد الإلكتروني
                    </label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      كلمة المرور (6 أحرف على الأقل) *
                    </label>
                    <div className="relative">
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showRegPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      تأكيد كلمة المرور *
                    </label>
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="أعد إدخال كلمة المرور"
                      className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                {selectedBlock.roleKey !== 'customer' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        {selectedBlock.companyFieldLabel}
                      </label>
                      <input
                        type="text"
                        value={regCompany}
                        onChange={(e) => setRegCompany(e.target.value)}
                        placeholder={selectedBlock.companyFieldPlaceholder}
                        className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        {selectedBlock.licenseFieldLabel}
                      </label>
                      <input
                        type="text"
                        value={regLicenseId}
                        onChange={(e) => setRegLicenseId(e.target.value)}
                        placeholder={selectedBlock.licenseFieldPlaceholder}
                        className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-cyan-300 font-mono focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        الدولة (من إدارة المرجع)
                      </label>
                      {activeCountries.length > 0 ? (
                        <select
                          value={regCountry}
                          onChange={(e) => {
                            const nextCountryName = e.target.value;
                            setRegCountry(nextCountryName);
                            const matchedCountry = activeCountries.find(
                              (c) => c.name === nextCountryName
                            );
                            if (matchedCountry) {
                              const firstCity = citiesRef.find(
                                (cty) => cty.isActive && cty.countryId === matchedCountry.id
                              );
                              if (firstCity) setRegCity(firstCity.name);
                            }
                          }}
                          className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-500"
                        >
                          {activeCountries.map((cnt) => (
                            <option key={cnt.id} value={cnt.name}>
                              {cnt.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={regCountry}
                          onChange={(e) => setRegCountry(e.target.value)}
                          placeholder="مصر"
                          className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-500"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        المدينة / نطاق التشغيل (من إدارة المرجع)
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        {activeCitiesForCountry.length > 0 ? (
                          <select
                            value={regCity}
                            onChange={(e) => setRegCity(e.target.value)}
                            className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl pr-9 pl-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-500"
                          >
                            {activeCitiesForCountry.map((cty) => (
                              <option key={cty.id} value={cty.name}>
                                {cty.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={regCity}
                            onChange={(e) => setRegCity(e.target.value)}
                            placeholder="الغردقة، شرم الشيخ، دهب، الأقصر..."
                            className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl pr-9 pl-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-500"
                          />
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        طريقة استلام المستحقات المالية
                      </label>
                      <select
                        value={regPayoutMethod}
                        onChange={(e) =>
                          setRegPayoutMethod(e.target.value as PartnerPayoutDetails['method'])
                        }
                        className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-500"
                      >
                        <option value="vodafone_cash">محفظة إلكترونية (فودافون / أورانج / اتصالات)</option>
                        <option value="instapay">InstaPay إنستا باي</option>
                        <option value="bank_transfer">تحويل بنكي (IBAN)</option>
                        <option value="cash">تحصيل نقدي من المقر</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        رقم محفظة التحويل / InstaPay / IBAN
                      </label>
                      <input
                        type="text"
                        value={regPayoutAccount}
                        onChange={(e) => setRegPayoutAccount(e.target.value)}
                        placeholder="010xxxxxxx أو alias@instapay"
                        className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        ملاحظات الخبرة والتخصص
                      </label>
                      <input
                        type="text"
                        value={regBioNotes}
                        onChange={(e) => setRegBioNotes(e.target.value)}
                        placeholder="اللغات، سنوات الخبرة، أو تفاصيل التشغيل..."
                        className="w-full min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    {selectedBlock.onboardingFields &&
                      selectedBlock.onboardingFields.length > 0 && (
                        <div className="sm:col-span-2 bg-slate-950 border border-cyan-500/30 rounded-xl p-4 space-y-3">
                          <div className="text-xs font-bold text-cyan-300">
                            بيانات تخصص «{selectedBlock.title}» (حسب إعدادات إدارة المرجع)
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {selectedBlock.onboardingFields.map((field) => {
                              const kLower = field.key.toLowerCase();
                              const isMeetingPointField =
                                activeMeetingPoints.length > 0 &&
                                (kLower.includes('marina') ||
                                  kLower.includes('meeting') ||
                                  kLower.includes('location'));
                              const isCityField =
                                citiesRef.length > 0 && kLower.includes('city');

                              return (
                                <div key={field.id}>
                                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                                    {field.label} {field.required && <span className="text-rose-400">*</span>}
                                  </label>
                                  {isMeetingPointField ? (
                                    <select
                                      required={field.required}
                                      value={dynamicFieldValues[field.key] || ''}
                                      onChange={(e) =>
                                        setDynamicFieldValues((prev) => ({
                                          ...prev,
                                          [field.key]: e.target.value
                                        }))
                                      }
                                      className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                                    >
                                      <option value="">-- اختر من نقاط إدارة المرجع --</option>
                                      {activeMeetingPoints.map((mp) => (
                                        <option key={mp.id} value={mp.name}>
                                          {mp.name}
                                        </option>
                                      ))}
                                    </select>
                                  ) : isCityField ? (
                                    <select
                                      required={field.required}
                                      value={dynamicFieldValues[field.key] || ''}
                                      onChange={(e) =>
                                        setDynamicFieldValues((prev) => ({
                                          ...prev,
                                          [field.key]: e.target.value
                                        }))
                                      }
                                      className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                                    >
                                      <option value="">-- اختر المدينة --</option>
                                      {citiesRef
                                        .filter((c) => c.isActive)
                                        .map((cty) => (
                                          <option key={cty.id} value={cty.name}>
                                            {cty.name}
                                          </option>
                                        ))}
                                    </select>
                                  ) : field.fieldType === 'select' &&
                                    (field.options?.length || 0) > 0 ? (
                                    <select
                                      required={field.required}
                                      value={dynamicFieldValues[field.key] || ''}
                                      onChange={(e) =>
                                        setDynamicFieldValues((prev) => ({
                                          ...prev,
                                          [field.key]: e.target.value
                                        }))
                                      }
                                      className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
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
                                      required={field.required}
                                      value={dynamicFieldValues[field.key] || ''}
                                      onChange={(e) =>
                                        setDynamicFieldValues((prev) => ({
                                          ...prev,
                                          [field.key]: e.target.value
                                        }))
                                      }
                                      placeholder={field.placeholder || ''}
                                      className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                  </div>
                ) : (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          الجنسية *
                        </label>
                        <select
                          required
                          value={regNationality}
                          onChange={(e) => {
                            const nextNat = e.target.value;
                            setRegNationality(nextNat);
                            if (isEgyptianNationality(nextNat)) {
                              setRegPreferredLanguage('ar');
                            } else if (regPreferredLanguage === 'ar') {
                              setRegPreferredLanguage('en');
                            }
                          }}
                          className="w-full min-h-[42px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                        >
                          {CUSTOMER_NATIONALITY_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.labelAr}
                            </option>
                          ))}
                        </select>
                      </div>

                      {regNationality === 'أخرى' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                            أدخل الجنسية *
                          </label>
                          <input
                            type="text"
                            required
                            value={regCustomNationality}
                            onChange={(e) => setRegCustomNationality(e.target.value)}
                            placeholder="مثال: إسبانيا، كندا، اليابان..."
                            className="w-full min-h-[42px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {!isEgyptianNationality(resolvedRegNationality) && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                            لغة العميل (عرض صفحة العميل) *
                          </label>
                          <select
                            required
                            value={regPreferredLanguage === 'ar' ? 'en' : regPreferredLanguage}
                            onChange={(e) =>
                              setRegPreferredLanguage(normalizeCustomerLanguage(e.target.value))
                            }
                            className="w-full min-h-[42px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                          >
                            {CUSTOMER_LANGUAGE_OPTIONS.map((opt) => (
                              <option key={opt.code} value={opt.code}>
                                {opt.labelAr}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div className="flex items-end">
                        <div className="text-xs text-cyan-300 font-medium pb-2">
                          {isEgyptianNationality(resolvedRegNationality)
                            ? 'التسعير التلقائي المعتمد: السعر المصري فقط (ج.م)'
                            : 'التسعير التلقائي المعتمد: السعر الأجنبي فقط (€)'}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-2">
                        نوع ارتباط العميل *
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setRegCustomerScope('platform')}
                          className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                            regCustomerScope === 'platform'
                              ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          عميل منصة (جميع الشركات)
                        </button>
                        <button
                          type="button"
                          onClick={() => setRegCustomerScope('company')}
                          className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                            regCustomerScope === 'company'
                              ? 'bg-amber-600/20 border-amber-500 text-amber-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          عميل شركة (صفحة الشركة)
                        </button>
                      </div>
                    </div>

                    {regCustomerScope === 'company' && companies.length > 0 && (
                      <div className="space-y-2.5">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                            اختر الشركة / موقع المشترك *
                          </label>
                          <select
                            value={selectedRegCompany?.id || ''}
                            onChange={(e) => setRegCompanyId(e.target.value)}
                            className="w-full min-h-[42px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                          >
                            {companies.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.siteName || c.companyName} ({c.ownerName})
                              </option>
                            ))}
                          </select>
                        </div>

                        {selectedRegCompany && (
                          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2 text-[11px]">
                            <div className="flex items-center gap-2.5">
                              {selectedRegCompany.logoUrl && (
                                <img
                                  src={selectedRegCompany.logoUrl}
                                  alt={selectedRegCompany.siteName || selectedRegCompany.companyName}
                                  className="w-9 h-9 rounded-lg object-contain bg-white p-0.5 border border-slate-700 shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="font-bold text-white truncate">
                                  {selectedRegCompany.siteName || selectedRegCompany.companyName}
                                </div>
                                {selectedRegCompany.domain && (
                                  <div className="text-[10px] font-mono text-cyan-300 truncate" dir="ltr">
                                    {selectedRegCompany.domain}
                                  </div>
                                )}
                              </div>
                            </div>
                            {selectedRegCompany.siteTagline && (
                              <p className="text-slate-400 leading-relaxed">
                                {selectedRegCompany.siteTagline}
                              </p>
                            )}
                            {selectedRegCompany.sitePolicy && (
                              <p className="text-slate-300 border-t border-slate-800 pt-1.5 leading-relaxed">
                                <strong className="text-emerald-300">سياسة الموقع: </strong>
                                {selectedRegCompany.sitePolicy}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setRegStep('select_block');
                      setMessage(null);
                    }}
                    className="min-h-[44px] px-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                    <span>رجوع لاختيار نوع المشترك</span>
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="min-h-[44px] px-6 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {selectedBlock.roleKey === 'customer' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{loading ? 'جاري الإنشاء...' : 'إتمام تسجيل العميل والدخول للمتجر'}</span>
                      </>
                    ) : (
                      <>
                        <span>التالي: تعبئة وسيلة النقل / المعدة</span>
                        <ArrowLeft className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: ASSET / TRANSPORT FORM TAILORED TO SPECIALIZATION */}
            {regStep === 'asset' && selectedBlock.roleKey !== 'customer' && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <div>
                    <div className="text-xs text-cyan-300 font-semibold">
                      الخطوة 3 · {selectedBlock.title} ({regName})
                    </div>
                    <h3 className="text-base font-bold text-white mt-0.5">
                      {selectedBlock.step3Heading}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">{selectedBlock.step3Subheading}</p>
                  </div>
                </div>

                {/* Dynamic Required Documents for Selected Persona (from إدارة المرجع) */}
                {selectedBlock.requiredDocuments && selectedBlock.requiredDocuments.length > 0 && (
                  <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2 text-sm font-bold text-white">
                        <FileText className="w-4 h-4 text-emerald-400" />
                        <span>المستندات المطلوبة لتوثيق شخصية «{selectedBlock.title}»</span>
                      </div>
                      <span className="text-[11px] text-cyan-300 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>مرتبطة ديناميكياً بإدارة المرجع</span>
                      </span>
                    </div>

                    <label className="flex items-center gap-2.5 bg-slate-900 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deferDocuments}
                        onChange={(e) => setDeferDocuments(e.target.checked)}
                        className="rounded border-slate-600"
                      />
                      <span>
                        رفع المستندات لاحقاً (مهلة 48 ساعة — يدخل الحساب بحالة قيد المراجعة)
                      </span>
                    </label>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {selectedBlock.requiredDocuments.map((doc) => {
                        const docKey = (doc.dedupKey || doc.docType || doc.id).trim().toLowerCase();
                        const effectiveReq = doc.required && !deferDocuments;
                        const draft = docDrafts[docKey] || {
                          fileName: '',
                          fileDataUrl: '',
                          documentNumber: '',
                          expiryDate: '',
                          notes: ''
                        };
                        return (
                          <div
                            key={docKey}
                            className={`bg-slate-900 border rounded-xl p-3.5 space-y-2.5 text-xs ${
                              draft.fileDataUrl
                                ? 'border-emerald-500/40'
                                : effectiveReq
                                  ? 'border-slate-700'
                                  : 'border-slate-800'
                            }`}
                          >
                            <div className="font-bold text-white">
                              {doc.label}{' '}
                              {effectiveReq ? (
                                <span className="text-rose-400">*</span>
                              ) : (
                                <span className="text-slate-500 font-normal">(اختياري / مؤجل)</span>
                              )}
                            </div>
                            {doc.description && (
                              <p className="text-[11px] text-slate-400">{doc.description}</p>
                            )}

                            <DeviceFilePickerButton
                              label="رفع صورة المستند من الجهاز"
                              changeLabel="تغيير الصورة"
                              accept="image/*,.pdf"
                              fileName={draft.fileName}
                              previewUrl={draft.fileDataUrl}
                              onFileSelected={(file) =>
                                updateDocDraft(docKey, {
                                  fileName: file.fileName,
                                  fileDataUrl: file.dataUrl
                                })
                              }
                              onClear={() =>
                                updateDocDraft(docKey, {
                                  fileName: '',
                                  fileDataUrl: ''
                                })
                              }
                            />

                            {(doc.requiresDocNumber || doc.requiresExpiryDate) && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {doc.requiresDocNumber && (
                                  <input
                                    type="text"
                                    value={draft.documentNumber}
                                    onChange={(e) =>
                                      updateDocDraft(docKey, { documentNumber: e.target.value })
                                    }
                                    placeholder="رقم المستند / الترخيص..."
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                                  />
                                )}
                                {doc.requiresExpiryDate && (
                                  <input
                                    type="date"
                                    value={draft.expiryDate}
                                    onChange={(e) =>
                                      updateDocDraft(docKey, { expiryDate: e.target.value })
                                    }
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Asset Type Switcher tailored to role */}
                <div
                  className={`grid gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 ${
                    selectedBlock.allowsSkipAsset ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setAssetKind('vehicle');
                      setMessage(null);
                    }}
                    className={`min-h-[42px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      assetKind === 'vehicle'
                        ? 'bg-cyan-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Car className="w-4 h-4" />
                    <span>سيارة / وسيلة نقل</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAssetKind('equipment');
                      setMessage(null);
                    }}
                    className={`min-h-[42px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      assetKind === 'equipment'
                        ? 'bg-cyan-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Wrench className="w-4 h-4" />
                    <span>معدة تشغيلية / بحرية / صحراوية</span>
                  </button>

                  {selectedBlock.allowsSkipAsset && (
                    <button
                      type="button"
                      onClick={() => {
                        setAssetKind('none');
                        setMessage(null);
                      }}
                      className={`min-h-[42px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        assetKind === 'none'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>بدون وسيلة حالياً (إكمال لاحقاً)</span>
                    </button>
                  )}
                </div>

                {assetKind !== 'none' && (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-white">السعر المبدئي للخدمة / التشغيل (ج.م)</div>
                      <div className="text-[11px] text-slate-400">
                        يُستخدم كسعر مرجعي مبدئي ويظهر لمنسق الرحلات عند إرسال العروض.
                      </div>
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={defaultServicePriceEGP}
                      onChange={(e) => setDefaultServicePriceEGP(e.target.value)}
                      className="w-full sm:w-40 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-center"
                    />
                  </div>
                )}

                {assetKind === 'vehicle' && (
                  <SharedAssetForm
                    domainMode="vehicle"
                    editingEquipment={
                      vehDraft ||
                      buildInitialAssetDraft(
                        'vehicle',
                        regName.trim(),
                        regCompany.trim() || `${selectedBlock.title} · ${regName.trim()}`
                      )
                    }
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
                    currentUser={{
                      ...currentUser,
                      id: 'pending-onboarding',
                      name: regName.trim() || selectedBlock.title,
                      phone: regPhone.trim() || currentUser.phone,
                      email: regEmail.trim() || currentUser.email,
                      companyName:
                        regCompany.trim() ||
                        `${selectedBlock.title} · ${regName.trim() || 'مشترك جديد'}`,
                      roleKey: selectedBlock.roleKey,
                      role: selectedBlock.roleLabel
                    }}
                    partners={partners}
                    personProfiles={personProfiles}
                    onOpenPartnersRegistry={() =>
                      setMessage({
                        type: 'error',
                        text: 'يمكن إضافة وتعديل سجل الشركاء الخارجيين من لوحة الإدارة بعد إتمام التسجيل.'
                      })
                    }
                    onEquipmentTypeChange={handleVehicleTypeChange}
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
                    cancelLabel="رجوع لتعديل الملف الشخصي"
                    submitLabel={
                      loading
                        ? 'جاري إنشاء الحساب وحفظ وسيلة النقل...'
                        : 'إتمام التسجيل وحفظ وسيلة النقل وتفعيل الحساب'
                    }
                    isSubmitting={loading}
                    onSubmit={executeRegistrationSubmission}
                    onCancel={() => {
                      setRegStep('profile');
                      setMessage(null);
                      setVehValidationError(null);
                    }}
                  />
                )}

                {assetKind === 'equipment' && (
                  <SharedAssetForm
                    editingEquipment={
                      eqDraft ||
                      buildInitialAssetDraft(
                        'equipment',
                        regName.trim(),
                        regCompany.trim() || `${selectedBlock.title} · ${regName.trim()}`
                      )
                    }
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
                    currentUser={{
                      ...currentUser,
                      id: 'pending-onboarding',
                      name: regName.trim() || selectedBlock.title,
                      phone: regPhone.trim() || currentUser.phone,
                      email: regEmail.trim() || currentUser.email,
                      companyName:
                        regCompany.trim() ||
                        `${selectedBlock.title} · ${regName.trim() || 'مشترك جديد'}`,
                      roleKey: selectedBlock.roleKey,
                      role: selectedBlock.roleLabel
                    }}
                    partners={partners}
                    personProfiles={personProfiles}
                    onOpenPartnersRegistry={() =>
                      setMessage({
                        type: 'error',
                        text: 'يمكن إضافة وتعديل سجل الشركاء الخارجيين من لوحة الإدارة بعد إتمام التسجيل.'
                      })
                    }
                    onEquipmentTypeChange={handleEquipmentTypeChange}
                    equipmentUnitKinds={equipmentUnitKinds}
                    manufacturers={manufacturers}
                    manufacturerModels={manufacturerModels}
                    onCreateEquipmentUnitKind={onCreateEquipmentUnitKind}
                    onCreateManufacturer={onCreateManufacturer}
                    onCreateManufacturerModel={onCreateManufacturerModel}
                    cancelLabel="رجوع لتعديل الملف الشخصي"
                    submitLabel={
                      loading
                        ? 'جاري إنشاء الحساب وحفظ المعدة...'
                        : 'إتمام التسجيل وحفظ المعدة وتفعيل الحساب'
                    }
                    isSubmitting={loading}
                    onSubmit={executeRegistrationSubmission}
                    onCancel={() => {
                      setRegStep('profile');
                      setMessage(null);
                      setEqValidationError(null);
                    }}
                  />
                )}

                {assetKind === 'none' && (
                  <div className="space-y-6">
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 text-xs text-slate-300 leading-relaxed">
                      سيتم إنشاء حساب «{selectedBlock.title}» وحفظ بيانات ملفك الشخصي فوراً في المنصة، ويمكنك إضافة أي سيارة تنقل أو معدة تشغيلية لاحقاً من لوحة التحكم الخاصة بك.
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setRegStep('profile');
                          setMessage(null);
                        }}
                        className="min-h-[44px] px-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <ArrowRight className="w-4 h-4" />
                        <span>رجوع لتعديل الملف الشخصي</span>
                      </button>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void executeRegistrationSubmission()}
                        className="min-h-[44px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {loading
                            ? 'جاري إنشاء الحساب وتفعيل البيانات...'
                            : 'إتمام التسجيل وتفعيل الحساب'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
