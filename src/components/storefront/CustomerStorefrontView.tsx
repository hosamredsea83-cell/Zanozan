import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Search,
  MapPin,
  Clock,
  Star,
  Calendar,
  Users,
  CheckCircle2,
  Ticket,
  Phone,
  ShieldCheck,
  Plus,
  Minus,
  X,
  MessageSquarePlus,
  Ship,
  Car,
  Heart,
  Layers,
  Gift,
  CreditCard,
  AlertTriangle,
  Wrench,
  Lock,
  Globe,
  Building2,
  Copy,
  Check,
  Tag,
  Store,
  HelpCircle,
  Send,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Play,
  Video,
  Sparkles,
  Info,
  Ban,
  SlidersHorizontal,
  FileText,
  Mail,
  Camera,
  Images,
  Maximize2,
  TrendingUp,
  ArrowUpDown,
  RotateCcw,
  Package
} from 'lucide-react';
import type { Activity, SeasonalDiscount, TimeSlotCapacity } from '../../types/activity';
import type { ActivityTranslationRecord, TranslationEntityType } from '../../types/translations';
import { resolveUserRoleKey, type AppUser } from '../../types/auth';
import type { SubscriberSiteSettings } from '../../types/theme';
import type { EquipmentItem } from '../../types/equipment';
import type { TripRecord } from '../../types/trip';
import {
  LOGISTICS_CATEGORY_LABELS,
  type LogisticsVehicle
} from '../../types/logistics';
import type { ActivityCollection } from '../activities/CollectionsManager';
import { computePackageSavings, type TourPackage } from '../../types/package';
import type {
  CustomerReviewRecord,
  DriverMissionRecord,
  DriverMissionStatus,
  InTripAddonRequestRecord,
  ResourceMaintenanceBlock,
  SelectedPaidAddonItem
} from '../../types/finance';
import type { BookingRequest } from '../trips/BookingQueueModal';
import type { TripBooking } from '../bookings/BookingsManagerView';
import { PlatformPricingSettings } from '../pricing/PricingToolManager';
import {
  InvoiceVoucherData,
  InvoiceVoucherModal
} from '../shared/InvoiceVoucherModal';
import type { CustomerPortalSection } from './CustomerMasterLayout';
import {
  CUSTOMER_NATIONALITY_OPTIONS,
  getNationalityDisplayLabel,
  isEgyptianNationality,
  isExperienceVisibleForCustomer,
  resolveAudienceByNationality,
  resolveAutoCurrencyByNationality
} from '../../utils/customerEligibility';
import {
  applySeasonalDiscountAmount,
  calculateCustomerFeeAndTax,
  computeAuthoritativeBookingBreakdown,
  DEFAULT_DEPOSIT_PERCENT,
  evaluateCancellationRefund,
  findActiveSeasonalDiscount,
  findNearestAvailableDate,
  hasActiveOfferForCustomer,
  isSlotOperatingOnDate,
  OPERATING_DAY_LABELS_AR,
  PROMO_CODE_CATALOG,
  resolveDefaultBookingMode,
  resolvePrivateMaxPax,
  supportsPerPersonOption,
  supportsPrivateGroupOption,
  validatePromoCodeForBooking,
  type PromoCodeDefinition
} from '../../utils/bookingPricing';
import {
  ALL_CUSTOMER_LANGUAGE_OPTIONS,
  CUSTOMER_LANGUAGE_OPTIONS,
  IS_TRANSLATION_API_PAUSED,
  STOREFRONT_LANGUAGES,
  type CustomerLanguageCode,
  computeTranslationSourceHash,
  getCachedDynamicTranslation,
  getCustomerLanguageLabel,
  getLocalizedCancellationPolicy,
  getLocalizedField,
  getLocalizedHighlights,
  getLocalizedItinerary,
  getLocalizedListField,
  getLocalizedLocation,
  getLocalizedPaidAddons,
  hasArabicChars,
  isTranslationRecordCompleteForEntity,
  normalizeCustomerLanguage,
  translateDynamicTexts,
  translateEntityIntoTranslationRecord
} from '../../utils/i18nJson';
import {
  getCustomerNationalityOptionLabel,
  getLocalizedCategoryLabel,
  tCustomerUi
} from '../../utils/customerUiI18n';
import {
  resolveActivityAgeTiers,
  buildActivityInclusionsChecklist,
  formatDateDDMMYYYY,
  formatAvailabilitySlotDisplay,
  findMatchingAvailabilitySlot,
  getBookingAvailabilityEntryKey,
  extractYouTubeEmbedUrl,
  extractYouTubeThumbnailUrl
} from '../../utils/activityDisplayHelpers';
import {
  applySubscriberProfitToExperience,
  isResaleEntryVisibleOnChannel,
  makeResaleEntryId,
  type SubscriberActivityProfitEntry,
  type UpsertSubscriberResaleInput
} from '../../hooks/useSubscriberResaleStore';
import { SubscriberProfitModal } from '../shared/SubscriberProfitModal';
import {
  StorefrontAiConcierge,
  type AiPreparedBookingPayload
} from './StorefrontAiConcierge';
import type { CustomerSupportInquiry } from '../../types/support';

export interface StorefrontCompanyOption {
  id: string;
  companyName: string;
  ownerName: string;
  siteName?: string;
  siteTagline?: string;
  domain?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  sitePolicy?: string;
  cancellationPolicySummary?: string;
  privacyPolicySummary?: string;
  contactPhone?: string;
  contactEmail?: string;
  city?: string;
}

export interface BookingActionResult {
  ok: boolean;
  error?: string;
}

interface CustomerStorefrontViewProps {
  activities: Activity[];
  trips: TripRecord[];
  activityCollections?: ActivityCollection[];
  tourPackages?: TourPackage[];
  equipments?: EquipmentItem[];
  logisticsVehicles?: LogisticsVehicle[];
  maintenanceBlocks?: ResourceMaintenanceBlock[];
  reviews: CustomerReviewRecord[];
  platformPricingSettings: PlatformPricingSettings;
  activityBookings: BookingRequest[];
  tripBookings: TripBooking[];
  driverMissions?: DriverMissionRecord[];
  inTripRequests: InTripAddonRequestRecord[];
  currentUser?: AppUser;
  allUsers?: AppUser[];
  companies?: StorefrontCompanyOption[];
  siteSettings?: SubscriberSiteSettings;
  previewOwnerId?: string;
  onChangePreviewOwnerId?: (ownerId: string) => void;
  onCompleteCustomerProfile?: (data: {
    name: string;
    phone: string;
    nationality: string;
    preferredLanguage?: string;
    customerScope: 'platform' | 'company';
    registeredCompanyId?: string;
    registeredCompanyName?: string;
    registrationSource?: 'platform_signup' | 'company_page';
  }) => void;
  favoriteIds?: string[];
  onToggleFavorite?: (activityId: string) => void;
  onCreateCustomerBooking: (booking: BookingRequest) => void;
  onCreateTripBooking?: (tripBooking: TripBooking) => void;
  onCancelCustomerBooking?: (
    bookingId: string,
    reason: string
  ) => Promise<BookingActionResult> | void;
  onCancelTripBooking?: (
    tripBookingId: string,
    reason: string
  ) => Promise<BookingActionResult> | void;
  onRescheduleCustomerBooking?: (
    bookingId: string,
    tripDate: string,
    slotLabel: string
  ) => Promise<BookingActionResult> | void;
  onRescheduleTripBooking?: (
    tripBookingId: string,
    departureDate: string,
    departureTime: string
  ) => Promise<BookingActionResult> | void;
  onAddReview: (review: CustomerReviewRecord) => void;
  // Optional controlled props from CustomerMasterLayout
  activeSection?: CustomerPortalSection;
  onChangeSection?: (section: CustomerPortalSection) => void;
  currency?: 'EGP' | 'EUR';
  onChangeCurrency?: (currency: 'EGP' | 'EUR') => void;
  lang?: string;
  onChangeLang?: (lang: string) => void;
  onSaveActivity?: (act: Activity) => Promise<Activity> | void;
  onSaveTrip?: (trip: TripRecord) => Promise<TripRecord> | void;
  translationRecords?: ActivityTranslationRecord[];
  hasLoadedTranslations?: boolean;
  onUpsertTranslationRecord?: (
    record: ActivityTranslationRecord
  ) => Promise<ActivityTranslationRecord | void> | void;
  isStandaloneCustomerShell?: boolean;
  subscriberResaleMarkups?: Record<string, SubscriberActivityProfitEntry>;
  onUpsertSubscriberResaleMarkup?: (input: UpsertSubscriberResaleInput) => void;
  onRemoveSubscriberResaleMarkup?: (activityId: string, activityName?: string) => void;
  supportInquiries?: CustomerSupportInquiry[];
  onSubmitSupportInquiry?: (inquiry: CustomerSupportInquiry) => void;
}

const getTodayIso = (): string => new Date().toISOString().split('T')[0];

function normalizePhone(val?: string): string {
  return (val || '').replace(/[^\d]/g, '').trim();
}

function formatCardInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

const DRIVER_MISSION_LABELS_AR: Record<DriverMissionStatus, string> = {
  assigned: 'تم تعيين السائق',
  en_route: 'السائق في الطريق إليك',
  picked_up: 'تم استلام الراكب',
  arrived: 'وصل السائق لنقطة النشاط',
  completed: 'اكتملت رحلة التوصيل'
};

const DRIVER_MISSION_LABELS_EN: Record<DriverMissionStatus, string> = {
  assigned: 'Driver assigned',
  en_route: 'Driver en route',
  picked_up: 'Picked up',
  arrived: 'Arrived at activity site',
  completed: 'Transfer completed'
};

const DRIVER_MISSION_LABELS_DE: Record<DriverMissionStatus, string> = {
  assigned: 'Fahrer zugewiesen',
  en_route: 'Fahrer unterwegs',
  picked_up: 'Abgeholt',
  arrived: 'Am Zielort angekommen',
  completed: 'Transfer abgeschlossen'
};

const DRIVER_MISSION_LABELS_RU: Record<DriverMissionStatus, string> = {
  assigned: 'Водитель назначен',
  en_route: 'Водитель в пути',
  picked_up: 'Пассажир посажен',
  arrived: 'Прибыл к месту активности',
  completed: 'Трансфер завершён'
};

export const CustomerStorefrontView: React.FC<CustomerStorefrontViewProps> = ({
  activities,
  trips,
  activityCollections = [],
  tourPackages = [],
  equipments = [],
  logisticsVehicles = [],
  maintenanceBlocks = [],
  reviews,
  platformPricingSettings,
  activityBookings,
  tripBookings,
  driverMissions = [],
  inTripRequests,
  currentUser,
  allUsers = [],
  companies = [],
  siteSettings,
  previewOwnerId,
  onChangePreviewOwnerId,
  onCompleteCustomerProfile,
  favoriteIds = [],
  onToggleFavorite,
  onCreateCustomerBooking,
  onCreateTripBooking,
  onCancelCustomerBooking,
  onCancelTripBooking,
  onRescheduleCustomerBooking,
  onRescheduleTripBooking,
  onAddReview,
  activeSection: controlledSection,
  onChangeSection,
  currency: controlledCurrency,
  onChangeCurrency,
  lang: controlledLang,
  onChangeLang,
  onSaveActivity,
  onSaveTrip,
  translationRecords = [],
  hasLoadedTranslations = true,
  onUpsertTranslationRecord,
  isStandaloneCustomerShell = false,
  subscriberResaleMarkups = {},
  onUpsertSubscriberResaleMarkup,
  onRemoveSubscriberResaleMarkup,
  supportInquiries = [],
  onSubmitSupportInquiry
}) => {
  const [internalSection, setInternalSection] = useState<CustomerPortalSection>('catalog');
  const [internalCurrency, setInternalCurrency] = useState<'EGP' | 'EUR'>('EGP');
  const [internalLang, setInternalLang] = useState<string>('en');

  const activeTab = controlledSection ?? internalSection;
  const setActiveTab = (sec: CustomerPortalSection) => {
    setInternalSection(sec);
    onChangeSection?.(sec);
  };

  const currency = controlledCurrency ?? internalCurrency;
  const setCurrency = (cur: 'EGP' | 'EUR') => {
    setInternalCurrency(cur);
    onChangeCurrency?.(cur);
  };

  const lang = controlledLang ?? internalLang;
  const setLang = (l: string) => {
    setInternalLang(l);
    onChangeLang?.(l);
  };
  const isRtl = lang === 'ar';
  const t = (enText: string, arText: string) => tCustomerUi(lang, enText, arText);
  const pickLang = (arText: string, enText: string, deText: string, ruText: string) => {
    if (lang === 'ar') return arText;
    if (lang === 'de') return deText;
    if (lang === 'ru') return ruText;
    return enText;
  };
  const getDriverMissionLabel = (status: DriverMissionStatus) =>
    pickLang(
      DRIVER_MISSION_LABELS_AR[status],
      DRIVER_MISSION_LABELS_EN[status],
      DRIVER_MISSION_LABELS_DE[status],
      DRIVER_MISSION_LABELS_RU[status]
    );
  const translatedLangBatchRef = React.useRef<Set<string>>(new Set());

  const translationRowMap = useMemo(() => {
    const map = new Map<string, ActivityTranslationRecord>();
    translationRecords.forEach((r) => {
      map.set(`${r.entityType}:${r.activityId}:${r.languageCode}`, r);
    });
    return map;
  }, [translationRecords]);

  const getTranslationRowsForItem = (
    item: (Activity & { _kind?: 'activity' | 'trip' }) | null | undefined
  ) => {
    if (!item) {
      return {
        entityType: 'activity' as TranslationEntityType,
        row: undefined,
        enRow: undefined
      };
    }
    const entityType: TranslationEntityType =
      item._kind === 'trip' || (item as TripRecord).entityKind === 'trip' ? 'trip' : 'activity';
    const normLang = lang === 'de' || lang === 'ru' || lang === 'en' ? lang : null;
    return {
      entityType,
      row: normLang ? translationRowMap.get(`${entityType}:${item.id}:${normLang}`) : undefined,
      enRow: translationRowMap.get(`${entityType}:${item.id}:en`)
    };
  };

  // Automatic nationality-locked pricing & scope rules
  const isCustomerAccount =
    resolveUserRoleKey(currentUser) === 'customer' || isStandaloneCustomerShell;
  const registeredNationality = (currentUser?.nationality || '').trim();
  const isNationalityConfigured = Boolean(registeredNationality);
  const pricingAudience: 'egyptian' | 'foreigner' = isCustomerAccount
    ? resolveAudienceByNationality(registeredNationality || 'مصر')
    : currency === 'EGP'
      ? 'egyptian'
      : 'foreigner';
  const effectiveCurrency: 'EGP' | 'EUR' = isCustomerAccount
    ? resolveAutoCurrencyByNationality(registeredNationality || 'مصر')
    : currency;
  const customerScope: 'platform' | 'company' = currentUser?.customerScope || 'platform';

  // Inline first-time customer onboarding state (collects nationality & scope)
  const [onboardName, setOnboardName] = useState(currentUser?.name || '');
  const [onboardPhone, setOnboardPhone] = useState(currentUser?.phone || '');
  const [onboardNationality, setOnboardNationality] = useState<string>('مصر');
  const [onboardCustomNationality, setOnboardCustomNationality] = useState<string>('');
  const [onboardPreferredLanguage, setOnboardPreferredLanguage] = useState<CustomerLanguageCode>(
    () => normalizeCustomerLanguage(currentUser?.preferredLanguage || lang, 'مصر')
  );
  const [onboardScope, setOnboardScope] = useState<'platform' | 'company'>(
    currentUser?.customerScope || 'platform'
  );
  const [onboardCompanyId, setOnboardCompanyId] = useState<string>(
    currentUser?.registeredCompanyId || companies[0]?.id || ''
  );
  const [onboardError, setOnboardError] = useState<string | null>(null);

  useEffect(() => {
    if (companies.length > 0 && !onboardCompanyId) {
      setOnboardCompanyId(companies[0].id);
    }
  }, [companies, onboardCompanyId]);

  useEffect(() => {
    if (currentUser) {
      setOnboardName(currentUser.name || '');
      setOnboardPhone(currentUser.phone || '');
      if (currentUser.preferredLanguage) {
        setOnboardPreferredLanguage(normalizeCustomerLanguage(currentUser.preferredLanguage));
      }
      if (currentUser.customerScope) setOnboardScope(currentUser.customerScope);
      if (currentUser.registeredCompanyId) setOnboardCompanyId(currentUser.registeredCompanyId);
    }
  }, [currentUser]);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [offerTypeFilter, setOfferTypeFilter] = useState<'all' | 'percentage' | 'fixed_amount'>(
    'all'
  );
  const [copiedPromoCode, setCopiedPromoCode] = useState<string | null>(null);
  const [preferredPromoCode, setPreferredPromoCode] = useState<string>('');

  // Image fallback tracker
  const [brokenImageIds, setBrokenImageIds] = useState<Record<string, boolean>>({});
  const [showSitePolicyModal, setShowSitePolicyModal] = useState(false);
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);
  const [focusedBookingStage, setFocusedBookingStage] = useState<'basic' | 'checkout'>('basic');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [platformSortBy, setPlatformSortBy] = useState<
    'recommended' | 'price_asc' | 'price_desc' | 'top_rated' | 'offers_first' | 'duration_asc'
  >('recommended');
  const [platformTypeFilter, setPlatformTypeFilter] = useState<
    'all' | 'activity' | 'trip' | 'private_charter' | 'offers_only'
  >('all');
  const [platformProviderFilter, setPlatformProviderFilter] = useState<string>('all');
  const [platformMaxPrice, setPlatformMaxPrice] = useState<string>('');
  const [profitModalTarget, setProfitModalTarget] = useState<
    (Activity & { _kind: 'activity' | 'trip' }) | null
  >(null);
  const [cardMediaIdxById, setCardMediaIdxById] = useState<Record<string, number>>({});
  const [galleryLightboxOpen, setGalleryLightboxOpen] = useState(false);
  const [expandedCardSectionByKey, setExpandedCardSectionByKey] = useState<Record<string, boolean>>(
    {}
  );
  const similarItemsTrackRef = useRef<HTMLDivElement>(null);
  const guidedCitiesTrackRef = useRef<HTMLDivElement>(null);
  const topRatedTrackRef = useRef<HTMLDivElement>(null);
  const bestActivitiesTrackRef = useRef<HTMLDivElement>(null);
  const categoryGroupsTrackRef = useRef<HTMLDivElement>(null);
  const catalogCitiesTrackRef = useRef<HTMLDivElement>(null);
  const catalogLandmarksTrackRef = useRef<HTMLDivElement>(null);
  const catalogGroupTrackRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const collectionTrackRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Package Booking Modal State
  const [bookingPackageTarget, setBookingPackageTarget] = useState<TourPackage | null>(null);
  const [pkgBookingDate, setPkgBookingDate] = useState<string>(getTodayIso);
  const [pkgAdults, setPkgAdults] = useState<number>(2);
  const [pkgChildren, setPkgChildren] = useState<number>(0);
  const [pkgInfants, setPkgInfants] = useState<number>(0);
  const [pkgName, setPkgName] = useState<string>('');
  const [pkgPhone, setPkgPhone] = useState<string>('');
  const [pkgPickupLocation, setPkgPickupLocation] = useState<string>('');
  const [pkgPaymentMethod, setPkgPaymentMethod] = useState<
    'online_card' | 'deposit' | 'cash_on_pickup'
  >('online_card');
  const [pkgCardHolder, setPkgCardHolder] = useState<string>('');
  const [pkgCardNumber, setPkgCardNumber] = useState<string>('');
  const [pkgCardExpiry, setPkgCardExpiry] = useState<string>('');
  const [pkgCardCvv, setPkgCardCvv] = useState<string>('');
  const [pkgSubmitting, setPkgSubmitting] = useState<boolean>(false);
  const [pkgError, setPkgError] = useState<string | null>(null);

  const scrollTrackElement = (el: HTMLDivElement | null, deltaX: number) => {
    if (!el) return;
    let step = deltaX;
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      const style = window.getComputedStyle(el);
      const gap = parseFloat(style.columnGap || style.gap || '0') || 0;
      step = Math.sign(deltaX || 1) * (el.clientWidth + gap);
    }
    el.scrollBy({ left: step, behavior: 'smooth' });
  };

  const scrollHorizontalTrack = (
    ref: React.RefObject<HTMLDivElement | null>,
    deltaX: number
  ) => {
    scrollTrackElement(ref.current, deltaX);
  };

  useEffect(() => {
    setFocusedItemId(null);
    setFocusedBookingStage('basic');
  }, [activeTab]);

  const isCardSectionOpen = (cardId: string, sectionKey: string, defaultOpen = false): boolean => {
    const key = `${cardId}:${sectionKey}`;
    return key in expandedCardSectionByKey ? Boolean(expandedCardSectionByKey[key]) : defaultOpen;
  };

  const toggleCardSection = (cardId: string, sectionKey: string, defaultOpen = false) => {
    const key = `${cardId}:${sectionKey}`;
    setExpandedCardSectionByKey((prev) => {
      const current = key in prev ? Boolean(prev[key]) : defaultOpen;
      return { ...prev, [key]: !current };
    });
  };

  const formatDurationText = (dur?: { days?: number; hours?: number; minutes?: number }) => {
    const d = Number(dur?.days || 0);
    const h = Number(dur?.hours || 0);
    const m = Number(dur?.minutes || 0);
    if (d <= 0 && h <= 0 && m <= 0) {
      return pickLang('3 ساعات', '3 hrs', '3 Std.', '3 ч.');
    }
    const parts: string[] = [];
    if (d > 0) {
      parts.push(
        d === 1
          ? pickLang('يوم واحد', '1 day', '1 Tag', '1 день')
          : pickLang(`${d} أيام`, `${d} days`, `${d} Tage`, `${d} дн.`)
      );
    }
    if (h > 0) {
      parts.push(
        h === 1
          ? pickLang('ساعة واحدة', '1 hr', '1 Std.', '1 ч.')
          : pickLang(`${h} ساعات`, `${h} hrs`, `${h} Std.`, `${h} ч.`)
      );
    }
    if (m > 0) {
      parts.push(pickLang(`${m} دقيقة`, `${m} min`, `${m} Min.`, `${m} мин.`));
    }
    return parts.join(isRtl ? ' · ' : ' · ');
  };

  const getSimilarCatalogItems = (
    target: Activity & { _kind: 'activity' | 'trip' },
    limit = 3
  ) => {
    const targetCatSet = new Set((target.categoryPath || []).map((c) => c.trim().toLowerCase()));
    const targetLeaf = (target.categoryPath?.[target.categoryPath.length - 1] || '')
      .trim()
      .toLowerCase();
    const targetCity = (target.location?.city || '').trim().toLowerCase();
    const targetPrimaryCat = (target.primaryCategory || '').trim().toLowerCase();

    return catalogItems
      .filter((c) => c.id !== target.id)
      .map((cand) => {
        let score = 0;
        const candCats = (cand.categoryPath || []).map((c) => c.trim().toLowerCase());
        candCats.forEach((seg) => {
          if (targetCatSet.has(seg)) score += 3;
        });
        const candLeaf = (candCats[candCats.length - 1] || '').trim();
        if (targetLeaf && candLeaf && targetLeaf === candLeaf) score += 3;
        if (
          targetPrimaryCat &&
          (cand.primaryCategory || '').trim().toLowerCase() === targetPrimaryCat
        ) {
          score += 2;
        }
        if (targetCity && (cand.location?.city || '').trim().toLowerCase() === targetCity) {
          score += 2;
        }
        if (cand._kind === target._kind) score += 1;
        return { cand, score };
      })
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        const rA = ratingStatsByTarget.get(a.cand.id)?.avg || 0;
        const rB = ratingStatsByTarget.get(b.cand.id)?.avg || 0;
        return rB - rA;
      })
      .slice(0, limit)
      .map((entry) => entry.cand);
  };

  // Booking Modal / PDP State
  const [selectedItem, setSelectedItem] = useState<
    (Activity & { _kind: 'activity' | 'trip' }) | null
  >(null);
  const [activeMediaIndex, setActiveMediaIndex] = useState<number>(0);
  const [tripDate, setTripDate] = useState<string>(getTodayIso);
  const [selectedScheduleKey, setSelectedScheduleKey] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [bookingMode, setBookingMode] = useState<'per_person' | 'private_group'>('per_person');
  const [paymentMethod, setPaymentMethod] = useState<
    'online_card' | 'cash_on_pickup' | 'deposit'
  >('online_card');
  const [adults, setAdults] = useState<number>(2);
  const [childrenCount, setChildrenCount] = useState<number>(0);
  const [infantsCount, setInfantsCount] = useState<number>(0);
  const [requiresPickup, setRequiresPickup] = useState<boolean>(true);
  const [pickupLocation, setPickupLocation] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [addonQuantities, setAddonQuantities] = useState<Record<string, number>>({});
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [referralCodeInput, setReferralCodeInput] = useState<string>(() => {
    const rk = resolveUserRoleKey(currentUser);
    if ((rk === 'delegate' || rk === 'bazaar_owner') && currentUser?.id) {
      const prefix = rk === 'bazaar_owner' ? 'BAZ' : 'DEL';
      const suffix = currentUser.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-5) || 'SANOS';
      return `${prefix}-${suffix}`;
    }
    return '';
  });
  const [appliedPromo, setAppliedPromo] = useState<PromoCodeDefinition | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [validatingPromo, setValidatingPromo] = useState<boolean>(false);

  const matchedReferralPartner = useMemo(() => {
    const cleanRef = referralCodeInput.trim().toUpperCase();
    const rk = resolveUserRoleKey(currentUser);
    if (!cleanRef) {
      if (rk === 'delegate' || rk === 'bazaar_owner') {
        return currentUser || null;
      }
      return null;
    }
    const candidates = allUsers.filter((u) => {
      const role = resolveUserRoleKey(u);
      return role === 'delegate' || role === 'bazaar_owner';
    });
    const matched = candidates.find((u) => {
      const prefix = resolveUserRoleKey(u) === 'bazaar_owner' ? 'BAZ' : 'DEL';
      const suffix = u.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-5) || 'SANOS';
      return `${prefix}-${suffix}` === cleanRef || u.id.toUpperCase() === cleanRef;
    });
    if (matched) return matched;
    if ((rk === 'delegate' || rk === 'bazaar_owner') && currentUser) {
      const prefix = rk === 'bazaar_owner' ? 'BAZ' : 'DEL';
      const suffix = currentUser.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-5) || 'SANOS';
      if (`${prefix}-${suffix}` === cleanRef) return currentUser;
    }
    return null;
  }, [allUsers, currentUser, referralCodeInput]);

  // Interactive card fields (transient, never persisted; only cardHolder & last4 sent)
  const [cardHolder, setCardHolder] = useState<string>('');
  const [cardNumber, setCardNumber] = useState<string>('');
  const [cardExpiry, setCardExpiry] = useState<string>('');
  const [cardCvv, setCardCvv] = useState<string>('');

  const [submittingBooking, setSubmittingBooking] = useState<boolean>(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // My Bookings Verified Lookup State (Zero PII Leakage!)
  const [lookupPhone, setLookupPhone] = useState<string>('');
  const [lookupCode, setLookupCode] = useState<string>('');
  const [verifiedGuestKeys, setVerifiedGuestKeys] = useState<{
    phone: string;
    code: string;
  } | null>(null);
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);
  const [lookupFeedback, setLookupFeedback] = useState<string | null>(null);
  const [serverLookupActivityBookings, setServerLookupActivityBookings] = useState<
    BookingRequest[]
  >([]);
  const [serverLookupTripBookings, setServerLookupTripBookings] = useState<TripBooking[]>([]);
  const [serverLookupInTripRequests, setServerLookupInTripRequests] = useState<
    InTripAddonRequestRecord[]
  >([]);
  const [mySessionBookingCodes, setMySessionBookingCodes] = useState<string[]>([]);
  const [activeVoucher, setActiveVoucher] = useState<InvoiceVoucherData | null>(null);

  // Cancel / Reschedule inline controls
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [rescheduleTargetId, setRescheduleTargetId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>(getTodayIso);
  const [rescheduleSlot, setRescheduleSlot] = useState<string>('');
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [bookingActionNotice, setBookingActionNotice] = useState<string | null>(null);

  // Review Form State (strictly locked to completed activities/trips)
  const [revBookingCode, setRevBookingCode] = useState<string>('');
  const [revName, setRevName] = useState<string>('');
  const [revPhone, setRevPhone] = useState<string>('');
  const [revRating, setRevRating] = useState<number>(5);
  const [revComment, setRevComment] = useState<string>('');
  const [revError, setRevError] = useState<string | null>(null);
  const [revSuccess, setRevSuccess] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [revVerifyCode, setRevVerifyCode] = useState<string>('');
  const [revVerifyPhone, setRevVerifyPhone] = useState<string>('');
  const [revVerifyNotice, setRevVerifyNotice] = useState<string | null>(null);

  // Account tab Customer Support Form
  const [supportSubject, setSupportSubject] = useState<string>('');
  const [supportMessage, setSupportMessage] = useState<string>('');
  const [supportSentNotice, setSupportSentNotice] = useState<string | null>(null);
  const [submittingSupport, setSubmittingSupport] = useState<boolean>(false);
  const [localSupportInquiries, setLocalSupportInquiries] = useState<CustomerSupportInquiry[]>([]);

  const visibleSupportInquiries = useMemo(() => {
    const map = new Map<string, CustomerSupportInquiry>();
    for (const item of [...localSupportInquiries, ...supportInquiries]) {
      if (item?.id && !map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    const normCurrentPhone = normalizePhone(currentUser?.phone || customerPhone);
    return Array.from(map.values())
      .filter((item) => {
        if (currentUser?.id && item.customerId === currentUser.id) return true;
        if (normCurrentPhone && item.customerPhone && normalizePhone(item.customerPhone) === normCurrentPhone) {
          return true;
        }
        return !item.customerId && !item.customerPhone;
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [localSupportInquiries, supportInquiries, currentUser?.id, currentUser?.phone, customerPhone]);

  // Pre-fill signed-in customer details cleanly
  useEffect(() => {
    if (currentUser) {
      setCustomerName(currentUser.name);
      setCustomerPhone(currentUser.phone);
      setRevName(currentUser.name);
      setRevPhone(currentUser.phone);
      setRevVerifyPhone((prev) => prev || currentUser.phone || '');
    }
  }, [currentUser]);

  const handleSaveInlineOnboarding = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedNat =
      onboardNationality === 'أخرى' ? onboardCustomNationality.trim() : onboardNationality;
    if (!resolvedNat) {
      setOnboardError(
        t(
          'Please select your nationality to apply automatic pricing.',
          'يرجى تحديد الجنسية لتطبيق التسعير المخصص تلقائياً.'
        )
      );
      return;
    }
    if (!onboardName.trim() || !onboardPhone.trim()) {
      setOnboardError(
        t('Please enter your full name and phone number.', 'يرجى إدخال الاسم ورقم الهاتف.')
      );
      return;
    }
    const chosenCompany =
      onboardScope === 'company'
        ? companies.find((c) => c.id === onboardCompanyId) || companies[0]
        : undefined;
    if (onboardScope === 'company' && !chosenCompany) {
      setOnboardError(
        t(
          'Please choose your registered company.',
          'يرجى اختيار الشركة المسجّل بها لإظهار أنشطتها ورحلاتها فقط.'
        )
      );
      return;
    }
    setOnboardError(null);
    const resolvedLang: CustomerLanguageCode = isEgyptianNationality(resolvedNat)
      ? 'ar'
      : onboardPreferredLanguage === 'ar'
        ? 'en'
        : onboardPreferredLanguage;
    setLang(resolvedLang);
    onCompleteCustomerProfile?.({
      name: onboardName.trim(),
      phone: onboardPhone.trim(),
      nationality: resolvedNat,
      preferredLanguage: resolvedLang,
      customerScope: onboardScope,
      registeredCompanyId: chosenCompany?.id,
      registeredCompanyName: chosenCompany?.companyName,
      registrationSource: onboardScope === 'company' ? 'company_page' : 'platform_signup'
    });
  };

  // Enforce Company vs Platform Scope + Distribution Channels
  const effectiveVisibilityContext = useMemo(() => {
    if (!isCustomerAccount && previewOwnerId && previewOwnerId !== 'platform') {
      const matchedComp = companies.find((c) => c.id === previewOwnerId);
      return {
        customerScope: 'company' as const,
        registeredCompanyId: previewOwnerId,
        registeredCompanyName: matchedComp?.companyName || siteSettings?.siteName,
        registrationSource: 'company_page' as const
      };
    }
    return currentUser;
  }, [isCustomerAccount, previewOwnerId, companies, siteSettings?.siteName, currentUser]);

  const effectiveCustomerScope: 'platform' | 'company' =
    effectiveVisibilityContext?.customerScope || customerScope;
  const isPlatformScope = effectiveCustomerScope !== 'company';
  const scopedCompanyId =
    effectiveVisibilityContext?.registeredCompanyId ||
    (!isCustomerAccount && previewOwnerId && previewOwnerId !== 'platform' ? previewOwnerId : '');

  useEffect(() => {
    if (!isPlatformScope) {
      setPlatformSortBy('recommended');
      setPlatformTypeFilter('all');
      setPlatformProviderFilter('all');
      setPlatformMaxPrice('');
    }
  }, [isPlatformScope]);

  const catalogItems = useMemo(() => {
    const pubActs = activities
      .filter((a) => isExperienceVisibleForCustomer(a, effectiveVisibilityContext))
      .map((a) => ({ ...a, _kind: 'activity' as const }));
    const pubTrips = trips
      .filter((t) => isExperienceVisibleForCustomer(t, effectiveVisibilityContext))
      .map((t) => ({ ...t, _kind: 'trip' as const }));

    const baseList: Array<
      Activity & {
        _kind: 'activity' | 'trip';
        _resellerProfitApplied?: boolean;
        _sourceActivityId?: string;
        _resaleSubscriberId?: string;
        _originalOwnerCompany?: string;
      }
    > = [...pubActs, ...pubTrips];

    if (effectiveCustomerScope === 'company' && scopedCompanyId) {
      const existingIds = new Set(baseList.map((it) => it.id));
      const enabledMarkups = Object.values(subscriberResaleMarkups).filter(
        (entry) =>
          entry &&
          entry.subscriberId === scopedCompanyId &&
          isResaleEntryVisibleOnChannel(entry, 'company_storefront')
      );
      if (enabledMarkups.length > 0) {
        const resaleMap = new Map(enabledMarkups.map((e) => [e.activityId, e]));
        activities.forEach((a) => {
          if (a.status !== 'published' || existingIds.has(a.id)) return;
          const entry = resaleMap.get(a.id);
          if (entry) {
            existingIds.add(a.id);
            baseList.push({
              ...applySubscriberProfitToExperience(a, entry, {
                assignSubscriberAsOwner: true
              }),
              _kind: 'activity' as const
            });
          }
        });
        trips.forEach((t) => {
          if (t.status !== 'published' || existingIds.has(t.id)) return;
          const entry = resaleMap.get(t.id);
          if (entry) {
            existingIds.add(t.id);
            baseList.push({
              ...applySubscriberProfitToExperience(t, entry, {
                assignSubscriberAsOwner: true
              }),
              _kind: 'trip' as const
            });
          }
        });
      }
    } else if (effectiveCustomerScope === 'platform') {
      const platformMarkups = Object.values(subscriberResaleMarkups).filter((entry) =>
        isResaleEntryVisibleOnChannel(entry, 'platform_storefront')
      );
      if (platformMarkups.length > 0) {
        const actById = new Map(activities.map((a) => [a.id, a]));
        const tripById = new Map(trips.map((t) => [t.id, t]));
        const addedPlatformIds = new Set(baseList.map((it) => it.id));

        platformMarkups.forEach((entry) => {
          const srcAct = actById.get(entry.activityId);
          const srcTrip = tripById.get(entry.activityId);
          const srcItem = entry.activityKind === 'trip' ? srcTrip || srcAct : srcAct || srcTrip;
          if (!srcItem || srcItem.status !== 'published') return;
          if (srcItem.owner?.id === entry.subscriberId) return;
          if (addedPlatformIds.has(entry.id)) return;

          addedPlatformIds.add(entry.id);
          baseList.push({
            ...applySubscriberProfitToExperience(srcItem, entry, {
              overrideCatalogId: entry.id,
              assignSubscriberAsOwner: true
            }),
            _kind: entry.activityKind === 'trip' || srcTrip === srcItem ? 'trip' : 'activity'
          });
        });
      }
    }

    return baseList;
  }, [
    activities,
    trips,
    effectiveVisibilityContext,
    effectiveCustomerScope,
    scopedCompanyId,
    subscriberResaleMarkups
  ]);

  const translationRowMapRef = React.useRef(translationRowMap);
  translationRowMapRef.current = translationRowMap;

  // استدعاء جدول activity_translations عند الطلب (en افتراضياً، مع إضافة de أو ru عند حاجة العميل فقط)
  useEffect(() => {
    if (
      IS_TRANSLATION_API_PAUSED ||
      !hasLoadedTranslations ||
      !lang ||
      lang === 'ar' ||
      catalogItems.length === 0 ||
      !onUpsertTranslationRecord
    ) {
      return;
    }
    const normLang = lang === 'de' || lang === 'ru' ? lang : 'en';
    let cancelled = false;

    const runOnDemandTableSync = async () => {
      for (const item of catalogItems) {
        if (cancelled) break;
        const entityType: TranslationEntityType =
          item._kind === 'trip' || (item as TripRecord).entityKind === 'trip'
            ? 'trip'
            : 'activity';
        const sourceHash = computeTranslationSourceHash(item);
        const batchKey = `${normLang}:${entityType}:${item.id}:${sourceHash}`;
        if (translatedLangBatchRef.current.has(batchKey)) continue;

        const currentMap = translationRowMapRef.current;
        const existingEnRow = currentMap.get(`${entityType}:${item.id}:en`);
        const existingTargetRow = currentMap.get(`${entityType}:${item.id}:${normLang}`);

        const enReady = isTranslationRecordCompleteForEntity(item, existingEnRow);
        const targetReady =
          normLang === 'en' || isTranslationRecordCompleteForEntity(item, existingTargetRow);

        if (enReady && targetReady) {
          translatedLangBatchRef.current.add(batchKey);
          continue;
        }

        let resolvedEnRow: ActivityTranslationRecord | undefined = existingEnRow;

        if (!enReady) {
          const enRes = await translateEntityIntoTranslationRecord(
            item,
            entityType,
            'en',
            existingEnRow
          );
          if (cancelled) break;
          if (enRes.didChange) {
            resolvedEnRow = enRes.record;
            await onUpsertTranslationRecord(enRes.record);
          } else {
            // Rate-limited or failed cleanly; leave unmarked so next visit retries
            break;
          }
        }

        if (!cancelled && normLang !== 'en' && !targetReady) {
          const targetRes = await translateEntityIntoTranslationRecord(
            item,
            entityType,
            normLang,
            existingTargetRow,
            resolvedEnRow
          );
          if (cancelled) break;
          if (targetRes.didChange) {
            await onUpsertTranslationRecord(targetRes.record);
          } else {
            break;
          }
        }

        translatedLangBatchRef.current.add(batchKey);
        await new Promise((r) => setTimeout(r, 450));
      }
    };

    void runOnDemandTableSync();
    return () => {
      cancelled = true;
    };
  }, [hasLoadedTranslations, lang, catalogItems, onUpsertTranslationRecord]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    catalogItems.forEach((item) => {
      const cat = item.categoryPath?.[item.categoryPath.length - 1] || item.categoryPath?.[0];
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [catalogItems]);

  const [dynamicLabelTick, setDynamicLabelTick] = useState(0);

  useEffect(() => {
    if (IS_TRANSLATION_API_PAUSED || lang === 'ar') return;
    const pendingTexts: string[] = [];
    categories.forEach((cat) => {
      const staticMapped = getLocalizedCategoryLabel(cat, lang);
      if (hasArabicChars(staticMapped) && !getCachedDynamicTranslation(cat, lang)) {
        pendingTexts.push(cat);
      }
    });
    if (registeredNationality) {
      const staticNat = getNationalityDisplayLabel(registeredNationality, lang);
      if (
        hasArabicChars(staticNat) &&
        !getCachedDynamicTranslation(registeredNationality, lang)
      ) {
        pendingTexts.push(registeredNationality);
      }
    }
    if (pendingTexts.length === 0) return;

    let cancelled = false;
    void translateDynamicTexts(pendingTexts, lang).then((res) => {
      if (!cancelled && Object.keys(res).length > 0) {
        setDynamicLabelTick((v) => v + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [lang, categories, registeredNationality]);

  const resolveLocalizedCategoryLabel = (rawCat: string): string => {
    const base = getLocalizedCategoryLabel(rawCat, lang);
    if (lang === 'ar' || !hasArabicChars(base)) return base;
    void dynamicLabelTick;
    return getCachedDynamicTranslation(rawCat, lang) || base;
  };

  const resolveLocalizedNationalityLabel = (rawNat: string): string => {
    const base = getNationalityDisplayLabel(rawNat, lang);
    if (lang === 'ar' || !hasArabicChars(base)) return base;
    void dynamicLabelTick;
    return getCachedDynamicTranslation(rawNat, lang) || base;
  };

  const ratingStatsByTarget = useMemo(() => {
    const map = new Map<string, { avg: number; count: number }>();
    const grouped = new Map<string, number[]>();
    reviews.forEach((r) => {
      const arr = grouped.get(r.targetId) || [];
      arr.push(r.rating);
      grouped.set(r.targetId, arr);
    });
    grouped.forEach((arr, id) => {
      const sum = arr.reduce((s, v) => s + v, 0);
      map.set(id, { avg: Number((sum / arr.length).toFixed(1)), count: arr.length });
    });
    return map;
  }, [reviews]);

  const focusedItem = useMemo(
    () => (focusedItemId ? catalogItems.find((c) => c.id === focusedItemId) || null : null),
    [focusedItemId, catalogItems]
  );

  const activeBookingItem = selectedItem || focusedItem;

  const catalogCities = useMemo(() => {
    const map = new Map<
      string,
      { rawCity: string; label: string; count: number; coverUrl?: string }
    >();
    catalogItems.forEach((item) => {
      const { row: trRow, enRow: trEnRow } = getTranslationRowsForItem(item);
      const loc = getLocalizedLocation(item, lang, trRow, trEnRow);
      const rawCity = (item.location?.city || '').trim();
      const label = (loc.city || rawCity).trim();
      if (!rawCity && !label) return;
      const key = rawCity.toLowerCase() || label.toLowerCase();
      const coverUrl =
        item.media?.find((m) => m.isCover && m.type === 'image')?.url ||
        item.media?.find((m) => m.type === 'image')?.url;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        if (!existing.coverUrl && coverUrl) existing.coverUrl = coverUrl;
      } else {
        map.set(key, { rawCity: rawCity || label, label, count: 1, coverUrl });
      }
    });
    return Array.from(map.values());
  }, [catalogItems, lang, translationRowMap]);

  const topLandmarkItems = useMemo(() => {
    return [...catalogItems]
      .sort((a, b) => {
        const ra = ratingStatsByTarget.get(a.id);
        const rb = ratingStatsByTarget.get(b.id);
        const scoreA = (ra?.avg || 0) * 10 + (ra?.count || 0) + (a.media?.length || 0);
        const scoreB = (rb?.avg || 0) * 10 + (rb?.count || 0) + (b.media?.length || 0);
        return scoreB - scoreA;
      })
      .slice(0, 6);
  }, [catalogItems, ratingStatsByTarget]);

  const topRatedItems = useMemo(() => {
    return [...catalogItems]
      .sort((a, b) => {
        const ra = ratingStatsByTarget.get(a.id);
        const rb = ratingStatsByTarget.get(b.id);
        const avgDiff = (rb?.avg || 0) - (ra?.avg || 0);
        if (avgDiff !== 0) return avgDiff;
        const countDiff = (rb?.count || 0) - (ra?.count || 0);
        if (countDiff !== 0) return countDiff;
        return (b.media?.length || 0) - (a.media?.length || 0);
      })
      .slice(0, 12);
  }, [catalogItems, ratingStatsByTarget]);

  const categoryGroups = useMemo(() => {
    return categories
      .map((cat) => {
        const items = catalogItems.filter((item) => {
          const itemCat =
            item.categoryPath?.[item.categoryPath.length - 1] || item.categoryPath?.[0] || '';
          return itemCat === cat;
        });
        return {
          rawCat: cat,
          label: resolveLocalizedCategoryLabel(cat),
          items
        };
      })
      .filter((g) => g.items.length > 0);
  }, [categories, catalogItems, lang, dynamicLabelTick]);

  const resolveCatalogDisplayPrice = (
    item: Activity & { _kind: 'activity' | 'trip' }
  ): { finalTotal: number; rawTotal: number; discountPercentApprox: number } => {
    const tier =
      pricingAudience === 'egyptian' ? item.pricing.egyptianB2C : item.pricing.foreignerB2C;
    const adultPrice = effectiveCurrency === 'EGP' ? tier.adultEGP : tier.adultEUR;
    const privatePrice =
      effectiveCurrency === 'EGP' ? tier.privateTotalEGP : tier.privateTotalEUR;
    const rawPrice = adultPrice > 0 ? adultPrice : Number(privatePrice || 0);
    const todayDiscount = findActiveSeasonalDiscount(
      item.seasonalDiscounts,
      getTodayIso(),
      pricingAudience
    );
    const discountedPrice = applySeasonalDiscountAmount(
      rawPrice,
      todayDiscount,
      effectiveCurrency
    );
    const finalCalc = calculateCustomerFeeAndTax(
      discountedPrice,
      platformPricingSettings,
      effectiveCurrency
    );
    const rawFinalCalc = calculateCustomerFeeAndTax(
      rawPrice,
      platformPricingSettings,
      effectiveCurrency
    );
    const discountPercentApprox =
      rawFinalCalc.total > 0 && finalCalc.total < rawFinalCalc.total
        ? ((rawFinalCalc.total - finalCalc.total) / rawFinalCalc.total) * 100
        : 0;
    return {
      finalTotal: finalCalc.total,
      rawTotal: rawFinalCalc.total,
      discountPercentApprox
    };
  };

  const platformProviders = useMemo(() => {
    const map = new Map<string, { id: string; label: string; count: number }>();
    catalogItems.forEach((item) => {
      const id = item.owner?.id || item.owner?.companyName || item.owner?.name;
      const label = (item.owner?.companyName || item.owner?.name || '').trim();
      if (!id || !label) return;
      const prev = map.get(id);
      if (prev) {
        prev.count += 1;
      } else {
        map.set(id, { id, label, count: 1 });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [catalogItems]);

  const hasPlatformFiltersActive =
    isPlatformScope &&
    (platformSortBy !== 'recommended' ||
      platformTypeFilter !== 'all' ||
      platformProviderFilter !== 'all' ||
      platformMaxPrice.trim() !== '');

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const today = getTodayIso();
    const maxPriceNum =
      isPlatformScope && platformMaxPrice.trim() !== ''
        ? Math.max(0, Number(platformMaxPrice) || 0)
        : null;

    const list = catalogItems.filter((item) => {
      if (activeTab === 'offers') {
        if (!hasActiveOfferForCustomer(item, today, pricingAudience)) return false;
        if (offerTypeFilter !== 'all') {
          const activeDisc = findActiveSeasonalDiscount(
            item.seasonalDiscounts,
            today,
            pricingAudience
          );
          if (!activeDisc || activeDisc.discountType !== offerTypeFilter) return false;
        }
      }
      if (activeTab === 'favorites') {
        if (!favoriteIds.includes(item.id)) return false;
      }
      const itemCat =
        item.categoryPath?.[item.categoryPath.length - 1] || item.categoryPath?.[0] || '';
      const matchesCat = categoryFilter === 'all' || itemCat === categoryFilter;
      const itemCityRaw = (item.location?.city || '').trim().toLowerCase();
      const matchesCity = cityFilter === 'all' || itemCityRaw === cityFilter.toLowerCase();

      if (isPlatformScope) {
        if (platformTypeFilter === 'activity' && item._kind !== 'activity') return false;
        if (platformTypeFilter === 'trip' && item._kind !== 'trip') return false;
        if (
          platformTypeFilter === 'private_charter' &&
          !supportsPrivateGroupOption(item, pricingAudience)
        ) {
          return false;
        }
        if (
          platformTypeFilter === 'offers_only' &&
          !hasActiveOfferForCustomer(item, today, pricingAudience)
        ) {
          return false;
        }
        if (platformProviderFilter !== 'all') {
          const ownerKey = item.owner?.id || item.owner?.companyName || item.owner?.name;
          if (ownerKey !== platformProviderFilter) return false;
        }
        if (maxPriceNum !== null && maxPriceNum > 0) {
          const { finalTotal } = resolveCatalogDisplayPrice(item);
          if (finalTotal > maxPriceNum) return false;
        }
      }

      const { row: trRow, enRow: trEnRow } = getTranslationRowsForItem(item);
      const title = getLocalizedField(item, lang, 'name', trRow, trEnRow) || item.name;
      const desc =
        getLocalizedField(item, lang, 'description', trRow, trEnRow) || item.description || '';
      const loc = getLocalizedLocation(item, lang, trRow, trEnRow);
      const providerName = (item.owner?.companyName || item.owner?.name || '').toLowerCase();
      const matchesQ =
        !q ||
        title.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        (loc.city || '').toLowerCase().includes(q) ||
        (item.location?.city || '').toLowerCase().includes(q) ||
        desc.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (isPlatformScope && providerName.includes(q));
      return matchesCat && matchesCity && matchesQ;
    });

    if (!isPlatformScope || platformSortBy === 'recommended') {
      return list;
    }

    return [...list].sort((a, b) => {
      if (platformSortBy === 'price_asc' || platformSortBy === 'price_desc') {
        const pa = resolveCatalogDisplayPrice(a).finalTotal;
        const pb = resolveCatalogDisplayPrice(b).finalTotal;
        return platformSortBy === 'price_asc' ? pa - pb : pb - pa;
      }
      if (platformSortBy === 'top_rated') {
        const ra = ratingStatsByTarget.get(a.id);
        const rb = ratingStatsByTarget.get(b.id);
        const avgDiff = (rb?.avg || 0) - (ra?.avg || 0);
        if (avgDiff !== 0) return avgDiff;
        return (rb?.count || 0) - (ra?.count || 0);
      }
      if (platformSortBy === 'offers_first') {
        const da = resolveCatalogDisplayPrice(a).discountPercentApprox;
        const db = resolveCatalogDisplayPrice(b).discountPercentApprox;
        if (db !== da) return db - da;
        return (
          resolveCatalogDisplayPrice(a).finalTotal - resolveCatalogDisplayPrice(b).finalTotal
        );
      }
      if (platformSortBy === 'duration_asc') {
        const durA =
          Number(a.duration?.days || 0) * 1440 +
          Number(a.duration?.hours || 0) * 60 +
          Number(a.duration?.minutes || 0);
        const durB =
          Number(b.duration?.days || 0) * 1440 +
          Number(b.duration?.hours || 0) * 60 +
          Number(b.duration?.minutes || 0);
        return durA - durB;
      }
      return 0;
    });
  }, [
    catalogItems,
    categoryFilter,
    cityFilter,
    searchQuery,
    lang,
    activeTab,
    favoriteIds,
    pricingAudience,
    effectiveCurrency,
    offerTypeFilter,
    translationRowMap,
    isPlatformScope,
    platformSortBy,
    platformTypeFilter,
    platformProviderFilter,
    platformMaxPrice,
    platformPricingSettings,
    ratingStatsByTarget
  ]);

  const activePromoCodesForAudience = useMemo(() => {
    const today = getTodayIso();
    return PROMO_CODE_CATALOG.filter((p) => {
      const audOk = pricingAudience === 'egyptian' ? p.appliesToEgyptian : p.appliesToForeigner;
      if (!audOk) return false;
      if (p.startDate && today < p.startDate) return false;
      if (p.endDate && today > p.endDate) return false;
      return true;
    });
  }, [pricingAudience]);

  // Combined bookings across activityBookings + tripBookings for accurate seat & equipment checks
  const computeRemainingSeatsForItem = (
    item: Activity & { _sourceActivityId?: string },
    dateIso: string,
    slotObj: TimeSlotCapacity | undefined,
    fallbackLabel: string
  ) => {
    const canonicalId = item._sourceActivityId || item.id;
    const label = slotObj?.timeLabel || fallbackLabel;
    const maxCap = Math.max(1, slotObj?.maxCapacity || slotObj?.availableCount || 12);
    const bookedAct = activityBookings
      .filter(
        (b) =>
          b.activityId === canonicalId &&
          b.tripDate === dateIso &&
          b.slotLabel === label &&
          b.status !== 'rejected' &&
          b.status !== 'auto_cancelled'
      )
      .reduce((sum, b) => sum + b.adultsCount + b.childrenCount, 0);
    const bookedTrip = tripBookings
      .filter(
        (tb) =>
          (tb.activityId === canonicalId || tb.tripTitle === item.name) &&
          tb.departureDate === dateIso &&
          tb.departureTime === label &&
          tb.status !== 'cancelled'
      )
      .reduce((sum, tb) => sum + tb.adultsCount + tb.childrenCount, 0);
    const bookedForDate = bookedAct + bookedTrip;

    const eqIds = new Set(item.equipmentIds || []);
    const blocked = maintenanceBlocks.find(
      (blk) => eqIds.has(blk.resourceId) && dateIso >= blk.startDate && dateIso <= blk.endDate
    );
    const opOk = isSlotOperatingOnDate(slotObj, dateIso);
    const remaining =
      blocked || !opOk
        ? 0
        : slotObj && bookedForDate === 0
          ? Math.min(maxCap, slotObj.availableCount)
          : Math.max(0, maxCap - bookedForDate);

    return { maxCap, bookedForDate, remaining, blocked, opOk };
  };

  const getUpcomingSelectableDatesForItem = (
    item: Pick<Activity, 'slots' | 'equipmentIds'>,
    fromIso = getTodayIso()
  ): string[] => {
    const slot = item.slots?.[0];
    const eqIds = new Set(item.equipmentIds || []);
    const startDate = new Date(`${fromIso}T12:00:00Z`);
    if (Number.isNaN(startDate.getTime())) return [fromIso];
    const dates: string[] = [];
    for (let offset = 0; offset < 45 && dates.length < 30; offset += 1) {
      const candidate = new Date(startDate.getTime() + offset * 86400000);
      const iso = candidate.toISOString().split('T')[0];
      const opOk = isSlotOperatingOnDate(slot, iso);
      const blocked = maintenanceBlocks.some(
        (b) => eqIds.has(b.resourceId) && iso >= b.startDate && iso <= b.endDate
      );
      if (opOk && !blocked) dates.push(iso);
    }
    return dates.length > 0 ? dates : [fromIso];
  };

  const initializeBookingStateForItem = (item: Activity & { _kind: 'activity' | 'trip' }) => {
    const baseSlot = item.slots?.[0]?.timeLabel || '09:00 ص';
    const todayIso = getTodayIso();
    const configuredSlots = item.bookingAvailabilitySlots || [];
    const upcomingConfigured =
      configuredSlots.find((av) => (av.endDate || av.date) >= todayIso) || configuredSlots[0];

    const nearestDate = upcomingConfigured
      ? upcomingConfigured.date
      : findNearestAvailableDate({
          item,
          slotLabel: baseSlot,
          maintenanceBlocks,
          fromDateIso: todayIso
        });
    const matchingAvailOnNearest =
      upcomingConfigured || findMatchingAvailabilitySlot(configuredSlots, nearestDate);
    const hideHoursOnNearest = matchingAvailOnNearest
      ? matchingAvailOnNearest.showTimeToClient === false
      : false;
    const firstSlot = hideHoursOnNearest
      ? 'طوال اليوم'
      : matchingAvailOnNearest?.timeSlots?.[0] || baseSlot;
    const defaultMode = resolveDefaultBookingMode(item, pricingAudience);
    const defaultPrivMax = resolvePrivateMaxPax(item, pricingAudience, item.maxPax || 10);
    setActiveMediaIndex(0);
    setTripDate(nearestDate);
    setSelectedScheduleKey(
      matchingAvailOnNearest ? getBookingAvailabilityEntryKey(matchingAvailOnNearest) : ''
    );
    setSelectedSlot(firstSlot);
    setBookingMode(defaultMode);
    setAdults(
      defaultMode === 'private_group'
        ? Math.min(defaultPrivMax, Math.max(1, item.minPax || 1))
        : Math.max(1, item.minPax || 1)
    );
    setChildrenCount(0);
    setInfantsCount(0);
    setRequiresPickup(Boolean(item.logistics?.requiresTransfer));
    setPickupLocation(item.logistics?.pickupPoint || '');
    setAddonQuantities({});
    setCardHolder('');
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setBookingError(null);
    if (preferredPromoCode) {
      setPromoCodeInput(preferredPromoCode);
      const check = validatePromoCodeForBooking({
        code: preferredPromoCode,
        dateIso: nearestDate,
        audience: pricingAudience,
        payingGuests: Math.max(1, item.minPax || 1)
      });
      if (check.valid && check.promo) {
        setAppliedPromo(check.promo);
        setPromoFeedback({
          type: 'success',
          text: isRtl ? check.promo.titleAr : check.promo.titleEn
        });
      } else {
        setAppliedPromo(null);
        setPromoFeedback(null);
      }
    } else {
      setPromoCodeInput('');
      setAppliedPromo(null);
      setPromoFeedback(null);
    }
  };

  const openFocusedActivity = (item: Activity & { _kind: 'activity' | 'trip' }) => {
    initializeBookingStateForItem(item);
    setSelectedItem(null);
    setGalleryLightboxOpen(false);
    setFocusedItemId(item.id);
    setFocusedBookingStage('basic');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openExperienceModal = (item: Activity & { _kind: 'activity' | 'trip' }) => {
    initializeBookingStateForItem(item);
    setSelectedItem(item);
  };

  // Real-time remaining seat, operating days, maintenance & shared equipment validation
  const slotAvailability = useMemo(() => {
    if (!activeBookingItem) {
      return {
        maxCapacity: 10,
        bookedForDate: 0,
        remainingSeats: 10,
        maintenanceWarning: null as string | null,
        operatingDayWarning: null as string | null,
        equipmentConflictWarning: null as string | null
      };
    }
    const matchingScheduledSlot =
      (selectedScheduleKey
        ? activeBookingItem.bookingAvailabilitySlots?.find(
            (av) => getBookingAvailabilityEntryKey(av) === selectedScheduleKey
          )
        : undefined) ||
      findMatchingAvailabilitySlot(activeBookingItem.bookingAvailabilitySlots, tripDate);
    const hideHoursForSelectedDate = matchingScheduledSlot
      ? matchingScheduledSlot.showTimeToClient === false
      : false;
    const slotObj =
      activeBookingItem.slots?.find((s) => s.timeLabel === selectedSlot) ||
      activeBookingItem.slots?.[0];
    const activeSlotLabel = hideHoursForSelectedDate
      ? 'طوال اليوم'
      : slotObj?.timeLabel || selectedSlot || '09:00 ص';
    const seatStats = computeRemainingSeatsForItem(
      activeBookingItem,
      tripDate,
      slotObj,
      activeSlotLabel
    );

    const allowedDaysLabel =
      slotObj?.operatingDays && slotObj.operatingDays.length > 0
        ? slotObj.operatingDays.map((d) => OPERATING_DAY_LABELS_AR[d] || d).join(' · ')
        : '';

    const operatingDayWarning = !seatStats.opOk
      ? pickLang(
          `هذا الموعد لا يعمل في يوم ${formatDateDDMMYYYY(tripDate)}. أيام التشغيل المتاحة: ${allowedDaysLabel}.`,
          `This slot does not operate on ${formatDateDDMMYYYY(tripDate)}. Available days: ${allowedDaysLabel}.`,
          `Dieser Termin findet am ${formatDateDDMMYYYY(tripDate)} nicht statt. Verfügbare Tage: ${allowedDaysLabel}.`,
          `Этот слот не работает ${formatDateDDMMYYYY(tripDate)}. Доступные дни: ${allowedDaysLabel}.`
        )
      : null;

    const maintenanceWarning = seatStats.blocked
      ? pickLang(
          `المعدة «${seatStats.blocked.resourceName}» في صيانة مجدولة بتاريخ ${formatDateDDMMYYYY(tripDate)} (${seatStats.blocked.reason || 'صيانة'}). يرجى اختيار يوم آخر.`,
          `Equipment "${seatStats.blocked.resourceName}" is under scheduled maintenance on ${formatDateDDMMYYYY(tripDate)}. Please pick another date.`,
          `Die Ausrüstung „${seatStats.blocked.resourceName}“ befindet sich am ${formatDateDDMMYYYY(tripDate)} in planmäßiger Wartung. Bitte wählen Sie ein anderes Datum.`,
          `Оборудование «${seatStats.blocked.resourceName}» находится на плановом обслуживании ${formatDateDDMMYYYY(tripDate)}. Выберите другую дату.`
        )
      : null;

    // Shared equipment conflict detection across OTHER activities/trips at same date & slot
    let equipmentConflictWarning: string | null = null;
    const eqIds = activeBookingItem.equipmentIds || [];
    if (eqIds.length > 0 && !maintenanceWarning) {
      const activeCanonicalId =
        (activeBookingItem as { _sourceActivityId?: string })._sourceActivityId ||
        activeBookingItem.id;
      const otherExperiences = catalogItems.filter((it) => {
        const candCanonicalId = (it as { _sourceActivityId?: string })._sourceActivityId || it.id;
        return candCanonicalId !== activeCanonicalId;
      });
      for (const eqId of eqIds) {
        const eqObj = equipments.find((e) => e.id === eqId);
        const totalUnits = 1;
        const conflictingIds = new Set(
          otherExperiences
            .filter((it) => (it.equipmentIds || []).includes(eqId))
            .map((it) => (it as { _sourceActivityId?: string })._sourceActivityId || it.id)
        );
        if (conflictingIds.size === 0) continue;

        const usedElsewhereCount =
          activityBookings.filter(
            (b) =>
              conflictingIds.has(b.activityId) &&
              b.tripDate === tripDate &&
              b.slotLabel === activeSlotLabel &&
              b.status !== 'rejected' &&
              b.status !== 'auto_cancelled'
          ).length +
          tripBookings.filter(
            (tb) =>
              tb.activityId &&
              conflictingIds.has(tb.activityId) &&
              tb.departureDate === tripDate &&
              tb.departureTime === activeSlotLabel &&
              tb.status !== 'cancelled'
          ).length;

        if (usedElsewhereCount >= totalUnits) {
          equipmentConflictWarning = pickLang(
            `المعدة المشتركة «${eqObj?.name || eqId}» محجوزة بالكامل في موعد ${formatDateDDMMYYYY(tripDate)} (${activeSlotLabel}) لنشاط آخر. يرجى اختيار موعد أو يوم آخر.`,
            `Shared equipment "${eqObj?.name || eqId}" is already reserved on ${formatDateDDMMYYYY(tripDate)} (${activeSlotLabel}).`,
            `Die gemeinsam genutzte Ausrüstung „${eqObj?.name || eqId}“ ist am ${formatDateDDMMYYYY(tripDate)} (${activeSlotLabel}) bereits reserviert.`,
            `Оборудование «${eqObj?.name || eqId}» уже забронировано на ${formatDateDDMMYYYY(tripDate)} (${activeSlotLabel}).`
          );
          break;
        }
      }
    }

    return {
      maxCapacity: seatStats.maxCap,
      bookedForDate: seatStats.bookedForDate,
      remainingSeats: equipmentConflictWarning ? 0 : seatStats.remaining,
      maintenanceWarning,
      operatingDayWarning,
      equipmentConflictWarning
    };
  }, [
    activeBookingItem,
    selectedSlot,
    selectedScheduleKey,
    tripDate,
    activityBookings,
    tripBookings,
    maintenanceBlocks,
    catalogItems,
    equipments,
    lang
  ]);

  const selectedAddonsList = useMemo<SelectedPaidAddonItem[]>(() => {
    if (!activeBookingItem) return [];
    return (activeBookingItem.inclusions?.paidAddons || [])
      .map((ad) => ({
        id: ad.id,
        addonId: ad.addonId,
        title: ad.title,
        unitLabel: ad.unitLabel,
        unitPriceEGP: ad.priceEGP || 0,
        unitPriceEUR: ad.priceEUR || 0,
        quantity: addonQuantities[ad.id] || 0,
        stage: 'checkout' as const
      }))
      .filter((it) => it.quantity > 0);
  }, [activeBookingItem, addonQuantities]);

  const hasPerPersonMode = useMemo(
    () => (activeBookingItem ? supportsPerPersonOption(activeBookingItem, pricingAudience) : true),
    [activeBookingItem, pricingAudience]
  );
  const hasPrivateMode = useMemo(
    () =>
      activeBookingItem ? supportsPrivateGroupOption(activeBookingItem, pricingAudience) : false,
    [activeBookingItem, pricingAudience]
  );

  const checkoutPricing = useMemo(() => {
    if (!activeBookingItem) {
      return {
        currency: effectiveCurrency,
        audience: pricingAudience,
        bookingMode: 'per_person' as const,
        rawBase: 0,
        activeDiscount: null as SeasonalDiscount | null,
        discountedBase: 0,
        discountSaved: 0,
        appliedPromo: null as PromoCodeDefinition | null,
        promoSaved: 0,
        afterPromoBase: 0,
        addonsTotal: 0,
        fee: 0,
        tax: 0,
        total: 0,
        depositAmount: 0,
        remainingAmount: 0
      };
    }
    return computeAuthoritativeBookingBreakdown({
      item: activeBookingItem,
      audience: pricingAudience,
      tripDate,
      adultsCount: adults,
      childrenCount,
      infantsCount,
      bookingMode,
      promoCode: appliedPromo?.code,
      selectedAddons: selectedAddonsList,
      paymentMethod,
      platformSettings: platformPricingSettings
    });
  }, [
    activeBookingItem,
    pricingAudience,
    effectiveCurrency,
    tripDate,
    adults,
    childrenCount,
    infantsCount,
    bookingMode,
    appliedPromo,
    selectedAddonsList,
    paymentMethod,
    platformPricingSettings
  ]);

  const totalPayingGuests = adults + childrenCount;

  // Keep promo validity synchronized if guests or date changes
  useEffect(() => {
    if (!appliedPromo) return;
    const check = validatePromoCodeForBooking({
      code: appliedPromo.code,
      dateIso: tripDate,
      audience: pricingAudience,
      payingGuests: bookingMode === 'private_group' ? Math.max(1, totalPayingGuests) : totalPayingGuests
    });
    if (!check.valid) {
      setAppliedPromo(null);
      setPromoFeedback({
        type: 'error',
        text: (isRtl ? check.errorAr : check.errorEn) || ''
      });
    }
  }, [appliedPromo, tripDate, pricingAudience, totalPayingGuests, bookingMode, isRtl]);

  const handleApplyPromoCode = async () => {
    const clean = promoCodeInput.trim().toUpperCase();
    if (!clean) {
      setAppliedPromo(null);
      setPromoFeedback(null);
      return;
    }
    setValidatingPromo(true);
    try {
      const payload = {
        code: clean,
        dateIso: tripDate,
        audience: pricingAudience,
        payingGuests: bookingMode === 'private_group' ? Math.max(1, totalPayingGuests) : totalPayingGuests
      };
      const res = await fetch('/api/public/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const json = (await res.json()) as {
          valid?: boolean;
          promo?: PromoCodeDefinition;
          errorAr?: string;
          errorEn?: string;
        };
        if (json.valid && json.promo) {
          setAppliedPromo(json.promo);
          setPromoFeedback({
            type: 'success',
            text: pickLang(
              `تم التفعيل: ${json.promo.titleAr}`,
              `Applied: ${json.promo.titleEn}`,
              `Aktiviert: ${json.promo.titleEn}`,
              `Применено: ${json.promo.titleEn}`
            )
          });
          return;
        }
        setAppliedPromo(null);
        setPromoFeedback({
          type: 'error',
          text:
            (isRtl ? json.errorAr : json.errorEn) ||
            t('Invalid promo code.', 'كود الخصم غير صالح.')
        });
        return;
      }
    } catch {
      // fallback to deterministic shared validation
    } finally {
      setValidatingPromo(false);
    }

    const localCheck = validatePromoCodeForBooking({
      code: clean,
      dateIso: tripDate,
      audience: pricingAudience,
      payingGuests: bookingMode === 'private_group' ? Math.max(1, totalPayingGuests) : totalPayingGuests
    });
    if (localCheck.valid && localCheck.promo) {
      setAppliedPromo(localCheck.promo);
      setPromoFeedback({
        type: 'success',
        text: pickLang(
          `تم التفعيل: ${localCheck.promo.titleAr}`,
          `Applied: ${localCheck.promo.titleEn}`,
          `Aktiviert: ${localCheck.promo.titleEn}`,
          `Применено: ${localCheck.promo.titleEn}`
        )
      });
    } else {
      setAppliedPromo(null);
      setPromoFeedback({
        type: 'error',
        text:
          (isRtl ? localCheck.errorAr : localCheck.errorEn) ||
          t('Invalid promo code.', 'كود الخصم غير صالح.')
      });
    }
  };

  const handleProceedToFocusedCheckout = () => {
    const targetBookingItem = activeBookingItem;
    if (!targetBookingItem) return;

    if (isCustomerAccount && !isNationalityConfigured) {
      setBookingError(
        t(
          'Please complete your nationality below to unlock your exact pricing tier.',
          'يرجى تحديد الجنسية أدناه لتفعيل التسعير المخصص تلقائياً قبل المتابعة للدفع.'
        )
      );
      return;
    }

    const todayIso = getTodayIso();
    if (!tripDate || tripDate < todayIso) {
      setBookingError(
        t(
          'Past dates cannot be selected. Please pick a valid upcoming date.',
          'لا يمكن اختيار تاريخ سابق لليوم. يرجى اختيار تاريخ سارٍ.'
        )
      );
      return;
    }
    if (slotAvailability.operatingDayWarning) {
      setBookingError(slotAvailability.operatingDayWarning);
      return;
    }
    if (slotAvailability.maintenanceWarning) {
      setBookingError(slotAvailability.maintenanceWarning);
      return;
    }
    if (slotAvailability.equipmentConflictWarning) {
      setBookingError(slotAvailability.equipmentConflictWarning);
      return;
    }
    if (bookingMode === 'private_group') {
      const privMax = resolvePrivateMaxPax(
        targetBookingItem,
        pricingAudience,
        slotAvailability.maxCapacity
      );
      if (totalPayingGuests > privMax) {
        setBookingError(
          pickLang(
            `الحد الأقصى للحجز الخاص للمجموعة هو ${privMax} أفراد.`,
            `Private charter accommodates up to ${privMax} guests.`,
            `Der Privatcharter bietet Platz für maximal ${privMax} Personen.`,
            `Индивидуальный чартер вмещает до ${privMax} гостей.`
          )
        );
        return;
      }
      if (slotAvailability.remainingSeats <= 0) {
        setBookingError(
          t(
            'This slot is fully booked.',
            'هذا الموعد مكتمل السعة ولا يقبل حجوزات إضافية.'
          )
        );
        return;
      }
    } else {
      if (totalPayingGuests > slotAvailability.remainingSeats) {
        setBookingError(
          pickLang(
            `العدد المطلوب (${totalPayingGuests}) يتجاوز المقاعد المتبقية (${slotAvailability.remainingSeats}) في هذا الموعد.`,
            `Requested guests (${totalPayingGuests}) exceed remaining seats (${slotAvailability.remainingSeats}).`,
            `Die angefragte Gästeanzahl (${totalPayingGuests}) übersteigt die verfügbaren Plätze (${slotAvailability.remainingSeats}).`,
            `Запрошенное число гостей (${totalPayingGuests}) превышает остаток мест (${slotAvailability.remainingSeats}).`
          )
        );
        return;
      }
      if (targetBookingItem.minPax && totalPayingGuests < targetBookingItem.minPax) {
        setBookingError(
          pickLang(
            `الحد الأدنى لهذه التجربة هو ${targetBookingItem.minPax} أفراد.`,
            `Minimum guests for this experience is ${targetBookingItem.minPax}.`,
            `Die Mindestteilnehmerzahl für dieses Erlebnis beträgt ${targetBookingItem.minPax}.`,
            `Минимум гостей для этой активности: ${targetBookingItem.minPax}.`
          )
        );
        return;
      }
    }

    setBookingError(null);
    setFocusedBookingStage('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmCustomerBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetBookingItem = activeBookingItem;
    if (!targetBookingItem) return;

    if (isCustomerAccount && !isNationalityConfigured) {
      setBookingError(
        t(
          'Please complete your nationality below to unlock your exact pricing tier.',
          'يرجى تحديد الجنسية أدناه لتفعيل التسعير المخصص تلقائياً قبل إتمام الحجز.'
        )
      );
      return;
    }

    const todayIso = getTodayIso();
    if (!tripDate || tripDate < todayIso) {
      setBookingError(
        t(
          'Past dates cannot be selected. Please pick a valid upcoming date.',
          'لا يمكن اختيار تاريخ سابق لليوم. يرجى اختيار تاريخ سارٍ.'
        )
      );
      return;
    }
    if (slotAvailability.operatingDayWarning) {
      setBookingError(slotAvailability.operatingDayWarning);
      return;
    }
    if (slotAvailability.maintenanceWarning) {
      setBookingError(slotAvailability.maintenanceWarning);
      return;
    }
    if (slotAvailability.equipmentConflictWarning) {
      setBookingError(slotAvailability.equipmentConflictWarning);
      return;
    }
    if (bookingMode === 'private_group') {
      const privMax = resolvePrivateMaxPax(
        targetBookingItem,
        pricingAudience,
        slotAvailability.maxCapacity
      );
      if (totalPayingGuests > privMax) {
        setBookingError(
          pickLang(
            `الحد الأقصى للحجز الخاص للمجموعة هو ${privMax} أفراد.`,
            `Private charter accommodates up to ${privMax} guests.`,
            `Der Privatcharter bietet Platz für maximal ${privMax} Personen.`,
            `Индивидуальный чартер вмещает до ${privMax} гостей.`
          )
        );
        return;
      }
      if (slotAvailability.remainingSeats <= 0) {
        setBookingError(
          t(
            'This slot is fully booked.',
            'هذا الموعد مكتمل السعة ولا يقبل حجوزات إضافية.'
          )
        );
        return;
      }
    } else {
      if (totalPayingGuests > slotAvailability.remainingSeats) {
        setBookingError(
          pickLang(
            `العدد المطلوب (${totalPayingGuests}) يتجاوز المقاعد المتبقية (${slotAvailability.remainingSeats}) في هذا الموعد.`,
            `Requested guests (${totalPayingGuests}) exceed remaining seats (${slotAvailability.remainingSeats}).`,
            `Die angefragte Gästeanzahl (${totalPayingGuests}) übersteigt die verfügbaren Plätze (${slotAvailability.remainingSeats}).`,
            `Запрошенное число гостей (${totalPayingGuests}) превышает остаток мест (${slotAvailability.remainingSeats}).`
          )
        );
        return;
      }
      if (targetBookingItem.minPax && totalPayingGuests < targetBookingItem.minPax) {
        setBookingError(
          pickLang(
            `الحد الأدنى لهذه التجربة هو ${targetBookingItem.minPax} أفراد.`,
            `Minimum guests for this experience is ${targetBookingItem.minPax}.`,
            `Die Mindestteilnehmerzahl für dieses Erlebnis beträgt ${targetBookingItem.minPax}.`,
            `Минимум гостей для этой активности: ${targetBookingItem.minPax}.`
          )
        );
        return;
      }
    }

    if (!customerName.trim() || !customerPhone.trim()) {
      setBookingError(
        t(
          'Please enter full name and WhatsApp/phone number.',
          'يرجى إدخال الاسم الكامل ورقم الهاتف / الواتساب لتأكيد الحجز.'
        )
      );
      return;
    }

    let safeCardLast4: string | undefined;
    if (paymentMethod === 'online_card') {
      const digitsOnly = cardNumber.replace(/\D/g, '');
      if (cardHolder.trim().length < 2) {
        setBookingError(t('Please enter cardholder name.', 'يرجى إدخال اسم حامل البطاقة.'));
        return;
      }
      if (digitsOnly.length < 13 || digitsOnly.length > 19) {
        setBookingError(
          t(
            'Please enter a valid 16-digit card number.',
            'يرجى إدخال رقم بطاقة صحيح (13 إلى 19 رقم).'
          )
        );
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setBookingError(
          t(
            'Please enter card expiry date (MM/YY).',
            'يرجى إدخال تاريخ انتهاء البطاقة بصيغة MM/YY.'
          )
        );
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setBookingError(
          t('Please enter valid 3-4 digit CVV.', 'يرجى إدخال رمز الأمان CVV الصحيح.')
        );
        return;
      }
      safeCardLast4 = digitsOnly.slice(-4);
    }

    setSubmittingBooking(true);
    setBookingError(null);

    const payloadNationality =
      registeredNationality || (pricingAudience === 'egyptian' ? 'مصر' : 'أجنبي');

    const totalEGP = effectiveCurrency === 'EGP' ? checkoutPricing.total : 0;
    const totalEUR = effectiveCurrency === 'EUR' ? checkoutPricing.total : 0;
    const depositEGP = effectiveCurrency === 'EGP' ? checkoutPricing.depositAmount : 0;
    const depositEUR = effectiveCurrency === 'EUR' ? checkoutPricing.depositAmount : 0;
    const remainingEGP = effectiveCurrency === 'EGP' ? checkoutPricing.remainingAmount : 0;
    const remainingEUR = effectiveCurrency === 'EUR' ? checkoutPricing.remainingAmount : 0;
    const promoDiscountEGP = effectiveCurrency === 'EGP' ? checkoutPricing.promoSaved : 0;
    const promoDiscountEUR = effectiveCurrency === 'EUR' ? checkoutPricing.promoSaved : 0;

    const matchingScheduledSlotForSubmit =
      (selectedScheduleKey
        ? targetBookingItem.bookingAvailabilitySlots?.find(
            (av) => getBookingAvailabilityEntryKey(av) === selectedScheduleKey
          )
        : undefined) ||
      findMatchingAvailabilitySlot(targetBookingItem.bookingAvailabilitySlots, tripDate);
    const effectiveSlotLabel =
      matchingScheduledSlotForSubmit?.showTimeToClient === false
        ? 'طوال اليوم'
        : selectedSlot || '09:00 ص';

    const canonicalActivityId =
      (targetBookingItem as { _sourceActivityId?: string })._sourceActivityId ||
      targetBookingItem.id;
    const resaleSubscriberId =
      (targetBookingItem as { _resaleSubscriberId?: string })._resaleSubscriberId ||
      ((targetBookingItem as { _resellerProfitApplied?: boolean })._resellerProfitApplied
        ? scopedCompanyId || targetBookingItem.owner?.id
        : undefined);

    const requestBody = {
      activityId: canonicalActivityId,
      resaleSubscriberId,
      activityName: targetBookingItem.name,
      slotLabel: effectiveSlotLabel,
      tripDate,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerNationality: payloadNationality,
      customerType: pricingAudience,
      customerScope: currentUser?.customerScope || 'platform',
      registeredCompanyId: currentUser?.registeredCompanyId,
      registeredCompanyName: currentUser?.registeredCompanyName,
      adultsCount: adults,
      childrenCount,
      infantsCount,
      totalPriceEGP: totalEGP,
      totalPriceEUR: totalEUR,
      selectedPaidAddons: selectedAddonsList.length > 0 ? selectedAddonsList : undefined,
      requiresPickup,
      pickupLocation: requiresPickup
        ? pickupLocation.trim() || 'سيتم التنسيق عبر الهاتف'
        : 'حضور ذاتي لموقع النشاط',
      deadlineMinutesRemaining: (targetBookingItem.approvalDeadlineHours || 4) * 60,
      paymentMethod,
      paymentStatus:
        paymentMethod === 'online_card'
          ? ('paid' as const)
          : paymentMethod === 'deposit'
            ? ('deposit' as const)
            : ('pending' as const),
      bookingMode,
      promoCode: checkoutPricing.appliedPromo?.code,
      promoDiscountEGP,
      promoDiscountEUR,
      depositAmountEGP: depositEGP,
      depositAmountEUR: depositEUR,
      remainingAmountEGP: remainingEGP,
      remainingAmountEUR: remainingEUR,
      cardHolder: paymentMethod === 'online_card' ? cardHolder.trim() : undefined,
      cardLast4: safeCardLast4,
      delegateUserId: matchedReferralPartner?.id,
      delegateName: matchedReferralPartner?.name,
      entityKind: targetBookingItem._kind
    };

    try {
      const res = await fetch('/api/public/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      if (!res.ok) {
        const errJson = (await res.json().catch(() => null)) as { error?: string } | null;
        if (res.status === 400 && errJson?.error) {
          setBookingError(errJson.error);
          setSubmittingBooking(false);
          return;
        }
      }

      if (targetBookingItem._kind === 'trip') {
        let createdTrip: TripBooking;
        if (res.ok) {
          const json = (await res.json()) as { tripBooking?: TripBooking; booking?: TripBooking };
          createdTrip =
            json.tripBooking ||
            json.booking || {
              id: `tb-${Date.now()}`,
              bookingCode: `TR-${Math.floor(10000 + Math.random() * 89999)}`,
              activityId: canonicalActivityId,
              tripTitle: targetBookingItem.name,
              tripType: bookingMode === 'private_group' ? 'private_charter' : 'group_trip',
              linkedActivities: [targetBookingItem.name],
              departureDate: tripDate,
              departureTime: effectiveSlotLabel,
              customerName: requestBody.customerName,
              customerPhone: requestBody.customerPhone,
              customerNationality: payloadNationality,
              customerType: pricingAudience,
              adultsCount: adults,
              childrenCount,
              infantsCount,
              totalPriceEGP: totalEGP,
              totalPriceEUR: totalEUR,
              paymentStatus: requestBody.paymentStatus,
              paymentMethod,
              bookingMode,
              promoCode: requestBody.promoCode,
              promoDiscountEGP,
              promoDiscountEUR,
              depositAmountEGP: depositEGP,
              depositAmountEUR: depositEUR,
              remainingAmountEGP: remainingEGP,
              remainingAmountEUR: remainingEUR,
              cardLast4: safeCardLast4,
              selectedPaidAddons: requestBody.selectedPaidAddons,
              transportInfo: requestBody.pickupLocation,
              delegateUserId: matchedReferralPartner?.id,
              delegateName: matchedReferralPartner?.name,
              status: 'pending_approval',
              createdAt: 'الآن (حجز مباشر)'
            };
        } else {
          createdTrip = {
            id: `tb-${Date.now()}`,
            bookingCode: `TR-${Math.floor(10000 + Math.random() * 89999)}`,
            activityId: canonicalActivityId,
            tripTitle: targetBookingItem.name,
            tripType: bookingMode === 'private_group' ? 'private_charter' : 'group_trip',
            linkedActivities: [targetBookingItem.name],
            departureDate: tripDate,
            departureTime: effectiveSlotLabel,
            customerName: requestBody.customerName,
            customerPhone: requestBody.customerPhone,
            customerNationality: payloadNationality,
            customerType: pricingAudience,
            adultsCount: adults,
            childrenCount,
            infantsCount,
            totalPriceEGP: totalEGP,
            totalPriceEUR: totalEUR,
            paymentStatus: requestBody.paymentStatus,
            paymentMethod,
            bookingMode,
            promoCode: requestBody.promoCode,
            promoDiscountEGP,
            promoDiscountEUR,
            depositAmountEGP: depositEGP,
            depositAmountEUR: depositEUR,
            remainingAmountEGP: remainingEGP,
            remainingAmountEUR: remainingEUR,
            cardLast4: safeCardLast4,
            selectedPaidAddons: requestBody.selectedPaidAddons,
            transportInfo: requestBody.pickupLocation,
            delegateUserId: matchedReferralPartner?.id,
            delegateName: matchedReferralPartner?.name,
            status: 'pending_approval',
            createdAt: 'الآن (حجز مباشر)'
          };
        }

        if (onCreateTripBooking) {
          onCreateTripBooking(createdTrip);
        } else {
          onCreateCustomerBooking({
            ...requestBody,
            id: createdTrip.id,
            bookingCode: createdTrip.bookingCode,
            status: 'pending_approval',
            createdAt: createdTrip.createdAt
          });
        }

        setMySessionBookingCodes((prev) => [createdTrip.bookingCode, ...prev]);
        setLookupPhone(createdTrip.customerPhone);
        setLookupCode(createdTrip.bookingCode);
        setVerifiedGuestKeys({
          phone: normalizePhone(createdTrip.customerPhone),
          code: createdTrip.bookingCode.trim().toLowerCase()
        });
        setCardHolder('');
        setCardNumber('');
        setCardExpiry('');
        setCardCvv('');
        setSelectedItem(null);
        setFocusedItemId(null);
        setFocusedBookingStage('basic');
        setActiveTab('my_bookings');
        setActiveVoucher({
          documentKind: 'booking_ticket',
          code: createdTrip.bookingCode,
          title: createdTrip.tripTitle,
          companyName: targetBookingItem.owner?.companyName || 'SanoSa للأنشطة السياحية',
          customerName: createdTrip.customerName,
          customerPhone: createdTrip.customerPhone,
          customerType: createdTrip.customerType,
          tripDate: matchingScheduledSlotForSubmit
            ? formatAvailabilitySlotDisplay(matchingScheduledSlotForSubmit, lang)
            : formatDateDDMMYYYY(createdTrip.departureDate),
          tripTime: createdTrip.departureTime,
          pickupLocation: createdTrip.transportInfo,
          guestsSummary: `${createdTrip.adultsCount} بالغ · ${createdTrip.childrenCount} طفل · ${createdTrip.infantsCount} رضيع`,
          statusLabel:
            paymentMethod === 'online_card'
              ? `مدفوع بالبطاقة (${safeCardLast4 ? `•••• ${safeCardLast4}` : 'إلكتروني'}) — قيد اعتماد المزود`
              : paymentMethod === 'deposit'
                ? `عربون ${DEFAULT_DEPOSIT_PERCENT}% — قيد المراجعة والتأكيد`
                : 'دفع عند التحرك — قيد المراجعة والتأكيد',
          basePriceEGP: effectiveCurrency === 'EGP' ? checkoutPricing.discountedBase : 0,
          basePriceEUR: effectiveCurrency === 'EUR' ? checkoutPricing.discountedBase : 0,
          promoCode: createdTrip.promoCode,
          promoDiscountEGP: createdTrip.promoDiscountEGP,
          promoDiscountEUR: createdTrip.promoDiscountEUR,
          checkoutAddons: selectedAddonsList,
          serviceFeeEGP: effectiveCurrency === 'EGP' ? checkoutPricing.fee : 0,
          serviceFeeEUR: effectiveCurrency === 'EUR' ? checkoutPricing.fee : 0,
          taxEGP: effectiveCurrency === 'EGP' ? checkoutPricing.tax : 0,
          taxEUR: effectiveCurrency === 'EUR' ? checkoutPricing.tax : 0,
          totalEGP: createdTrip.totalPriceEGP,
          totalEUR: createdTrip.totalPriceEUR,
          depositAmountEGP: createdTrip.depositAmountEGP,
          depositAmountEUR: createdTrip.depositAmountEUR,
          remainingAmountEGP: createdTrip.remainingAmountEGP,
          remainingAmountEUR: createdTrip.remainingAmountEUR,
          paymentMethodLabel:
            paymentMethod === 'online_card'
              ? `بطاقة بنكية (${safeCardLast4 ? `•••• ${safeCardLast4}` : 'إلكتروني'})`
              : paymentMethod === 'deposit'
                ? `عربون ${DEFAULT_DEPOSIT_PERCENT}%`
                : 'نقداً عند التحرك'
        });
      } else {
        let createdBooking: BookingRequest;
        if (res.ok) {
          const json = (await res.json()) as { booking: BookingRequest };
          createdBooking = json.booking;
        } else {
          createdBooking = {
            ...requestBody,
            id: `pub-req-${Date.now()}`,
            bookingCode: `ZN-${Math.floor(10000 + Math.random() * 89999)}`,
            status: 'pending_approval',
            createdAt: 'الآن (حجز مباشر)'
          };
        }

        onCreateCustomerBooking(createdBooking);
        setMySessionBookingCodes((prev) => [createdBooking.bookingCode, ...prev]);
        setLookupPhone(createdBooking.customerPhone);
        setLookupCode(createdBooking.bookingCode);
        setVerifiedGuestKeys({
          phone: normalizePhone(createdBooking.customerPhone),
          code: createdBooking.bookingCode.trim().toLowerCase()
        });
        setCardHolder('');
        setCardNumber('');
        setCardExpiry('');
        setCardCvv('');
        setSelectedItem(null);
        setFocusedItemId(null);
        setFocusedBookingStage('basic');
        setActiveTab('my_bookings');
        setActiveVoucher({
          documentKind: 'booking_ticket',
          code: createdBooking.bookingCode,
          title: createdBooking.activityName,
          companyName: targetBookingItem.owner?.companyName || 'SanoSa للأنشطة السياحية',
          customerName: createdBooking.customerName,
          customerPhone: createdBooking.customerPhone,
          customerType: createdBooking.customerType,
          tripDate: matchingScheduledSlotForSubmit
            ? formatAvailabilitySlotDisplay(matchingScheduledSlotForSubmit, lang)
            : formatDateDDMMYYYY(createdBooking.tripDate),
          tripTime: createdBooking.slotLabel,
          pickupLocation: createdBooking.pickupLocation,
          guestsSummary: `${createdBooking.adultsCount} بالغ · ${createdBooking.childrenCount} طفل · ${createdBooking.infantsCount} رضيع`,
          statusLabel:
            paymentMethod === 'online_card'
              ? `مدفوع بالبطاقة (${safeCardLast4 ? `•••• ${safeCardLast4}` : 'إلكتروني'}) — قيد اعتماد المزود`
              : paymentMethod === 'deposit'
                ? `عربون ${DEFAULT_DEPOSIT_PERCENT}% — قيد المراجعة والتأكيد`
                : 'دفع عند التحرك — قيد المراجعة والتأكيد',
          basePriceEGP: effectiveCurrency === 'EGP' ? checkoutPricing.discountedBase : 0,
          basePriceEUR: effectiveCurrency === 'EUR' ? checkoutPricing.discountedBase : 0,
          promoCode: createdBooking.promoCode,
          promoDiscountEGP: createdBooking.promoDiscountEGP,
          promoDiscountEUR: createdBooking.promoDiscountEUR,
          checkoutAddons: selectedAddonsList,
          serviceFeeEGP: effectiveCurrency === 'EGP' ? checkoutPricing.fee : 0,
          serviceFeeEUR: effectiveCurrency === 'EUR' ? checkoutPricing.fee : 0,
          taxEGP: effectiveCurrency === 'EGP' ? checkoutPricing.tax : 0,
          taxEUR: effectiveCurrency === 'EUR' ? checkoutPricing.tax : 0,
          totalEGP: createdBooking.totalPriceEGP,
          totalEUR: createdBooking.totalPriceEUR,
          depositAmountEGP: createdBooking.depositAmountEGP,
          depositAmountEUR: createdBooking.depositAmountEUR,
          remainingAmountEGP: createdBooking.remainingAmountEGP,
          remainingAmountEUR: createdBooking.remainingAmountEUR,
          paymentMethodLabel:
            paymentMethod === 'online_card'
              ? `بطاقة بنكية (${safeCardLast4 ? `•••• ${safeCardLast4}` : 'إلكتروني'})`
              : paymentMethod === 'deposit'
                ? `عربون ${DEFAULT_DEPOSIT_PERCENT}%`
                : 'نقداً عند التحرك'
        });
      }
    } catch {
      setBookingError(
        t('Could not submit booking. Please try again.', 'تعذر إرسال الحجز، يرجى المحاولة مرة أخرى.')
      );
    } finally {
      setSubmittingBooking(false);
    }
  };

  // Verified Personal Bookings ONLY (Zero PII Leakage!)
  const signedInCustomerPhoneNorm = useMemo(() => {
    if (!currentUser) return '';
    return normalizePhone(currentUser.phone);
  }, [currentUser]);

  const handleVerifyGuestLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = normalizePhone(lookupPhone);
    const c = lookupCode.trim().toLowerCase();
    if (p.length < 7 || c.length < 3) {
      setLookupFeedback(
        t(
          'For your privacy, please enter both phone number and booking code.',
          'لحماية الخصوصية، يرجى إدخال رقم الهاتف وكود الحجز معاً.'
        )
      );
      return;
    }
    setLookupFeedback(null);
    setLookupLoading(true);
    setVerifiedGuestKeys({ phone: p, code: c });

    try {
      const res = await fetch(
        `/api/public/my-bookings?phone=${encodeURIComponent(lookupPhone.trim())}&code=${encodeURIComponent(lookupCode.trim())}`
      );
      if (res.ok) {
        const data = (await res.json()) as {
          activityBookings?: BookingRequest[];
          tripBookings?: TripBooking[];
          inTripRequests?: InTripAddonRequestRecord[];
        };
        const srvActs = Array.isArray(data.activityBookings) ? data.activityBookings : [];
        const srvTrips = Array.isArray(data.tripBookings) ? data.tripBookings : [];
        const srvReqs = Array.isArray(data.inTripRequests) ? data.inTripRequests : [];
        setServerLookupActivityBookings(srvActs);
        setServerLookupTripBookings(srvTrips);
        setServerLookupInTripRequests(srvReqs);
      }
    } catch {
      // Fallback to local state when server offline
    } finally {
      setLookupLoading(false);
    }
  };

  const mergedActivityBookings = useMemo(() => {
    const map = new Map<string, BookingRequest>();
    serverLookupActivityBookings.forEach((b) => map.set(b.id, b));
    activityBookings.forEach((b) => map.set(b.id, b));
    return Array.from(map.values());
  }, [activityBookings, serverLookupActivityBookings]);

  const mergedTripBookings = useMemo(() => {
    const map = new Map<string, TripBooking>();
    serverLookupTripBookings.forEach((tb) => map.set(tb.id, tb));
    tripBookings.forEach((tb) => map.set(tb.id, tb));
    return Array.from(map.values());
  }, [tripBookings, serverLookupTripBookings]);

  const mergedInTripRequests = useMemo(() => {
    const map = new Map<string, InTripAddonRequestRecord>();
    serverLookupInTripRequests.forEach((r) => map.set(r.id, r));
    inTripRequests.forEach((r) => map.set(r.id, r));
    return Array.from(map.values());
  }, [inTripRequests, serverLookupInTripRequests]);

  const matchedCustomerBookings = useMemo(() => {
    const isMatch = (customerPhoneVal: string, bookingCodeVal: string) => {
      const rPhone = normalizePhone(customerPhoneVal);
      const rCode = bookingCodeVal.trim().toLowerCase();

      if (mySessionBookingCodes.some((sc) => sc.toLowerCase() === rCode)) {
        return true;
      }
      if (
        isStandaloneCustomerShell &&
        signedInCustomerPhoneNorm.length >= 7 &&
        rPhone === signedInCustomerPhoneNorm
      ) {
        return true;
      }
      if (verifiedGuestKeys) {
        return rPhone === verifiedGuestKeys.phone && rCode === verifiedGuestKeys.code;
      }
      return false;
    };

    const act = mergedActivityBookings.filter((b) => isMatch(b.customerPhone, b.bookingCode));
    const trip = mergedTripBookings.filter((b) => isMatch(b.customerPhone, b.bookingCode));
    return { act, trip };
  }, [
    mergedActivityBookings,
    mergedTripBookings,
    mySessionBookingCodes,
    isStandaloneCustomerShell,
    signedInCustomerPhoneNorm,
    verifiedGuestKeys
  ]);

  const completedMissionBookingIdSet = useMemo(
    () =>
      new Set(
        driverMissions
          .filter((m) => m.status === 'completed')
          .map((m) => m.bookingId)
      ),
    [driverMissions]
  );

  const isActivityBookingCompleted = (bk: BookingRequest) =>
    bk.status === 'completed' || completedMissionBookingIdSet.has(bk.id);

  const isTripBookingCompleted = (tb: TripBooking) =>
    tb.status === 'completed' || completedMissionBookingIdSet.has(tb.id);

  const reviewedBookingCodeSet = useMemo(
    () =>
      new Set(
        reviews
          .map((r) => (r.verifiedBookingCode || '').trim().toLowerCase())
          .filter(Boolean)
      ),
    [reviews]
  );

  const viewerCompletedBookings = useMemo(() => {
    const actCompleted = matchedCustomerBookings.act
      .filter((bk) => isActivityBookingCompleted(bk))
      .map((bk) => ({
        bookingId: bk.id,
        bookingCode: bk.bookingCode,
        targetKind: (bk.entityKind === 'trip' ? 'trip' : 'activity') as 'activity' | 'trip',
        targetId: bk.activityId,
        targetTitle: bk.activityName,
        tripDate: bk.tripDate,
        customerName: bk.customerName,
        customerPhone: bk.customerPhone,
        alreadyReviewed: reviewedBookingCodeSet.has(bk.bookingCode.trim().toLowerCase())
      }));

    const tripCompleted = matchedCustomerBookings.trip
      .filter((tb) => isTripBookingCompleted(tb))
      .map((tb) => {
        const matchedTrip = trips.find(
          (t) => t.id === tb.activityId || t.name === tb.tripTitle
        );
        return {
          bookingId: tb.id,
          bookingCode: tb.bookingCode,
          targetKind: 'trip' as const,
          targetId: matchedTrip?.id || tb.activityId || tb.id,
          targetTitle: tb.tripTitle,
          tripDate: tb.departureDate,
          customerName: tb.customerName,
          customerPhone: tb.customerPhone,
          alreadyReviewed: reviewedBookingCodeSet.has(tb.bookingCode.trim().toLowerCase())
        };
      });

    return [...actCompleted, ...tripCompleted];
  }, [matchedCustomerBookings, completedMissionBookingIdSet, reviewedBookingCodeSet, trips]);

  const eligibleReviewBookings = useMemo(
    () => viewerCompletedBookings.filter((b) => !b.alreadyReviewed),
    [viewerCompletedBookings]
  );

  useEffect(() => {
    if (
      eligibleReviewBookings.length > 0 &&
      !eligibleReviewBookings.some((b) => b.bookingCode === revBookingCode)
    ) {
      setRevBookingCode(eligibleReviewBookings[0].bookingCode);
    }
  }, [eligibleReviewBookings, revBookingCode]);

  const handleVerifyReviewBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const p = normalizePhone(revVerifyPhone);
    const c = revVerifyCode.trim().toLowerCase();
    if (p.length < 7 || c.length < 3) {
      setRevVerifyNotice(
        t(
          'Please enter both registered phone and ticket code.',
          'يرجى إدخال رقم الهاتف المسجّل في الحجز وكود التذكرة معاً.'
        )
      );
      return;
    }

    const foundAct = mergedActivityBookings.find(
      (b) => normalizePhone(b.customerPhone) === p && b.bookingCode.trim().toLowerCase() === c
    );
    const foundTrip = mergedTripBookings.find(
      (tb) => normalizePhone(tb.customerPhone) === p && tb.bookingCode.trim().toLowerCase() === c
    );

    if (!foundAct && !foundTrip) {
      setRevVerifyNotice(
        t(
          'No booking matched that phone number and ticket code.',
          'لم يتم العثور على حجز يطابق رقم الهاتف وكود التذكرة المدخلين.'
        )
      );
      return;
    }

    setVerifiedGuestKeys({ phone: p, code: c });
    setLookupPhone(revVerifyPhone.trim());
    setLookupCode(revVerifyCode.trim());

    const completed = foundAct
      ? isActivityBookingCompleted(foundAct)
      : foundTrip
        ? isTripBookingCompleted(foundTrip)
        : false;
    const code = (foundAct?.bookingCode || foundTrip?.bookingCode || '').trim().toLowerCase();

    if (!completed) {
      setRevVerifyNotice(
        t(
          'Booking found, but reviews open only after the activity/trip is completed.',
          'تم التحقق من التذكرة، لكن الحجز لم يُستكمل تنفيذه بعد. يُفتح التقييم تلقائياً بعد تأكيد تأدية النشاط أو الرحلة.'
        )
      );
      return;
    }
    if (reviewedBookingCodeSet.has(code)) {
      setRevVerifyNotice(
        t(
          'A verified review has already been submitted for this booking.',
          'تم إرسال تقييم موثق لهذا الحجز مسبقاً.'
        )
      );
      return;
    }

    setRevBookingCode(foundAct?.bookingCode || foundTrip?.bookingCode || '');
    setRevName(foundAct?.customerName || foundTrip?.customerName || revName);
    setRevPhone(foundAct?.customerPhone || foundTrip?.customerPhone || revVerifyPhone);
    setRevVerifyNotice(null);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError(null);

    const chosenBooking =
      eligibleReviewBookings.find((b) => b.bookingCode === revBookingCode) ||
      eligibleReviewBookings[0];

    if (!chosenBooking) {
      setRevError(
        t(
          'Reviews are only allowed after completing the experience.',
          'لا يمكن إرسال تقييم قبل استكمال النشاط أو الرحلة وتأكيد تأديتها من قِبل الشركة.'
        )
      );
      return;
    }

    const finalName = (revName || chosenBooking.customerName || '').trim();
    const finalPhone = (revPhone || chosenBooking.customerPhone || '').trim();
    if (!finalName || !revComment.trim()) {
      setRevError(t('Please enter your name and comment.', 'يرجى كتابة الاسم وتعليق التقييم.'));
      return;
    }

    const payload = {
      targetKind: chosenBooking.targetKind,
      targetId: chosenBooking.targetId,
      targetTitle: chosenBooking.targetTitle,
      customerName: finalName,
      customerPhone: finalPhone || undefined,
      verifiedBookingCode: chosenBooking.bookingCode,
      rating: revRating,
      comment: revComment.trim()
    };

    setSubmittingReview(true);
    try {
      const res = await fetch('/api/public/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const json = (await res.json()) as { review: CustomerReviewRecord };
        onAddReview(json.review);
      } else {
        const errJson = (await res.json().catch(() => null)) as { error?: string } | null;
        setRevError(
          errJson?.error ||
            t(
              'Cannot submit review before completion.',
              'لا يمكن تقييم النشاط أو الرحلة قبل استكمالها وتأكيد تأديتها.'
            )
        );
        setSubmittingReview(false);
        return;
      }
    } catch {
      onAddReview({
        ...payload,
        id: `rev-${Date.now()}`,
        createdAt: getTodayIso()
      });
    } finally {
      setSubmittingReview(false);
    }

    setRevComment('');
    setRevSuccess(
      t(
        'Thank you! Your verified review has been published.',
        'شكراً لك! تم توثيق تقييمك ونشره على صفحة التجربة.'
      )
    );
    setTimeout(() => setRevSuccess(null), 4000);
  };

  const selectedItemReviews = useMemo(() => {
    if (!selectedItem) return [];
    return reviews.filter((r) => r.targetId === selectedItem.id);
  }, [reviews, selectedItem]);

  const selectedItemEquipments = useMemo(() => {
    if (!selectedItem || selectedItem.showEquipmentToClient === false) return [];
    const eqSet = new Set(selectedItem.equipmentIds || []);
    return equipments.filter((eq) => eqSet.has(eq.id));
  }, [equipments, selectedItem]);

  const visibleCatalogIdSet = useMemo(
    () => new Set(catalogItems.map((it) => it.id)),
    [catalogItems]
  );

  const orderedVisibleCollections = useMemo(() => {
    const activeOnly = activityCollections.filter(
      (c) => c.status === 'active' && c.activityIds.some((id) => visibleCatalogIdSet.has(id))
    );
    const prefs = siteSettings?.collectionPreferences || [];
    if (prefs.length === 0) return activeOnly;
    const prefMap = new Map(prefs.map((p) => [p.collectionId, p]));
    return activeOnly
      .filter((c) => {
        const pref = prefMap.get(c.id);
        return pref ? pref.visible !== false : true;
      })
      .sort((a, b) => {
        const pa = prefMap.get(a.id);
        const pb = prefMap.get(b.id);
        const oa = pa ? pa.order : 9999;
        const ob = pb ? pb.order : 9999;
        return oa - ob;
      });
  }, [activityCollections, visibleCatalogIdSet, siteSettings?.collectionPreferences]);

  const activePackages = useMemo(() => {
    return tourPackages.filter((pkg) => {
      if (pkg.status !== 'active') return false;
      if (effectiveCustomerScope === 'company' && scopedCompanyId) {
        if (pkg.ownerId && pkg.ownerId === scopedCompanyId) return true;
        return Boolean(pkg.channels?.companyWebsite);
      }
      return pkg.channels?.zanozaPlatform !== false;
    });
  }, [tourPackages, effectiveCustomerScope, scopedCompanyId]);

  const openPackageBookingModal = (pkg: TourPackage) => {
    setBookingPackageTarget(pkg);
    setPkgBookingDate(getTodayIso());
    setPkgAdults(2);
    setPkgChildren(0);
    setPkgInfants(0);
    setPkgName((prev) => prev || customerName || currentUser?.name || '');
    setPkgPhone((prev) => prev || customerPhone || currentUser?.phone || '');
    setPkgPickupLocation('');
    setPkgPaymentMethod('online_card');
    setPkgCardHolder('');
    setPkgCardNumber('');
    setPkgCardExpiry('');
    setPkgCardCvv('');
    setPkgError(null);
  };

  const handleSubmitPackageBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingPackageTarget) return;
    const cleanName = pkgName.trim();
    const cleanPhone = pkgPhone.trim();
    if (!cleanName || !cleanPhone) {
      setPkgError(
        pickLang(
          'يرجى إدخال الاسم الكامل ورقم الهاتف لإتمام حجز الباقة.',
          'Please enter your full name and phone number.',
          'Bitte geben Sie Namen und Telefonnummer ein.',
          'Укажите имя и телефон для бронирования.'
        )
      );
      return;
    }
    if (pkgAdults + pkgChildren < 1) {
      setPkgError(
        pickLang(
          'يجب أن يشمل الحجز شخصاً واحداً على الأقل.',
          'At least 1 paying guest is required.',
          'Mindestens 1 zahlender Gast erforderlich.',
          'Необходим хотя бы 1 гость.'
        )
      );
      return;
    }
    const digitsOnlyCard = pkgCardNumber.replace(/\D/g, '');
    if (pkgPaymentMethod === 'online_card') {
      if (!pkgCardHolder.trim() || digitsOnlyCard.length < 12 || !pkgCardExpiry.trim() || !pkgCardCvv.trim()) {
        setPkgError(
          pickLang(
            'يرجى استكمال بيانات البطاقة الإلكترونية بشكل صحيح.',
            'Please complete valid credit card details.',
            'Bitte geben Sie gültige Kartendaten ein.',
            'Заполните корректные данные карты.'
          )
        );
        return;
      }
    }

    setPkgSubmitting(true);
    setPkgError(null);
    try {
      const response = await fetch('/api/public/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityKind: 'package',
          packageId: bookingPackageTarget.id,
          activityId: bookingPackageTarget.id,
          activityName: bookingPackageTarget.title,
          unitPackagePriceEGP: bookingPackageTarget.packagePriceEGP,
          unitPackagePriceEUR: bookingPackageTarget.packagePriceEUR,
          tripDate: pkgBookingDate,
          slotLabel: '09:00 ص',
          adultsCount: pkgAdults,
          childrenCount: pkgChildren,
          infantsCount: pkgInfants,
          customerName: cleanName,
          customerPhone: cleanPhone,
          customerNationality: registeredNationality || (effectiveCurrency === 'EGP' ? 'مصر' : 'أخرى'),
          customerType: pricingAudience,
          requiresPickup: Boolean(pkgPickupLocation.trim()),
          pickupLocation: pkgPickupLocation.trim() || bookingPackageTarget.sharedTransportVehicle || 'نقطة تجمع الباقة',
          paymentMethod: pkgPaymentMethod,
          cardHolder: pkgPaymentMethod === 'online_card' ? pkgCardHolder.trim() : undefined,
          cardLast4: pkgPaymentMethod === 'online_card' ? digitsOnlyCard.slice(-4) : undefined,
          customerScope: effectiveCustomerScope,
          registeredCompanyId: scopedCompanyId || undefined,
          delegateUserId: matchedReferralPartner?.id,
          delegateName: matchedReferralPartner?.name
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.tripBooking) {
        setPkgError(
          data.error ||
            pickLang(
              'تعذر إتمام حجز الباقة، يرجى المحاولة مرة أخرى.',
              'Could not submit package booking. Please try again.',
              'Paketbuchung fehlgeschlagen.',
              'Не удалось оформить пакет.'
            )
        );
        return;
      }

      const createdPkgBooking: TripBooking = data.tripBooking;
      if (onCreateTripBooking) {
        onCreateTripBooking(createdPkgBooking);
      }
      setMySessionBookingCodes((prev) => [createdPkgBooking.bookingCode, ...prev]);
      setLookupPhone(createdPkgBooking.customerPhone);
      setLookupCode(createdPkgBooking.bookingCode);
      setVerifiedGuestKeys({
        phone: normalizePhone(createdPkgBooking.customerPhone),
        code: createdPkgBooking.bookingCode.trim().toLowerCase()
      });

      const payingPersons = Math.max(1, pkgAdults + Math.round(pkgChildren * 0.7));
      const unitPkg = effectiveCurrency === 'EGP' ? bookingPackageTarget.packagePriceEGP : bookingPackageTarget.packagePriceEUR;
      const subVal = Number((unitPkg * payingPersons).toFixed(2));
      const pkgCalc = calculateCustomerFeeAndTax(subVal, platformPricingSettings, effectiveCurrency);
      const feeVal = pkgCalc.fee;
      const taxVal = pkgCalc.tax;

      setBookingPackageTarget(null);
      setActiveTab('my_bookings');
      setActiveVoucher({
        documentKind: 'booking_ticket',
        code: createdPkgBooking.bookingCode,
        title: createdPkgBooking.tripTitle,
        companyName: bookingPackageTarget.ownerCompanyName || siteSettings?.siteName || 'SanoSa للأنشطة السياحية',
        customerName: createdPkgBooking.customerName,
        customerPhone: createdPkgBooking.customerPhone,
        customerType: createdPkgBooking.customerType,
        tripDate: formatDateDDMMYYYY(createdPkgBooking.departureDate),
        tripTime: createdPkgBooking.departureTime,
        pickupLocation: createdPkgBooking.transportInfo,
        guestsSummary: `${createdPkgBooking.adultsCount} بالغ · ${createdPkgBooking.childrenCount} طفل · ${createdPkgBooking.infantsCount} رضيع`,
        statusLabel:
          pkgPaymentMethod === 'online_card'
            ? 'مدفوع بالكامل (حجز باقة)'
            : pkgPaymentMethod === 'deposit'
              ? `عربون ${DEFAULT_DEPOSIT_PERCENT}% — قيد المراجعة`
              : 'دفع عند التحرك — قيد المراجعة',
        basePriceEGP: effectiveCurrency === 'EGP' ? subVal : 0,
        basePriceEUR: effectiveCurrency === 'EUR' ? subVal : 0,
        serviceFeeEGP: effectiveCurrency === 'EGP' ? feeVal : 0,
        serviceFeeEUR: effectiveCurrency === 'EUR' ? feeVal : 0,
        taxEGP: effectiveCurrency === 'EGP' ? taxVal : 0,
        taxEUR: effectiveCurrency === 'EUR' ? taxVal : 0,
        totalEGP: createdPkgBooking.totalPriceEGP,
        totalEUR: createdPkgBooking.totalPriceEUR,
        depositAmountEGP: createdPkgBooking.depositAmountEGP,
        depositAmountEUR: createdPkgBooking.depositAmountEUR,
        remainingAmountEGP: createdPkgBooking.remainingAmountEGP,
        remainingAmountEUR: createdPkgBooking.remainingAmountEUR,
        paymentMethodLabel:
          pkgPaymentMethod === 'online_card'
            ? 'بطاقة بنكية'
            : pkgPaymentMethod === 'deposit'
              ? `عربون ${DEFAULT_DEPOSIT_PERCENT}%`
              : 'نقداً عند التحرك'
      });
    } catch {
      setPkgError(
        pickLang(
          'تعذر الاتصال بالخادم لتأكيد حجز الباقة.',
          'Network error while booking package.',
          'Netzwerkfehler bei der Buchung.',
          'Ошибка сети при бронировании.'
        )
      );
    } finally {
      setPkgSubmitting(false);
    }
  };

  const selectedMediaList = useMemo(() => {
    if (!selectedItem) return [];
    return selectedItem.media || [];
  }, [selectedItem]);

  const activeMedia = selectedMediaList[activeMediaIndex] || selectedMediaList[0];

  const handleCopyAndUsePromo = (code: string) => {
    setPreferredPromoCode(code);
    setCopiedPromoCode(code);
    try {
      void navigator.clipboard?.writeText(code);
    } catch {
      // ignore clipboard restrictions
    }
    setTimeout(() => setCopiedPromoCode(null), 2500);
  };

  const resolveDriverVehicleForBooking = (bookingId: string, customerNameVal?: string) => {
    const mission = driverMissions.find((m) => m.bookingId === bookingId);
    if (!mission && !customerNameVal) return null;
    const assignedName = mission?.assignedDriverName;
    const vehicle = assignedName
      ? logisticsVehicles.find((v) => v.driverName === assignedName)
      : undefined;
    if (!mission && !vehicle) return null;
    return {
      mission,
      vehicle
    };
  };

  const renderPaidRefundLabel = (
    refundStatus?: string,
    refundEGP?: number,
    refundEUR?: number,
    customerType?: 'egyptian' | 'foreigner'
  ) => {
    if (!refundStatus || refundStatus === 'none') return null;
    const amt =
      customerType === 'foreigner'
        ? `€ ${(refundEUR || 0).toFixed(2)}`
        : `${(refundEGP || 0).toLocaleString()} ج.م`;
    return (
      <span className="text-[11px] text-emerald-300 font-semibold">
        {refundStatus === 'full_refund_pending'
          ? pickLang(
              `استرداد كامل قيد المعالجة (${amt})`,
              `Full refund pending (${amt})`,
              `Vollständige Erstattung ausstehend (${amt})`,
              `Полный возврат в обработке (${amt})`
            )
          : refundStatus === 'partial_refund_pending'
            ? pickLang(
                `استرداد جزئي قيد المعالجة (${amt})`,
                `Partial refund pending (${amt})`,
                `Teilerstattung ausstehend (${amt})`,
                `Частичный возврат в обработке (${amt})`
              )
            : pickLang(
                `تم الاسترداد (${amt})`,
                `Refunded (${amt})`,
                `Erstattet (${amt})`,
                `Возвращено (${amt})`
              )}
      </span>
    );
  };

  const renderCompactCatalogCard = (item: Activity & { _kind: 'activity' | 'trip' }) => {
    const cover =
      item.media?.find((m) => m.isCover && m.type === 'image') ||
      item.media?.find((m) => m.type === 'image');
    const tier =
      pricingAudience === 'egyptian' ? item.pricing.egyptianB2C : item.pricing.foreignerB2C;
    const adultPrice = effectiveCurrency === 'EGP' ? tier.adultEGP : tier.adultEUR;
    const privatePrice =
      effectiveCurrency === 'EGP' ? tier.privateTotalEGP : tier.privateTotalEUR;
    const isPrivateOnlyCard = adultPrice <= 0 && (privatePrice || 0) > 0;
    const rawPrice = isPrivateOnlyCard ? Number(privatePrice || 0) : adultPrice;

    const todayDiscount = findActiveSeasonalDiscount(
      item.seasonalDiscounts,
      getTodayIso(),
      pricingAudience
    );
    const discountedPrice = applySeasonalDiscountAmount(
      rawPrice,
      todayDiscount,
      effectiveCurrency
    );
    const finalCalc = calculateCustomerFeeAndTax(
      discountedPrice,
      platformPricingSettings,
      effectiveCurrency
    );
    const rawFinalCalc = calculateCustomerFeeAndTax(
      rawPrice,
      platformPricingSettings,
      effectiveCurrency
    );
    const stats = ratingStatsByTarget.get(item.id);
    const { row: trRow, enRow: trEnRow } = getTranslationRowsForItem(item);
    const displayName = getLocalizedField(item, lang, 'name', trRow, trEnRow) || item.name;
    const localizedSummary = item.summary?.trim()
      ? getLocalizedField(item, lang, 'summary', trRow, trEnRow)
      : '';
    const localizedDesc = getLocalizedField(item, lang, 'description', trRow, trEnRow);
    const fullDescription = localizedDesc || item.description || '';
    const cleanLocalizedSummary =
      lang !== 'ar' && hasArabicChars(localizedSummary) ? '' : localizedSummary;
    const shortDescription =
      cleanLocalizedSummary ||
      item.summary?.trim() ||
      (fullDescription.length > 140
        ? `${fullDescription.slice(0, 140).trim()}...`
        : fullDescription);
    const localizedLoc = getLocalizedLocation(item, lang, trRow, trEnRow);
    const categoryTrail = (item.categoryPath || [])
      .map((seg) => resolveLocalizedCategoryLabel(seg))
      .filter(Boolean);
    const mediaList = item.media || [];
    const cardMediaIdx = Math.min(cardMediaIdxById[item.id] || 0, Math.max(0, mediaList.length - 1));
    const activeCardMedia = mediaList[cardMediaIdx] || cover;
    const activeCardThumb =
      activeCardMedia?.type === 'video'
        ? extractYouTubeThumbnailUrl(activeCardMedia.youtubeUrl || activeCardMedia.url)
        : activeCardMedia?.url;
    const activeCardBroken = Boolean(
      activeCardMedia?.id
        ? brokenImageIds[`${item.id}-${activeCardMedia.id}`]
        : brokenImageIds[item.id]
    );
    const rawCat = item.categoryPath?.[item.categoryPath.length - 1] || item.categoryPath?.[0];
    const catLabel = rawCat ? resolveLocalizedCategoryLabel(rawCat) : t('Experience', 'تجربة سياحية');
    const isFav = favoriteIds.includes(item.id);
    const durationDisplay = formatDurationText(item.duration);
    const discountBadgeLabel = todayDiscount
      ? todayDiscount.discountType === 'percentage'
        ? `${t('SAVE', 'خصم')} ${
            effectiveCurrency === 'EGP' ? todayDiscount.valueEGP : todayDiscount.valueEUR
          }%`
        : `${t('SAVE', 'وفر')} ${
            effectiveCurrency === 'EGP'
              ? `${todayDiscount.valueEGP} ج.م`
              : `€${todayDiscount.valueEUR}`
          }`
      : null;

    return (
      <div
        key={`${item._kind}-${item.id}`}
        role="button"
        tabIndex={0}
        onClick={() => openFocusedActivity(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFocusedActivity(item);
          }
        }}
        className="group h-full bg-slate-900 border border-slate-800 hover:border-cyan-500/60 rounded-2xl overflow-hidden flex flex-col justify-between transition-all hover:-translate-y-0.5 cursor-pointer text-start shadow-sm hover:shadow-lg"
      >
        <div>
          <div className="bg-slate-950 border-b border-slate-800/80">
            <div className="aspect-[16/10] bg-slate-950 relative overflow-hidden zanoza-media-overlay">
              {activeCardThumb && !activeCardBroken ? (
                <div className="w-full h-full relative">
                  <img
                    src={activeCardThumb}
                    alt={activeCardMedia?.title || displayName}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenImageIds((prev) => ({
                        ...prev,
                        [activeCardMedia?.id ? `${item.id}-${activeCardMedia.id}` : item.id]: true
                      }))
                    }
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {activeCardMedia?.type === 'video' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/35 pointer-events-none">
                      <span className="w-10 h-10 rounded-full bg-slate-950/80 border border-white/25 flex items-center justify-center text-white shadow-lg">
                        <Play className="w-4 h-4 fill-current" />
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950/50 flex flex-col items-center justify-center gap-2 text-slate-400">
                  {item._kind === 'trip' ? (
                    <Ship className="w-8 h-8 text-cyan-400/80" />
                  ) : (
                    <Compass className="w-8 h-8 text-cyan-400/80" />
                  )}
                  <span className="text-[11px] font-medium text-slate-200">{catLabel}</span>
                </div>
              )}

              {/* Subtle bottom gradient for clean badge & indicator legibility */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />

              {discountBadgeLabel && (
                <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-lg bg-emerald-600/95 text-white text-[10px] font-bold font-mono tabular-nums shadow pointer-events-none">
                  {discountBadgeLabel}
                </span>
              )}

              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(item.id);
                  }}
                  aria-label={t('Save to favorites', 'حفظ في المفضلة')}
                  className={`absolute top-2.5 left-2.5 z-10 p-1.5 rounded-full backdrop-blur-sm border transition-colors ${
                    isFav
                      ? 'bg-rose-600/90 border-rose-400 text-white'
                      : 'bg-slate-950/80 border-white/20 text-slate-100 hover:text-rose-400'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                </button>
              )}

              {mediaList.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCardMediaIdxById((prev) => ({
                        ...prev,
                        [item.id]: (cardMediaIdx - 1 + mediaList.length) % mediaList.length
                      }));
                    }}
                    aria-label={t('Previous photo', 'الصورة السابقة')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-slate-950/80 hover:bg-cyan-600 text-white border border-white/20 flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-all cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCardMediaIdxById((prev) => ({
                        ...prev,
                        [item.id]: (cardMediaIdx + 1) % mediaList.length
                      }));
                    }}
                    aria-label={t('Next photo', 'الصورة التالية')}
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-slate-950/80 hover:bg-cyan-600 text-white border border-white/20 flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>

                  <div className="absolute inset-x-2.5 bottom-2 z-10 flex items-center justify-between gap-2 pointer-events-none">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/80 border border-white/15 text-[10px] font-mono font-bold text-white backdrop-blur-sm">
                      <Camera className="w-3 h-3 text-cyan-300" />
                      <span>
                        {cardMediaIdx + 1}/{mediaList.length}
                      </span>
                    </span>
                    <div className="flex items-center gap-1 pointer-events-auto">
                      {mediaList.slice(0, 5).map((m, dotIdx) => (
                        <button
                          key={`dot-${item.id}-${m.id}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCardMediaIdxById((prev) => ({ ...prev, [item.id]: dotIdx }));
                          }}
                          aria-label={`${t('Photo', 'صورة')} ${dotIdx + 1}`}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            dotIdx === Math.min(cardMediaIdx, 4)
                              ? 'w-4 bg-white'
                              : 'w-1.5 bg-white/50 hover:bg-white/80'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {mediaList.length > 1 && (
              <div className="p-2 grid grid-cols-4 gap-1.5 bg-slate-950/90 border-t border-slate-800/70">
                {mediaList.slice(0, 4).map((m, thumbIdx) => {
                  const ytThumb =
                    m.type === 'video'
                      ? extractYouTubeThumbnailUrl(m.youtubeUrl || m.url)
                      : null;
                  const isActiveThumb = thumbIdx === cardMediaIdx;
                  const extraCount = thumbIdx === 3 && mediaList.length > 4 ? mediaList.length - 4 : 0;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCardMediaIdxById((prev) => ({ ...prev, [item.id]: thumbIdx }));
                      }}
                      className={`aspect-[16/10] rounded-lg overflow-hidden border relative transition-all bg-slate-900 cursor-pointer ${
                        isActiveThumb
                          ? 'border-cyan-400 ring-1 ring-cyan-400/70 opacity-100'
                          : 'border-slate-800 opacity-75 hover:opacity-100'
                      }`}
                      title={m.title || displayName}
                    >
                      {m.type === 'image' && m.url ? (
                        <img
                          src={m.url}
                          alt={m.title || displayName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : ytThumb ? (
                        <div className="w-full h-full relative">
                          <img
                            src={ytThumb}
                            alt={m.title || displayName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/40">
                            <Play className="w-3 h-3 text-white fill-current" />
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-rose-400">
                          <Video className="w-3.5 h-3.5" />
                        </div>
                      )}
                      {extraCount > 0 && (
                        <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center text-[11px] font-mono font-bold text-white">
                          +{extraCount}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-4 space-y-2.5">
            <div>
              <h3 className="text-base font-bold text-white leading-snug line-clamp-2">
                {displayName}
              </h3>
              <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mt-1">
                {shortDescription}
              </p>
            </div>

            {categoryTrail.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                {categoryTrail.map((catSeg, idx) => (
                  <span
                    key={`cmp-cat-${item.id}-${idx}`}
                    className="px-2 py-0.5 rounded-md bg-cyan-950/40 border border-cyan-800/50 text-[10px] font-medium text-cyan-300"
                  >
                    {catSeg}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px] text-slate-400 flex-wrap">
              <span>{localizedLoc.city || item.location?.city}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{durationDisplay}</span>
              {stats && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300 font-mono tabular-nums">
                    ★ {stats.avg} ({stats.count})
                  </span>
                </>
              )}
              {isPlatformScope && (item.owner?.companyName || item.owner?.name) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-cyan-300/90 font-semibold truncate max-w-[160px]">
                    <Building2 className="w-3 h-3 shrink-0" />
                    <span className="truncate">{item.owner?.companyName || item.owner?.name}</span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="px-4 pb-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <div>
            <span className="block text-[10px] font-semibold text-slate-400">
              {isPrivateOnlyCard
                ? t('Private Group · Base', 'المجموعة الخاصة · الأساسي')
                : t('Adult Price · Base', 'سعر الفرد · الأساسي')}
            </span>
            <div className="flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-base font-bold text-emerald-300">
                {effectiveCurrency === 'EGP'
                  ? `${finalCalc.total.toLocaleString()} ج.م`
                  : `€ ${finalCalc.total.toLocaleString()}`}
              </span>
              {todayDiscount && rawFinalCalc.total > finalCalc.total && (
                <span className="text-xs text-slate-500 line-through">
                  {effectiveCurrency === 'EGP'
                    ? `${rawFinalCalc.total.toLocaleString()}`
                    : `€${rawFinalCalc.total.toLocaleString()}`}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isCustomerAccount &&
              isPlatformScope &&
              currentUser &&
              onUpsertSubscriberResaleMarkup &&
              (() => {
                const resaleMeta = item as {
                  _sourceActivityId?: string;
                  _resaleSubscriberId?: string;
                };
                if (
                  resaleMeta._resaleSubscriberId &&
                  resaleMeta._resaleSubscriberId !== currentUser.id
                ) {
                  return null;
                }
                const sourceIdForResale = resaleMeta._sourceActivityId || item.id;
                const subEntry =
                  subscriberResaleMarkups[makeResaleEntryId(currentUser.id, sourceIdForResale)];
                const isResaleActive = Boolean(subEntry?.enabled);
                return (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const rawActivity = activities.find((a) => a.id === sourceIdForResale);
                      const rawTrip = trips.find((t) => t.id === sourceIdForResale);
                      const targetSource: Activity & { _kind: 'activity' | 'trip' } = rawActivity
                        ? { ...rawActivity, _kind: 'activity' as const }
                        : rawTrip
                          ? { ...rawTrip, _kind: 'trip' as const }
                          : item;
                      setProfitModalTarget(targetSource);
                    }}
                    className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border transition-colors whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                      isResaleActive
                        ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-600/30'
                        : 'bg-slate-950 border-slate-700 text-cyan-300 hover:border-cyan-500/60'
                    }`}
                    title="تحديد هذا النشاط وإضافة ربحك وتخصيص صوره وبياناته وقنوات عرضه"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{isResaleActive ? 'مخصص بربحي ✓' : '+ ربحي وتخصيص'}</span>
                  </button>
                );
              })()}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openFocusedActivity(item);
              }}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <span>{t('More', 'المزيد')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderBasicBookingFields = (
    bookingItem: Activity & { _kind: 'activity' | 'trip' },
    compact = false
  ) => {
    const bookingTrRows = getTranslationRowsForItem(bookingItem);
    return (
      <div className={compact ? 'space-y-3' : 'space-y-4'}>
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-white">
            {t('Reserve Your Spot', 'احجز مقعدك الآن')}
          </h4>
          <span className="text-[11px] text-emerald-400 font-mono tabular-nums">
            {(() => {
              const hdrSched =
                (selectedScheduleKey
                  ? bookingItem.bookingAvailabilitySlots?.find(
                      (av) => getBookingAvailabilityEntryKey(av) === selectedScheduleKey
                    )
                  : undefined) ||
                findMatchingAvailabilitySlot(bookingItem.bookingAvailabilitySlots, tripDate);
              const formattedDate = hdrSched
                ? formatAvailabilitySlotDisplay(hdrSched, lang)
                : formatDateDDMMYYYY(tripDate);
              return pickLang(
                `متاح (${formattedDate}): ${slotAvailability.remainingSeats} مقعد`,
                `Available (${formattedDate}): ${slotAvailability.remainingSeats} seats`,
                `Verfügbar (${formattedDate}): ${slotAvailability.remainingSeats} Plätze`,
                `Доступно (${formattedDate}): ${slotAvailability.remainingSeats} мест`
              );
            })()}
          </span>
        </div>

        {/* Inline quick nationality setter if customer hasn't configured nationality yet */}
        {isCustomerAccount && !isNationalityConfigured && onCompleteCustomerProfile && (
          <div className="bg-cyan-950/30 border border-cyan-500/40 rounded-lg p-3 space-y-2 text-xs">
            <div className="font-bold text-cyan-200 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>
                {t(
                  'Set nationality once to apply pricing:',
                  'حدد جنسيتك لتطبيق السعر المناسب فوراً:'
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={onboardNationality}
                onChange={(e) => setOnboardNationality(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
              >
                {CUSTOMER_NATIONALITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {getCustomerNationalityOptionLabel(opt.value, lang)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const resolvedModalNat =
                    onboardNationality === 'أخرى'
                      ? onboardCustomNationality.trim() || 'أجنبي'
                      : onboardNationality;
                  onCompleteCustomerProfile({
                    name: customerName || currentUser?.name || 'عميل SanoSa',
                    phone: customerPhone || currentUser?.phone || '+201000000000',
                    nationality: resolvedModalNat,
                    preferredLanguage: isEgyptianNationality(resolvedModalNat)
                      ? 'ar'
                      : onboardPreferredLanguage === 'ar'
                        ? 'en'
                        : onboardPreferredLanguage,
                    customerScope: onboardScope,
                    registrationSource:
                      onboardScope === 'company' ? 'company_page' : 'platform_signup'
                  });
                }}
                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold whitespace-nowrap"
              >
                {t('Apply', 'اعتماد')}
              </button>
            </div>
          </div>
        )}

        {slotAvailability.operatingDayWarning && (
          <div className="bg-amber-500/10 border border-amber-500/40 rounded-lg p-2.5 text-xs text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{slotAvailability.operatingDayWarning}</span>
          </div>
        )}

        {slotAvailability.maintenanceWarning && (
          <div className="bg-amber-500/10 border border-amber-500/40 rounded-lg p-2.5 text-xs text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{slotAvailability.maintenanceWarning}</span>
          </div>
        )}

        {slotAvailability.equipmentConflictWarning && (
          <div className="bg-amber-500/10 border border-amber-500/40 rounded-lg p-2.5 text-xs text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{slotAvailability.equipmentConflictWarning}</span>
          </div>
        )}

        {bookingError && (
          <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5 text-xs text-rose-300">
            {bookingError}
          </div>
        )}

        {/* نوع الحجز: حجز بالفرد أو حجز رحلة خاصة */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold text-slate-400">
            {t('Booking Mode', 'نوع الحجز')}
          </label>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-lg text-xs">
            <button
              type="button"
              disabled={!hasPerPersonMode}
              onClick={() => {
                if (!hasPerPersonMode) return;
                setBookingError(null);
                setBookingMode('per_person');
                const minAd = Math.max(1, bookingItem.minPax || 1);
                setAdults((prev) =>
                  Math.min(Math.max(minAd, prev), Math.max(minAd, slotAvailability.remainingSeats))
                );
              }}
              className={`py-2 px-2 rounded-md font-bold transition-colors ${
                !hasPerPersonMode
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : bookingMode === 'per_person'
                    ? 'bg-cyan-600 text-white shadow cursor-pointer'
                    : 'text-slate-300 hover:text-white cursor-pointer'
              }`}
            >
              {t('Per Person', 'حجز بالفرد')}
            </button>
            <button
              type="button"
              disabled={!hasPrivateMode}
              onClick={() => {
                if (!hasPrivateMode) return;
                setBookingError(null);
                setBookingMode('private_group');
                const privMax = resolvePrivateMaxPax(
                  bookingItem,
                  pricingAudience,
                  slotAvailability.maxCapacity
                );
                setAdults((prev) => Math.min(privMax, Math.max(1, prev)));
                setChildrenCount(0);
                setInfantsCount(0);
              }}
              className={`py-2 px-2 rounded-md font-bold transition-colors ${
                !hasPrivateMode
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : bookingMode === 'private_group'
                    ? 'bg-amber-600 text-white shadow cursor-pointer'
                    : 'text-slate-300 hover:text-white cursor-pointer'
              }`}
            >
              {t('Private Trip', 'حجز رحلة خاصة')}
            </button>
          </div>
          {!hasPrivateMode && (
            <p className="text-[10px] text-slate-400">
              {t(
                'Private trip option unlocks when private charter pricing is set by the activity owner.',
                'خيار الرحلة الخاصة غير مفعل لهذا النشاط من قِبل صاحب النشاط.'
              )}
            </p>
          )}
        </div>

        {(() => {
          const configuredScheds = bookingItem.bookingAvailabilitySlots || [];
          const hasConfiguredScheds = configuredScheds.length > 0;
          const matchingSched =
            (selectedScheduleKey
              ? configuredScheds.find(
                  (av) => getBookingAvailabilityEntryKey(av) === selectedScheduleKey
                )
              : undefined) || findMatchingAvailabilitySlot(configuredScheds, tripDate);
          const hideHoursForModal = matchingSched?.showTimeToClient === false;
          const selectableDates = hasConfiguredScheds
            ? []
            : getUpcomingSelectableDatesForItem(bookingItem);
          const availableHoursForSched =
            matchingSched && matchingSched.timeSlots.length > 0
              ? matchingSched.timeSlots
              : null;

          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  {t(
                    'Select Available Date (dd-mm-yyyy)',
                    'اختر الموعد / التاريخ (dd-mm-yyyy)'
                  )}
                </label>
                <div className="relative">
                  <Calendar
                    className={`w-3.5 h-3.5 text-slate-500 absolute ${
                      isRtl ? 'right-2.5' : 'left-2.5'
                    } top-2.5 pointer-events-none`}
                  />
                  {hasConfiguredScheds ? (
                    <select
                      value={
                        matchingSched
                          ? getBookingAvailabilityEntryKey(matchingSched)
                          : getBookingAvailabilityEntryKey(configuredScheds[0])
                      }
                      onChange={(e) => {
                        const nextKey = e.target.value;
                        setSelectedScheduleKey(nextKey);
                        const nextSched = configuredScheds.find(
                          (av) => getBookingAvailabilityEntryKey(av) === nextKey
                        );
                        if (nextSched) {
                          setTripDate(nextSched.date);
                          if (nextSched.showTimeToClient === false) {
                            setSelectedSlot('طوال اليوم');
                          } else if (nextSched.timeSlots.length > 0) {
                            setSelectedSlot(nextSched.timeSlots[0]);
                          }
                        }
                      }}
                      className={`w-full bg-slate-900 border border-slate-700 rounded-lg ${
                        isRtl ? 'pr-8 pl-2' : 'pl-8 pr-2'
                      } py-1.5 text-xs text-white font-mono`}
                    >
                      {configuredScheds.map((av) => {
                        const k = getBookingAvailabilityEntryKey(av);
                        return (
                          <option key={k} value={k}>
                            {formatAvailabilitySlotDisplay(av, lang)}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <select
                      value={selectableDates.includes(tripDate) ? tripDate : selectableDates[0]}
                      onChange={(e) => setTripDate(e.target.value)}
                      className={`w-full bg-slate-900 border border-slate-700 rounded-lg ${
                        isRtl ? 'pr-8 pl-2' : 'pl-8 pr-2'
                      } py-1.5 text-xs text-white font-mono`}
                    >
                      {selectableDates.map((iso) => (
                        <option key={iso} value={iso}>
                          {formatDateDDMMYYYY(iso)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <p className="mt-1 text-[10px] text-cyan-300/90 font-mono">
                  {matchingSched && matchingSched.endDate && matchingSched.endDate !== matchingSched.date
                    ? pickLang(
                        `فترة متاحة: من ${formatDateDDMMYYYY(matchingSched.date)} إلى ${formatDateDDMMYYYY(matchingSched.endDate)}`,
                        `Range: ${formatDateDDMMYYYY(matchingSched.date)} to ${formatDateDDMMYYYY(matchingSched.endDate)}`,
                        `Zeitraum: ${formatDateDDMMYYYY(matchingSched.date)} bis ${formatDateDDMMYYYY(matchingSched.endDate)}`,
                        `Период: с ${formatDateDDMMYYYY(matchingSched.date)} по ${formatDateDDMMYYYY(matchingSched.endDate)}`
                      )
                    : pickLang(
                        `يوم محدد: ${formatDateDDMMYYYY(matchingSched?.date || tripDate)}`,
                        `Specific date: ${formatDateDDMMYYYY(matchingSched?.date || tripDate)}`,
                        `Datum: ${formatDateDDMMYYYY(matchingSched?.date || tripDate)}`,
                        `Дата: ${formatDateDDMMYYYY(matchingSched?.date || tripDate)}`
                      )}
                </p>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  {t('Available Time (if applicable)', 'الساعة المتاحة (إن وُجدت)')}
                </label>
                {hideHoursForModal ? (
                  <div className="w-full bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-cyan-300 font-semibold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      {t('By Date (No hourly slot)', 'حجز بالموعد (بدون تحديد ساعة)')}
                    </span>
                  </div>
                ) : (
                  <div className="relative">
                    <Clock
                      className={`w-3.5 h-3.5 text-slate-500 absolute ${
                        isRtl ? 'right-2.5' : 'left-2.5'
                      } top-2.5 pointer-events-none`}
                    />
                    <select
                      value={selectedSlot}
                      onChange={(e) => setSelectedSlot(e.target.value)}
                      className={`w-full bg-slate-900 border border-slate-700 rounded-lg ${
                        isRtl ? 'pr-8 pl-2' : 'pl-8 pr-2'
                      } py-1.5 text-xs text-white`}
                    >
                      {availableHoursForSched
                        ? availableHoursForSched.map((hr) => (
                            <option key={hr} value={hr}>
                              {hr}
                            </option>
                          ))
                        : (bookingItem.slots?.length
                            ? bookingItem.slots
                            : [
                                {
                                  id: 's1',
                                  timeLabel: '09:00 ص',
                                  availableCount: 10,
                                  maxCapacity: 10,
                                  bookedCount: 0,
                                  operatingDays: []
                                }
                              ]
                          ).map((s) => {
                            const sStats = computeRemainingSeatsForItem(
                              bookingItem,
                              tripDate,
                              s,
                              s.timeLabel
                            );
                            return (
                              <option key={s.id} value={s.timeLabel}>
                                {s.timeLabel} ·{' '}
                                {sStats.blocked
                                  ? t('Maintenance', 'صيانة')
                                  : !sStats.opOk
                                    ? t('Closed day', 'غير متاح بهذا اليوم')
                                    : `${sStats.remaining} ${t('left', 'متاح')}`}
                              </option>
                            );
                          })}
                    </select>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Automatic Locked Pricing Tier by Registered Nationality */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-slate-300">
            <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>
              {t('Auto Pricing', 'التسعير التلقائي')} (
              {isCustomerAccount
                ? getNationalityDisplayLabel(registeredNationality || 'مصر', lang)
                : t('Preview', 'وضع المعاينة')}
              ):
            </span>
          </div>
          <span className="font-bold text-emerald-300">
            {pricingAudience === 'egyptian'
              ? t('Egyptian Rate (EGP)', 'السعر المصري فقط (EGP)')
              : t('Foreigner Rate (€ EUR)', 'السعر الأجنبي فقط (€ EUR)')}
          </span>
        </div>

        {/* Clickable scheduled dates & periods formatted as dd-mm-yyyy */}
        {bookingItem.bookingAvailabilitySlots && bookingItem.bookingAvailabilitySlots.length > 0 && (
          <div className="bg-cyan-950/30 border border-cyan-800/40 rounded-lg px-3 py-2 text-[11px] text-cyan-200 space-y-1">
            <div className="font-semibold">
              {t(
                'Available Scheduled Dates (Click to pick):',
                'المواعيد المتاحة المحددة (اضغط للاختيار):'
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {bookingItem.bookingAvailabilitySlots.map((av) => {
                const k = getBookingAvailabilityEntryKey(av);
                const showHours = av.showTimeToClient !== false && av.timeSlots.length > 0;
                const isPicked = selectedScheduleKey
                  ? selectedScheduleKey === k
                  : tripDate === av.date;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setSelectedScheduleKey(k);
                      setTripDate(av.date);
                      if (av.showTimeToClient === false) {
                        setSelectedSlot('طوال اليوم');
                      } else if (av.timeSlots.length > 0) {
                        setSelectedSlot(av.timeSlots[0]);
                      }
                    }}
                    className={`px-2 py-1 rounded border font-mono text-[10px] transition-colors cursor-pointer ${
                      isPicked
                        ? 'bg-cyan-600 text-white border-cyan-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-cyan-500'
                    }`}
                  >
                    {showHours
                      ? `${formatAvailabilitySlotDisplay(av, lang)} (${av.timeSlots.join('، ')})`
                      : formatAvailabilitySlotDisplay(av, lang)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* عند اختيار بالفرد: عداد الفرد والطفل والرضيع · عند اختيار رحلة خاصة: سعر الرحلة والحد الأقصى غير قابلين للكتابة + عدد الأشخاص المحدود بالحد الأقصى */}
        {bookingMode === 'private_group' ? (
          (() => {
            const ownerPrivateMaxPax = resolvePrivateMaxPax(
              bookingItem,
              pricingAudience,
              slotAvailability.maxCapacity
            );
            const activePrivTotal =
              effectiveCurrency === 'EGP'
                ? `${checkoutPricing.discountedBase.toLocaleString()} ج.م`
                : `€ ${checkoutPricing.discountedBase.toFixed(2)}`;
            const safePrivateGuests = Math.min(ownerPrivateMaxPax, Math.max(1, adults));

            return (
              <div className="bg-amber-950/20 border border-amber-500/35 rounded-xl p-3 space-y-2.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="flex items-center gap-1 text-[10px] text-amber-200/90 mb-1 font-semibold">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>{t('Private Trip Price (Fixed)', 'سعر الرحلة الخاصة (غير قابل للتعديل)')}</span>
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={activePrivTotal}
                      className="w-full bg-slate-950/90 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-emerald-300 cursor-not-allowed select-none"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1 text-[10px] text-amber-200/90 mb-1 font-semibold">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>
                        {t(
                          'Owner Max Capacity (Read-only)',
                          'الحد الأقصى لعدد الأشخاص (من صاحب النشاط)'
                        )}
                      </span>
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={pickLang(
                        `حتى ${ownerPrivateMaxPax} أفراد (غير قابل للتعديل)`,
                        `Up to ${ownerPrivateMaxPax} guests (Read-only)`,
                        `Bis zu ${ownerPrivateMaxPax} Pers. (Fest)`,
                        `До ${ownerPrivateMaxPax} чел. (Фикс.)`
                      )}
                      className="w-full bg-slate-950/90 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-amber-300 cursor-not-allowed select-none"
                    />
                  </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-bold text-white">
                      {t('Number of Guests in Your Private Trip', 'عدد الأشخاص المشاركين في الرحلة الخاصة')}
                    </label>
                    <span className="text-[10px] font-mono text-amber-300 font-semibold">
                      {pickLang(
                        `الحد الأقصى: ${ownerPrivateMaxPax}`,
                        `Max: ${ownerPrivateMaxPax}`,
                        `Max: ${ownerPrivateMaxPax}`,
                        `Макс: ${ownerPrivateMaxPax}`
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safePrivateGuests <= 1}
                      onClick={() => {
                        setAdults(Math.max(1, safePrivateGuests - 1));
                        setChildrenCount(0);
                        setInfantsCount(0);
                      }}
                      className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-200 disabled:opacity-35 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={ownerPrivateMaxPax}
                      value={safePrivateGuests}
                      onChange={(e) => {
                        const parsed = parseInt(e.target.value, 10);
                        const clamped = Number.isNaN(parsed)
                          ? 1
                          : Math.min(ownerPrivateMaxPax, Math.max(1, parsed));
                        setAdults(clamped);
                        setChildrenCount(0);
                        setInfantsCount(0);
                      }}
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-center text-xs font-mono font-bold text-white tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={safePrivateGuests >= ownerPrivateMaxPax}
                      onClick={() => {
                        setAdults(Math.min(ownerPrivateMaxPax, safePrivateGuests + 1));
                        setChildrenCount(0);
                        setInfantsCount(0);
                      }}
                      className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-200 disabled:opacity-35 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    {pickLang(
                      `أدخل عدد الأشخاص من 1 إلى ${ownerPrivateMaxPax} كحد أقصى حسب سعة الرحلة الخاصة المحددة من صاحب النشاط.`,
                      `Enter between 1 and ${ownerPrivateMaxPax} guests (maximum limit set by the activity owner).`,
                      `Geben Sie 1 bis ${ownerPrivateMaxPax} Gäste an (vom Anbieter festgelegtes Maximum).`,
                      `Укажите от 1 до ${ownerPrivateMaxPax} гостей (максимум от организатора).`
                    )}
                  </p>
                </div>
              </div>
            );
          })()
        ) : (
          (() => {
            const modalAges = resolveActivityAgeTiers(
              bookingItem,
              lang,
              bookingTrRows.row,
              bookingTrRows.enRow
            );
            return (
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    label: `${t('Adult (Base)', 'الفرد الأساسي')} (${modalAges.adultAge})`,
                    val: adults,
                    set: setAdults,
                    min: Math.max(1, bookingItem.minPax || 1),
                    canInc: totalPayingGuests < slotAvailability.remainingSeats
                  },
                  {
                    label: `${t('Child', 'الطفل')} (${modalAges.childAge})`,
                    val: childrenCount,
                    set: setChildrenCount,
                    min: 0,
                    canInc: totalPayingGuests < slotAvailability.remainingSeats
                  },
                  {
                    label: `${t('Infant', 'الرضيع')} (${modalAges.infantAge})`,
                    val: infantsCount,
                    set: setInfantsCount,
                    min: 0,
                    canInc: infantsCount < 4
                  }
                ].map((g) => (
                  <div
                    key={g.label}
                    className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-center"
                  >
                    <span className="block text-[10px] text-slate-300 mb-1 leading-tight">{g.label}</span>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => g.set(Math.max(g.min, g.val - 1))}
                        className="p-1 bg-slate-800 rounded text-slate-300 hover:text-white"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-mono font-bold text-white tabular-nums">
                        {g.val}
                      </span>
                      <button
                        type="button"
                        disabled={!g.canInc}
                        onClick={() => g.set(g.val + 1)}
                        className="p-1 bg-slate-800 rounded text-slate-300 hover:text-white disabled:opacity-35"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()
        )}
      </div>
    );
  };

  const renderCheckoutBookingFields = (bookingItem: Activity & { _kind: 'activity' | 'trip' }) => {
    const bookingTrRows = getTranslationRowsForItem(bookingItem);
    const bookingPaidAddons = getLocalizedPaidAddons(
      bookingItem.inclusions?.paidAddons,
      lang,
      bookingTrRows.row,
      bookingTrRows.enRow
    );

    return (
      <div className="space-y-4">
        {/* Paid Optional Add-ons */}
        {bookingPaidAddons.length > 0 && (
          <div className="space-y-2">
            <span className="block text-xs font-bold text-amber-300">
              {t('Optional Paid Add-ons', 'الباقات والإضافات الاختيارية المدفوعة')}
            </span>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {bookingPaidAddons.map((ad) => {
                const q = addonQuantities[ad.id] || 0;
                const unitPrice = effectiveCurrency === 'EGP' ? ad.priceEGP : ad.priceEUR;
                return (
                  <div
                    key={ad.id}
                    className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="text-white font-medium truncate">{ad.title}</div>
                      <div className="text-[10px] font-mono text-emerald-300 tabular-nums">
                        {effectiveCurrency === 'EGP'
                          ? `${unitPrice.toLocaleString()} ج.م`
                          : `€ ${unitPrice}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setAddonQuantities((prev) => ({
                            ...prev,
                            [ad.id]: Math.max(0, q - 1)
                          }))
                        }
                        className="p-1 bg-slate-800 rounded text-slate-300"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center font-mono text-white font-bold tabular-nums">
                        {q}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAddonQuantities((prev) => ({
                            ...prev,
                            [ad.id]: q + 1
                          }))
                        }
                        className="p-1 bg-slate-800 rounded text-slate-300"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Promo Code Input */}
        <div className="space-y-1.5 border-t border-slate-800 pt-3">
          <label className="block text-[11px] text-slate-400 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {t('Have a Promo Code?', 'هل لديك كود خصم؟ (مثل SANOSA10 أو REDSEA15)')}
            </span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={promoCodeInput}
              onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
              placeholder="SANOSA10"
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white font-mono uppercase"
            />
            <button
              type="button"
              disabled={validatingPromo}
              onClick={handleApplyPromoCode}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold whitespace-nowrap"
            >
              {validatingPromo ? '...' : t('Apply', 'تطبيق')}
            </button>
          </div>
          {promoFeedback && (
            <div
              className={`text-[11px] ${
                promoFeedback.type === 'success' ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {promoFeedback.text}
            </div>
          )}
        </div>

        {/* Delegate / Bazaar Referral Code Input */}
        <div className="space-y-1.5 border-t border-slate-800 pt-3">
          <label className="block text-[11px] text-slate-400 flex items-center gap-1.5">
            <Store className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {t('Delegate / Bazaar Referral Code (Optional)', 'كود مندوب / بازار سياحي (اختياري)')}
            </span>
          </label>
          <input
            type="text"
            value={referralCodeInput}
            onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
            placeholder="DEL-XXXXX / BAZ-XXXXX"
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white font-mono uppercase"
          />
          {matchedReferralPartner && (
            <div className="text-[11px] text-emerald-300">
              {t(
                `Attributed to partner: ${matchedReferralPartner.name}`,
                `✓ إحالة مسجلة باسم: ${matchedReferralPartner.name}`
              )}
            </div>
          )}
        </div>

        {/* Pickup */}
        <div className="space-y-2 border-t border-slate-800 pt-3">
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={requiresPickup}
              onChange={(e) => setRequiresPickup(e.target.checked)}
              className="rounded border-slate-700"
            />
            <Car className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              {t(
                'Include Hotel Pickup / Meeting Transfer',
                'أحتاج توصيل من الفندق / نقطة الالتقاء'
              )}
            </span>
          </label>
          {requiresPickup && (
            <input
              type="text"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              placeholder={t('Hotel name or exact address', 'اسم الفندق أو العنوان بالتفصيل')}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
            />
          )}
        </div>

        {/* Payment Method Selector + Card Form + Deposit Breakdown */}
        <div className="space-y-2 border-t border-slate-800 pt-3">
          <label className="block text-[11px] text-slate-400 flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-cyan-400" />
            <span>{t('Payment Method', 'اختر طريقة الدفع')}</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            {[
              { id: 'online_card' as const, label: t('Online Card', 'دفع بالبطاقة') },
              {
                id: 'cash_on_pickup' as const,
                label: t('Cash at Pickup', 'نقداً عند التحرك')
              },
              {
                id: 'deposit' as const,
                label: pickLang(
                  `عربون (${DEFAULT_DEPOSIT_PERCENT}%)`,
                  `Deposit (${DEFAULT_DEPOSIT_PERCENT}%)`,
                  `Anzahlung (${DEFAULT_DEPOSIT_PERCENT}%)`,
                  `Предоплата (${DEFAULT_DEPOSIT_PERCENT}%)`
                )
              }
            ].map((pm) => (
              <button
                key={pm.id}
                type="button"
                onClick={() => setPaymentMethod(pm.id)}
                className={`py-2 px-2 rounded-lg border font-semibold transition-colors ${
                  paymentMethod === pm.id
                    ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {pm.label}
              </button>
            ))}
          </div>

          {paymentMethod === 'online_card' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between text-[11px] text-emerald-300">
                <span className="flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>
                    {t(
                      'Encrypted checkout · card number never stored',
                      'دفع آمن — لا يتم حفظ رقم البطاقة أو رمز الأمان'
                    )}
                  </span>
                </span>
              </div>
              <input
                type="text"
                required
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                placeholder={t('Cardholder Name', 'اسم حامل البطاقة كما بالبطاقة')}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
              />
              <input
                type="text"
                inputMode="numeric"
                required
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                placeholder="4532 •••• •••• ••••"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                  placeholder="MM/YY"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={cardCvv}
                  onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="CVV"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                />
              </div>
            </div>
          )}

          {paymentMethod === 'deposit' && (
            <div className="bg-amber-950/30 border border-amber-700/40 rounded-lg px-3 py-2 text-[11px] text-amber-200 flex items-center justify-between gap-2">
              <span>
                {pickLang(
                  `عربون تأكيد الحجز الآن (${DEFAULT_DEPOSIT_PERCENT}%):`,
                  `${DEFAULT_DEPOSIT_PERCENT}% Deposit now:`,
                  `${DEFAULT_DEPOSIT_PERCENT}% Anzahlung jetzt:`,
                  `${DEFAULT_DEPOSIT_PERCENT}% предоплата сейчас:`
                )}
              </span>
              <span className="font-mono font-bold tabular-nums">
                {effectiveCurrency === 'EGP'
                  ? `${checkoutPricing.depositAmount.toLocaleString()} ج.م`
                  : `€ ${checkoutPricing.depositAmount.toFixed(2)}`}
              </span>
            </div>
          )}
        </div>

        {/* Customer Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 border-t border-slate-800 pt-3">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {t('Full Name *', 'الاسم الكامل *')}
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {t('Phone / WhatsApp *', 'رقم الهاتف / الواتساب *')}
            </label>
            <div className="relative">
              <Phone
                className={`w-3.5 h-3.5 text-slate-500 absolute ${
                  isRtl ? 'right-2.5' : 'left-2.5'
                } top-2 pointer-events-none`}
              />
              <input
                type="text"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+20 10..."
                className={`w-full bg-slate-900 border border-slate-700 rounded-lg ${
                  isRtl ? 'pr-8 pl-2' : 'pl-8 pr-2'
                } py-1.5 text-xs text-white font-mono`}
              />
            </div>
          </div>
        </div>

        {/* Final Breakdown & Submit */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-400">
            <span>
              {bookingMode === 'private_group'
                ? pickLang(
                    `سعر المجموعة الخاصة (${totalPayingGuests} أفراد):`,
                    `Private Charter (${totalPayingGuests} guests):`,
                    `Privater Charter (${totalPayingGuests} Personen):`,
                    `Индивидуальный чартер (${totalPayingGuests} чел.):`
                  )
                : pickLang(
                    `التذاكر (${adults + childrenCount + infantsCount} أفراد):`,
                    `Tickets (${adults + childrenCount + infantsCount} guests):`,
                    `Tickets (${adults + childrenCount + infantsCount} Personen):`,
                    `Билеты (${adults + childrenCount + infantsCount} чел.):`
                  )}
            </span>
            <span className="font-mono tabular-nums text-white">
              {effectiveCurrency === 'EGP'
                ? `${checkoutPricing.rawBase.toLocaleString()} ج.م`
                : `€ ${checkoutPricing.rawBase.toFixed(2)}`}
            </span>
          </div>
          {checkoutPricing.discountSaved > 0 && checkoutPricing.activeDiscount && (
            <div className="flex justify-between text-emerald-400">
              <span>
                {t('Offer', 'خصم')} ({checkoutPricing.activeDiscount.title}):
              </span>
              <span className="font-mono tabular-nums">
                -{' '}
                {effectiveCurrency === 'EGP'
                  ? `${checkoutPricing.discountSaved.toLocaleString()} ج.م`
                  : `€ ${checkoutPricing.discountSaved.toFixed(2)}`}
              </span>
            </div>
          )}
          {checkoutPricing.promoSaved > 0 && checkoutPricing.appliedPromo && (
            <div className="flex justify-between text-emerald-300">
              <span>
                {t('Promo Code', 'كود الخصم')} ({checkoutPricing.appliedPromo.code}):
              </span>
              <span className="font-mono tabular-nums">
                -{' '}
                {effectiveCurrency === 'EGP'
                  ? `${checkoutPricing.promoSaved.toLocaleString()} ج.م`
                  : `€ ${checkoutPricing.promoSaved.toFixed(2)}`}
              </span>
            </div>
          )}
          {checkoutPricing.addonsTotal > 0 && (
            <div className="flex justify-between text-slate-400">
              <span>{t('Selected Add-ons:', 'الإضافات المختارة:')}</span>
              <span className="font-mono tabular-nums text-amber-300">
                {effectiveCurrency === 'EGP'
                  ? `${checkoutPricing.addonsTotal.toLocaleString()} ج.م`
                  : `€ ${checkoutPricing.addonsTotal.toFixed(2)}`}
              </span>
            </div>
          )}
          {(checkoutPricing.fee > 0 || checkoutPricing.tax > 0) && (
            <div className="flex justify-between text-slate-400">
              <span>{t('Service Fees & Taxes:', 'رسوم الخدمة والضرائب:')}</span>
              <span className="font-mono tabular-nums text-slate-200">
                {effectiveCurrency === 'EGP'
                  ? `${(checkoutPricing.fee + checkoutPricing.tax).toLocaleString()} ج.م`
                  : `€ ${(checkoutPricing.fee + checkoutPricing.tax).toFixed(2)}`}
              </span>
            </div>
          )}
          <div className="flex justify-between font-bold text-sm pt-1.5 border-t border-slate-800">
            <span className="text-white">
              {t('Total All-Inclusive:', 'الإجمالي الشامل:')}
            </span>
            <span className="font-mono tabular-nums text-emerald-300">
              {effectiveCurrency === 'EGP'
                ? `${checkoutPricing.total.toLocaleString()} ج.م`
                : `€ ${checkoutPricing.total.toFixed(2)}`}
            </span>
          </div>
          {paymentMethod === 'deposit' && (
            <div className="flex justify-between text-[11px] text-amber-300 pt-1">
              <span>{t('Remaining due on trip day:', 'المتبقي عند تنفيذ الرحلة:')}</span>
              <span className="font-mono tabular-nums">
                {effectiveCurrency === 'EGP'
                  ? `${checkoutPricing.remainingAmount.toLocaleString()} ج.م`
                  : `€ ${checkoutPricing.remainingAmount.toFixed(2)}`}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderDirectBookingForm = (
    bookingItem: Activity & { _kind: 'activity' | 'trip' },
    formClassName = 'lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4 self-start'
  ) => (
    <form onSubmit={handleConfirmCustomerBooking} className={formClassName}>
      {renderBasicBookingFields(bookingItem)}
      <div className="border-t border-slate-800 pt-3">
        {renderCheckoutBookingFields(bookingItem)}
      </div>
      <button
        type="submit"
        disabled={
          submittingBooking ||
          slotAvailability.remainingSeats <= 0 ||
          Boolean(slotAvailability.maintenanceWarning) ||
          Boolean(slotAvailability.operatingDayWarning) ||
          Boolean(slotAvailability.equipmentConflictWarning)
        }
        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
      >
        <Users className="w-4 h-4" />
        <span>
          {submittingBooking
            ? t('Submitting...', 'جاري تسجيل الحجز...')
            : slotAvailability.remainingSeats <= 0
              ? t('Slot Unavailable', 'الموعد غير متاح أو مكتمل')
              : t('Confirm Booking & Issue Ticket', 'تأكيد الحجز وإصدار التذكرة')}
        </span>
      </button>
    </form>
  );

  const renderFullPageActivityView = (item: Activity & { _kind: 'activity' | 'trip' }) => {
    const tier =
      pricingAudience === 'egyptian' ? item.pricing.egyptianB2C : item.pricing.foreignerB2C;
    const adultPrice = effectiveCurrency === 'EGP' ? tier.adultEGP : tier.adultEUR;
    const privatePrice =
      effectiveCurrency === 'EGP' ? tier.privateTotalEGP : tier.privateTotalEUR;
    const isPrivateOnlyCard = adultPrice <= 0 && (privatePrice || 0) > 0;
    const rawPrice = isPrivateOnlyCard ? Number(privatePrice || 0) : adultPrice;
    const todayDiscount = findActiveSeasonalDiscount(
      item.seasonalDiscounts,
      getTodayIso(),
      pricingAudience
    );
    const discountedPrice = applySeasonalDiscountAmount(
      rawPrice,
      todayDiscount,
      effectiveCurrency
    );
    const finalCalc = calculateCustomerFeeAndTax(
      discountedPrice,
      platformPricingSettings,
      effectiveCurrency
    );
    const stats = ratingStatsByTarget.get(item.id);
    const { row: trRow, enRow: trEnRow } = getTranslationRowsForItem(item);
    const displayName = getLocalizedField(item, lang, 'name', trRow, trEnRow) || item.name;
    const localizedSummary = item.summary?.trim()
      ? getLocalizedField(item, lang, 'summary', trRow, trEnRow)
      : '';
    const localizedDesc = getLocalizedField(item, lang, 'description', trRow, trEnRow);
    const fullDescription = localizedDesc || item.description || '';
    const cleanLocalizedSummary =
      lang !== 'ar' && hasArabicChars(localizedSummary) ? '' : localizedSummary;
    const shortDescription =
      cleanLocalizedSummary ||
      item.summary?.trim() ||
      (fullDescription.length > 140
        ? `${fullDescription.slice(0, 140).trim()}...`
        : fullDescription);
    const resolvedAges = resolveActivityAgeTiers(item, lang, trRow, trEnRow);
    const checklist = buildActivityInclusionsChecklist(item, lang, trRow, trEnRow);
    const highlightsList = getLocalizedHighlights(item, lang, trRow, trEnRow)
      .map((h) => h.trim())
      .filter((h) => h.length > 0);
    const importantInfoList = getLocalizedListField(item, lang, 'importantInfo', trRow, trEnRow)
      .map((v) => v.trim())
      .filter((v) => v.length > 0);
    const whatToBringList = getLocalizedListField(item, lang, 'whatToBring', trRow, trEnRow)
      .map((v) => v.trim())
      .filter((v) => v.length > 0);
    const notAllowedList = getLocalizedListField(item, lang, 'notAllowed', trRow, trEnRow)
      .map((v) => v.trim())
      .filter((v) => v.length > 0);
    const knowBeforeGoList = getLocalizedListField(item, lang, 'knowBeforeYouGo', trRow, trEnRow)
      .map((v) => v.trim())
      .filter((v) => v.length > 0);
    const notSuitableForList = getLocalizedListField(item, lang, 'notSuitableFor', trRow, trEnRow)
      .map((v) => v.trim())
      .filter((v) => v.length > 0);
    const localizedLoc = getLocalizedLocation(item, lang, trRow, trEnRow);
    const itineraryStops = getLocalizedItinerary(
      item.location?.itinerary,
      lang,
      trRow,
      trEnRow
    );
    const categoryTrail = (item.categoryPath || [])
      .map((seg) => resolveLocalizedCategoryLabel(seg))
      .filter(Boolean);
    const itemEquipments =
      item.showEquipmentToClient === false
        ? []
        : equipments.filter((eq) => (item.equipmentIds || []).includes(eq.id));
    const activityAttributes: Array<{ label: string; value: string }> = [];
    if (item.tripNature && item.tripNature.trim()) {
      activityAttributes.push({
        label: t('Trip Nature', 'طبيعة النشاط'),
        value: item.tripNature.trim()
      });
    }
    (item.metaGroups || []).forEach((grp) => {
      (grp.fields || []).forEach((f) => {
        if (f.isPublicForClient === false) return;
        const rawVal = f.value;
        if (rawVal === undefined || rawVal === null || rawVal === '') return;
        let formatted = '';
        if (typeof rawVal === 'boolean') {
          formatted = rawVal ? t('Yes', 'نعم') : t('No', 'لا');
        } else if (Array.isArray(rawVal)) {
          formatted = rawVal.filter(Boolean).join('، ');
        } else {
          formatted = String(rawVal).trim();
        }
        if (!formatted) return;
        activityAttributes.push({ label: f.label, value: formatted });
      });
    });
    if (itemEquipments.length > 0) {
      activityAttributes.push({
        label: t('Equipped Gear', 'المعدات المخصصة'),
        value: itemEquipments.map((eq) => eq.name).join(' · ')
      });
    }
    const mediaList = item.media || [];
    const childUnitPrice = effectiveCurrency === 'EGP' ? tier.childEGP : tier.childEUR;
    const infantUnitPrice = effectiveCurrency === 'EGP' ? tier.infantEGP : tier.infantEUR;
    const childDisplayTotal =
      childUnitPrice > 0
        ? calculateCustomerFeeAndTax(
            applySeasonalDiscountAmount(childUnitPrice, todayDiscount, effectiveCurrency),
            platformPricingSettings,
            effectiveCurrency
          ).total
        : 0;
    const infantDisplayTotal =
      infantUnitPrice > 0
        ? calculateCustomerFeeAndTax(
            applySeasonalDiscountAmount(infantUnitPrice, todayDiscount, effectiveCurrency),
            platformPricingSettings,
            effectiveCurrency
          ).total
        : 0;
    const rawCat = item.categoryPath?.[item.categoryPath.length - 1] || item.categoryPath?.[0];
    const catLabel = rawCat ? resolveLocalizedCategoryLabel(rawCat) : t('Experience', 'تجربة سياحية');
    const isFav = favoriteIds.includes(item.id);
    const durationDisplay = formatDurationText(item.duration);
    const itemPolicy = getLocalizedCancellationPolicy(
      item.cancellationPolicy,
      lang,
      trRow,
      trEnRow
    );
    const pickupPointText = item.logistics?.pickupPoint?.trim() || '';
    const dropoffPointText = item.logistics?.dropoffPoint?.trim() || '';
    const itemReviews = reviews.filter((r) => r.targetId === item.id);
    const similarItems = getSimilarCatalogItems(item, 10);
    const rawDisplayCalc = calculateCustomerFeeAndTax(
      rawPrice,
      platformPricingSettings,
      effectiveCurrency
    );
    const privateTierCalc =
      !isPrivateOnlyCard && (privatePrice || 0) > 0
        ? calculateCustomerFeeAndTax(
            applySeasonalDiscountAmount(Number(privatePrice || 0), todayDiscount, effectiveCurrency),
            platformPricingSettings,
            effectiveCurrency
          )
        : null;

    const discountBadgeLabel = todayDiscount
      ? todayDiscount.discountType === 'percentage'
        ? `${t('SAVE', 'خصم')} ${
            effectiveCurrency === 'EGP' ? todayDiscount.valueEGP : todayDiscount.valueEUR
          }%`
        : `${t('SAVE', 'وفر')} ${
            effectiveCurrency === 'EGP'
              ? `${todayDiscount.valueEGP} ج.م`
              : `€${todayDiscount.valueEUR}`
          }`
      : null;

    const formatUnitMoney = (amt: number) =>
      amt <= 0
        ? t('Free', 'مجاني')
        : effectiveCurrency === 'EGP'
          ? `${amt.toLocaleString()} ج.م`
          : `€ ${amt.toLocaleString()}`;

    const collapsibleGuidelineBlocks = [
      {
        key: 'importantInfo',
        title: t('Important Information', 'معلومات مهمة'),
        items: importantInfoList,
        icon: <Info className="w-4 h-4 shrink-0 text-cyan-400" />,
        wrapperClass: 'border-slate-800 bg-slate-950/75',
        headerClass: 'text-cyan-300',
        bullet: <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
      },
      {
        key: 'whatToBring',
        title: t('What to Bring', 'يلزم إحضاره'),
        items: whatToBringList,
        icon: <Check className="w-4 h-4 shrink-0 text-cyan-400" />,
        wrapperClass: 'border-slate-800 bg-slate-950/75',
        headerClass: 'text-cyan-300',
        bullet: <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
      },
      {
        key: 'notAllowed',
        title: t('Not Allowed', 'غير مسموح به'),
        items: notAllowedList,
        icon: <Ban className="w-4 h-4 shrink-0 text-cyan-400" />,
        wrapperClass: 'border-slate-800 bg-slate-950/75',
        headerClass: 'text-cyan-300',
        bullet: <X className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
      },
      {
        key: 'knowBeforeYouGo',
        title: t('Know Before You Go', 'أمور يجب معرفتها أولاً'),
        items: knowBeforeGoList,
        icon: <HelpCircle className="w-4 h-4 shrink-0 text-cyan-400" />,
        wrapperClass: 'border-slate-800 bg-slate-950/75',
        headerClass: 'text-cyan-300',
        bullet: <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
      },
      {
        key: 'notSuitableFor',
        title: t('Not Suitable For', 'غير مناسب للفئات التالية'),
        items: notSuitableForList,
        icon: <AlertTriangle className="w-4 h-4 shrink-0 text-cyan-400" />,
        wrapperClass: 'border-slate-800 bg-slate-950/75',
        headerClass: 'text-cyan-300',
        bullet: <AlertTriangle className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
      }
    ];

    const curIdx = Math.min(cardMediaIdxById[item.id] || 0, Math.max(0, mediaList.length - 1));
    const currentMedia = mediaList[curIdx];
    const ytEmbed =
      currentMedia?.type === 'video'
        ? extractYouTubeEmbedUrl(currentMedia.youtubeUrl || currentMedia.url)
        : null;
    const fullNotice = item.cancellationPolicy?.fullRefundHoursNotice ?? 24;
    const partialPct = item.cancellationPolicy?.partialRefundPercentage ?? 0;
    const partialNotice = item.cancellationPolicy?.partialRefundHoursNotice ?? 0;

    const firstCoverMedia =
      mediaList.find((m) => m.isCover && m.type === 'image') ||
      mediaList.find((m) => m.type === 'image') ||
      currentMedia;
    const isCheckoutStage = focusedBookingStage === 'checkout';

    return (
      <div className={`w-full space-y-4 ${!isCheckoutStage ? 'pb-24 lg:pb-0' : ''}`}>
        {/* شريط الرجوع العلوي */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {isCheckoutStage ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setBookingError(null);
                    setFocusedBookingStage('basic');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isRtl ? (
                    <ChevronRight className="w-4 h-4" />
                  ) : (
                    <ChevronLeft className="w-4 h-4" />
                  )}
                  <span>
                    {pickLang(
                      'تعديل البيانات الأساسية للحجز',
                      'Edit Basic Booking Details',
                      'Grunddaten bearbeiten',
                      'Изменить основные данные'
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFocusedItemId(null);
                    setFocusedBookingStage('basic');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {pickLang('العودة للأنشطة', 'Back to Activities', 'Zurück', 'К активностям')}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFocusedItemId(null);
                  setFocusedBookingStage('basic');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {isRtl ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
                <span>
                  {pickLang(
                    'العودة إلى الأنشطة والمجموعات',
                    'Back to Experiences',
                    'Zurück zu Erlebnissen',
                    'Назад к активностям'
                  )}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
            <span>{localizedLoc.city || item.location?.city}</span>
            <span aria-hidden="true">·</span>
            <span className="text-cyan-300 font-semibold">{catLabel}</span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-semibold ${
                isCheckoutStage ? 'text-emerald-300' : 'text-cyan-200'
              }`}
            >
              {isCheckoutStage
                ? pickLang(
                    '٢/٢ الإضافات والدفع وتأكيد الحجز',
                    '2/2 Add-ons, Payment & Confirmation',
                    '2/2 Extras & Zahlung',
                    '2/2 Доп. опции и оплата'
                  )
                : pickLang(
                    '١/٢ البيانات الأساسية للحجز',
                    '1/2 Basic Booking Details',
                    '1/2 Basisdaten',
                    '1/2 Основные данные'
                  )}
            </span>
          </div>

          {!isCheckoutStage && (
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('focused-booking-form')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="lg:hidden px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('Book Now', 'احجز الآن')}
            </button>
          )}
        </div>

        {isCheckoutStage ? (
          /* الجزء الثاني داخل صفحة الموقع (غير مستقلة): الإضافات، كود الخصم، التوصيل، الدفع، بيانات العميل، السعر الشامل، وتأكيد الدفع والحجز */
          <div
            id="focused-checkout-stage"
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
          >
            {/* بطاقة ملخص البيانات الأساسية المختارة من الجزء الأول (ثابتة أثناء تمرير الإضافات والدفع) */}
            <div className="lg:col-span-5 min-w-0 lg:sticky lg:top-20 self-start bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
                {firstCoverMedia?.type === 'image' && firstCoverMedia.url ? (
                  <img
                    src={firstCoverMedia.url}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-700"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-cyan-400 shrink-0">
                    {item._kind === 'trip' ? (
                      <Ship className="w-6 h-6" />
                    ) : (
                      <Compass className="w-6 h-6" />
                    )}
                  </div>
                )}
                <div className="min-w-0 space-y-1">
                  <div className="text-[11px] font-bold text-cyan-300">
                    {pickLang(
                      'ملخص الجزء الأول · البيانات الأساسية',
                      'Part 1 Summary · Basic Details',
                      'Teil 1 · Grunddaten',
                      'Часть 1 · Основные данные'
                    )}
                  </div>
                  <h2 className="text-sm font-bold text-white leading-snug line-clamp-2">
                    {displayName}
                  </h2>
                  <div className="text-[11px] text-slate-400">
                    {localizedLoc.city || item.location?.city} · {durationDisplay}
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs bg-slate-950/75 border border-slate-800 rounded-xl p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">{t('Date:', 'التاريخ المختار:')}</span>
                  <span className="font-mono font-bold text-white">
                    {(() => {
                      const selSched =
                        (selectedScheduleKey
                          ? item.bookingAvailabilitySlots?.find(
                              (av) => getBookingAvailabilityEntryKey(av) === selectedScheduleKey
                            )
                          : undefined) ||
                        findMatchingAvailabilitySlot(item.bookingAvailabilitySlots, tripDate);
                      return selSched
                        ? formatAvailabilitySlotDisplay(selSched, lang)
                        : formatDateDDMMYYYY(tripDate);
                    })()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">{t('Time:', 'الموعد / الساعة:')}</span>
                  <span className="font-semibold text-cyan-300">{selectedSlot || '09:00 ص'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">{t('Booking Type:', 'نوع الحجز:')}</span>
                  <span className="font-semibold text-white">
                    {bookingMode === 'private_group'
                      ? t('Private Trip', 'حجز رحلة خاصة')
                      : t('Per Person', 'حجز بالفرد')}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">{t('Guests:', 'عدد الأفراد:')}</span>
                  <span className="font-mono font-bold text-white tabular-nums">
                    {bookingMode === 'private_group'
                      ? pickLang(
                          `${Math.min(resolvePrivateMaxPax(item, pricingAudience, slotAvailability.maxCapacity), Math.max(1, adults))} أفراد (حد أقصى ${resolvePrivateMaxPax(item, pricingAudience, slotAvailability.maxCapacity)})`,
                          `${Math.min(resolvePrivateMaxPax(item, pricingAudience, slotAvailability.maxCapacity), Math.max(1, adults))} guests (Max ${resolvePrivateMaxPax(item, pricingAudience, slotAvailability.maxCapacity)})`,
                          `${Math.min(resolvePrivateMaxPax(item, pricingAudience, slotAvailability.maxCapacity), Math.max(1, adults))} Pers. (Max ${resolvePrivateMaxPax(item, pricingAudience, slotAvailability.maxCapacity)})`,
                          `${Math.min(resolvePrivateMaxPax(item, pricingAudience, slotAvailability.maxCapacity), Math.max(1, adults))} чел. (Макс ${resolvePrivateMaxPax(item, pricingAudience, slotAvailability.maxCapacity)})`
                        )
                      : `${adults} ${t('Adult', 'بالغ')} · ${childrenCount} ${t('Child', 'طفل')} · ${infantsCount} ${t('Infant', 'رضيع')}`}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                  <span className="text-slate-400">{t('Pricing Tier:', 'فئة التسعير:')}</span>
                  <span className="font-bold text-emerald-300">
                    {pricingAudience === 'egyptian'
                      ? t('Egyptian (EGP)', 'مصري (EGP)')
                      : t('Foreigner (€ EUR)', 'أجنبي (€ EUR)')}
                  </span>
                </div>
              </div>

              <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-xl p-3.5 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-200">
                  {t('Current All-Inclusive Total:', 'الإجمالي الشامل الحالي:')}
                </span>
                <span className="text-base font-mono font-bold text-emerald-300 tabular-nums">
                  {effectiveCurrency === 'EGP'
                    ? `${checkoutPricing.total.toLocaleString()} ج.م`
                    : `€ ${checkoutPricing.total.toFixed(2)}`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setBookingError(null);
                  setFocusedBookingStage('basic');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {isRtl ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
                <span>
                  {pickLang(
                    'تعديل البيانات الأساسية (الجزء الأول)',
                    'Edit Basic Details (Part 1)',
                    'Basisdaten ändern (Teil 1)',
                    'Изменить данные (Часть 1)'
                  )}
                </span>
              </button>
            </div>

            {/* الجزء الثاني: الإضافات، كود الخصم، طريقة الدفع، بيانات العميل، السعر الشامل، والتأكيد */}
            <div className="lg:col-span-7 min-w-0">
              <form
                onSubmit={handleConfirmCustomerBooking}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <div className="text-[11px] font-bold text-emerald-400">
                      {pickLang(
                        'الجزء الثاني من الحجز',
                        'Booking Part 2',
                        'Buchung Teil 2',
                        'Часть 2 бронирования'
                      )}
                    </div>
                    <h3 className="text-base font-bold text-white">
                      {pickLang(
                        'الباقات الإضافية والدفع وبيانات العميل',
                        'Add-ons, Payment & Customer Info',
                        'Extras, Zahlung & Kundendaten',
                        'Доп. опции, оплата и данные клиента'
                      )}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300">
                    {pickLang('خطوة أخيرة للتأكيد', 'Final Step', 'Letzter Schritt', 'Финальный шаг')}
                  </span>
                </div>

                {bookingError && (
                  <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-xs text-rose-300">
                    {bookingError}
                  </div>
                )}

                {renderCheckoutBookingFields(item)}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBookingError(null);
                      setFocusedBookingStage('basic');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="sm:w-auto px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {isRtl ? (
                      <ChevronRight className="w-4 h-4" />
                    ) : (
                      <ChevronLeft className="w-4 h-4" />
                    )}
                    <span>{t('Back', 'السابق')}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={
                      submittingBooking ||
                      slotAvailability.remainingSeats <= 0 ||
                      Boolean(slotAvailability.maintenanceWarning) ||
                      Boolean(slotAvailability.operatingDayWarning) ||
                      Boolean(slotAvailability.equipmentConflictWarning)
                    }
                    className="flex-1 py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {submittingBooking
                        ? t('Processing Payment & Booking...', 'جاري تأكيد الدفع والحجز...')
                        : slotAvailability.remainingSeats <= 0
                          ? t('Slot Unavailable', 'الموعد غير متاح أو مكتمل')
                          : pickLang(
                              'تأكيد الدفع والحجز وإصدار التذكرة',
                              'Confirm Payment, Book & Issue Ticket',
                              'Zahlung & Buchung bestätigen',
                              'Подтвердить оплату и бронь'
                            )}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          /* الجزء الأول: عرض تفاصيل النشاط في العمود الأيمن + بطاقة البيانات الأساسية الثابتة في العمود الأيسر */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* العمود الأول: بيانات البطاقة الكاملة */}
            <div className="lg:col-span-7 min-w-0 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          {/* 1. معرض الصور والفيديو بتصميم منسّق (Mosaic Showcase + Thumbnail Bar) */}
          {(() => {
            const hasMultiMedia = mediaList.length > 1;
            const otherMediaEntries = mediaList
              .map((m, idx) => ({ media: m, idx }))
              .filter((entry) => entry.idx !== curIdx);
            const sideSlotLimit = mediaList.length === 2 ? 1 : mediaList.length === 3 ? 2 : 4;
            const desktopSideEntries = otherMediaEntries.slice(0, sideSlotLimit);
            const remainingExtraCount = Math.max(0, mediaList.length - 5);

            return (
              <div className="bg-slate-950 border-b border-slate-800 p-3 sm:p-4 space-y-2.5">
                <div className={hasMultiMedia ? 'grid grid-cols-1 sm:grid-cols-12 gap-2.5' : ''}>
                  {/* الإطار الرئيسي النشط */}
                  <div
                    className={`${
                      hasMultiMedia
                        ? 'sm:col-span-8 h-[240px] sm:h-[340px] xl:h-[380px]'
                        : 'aspect-[16/9] max-h-[440px] w-full'
                    } bg-slate-950 rounded-xl relative overflow-hidden border border-slate-800/80 zanoza-media-overlay`}
                  >
                    {currentMedia ? (
                      ytEmbed ? (
                        <iframe
                          src={ytEmbed}
                          title={currentMedia.title || displayName}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      ) : currentMedia.type === 'video' && currentMedia.url ? (
                        <video
                          controls
                          src={currentMedia.url}
                          className="w-full h-full object-cover"
                        />
                      ) : currentMedia.type === 'image' &&
                        currentMedia.url &&
                        !brokenImageIds[`exp-${item.id}-${currentMedia.id}`] ? (
                        <img
                          src={currentMedia.url}
                          alt={currentMedia.title || displayName}
                          referrerPolicy="no-referrer"
                          onClick={() => setGalleryLightboxOpen(true)}
                          onError={() =>
                            setBrokenImageIds((prev) => ({
                              ...prev,
                              [`exp-${item.id}-${currentMedia.id}`]: true
                            }))
                          }
                          className="w-full h-full object-cover cursor-zoom-in transition-transform duration-500 hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-slate-300">
                          {currentMedia.title || displayName}
                        </div>
                      )
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950/50 flex flex-col items-center justify-center gap-2 text-slate-400">
                        {item._kind === 'trip' ? (
                          <Ship className="w-10 h-10 text-cyan-400/75" />
                        ) : (
                          <Compass className="w-10 h-10 text-cyan-400/75" />
                        )}
                        <span className="text-xs text-slate-200">{catLabel}</span>
                      </div>
                    )}

                    {/* تدرج سفلي لوضوح العنوان وعدّاد الصور */}
                    {!ytEmbed && currentMedia?.type !== 'video' && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
                    )}

                    {hasMultiMedia && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setCardMediaIdxById((prev) => ({
                              ...prev,
                              [item.id]: (curIdx - 1 + mediaList.length) % mediaList.length
                            }))
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-slate-950/80 hover:bg-cyan-600 text-white border border-white/20 flex items-center justify-center shadow-lg transition-colors cursor-pointer"
                          aria-label={t('Previous media', 'الوسيط السابق')}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCardMediaIdxById((prev) => ({
                              ...prev,
                              [item.id]: (curIdx + 1) % mediaList.length
                            }))
                          }
                          className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-slate-950/80 hover:bg-cyan-600 text-white border border-white/20 flex items-center justify-center shadow-lg transition-colors cursor-pointer"
                          aria-label={t('Next media', 'الوسيط التالي')}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      </>
                    )}

                    {discountBadgeLabel && (
                      <span className="absolute top-3 right-3 px-3 py-1 rounded-lg bg-emerald-600/95 text-white text-xs font-bold font-mono tabular-nums shadow pointer-events-none">
                        {discountBadgeLabel}
                      </span>
                    )}

                    <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
                      {mediaList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setGalleryLightboxOpen(true)}
                          aria-label={t('Expand gallery', 'تكبير الصور')}
                          title={t('Expand gallery', 'تكبير الصور')}
                          className="p-2 rounded-full bg-slate-950/80 hover:bg-cyan-600 border border-white/20 text-white backdrop-blur-sm transition-colors cursor-pointer"
                        >
                          <Maximize2 className="w-4 h-4" />
                        </button>
                      )}
                      {onToggleFavorite && (
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(item.id)}
                          aria-label={t('Save to favorites', 'حفظ في المفضلة')}
                          className={`p-2 rounded-full backdrop-blur-sm border transition-colors cursor-pointer ${
                            isFav
                              ? 'bg-rose-600/90 border-rose-400 text-white'
                              : 'bg-slate-950/80 border-white/20 text-slate-100 hover:text-rose-400'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                        </button>
                      )}
                    </div>

                    {mediaList.length > 0 && !ytEmbed && currentMedia?.type !== 'video' && (
                      <div className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
                        {currentMedia?.title ? (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 border border-white/15 text-[11px] font-semibold text-white truncate max-w-[60%] backdrop-blur-sm">
                            {currentMedia.title}
                          </span>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={() => setGalleryLightboxOpen(true)}
                          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/85 hover:bg-cyan-600 border border-white/20 text-[11px] font-semibold text-white backdrop-blur-sm transition-colors cursor-pointer"
                        >
                          <Images className="w-3.5 h-3.5 text-cyan-300" />
                          <span className="font-mono tabular-nums">
                            {curIdx + 1} / {mediaList.length}
                          </span>
                          {hasMultiMedia && (
                            <span className="hidden md:inline">
                              · {t('All photos', 'كل الصور')}
                            </span>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* شبكة الصور الجانبية المتناسقة على سطح المكتب */}
                  {hasMultiMedia && (
                    <div
                      className={`hidden sm:grid sm:col-span-4 h-[340px] xl:h-[380px] gap-2 ${
                        desktopSideEntries.length === 1
                          ? 'grid-cols-1 grid-rows-1'
                          : desktopSideEntries.length === 2
                            ? 'grid-cols-1 grid-rows-2'
                            : 'grid-cols-2 grid-rows-2'
                      }`}
                    >
                      {desktopSideEntries.map((entry, sideIdx) => {
                        const m = entry.media;
                        const ytThumb =
                          m.type === 'video'
                            ? extractYouTubeThumbnailUrl(m.youtubeUrl || m.url)
                            : null;
                        const thumbUrl = m.type === 'image' ? m.url : ytThumb;
                        const spanWideTop = desktopSideEntries.length === 3 && sideIdx === 0;
                        const isLastOverflowTile =
                          sideIdx === desktopSideEntries.length - 1 && remainingExtraCount > 0;

                        return (
                          <button
                            key={`side-tile-${item.id}-${m.id}`}
                            type="button"
                            onClick={() => {
                              if (isLastOverflowTile) {
                                setCardMediaIdxById((prev) => ({ ...prev, [item.id]: entry.idx }));
                                setGalleryLightboxOpen(true);
                              } else {
                                setCardMediaIdxById((prev) => ({ ...prev, [item.id]: entry.idx }));
                              }
                            }}
                            className={`group relative w-full h-full rounded-xl overflow-hidden border border-slate-800/80 hover:border-cyan-400 bg-slate-900 transition-all cursor-pointer zanoza-media-overlay ${
                              spanWideTop ? 'col-span-2' : ''
                            }`}
                            title={m.title || displayName}
                          >
                            {thumbUrl ? (
                              <img
                                src={thumbUrl}
                                alt={m.title || displayName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-rose-400">
                                <Video className="w-5 h-5" />
                              </div>
                            )}
                            {m.type === 'video' && !isLastOverflowTile && (
                              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/35">
                                <span className="w-8 h-8 rounded-full bg-slate-950/80 border border-white/25 flex items-center justify-center text-white">
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                </span>
                              </div>
                            )}
                            {isLastOverflowTile && (
                              <div className="absolute inset-0 bg-slate-950/70 hover:bg-slate-950/55 transition-colors flex flex-col items-center justify-center text-white gap-0.5 backdrop-blur-[1px]">
                                <span className="text-base font-mono font-extrabold">
                                  +{remainingExtraCount}
                                </span>
                                <span className="text-[11px] font-semibold">
                                  {t('View gallery', 'عرض كل الصور')}
                                </span>
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* شريط المصغّرات الموحّد للهواتف (أو عند وجود أكثر من 5 وسائط على الكمبيوتر) */}
                {hasMultiMedia && (
                  <div
                    className={`grid grid-cols-4 gap-2 ${
                      mediaList.length > 5
                        ? 'sm:grid-cols-6 md:grid-cols-8'
                        : 'sm:hidden'
                    }`}
                  >
                    {mediaList.map((m, idx) => {
                      const ytThumb =
                        m.type === 'video'
                          ? extractYouTubeThumbnailUrl(m.youtubeUrl || m.url)
                          : null;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setCardMediaIdxById((prev) => ({ ...prev, [item.id]: idx }))}
                          className={`aspect-[16/10] rounded-lg overflow-hidden border relative transition-all cursor-pointer bg-slate-900 ${
                            idx === curIdx
                              ? 'border-cyan-400 ring-1 ring-cyan-400 opacity-100'
                              : 'border-slate-800 opacity-75 hover:opacity-100'
                          }`}
                          title={m.title || displayName}
                        >
                          {m.type === 'image' && m.url ? (
                            <img
                              src={m.url}
                              alt={m.title || displayName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : ytThumb ? (
                            <div className="w-full h-full relative">
                              <img
                                src={ytThumb}
                                alt={m.title || 'فيديو'}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45">
                                <Play className="w-4 h-4 text-white fill-current" />
                              </div>
                            </div>
                          ) : (
                            <div className="w-full h-full bg-slate-900 flex items-center justify-center text-rose-400">
                              <Video className="w-4 h-4" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* عارض الصور المكبّر (Fullscreen Lightbox Modal) */}
          {galleryLightboxOpen && mediaList.length > 0 && (
            <div
              className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 zanoza-media-overlay"
              onClick={() => setGalleryLightboxOpen(false)}
            >
              <div
                className="flex items-center justify-between gap-3 text-white max-w-6xl w-full mx-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{displayName}</div>
                  <div className="text-xs text-slate-300 font-mono">
                    {curIdx + 1} / {mediaList.length}
                    {currentMedia?.title ? ` · ${currentMedia.title}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGalleryLightboxOpen(false)}
                  className="w-9 h-9 rounded-full bg-slate-900 hover:bg-slate-800 border border-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
                  aria-label={t('Close gallery', 'إغلاق المعرض')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className="flex-1 flex items-center justify-center relative max-w-6xl w-full mx-auto my-3 min-h-0"
                onClick={(e) => e.stopPropagation()}
              >
                {currentMedia ? (
                  ytEmbed ? (
                    <div className="w-full max-w-4xl aspect-[16/9] rounded-2xl overflow-hidden border border-white/15 bg-black">
                      <iframe
                        src={ytEmbed}
                        title={currentMedia.title || displayName}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    </div>
                  ) : currentMedia.type === 'video' && currentMedia.url ? (
                    <video
                      controls
                      src={currentMedia.url}
                      className="max-h-[72vh] max-w-full rounded-2xl border border-white/15 shadow-2xl"
                    />
                  ) : currentMedia.url ? (
                    <img
                      src={currentMedia.url}
                      alt={currentMedia.title || displayName}
                      referrerPolicy="no-referrer"
                      className="max-h-[72vh] max-w-full w-auto object-contain rounded-2xl border border-white/15 shadow-2xl"
                    />
                  ) : null
                ) : null}

                {mediaList.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setCardMediaIdxById((prev) => ({
                          ...prev,
                          [item.id]: (curIdx - 1 + mediaList.length) % mediaList.length
                        }))
                      }
                      className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/90 hover:bg-cyan-600 text-white border border-white/20 flex items-center justify-center shadow-xl cursor-pointer"
                      aria-label={t('Previous', 'السابق')}
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCardMediaIdxById((prev) => ({
                          ...prev,
                          [item.id]: (curIdx + 1) % mediaList.length
                        }))
                      }
                      className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/90 hover:bg-cyan-600 text-white border border-white/20 flex items-center justify-center shadow-xl cursor-pointer"
                      aria-label={t('Next', 'التالي')}
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {mediaList.length > 1 && (
                <div
                  className="max-w-4xl w-full mx-auto flex items-center justify-center gap-2 overflow-x-auto pb-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  {mediaList.map((m, idx) => {
                    const ytThumb =
                      m.type === 'video'
                        ? extractYouTubeThumbnailUrl(m.youtubeUrl || m.url)
                        : null;
                    return (
                      <button
                        key={`lb-${m.id}`}
                        type="button"
                        onClick={() => setCardMediaIdxById((prev) => ({ ...prev, [item.id]: idx }))}
                        className={`w-16 h-11 rounded-lg overflow-hidden border shrink-0 transition-all cursor-pointer relative ${
                          idx === curIdx
                            ? 'border-cyan-400 ring-2 ring-cyan-400 opacity-100 scale-105'
                            : 'border-white/20 opacity-60 hover:opacity-100'
                        }`}
                      >
                        {m.type === 'image' && m.url ? (
                          <img
                            src={m.url}
                            alt={m.title || displayName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : ytThumb ? (
                          <img
                            src={ytThumb}
                            alt={m.title || 'فيديو'}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-slate-900 flex items-center justify-center text-rose-400">
                            <Video className="w-4 h-4" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* شريط السعر المباشر تحت الصورة */}
          <div className="bg-slate-950/85 border-b border-slate-800 px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="space-y-0.5">
                <span className="block text-[11px] text-slate-400 font-semibold">
                  {isPrivateOnlyCard
                    ? pickLang(
                        'سعر الرحلة الخاصة بالكامل',
                        'Private Trip Price',
                        'Privattour-Preis',
                        'Цена частного тура'
                      )
                    : pickLang(
                        'السعر للفرد (شامل الرسوم والضرائب)',
                        'Price per person (taxes & fees included)',
                        'Preis pro Person (inkl. Gebühren)',
                        'Цена за человека (вкл. сборы)'
                      )}
                </span>
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span className="text-xl sm:text-2xl font-mono font-extrabold text-emerald-300 tabular-nums">
                    {effectiveCurrency === 'EGP'
                      ? `${finalCalc.total.toLocaleString()} ج.م`
                      : `€ ${finalCalc.total.toLocaleString()}`}
                  </span>
                  {rawPrice > discountedPrice && (
                    <span className="text-xs font-mono text-slate-500 line-through tabular-nums">
                      {effectiveCurrency === 'EGP'
                        ? `${rawDisplayCalc.total.toLocaleString()} ج.م`
                        : `€ ${rawDisplayCalc.total.toLocaleString()}`}
                    </span>
                  )}
                  {discountBadgeLabel && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-bold text-emerald-300 font-mono">
                      {discountBadgeLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {privateTierCalc && (
              <div className="bg-amber-950/30 border border-amber-500/35 rounded-xl px-3 py-1.5 text-xs flex items-center gap-2">
                <span className="text-amber-200 font-semibold">
                  {t('Private Trip Option:', 'متاح رحلة خاصة:')}
                </span>
                <span className="font-mono font-bold text-amber-300 tabular-nums">
                  {effectiveCurrency === 'EGP'
                    ? `${privateTierCalc.total.toLocaleString()} ج.م`
                    : `€ ${privateTierCalc.total.toLocaleString()}`}
                </span>
              </div>
            )}
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* 2. الاسم والوصف المختصر */}
            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-bold text-white leading-snug">
                {displayName}
              </h1>
              {shortDescription && (
                <p className="text-sm text-slate-300 leading-relaxed">{shortDescription}</p>
              )}
            </div>

            {/* 3. الفئات */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{t('Categories', 'الفئات')}:</span>
                </span>
                {(categoryTrail.length > 0 ? categoryTrail : [catLabel]).map((catSeg, idx) => (
                  <span
                    key={`fp-cat-${item.id}-${idx}`}
                    className="px-2.5 py-0.5 rounded-lg bg-cyan-950/50 border border-cyan-500/35 text-xs font-semibold text-cyan-300"
                  >
                    {catSeg}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
                <span>
                  {localizedLoc.city ||
                    pickLang('البحر الأحمر', 'Red Sea', 'Rotes Meer', 'Красное море')}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{durationDisplay}</span>
                {stats && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300 font-mono tabular-nums">
                      ★ {stats.avg} ({stats.count})
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* ملخص سريع: مدة النشاط · نقطة الاستقبال · نقطة العودة · سياسة الإلغاء */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 text-xs">
              <div className="bg-slate-950/75 border border-slate-800/90 rounded-xl px-3.5 py-2.5 space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 font-semibold">
                  <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{pickLang('مدة النشاط', 'Duration', 'Dauer', 'Длительность')}</span>
                </div>
                <div className="text-white font-semibold tabular-nums">{durationDisplay}</div>
              </div>

              <div className="bg-slate-950/75 border border-slate-800/90 rounded-xl px-3.5 py-2.5 space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 font-semibold">
                  <Car className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    {pickLang('نقطة الاستقبال', 'Pickup Point', 'Abholpunkt', 'Место посадки')}
                  </span>
                </div>
                <div className="text-slate-200 font-medium">
                  {pickupPointText ||
                    (item.logistics?.requiresTransfer
                      ? pickLang(
                          'من الفندق أو نقطة التجمع المحددة',
                          'Hotel or designated meeting point',
                          'Hotel oder vereinbarter Treffpunkt',
                          'Отель или точка сбора'
                        )
                      : pickLang(
                          'الحضور مباشرة لموقع النشاط',
                          'Direct arrival at site',
                          'Direkte Ankunft vor Ort',
                          'Прибытие на место'
                        ))}
                </div>
              </div>

              <div className="bg-slate-950/75 border border-slate-800/90 rounded-xl px-3.5 py-2.5 space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 font-semibold">
                  <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>
                    {pickLang('نقطة العودة', 'Drop-off Point', 'Rückgabepunkt', 'Место возврата')}
                  </span>
                </div>
                <div className="text-slate-200 font-medium">
                  {dropoffPointText ||
                    pickupPointText ||
                    pickLang(
                      'العودة إلى نفس نقطة الانطلاق',
                      'Return to departure point',
                      'Rückkehr zum Ausgangspunkt',
                      'Возврат к месту отправления'
                    )}
                </div>
              </div>

              <div className="bg-slate-950/75 border border-slate-800/90 rounded-xl px-3.5 py-2.5 space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    {pickLang(
                      'سياسة الإلغاء',
                      'Cancellation Policy',
                      'Stornierungsbedingungen',
                      'Политика отмены'
                    )}
                  </span>
                </div>
                <div className="text-emerald-300 font-medium">
                  {itemPolicy.name ||
                    pickLang(
                      `إلغاء مجاني قبل ${fullNotice} ساعة`,
                      `Free cancellation up to ${fullNotice}h`,
                      `Kostenlose Stornierung bis ${fullNotice} Std.`,
                      `Бесплатная отмена за ${fullNotice} ч.`
                    )}
                </div>
              </div>
            </div>

            {/* 4. البنود القابلة للطي */}
            <div className="space-y-2.5">
              {highlightsList.length > 0 &&
                (() => {
                  const open = isCardSectionOpen(item.id, 'highlights', false);
                  return (
                    <div className="bg-slate-950/75 border border-slate-800 rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleCardSection(item.id, 'highlights', false)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-cyan-300 font-bold text-xs cursor-pointer hover:bg-slate-900/80 transition-colors"
                      >
                        <span className="flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 shrink-0 text-cyan-400" />
                          <span>{t('Highlights', 'ما أبرز النقاط')}</span>
                          <span className="text-[11px] font-mono text-cyan-400 opacity-80">
                            ({highlightsList.length})
                          </span>
                        </span>
                        {open ? (
                          <ChevronUp className="w-4 h-4 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                      {open && (
                        <ul className="px-4 pb-3.5 pt-2 space-y-1.5 text-xs text-slate-200 border-t border-slate-800/80">
                          {highlightsList.map((hl, idx) => (
                            <li key={`fp-hl-${item.id}-${idx}`} className="flex items-start gap-2">
                              <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })()}

              {activityAttributes.length > 0 &&
                (() => {
                  const open = isCardSectionOpen(item.id, 'attributes', false);
                  return (
                    <div className="bg-slate-950/75 border border-slate-800 rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleCardSection(item.id, 'attributes', false)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-cyan-300 font-bold text-xs cursor-pointer hover:bg-slate-900/80 transition-colors"
                      >
                        <span className="flex items-center gap-1.5">
                          <SlidersHorizontal className="w-4 h-4 shrink-0 text-cyan-400" />
                          <span>{t('Activity Attributes', 'صفات النشاط')}</span>
                          <span className="text-[11px] font-mono text-cyan-400 opacity-80">
                            ({activityAttributes.length})
                          </span>
                        </span>
                        {open ? (
                          <ChevronUp className="w-4 h-4 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                      {open && (
                        <div className="px-4 pb-3.5 pt-2.5 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                          {activityAttributes.map((attr, idx) => (
                            <div
                              key={`fp-attr-${item.id}-${idx}`}
                              className="bg-slate-900/70 border border-slate-800/80 rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                            >
                              <span className="text-slate-400">{attr.label}</span>
                              <span className="text-white font-semibold text-end">{attr.value}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}

              {collapsibleGuidelineBlocks.map((block) => {
                if (block.items.length === 0) return null;
                const open = isCardSectionOpen(item.id, block.key, false);
                return (
                  <div
                    key={`fp-gblock-${item.id}-${block.key}`}
                    className={`border rounded-xl overflow-hidden ${block.wrapperClass}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleCardSection(item.id, block.key, false)}
                      className={`w-full px-4 py-3 flex items-center justify-between gap-2 font-bold text-xs cursor-pointer hover:bg-slate-900/80 transition-colors ${block.headerClass}`}
                    >
                      <span className="flex items-center gap-1.5">
                        {block.icon}
                        <span>{block.title}</span>
                        <span className="text-[11px] font-mono text-cyan-400 opacity-80">
                          ({block.items.length})
                        </span>
                      </span>
                      {open ? (
                        <ChevronUp className="w-4 h-4 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0" />
                      )}
                    </button>
                    {open && (
                      <ul className="px-4 pb-3.5 pt-2 space-y-1.5 text-xs text-slate-200 border-t border-slate-800/80">
                        {block.items.map((line, idx) => (
                          <li
                            key={`fp-gl-${item.id}-${block.key}-${idx}`}
                            className="flex items-start gap-2"
                          >
                            {block.bullet}
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}

              {(() => {
                const open = isCardSectionOpen(item.id, 'inclusions', false);
                return (
                  <div className="bg-slate-950/75 border border-slate-800 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleCardSection(item.id, 'inclusions', false)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-2 text-cyan-300 font-bold text-xs cursor-pointer hover:bg-slate-900/80 transition-colors"
                    >
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 shrink-0 text-cyan-400" />
                        <span>{t('Inclusions & Exclusions', 'ما يشمله وما لا يشمله')}</span>
                      </span>
                      {open ? (
                        <ChevronUp className="w-4 h-4 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0" />
                      )}
                    </button>
                    {open && (
                      <div className="p-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 space-y-1.5">
                          <div className="font-bold text-cyan-300">
                            {t('Included in Price', 'يشمل السعر')}
                          </div>
                          <ul className="space-y-1 text-slate-200">
                            {(checklist.includedItems.length > 0
                              ? checklist.includedItems
                              : [
                                  t(
                                    'Full program & core gear',
                                    'البرنامج الكامل والمعدات الأساسية'
                                  )
                                ]
                            ).map((inc, idx) => (
                              <li
                                key={`fp-inc-${item.id}-${idx}`}
                                className="flex items-start gap-1.5"
                              >
                                <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                                <span>{inc}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 space-y-1.5">
                          <div className="font-bold text-cyan-300">
                            {t('Not Included', 'غير مشمول في السعر')}
                          </div>
                          <ul className="space-y-1 text-slate-300">
                            {(checklist.excludedItems.length > 0
                              ? checklist.excludedItems
                              : [
                                  t(
                                    'Personal expenses & optional extras',
                                    'المصروفات الشخصية والإضافات الاختيارية'
                                  )
                                ]
                            ).map((exc, idx) => (
                              <li
                                key={`fp-exc-${item.id}-${idx}`}
                                className="flex items-start gap-1.5"
                              >
                                <X className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                                <span>{exc}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 space-y-1.5">
                          <div className="font-bold text-cyan-300">
                            {t('Safety Rules', 'شروط السلامة')}
                          </div>
                          <ul className="space-y-1 text-slate-200">
                            {(checklist.safetyItems.length > 0
                              ? checklist.safetyItems
                              : [
                                  t(
                                    'Standard guide supervision & safety briefing',
                                    'الالتزام بتعليمات السلامة العامة ومشرف النشاط'
                                  )
                                ]
                            ).map((saf, idx) => (
                              <li
                                key={`fp-saf-${item.id}-${idx}`}
                                className="flex items-start gap-1.5"
                              >
                                <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                                <span>{saf}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {(localizedLoc.primarySite ||
                item.location?.primarySite ||
                itineraryStops.length > 0) &&
                (() => {
                  const open = isCardSectionOpen(item.id, 'itinerary', false);
                  return (
                    <div className="bg-slate-950/75 border border-slate-800 rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleCardSection(item.id, 'itinerary', false)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-cyan-300 font-bold text-xs cursor-pointer hover:bg-slate-900/80 transition-colors"
                      >
                        <span className="flex items-center gap-1.5">
                          <Compass className="w-4 h-4 shrink-0 text-cyan-400" />
                          <span>
                            {pickLang(
                              'مسار الرحلة والمحطات',
                              'Itinerary & Route',
                              'Reiseverlauf & Stationen',
                              'Маршрут и остановки'
                            )}
                          </span>
                          {itineraryStops.length > 0 && (
                            <span className="text-[11px] font-mono text-cyan-400 opacity-80">
                              ({itineraryStops.length})
                            </span>
                          )}
                        </span>
                        {open ? (
                          <ChevronUp className="w-4 h-4 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                      {open && (
                        <div className="px-4 pb-3.5 pt-2.5 space-y-2 text-xs border-t border-slate-800/80">
                          {(localizedLoc.primarySite || item.location?.primarySite) && (
                            <div className="flex items-center gap-1.5 text-slate-200 bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2">
                              <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                              <span className="text-slate-400">
                                {pickLang(
                                  'الوجهة الأساسية:',
                                  'Main Destination:',
                                  'Hauptziel:',
                                  'Основное направление:'
                                )}
                              </span>
                              <span className="font-semibold text-white">
                                {localizedLoc.primarySite || item.location?.primarySite}
                              </span>
                            </div>
                          )}
                          {itineraryStops.length > 0 ? (
                            <ol className="space-y-1.5">
                              {itineraryStops.map((wp, wpIdx) => (
                                <li
                                  key={wp.id || `fp-it-${item.id}-${wpIdx}`}
                                  className="flex items-start justify-between gap-2 bg-slate-950/50 border border-slate-800/80 rounded-lg px-3 py-2 text-slate-200"
                                >
                                  <div className="flex items-start gap-2 min-w-0">
                                    <span className="w-5 h-5 rounded-full bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                                      {wpIdx + 1}
                                    </span>
                                    <div className="min-w-0 space-y-0.5">
                                      <div className="font-semibold text-white">{wp.name}</div>
                                      {(wp.departureTime || wp.returnTime) && (
                                        <div className="text-[11px] font-mono text-cyan-300/90 tabular-nums">
                                          {wp.departureTime
                                            ? `${pickLang('انطلاق', 'Start', 'Start', 'Старт')}: ${wp.departureTime}`
                                            : ''}
                                          {wp.departureTime && wp.returnTime ? ' · ' : ''}
                                          {wp.returnTime
                                            ? `${pickLang('عودة', 'Return', 'Rückkehr', 'Возврат')}: ${wp.returnTime}`
                                            : ''}
                                        </div>
                                      )}
                                      {wp.description && (
                                        <p className="text-[11px] text-slate-400">
                                          {wp.description}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  {wp.durationMinutes ? (
                                    <span className="text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                                      {wp.durationMinutes} {t('min', 'د')}
                                    </span>
                                  ) : null}
                                </li>
                              ))}
                            </ol>
                          ) : (
                            <p className="text-slate-400">
                              {pickLang(
                                'مسار مباشر إلى الوجهة المحددة والعودة.',
                                'Direct route to the main site and return.',
                                'Direkte Route zum Hauptziel und zurück.',
                                'Прямой маршрут до места и обратно.'
                              )}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

              {(() => {
                const open = isCardSectionOpen(item.id, 'policyLogistics', false);
                return (
                  <div className="bg-slate-950/75 border border-slate-800 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleCardSection(item.id, 'policyLogistics', false)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-2 text-cyan-300 font-bold text-xs cursor-pointer hover:bg-slate-900/80 transition-colors"
                    >
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                        <span>
                          {pickLang(
                            'سياسة الإلغاء وتفاصيل الاستقبال والعودة',
                            'Cancellation Policy & Pickup / Drop-off',
                            'Stornierung & Abhol-/Rückgabedetails',
                            'Отмена и трансфер (посадка/высадка)'
                          )}
                        </span>
                      </span>
                      {open ? (
                        <ChevronUp className="w-4 h-4 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0" />
                      )}
                    </button>
                    {open && (
                      <div className="px-4 pb-3.5 pt-2.5 border-t border-slate-800/80 space-y-2.5 text-xs">
                        <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3 space-y-1">
                          <div className="font-bold text-cyan-300">
                            {itemPolicy.name ||
                              pickLang(
                                'سياسة الإلغاء والاسترداد',
                                'Cancellation & Refund Policy',
                                'Stornierungs- & Erstattungsrichtlinie',
                                'Условия отмены и возврата'
                              )}
                          </div>
                          <p className="text-slate-200">
                            {pickLang(
                              `استرداد كامل (100%) عند الإلغاء قبل الموعد بـ ${fullNotice} ساعة على الأقل.`,
                              `Full 100% refund when cancelled at least ${fullNotice} hours in advance.`,
                              `100% Erstattung bei Stornierung mindestens ${fullNotice} Std. vorab.`,
                              `Полный возврат 100% при отмене не позднее чем за ${fullNotice} ч.`
                            )}
                          </p>
                          {partialPct > 0 && partialNotice > 0 && (
                            <p className="text-slate-300">
                              {pickLang(
                                `استرداد جزئي (${partialPct}%) عند الإلغاء قبل ${partialNotice} ساعة.`,
                                `Partial refund (${partialPct}%) when cancelled at least ${partialNotice} hours before.`,
                                `Teilerstattung (${partialPct}%) bei Stornierung bis ${partialNotice} Std. vorher.`,
                                `Частичный возврат (${partialPct}%) при отмене за ${partialNotice} ч.`
                              )}
                            </p>
                          )}
                          {itemPolicy.customTerms && (
                            <p className="text-slate-400">{itemPolicy.customTerms}</p>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3 space-y-1">
                            <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                              <Car className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {pickLang(
                                  'نقطة الاستقبال',
                                  'Pickup Point',
                                  'Abholpunkt',
                                  'Точка посадки'
                                )}
                              </span>
                            </div>
                            <p className="text-slate-200">
                              {pickupPointText ||
                                (item.logistics?.requiresTransfer
                                  ? pickLang(
                                      'يتم الاستقبال من الفندق أو نقطة التجمع المتفق عليها.',
                                      'Pickup from hotel or agreed meeting point.',
                                      'Abholung vom Hotel oder vereinbarten Treffpunkt.',
                                      'Трансфер из отеля или оговоренной точки.'
                                    )
                                  : pickLang(
                                      'الحضور المباشر إلى مقر النشاط قبل الموعد بـ 15 دقيقة.',
                                      'Arrive directly at the activity location 15 mins prior.',
                                      'Direkte Ankunft am Treffpunkt 15 Min. vorher.',
                                      'Самостоятельное прибытие за 15 мин. до начала.'
                                    ))}
                            </p>
                          </div>
                          <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3 space-y-1">
                            <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {pickLang(
                                  'نقطة العودة',
                                  'Drop-off Point',
                                  'Rückgabepunkt',
                                  'Точка возврата'
                                )}
                              </span>
                            </div>
                            <p className="text-slate-200">
                              {dropoffPointText ||
                                pickupPointText ||
                                pickLang(
                                  'العودة إلى نفس نقطة الاستقبال / الانطلاق بعد انتهاء البرنامج.',
                                  'Return to the original pickup / departure point.',
                                  'Rückkehr zum ursprünglichen Abhol-/Startpunkt.',
                                  'Возврат к месту отправления по завершении.'
                                )}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* 5. الوصف الكامل */}
            {fullDescription && (
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                  <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{t('Full Description', 'الوصف الكامل')}</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                  {fullDescription}
                </p>
              </div>
            )}

            {/* 6. الأسعار والأعمار + المواعيد المتاحة + الخصم */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl p-4">
              <div className="space-y-0.5">
                <span className="text-slate-400 block">{t('Adult (Base)', 'الفرد (الأساسي)')}</span>
                <span className="text-white font-semibold block">{resolvedAges.adultAge}</span>
                <span className="text-emerald-300 font-mono font-bold tabular-nums text-sm">
                  {formatUnitMoney(finalCalc.total)}
                </span>
              </div>
              <div className="space-y-0.5">
                <span className="text-slate-400 block">{t('Child', 'الطفل')}</span>
                <span className="text-cyan-300 font-semibold block">{resolvedAges.childAge}</span>
                <span className="text-cyan-200 font-mono font-bold tabular-nums text-sm">
                  {formatUnitMoney(childDisplayTotal)}
                </span>
              </div>
              <div className="space-y-0.5">
                <span className="text-slate-400 block">{t('Infant', 'الرضيع')}</span>
                <span className="text-emerald-300 font-semibold block">
                  {resolvedAges.infantAge}
                </span>
                <span className="text-emerald-200 font-mono font-bold tabular-nums text-sm">
                  {formatUnitMoney(infantDisplayTotal)}
                </span>
              </div>
            </div>

            {item.bookingAvailabilitySlots && item.bookingAvailabilitySlots.length > 0 && (
              <div className="bg-cyan-950/25 border border-cyan-800/40 rounded-xl p-4 space-y-2 text-xs">
                <div className="font-bold text-cyan-300">
                  {t('Available Dates:', 'المواعيد المتاحة للحجز:')}
                </div>
                <div className="flex flex-wrap gap-1.5 font-mono text-[11px] text-slate-200">
                  {item.bookingAvailabilitySlots.map((av) => (
                    <span
                      key={getBookingAvailabilityEntryKey(av)}
                      className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800"
                    >
                      {formatAvailabilitySlotDisplay(av, lang)}
                      {av.showTimeToClient !== false && av.timeSlots.length > 0
                        ? ` (${av.timeSlots.join('، ')})`
                        : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {todayDiscount && (
              <div className="text-xs text-emerald-300 font-medium flex items-center justify-between gap-2">
                <span>{todayDiscount.title}</span>
                {todayDiscount.endDate && (
                  <span className="text-[11px] text-slate-400 font-mono shrink-0">
                    {pickLang(
                      `حتى ${formatDateDDMMYYYY(todayDiscount.endDate)}`,
                      `Ends ${formatDateDDMMYYYY(todayDiscount.endDate)}`,
                      `Endet ${formatDateDDMMYYYY(todayDiscount.endDate)}`,
                      `До ${formatDateDDMMYYYY(todayDiscount.endDate)}`
                    )}
                  </span>
                )}
              </div>
            )}

            {/* 6.5 تقييمات العملاء */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-sm font-bold text-amber-300">
                  <Star className="w-4 h-4 fill-current shrink-0" />
                  <span>
                    {pickLang(
                      'تقييمات العملاء',
                      'Customer Reviews',
                      'Kundenbewertungen',
                      'Отзывы клиентов'
                    )}
                  </span>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    ({itemReviews.length})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {stats && (
                    <span className="px-2.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono font-bold tabular-nums">
                      ★ {stats.avg} / 5
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedItemId(null);
                      setActiveTab('reviews');
                    }}
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold"
                  >
                    {pickLang(
                      'عرض كل التقييمات',
                      'All reviews',
                      'Alle Bewertungen',
                      'Все отзывы'
                    )}
                  </button>
                </div>
              </div>

              {itemReviews.length === 0 ? (
                <p className="text-slate-400">
                  {pickLang(
                    'لا توجد تقييمات مسجلة لهذا النشاط حتى الآن — كن أول من يشارك تجربته بعد إتمام الحجز.',
                    'No customer reviews recorded yet — be the first to review after completing your trip.',
                    'Noch keine Bewertungen vorhanden.',
                    'Отзывов пока нет — оставьте первый отзыв после поездки.'
                  )}
                </p>
              ) : (
                <div className="space-y-2">
                  {itemReviews.slice(0, 4).map((rv) => (
                    <div
                      key={rv.id}
                      className="bg-slate-900/70 border border-slate-800/80 rounded-lg p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">{rv.customerName}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-amber-300 font-mono">
                            {'★'.repeat(Math.max(1, Math.min(5, rv.rating)))}
                          </span>
                          {rv.createdAt && (
                            <span className="text-[11px] font-mono text-slate-500">
                              {rv.createdAt}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-slate-300 leading-relaxed">{rv.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* شريط الإجراءات السفلي */}
          <div className="px-5 sm:px-6 py-4 border-t border-slate-800/80 flex items-center justify-between gap-3 bg-slate-950/60">
            <button
              type="button"
              onClick={() => {
                setFocusedItemId(null);
                setFocusedBookingStage('basic');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span>{pickLang('رجوع', 'Back', 'Zurück', 'Назад')}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('focused-booking-form')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="lg:hidden px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('Book Now', 'احجز الآن واختر الموعد')}
            </button>
          </div>
        </div>

        {/* العمود الثاني: الجزء الأول الثابت (البيانات الأساسية للحجز فقط لا يتحرك مع التمرير) */}
        <div
          id="focused-booking-form"
          className="lg:col-span-5 min-w-0 lg:sticky lg:top-20 self-start rounded-2xl"
        >
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xl">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
              <span className="text-[11px] font-bold text-cyan-300">
                {pickLang(
                  'الجزء ١ · البيانات الأساسية للحجز',
                  'Part 1 · Basic Booking Data',
                  'Teil 1 · Basisdaten',
                  'Часть 1 · Основные данные'
                )}
              </span>
              <span className="text-[11px] text-slate-400">
                {pickLang('ثابت أثناء التصفح', 'Pinned while scrolling', 'Fixiert', 'Закреплено')}
              </span>
            </div>

            {renderBasicBookingFields(item, true)}

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-300">
                  {bookingMode === 'private_group'
                    ? t('Private Trip Base Price:', 'سعر الرحلة الخاصة:')
                    : t('Estimated Tickets Total:', 'السعر المبدئي للتذاكر:')}
                </span>
                <span className="font-mono font-bold text-emerald-300 text-sm tabular-nums">
                  {effectiveCurrency === 'EGP'
                    ? `${checkoutPricing.discountedBase.toLocaleString()} ج.م`
                    : `€ ${checkoutPricing.discountedBase.toFixed(2)}`}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {pickLang(
                  'الإضافات الاختيارية وكود الخصم وطريقة الدفع والسعر الشامل في الخطوة التالية.',
                  'Optional add-ons, promo code, payment method & all-inclusive total in next step.',
                  'Extras, Rabattcode & Zahlungsart folgen im nächsten Schritt.',
                  'Доп. опции, промокод, оплата и итог — на следующем шаге.'
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={handleProceedToFocusedCheckout}
              disabled={
                slotAvailability.remainingSeats <= 0 ||
                Boolean(slotAvailability.maintenanceWarning) ||
                Boolean(slotAvailability.operatingDayWarning) ||
                Boolean(slotAvailability.equipmentConflictWarning)
              }
              className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <span>
                {slotAvailability.remainingSeats <= 0
                  ? t('Slot Unavailable', 'الموعد غير متاح أو مكتمل')
                  : pickLang(
                      'متابعة لإتمام الحجز والدفع',
                      'Continue to Add-ons & Payment',
                      'Weiter zu Extras & Zahlung',
                      'Перейти к доп. опциям и оплате'
                    )}
              </span>
              {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
        </div>
        )}

        {/* قسم معزول عن البطاقة: قد يعجبك أيضًا… مع تحريك الأنشطة يمين ويسار وسهمين */}
        {similarItems.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>
                  {pickLang(
                    'قد يعجبك أيضًا… · معالم وأنشطة مشابهة',
                    'You may also like… · Similar experiences',
                    'Das könnte Ihnen auch gefallen… · Ähnliche Erlebnisse',
                    'Вам также может понравиться… · Похожие туры'
                  )}
                </span>
              </h3>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                ({similarItems.length})
              </span>
            </div>

            <div className="relative">
              <button
                type="button"
                aria-label="Scroll left"
                onClick={() => scrollHorizontalTrack(similarItemsTrackRef, -280)}
                className="absolute top-1/2 -translate-y-1/2 left-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll right"
                onClick={() => scrollHorizontalTrack(similarItemsTrackRef, 280)}
                className="absolute top-1/2 -translate-y-1/2 right-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div
                ref={similarItemsTrackRef}
                className="flex flex-nowrap items-stretch gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                {similarItems.map((sim) => {
                  const simTr = getTranslationRowsForItem(sim);
                  const simName =
                    getLocalizedField(sim, lang, 'name', simTr.row, simTr.enRow) || sim.name;
                  const simLoc = getLocalizedLocation(sim, lang, simTr.row, simTr.enRow);
                  const simCover =
                    sim.media?.find((m) => m.isCover && m.type === 'image') ||
                    sim.media?.find((m) => m.type === 'image');
                  const simTier =
                    pricingAudience === 'egyptian'
                      ? sim.pricing.egyptianB2C
                      : sim.pricing.foreignerB2C;
                  const simRawAdult =
                    effectiveCurrency === 'EGP' ? simTier.adultEGP : simTier.adultEUR;
                  const simRawPriv =
                    effectiveCurrency === 'EGP'
                      ? simTier.privateTotalEGP
                      : simTier.privateTotalEUR;
                  const simBase = simRawAdult > 0 ? simRawAdult : Number(simRawPriv || 0);
                  const simDisc = findActiveSeasonalDiscount(
                    sim.seasonalDiscounts,
                    getTodayIso(),
                    pricingAudience
                  );
                  const simFinal = calculateCustomerFeeAndTax(
                    applySeasonalDiscountAmount(simBase, simDisc, effectiveCurrency),
                    platformPricingSettings,
                    effectiveCurrency
                  );
                  return (
                    <button
                      key={`fp-sim-${item.id}-${sim.id}`}
                      type="button"
                      onClick={() => openFocusedActivity(sim)}
                      className="group snap-start shrink-0 w-full sm:w-[255px] text-start bg-slate-950 border border-slate-800 hover:border-cyan-500/60 rounded-xl overflow-hidden transition-all flex flex-col cursor-pointer"
                    >
                      <div className="aspect-[16/10] bg-slate-900 relative overflow-hidden">
                        {simCover?.url && !brokenImageIds[`sim-${sim.id}`] ? (
                          <img
                            src={simCover.url}
                            alt={simName}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImageIds((prev) => ({
                                ...prev,
                                [`sim-${sim.id}`]: true
                              }))
                            }
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-cyan-500/60">
                            {sim._kind === 'trip' ? (
                              <Ship className="w-5 h-5" />
                            ) : (
                              <Compass className="w-5 h-5" />
                            )}
                          </div>
                        )}
                      </div>
                      <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                        <div className="text-xs font-bold text-white line-clamp-2 leading-snug">
                          {simName}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] pt-1.5 border-t border-slate-800/80">
                          <span className="text-slate-400 truncate">
                            {simLoc.city || sim.location?.city} · {formatDurationText(sim.duration)}
                          </span>
                          <span className="text-emerald-300 font-mono font-bold tabular-nums shrink-0">
                            {effectiveCurrency === 'EGP'
                              ? `${simFinal.total.toLocaleString()} ج.م`
                              : `€ ${simFinal.total.toLocaleString()}`}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* بلوكات توجيه العميل في الخيارات في نهاية الصفحة تحت قد يعجبك أيضًا… */}
        {(() => {
          const guidedTopRated = topRatedItems.filter((x) => x.id !== item.id).slice(0, 10);
          const guidedBestActivities = [...catalogItems]
            .filter((x) => x.id !== item.id)
            .sort((a, b) => {
              const ra = ratingStatsByTarget.get(a.id);
              const rb = ratingStatsByTarget.get(b.id);
              const scoreA = (ra?.avg || 0) * 10 + (ra?.count || 0) + (a.media?.length || 0);
              const scoreB = (rb?.avg || 0) * 10 + (rb?.count || 0) + (b.media?.length || 0);
              return scoreB - scoreA;
            })
            .slice(0, 10);
          const getGuidedPrice = (entry: (typeof catalogItems)[number]) => {
            const tier =
              pricingAudience === 'egyptian'
                ? entry.pricing.egyptianB2C
                : entry.pricing.foreignerB2C;
            const rawAdult = effectiveCurrency === 'EGP' ? tier.adultEGP : tier.adultEUR;
            const rawPriv =
              effectiveCurrency === 'EGP' ? tier.privateTotalEGP : tier.privateTotalEUR;
            const base = rawAdult > 0 ? rawAdult : Number(rawPriv || 0);
            const disc = findActiveSeasonalDiscount(
              entry.seasonalDiscounts,
              getTodayIso(),
              pricingAudience
            );
            return calculateCustomerFeeAndTax(
              applySeasonalDiscountAmount(base, disc, effectiveCurrency),
              platformPricingSettings,
              effectiveCurrency
            );
          };

          const hasGuidedBlocks =
            catalogCities.length > 0 ||
            guidedTopRated.length > 0 ||
            guidedBestActivities.length > 0 ||
            categoryGroups.length > 0 ||
            orderedVisibleCollections.length > 0 ||
            activePackages.length > 0;

          if (!hasGuidedBlocks) return null;

          return (
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>
                    {pickLang(
                      'استكشف واختر وجهتك القادمة',
                      'Explore & Choose Your Next Experience',
                      'Entdecken & nächstes Erlebnis wählen',
                      'Выберите следующее направление'
                    )}
                  </span>
                </div>
              </div>

              {/* 1. بلوك مدن في مصر (بطاقة واحدة في الموبايل مع سهمين يمين ويسار) */}
              {catalogCities.length > 0 && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>
                        {pickLang(
                          'مدن في مصر',
                          'Cities in Egypt',
                          'Städte in Ägypten',
                          'Города Египта'
                        )}
                      </span>
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      {pickLang(
                        'اختر المدينة لاستعراض أنشطتها',
                        'Select a city to browse',
                        'Stadt auswählen',
                        'Выберите город'
                      )}
                    </span>
                  </div>
                  <div className="relative">
                    <button
                      type="button"
                      aria-label="Scroll left"
                      onClick={() => scrollHorizontalTrack(guidedCitiesTrackRef, -260)}
                      className="absolute top-1/2 -translate-y-1/2 left-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Scroll right"
                      onClick={() => scrollHorizontalTrack(guidedCitiesTrackRef, 260)}
                      className="absolute top-1/2 -translate-y-1/2 right-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div
                      ref={guidedCitiesTrackRef}
                      className="flex flex-nowrap items-stretch gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {catalogCities.map((c) => (
                        <button
                          key={`fp-city-${c.rawCity}`}
                          type="button"
                          onClick={() => {
                            setCityFilter(c.rawCity);
                            setCategoryFilter('all');
                            setSearchQuery('');
                            setFocusedItemId(null);
                            setActiveTab('catalog');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="group snap-start shrink-0 w-full sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-3.75rem)/6)] relative bg-slate-950 border border-slate-800 hover:border-cyan-500/60 rounded-xl overflow-hidden text-start transition-all cursor-pointer"
                        >
                          <div className="aspect-[16/10] bg-slate-950 relative overflow-hidden zanoza-media-overlay">
                            {c.coverUrl ? (
                              <img
                                src={c.coverUrl}
                                alt={c.label}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-slate-900 to-cyan-950/50 flex items-center justify-center">
                                <MapPin className="w-5 h-5 text-cyan-400/70" />
                              </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                            <div className="absolute bottom-2 inset-x-2.5 flex items-end justify-between gap-1">
                              <span className="text-xs font-bold text-white truncate">
                                {c.label}
                              </span>
                              <span className="text-[10px] font-mono text-cyan-300 tabular-nums shrink-0">
                                ({c.count})
                              </span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 2 & 3. بلوك أفضل التقييمات + بلوك أفضل الأنشطة (تحت بعض + تمرير أفقي مثل معرض الصور) */}
              {(guidedTopRated.length > 0 || guidedBestActivities.length > 0) && (
                <div className="space-y-4">
                  {guidedTopRated.length > 0 && (
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
                          <span>
                            {pickLang(
                              'أفضل التقييمات',
                              'Top Rated Experiences',
                              'Bestbewertete Erlebnisse',
                              'Лучшие по отзывам'
                            )}
                          </span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setFocusedItemId(null);
                            setActiveTab('reviews');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
                        >
                          {pickLang('كل التقييمات', 'All reviews', 'Alle Bewertungen', 'Все отзывы')}
                        </button>
                      </div>
                      <div className="relative">
                        <button
                          type="button"
                          aria-label="Scroll left"
                          onClick={() => scrollHorizontalTrack(topRatedTrackRef, -280)}
                          className="absolute top-1/2 -translate-y-1/2 left-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-amber-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Scroll right"
                          onClick={() => scrollHorizontalTrack(topRatedTrackRef, 280)}
                          className="absolute top-1/2 -translate-y-1/2 right-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-amber-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <div
                          ref={topRatedTrackRef}
                          className="flex flex-nowrap items-stretch gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                        >
                        {guidedTopRated.map((entry) => {
                          const tr = getTranslationRowsForItem(entry);
                          const entryName =
                            getLocalizedField(entry, lang, 'name', tr.row, tr.enRow) || entry.name;
                          const entryLoc = getLocalizedLocation(entry, lang, tr.row, tr.enRow);
                          const entryCover =
                            entry.media?.find((m) => m.isCover && m.type === 'image') ||
                            entry.media?.find((m) => m.type === 'image');
                          const stats = ratingStatsByTarget.get(entry.id);
                          const price = getGuidedPrice(entry);
                          return (
                            <button
                              key={`fp-rated-${entry.id}`}
                              type="button"
                              onClick={() => openFocusedActivity(entry)}
                              className="group snap-start shrink-0 w-full sm:w-[255px] text-start bg-slate-950 border border-slate-800 hover:border-amber-500/60 rounded-xl overflow-hidden transition-all flex flex-col cursor-pointer"
                            >
                              <div className="aspect-[16/10] bg-slate-900 relative overflow-hidden flex items-center justify-center">
                                {entryCover?.url && !brokenImageIds[`rated-${entry.id}`] ? (
                                  <img
                                    src={entryCover.url}
                                    alt={entryName}
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setBrokenImageIds((prev) => ({
                                        ...prev,
                                        [`rated-${entry.id}`]: true
                                      }))
                                    }
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                ) : (
                                  <Star className="w-5 h-5 text-amber-400/70" />
                                )}
                                <div className="absolute top-2 start-2 px-2 py-0.5 rounded-md bg-slate-950/85 border border-amber-500/40 text-[11px] font-semibold flex items-center gap-1">
                                  {stats ? (
                                    <span className="text-amber-300 flex items-center gap-1">
                                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                      {stats.avg} ({stats.count})
                                    </span>
                                  ) : (
                                    <span className="text-cyan-300">
                                      {pickLang('مميز', 'Featured', 'Empfohlen', 'Хит')}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                                <div className="text-xs font-bold text-white line-clamp-2 leading-snug">
                                  {entryName}
                                </div>
                                <div className="flex items-center justify-between gap-2 text-[11px] pt-1.5 border-t border-slate-800/80">
                                  <span className="text-slate-400 truncate">
                                    {entryLoc.city || entry.location?.city}
                                  </span>
                                  <span className="font-mono font-bold text-emerald-300 tabular-nums shrink-0">
                                    {effectiveCurrency === 'EGP'
                                      ? `${price.total.toLocaleString()} ج.م`
                                      : `€ ${price.total.toLocaleString()}`}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                        </div>
                      </div>
                    </div>
                  )}

                  {guidedBestActivities.length > 0 && (
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                          <span>
                            {pickLang(
                              'أفضل الأنشطة والرحلات',
                              'Best Activities & Trips',
                              'Beste Aktivitäten & Touren',
                              'Лучшие туры и активности'
                            )}
                          </span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setCityFilter('all');
                            setCategoryFilter('all');
                            setSearchQuery('');
                            setFocusedItemId(null);
                            setActiveTab('catalog');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
                        >
                          {pickLang('عرض الكل', 'View all', 'Alle ansehen', 'Смотреть все')}
                        </button>
                      </div>
                      <div className="relative">
                        <button
                          type="button"
                          aria-label="Scroll left"
                          onClick={() => scrollHorizontalTrack(bestActivitiesTrackRef, -280)}
                          className="absolute top-1/2 -translate-y-1/2 left-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Scroll right"
                          onClick={() => scrollHorizontalTrack(bestActivitiesTrackRef, 280)}
                          className="absolute top-1/2 -translate-y-1/2 right-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <div
                          ref={bestActivitiesTrackRef}
                          className="flex flex-nowrap items-stretch gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                        >
                        {guidedBestActivities.map((entry) => {
                          const tr = getTranslationRowsForItem(entry);
                          const entryName =
                            getLocalizedField(entry, lang, 'name', tr.row, tr.enRow) || entry.name;
                          const entryCat =
                            entry.categoryPath?.[entry.categoryPath.length - 1] ||
                            entry.categoryPath?.[0] ||
                            '';
                          const entryCover =
                            entry.media?.find((m) => m.isCover && m.type === 'image') ||
                            entry.media?.find((m) => m.type === 'image');
                          const price = getGuidedPrice(entry);
                          return (
                            <button
                              key={`fp-best-${entry.id}`}
                              type="button"
                              onClick={() => openFocusedActivity(entry)}
                              className="group snap-start shrink-0 w-full sm:w-[255px] text-start bg-slate-950 border border-slate-800 hover:border-cyan-500/60 rounded-xl overflow-hidden transition-all flex flex-col cursor-pointer"
                            >
                              <div className="aspect-[16/10] bg-slate-900 relative overflow-hidden flex items-center justify-center">
                                {entryCover?.url && !brokenImageIds[`best-${entry.id}`] ? (
                                  <img
                                    src={entryCover.url}
                                    alt={entryName}
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setBrokenImageIds((prev) => ({
                                        ...prev,
                                        [`best-${entry.id}`]: true
                                      }))
                                    }
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                ) : entry._kind === 'trip' ? (
                                  <Ship className="w-5 h-5 text-cyan-400/70" />
                                ) : (
                                  <Compass className="w-5 h-5 text-cyan-400/70" />
                                )}
                                <div className="absolute top-2 start-2 px-2 py-0.5 rounded-md bg-slate-950/85 border border-cyan-500/30 text-[10px] font-semibold text-cyan-300 truncate max-w-[85%]">
                                  {resolveLocalizedCategoryLabel(entryCat)}
                                </div>
                              </div>
                              <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                                <div className="text-xs font-bold text-white line-clamp-2 leading-snug">
                                  {entryName}
                                </div>
                                <div className="flex items-center justify-between gap-2 text-[11px] pt-1.5 border-t border-slate-800/80">
                                  <span className="text-slate-400 truncate">
                                    {formatDurationText(entry.duration)}
                                  </span>
                                  <span className="font-mono font-bold text-emerald-300 tabular-nums shrink-0">
                                    {effectiveCurrency === 'EGP'
                                      ? `${price.total.toLocaleString()} ج.م`
                                      : `€ ${price.total.toLocaleString()}`}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 4. بلوك المجموعات والفئات (على سطر واحد + أسهم يمين ويسار) */}
              {(categoryGroups.length > 0 || orderedVisibleCollections.length > 0 || activePackages.length > 0) && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>
                        {pickLang(
                          'مجموعات الأنشطة والفئات',
                          'Activity Groups & Categories',
                          'Aktivitätsgruppen & Kategorien',
                          'Категории и подборки'
                        )}
                      </span>
                    </h3>
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      aria-label="Scroll left"
                      onClick={() => scrollHorizontalTrack(categoryGroupsTrackRef, -260)}
                      className="absolute top-1/2 -translate-y-1/2 left-1.5 z-10 w-8 h-8 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-emerald-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Scroll right"
                      onClick={() => scrollHorizontalTrack(categoryGroupsTrackRef, 260)}
                      className="absolute top-1/2 -translate-y-1/2 right-1.5 z-10 w-8 h-8 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-emerald-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div
                      ref={categoryGroupsTrackRef}
                      className="flex flex-nowrap items-stretch gap-2.5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                    >
                    {categoryGroups.map((grp) => (
                      <button
                        key={`fp-grp-${grp.rawCat}`}
                        type="button"
                        onClick={() => {
                          setCategoryFilter(grp.rawCat);
                          setCityFilter('all');
                          setSearchQuery('');
                          setFocusedItemId(null);
                          setActiveTab('catalog');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="snap-start shrink-0 w-full sm:w-[220px] bg-slate-950 border border-slate-800 hover:border-cyan-500/60 rounded-xl p-3 text-start transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{grp.label}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                            {grp.items.length} {t('experiences', 'نشاط / رحلة')}
                          </div>
                        </div>
                        <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
                      </button>
                    ))}

                    {orderedVisibleCollections.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setFocusedItemId(null);
                          setActiveTab('collections');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="snap-start shrink-0 w-full sm:w-[220px] bg-slate-950 border border-cyan-500/40 hover:border-cyan-400 rounded-xl p-3 text-start transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-cyan-300 truncate">
                            {pickLang(
                              'المجموعات السياحية',
                              'Themed Collections',
                              'Sammlungen',
                              'Подборки'
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                            {orderedVisibleCollections.length} {t('collections', 'مجموعة مصنفة')}
                          </div>
                        </div>
                        <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                      </button>
                    )}

                    {activePackages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setFocusedItemId(null);
                          setActiveTab('packages');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="snap-start shrink-0 w-full sm:w-[220px] bg-slate-950 border border-emerald-500/40 hover:border-emerald-400 rounded-xl p-3 text-start transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-emerald-300 truncate">
                            {pickLang(
                              'الباقات المخفضة',
                              'Discounted Packages',
                              'Rabatt-Pakete',
                              'Скидочные пакеты'
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                            {activePackages.length} {t('packages', 'باقة بسعر مخفض')}
                          </div>
                        </div>
                        <Package className="w-4 h-4 text-emerald-400 shrink-0" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setFocusedItemId(null);
                        setActiveTab('offers');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="snap-start shrink-0 w-full sm:w-[220px] bg-slate-950 border border-amber-500/40 hover:border-amber-400 rounded-xl p-3 text-start transition-colors flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-amber-300 truncate">
                          {pickLang(
                            'العروض والخصومات',
                            'Deals & Offers',
                            'Angebote & Rabatte',
                            'Акции и скидки'
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                          {pickLang('خصومات موسمية', 'Seasonal deals', 'Saisonale Angebote', 'Сезонные скидки')}
                        </div>
                      </div>
                      <Tag className="w-4 h-4 text-amber-400 shrink-0" />
                    </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* زر احجز الآن المثبت في وضع الموبايل طالما البطاقة مفتوحة */}
        {!isCheckoutStage && (
          <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-4 py-3 shadow-2xl">
            <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="block text-[10px] text-slate-400">
                  {isPrivateOnlyCard
                    ? pickLang('سعر الرحلة الخاصة', 'Private Trip', 'Privattour', 'Частный тур')
                    : pickLang('يبدأ من', 'From', 'Ab', 'От')}
                </span>
                <span className="text-base font-mono font-extrabold text-emerald-300 tabular-nums">
                  {effectiveCurrency === 'EGP'
                    ? `${finalCalc.total.toLocaleString()} ج.م`
                    : `€ ${finalCalc.total.toLocaleString()}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById('focused-booking-form')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('Book Now', 'احجز الآن')}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {focusedItem ? (
        renderFullPageActivityView(focusedItem)
      ) : (
        <>
      {/* Storefront Hero & Sub-toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        {/* Optional Subscriber Site Cover Banner */}
        {siteSettings?.coverImageUrl && (
          <div className="relative h-40 sm:h-52 w-full overflow-hidden border-b border-slate-800 zanoza-media-overlay">
            <img
              src={siteSettings.coverImageUrl}
              alt={siteSettings.siteName}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
            {siteSettings.domain && (
              <div
                className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-sm border border-white/15 text-[11px] font-mono text-cyan-300"
                dir="ltr"
              >
                <Globe className="w-3 h-3" />
                <span>{siteSettings.domain}</span>
              </div>
            )}
          </div>
        )}

        <div className="p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4 max-w-3xl">
            {(siteSettings?.logoUrl || customerScope === 'company') && (
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white border border-slate-700/60 flex items-center justify-center overflow-hidden shrink-0 shadow-md">
                {siteSettings?.logoUrl ? (
                  <img
                    src={siteSettings.logoUrl}
                    alt={siteSettings.siteName}
                    className="w-full h-full object-contain p-1.5"
                  />
                ) : (
                  <span className="text-base font-extrabold text-cyan-600">
                    {(siteSettings?.siteName || currentUser?.registeredCompanyName || 'Z').slice(0, 2)}
                  </span>
                )}
              </div>
            )}

          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-white tracking-tight">
                {siteSettings?.siteName
                  ? siteSettings.siteName
                  : customerScope === 'company' && currentUser?.registeredCompanyName
                    ? pickLang(
                        `بوابة عميل شركة ${currentUser.registeredCompanyName}`,
                        `${currentUser.registeredCompanyName} · Direct Experience Portal`,
                        `${currentUser.registeredCompanyName} · Erlebnisportal`,
                        `${currentUser.registeredCompanyName} · Портал туров`
                      )
                    : t(
                        'Explore Curated Marine, Safari & Adventure Experiences',
                        'بوابة العميل · اكتشف واحجز أجمل الأنشطة والرحلات السياحية'
                      )}
              </h1>
              {siteSettings?.domain && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-[11px] font-mono text-cyan-300"
                  dir="ltr"
                >
                  <Globe className="w-3 h-3" />
                  <span>{siteSettings.domain}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {siteSettings?.siteTagline
                ? siteSettings.siteTagline
                : customerScope === 'company' && currentUser?.registeredCompanyName
                  ? pickLang(
                      `حساب عميل شركة مسجّل لدى «${currentUser.registeredCompanyName}» — تُعرض أنشطة ورحلات هذه الشركة المنشورة لقنوات العملاء فقط، وبالسعر المخصص تلقائياً حسب جنسيتك.`,
                      `Company client registered with "${currentUser.registeredCompanyName}" — showing this company's published activities & trips with automatic nationality pricing.`,
                      `Firmenkunde bei „${currentUser.registeredCompanyName}“ — angezeigt werden nur veröffentlichte Aktivitäten & Touren dieses Anbieters mit automatischer Preisgestaltung.`,
                      `Клиент компании «${currentUser.registeredCompanyName}» — показаны туры и активности этого организатора с авторасчётом цены по гражданству.`
                    )
                  : t(
                      'Platform customer catalog across verified providers, automatically priced by your registered nationality.',
                      'حساب عميل منصة — تُعرض جميع الأنشطة والرحلات المنشورة على قنوات المنصة من مختلف الشركات، وبالسعر التلقائي المخصص لجنسيتك بدون تبديل يدوي.'
                    )}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-slate-300">
              {siteSettings?.contactPhone && (
                <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                  <Phone className="w-3 h-3 text-cyan-400" />
                  {siteSettings.contactPhone}
                </span>
              )}
              {siteSettings?.contactEmail && (
                <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                  <Mail className="w-3 h-3 text-cyan-400" />
                  {siteSettings.contactEmail}
                </span>
              )}
              {siteSettings?.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-cyan-400" />
                  {siteSettings.address || siteSettings.city}
                </span>
              )}
              {siteSettings && (
                <button
                  type="button"
                  onClick={() => setShowSitePolicyModal(true)}
                  className="inline-flex items-center gap-1 text-cyan-300 hover:underline font-semibold cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{t('Site Policy & Terms', 'سياسة الموقع والشروط')}</span>
                </button>
              )}
            </div>
            {isCustomerAccount && isNationalityConfigured && (
              <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1.5 text-cyan-300 font-semibold">
                  <Globe className="w-3.5 h-3.5" />
                  <span>
                    {t('Nationality:', 'الجنسية المسجلة:')}{' '}
                    {resolveLocalizedNationalityLabel(registeredNationality)}
                  </span>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-emerald-300 font-semibold">
                  {pricingAudience === 'egyptian'
                    ? t('Auto Rate: Egyptian Tier (EGP)', 'السعر المعروض: المصري تلقائياً (EGP)')
                    : t(
                        'Auto Rate: International Tier (€ EUR)',
                        'السعر المعروض: الأجنبي تلقائياً (€ EUR)'
                      )}
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="inline-flex items-center gap-1 text-slate-300">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {customerScope === 'company'
                      ? `${t('Company Client:', 'عميل شركة:')} ${currentUser?.registeredCompanyName || ''}`
                      : t(
                          'Platform Client (All Companies)',
                          'عميل منصة (جميع الشركات حسب قنوات النشر)'
                        )}
                  </span>
                </span>
              </div>
            )}
          </div>
          </div>

          {!isStandaloneCustomerShell && (
            <div className="flex items-center gap-2.5 flex-wrap shrink-0">
              {!isCustomerAccount && companies.length > 0 && onChangePreviewOwnerId && (
                <select
                  value={previewOwnerId || currentUser?.id || 'platform'}
                  onChange={(e) => onChangePreviewOwnerId(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-cyan-300 focus:outline-none focus:border-cyan-500 max-w-[230px]"
                  title="معاينة مظهر وموقع مشترك محدد"
                >
                  <option value="platform">معاينة: كل المنصة (عام)</option>
                  {companies.map((comp) => (
                    <option key={comp.id} value={comp.id}>
                      موقع: {comp.siteName || comp.companyName}
                    </option>
                  ))}
                </select>
              )}

              {!isCustomerAccount && (
                <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => setCurrency('EGP')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap ${
                      currency === 'EGP'
                        ? 'bg-cyan-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t('Egyptian Preview (EGP)', 'معاينة المصري (EGP)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrency('EUR')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap ${
                      currency === 'EUR'
                        ? 'bg-cyan-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t('Foreigner Preview (€ EUR)', 'معاينة الأجنبي (€ EUR)')}
                  </button>
                </div>
              )}

              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-cyan-500"
                title={t('Language', 'تغيير لغة العرض')}
              >
                {(isCustomerAccount ? ALL_CUSTOMER_LANGUAGE_OPTIONS : STOREFRONT_LANGUAGES).map(
                  (opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel}
                    </option>
                  )
                )}
              </select>
            </div>
          )}
        </div>

        {/* Inline Tab Switcher (only shown if NOT inside CustomerMasterLayout) */}
        {!isStandaloneCustomerShell && (
          <div className="flex items-center gap-2 border-t border-slate-800 pt-4 flex-wrap">
            {[
              {
                id: 'catalog' as const,
                label: `${t('Explore Activities', 'استكشف الأنشطة')} (${catalogItems.length})`,
                icon: Compass
              },
              {
                id: 'collections' as const,
                label: `${t('Collections', 'المجموعات')} (${orderedVisibleCollections.length})`,
                icon: Layers
              },
              {
                id: 'packages' as const,
                label: `${t('Packages', 'الباقات المخفضة')} (${activePackages.length})`,
                icon: Package
              },
              {
                id: 'offers' as const,
                label: t('Seasonal Offers', 'العروض والخصومات'),
                icon: Gift
              },
              {
                id: 'favorites' as const,
                label: `${t('Saved Favorites', 'المفضلة')} (${favoriteIds.length})`,
                icon: Heart
              },
              {
                id: 'my_bookings' as const,
                label: t('My Bookings', 'حجوزاتي وتذاكري'),
                icon: Ticket
              },
              {
                id: 'reviews' as const,
                label: `${t('Reviews', 'تقييمات السياح')} (${reviews.length})`,
                icon: Star
              }
            ].map((tb) => {
              const Icon = tb.icon;
              return (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => setActiveTab(tb.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-2 whitespace-nowrap ${
                    activeTab === tb.id
                      ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tb.label}</span>
                </button>
              );
            })}
          </div>
        )}
        </div>
      </div>

      {/* Inline First-Time Customer Registration Card (Nationality + Language + Scope) */}
      {isCustomerAccount && !isNationalityConfigured && onCompleteCustomerProfile && (
        <form
          onSubmit={handleSaveInlineOnboarding}
          className="bg-slate-900 border border-cyan-500/40 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-cyan-400" />
                <span>
                  {t(
                    'Complete First-Time Customer Profile (Nationality & Account Scope)',
                    'استكمال بيانات العميل لأول مرة (تحديد الجنسية واللغة ونطاق التسجيل)'
                  )}
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {t(
                  'Select your nationality once to unlock automatic pricing (EGP for Egyptians, EUR for international guests).',
                  'بمجرد اختيار الجنسية يُطبّق التسعير تلقائياً (المصري بالجنيه المصري أو الأجنبي باليورو) وتُعرض المنصة بلغتك المحددة.'
                )}
              </p>
            </div>
          </div>

          {onboardError && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs text-rose-300">
              {onboardError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-slate-300 mb-1">
                {t('Full Name *', 'الاسم الكامل *')}
              </label>
              <input
                type="text"
                required
                value={onboardName}
                onChange={(e) => setOnboardName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1">
                {t('Phone / WhatsApp *', 'رقم الهاتف / الواتساب *')}
              </label>
              <input
                type="text"
                required
                value={onboardPhone}
                onChange={(e) => setOnboardPhone(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            {!isEgyptianNationality(
              onboardNationality === 'أخرى' ? onboardCustomNationality : onboardNationality
            ) && (
              <div>
                <label className="block text-slate-300 mb-1">
                  {t('Language', 'لغة العميل (إنجليزي - ألماني - روسي) *')}
                </label>
                <select
                  value={onboardPreferredLanguage === 'ar' ? 'en' : onboardPreferredLanguage}
                  onChange={(e) => {
                    const nextL = normalizeCustomerLanguage(e.target.value);
                    setOnboardPreferredLanguage(nextL);
                    setLang(nextL);
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold"
                >
                  {CUSTOMER_LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel} — {opt.labelAr}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-slate-300 mb-1">
                {t('Nationality * (Auto-prices catalog)', 'الجنسية * (تحدد السعر تلقائياً)')}
              </label>
              <select
                value={onboardNationality}
                onChange={(e) => {
                  const nextNat = e.target.value;
                  setOnboardNationality(nextNat);
                  if (isEgyptianNationality(nextNat)) {
                    setOnboardPreferredLanguage('ar');
                  } else if (onboardPreferredLanguage === 'ar') {
                    setOnboardPreferredLanguage('en');
                  }
                }}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                {CUSTOMER_NATIONALITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {getCustomerNationalityOptionLabel(opt.value, lang)}
                  </option>
                ))}
              </select>
              {onboardNationality === 'أخرى' && (
                <input
                  type="text"
                  required
                  value={onboardCustomNationality}
                  onChange={(e) => setOnboardCustomNationality(e.target.value)}
                  placeholder={t('Enter country / nationality', 'اكتب اسم الدولة / الجنسية')}
                  className="mt-2 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              )}
              <div className="mt-1 text-[11px] font-semibold text-emerald-300">
                {isEgyptianNationality(
                  onboardNationality === 'أخرى' ? onboardCustomNationality : onboardNationality
                )
                  ? t(
                      'Active Rate: Egyptian Tier (EGP)',
                      'سيتم تفعيل: السعر المصري فقط (EGP)'
                    )
                  : t(
                      'Active Rate: Foreigner Tier (€ EUR)',
                      'سيتم تفعيل: السعر الأجنبي فقط (€ EUR)'
                    )}
              </div>
            </div>

            <div>
              <label className="block text-slate-300 mb-1">
                {t('Account Scope', 'نوع التسجيل (منصة أم شركة)')}
              </label>
              <select
                value={onboardScope}
                onChange={(e) =>
                  setOnboardScope(e.target.value === 'company' ? 'company' : 'platform')
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="platform">
                  {t(
                    'Platform Client (All companies)',
                    'عميل منصة (يرى جميع الشركات حسب قنوات النشر)'
                  )}
                </option>
                <option value="company">
                  {t(
                    'Company Client (Specific provider)',
                    'عميل شركة محددة (يرى أنشطة ورحلات تلك الشركة فقط)'
                  )}
                </option>
              </select>
              {onboardScope === 'company' && (
                <div className="mt-2 space-y-2">
                  <select
                    value={onboardCompanyId}
                    onChange={(e) => setOnboardCompanyId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.siteName || c.companyName}
                      </option>
                    ))}
                  </select>
                  {(() => {
                    const selComp =
                      companies.find((c) => c.id === onboardCompanyId) || companies[0];
                    if (!selComp) return null;
                    return (
                      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1.5 text-[11px]">
                        <div className="flex items-center gap-2.5">
                          {selComp.logoUrl && (
                            <img
                              src={selComp.logoUrl}
                              alt={selComp.siteName || selComp.companyName}
                              className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 border border-slate-700 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">
                              {selComp.siteName || selComp.companyName}
                            </div>
                            {selComp.domain && (
                              <div className="text-[10px] font-mono text-cyan-300 truncate" dir="ltr">
                                {selComp.domain}
                              </div>
                            )}
                          </div>
                        </div>
                        {selComp.siteTagline && (
                          <p className="text-slate-400 leading-relaxed">{selComp.siteTagline}</p>
                        )}
                        {selComp.sitePolicy && (
                          <p className="text-slate-300 border-t border-slate-800 pt-1.5 leading-relaxed">
                            <strong className="text-emerald-300">سياسة الموقع: </strong>
                            {selComp.sitePolicy}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
            >
              {t('Save & Apply Automatic Pricing', 'حفظ وتطبيق التسعير المخصص تلقائياً')}
            </button>
          </div>
        </form>
      )}

      {/* TAB 1 / OFFERS / FAVORITES: Experience Catalog Grid */}
      {(activeTab === 'catalog' || activeTab === 'offers' || activeTab === 'favorites') && (
        <div className="space-y-5">
          {/* Promo Codes Banner inside Offers Tab */}
          {activeTab === 'offers' && activePromoCodesForAudience.length > 0 && (
            <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Tag className="w-4 h-4 text-emerald-400" />
                  <span>
                    {t(
                      'Active Promo Codes (Stackable at Checkout)',
                      'أكواد الخصم الحصرية (متاحة للتطبيق عند إتمام الحجز)'
                    )}
                  </span>
                </div>
                {preferredPromoCode && (
                  <span className="text-[11px] text-emerald-300 font-semibold">
                    {pickLang(
                      `مفعّل لحجزك القادم: ${preferredPromoCode}`,
                      `Selected for next booking: ${preferredPromoCode}`,
                      `Für nächste Buchung gewählt: ${preferredPromoCode}`,
                      `Выбран для следующей брони: ${preferredPromoCode}`
                    )}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {activePromoCodesForAudience.map((promo) => {
                  const isSelected = preferredPromoCode === promo.code;
                  const isCopied = copiedPromoCode === promo.code;
                  return (
                    <div
                      key={promo.code}
                      className={`bg-slate-950 border rounded-xl p-3 flex items-center justify-between gap-3 ${
                        isSelected ? 'border-emerald-500/60' : 'border-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-bold text-emerald-300 text-xs">
                          {promo.code}
                        </div>
                        <div className="text-[11px] text-slate-300 truncate mt-0.5">
                          {isRtl ? promo.titleAr : promo.titleEn}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          {pickLang(
                            `ساري حتى ${promo.endDate}`,
                            `Valid until ${promo.endDate}`,
                            `Gültig bis ${promo.endDate}`,
                            `Действует до ${promo.endDate}`
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyAndUsePromo(promo.code)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0 whitespace-nowrap"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{t('Ready', 'تم النسخ')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{t('Apply', 'استخدام')}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Search + Filters: Full Discovery Bar for Platform Customers ONLY (Hidden on Company Customer Storefronts) */}
          {isPlatformScope ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
                  <span>
                    {pickLang(
                      'تصفية ومقارنة أفضل الأنشطة والرحلات عبر المنصة',
                      'Filter & Compare Best Platform Activities & Trips',
                      'Beste Plattform-Aktivitäten filtern & vergleichen',
                      'Фильтр и сравнение лучших туров платформы'
                    )}
                  </span>
                </div>
                {(searchQuery.trim() ||
                  categoryFilter !== 'all' ||
                  cityFilter !== 'all' ||
                  hasPlatformFiltersActive) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                      setCityFilter('all');
                      setPlatformSortBy('recommended');
                      setPlatformTypeFilter('all');
                      setPlatformProviderFilter('all');
                      setPlatformMaxPrice('');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t('Reset Filters', 'إعادة ضبط الفلاتر')}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
                {/* Search */}
                <div className="relative lg:col-span-2">
                  <Search
                    className={`w-4 h-4 text-slate-500 absolute ${
                      isRtl ? 'right-3' : 'left-3'
                    } top-2.5 pointer-events-none`}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t(
                      'Search activity, city, or company...',
                      'ابحث بالنشاط، الرحلة، المدينة أو الشركة...'
                    )}
                    className={`w-full bg-slate-950 border border-slate-800 rounded-xl ${
                      isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                    } py-2 text-xs text-white focus:outline-none focus:border-cyan-500`}
                  />
                </div>

                {/* Sort By (Lowest Price, Top Rated, Offers, etc.) */}
                <div className="relative">
                  <select
                    value={platformSortBy}
                    onChange={(e) =>
                      setPlatformSortBy(
                        e.target.value as
                          | 'recommended'
                          | 'price_asc'
                          | 'price_desc'
                          | 'top_rated'
                          | 'offers_first'
                          | 'duration_asc'
                      )
                    }
                    aria-label={t('Sort by', 'ترتيب حسب')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="recommended">
                      {pickLang(
                        'الترتيب: الموصى به',
                        'Sort: Recommended',
                        'Sortierung: Empfohlen',
                        'Сортировка: Рекомендуемые'
                      )}
                    </option>
                    <option value="price_asc">
                      {pickLang(
                        'الأقل سعراً أولاً',
                        'Price: Low to High',
                        'Preis: Aufsteigend',
                        'Цена: Сначала дешевле'
                      )}
                    </option>
                    <option value="price_desc">
                      {pickLang(
                        'الأعلى سعراً أولاً',
                        'Price: High to Low',
                        'Preis: Absteigend',
                        'Цена: Сначала дороже'
                      )}
                    </option>
                    <option value="top_rated">
                      {pickLang(
                        'الأعلى تقييماً',
                        'Top Rated',
                        'Bestbewertet',
                        'Высокий рейтинг'
                      )}
                    </option>
                    <option value="offers_first">
                      {pickLang(
                        'أقوى العروض والخصومات',
                        'Biggest Discounts',
                        'Beste Angebote',
                        'Лучшие скидки'
                      )}
                    </option>
                    <option value="duration_asc">
                      {pickLang(
                        'الأقصر مدة أولاً',
                        'Shortest Duration',
                        'Kürzeste Dauer',
                        'Самые короткие'
                      )}
                    </option>
                  </select>
                </div>

                {/* Location / City Picker */}
                <div>
                  <select
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                    aria-label={t('Select location', 'تحديد المكان')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="all">
                      {pickLang(
                        `المكان: كل المدن (${catalogCities.length})`,
                        `Location: All Cities (${catalogCities.length})`,
                        `Ort: Alle Städte (${catalogCities.length})`,
                        `Место: Все города (${catalogCities.length})`
                      )}
                    </option>
                    {catalogCities.map((c) => (
                      <option key={`plat-city-${c.rawCity}`} value={c.rawCity}>
                        {c.label} ({c.count})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Category Picker */}
                <div>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    aria-label={t('Category', 'التصنيف')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="all">
                      {pickLang('التصنيف: الكل', 'Category: All', 'Kategorie: Alle', 'Категория: Все')}
                    </option>
                    {categories.map((cat) => (
                      <option key={`plat-cat-${cat}`} value={cat}>
                        {resolveLocalizedCategoryLabel(cat)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Max Price */}
                <div>
                  <input
                    type="number"
                    min="0"
                    value={platformMaxPrice}
                    onChange={(e) => setPlatformMaxPrice(e.target.value)}
                    placeholder={pickLang(
                      `أقصى سعر (${effectiveCurrency === 'EGP' ? 'ج.م' : '€'})`,
                      `Max price (${effectiveCurrency === 'EGP' ? 'EGP' : '€'})`,
                      `Max. Preis (${effectiveCurrency === 'EGP' ? 'EGP' : '€'})`,
                      `Макс. цена (${effectiveCurrency === 'EGP' ? 'EGP' : '€'})`
                    )}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Secondary Row: Experience Type + Provider + Quick Pick Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-800/80 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPlatformSortBy((prev) =>
                        prev === 'price_asc' ? 'recommended' : 'price_asc'
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                      platformSortBy === 'price_asc'
                        ? 'bg-emerald-600 text-white border-emerald-400'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    <span>
                      {pickLang('الأقل سعراً', 'Lowest Price', 'Niedrigster Preis', 'Дешевле')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPlatformSortBy((prev) =>
                        prev === 'top_rated' ? 'recommended' : 'top_rated'
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                      platformSortBy === 'top_rated'
                        ? 'bg-amber-600 text-white border-amber-400'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                    <span>
                      {pickLang('الأعلى تقييماً', 'Top Rated', 'Top bewertet', 'Лучший рейтинг')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPlatformTypeFilter((prev) =>
                        prev === 'offers_only' ? 'all' : 'offers_only'
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer ${
                      platformTypeFilter === 'offers_only'
                        ? 'bg-emerald-600 text-white border-emerald-400'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {pickLang('عروض وخصومات', 'Hot Deals', 'Angebote', 'Скидки')}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPlatformTypeFilter((prev) =>
                        prev === 'private_charter' ? 'all' : 'private_charter'
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer ${
                      platformTypeFilter === 'private_charter'
                        ? 'bg-cyan-600 text-white border-cyan-400'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {pickLang('رحلة خاصة', 'Private Trip', 'Privatfahrt', 'Приватный тур')}
                  </button>

                  <select
                    value={platformTypeFilter}
                    onChange={(e) =>
                      setPlatformTypeFilter(
                        e.target.value as
                          | 'all'
                          | 'activity'
                          | 'trip'
                          | 'private_charter'
                          | 'offers_only'
                      )
                    }
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="all">{pickLang('النوع: الكل', 'Type: All', 'Typ: Alle', 'Тип: Все')}</option>
                    <option value="activity">{pickLang('أنشطة فردية', 'Activities', 'Aktivitäten', 'Активности')}</option>
                    <option value="trip">{pickLang('رحلات متكاملة', 'Trips', 'Reisen', 'Туры')}</option>
                    <option value="private_charter">{pickLang('يدعم رحلة خاصة', 'Private Charter', 'Privat', 'Приват')}</option>
                    <option value="offers_only">{pickLang('عروض سارية', 'Active Offers', 'Angebote', 'Акции')}</option>
                  </select>

                  {platformProviders.length > 1 && (
                    <select
                      value={platformProviderFilter}
                      onChange={(e) => setPlatformProviderFilter(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 max-w-[200px]"
                    >
                      <option value="all">
                        {pickLang(
                          `كل الشركات (${platformProviders.length})`,
                          `All Providers (${platformProviders.length})`,
                          `Alle Anbieter (${platformProviders.length})`,
                          `Все компании (${platformProviders.length})`
                        )}
                      </option>
                      {platformProviders.map((prov) => (
                        <option key={`plat-prov-${prov.id}`} value={prov.id}>
                          {prov.label} ({prov.count})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {activeTab === 'offers' && (
                  <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-[11px]">
                    {[
                      { id: 'all' as const, label: t('All Offers', 'كل العروض') },
                      { id: 'percentage' as const, label: t('% Off', 'نسبة مئوية %') },
                      { id: 'fixed_amount' as const, label: t('Cash Off', 'خصم مبلغ ثابت') }
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setOfferTypeFilter(f.id)}
                        className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap ${
                          offerTypeFilter === f.id
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Company Customer View: clean search + category pills without platform multi-provider filter bar */
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search
                  className={`w-4 h-4 text-slate-500 absolute ${
                    isRtl ? 'right-3' : 'left-3'
                  } top-2.5 pointer-events-none`}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t(
                    'Search yacht, safari, diving or city...',
                    'ابحث عن رحلة يخت، سفاري، غوص أو مدينة...'
                  )}
                  className={`w-full bg-slate-900 border border-slate-800 rounded-xl ${
                    isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  } py-2 text-xs text-white focus:outline-none focus:border-cyan-500`}
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {activeTab === 'offers' && (
                  <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-[11px] ml-2">
                    {[
                      { id: 'all' as const, label: t('All Offers', 'كل العروض') },
                      { id: 'percentage' as const, label: t('% Off', 'نسبة مئوية %') },
                      { id: 'fixed_amount' as const, label: t('Cash Off', 'خصم مبلغ ثابت') }
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setOfferTypeFilter(f.id)}
                        className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap ${
                          offerTypeFilter === f.id
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    setCityFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    categoryFilter === 'all' && cityFilter === 'all'
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {t('All', 'الكل')}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      categoryFilter === cat
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {resolveLocalizedCategoryLabel(cat)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'catalog' &&
          !searchQuery.trim() &&
          categoryFilter === 'all' &&
          cityFilter === 'all' &&
          !hasPlatformFiltersActive ? (
            catalogItems.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-xs text-slate-400">
                {t(
                  'No published experiences match your search.',
                  'لا توجد أنشطة أو رحلات منشورة حالياً.'
                )}
              </div>
            ) : (
              <div className="space-y-8">
                {/* مجموعة 1: مدن في مصر (نشاط واحد في الموبايل مع سهمين يمين ويسار) */}
                {catalogCities.length > 0 && (
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                        <span>
                          {pickLang(
                            'مدن في مصر',
                            'Cities in Egypt',
                            'Städte in Ägypten',
                            'Города Египта'
                          )}
                        </span>
                      </h2>
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        aria-label="Scroll left"
                        onClick={() => scrollHorizontalTrack(catalogCitiesTrackRef, -280)}
                        className="absolute top-1/2 -translate-y-1/2 left-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Scroll right"
                        onClick={() => scrollHorizontalTrack(catalogCitiesTrackRef, 280)}
                        className="absolute top-1/2 -translate-y-1/2 right-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <div
                        ref={catalogCitiesTrackRef}
                        className="flex flex-nowrap items-stretch gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                      >
                        {catalogCities.map((c) => (
                          <button
                            key={`city-grp-${c.rawCity}`}
                            type="button"
                            onClick={() => setCityFilter(c.rawCity)}
                            className="group snap-start shrink-0 w-full sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-3.75rem)/6)] relative bg-slate-900 border border-slate-800 hover:border-cyan-500/60 rounded-2xl overflow-hidden text-start transition-all cursor-pointer"
                          >
                            <div className="aspect-[16/10] bg-slate-950 relative overflow-hidden zanoza-media-overlay">
                              {c.coverUrl ? (
                                <img
                                  src={c.coverUrl}
                                  alt={c.label}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-slate-900 to-cyan-950/50 flex items-center justify-center">
                                  <MapPin className="w-5 h-5 text-cyan-400/70" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                              <div className="absolute bottom-2 inset-x-2.5 flex items-end justify-between gap-1">
                                <span className="text-xs font-bold text-white truncate">
                                  {c.label}
                                </span>
                                <span className="text-[10px] font-mono text-cyan-300 tabular-nums shrink-0">
                                  ({c.count})
                                </span>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                {/* مجموعة 2: أبرز المعالم */}
                {topLandmarkItems.length > 0 && (
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>
                          {pickLang(
                            'أبرز المعالم',
                            'Top Landmarks & Experiences',
                            'Top-Sehenswürdigkeiten',
                            'Главные достопримечательности'
                          )}
                        </span>
                      </h2>
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        aria-label="Scroll left"
                        onClick={() => scrollHorizontalTrack(catalogLandmarksTrackRef, -340)}
                        className="absolute top-1/2 -translate-y-1/2 left-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-amber-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Scroll right"
                        onClick={() => scrollHorizontalTrack(catalogLandmarksTrackRef, 340)}
                        className="absolute top-1/2 -translate-y-1/2 right-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-amber-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <div
                        ref={catalogLandmarksTrackRef}
                        className="flex flex-nowrap items-stretch gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                      >
                        {topLandmarkItems.map((item) => (
                          <div
                            key={`cat-landmark-${item.id}`}
                            className="snap-start shrink-0 w-full sm:w-[320px] flex flex-col"
                          >
                            {renderCompactCatalogCard(item)}
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                {/* مجموعة 3+: مجموعات الأنشطة حسب الفئة (تحت بعض + بطاقات تتحرك يمين ويسار) */}
                {categoryGroups.map((grp) => (
                  <section key={`cat-grp-${grp.rawCat}`} className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                        <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
                        <span>{grp.label}</span>
                        <span className="text-xs font-mono text-slate-400 tabular-nums">
                          ({grp.items.length})
                        </span>
                      </h2>
                      <button
                        type="button"
                        onClick={() => setCategoryFilter(grp.rawCat)}
                        className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
                      >
                        {pickLang('عرض الكل', 'View all', 'Alle ansehen', 'Смотреть все')}
                      </button>
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        aria-label="Scroll left"
                        onClick={() =>
                          scrollTrackElement(catalogGroupTrackRefs.current[grp.rawCat], -340)
                        }
                        className="absolute top-1/2 -translate-y-1/2 left-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Scroll right"
                        onClick={() =>
                          scrollTrackElement(catalogGroupTrackRefs.current[grp.rawCat], 340)
                        }
                        className="absolute top-1/2 -translate-y-1/2 right-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <div
                        ref={(el) => {
                          catalogGroupTrackRefs.current[grp.rawCat] = el;
                        }}
                        className="flex flex-nowrap items-stretch gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                      >
                        {grp.items.map((item) => (
                          <div
                            key={`cat-grp-${grp.rawCat}-${item.id}`}
                            className="snap-start shrink-0 w-full sm:w-[320px] flex flex-col"
                          >
                            {renderCompactCatalogCard(item)}
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                ))}

                {/* أولاً: المجموعات المنظمة حسب إعدادات المشترك (عرض وترتيب مخصص للأنشطة والرحلات) */}
                {orderedVisibleCollections.length > 0 && (
                  <div className="space-y-8">
                    {orderedVisibleCollections.map((col) => {
                      const included = catalogItems.filter((it) => col.activityIds.includes(it.id));
                      if (included.length === 0) return null;
                      return (
                        <section key={`home-col-${col.id}`} className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                                <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                                <span>{col.name}</span>
                                <span className="text-xs font-mono text-slate-400 tabular-nums">
                                  ({included.length})
                                </span>
                              </h2>
                              {col.description && (
                                <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                                  {col.description}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveTab('collections')}
                              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer shrink-0"
                            >
                              {pickLang('عرض المجموعات', 'All collections', 'Alle Sammlungen', 'Все подборки')}
                            </button>
                          </div>
                          <div className="relative">
                            <button
                              type="button"
                              aria-label="Scroll left"
                              onClick={() =>
                                scrollTrackElement(collectionTrackRefs.current[col.id], -340)
                              }
                              className="absolute top-1/2 -translate-y-1/2 left-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label="Scroll right"
                              onClick={() =>
                                scrollTrackElement(collectionTrackRefs.current[col.id], 340)
                              }
                              className="absolute top-1/2 -translate-y-1/2 right-1.5 z-10 w-9 h-9 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400 text-white shadow-lg backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                            <div
                              ref={(el) => {
                                collectionTrackRefs.current[col.id] = el;
                              }}
                              className="flex flex-nowrap items-stretch gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                            >
                              {included.map((item) => (
                                <div
                                  key={`home-col-${col.id}-${item.id}`}
                                  className="snap-start shrink-0 w-full sm:w-[320px] flex flex-col"
                                >
                                  {renderCompactCatalogCard(item)}
                                </div>
                              ))}
                            </div>
                          </div>
                        </section>
                      );
                    })}
                  </div>
                )}

                {/* ثانياً: الباقات السياحية المخفضة (مجموعة رحلات وأنشطة تُباع معاً في باقة واحدة بسعر مخفض) */}
                {activePackages.length > 0 && (
                  <section className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                          <Package className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>
                            {pickLang(
                              'الباقات السياحية المخفضة (باكج متكامل)',
                              'Discounted Multi-Trip Packages',
                              'Kombi-Sparpakete',
                              'Выгодные пакетные туры'
                            )}
                          </span>
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {pickLang(
                            'عدة رحلات وأنشطة مجموعة في باقة واحدة بسعر أقل من شرائها منفردة.',
                            'Book multiple curated trips and activities together in one discounted package.',
                            'Mehrere Erlebnisse gemeinsam zum Vorzugspreis buchen.',
                            'Несколько экскурсий в одном пакете со скидкой.'
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('packages')}
                        className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer shrink-0"
                      >
                        {pickLang('عرض كل الباقات', 'View all packages', 'Alle Pakete', 'Все пакеты')}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {activePackages.slice(0, 4).map((pkg) => {
                        const sav = computePackageSavings(pkg, effectiveCurrency);
                        const linkedItems = catalogItems.filter((it) => pkg.itemIds.includes(it.id));
                        return (
                          <div
                            key={`home-pkg-${pkg.id}`}
                            className="bg-slate-900 border border-emerald-500/30 hover:border-emerald-400/60 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
                          >
                            <div>
                              <div className="aspect-[16/9] bg-slate-950 relative overflow-hidden">
                                {pkg.coverUrl ? (
                                  <img
                                    src={pkg.coverUrl}
                                    alt={pkg.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-slate-900 to-emerald-950/60 flex items-center justify-center">
                                    <Package className="w-10 h-10 text-emerald-400/60" />
                                  </div>
                                )}
                                {sav.savedPercent > 0 && (
                                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold shadow-lg">
                                    {pickLang(
                                      `وفر ${sav.savedPercent}%`,
                                      `Save ${sav.savedPercent}%`,
                                      `${sav.savedPercent}% sparen`,
                                      `Скидка ${sav.savedPercent}%`
                                    )}
                                  </span>
                                )}
                              </div>
                              <div className="p-4 space-y-2.5">
                                <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-300 font-semibold">
                                  <span>
                                    {pkg.city} · {pkg.durationLabel}
                                  </span>
                                  <span>
                                    {linkedItems.length + (pkg.customIncludedTitles?.length || 0)}{' '}
                                    {t('included stops', 'محطات مشمولة')}
                                  </span>
                                </div>
                                <h3 className="text-base font-bold text-white">{pkg.title}</h3>
                                <p className="text-xs text-slate-400 line-clamp-2">{pkg.description}</p>
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {linkedItems.map((li) => (
                                    <button
                                      key={`home-pkg-li-${pkg.id}-${li.id}`}
                                      type="button"
                                      onClick={() => openFocusedActivity(li)}
                                      className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-cyan-600/20 border border-slate-800 text-[11px] text-cyan-300 font-medium cursor-pointer"
                                    >
                                      {li.name}
                                    </button>
                                  ))}
                                  {(pkg.customIncludedTitles || []).map((st, idx) => (
                                    <span
                                      key={`home-pkg-st-${pkg.id}-${idx}`}
                                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300"
                                    >
                                      {st}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                            <div className="px-4 py-3.5 bg-slate-950/60 border-t border-slate-800 flex items-center justify-between gap-3">
                              <div>
                                {sav.regular > sav.discounted && (
                                  <div className="text-[11px] text-slate-500 line-through tabular-nums">
                                    {sav.regular} {effectiveCurrency}
                                  </div>
                                )}
                                <div className="text-lg font-extrabold text-emerald-400 tabular-nums">
                                  {sav.discounted} <span className="text-xs font-bold">{effectiveCurrency}</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => openPackageBookingModal(pkg)}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition-colors cursor-pointer"
                              >
                                {pickLang(
                                  'احجز الباقة كاملة',
                                  'Book Full Package',
                                  'Paket buchen',
                                  'Забронировать пакет'
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            )
          ) : (
            <>
              {(cityFilter !== 'all' ||
                categoryFilter !== 'all' ||
                searchQuery.trim() !== '' ||
                hasPlatformFiltersActive) &&
                activeTab === 'catalog' && (
                  <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs">
                    <div className="flex items-center gap-2 text-slate-300 flex-wrap">
                      <span>
                        {pickLang(
                          'نتائج التصفية:',
                          'Filtered results:',
                          'Gefilterte Ergebnisse:',
                          'Отфильтровано:'
                        )}
                      </span>
                      {cityFilter !== 'all' && (
                        <span className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 font-semibold">
                          {cityFilter}
                        </span>
                      )}
                      {categoryFilter !== 'all' && (
                        <span className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 font-semibold">
                          {resolveLocalizedCategoryLabel(categoryFilter)}
                        </span>
                      )}
                      {isPlatformScope && platformSortBy !== 'recommended' && (
                        <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 font-semibold">
                          {platformSortBy === 'price_asc'
                            ? pickLang('الأقل سعراً', 'Lowest price', 'Niedrigster Preis', 'Дешевле')
                            : platformSortBy === 'price_desc'
                              ? pickLang('الأعلى سعراً', 'Highest price', 'Höchster Preis', 'Дороже')
                              : platformSortBy === 'top_rated'
                                ? pickLang('الأعلى تقييماً', 'Top rated', 'Bestbewertet', 'Рейтинг')
                                : platformSortBy === 'offers_first'
                                  ? pickLang('أقوى الخصومات', 'Best discounts', 'Beste Angebote', 'Скидки')
                                  : pickLang('الأقصر مدة', 'Shortest duration', 'Kürzeste Dauer', 'Краткие')}
                        </span>
                      )}
                      <span className="font-mono text-slate-400">({filteredCatalog.length})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCityFilter('all');
                        setCategoryFilter('all');
                        setSearchQuery('');
                        setPlatformSortBy('recommended');
                        setPlatformTypeFilter('all');
                        setPlatformProviderFilter('all');
                        setPlatformMaxPrice('');
                      }}
                      className="text-cyan-400 hover:text-cyan-300 font-bold cursor-pointer"
                    >
                      {pickLang(
                        'العودة للمجموعات',
                        'Back to groups',
                        'Zurück zu Gruppen',
                        'К группам'
                      )}
                    </button>
                  </div>
                )}

              {filteredCatalog.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-xs text-slate-400 space-y-3">
                  <div>
                    {activeTab === 'favorites'
                      ? t(
                          'You have no saved favorites yet.',
                          'لم تضف أي أنشطة إلى مفضلتك بعد. اضغط على أيقونة القلب لحفظ التجارب التي تعجبك.'
                        )
                      : activeTab === 'offers'
                        ? t(
                            'No active seasonal offers match your filter right now.',
                            'لا توجد عروض موسمية نشطة مطابقة للبحث حالياً.'
                          )
                        : t(
                            'No published experiences match your search.',
                            'لا توجد أنشطة أو رحلات منشورة مطابقة للبحث حالياً.'
                          )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOfferTypeFilter('all');
                      setCategoryFilter('all');
                      setCityFilter('all');
                      setSearchQuery('');
                      setPlatformSortBy('recommended');
                      setPlatformTypeFilter('all');
                      setPlatformProviderFilter('all');
                      setPlatformMaxPrice('');
                      setActiveTab('catalog');
                    }}
                    className="px-4 py-2 rounded-lg bg-cyan-600 text-white font-bold"
                  >
                    {t('Explore All Experiences', 'استكشاف جميع الأنشطة')}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredCatalog.map((item) => renderCompactCatalogCard(item))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB: Collections (Curated Browse Groups — ordered & toggled by subscriber settings) */}
      {activeTab === 'collections' && (
        <div className="space-y-5">
          {orderedVisibleCollections.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-xs text-slate-400">
              {t('No collections available right now.', 'لا توجد مجموعات سياحية مفعلة حالياً.')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {orderedVisibleCollections.map((col) => {
                const included = catalogItems.filter((it) => col.activityIds.includes(it.id));
                return (
                  <div
                    key={col.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[16/9] bg-slate-950 relative overflow-hidden">
                        {col.coverUrl ? (
                          <img
                            src={col.coverUrl}
                            alt={col.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-slate-900 to-cyan-950/60 flex items-center justify-center">
                            <Layers className="w-10 h-10 text-cyan-400/60" />
                          </div>
                        )}
                      </div>
                      <div className="p-5 space-y-2.5">
                        <div className="text-[11px] text-cyan-400 font-medium">
                          {col.category} ·{' '}
                          <span className="tabular-nums">
                            {included.length} {t('experiences', 'أنشطة ورحلات')}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-white">{col.name}</h3>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {col.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-3 border-t border-slate-800 space-y-2">
                      <div className="text-[11px] text-slate-400 font-semibold">
                        {t(
                          'Experiences & Trips in this Collection:',
                          'الأنشطة والرحلات المصنفة في هذه المجموعة:'
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {included.map((inc) => {
                          const incTr = getTranslationRowsForItem(inc);
                          return (
                            <button
                              key={inc.id}
                              type="button"
                              onClick={() => openFocusedActivity(inc)}
                              className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-cyan-600/20 border border-slate-800 hover:border-cyan-500/40 text-xs text-cyan-300 font-semibold transition-colors cursor-pointer"
                            >
                              {getLocalizedField(inc, lang, 'name', incTr.row, incTr.enRow) || inc.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: Discounted Tour Packages (Sold together as one discounted package) */}
      {activeTab === 'packages' && (
        <div className="space-y-5">
          {activePackages.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-xs text-slate-400">
              {t('No discounted packages available right now.', 'لا توجد باقات سياحية مخفضة منشورة حالياً.')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activePackages.map((pkg) => {
                const sav = computePackageSavings(pkg, effectiveCurrency);
                const linkedItems = catalogItems.filter((it) => pkg.itemIds.includes(it.id));
                return (
                  <div
                    key={pkg.id}
                    className="bg-slate-900 border border-emerald-500/30 rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[16/9] bg-slate-950 relative overflow-hidden">
                        {pkg.coverUrl ? (
                          <img
                            src={pkg.coverUrl}
                            alt={pkg.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-slate-900 to-emerald-950/60 flex items-center justify-center">
                            <Package className="w-10 h-10 text-emerald-400/60" />
                          </div>
                        )}
                        {sav.savedPercent > 0 && (
                          <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold shadow-lg">
                            {pickLang(
                              `وفر ${sav.savedPercent}%`,
                              `Save ${sav.savedPercent}%`,
                              `${sav.savedPercent}% sparen`,
                              `Скидка ${sav.savedPercent}%`
                            )}
                          </span>
                        )}
                      </div>
                      <div className="p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-400 font-semibold">
                          <span>
                            {pkg.city} · {pkg.durationLabel}
                          </span>
                          {pkg.sharedTransport && (
                            <span>
                              {pkg.sharedTransportVehicle ||
                                pickLang('يشمل نقل مشترك', 'Shared transfer', 'Inkl. Transfer', 'Трансфер')}
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-white">{pkg.title}</h3>
                        <p className="text-xs text-slate-400 leading-relaxed">{pkg.description}</p>

                        <div className="pt-1 space-y-2">
                          <div className="text-[11px] text-slate-400 font-semibold">
                            {t('Included in this discounted package:', 'تشمل هذه الباقة المخفضة:')}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {linkedItems.map((inc) => {
                              const incTr = getTranslationRowsForItem(inc);
                              return (
                                <button
                                  key={`pkg-tab-inc-${pkg.id}-${inc.id}`}
                                  type="button"
                                  onClick={() => openFocusedActivity(inc)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-cyan-600/20 border border-slate-800 hover:border-cyan-500/40 text-xs text-cyan-300 font-semibold transition-colors cursor-pointer"
                                >
                                  {getLocalizedField(inc, lang, 'name', incTr.row, incTr.enRow) ||
                                    inc.name}
                                </button>
                              );
                            })}
                            {(pkg.customIncludedTitles || []).map((stopTitle, sIdx) => (
                              <span
                                key={`pkg-tab-stop-${pkg.id}-${sIdx}`}
                                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 font-medium"
                              >
                                {stopTitle}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 py-4 bg-slate-950/70 border-t border-slate-800 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-[11px] text-slate-400">
                          {t('Total package price per guest', 'سعر الباقة المخفض للفرد')}
                        </div>
                        <div className="flex items-baseline gap-2 mt-0.5">
                          <span className="text-xl font-extrabold text-emerald-400 tabular-nums">
                            {sav.discounted} {effectiveCurrency}
                          </span>
                          {sav.regular > sav.discounted && (
                            <span className="text-xs text-slate-500 line-through tabular-nums">
                              {sav.regular} {effectiveCurrency}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openPackageBookingModal(pkg)}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition-colors cursor-pointer"
                      >
                        {pickLang(
                          'احجز الباقة كاملة',
                          'Book Full Package',
                          'Paket buchen',
                          'Забронировать пакет'
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: My Bookings & Voucher Tracking (Verified Personal Access Only!) */}
      {activeTab === 'my_bookings' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <span>
                  {t(
                    'My Bookings & Ticket Tracking (Privacy Protected)',
                    'حجوزاتي وتتبع التذاكر (خصوصية محمية)'
                  )}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                {t(
                  'Only your verified bookings appear here. Guest lookup requires both your registered phone and booking code.',
                  'تظهر هنا حجوزاتك الشخصية فقط. للبحث عن حجز مسجّل كضيف، يرجى إدخال رقم الهاتف وكود الحجز معاً للتحقق.'
                )}
              </p>
            </div>

            <form
              onSubmit={handleVerifyGuestLookup}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            >
              <input
                type="text"
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                placeholder={t('Registered phone', 'رقم الهاتف المسجل')}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder={t('Booking code (ZN-...)', 'كود الحجز (مثل ZN-...)')}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold whitespace-nowrap disabled:opacity-50"
              >
                {lookupLoading
                  ? t('Checking...', 'جاري البحث...')
                  : t('Verify & View', 'تحقق وعرض الحجز')}
              </button>
            </form>
          </div>

          {lookupFeedback && (
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-700/40 text-xs text-amber-300">
              {lookupFeedback}
            </div>
          )}

          {bookingActionNotice && (
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-700/40 text-xs text-emerald-300 flex items-center justify-between gap-2">
              <span>{bookingActionNotice}</span>
              <button
                type="button"
                onClick={() => setBookingActionNotice(null)}
                className="text-emerald-300 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="space-y-3">
            {matchedCustomerBookings.act.length === 0 &&
            matchedCustomerBookings.trip.length === 0 ? (
              <div className="p-10 text-center border border-dashed border-slate-800 rounded-xl text-xs text-slate-400 space-y-2">
                <div>
                  {t(
                    'No matching bookings yet. Enter your phone + booking code above or explore activities.',
                    'لا توجد حجوزات مطابقة لحسابك الحالي بعد، أو أدخل رقم الهاتف + كود الحجز أعلاه للتحقق من تذكرتك.'
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('catalog')}
                  className="px-4 py-2 rounded-lg bg-cyan-600 text-white font-bold"
                >
                  {t('Browse Activities & Book', 'تصفح الأنشطة واحجز الآن')}
                </button>
              </div>
            ) : (
              <>
                {matchedCustomerBookings.act.map((bk) => {
                  const linkedRequests = mergedInTripRequests.filter(
                    (r) =>
                      r.linkedBookingId === bk.id ||
                      (r.linkedBookingCode &&
                        r.linkedBookingCode.toLowerCase() === bk.bookingCode.toLowerCase())
                  );
                  const duringAddons = linkedRequests.flatMap((r) => r.items);
                  const allCheckout = (bk.selectedPaidAddons || []).filter(
                    (a) => a.stage !== 'during_trip'
                  );
                  const allDuring =
                    duringAddons.length > 0
                      ? duringAddons
                      : (bk.selectedPaidAddons || []).filter((a) => a.stage === 'during_trip');
                  const addonsSumEGP = [...allCheckout, ...allDuring].reduce(
                    (s, a) => s + a.unitPriceEGP * a.quantity,
                    0
                  );
                  const addonsSumEUR = [...allCheckout, ...allDuring].reduce(
                    (s, a) => s + a.unitPriceEUR * a.quantity,
                    0
                  );
                  const bkCompleted = isActivityBookingCompleted(bk);
                  const bkReviewed = reviewedBookingCodeSet.has(
                    bk.bookingCode.trim().toLowerCase()
                  );
                  const canModify =
                    !bkCompleted &&
                    (bk.status === 'pending_approval' || bk.status === 'approved') &&
                    bk.tripDate >= getTodayIso();

                  const targetActivity = activities.find((a) => a.id === bk.activityId);
                  const refundPreview = evaluateCancellationRefund({
                    policy: targetActivity?.cancellationPolicy,
                    tripDate: bk.tripDate,
                    slotLabel: bk.slotLabel,
                    paidAmountEGP:
                      bk.paymentStatus === 'paid'
                        ? bk.totalPriceEGP
                        : bk.paymentStatus === 'deposit'
                          ? bk.depositAmountEGP ?? Math.round((bk.totalPriceEGP || 0) * 0.3)
                          : 0,
                    paidAmountEUR:
                      bk.paymentStatus === 'paid'
                        ? bk.totalPriceEUR
                        : bk.paymentStatus === 'deposit'
                          ? bk.depositAmountEUR ?? Number(((bk.totalPriceEUR || 0) * 0.3).toFixed(2))
                          : 0
                  });

                  const driverMeta = resolveDriverVehicleForBooking(bk.id, bk.customerName);
                  const deadlineHours = Math.max(
                    1,
                    Math.round((bk.deadlineMinutesRemaining || 240) / 60)
                  );

                  return (
                    <div
                      key={bk.id}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2.5 flex-wrap text-xs">
                            <span className="font-mono font-bold text-cyan-300">
                              #{bk.bookingCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-white">{bk.activityName}</span>
                            {bk.bookingMode === 'private_group' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-amber-300 font-semibold">
                                  {t('Private Charter', 'حجز خاص')}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-semibold ${
                                bkCompleted
                                  ? 'text-cyan-300'
                                  : bk.status === 'approved'
                                    ? 'text-emerald-400'
                                    : bk.status === 'rejected' || bk.status === 'auto_cancelled'
                                      ? 'text-rose-400'
                                      : 'text-amber-300'
                              }`}
                            >
                              {bkCompleted
                                ? t('Completed', 'مكتمل (تم التنفيذ)')
                                : bk.status === 'approved'
                                  ? t('Confirmed', 'حجز مؤكد')
                                  : bk.status === 'rejected'
                                    ? t('Rejected', 'مرفوض')
                                    : bk.status === 'auto_cancelled'
                                      ? t('Cancelled', 'ملغى')
                                      : t('Pending Approval', 'قيد التأكيد')}
                            </span>
                            {bk.paymentMethod && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-400">
                                  {bk.paymentMethod === 'online_card'
                                    ? bk.cardLast4
                                      ? `${t('Card', 'بطاقة')} •••• ${bk.cardLast4}`
                                      : t('Online Card', 'دفع إلكتروني')
                                    : bk.paymentMethod === 'deposit'
                                      ? pickLang(
                                          `دفع عربون (${DEFAULT_DEPOSIT_PERCENT}%)`,
                                          `Deposit (${DEFAULT_DEPOSIT_PERCENT}%)`,
                                          `Anzahlung (${DEFAULT_DEPOSIT_PERCENT}%)`,
                                          `Предоплата (${DEFAULT_DEPOSIT_PERCENT}%)`
                                        )
                                      : t('Cash on Pickup', 'دفع عند التحرك')}
                                </span>
                              </>
                            )}
                            {bk.promoCode && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-300 font-mono text-[11px]">
                                  {bk.promoCode}
                                </span>
                              </>
                            )}
                          </div>

                          <div className="text-xs text-slate-400 flex items-center gap-3 flex-wrap">
                            <span className="font-mono tabular-nums">{formatDateDDMMYYYY(bk.tripDate)}</span>
                            <span>{bk.slotLabel}</span>
                            <span>{bk.pickupLocation}</span>
                            {bk.status === 'pending_approval' && !bkCompleted && (
                              <span className="text-amber-300/90 text-[11px]">
                                {pickLang(
                                  `مهلة اعتماد المزود: حتى ${deadlineHours} ساعات`,
                                  `Provider response SLA: ~${deadlineHours}h`,
                                  `Antwortzeit des Anbieters: ca. ${deadlineHours} Std.`,
                                  `Ответ организатора: до ${deadlineHours} ч.`
                                )}
                              </span>
                            )}
                          </div>

                          {bk.paymentMethod === 'deposit' &&
                            ((bk.depositAmountEGP || 0) > 0 || (bk.depositAmountEUR || 0) > 0) && (
                              <div className="text-[11px] text-amber-200/90 font-mono tabular-nums">
                                {t('Deposit paid:', 'العربون:')}{' '}
                                {bk.customerType === 'egyptian'
                                  ? `${(bk.depositAmountEGP || 0).toLocaleString()} ج.م`
                                  : `€ ${(bk.depositAmountEUR || 0).toFixed(2)}`}{' '}
                                · {t('Remaining at pickup:', 'المتبقي عند التنفيذ:')}{' '}
                                {bk.customerType === 'egyptian'
                                  ? `${(bk.remainingAmountEGP || 0).toLocaleString()} ج.م`
                                  : `€ ${(bk.remainingAmountEUR || 0).toFixed(2)}`}
                              </div>
                            )}

                          {driverMeta && (
                            <div className="text-[11px] text-cyan-300 flex items-center gap-2 flex-wrap">
                              <Car className="w-3.5 h-3.5 shrink-0" />
                              {driverMeta.mission && (
                                <span className="font-semibold">
                                  {getDriverMissionLabel(driverMeta.mission.status)}
                                </span>
                              )}
                              {driverMeta.mission?.assignedDriverName && (
                                <span>
                                  · {t('Driver:', 'السائق:')}{' '}
                                  {driverMeta.mission.assignedDriverName}
                                </span>
                              )}
                              {driverMeta.vehicle && (
                                <span>
                                  · {LOGISTICS_CATEGORY_LABELS[driverMeta.vehicle.category]} (
                                  {driverMeta.vehicle.plateOrCode})
                                </span>
                              )}
                            </div>
                          )}

                          {allDuring.length > 0 && (
                            <div className="text-[11px] text-amber-300">
                              {t('During-trip add-ons:', 'إضافات أثناء التجربة:')}{' '}
                              {allDuring.map((a) => `${a.title} (×${a.quantity})`).join(' · ')}
                            </div>
                          )}

                          {(bk.status === 'rejected' || bk.status === 'auto_cancelled') && (
                            <div className="text-[11px] text-rose-300 pt-1 space-y-0.5">
                              {bk.rejectionReason && (
                                <div>
                                  {t('Reason:', 'السبب:')} {bk.rejectionReason}
                                </div>
                              )}
                              {renderPaidRefundLabel(
                                bk.refundStatus,
                                bk.refundAmountEGP,
                                bk.refundAmountEUR,
                                bk.customerType
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="text-left font-mono tabular-nums ml-2">
                            <span className="block text-[10px] text-slate-400">
                              {t('Total', 'الإجمالي النهائي')}
                            </span>
                            <span className="text-sm font-bold text-emerald-300">
                              {bk.customerType === 'egyptian'
                                ? `${bk.totalPriceEGP.toLocaleString()} ج.م`
                                : `€ ${bk.totalPriceEUR.toFixed(2)}`}
                            </span>
                          </div>

                          {canModify && onRescheduleCustomerBooking && (
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleTargetId(bk.id);
                                setRescheduleDate(bk.tripDate);
                                setRescheduleSlot(bk.slotLabel);
                                setRescheduleError(null);
                              }}
                              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold whitespace-nowrap"
                            >
                              {t('Reschedule', 'تعديل الموعد')}
                            </button>
                          )}

                          {canModify && onCancelCustomerBooking && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmCancelId(confirmCancelId === bk.id ? null : bk.id)
                              }
                              className="px-3 py-2 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 border border-rose-800/50 text-rose-300 text-xs font-semibold whitespace-nowrap"
                            >
                              {t('Cancel', 'إلغاء الحجز')}
                            </button>
                          )}

                          {bkCompleted ? (
                            bkReviewed ? (
                              <span className="px-3 py-2 rounded-lg bg-emerald-950/50 border border-emerald-800/40 text-emerald-300 text-xs font-semibold whitespace-nowrap">
                                {t('✓ Reviewed', '✓ تم التقييم')}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setRevBookingCode(bk.bookingCode);
                                  setRevName(bk.customerName || currentUser?.name || '');
                                  setRevPhone(bk.customerPhone || currentUser?.phone || '');
                                  setActiveTab('reviews');
                                }}
                                className="px-3 py-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Star className="w-3.5 h-3.5" />
                                <span>{t('Rate Experience', 'تقييم التجربة')}</span>
                              </button>
                            )
                          ) : (
                            <span className="text-[11px] text-slate-500 px-2 whitespace-nowrap">
                              {t('Rate after completion', 'التقييم بعد تأدية النشاط')}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setActiveVoucher({
                                documentKind: 'booking_ticket',
                                code: bk.bookingCode,
                                title: bk.activityName,
                                companyName: 'منصة SanoSa للأنشطة السياحية',
                                customerName: bk.customerName,
                                customerPhone: bk.customerPhone,
                                customerType: bk.customerType,
                                tripDate: bk.tripDate,
                                tripTime: bk.slotLabel,
                                pickupLocation: bk.pickupLocation,
                                guestsSummary: `${bk.adultsCount} بالغ · ${bk.childrenCount} طفل · ${bk.infantsCount} رضيع`,
                                statusLabel: bkCompleted
                                  ? 'مكتمل (تم التنفيذ)'
                                  : bk.status === 'approved'
                                    ? 'حجز مؤكد'
                                    : bk.status === 'auto_cancelled'
                                      ? 'حجز ملغى'
                                      : 'قيد التأكيد',
                                basePriceEGP: Math.max(0, bk.totalPriceEGP - addonsSumEGP),
                                basePriceEUR: Math.max(0, bk.totalPriceEUR - addonsSumEUR),
                                promoCode: bk.promoCode,
                                promoDiscountEGP: bk.promoDiscountEGP,
                                promoDiscountEUR: bk.promoDiscountEUR,
                                checkoutAddons: allCheckout,
                                duringTripAddons: allDuring,
                                totalEGP: bk.totalPriceEGP,
                                totalEUR: bk.totalPriceEUR,
                                depositAmountEGP: bk.depositAmountEGP,
                                depositAmountEUR: bk.depositAmountEUR,
                                remainingAmountEGP: bk.remainingAmountEGP,
                                remainingAmountEUR: bk.remainingAmountEUR,
                                refundSummary: bk.cancellationPolicySummary,
                                paymentMethodLabel:
                                  bk.paymentMethod === 'online_card'
                                    ? `بطاقة بنكية (${bk.cardLast4 ? `•••• ${bk.cardLast4}` : 'إلكتروني'})`
                                    : bk.paymentMethod === 'deposit'
                                      ? `عربون ${DEFAULT_DEPOSIT_PERCENT}%`
                                      : 'نقداً عند التحرك'
                              })
                            }
                            className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Ticket className="w-3.5 h-3.5" />
                            <span>{t('Ticket & Invoice', 'التذكرة والفاتورة')}</span>
                          </button>
                        </div>
                      </div>

                      {/* Inline Policy-Aware Cancel Confirmation Drawer */}
                      {confirmCancelId === bk.id && onCancelCustomerBooking && (
                        <div className="pt-3 border-t border-rose-900/40 bg-rose-950/20 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div className="space-y-1">
                            <div className="font-bold text-rose-200">
                              {t(
                                'Cancellation Policy Summary:',
                                'تفاصيل سياسة الإلغاء والاسترداد قبل التأكيد:'
                              )}
                            </div>
                            <div className="text-slate-300">
                              {bk.paymentStatus === 'pending'
                                ? t(
                                    'No online payment collected — free cancellation.',
                                    'لم يتم تحصيل مبلغ مسبقاً — إلغاء مجاني فوري.'
                                  )
                                : isRtl
                                  ? refundPreview.summaryAr
                                  : refundPreview.summaryEn}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                await onCancelCustomerBooking(bk.id, 'إلغاء بواسطة العميل');
                                setConfirmCancelId(null);
                                setBookingActionNotice(
                                  pickLang(
                                    `تم إلغاء الحجز #${bk.bookingCode} وفق السياسة المعلنة.`,
                                    `Booking #${bk.bookingCode} has been cancelled.`,
                                    `Buchung #${bk.bookingCode} wurde storniert.`,
                                    `Бронирование #${bk.bookingCode} отменено.`
                                  )
                                );
                              }}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold whitespace-nowrap"
                            >
                              {t('Confirm Cancel', 'تأكيد الإلغاء')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 whitespace-nowrap"
                            >
                              {t('Keep Booking', 'تراجع')}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Inline Reschedule Drawer with Real Slots */}
                      {rescheduleTargetId === bk.id && onRescheduleCustomerBooking && (
                        <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
                          {rescheduleError && (
                            <div className="text-rose-300 bg-rose-950/40 border border-rose-800/50 rounded-lg px-3 py-1.5">
                              {rescheduleError}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-slate-300 font-semibold">
                              {t('New Date & Slot:', 'اختر الموعد الجديد:')}
                            </span>
                            <select
                              value={rescheduleDate}
                              onChange={(e) => {
                                setRescheduleDate(e.target.value);
                                setRescheduleError(null);
                              }}
                              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                            >
                              {targetActivity?.bookingAvailabilitySlots &&
                              targetActivity.bookingAvailabilitySlots.length > 0
                                ? targetActivity.bookingAvailabilitySlots.map((av) => (
                                    <option key={getBookingAvailabilityEntryKey(av)} value={av.date}>
                                      {formatAvailabilitySlotDisplay(av, lang)}
                                    </option>
                                  ))
                                : (targetActivity
                                    ? getUpcomingSelectableDatesForItem(targetActivity)
                                    : [getTodayIso()]
                                  ).map((iso) => (
                                    <option key={iso} value={iso}>
                                      {formatDateDDMMYYYY(iso)}
                                    </option>
                                  ))}
                            </select>
                            {(() => {
                              const matchedResched = findMatchingAvailabilitySlot(
                                targetActivity?.bookingAvailabilitySlots,
                                rescheduleDate
                              );
                              if (matchedResched?.showTimeToClient === false) {
                                return (
                                  <span className="text-[11px] text-cyan-300 px-2">
                                    {t('Full schedule (no hour)', 'حجز بالموعد (بدون ساعة)')}
                                  </span>
                                );
                              }
                              const schedHours = matchedResched?.timeSlots || [];
                              if (schedHours.length > 0) {
                                return (
                                  <select
                                    value={rescheduleSlot}
                                    onChange={(e) => {
                                      setRescheduleSlot(e.target.value);
                                      setRescheduleError(null);
                                    }}
                                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                                  >
                                    {schedHours.map((hr) => (
                                      <option key={hr} value={hr}>
                                        {hr}
                                      </option>
                                    ))}
                                  </select>
                                );
                              }
                              if (targetActivity?.slots && targetActivity.slots.length > 0) {
                                return (
                                  <select
                                    value={rescheduleSlot}
                                    onChange={(e) => {
                                      setRescheduleSlot(e.target.value);
                                      setRescheduleError(null);
                                    }}
                                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                                  >
                                    {targetActivity.slots.map((s) => {
                                      const stats = computeRemainingSeatsForItem(
                                        targetActivity,
                                        rescheduleDate,
                                        s,
                                        s.timeLabel
                                      );
                                      return (
                                        <option key={s.id} value={s.timeLabel}>
                                          {s.timeLabel} (
                                          {stats.blocked
                                            ? t('Maintenance', 'صيانة')
                                            : !stats.opOk
                                              ? t('Closed', 'مغلق')
                                              : `${stats.remaining} ${t('seats', 'مقعد')}`}
                                          )
                                        </option>
                                      );
                                    })}
                                  </select>
                                );
                              }
                              return null;
                            })()}
                            <button
                              type="button"
                              onClick={async () => {
                                if (rescheduleDate < getTodayIso()) return;
                                const res = await onRescheduleCustomerBooking(
                                  bk.id,
                                  rescheduleDate,
                                  rescheduleSlot || bk.slotLabel
                                );
                                if (res && !res.ok) {
                                  setRescheduleError(
                                    res.error ||
                                      pickLang(
                                        'تعذر تعديل الموعد.',
                                        'Could not reschedule.',
                                        'Termin konnte nicht umgebucht werden.',
                                        'Не удалось перенести дату.'
                                      )
                                  );
                                  return;
                                }
                                setRescheduleTargetId(null);
                                setBookingActionNotice(
                                  pickLang(
                                    `تم تعديل موعد الحجز #${bk.bookingCode} إلى ${formatDateDDMMYYYY(rescheduleDate)} بنجاح.`,
                                    `Rescheduled #${bk.bookingCode} to ${formatDateDDMMYYYY(rescheduleDate)}.`,
                                    `Buchung #${bk.bookingCode} wurde auf ${formatDateDDMMYYYY(rescheduleDate)} umgebucht.`,
                                    `Бронирование #${bk.bookingCode} перенесено на ${formatDateDDMMYYYY(rescheduleDate)}.`
                                  )
                                );
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                            >
                              {t('Save New Slot', 'حفظ الموعد الجديد')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleTargetId(null);
                                setRescheduleError(null);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300"
                            >
                              {t('Cancel', 'إلغاء')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Trip Bookings Rendering (Full Cancel, Reschedule, Driver & Refund Parity) */}
                {matchedCustomerBookings.trip.map((tb) => {
                  const tbCompleted = isTripBookingCompleted(tb);
                  const tbReviewed = reviewedBookingCodeSet.has(
                    tb.bookingCode.trim().toLowerCase()
                  );
                  const canModifyTrip =
                    !tbCompleted &&
                    (tb.status === 'pending_approval' || tb.status === 'confirmed') &&
                    tb.departureDate >= getTodayIso();
                  const targetTrip = trips.find(
                    (t) => t.id === tb.activityId || t.name === tb.tripTitle
                  );
                  const refundPreview = evaluateCancellationRefund({
                    policy: targetTrip?.cancellationPolicy,
                    tripDate: tb.departureDate,
                    slotLabel: tb.departureTime,
                    paidAmountEGP:
                      tb.paymentStatus === 'paid'
                        ? tb.totalPriceEGP
                        : tb.paymentStatus === 'deposit'
                          ? tb.depositAmountEGP ?? Math.round((tb.totalPriceEGP || 0) * 0.3)
                          : 0,
                    paidAmountEUR:
                      tb.paymentStatus === 'paid'
                        ? tb.totalPriceEUR
                        : tb.paymentStatus === 'deposit'
                          ? tb.depositAmountEUR ?? Number(((tb.totalPriceEUR || 0) * 0.3).toFixed(2))
                          : 0
                  });
                  const driverMeta = resolveDriverVehicleForBooking(tb.id, tb.customerName);
                  const linkedRequests = mergedInTripRequests.filter(
                    (r) =>
                      r.linkedBookingId === tb.id ||
                      (r.linkedBookingCode &&
                        r.linkedBookingCode.toLowerCase() === tb.bookingCode.toLowerCase())
                  );
                  const duringAddons = linkedRequests.flatMap((r) => r.items);

                  return (
                    <div
                      key={tb.id}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2.5 flex-wrap text-xs">
                            <span className="font-mono font-bold text-cyan-300">
                              #{tb.bookingCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-white">{tb.tripTitle}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-semibold ${
                                tbCompleted
                                  ? 'text-cyan-300'
                                  : tb.status === 'confirmed'
                                    ? 'text-emerald-400'
                                    : tb.status === 'cancelled'
                                      ? 'text-rose-400'
                                      : 'text-amber-300'
                              }`}
                            >
                              {tbCompleted
                                ? t('Completed', 'مكتملة (تم التنفيذ)')
                                : tb.status === 'confirmed'
                                  ? t('Confirmed Trip', 'رحلة مؤكدة')
                                  : tb.status === 'cancelled'
                                    ? t('Cancelled', 'ملغاة')
                                    : t('Pending Confirmation', 'قيد التأكيد')}
                            </span>
                            {tb.paymentMethod && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-400">
                                  {tb.paymentMethod === 'online_card'
                                    ? tb.cardLast4
                                      ? `${t('Card', 'بطاقة')} •••• ${tb.cardLast4}`
                                      : t('Online Card', 'دفع إلكتروني')
                                    : tb.paymentMethod === 'deposit'
                                      ? pickLang(
                                          `دفع عربون (${DEFAULT_DEPOSIT_PERCENT}%)`,
                                          `Deposit (${DEFAULT_DEPOSIT_PERCENT}%)`,
                                          `Anzahlung (${DEFAULT_DEPOSIT_PERCENT}%)`,
                                          `Предоплата (${DEFAULT_DEPOSIT_PERCENT}%)`
                                        )
                                      : t('Cash on Pickup', 'دفع عند التحرك')}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 flex items-center gap-3 flex-wrap">
                            <span className="font-mono tabular-nums">{formatDateDDMMYYYY(tb.departureDate)}</span>
                            <span>{tb.departureTime}</span>
                            <span>{tb.transportInfo}</span>
                          </div>
                          {tb.paymentMethod === 'deposit' &&
                            ((tb.depositAmountEGP || 0) > 0 || (tb.depositAmountEUR || 0) > 0) && (
                              <div className="text-[11px] text-amber-200/90 font-mono tabular-nums">
                                {t('Deposit:', 'العربون:')}{' '}
                                {tb.customerType === 'egyptian'
                                  ? `${(tb.depositAmountEGP || 0).toLocaleString()} ج.م`
                                  : `€ ${(tb.depositAmountEUR || 0).toFixed(2)}`}{' '}
                                · {t('Remaining:', 'المتبقي:')}{' '}
                                {tb.customerType === 'egyptian'
                                  ? `${(tb.remainingAmountEGP || 0).toLocaleString()} ج.م`
                                  : `€ ${(tb.remainingAmountEUR || 0).toFixed(2)}`}
                              </div>
                            )}
                          {driverMeta && (
                            <div className="text-[11px] text-cyan-300 flex items-center gap-2 flex-wrap">
                              <Car className="w-3.5 h-3.5 shrink-0" />
                              {driverMeta.mission && (
                                <span className="font-semibold">
                                  {getDriverMissionLabel(driverMeta.mission.status)}
                                </span>
                              )}
                              {driverMeta.mission?.assignedDriverName && (
                                <span>
                                  · {t('Driver:', 'السائق:')}{' '}
                                  {driverMeta.mission.assignedDriverName}
                                </span>
                              )}
                              {driverMeta.vehicle && (
                                <span>
                                  · {LOGISTICS_CATEGORY_LABELS[driverMeta.vehicle.category]} (
                                  {driverMeta.vehicle.plateOrCode})
                                </span>
                              )}
                            </div>
                          )}
                          {duringAddons.length > 0 && (
                            <div className="text-[11px] text-amber-300">
                              {t('During-trip add-ons:', 'إضافات أثناء الرحلة:')}{' '}
                              {duringAddons.map((a) => `${a.title} (×${a.quantity})`).join(' · ')}
                            </div>
                          )}
                          {tb.status === 'cancelled' && (
                            <div className="text-[11px] text-rose-300 space-y-0.5">
                              {tb.rejectionReason && (
                                <div>
                                  {t('Reason:', 'السبب:')} {tb.rejectionReason}
                                </div>
                              )}
                              {renderPaidRefundLabel(
                                tb.refundStatus,
                                tb.refundAmountEGP,
                                tb.refundAmountEUR,
                                tb.customerType
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="text-left font-mono tabular-nums ml-2">
                            <span className="block text-[10px] text-slate-400">
                              {t('Total', 'الإجمالي')}
                            </span>
                            <span className="text-sm font-bold text-emerald-300">
                              {tb.customerType === 'egyptian'
                                ? `${tb.totalPriceEGP.toLocaleString()} ج.م`
                                : `€ ${tb.totalPriceEUR.toFixed(2)}`}
                            </span>
                          </div>

                          {canModifyTrip && onRescheduleTripBooking && (
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleTargetId(tb.id);
                                setRescheduleDate(tb.departureDate);
                                setRescheduleSlot(tb.departureTime);
                                setRescheduleError(null);
                              }}
                              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold whitespace-nowrap"
                            >
                              {t('Reschedule', 'تعديل الموعد')}
                            </button>
                          )}

                          {canModifyTrip && onCancelTripBooking && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmCancelId(confirmCancelId === tb.id ? null : tb.id)
                              }
                              className="px-3 py-2 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 border border-rose-800/50 text-rose-300 text-xs font-semibold whitespace-nowrap"
                            >
                              {t('Cancel', 'إلغاء الرحلة')}
                            </button>
                          )}

                          {tbCompleted ? (
                            tbReviewed ? (
                              <span className="px-3 py-2 rounded-lg bg-emerald-950/50 border border-emerald-800/40 text-emerald-300 text-xs font-semibold whitespace-nowrap">
                                {t('✓ Reviewed', '✓ تم التقييم')}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setRevBookingCode(tb.bookingCode);
                                  setRevName(tb.customerName || currentUser?.name || '');
                                  setRevPhone(tb.customerPhone || currentUser?.phone || '');
                                  setActiveTab('reviews');
                                }}
                                className="px-3 py-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Star className="w-3.5 h-3.5" />
                                <span>{t('Rate Trip', 'تقييم الرحلة')}</span>
                              </button>
                            )
                          ) : (
                            <span className="text-[11px] text-slate-500 px-2 whitespace-nowrap">
                              {t('Rate after completion', 'التقييم بعد إتمام الرحلة')}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setActiveVoucher({
                                documentKind: 'booking_ticket',
                                code: tb.bookingCode,
                                title: tb.tripTitle,
                                companyName: 'منصة SanoSa للرحلات السياحية',
                                customerName: tb.customerName,
                                customerPhone: tb.customerPhone,
                                customerType: tb.customerType,
                                tripDate: tb.departureDate,
                                tripTime: tb.departureTime,
                                pickupLocation: tb.transportInfo,
                                guestsSummary: `${tb.adultsCount} بالغ · ${tb.childrenCount} طفل · ${tb.infantsCount} رضيع`,
                                statusLabel: tbCompleted
                                  ? 'رحلة مكتملة'
                                  : tb.status === 'confirmed'
                                    ? 'رحلة مؤكدة'
                                    : tb.status === 'cancelled'
                                      ? 'رحلة ملغاة'
                                      : 'قيد المتابعة',
                                basePriceEGP: tb.totalPriceEGP,
                                basePriceEUR: tb.totalPriceEUR,
                                promoCode: tb.promoCode,
                                promoDiscountEGP: tb.promoDiscountEGP,
                                promoDiscountEUR: tb.promoDiscountEUR,
                                checkoutAddons: tb.selectedPaidAddons || [],
                                duringTripAddons: duringAddons,
                                totalEGP: tb.totalPriceEGP,
                                totalEUR: tb.totalPriceEUR,
                                depositAmountEGP: tb.depositAmountEGP,
                                depositAmountEUR: tb.depositAmountEUR,
                                remainingAmountEGP: tb.remainingAmountEGP,
                                remainingAmountEUR: tb.remainingAmountEUR,
                                refundSummary: tb.cancellationPolicySummary,
                                notes: tb.notes
                              })
                            }
                            className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Ticket className="w-3.5 h-3.5" />
                            <span>{t('Ticket & Invoice', 'التذكرة والفاتورة')}</span>
                          </button>
                        </div>
                      </div>

                      {confirmCancelId === tb.id && onCancelTripBooking && (
                        <div className="pt-3 border-t border-rose-900/40 bg-rose-950/20 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div className="space-y-1">
                            <div className="font-bold text-rose-200">
                              {t(
                                'Cancellation Policy Summary:',
                                'تفاصيل سياسة الإلغاء والاسترداد:'
                              )}
                            </div>
                            <div className="text-slate-300">
                              {tb.paymentStatus === 'pending'
                                ? t(
                                    'No online payment collected — free cancellation.',
                                    'لم يتم تحصيل مبلغ مسبقاً — إلغاء مجاني فوري.'
                                  )
                                : isRtl
                                  ? refundPreview.summaryAr
                                  : refundPreview.summaryEn}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                await onCancelTripBooking(tb.id, 'إلغاء بواسطة العميل');
                                setConfirmCancelId(null);
                                setBookingActionNotice(
                                  pickLang(
                                    `تم إلغاء حجز الرحلة #${tb.bookingCode}.`,
                                    `Trip booking #${tb.bookingCode} cancelled.`,
                                    `Reisebuchung #${tb.bookingCode} storniert.`,
                                    `Бронирование поездки #${tb.bookingCode} отменено.`
                                  )
                                );
                              }}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold whitespace-nowrap"
                            >
                              {t('Confirm Cancel', 'تأكيد الإلغاء')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 whitespace-nowrap"
                            >
                              {t('Keep Booking', 'تراجع')}
                            </button>
                          </div>
                        </div>
                      )}

                      {rescheduleTargetId === tb.id && onRescheduleTripBooking && (
                        <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
                          {rescheduleError && (
                            <div className="text-rose-300 bg-rose-950/40 border border-rose-800/50 rounded-lg px-3 py-1.5">
                              {rescheduleError}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-slate-300 font-semibold">
                              {t('New Date & Slot:', 'اختر الموعد الجديد:')}
                            </span>
                            <select
                              value={rescheduleDate}
                              onChange={(e) => {
                                setRescheduleDate(e.target.value);
                                setRescheduleError(null);
                              }}
                              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                            >
                              {targetTrip?.bookingAvailabilitySlots &&
                              targetTrip.bookingAvailabilitySlots.length > 0
                                ? targetTrip.bookingAvailabilitySlots.map((av) => (
                                    <option key={getBookingAvailabilityEntryKey(av)} value={av.date}>
                                      {formatAvailabilitySlotDisplay(av, lang)}
                                    </option>
                                  ))
                                : (targetTrip
                                    ? getUpcomingSelectableDatesForItem(targetTrip)
                                    : [getTodayIso()]
                                  ).map((iso) => (
                                    <option key={iso} value={iso}>
                                      {formatDateDDMMYYYY(iso)}
                                    </option>
                                  ))}
                            </select>
                            {targetTrip?.slots && targetTrip.slots.length > 0 && (
                              <select
                                value={rescheduleSlot}
                                onChange={(e) => {
                                  setRescheduleSlot(e.target.value);
                                  setRescheduleError(null);
                                }}
                                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                              >
                                {targetTrip.slots.map((s) => (
                                  <option key={s.id} value={s.timeLabel}>
                                    {s.timeLabel}
                                  </option>
                                ))}
                              </select>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                if (rescheduleDate < getTodayIso()) return;
                                const res = await onRescheduleTripBooking(
                                  tb.id,
                                  rescheduleDate,
                                  rescheduleSlot || tb.departureTime
                                );
                                if (res && !res.ok) {
                                  setRescheduleError(
                                    res.error ||
                                      pickLang(
                                        'تعذر تعديل الموعد.',
                                        'Could not reschedule.',
                                        'Termin konnte nicht umgebucht werden.',
                                        'Не удалось перенести дату.'
                                      )
                                  );
                                  return;
                                }
                                setRescheduleTargetId(null);
                                setBookingActionNotice(
                                  pickLang(
                                    `تم تعديل موعد الرحلة #${tb.bookingCode} بنجاح.`,
                                    `Trip #${tb.bookingCode} rescheduled.`,
                                    `Reise #${tb.bookingCode} wurde umgebucht.`,
                                    `Поездка #${tb.bookingCode} перенесена.`
                                  )
                                );
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                            >
                              {t('Save New Slot', 'حفظ الموعد الجديد')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleTargetId(null);
                                setRescheduleError(null);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300"
                            >
                              {t('Cancel', 'إلغاء')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB: Customer Reviews (Read All Before Booking · Write ONLY After Completion) */}
      {activeTab === 'reviews' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4 self-start">
            {eligibleReviewBookings.length > 0 ? (
              <form
                onSubmit={handleReviewSubmit}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                  <MessageSquarePlus className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white">
                    {t('Add Review for Completed Experience', 'أضف تقييمك لتجربة مكتملة')}
                  </h3>
                </div>

                {revSuccess && (
                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 text-xs text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{revSuccess}</span>
                  </div>
                )}

                {revError && (
                  <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs text-rose-300">
                    {revError}
                  </div>
                )}

                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    {t('Completed Booking *', 'اختر الحجز المكتمل (التجارب المؤداة فقط) *')}
                  </label>
                  <select
                    value={revBookingCode || eligibleReviewBookings[0]?.bookingCode || ''}
                    onChange={(e) => setRevBookingCode(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {eligibleReviewBookings.map((eb) => (
                      <option key={eb.bookingId} value={eb.bookingCode}>
                        #{eb.bookingCode} · {eb.targetTitle} ({formatDateDDMMYYYY(eb.tripDate)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">
                      {t('Name *', 'الاسم *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">
                      {t('Phone', 'رقم الهاتف المسجل')}
                    </label>
                    <input
                      type="text"
                      value={revPhone}
                      onChange={(e) => setRevPhone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    {t('Star Rating', 'التقييم بالنجوم')}
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRevRating(star)}
                        className={`p-2 rounded-lg border transition-colors ${
                          star <= revRating
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                            : 'bg-slate-950 border-slate-800 text-slate-500'
                        }`}
                      >
                        <Star className="w-4 h-4 fill-current" />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    {t('Your Comment *', 'تعليقك عن التجربة *')}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder={t(
                      'Share feedback on organization, crew, and gear...',
                      'شاركنا رأيك في التنظيم، الطاقم، والمعدات...'
                    )}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold disabled:opacity-50"
                >
                  {submittingReview
                    ? t('Publishing...', 'جاري التحقق والنشر...')
                    : t('Publish Verified Review', 'نشر التقييم الموثق')}
                </button>
              </form>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                  <Lock className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">
                    {t(
                      'Reviews Open After Completion',
                      'التقييم متاح بعد تأدية النشاط فقط'
                    )}
                  </h3>
                </div>

                {revSuccess && (
                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 text-xs text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{revSuccess}</span>
                  </div>
                )}

                <p className="text-xs text-slate-400 leading-relaxed">
                  {t(
                    'To protect authenticity, reviews can only be submitted after your activity or trip has been completed and confirmed.',
                    'لضمان مصداقية الآراء، لا يُسمح بإرسال تقييم قبل استكمال النشاط أو الرحلة وتأكيد تأديتها من قِبل الشركة أو الطاقم. يمكنك تصفح تقييمات العملاء السابقين في القائمة المقابلة أو داخل صفحة كل نشاط قبل الحجز.'
                  )}
                </p>

                {viewerCompletedBookings.length > 0 && (
                  <div className="bg-emerald-950/30 border border-emerald-800/40 rounded-xl p-3 text-xs text-emerald-300">
                    {t(
                      'You have reviewed all of your completed bookings.',
                      'تم إرسال تقييمك لجميع حجوزاتك المكتملة حالياً.'
                    )}
                  </div>
                )}

                <form
                  onSubmit={handleVerifyReviewBooking}
                  className="pt-3 border-t border-slate-800 space-y-2.5"
                >
                  <div className="text-[11px] font-semibold text-slate-300">
                    {t(
                      'Completed a trip already? Verify phone + code to unlock:',
                      'هل أتممت نشاطاً أو رحلة مسبقاً؟ تحقق برقم الهاتف وكود الحجز لفتح التقييم:'
                    )}
                  </div>
                  <input
                    type="text"
                    value={revVerifyPhone}
                    onChange={(e) => setRevVerifyPhone(e.target.value)}
                    placeholder={t('Registered phone', 'رقم الهاتف المسجّل بالحجز')}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
                  />
                  <input
                    type="text"
                    value={revVerifyCode}
                    onChange={(e) => setRevVerifyCode(e.target.value)}
                    placeholder={t('Ticket code (TR-5107 or ZN-...)', 'كود التذكرة (مثل TR-5107 أو ZN-...)')}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
                  />
                  {revVerifyNotice && (
                    <div className="p-2.5 rounded-lg bg-amber-950/40 border border-amber-700/40 text-[11px] text-amber-300">
                      {revVerifyNotice}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold"
                  >
                    {t('Verify Completion', 'التحقق من استكمال الحجز')}
                  </button>
                </form>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span>
                {t(
                  'Verified Guest Reviews (Visible before booking)',
                  'آراء وتقييمات العملاء السابقين (متاحة للمعاينة قبل الحجز)'
                )}
              </span>
              <span className="font-mono tabular-nums">
                {reviews.length} {t('reviews', 'تقييم')}
              </span>
            </div>
            {reviews.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400">
                {t('No reviews yet.', 'لا توجد تقييمات مضافة بعد.')}
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-white">{rev.customerName}</span>
                        {rev.verifiedBookingCode && (
                          <span className="text-[10px] text-emerald-400 font-semibold">
                            · {t('Verified guest', 'تجربة منفّذة وموثقة')}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-cyan-400">{rev.targetTitle}</div>
                    </div>
                    <div className="text-xs font-mono text-amber-300 tabular-nums">
                      {'★'.repeat(rev.rating)}
                      {'☆'.repeat(5 - rev.rating)} ·{' '}
                      <span className="text-slate-500">{rev.createdAt}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: Customer Account, Cancellation Policies & Help */}
      {activeTab === 'account' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
              <div className="w-11 h-11 rounded-full bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 flex items-center justify-center font-bold text-sm">
                {currentUser?.avatarInitials || 'ع'}
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  {currentUser?.name || t('Guest', 'ضيف المتجر')}
                </h2>
                <p className="text-xs text-slate-400">
                  {currentUser?.tier || t('Customer Account', 'حساب عميل / سائح')}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-2 border-b border-slate-800/70">
                <span className="text-slate-400">
                  {t('Registered Nationality:', 'الجنسية المسجّلة:')}
                </span>
                <span className="text-white font-semibold">
                  {getNationalityDisplayLabel(currentUser?.nationality, lang)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-800/70 gap-3">
                <span className="text-slate-400">{t('Language', 'لغة العميل:')}</span>
                <div className="flex items-center gap-2">
                  <span className="text-cyan-300 font-semibold">
                    {getCustomerLanguageLabel(normalizeCustomerLanguage(lang), lang)}
                  </span>
                  <select
                    value={normalizeCustomerLanguage(lang)}
                    onChange={(e) => setLang(e.target.value as CustomerLanguageCode)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] font-semibold text-white focus:outline-none focus:border-cyan-500"
                    title={t('Language', 'تغيير لغة العرض')}
                  >
                    {ALL_CUSTOMER_LANGUAGE_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.nativeLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800/70">
                <span className="text-slate-400">
                  {t('Automatic Pricing Tier:', 'شريحة التسعير التلقائية:')}
                </span>
                <span className="text-emerald-300 font-semibold">
                  {pricingAudience === 'egyptian'
                    ? t('Egyptian Rate Only (EGP)', 'السعر المصري فقط (جنيه مصري)')
                    : t('Foreigner Rate Only (€ EUR)', 'السعر الأجنبي فقط (يورو €)')}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800/70">
                <span className="text-slate-400">
                  {t('Account Scope:', 'نطاق الحساب:')}
                </span>
                <span className="text-cyan-300 font-semibold">
                  {customerScope === 'company'
                    ? `${t('Company Client', 'عميل شركة')} (${currentUser?.registeredCompanyName || ''})`
                    : t(
                        'Platform Client (All companies)',
                        'عميل منصة (جميع الشركات حسب قنوات النشر)'
                      )}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800/70">
                <span className="text-slate-400">{t('Phone:', 'رقم الهاتف:')}</span>
                <span className="text-white font-mono tabular-nums">
                  {currentUser?.phone || t('Not set', 'غير مسجل')}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800/70">
                <span className="text-slate-400">{t('Favorites:', 'المفضلات المحفوظة:')}</span>
                <span className="text-rose-300 font-mono font-bold tabular-nums">
                  {favoriteIds.length}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-400">
                  {t('My Bookings:', 'حجوزاتي المسجلة:')}
                </span>
                <span className="text-cyan-300 font-mono font-bold tabular-nums">
                  {matchedCustomerBookings.act.length + matchedCustomerBookings.trip.length}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 text-xs">
            {siteSettings && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-3">
                  {siteSettings.logoUrl && (
                    <img
                      src={siteSettings.logoUrl}
                      alt={siteSettings.siteName}
                      className="w-10 h-10 rounded-lg object-contain bg-white p-0.5 border border-slate-700 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {siteSettings.siteName}
                    </div>
                    {siteSettings.domain && (
                      <div className="text-[11px] font-mono text-cyan-300 truncate" dir="ltr">
                        {siteSettings.domain}
                      </div>
                    )}
                  </div>
                </div>
                {siteSettings.sitePolicy && (
                  <p className="text-slate-300 leading-relaxed">
                    <strong className="text-cyan-300">
                      {t('Site Policy:', 'سياسة الموقع العامة:')}{' '}
                    </strong>
                    {siteSettings.sitePolicy}
                  </p>
                )}
                {siteSettings.cancellationPolicySummary && (
                  <p className="text-slate-300 leading-relaxed">
                    <strong className="text-emerald-300">
                      {t('Site Cancellation Policy:', 'سياسة الإلغاء بالموقع:')}{' '}
                    </strong>
                    {siteSettings.cancellationPolicySummary}
                  </p>
                )}
                {siteSettings.privacyPolicySummary && (
                  <p className="text-slate-400 leading-relaxed">
                    <strong className="text-slate-200">
                      {t('Privacy Policy:', 'سياسة الخصوصية:')}{' '}
                    </strong>
                    {siteSettings.privacyPolicySummary}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>
                  {t(
                    'Cancellation Policies & Refund Tiers',
                    'سياسات الإلغاء، الاسترداد المالي، والخصوصية'
                  )}
                </span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="bg-slate-950 border border-emerald-800/40 rounded-xl p-3">
                  <div className="font-bold text-emerald-300">
                    {t('24h+ Before Trip', 'قبل 24 ساعة فأكثر')}
                  </div>
                  <div className="text-slate-300 mt-1">
                    {t('100% Full Refund', 'استرداد كامل بنسبة 100%')}
                  </div>
                </div>
                <div className="bg-slate-950 border border-amber-800/40 rounded-xl p-3">
                  <div className="font-bold text-amber-300">
                    {t('12h – 24h Before', 'قبل 12 إلى 24 ساعة')}
                  </div>
                  <div className="text-slate-300 mt-1">
                    {t('50% Partial Refund', 'استرداد جزئي بنسبة 50%')}
                  </div>
                </div>
                <div className="bg-slate-950 border border-rose-800/40 rounded-xl p-3">
                  <div className="font-bold text-rose-300">
                    {t('Under 12h', 'أقل من 12 ساعة')}
                  </div>
                  <div className="text-slate-300 mt-1">
                    {t('Non-refundable', 'غير قابل للاسترداد')}
                  </div>
                </div>
              </div>

              <ul className={`space-y-2 text-slate-300 leading-relaxed list-disc ${isRtl ? 'pr-4' : 'pl-4'}`}>
                <li>
                  <strong>{t('Instant Reschedule:', 'تعديل مرن:')}</strong>{' '}
                  {t(
                    'Reschedule confirmed or pending bookings from "My Bookings" subject to operating days and seat availability.',
                    'يمكنك تعديل موعد حجزك أو إلغاؤه مباشرة من تبويب «حجوزاتي وتذاكري» مع معاينة الاسترداد قبل التأكيد.'
                  )}
                </li>
                <li>
                  <strong>{t('Strict Privacy:', 'خصوصية التذاكر:')}</strong>{' '}
                  {t(
                    'Card details are never stored; only verified phone + code holders can view guest tickets.',
                    'لا تُخزّن بيانات البطاقة الكاملة أبداً، وتُحمى التذاكر بمطابقة الهاتف وكود الحجز معاً.'
                  )}
                </li>
              </ul>
            </div>

            {/* Direct Customer Support Form */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const subj = supportSubject.trim();
                const msg = supportMessage.trim();
                if (!subj || !msg || submittingSupport) return;
                setSubmittingSupport(true);
                const draftInquiry: CustomerSupportInquiry = {
                  id: `SUP-${Date.now().toString(36).toUpperCase()}`,
                  customerId: currentUser?.id || '',
                  customerName: currentUser?.name || customerName || '',
                  customerPhone: currentUser?.phone || customerPhone || '',
                  subject: subj,
                  message: msg,
                  status: 'open',
                  createdAt: new Date().toISOString()
                };
                let savedInquiry = draftInquiry;
                try {
                  const res = await fetch('/api/public/support-inquiries', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(draftInquiry)
                  });
                  if (res.ok) {
                    const json = (await res.json()) as { inquiry?: CustomerSupportInquiry };
                    if (json?.inquiry?.id) {
                      savedInquiry = json.inquiry;
                    }
                  }
                } catch {
                  // saved locally via onSubmitSupportInquiry
                }
                setLocalSupportInquiries((prev) => [
                  savedInquiry,
                  ...prev.filter((item) => item.id !== savedInquiry.id)
                ]);
                onSubmitSupportInquiry?.(savedInquiry);
                setSupportSubject('');
                setSupportMessage('');
                setSubmittingSupport(false);
                setSupportSentNotice(
                  t(
                    'Your inquiry has been saved! Our 7-day support team will reply via WhatsApp shortly.',
                    'تم حفظ طلبك في قاعدة البيانات بنجاح! سيتواصل معك فريق دعم العملاء عبر الواتساب خلال دقائق.'
                  )
                );
                setTimeout(() => setSupportSentNotice(null), 5000);
              }}
              className="pt-4 border-t border-slate-800 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-cyan-400" />
                  <span>{t('Need Help? Contact Support', 'تواصل مع خدمة العملاء (7 أيام)')}</span>
                </span>
                <span className="font-mono text-[11px] text-cyan-300">+20 100 000 0000</span>
              </div>

              {supportSentNotice && (
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px]">
                  {supportSentNotice}
                </div>
              )}

              <input
                type="text"
                required
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                placeholder={t(
                  'Subject or booking code (optional)',
                  'الموضوع أو رقم الحجز (مثال: ZN-...)'
                )}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
              <textarea
                rows={2}
                required
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                placeholder={t('How can we help?', 'كيف يمكننا مساعدتك في حجزك أو رحلتك؟')}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
              <button
                type="submit"
                disabled={submittingSupport}
                className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white font-bold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {submittingSupport
                    ? t('Saving...', 'جاري الحفظ...')
                    : t('Send Support Request', 'إرسال طلب الدعم')}
                </span>
              </button>
            </form>

            {visibleSupportInquiries.length > 0 && (
              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                <div className="text-[11px] font-bold text-slate-300">
                  {t('Saved Support Requests', 'طلبات الدعم المسجلة')} ({visibleSupportInquiries.length})
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {visibleSupportInquiries.slice(0, 5).map((inq) => (
                    <div
                      key={inq.id}
                      className="rounded-lg bg-slate-950/80 border border-slate-800 px-3 py-2 text-[11px] flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-200 truncate">{inq.subject}</div>
                        <div className="text-slate-400 line-clamp-2">{inq.message}</div>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-cyan-300">
                        {inq.status === 'resolved'
                          ? t('Resolved', 'مغلق')
                          : inq.status === 'in_progress'
                            ? t('In Progress', 'قيد المتابعة')
                            : t('Open', 'مفتوح')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
        </>
      )}

      {/* Rich Experience PDP & Direct Booking Modal */}
      {selectedItem && (() => {
        const selectedTrRows = getTranslationRowsForItem(selectedItem);
        const selectedPolicy = getLocalizedCancellationPolicy(
          selectedItem.cancellationPolicy,
          lang,
          selectedTrRows.row,
          selectedTrRows.enRow
        );
        const selectedLocation = getLocalizedLocation(
          selectedItem,
          lang,
          selectedTrRows.row,
          selectedTrRows.enRow
        );
        const selectedName =
          getLocalizedField(selectedItem, lang, 'name', selectedTrRows.row, selectedTrRows.enRow) ||
          selectedItem.name;
        const selectedDescription =
          getLocalizedField(
            selectedItem,
            lang,
            'description',
            selectedTrRows.row,
            selectedTrRows.enRow
          ) || selectedItem.description;
        const selectedItinerary = getLocalizedItinerary(
          selectedItem.location?.itinerary,
          lang,
          selectedTrRows.row,
          selectedTrRows.enRow
        );
        const selectedPaidAddons = getLocalizedPaidAddons(
          selectedItem.inclusions?.paidAddons,
          lang,
          selectedTrRows.row,
          selectedTrRows.enRow
        );
        return (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs text-cyan-400">
                  {selectedLocation.city || selectedItem.location?.city} ·{' '}
                  {formatDurationText(selectedItem.duration)} ·{' '}
                  {selectedPolicy.name ||
                    t('Free cancellation up to 24h', 'إلغاء مجاني حتى 24 ساعة')}
                </div>
                <h3 className="text-xl font-bold text-white mt-1">
                  {selectedName}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {onToggleFavorite && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(selectedItem.id)}
                    className={`p-2 rounded-lg border transition-colors ${
                      favoriteIds.includes(selectedItem.id)
                        ? 'bg-rose-600/20 border-rose-500/40 text-rose-400'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-rose-400'
                    }`}
                    title={t('Save to Favorites', 'حفظ في المفضلة')}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        favoriteIds.includes(selectedItem.id) ? 'fill-current' : ''
                      }`}
                    />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCardHolder('');
                    setCardNumber('');
                    setCardExpiry('');
                    setCardCvv('');
                    setSelectedItem(null);
                  }}
                  className="text-slate-400 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 6 cols: Gallery, Itinerary, Safety, Equipment, Reviews */}
              <div className="lg:col-span-6 space-y-4">
                {selectedMediaList.length > 0 && (
                  <div className="space-y-2.5 zanoza-media-overlay">
                    <div className="aspect-[16/9] bg-slate-950 rounded-xl overflow-hidden border border-slate-800 relative">
                      {activeMedia?.type === 'video' ? (
                        (() => {
                          const ytEmbed = extractYouTubeEmbedUrl(
                            activeMedia.youtubeUrl || activeMedia.url
                          );
                          if (ytEmbed) {
                            return (
                              <iframe
                                src={ytEmbed}
                                title={activeMedia.title || selectedItem.name}
                                className="w-full h-full border-0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                              />
                            );
                          }
                          if (activeMedia.url) {
                            return (
                              <video
                                controls
                                src={activeMedia.url}
                                className="w-full h-full object-cover"
                              />
                            );
                          }
                          return (
                            <div className="w-full h-full flex items-center justify-center text-xs text-slate-300">
                              {activeMedia.title || selectedItem.name}
                            </div>
                          );
                        })()
                      ) : activeMedia?.type === 'image' &&
                        activeMedia.url &&
                        !brokenImageIds[`modal-${activeMedia.id}`] ? (
                        <img
                          src={activeMedia.url}
                          alt={selectedItem.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImageIds((prev) => ({
                              ...prev,
                              [`modal-${activeMedia.id}`]: true
                            }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-slate-300">
                          {activeMedia?.title || selectedItem.name}
                        </div>
                      )}

                      {selectedMediaList.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveMediaIndex(
                                (activeMediaIndex - 1 + selectedMediaList.length) %
                                  selectedMediaList.length
                              )
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-slate-950/80 hover:bg-cyan-600 text-white border border-white/20 flex items-center justify-center cursor-pointer"
                            aria-label={t('Previous', 'السابق')}
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveMediaIndex(
                                (activeMediaIndex + 1) % selectedMediaList.length
                              )
                            }
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-slate-950/80 hover:bg-cyan-600 text-white border border-white/20 flex items-center justify-center cursor-pointer"
                            aria-label={t('Next', 'التالي')}
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <span className="absolute bottom-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-slate-950/80 border border-white/15 text-[10px] font-mono font-bold text-white">
                            {activeMediaIndex + 1} / {selectedMediaList.length}
                          </span>
                        </>
                      )}
                    </div>
                    {selectedMediaList.length > 1 && (
                      <div className="grid grid-cols-5 gap-2">
                        {selectedMediaList.map((m, idx) => {
                          const ytThumb =
                            m.type === 'video'
                              ? extractYouTubeThumbnailUrl(m.youtubeUrl || m.url)
                              : null;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setActiveMediaIndex(idx)}
                              className={`aspect-[16/10] rounded-lg overflow-hidden border transition-all relative cursor-pointer bg-slate-900 ${
                                idx === activeMediaIndex
                                  ? 'border-cyan-400 ring-1 ring-cyan-400 opacity-100'
                                  : 'border-slate-800 opacity-70 hover:opacity-100'
                              }`}
                            >
                              {m.type === 'image' && m.url ? (
                                <img
                                  src={m.url}
                                  alt={m.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : ytThumb ? (
                                <div className="w-full h-full relative">
                                  <img
                                    src={ytThumb}
                                    alt={m.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45">
                                    <Play className="w-4 h-4 text-white fill-current" />
                                  </div>
                                </div>
                              ) : (
                                <div className="w-full h-full bg-slate-950 flex items-center justify-center text-rose-400">
                                  <Video className="w-4 h-4" />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                  {selectedDescription}
                </p>

                {/* مدة النشاط · نقطة الاستقبال ونقطة العودة · سياسة الإلغاء */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl p-3.5">
                  <div className="space-y-0.5">
                    <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>{pickLang('مدة النشاط', 'Duration', 'Dauer', 'Длительность')}</span>
                    </div>
                    <div className="text-white font-semibold tabular-nums">
                      {formatDurationText(selectedItem.duration)}
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>
                        {pickLang(
                          'سياسة الإلغاء',
                          'Cancellation Policy',
                          'Stornierungsbedingungen',
                          'Политика отмены'
                        )}
                      </span>
                    </div>
                    <div className="text-emerald-300 font-semibold">
                      {selectedPolicy.name ||
                        pickLang(
                          `إلغاء مجاني حتى ${selectedItem.cancellationPolicy?.fullRefundHoursNotice ?? 24} ساعة`,
                          `Free cancellation up to ${selectedItem.cancellationPolicy?.fullRefundHoursNotice ?? 24}h`,
                          `Kostenlose Stornierung bis ${selectedItem.cancellationPolicy?.fullRefundHoursNotice ?? 24} Std.`,
                          `Бесплатная отмена за ${selectedItem.cancellationPolicy?.fullRefundHoursNotice ?? 24} ч.`
                        )}
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>
                        {pickLang(
                          'نقطة الاستقبال',
                          'Pickup Point',
                          'Abholpunkt',
                          'Место посадки'
                        )}
                      </span>
                    </div>
                    <div className="text-slate-200">
                      {selectedItem.logistics?.pickupPoint?.trim() ||
                        (selectedItem.logistics?.requiresTransfer
                          ? pickLang(
                              'الفندق أو نقطة التجمع المحددة',
                              'Hotel or meeting point',
                              'Hotel oder Treffpunkt',
                              'Отель или точка сбора'
                            )
                          : pickLang(
                              'الحضور المباشر لموقع النشاط',
                              'Direct arrival at site',
                              'Direkte Ankunft vor Ort',
                              'Прибытие на место'
                            ))}
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>
                        {pickLang(
                          'نقطة العودة',
                          'Drop-off Point',
                          'Rückgabepunkt',
                          'Место возврата'
                        )}
                      </span>
                    </div>
                    <div className="text-slate-200">
                      {selectedItem.logistics?.dropoffPoint?.trim() ||
                        selectedItem.logistics?.pickupPoint?.trim() ||
                        pickLang(
                          'العودة إلى نفس نقطة الانطلاق',
                          'Return to departure point',
                          'Rückkehr zum Ausgangspunkt',
                          'Возврат к месту отправления'
                        )}
                    </div>
                  </div>
                </div>

                {/* أبرز النقاط والإرشادات التفصيلية */}
                {(() => {
                  const modalHighlights = getLocalizedHighlights(
                    selectedItem,
                    lang,
                    selectedTrRows.row,
                    selectedTrRows.enRow
                  );
                  const modalGuidelines = [
                    {
                      key: 'importantInfo' as const,
                      title: t('Important Information', 'معلومات مهمة'),
                      items: getLocalizedListField(
                        selectedItem,
                        lang,
                        'importantInfo',
                        selectedTrRows.row,
                        selectedTrRows.enRow
                      ),
                      boxClass: 'bg-slate-950/75 border-slate-800',
                      titleClass: 'text-cyan-300',
                      bullet: <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    },
                    {
                      key: 'whatToBring' as const,
                      title: t('What to Bring', 'يلزم إحضاره'),
                      items: getLocalizedListField(
                        selectedItem,
                        lang,
                        'whatToBring',
                        selectedTrRows.row,
                        selectedTrRows.enRow
                      ),
                      boxClass: 'bg-slate-950/75 border-slate-800',
                      titleClass: 'text-cyan-300',
                      bullet: <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    },
                    {
                      key: 'notAllowed' as const,
                      title: t('Not Allowed', 'غير مسموح به'),
                      items: getLocalizedListField(
                        selectedItem,
                        lang,
                        'notAllowed',
                        selectedTrRows.row,
                        selectedTrRows.enRow
                      ),
                      boxClass: 'bg-slate-950/75 border-slate-800',
                      titleClass: 'text-cyan-300',
                      bullet: <X className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    },
                    {
                      key: 'knowBeforeYouGo' as const,
                      title: t('Know Before You Go', 'أمور يجب معرفتها أولاً'),
                      items: getLocalizedListField(
                        selectedItem,
                        lang,
                        'knowBeforeYouGo',
                        selectedTrRows.row,
                        selectedTrRows.enRow
                      ),
                      boxClass: 'bg-slate-950/75 border-slate-800',
                      titleClass: 'text-cyan-300',
                      bullet: <HelpCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    },
                    {
                      key: 'notSuitableFor' as const,
                      title: t('Not Suitable For', 'غير مناسب للفئات التالية'),
                      items: getLocalizedListField(
                        selectedItem,
                        lang,
                        'notSuitableFor',
                        selectedTrRows.row,
                        selectedTrRows.enRow
                      ),
                      boxClass: 'bg-slate-950/75 border-slate-800',
                      titleClass: 'text-cyan-300',
                      bullet: <AlertTriangle className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    }
                  ];

                  return (
                    <>
                      {modalHighlights.length > 0 && (
                        <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-4 space-y-2">
                          <h4 className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                            <span>{t('Highlights', 'ما أبرز النقاط')}</span>
                          </h4>
                          <ul className="space-y-1.5 text-xs text-slate-200">
                            {modalHighlights.map((hl, idx) => (
                              <li key={`modal-hl-${idx}`} className="flex items-start gap-2">
                                <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                                <span>{hl}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {modalGuidelines.map((mg) => {
                        const cleanItems = mg.items.map((v) => v.trim()).filter(Boolean);
                        if (cleanItems.length === 0) return null;
                        return (
                          <div
                            key={`modal-gl-${mg.key}`}
                            className={`border rounded-xl p-4 space-y-2 ${mg.boxClass}`}
                          >
                            <h4 className={`text-xs font-bold ${mg.titleClass}`}>{mg.title}</h4>
                            <ul className="space-y-1.5 text-xs text-slate-200">
                              {cleanItems.map((line, idx) => (
                                <li
                                  key={`modal-gl-${mg.key}-${idx}`}
                                  className="flex items-start gap-2"
                                >
                                  {mg.bullet}
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </>
                  );
                })()}

                {(selectedLocation.primarySite ||
                  selectedItem.location?.primarySite ||
                  selectedItinerary.length > 0) && (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5">
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-cyan-400" />
                      <span>{t('Itinerary & Stops', 'مسار الرحلة والمحطات')}</span>
                    </h4>
                    {(selectedLocation.primarySite || selectedItem.location?.primarySite) && (
                      <div className="text-[11px] text-slate-300 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="text-slate-400">
                          {pickLang('الوجهة الرئيسية:', 'Main Site:', 'Hauptziel:', 'Основная точка:')}
                        </span>
                        <span className="font-semibold text-white">
                          {selectedLocation.primarySite || selectedItem.location?.primarySite}
                        </span>
                      </div>
                    )}
                    {selectedItinerary.length > 0 && (
                      <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                        {selectedItinerary.map((wp, idx) => (
                          <div
                            key={wp.id || `mod-wp-${idx}`}
                            className="text-xs text-slate-300 flex items-start justify-between gap-2"
                          >
                            <div>
                              <span className="text-cyan-400 font-mono me-1.5">{idx + 1}.</span>
                              <span className="font-medium text-white">{wp.name}</span>
                              {wp.description && (
                                <span className="text-slate-400 ms-1.5">— {wp.description}</span>
                              )}
                            </div>
                            {wp.durationMinutes && (
                              <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                                {wp.durationMinutes} {t('min', 'د')}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Inclusions, Exclusions, Safety & Equipment */}
                {(() => {
                  const modalChecklist = buildActivityInclusionsChecklist(
                    selectedItem,
                    lang,
                    selectedTrRows.row,
                    selectedTrRows.enRow
                  );
                  return (
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 text-xs">
                      <div className="space-y-1.5">
                        <div className="font-bold text-emerald-300">
                          {t('Included in Price:', 'يشمل السعر:')}
                        </div>
                        <ul className="space-y-1.5 text-slate-200">
                          {(modalChecklist.includedItems.length > 0
                            ? modalChecklist.includedItems
                            : [t('Full program & core gear', 'البرنامج الكامل والمعدات الأساسية')]
                          ).map((inc, idx) => (
                            <li key={`mod-inc-${idx}`} className="flex items-start gap-2">
                              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{inc}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5 border-t border-slate-800 pt-2.5">
                        <div className="font-bold text-rose-300">
                          {t('Not Included:', 'غير مشمول في السعر:')}
                        </div>
                        <ul className="space-y-1.5 text-slate-300">
                          {(modalChecklist.excludedItems.length > 0
                            ? modalChecklist.excludedItems
                            : [t('Personal expenses & tips', 'المصروفات الشخصية وأي بنود غير مذكورة')]
                          ).map((exc, idx) => (
                            <li key={`mod-exc-${idx}`} className="flex items-start gap-2">
                              <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                              <span>{exc}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5 border-t border-slate-800 pt-2.5">
                        <div className="font-bold text-cyan-300">
                          {t('Safety Rules:', 'شروط السلامة:')}
                        </div>
                        <ul className="space-y-1.5 text-slate-200">
                          {(modalChecklist.safetyItems.length > 0
                            ? modalChecklist.safetyItems
                            : [
                                t(
                                  'Certified safety supervisor & instructions',
                                  'الالتزام بتعليمات السلامة العامة ومشرف النشاط'
                                )
                              ]
                          ).map((saf, idx) => (
                            <li key={`mod-saf-${idx}`} className="flex items-start gap-2">
                              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{saf}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {selectedItemEquipments.length > 0 && (
                        <div className="text-[11px] text-cyan-300 border-t border-slate-800 pt-2 flex items-center gap-1.5 flex-wrap">
                          <Wrench className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('Assigned Gear:', 'المعدات المخصصة:')}</span>
                          <span className="text-slate-200">
                            {selectedItemEquipments.map((eq) => eq.name).join(' · ')}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 text-cyan-300 pt-1">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>
                          {selectedPolicy.name ||
                            t('Flexible cancellation policy', 'سياسة إلغاء مرنة')}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {/* Embedded Activity Reviews */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="font-bold text-white flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-current" />
                      <span>
                        {t('Customer Reviews', 'آراء العملاء عن هذه التجربة')} (
                        {selectedItemReviews.length})
                      </span>
                    </h4>
                    {(() => {
                      const eligibleForThis = eligibleReviewBookings.find(
                        (b) => b.targetId === selectedItem.id
                      );
                      const reviewedForThis = viewerCompletedBookings.some(
                        (b) => b.targetId === selectedItem.id && b.alreadyReviewed
                      );
                      if (eligibleForThis) {
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              setRevBookingCode(eligibleForThis.bookingCode);
                              setSelectedItem(null);
                              setActiveTab('reviews');
                            }}
                            className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold"
                          >
                            {t('Write review (completed)', 'أضف تقييمك (حجزك مكتمل)')}
                          </button>
                        );
                      }
                      if (reviewedForThis) {
                        return (
                          <span className="text-[11px] text-emerald-400 font-semibold">
                            {t('✓ Reviewed', '✓ قيّمت هذه التجربة')}
                          </span>
                        );
                      }
                      return (
                        <span className="text-[11px] text-slate-500">
                          {t('Review after completion', 'التقييم متاح بعد إتمام التجربة')}
                        </span>
                      );
                    })()}
                  </div>
                  {selectedItemReviews.length === 0 ? (
                    <div className="text-slate-500 text-[11px]">
                      {t(
                        'No reviews yet for this experience.',
                        'لا توجد تقييمات مسجلة لهذه التجربة بعد.'
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-36 overflow-y-auto">
                      {selectedItemReviews.slice(0, 4).map((rv) => (
                        <div key={rv.id} className="border-t border-slate-800/80 pt-2">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-200">{rv.customerName}</span>
                            <span className="text-amber-300 font-mono">
                              {'★'.repeat(rv.rating)}
                            </span>
                          </div>
                          <p className="text-slate-400 mt-0.5">{rv.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* قد يعجبك أيضًا… · معالم وأنشطة مشابهة */}
                {(() => {
                  const modalSimilar = getSimilarCatalogItems(selectedItem);
                  if (modalSimilar.length === 0) return null;
                  return (
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
                      <h4 className="font-bold text-cyan-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {pickLang(
                            'قد يعجبك أيضًا… · معالم وأنشطة مشابهة',
                            'You may also like… · Similar experiences',
                            'Das könnte Ihnen auch gefallen…',
                            'Вам также может понравиться…'
                          )}
                        </span>
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {modalSimilar.map((sim) => {
                          const simTr = getTranslationRowsForItem(sim);
                          const simName =
                            getLocalizedField(sim, lang, 'name', simTr.row, simTr.enRow) ||
                            sim.name;
                          const simCover =
                            sim.media?.find((m) => m.isCover && m.type === 'image') ||
                            sim.media?.find((m) => m.type === 'image');
                          const simTier =
                            pricingAudience === 'egyptian'
                              ? sim.pricing.egyptianB2C
                              : sim.pricing.foreignerB2C;
                          const simRawAdult =
                            effectiveCurrency === 'EGP' ? simTier.adultEGP : simTier.adultEUR;
                          const simRawPriv =
                            effectiveCurrency === 'EGP'
                              ? simTier.privateTotalEGP
                              : simTier.privateTotalEUR;
                          const simBase = simRawAdult > 0 ? simRawAdult : Number(simRawPriv || 0);
                          const simDisc = findActiveSeasonalDiscount(
                            sim.seasonalDiscounts,
                            getTodayIso(),
                            pricingAudience
                          );
                          const simFinal = calculateCustomerFeeAndTax(
                            applySeasonalDiscountAmount(simBase, simDisc, effectiveCurrency),
                            platformPricingSettings,
                            effectiveCurrency
                          );
                          return (
                            <button
                              key={`mod-sim-${sim.id}`}
                              type="button"
                              onClick={() => openExperienceModal(sim)}
                              className="text-start bg-slate-900 border border-slate-800 hover:border-cyan-500/60 rounded-lg overflow-hidden transition-colors flex flex-col cursor-pointer"
                            >
                              <div className="aspect-[16/9] bg-slate-950 overflow-hidden">
                                {simCover?.url && !brokenImageIds[`mod-sim-${sim.id}`] ? (
                                  <img
                                    src={simCover.url}
                                    alt={simName}
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setBrokenImageIds((prev) => ({
                                        ...prev,
                                        [`mod-sim-${sim.id}`]: true
                                      }))
                                    }
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-cyan-500/60">
                                    <Compass className="w-4 h-4" />
                                  </div>
                                )}
                              </div>
                              <div className="p-2 space-y-1">
                                <div className="font-semibold text-white text-[11px] line-clamp-2">
                                  {simName}
                                </div>
                                <div className="text-[10px] font-mono text-emerald-300 font-bold tabular-nums">
                                  {effectiveCurrency === 'EGP'
                                    ? `${simFinal.total.toLocaleString()} ج.م`
                                    : `€ ${simFinal.total.toLocaleString()}`}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Right 6 cols: Direct Booking Form with Real Validations */}
              {renderDirectBookingForm(selectedItem)}
            </div>
          </div>
        </div>
        );
      })()}

      {/* Site Policy & Identity Modal */}
      {showSitePolicyModal && siteSettings && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3 min-w-0">
                {siteSettings.logoUrl && (
                  <img
                    src={siteSettings.logoUrl}
                    alt={siteSettings.siteName}
                    className="w-11 h-11 rounded-xl object-contain bg-white p-1 border border-slate-700 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-white truncate">
                    {siteSettings.siteName}
                  </h3>
                  {siteSettings.domain && (
                    <div className="text-[11px] font-mono text-cyan-300 truncate" dir="ltr">
                      {siteSettings.domain}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSitePolicyModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 leading-relaxed">
              {siteSettings.siteTagline && (
                <p className="text-slate-300">{siteSettings.siteTagline}</p>
              )}
              {siteSettings.sitePolicy && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-1">
                  <div className="font-bold text-cyan-300">
                    {t('General Site Policy', 'السياسة العامة للموقع')}
                  </div>
                  <p className="text-slate-200">{siteSettings.sitePolicy}</p>
                </div>
              )}
              {siteSettings.cancellationPolicySummary && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-1">
                  <div className="font-bold text-emerald-300">
                    {t('Cancellation & Refund Policy', 'سياسة الإلغاء والاسترداد')}
                  </div>
                  <p className="text-slate-200">{siteSettings.cancellationPolicySummary}</p>
                </div>
              )}
              {siteSettings.privacyPolicySummary && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-1">
                  <div className="font-bold text-slate-200">
                    {t('Privacy & Ticket Security', 'سياسة الخصوصية وحماية البيانات')}
                  </div>
                  <p className="text-slate-300">{siteSettings.privacyPolicySummary}</p>
                </div>
              )}
              {(siteSettings.contactPhone || siteSettings.contactEmail || siteSettings.address) && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-300">
                  {siteSettings.contactPhone && (
                    <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                      <Phone className="w-3 h-3 text-cyan-400" />
                      {siteSettings.contactPhone}
                    </span>
                  )}
                  {siteSettings.contactEmail && (
                    <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                      <Mail className="w-3 h-3 text-cyan-400" />
                      {siteSettings.contactEmail}
                    </span>
                  )}
                  {(siteSettings.address || siteSettings.city) && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan-400" />
                      {siteSettings.address || siteSettings.city}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Package Full Bundle Booking Modal */}
      {bookingPackageTarget && (() => {
        const sav = computePackageSavings(bookingPackageTarget, effectiveCurrency);
        const payingGuests = Math.max(1, pkgAdults + Math.round(pkgChildren * 0.7));
        const pkgSub = Number((sav.discounted * payingGuests).toFixed(2));
        const pkgCalc = calculateCustomerFeeAndTax(pkgSub, platformPricingSettings, effectiveCurrency);
        const pkgFee = pkgCalc.fee;
        const pkgTax = pkgCalc.tax;
        const pkgGrandTotal = pkgCalc.total;
        const pkgDepositAmt =
          pkgPaymentMethod === 'deposit'
            ? Number(((pkgGrandTotal * DEFAULT_DEPOSIT_PERCENT) / 100).toFixed(2))
            : pkgGrandTotal;
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleSubmitPackageBooking}
              className="bg-slate-900 border border-emerald-500/40 rounded-2xl max-w-xl w-full p-6 space-y-4 my-8"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[11px] font-bold text-emerald-400">
                    {bookingPackageTarget.city} · {bookingPackageTarget.durationLabel}
                  </span>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    {bookingPackageTarget.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setBookingPackageTarget(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {pkgError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-300">
                  {pkgError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">
                    {pickLang('تاريخ بداية الباقة', 'Start Date', 'Startdatum', 'Дата начала')}
                  </label>
                  <input
                    type="date"
                    min={getTodayIso()}
                    value={pkgBookingDate}
                    onChange={(e) => setPkgBookingDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">
                    {pickLang('نقطة الالتقاط / الفندق', 'Pickup / Hotel', 'Abholung / Hotel', 'Отель')}
                  </label>
                  <input
                    type="text"
                    value={pkgPickupLocation}
                    onChange={(e) => setPkgPickupLocation(e.target.value)}
                    placeholder={pickLang('اسم الفندق أو العنوان', 'Hotel name or address', 'Hotelname', 'Отель')}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="text-slate-300">{pickLang('بالغين', 'Adults', 'Erw.', 'Взр.')}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPkgAdults((n) => Math.max(1, n - 1))}
                      className="w-6 h-6 rounded bg-slate-800 text-white font-bold"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold text-white w-4 text-center">{pkgAdults}</span>
                    <button
                      type="button"
                      onClick={() => setPkgAdults((n) => n + 1)}
                      className="w-6 h-6 rounded bg-slate-800 text-white font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="text-slate-300">{pickLang('أطفال', 'Children', 'Kind.', 'Дети')}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPkgChildren((n) => Math.max(0, n - 1))}
                      className="w-6 h-6 rounded bg-slate-800 text-white font-bold"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold text-white w-4 text-center">{pkgChildren}</span>
                    <button
                      type="button"
                      onClick={() => setPkgChildren((n) => n + 1)}
                      className="w-6 h-6 rounded bg-slate-800 text-white font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="text-slate-300">{pickLang('رضع', 'Infants', 'Kleink.', 'Млад.')}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPkgInfants((n) => Math.max(0, n - 1))}
                      className="w-6 h-6 rounded bg-slate-800 text-white font-bold"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold text-white w-4 text-center">{pkgInfants}</span>
                    <button
                      type="button"
                      onClick={() => setPkgInfants((n) => n + 1)}
                      className="w-6 h-6 rounded bg-slate-800 text-white font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">
                    {pickLang('الاسم الكامل *', 'Full Name *', 'Vollständiger Name *', 'ФИО *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={pkgName}
                    onChange={(e) => setPkgName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">
                    {pickLang('رقم الهاتف / واتساب *', 'Phone / WhatsApp *', 'Telefon *', 'Телефон *')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={pkgPhone}
                    onChange={(e) => setPkgPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="text-slate-400 font-semibold">
                  {pickLang('طريقة الدفع', 'Payment Method', 'Zahlungsart', 'Способ оплаты')}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'online_card' as const, label: pickLang('بطاقة بنكية', 'Card', 'Karte', 'Карта') },
                    { id: 'deposit' as const, label: pickLang(`عربون ${DEFAULT_DEPOSIT_PERCENT}%`, `${DEFAULT_DEPOSIT_PERCENT}% Deposit`, 'Anzahlung', 'Депозит') },
                    { id: 'cash_on_pickup' as const, label: pickLang('عند التحرك', 'Cash', 'Bar', 'Наличными') }
                  ].map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPkgPaymentMethod(pm.id)}
                      className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                        pkgPaymentMethod === pm.id
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
              </div>

              {pkgPaymentMethod === 'online_card' && (
                <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                  <input
                    type="text"
                    placeholder={pickLang('اسم حامل البطاقة', 'Cardholder Name', 'Karteninhaber', 'Владелец карты')}
                    value={pkgCardHolder}
                    onChange={(e) => setPkgCardHolder(e.target.value)}
                    className="col-span-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    placeholder="4532 •••• •••• ••••"
                    value={pkgCardNumber}
                    onChange={(e) => setPkgCardNumber(formatCardInput(e.target.value))}
                    className="col-span-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                  <input
                    type="text"
                    placeholder="MM/YY"
                    value={pkgCardExpiry}
                    onChange={(e) => setPkgCardExpiry(formatExpiryInput(e.target.value))}
                    className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                  <input
                    type="password"
                    maxLength={4}
                    placeholder="CVV"
                    value={pkgCardCvv}
                    onChange={(e) => setPkgCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                </div>
              )}

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between text-slate-400">
                  <span>{pickLang('سعر الباقة المخفض', 'Package Subtotal', 'Zwischensumme', 'Подытог')}</span>
                  <span className="font-mono">{pkgSub} {effectiveCurrency}</span>
                </div>
                {pkgFee > 0 && (
                  <div className="flex justify-between text-slate-400">
                    <span>{pickLang('رسوم الخدمة', 'Service Fee', 'Servicegebühr', 'Сбор')}</span>
                    <span className="font-mono">{pkgFee} {effectiveCurrency}</span>
                  </div>
                )}
                {pkgTax > 0 && (
                  <div className="flex justify-between text-slate-400">
                    <span>{pickLang('ضريبة القيمة المضافة', 'VAT', 'MwSt.', 'НДС')}</span>
                    <span className="font-mono">{pkgTax} {effectiveCurrency}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-extrabold text-emerald-400 pt-1.5 border-t border-slate-800">
                  <span>{pickLang('الإجمالي المستحق', 'Total', 'Gesamtbetrag', 'Итого')}</span>
                  <span className="font-mono">{pkgGrandTotal} {effectiveCurrency}</span>
                </div>
                {pkgPaymentMethod === 'deposit' && (
                  <div className="flex justify-between text-[11px] text-amber-300">
                    <span>{pickLang('المطلوب الآن (عربون)', 'Due now (deposit)', 'Anzahlung', 'Депозит сейчас')}</span>
                    <span className="font-mono">{pkgDepositAmt} {effectiveCurrency}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setBookingPackageTarget(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                >
                  {pickLang('إلغاء', 'Cancel', 'Abbrechen', 'Отмена')}
                </button>
                <button
                  type="submit"
                  disabled={pkgSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
                >
                  {pkgSubmitting
                    ? pickLang('جاري التأكيد...', 'Booking...', 'Wird gebucht...', 'Бронируем...')
                    : pickLang('تأكيد حجز الباقة', 'Confirm Package Booking', 'Paket buchen', 'Подтвердить')}
                </button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* Printable / Shareable Ticket Voucher Modal */}
      <InvoiceVoucherModal voucher={activeVoucher} onClose={() => setActiveVoucher(null)} />

      {/* Subscriber Custom Profit Modal (when previewing marketplace as subscriber) */}
      {onUpsertSubscriberResaleMarkup && currentUser && (
        <SubscriberProfitModal
          open={Boolean(profitModalTarget)}
          item={profitModalTarget}
          itemKind={profitModalTarget?._kind || 'activity'}
          existingEntry={
            profitModalTarget
              ? subscriberResaleMarkups[makeResaleEntryId(currentUser.id, profitModalTarget.id)]
              : undefined
          }
          onClose={() => setProfitModalTarget(null)}
          onSave={onUpsertSubscriberResaleMarkup}
          onRemove={onRemoveSubscriberResaleMarkup}
        />
      )}

      {/* Server-Filtered AI Concierge & Booking Assistant */}
      <StorefrontAiConcierge
        lang={lang}
        isRtl={isRtl}
        customerScope={effectiveCustomerScope}
        registeredCompanyId={scopedCompanyId}
        registeredCompanyName={
          effectiveVisibilityContext?.registeredCompanyName || siteSettings?.siteName
        }
        previewOwnerId={previewOwnerId}
        customerType={pricingAudience}
        customerNationality={registeredNationality}
        customerName={customerName}
        customerPhone={customerPhone}
        focusedActivityId={focusedItem?.id || selectedItem?.id}
        siteSettings={siteSettings}
        onOpenExperience={(catalogId) => {
          const found = catalogItems.find((c) => c.id === catalogId);
          if (found) {
            openFocusedActivity(found);
          }
        }}
        onHandoffToCardCheckout={(prep: AiPreparedBookingPayload) => {
          const found =
            catalogItems.find((c) => c.id === prep.catalogId) ||
            catalogItems.find(
              (c) =>
                ((c as { _sourceActivityId?: string })._sourceActivityId || c.id) ===
                prep.canonicalActivityId
            );
          if (!found) return;

          initializeBookingStateForItem(found);
          setSelectedItem(null);
          setGalleryLightboxOpen(false);
          setFocusedItemId(found.id);
          setTripDate(prep.tripDate);
          setSelectedSlot(prep.slotLabel);
          setBookingMode(prep.bookingMode);
          setAdults(prep.adultsCount);
          setChildrenCount(prep.childrenCount);
          setInfantsCount(prep.infantsCount);
          setRequiresPickup(prep.requiresPickup);
          setPickupLocation(prep.pickupLocation || '');
          setPaymentMethod('online_card');
          if (prep.customerName) setCustomerName(prep.customerName);
          if (prep.customerPhone) setCustomerPhone(prep.customerPhone);
          if (prep.promoCode) {
            const check = validatePromoCodeForBooking({
              code: prep.promoCode,
              dateIso: prep.tripDate,
              audience: pricingAudience,
              payingGuests:
                prep.bookingMode === 'private_group'
                  ? Math.max(1, prep.adultsCount + prep.childrenCount)
                  : prep.adultsCount + prep.childrenCount
            });
            setPromoCodeInput(prep.promoCode);
            if (check.valid && check.promo) {
              setAppliedPromo(check.promo);
              setPromoFeedback({
                type: 'success',
                text: isRtl ? check.promo.titleAr : check.promo.titleEn
              });
            }
          }
          setBookingError(null);
          setFocusedBookingStage('checkout');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onAiBookingConfirmed={({ entityKind, booking, tripBooking, prepared }) => {
          const matchedItem =
            catalogItems.find((c) => c.id === prepared.catalogId) ||
            catalogItems.find(
              (c) =>
                ((c as { _sourceActivityId?: string })._sourceActivityId || c.id) ===
                prepared.canonicalActivityId
            );

          if (entityKind === 'trip' && tripBooking) {
            if (onCreateTripBooking) {
              onCreateTripBooking(tripBooking);
            } else {
              onCreateCustomerBooking({
                id: tripBooking.id,
                bookingCode: tripBooking.bookingCode,
                activityId: tripBooking.activityId || prepared.canonicalActivityId,
                activityName: tripBooking.tripTitle,
                slotLabel: tripBooking.departureTime,
                tripDate: tripBooking.departureDate,
                customerName: tripBooking.customerName,
                customerPhone: tripBooking.customerPhone,
                customerType: tripBooking.customerType,
                adultsCount: tripBooking.adultsCount,
                childrenCount: tripBooking.childrenCount,
                infantsCount: tripBooking.infantsCount,
                totalPriceEGP: tripBooking.totalPriceEGP,
                totalPriceEUR: tripBooking.totalPriceEUR,
                requiresPickup: prepared.requiresPickup,
                pickupLocation: tripBooking.transportInfo || 'حضور ذاتي لموقع التجمع',
                deadlineMinutesRemaining: 240,
                paymentMethod: tripBooking.paymentMethod,
                paymentStatus: tripBooking.paymentStatus,
                status: 'pending_approval',
                createdAt: tripBooking.createdAt
              });
            }
            setMySessionBookingCodes((prev) => [tripBooking.bookingCode, ...prev]);
            setLookupPhone(tripBooking.customerPhone);
            setLookupCode(tripBooking.bookingCode);
            setVerifiedGuestKeys({
              phone: normalizePhone(tripBooking.customerPhone),
              code: tripBooking.bookingCode.trim().toLowerCase()
            });
            setSelectedItem(null);
            setFocusedItemId(null);
            setActiveTab('my_bookings');
            setActiveVoucher({
              documentKind: 'booking_ticket',
              code: tripBooking.bookingCode,
              title: tripBooking.tripTitle,
              companyName:
                matchedItem?.owner?.companyName ||
                siteSettings?.siteName ||
                'SanoSa للأنشطة السياحية',
              customerName: tripBooking.customerName,
              customerPhone: tripBooking.customerPhone,
              customerType: tripBooking.customerType,
              tripDate: formatDateDDMMYYYY(tripBooking.departureDate),
              tripTime: tripBooking.departureTime,
              pickupLocation: tripBooking.transportInfo,
              guestsSummary: `${tripBooking.adultsCount} بالغ · ${tripBooking.childrenCount} طفل · ${tripBooking.infantsCount} رضيع`,
              statusLabel:
                prepared.paymentMethod === 'deposit'
                  ? `عربون ${DEFAULT_DEPOSIT_PERCENT}% — قيد المراجعة والتأكيد`
                  : 'دفع عند التحرك — قيد المراجعة والتأكيد',
              basePriceEGP:
                prepared.pricingBreakdown.currency === 'EGP'
                  ? prepared.pricingBreakdown.discountedBase
                  : 0,
              basePriceEUR:
                prepared.pricingBreakdown.currency === 'EUR'
                  ? prepared.pricingBreakdown.discountedBase
                  : 0,
              promoCode: tripBooking.promoCode,
              promoDiscountEGP: tripBooking.promoDiscountEGP,
              promoDiscountEUR: tripBooking.promoDiscountEUR,
              serviceFeeEGP:
                prepared.pricingBreakdown.currency === 'EGP' ? prepared.pricingBreakdown.fee : 0,
              serviceFeeEUR:
                prepared.pricingBreakdown.currency === 'EUR' ? prepared.pricingBreakdown.fee : 0,
              taxEGP:
                prepared.pricingBreakdown.currency === 'EGP' ? prepared.pricingBreakdown.tax : 0,
              taxEUR:
                prepared.pricingBreakdown.currency === 'EUR' ? prepared.pricingBreakdown.tax : 0,
              totalEGP: tripBooking.totalPriceEGP,
              totalEUR: tripBooking.totalPriceEUR,
              depositAmountEGP: tripBooking.depositAmountEGP,
              depositAmountEUR: tripBooking.depositAmountEUR,
              remainingAmountEGP: tripBooking.remainingAmountEGP,
              remainingAmountEUR: tripBooking.remainingAmountEUR,
              paymentMethodLabel:
                prepared.paymentMethod === 'deposit'
                  ? `عربون ${DEFAULT_DEPOSIT_PERCENT}%`
                  : 'نقداً عند التحرك'
            });
          } else if (booking) {
            onCreateCustomerBooking(booking);
            setMySessionBookingCodes((prev) => [booking.bookingCode, ...prev]);
            setLookupPhone(booking.customerPhone);
            setLookupCode(booking.bookingCode);
            setVerifiedGuestKeys({
              phone: normalizePhone(booking.customerPhone),
              code: booking.bookingCode.trim().toLowerCase()
            });
            setSelectedItem(null);
            setFocusedItemId(null);
            setActiveTab('my_bookings');
            setActiveVoucher({
              documentKind: 'booking_ticket',
              code: booking.bookingCode,
              title: booking.activityName,
              companyName:
                matchedItem?.owner?.companyName ||
                siteSettings?.siteName ||
                'SanoSa للأنشطة السياحية',
              customerName: booking.customerName,
              customerPhone: booking.customerPhone,
              customerType: booking.customerType,
              tripDate: formatDateDDMMYYYY(booking.tripDate),
              tripTime: booking.slotLabel,
              pickupLocation: booking.pickupLocation,
              guestsSummary: `${booking.adultsCount} بالغ · ${booking.childrenCount} طفل · ${booking.infantsCount} رضيع`,
              statusLabel:
                prepared.paymentMethod === 'deposit'
                  ? `عربون ${DEFAULT_DEPOSIT_PERCENT}% — قيد المراجعة والتأكيد`
                  : 'دفع عند التحرك — قيد المراجعة والتأكيد',
              basePriceEGP:
                prepared.pricingBreakdown.currency === 'EGP'
                  ? prepared.pricingBreakdown.discountedBase
                  : 0,
              basePriceEUR:
                prepared.pricingBreakdown.currency === 'EUR'
                  ? prepared.pricingBreakdown.discountedBase
                  : 0,
              promoCode: booking.promoCode,
              promoDiscountEGP: booking.promoDiscountEGP,
              promoDiscountEUR: booking.promoDiscountEUR,
              serviceFeeEGP:
                prepared.pricingBreakdown.currency === 'EGP' ? prepared.pricingBreakdown.fee : 0,
              serviceFeeEUR:
                prepared.pricingBreakdown.currency === 'EUR' ? prepared.pricingBreakdown.fee : 0,
              taxEGP:
                prepared.pricingBreakdown.currency === 'EGP' ? prepared.pricingBreakdown.tax : 0,
              taxEUR:
                prepared.pricingBreakdown.currency === 'EUR' ? prepared.pricingBreakdown.tax : 0,
              totalEGP: booking.totalPriceEGP,
              totalEUR: booking.totalPriceEUR,
              depositAmountEGP: booking.depositAmountEGP,
              depositAmountEUR: booking.depositAmountEUR,
              remainingAmountEGP: booking.remainingAmountEGP,
              remainingAmountEUR: booking.remainingAmountEUR,
              paymentMethodLabel:
                prepared.paymentMethod === 'deposit'
                  ? `عربون ${DEFAULT_DEPOSIT_PERCENT}%`
                  : 'نقداً عند التحرك'
            });
          }
        }}
      />
    </div>
  );
};
