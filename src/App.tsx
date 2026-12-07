/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { Activity, PricingPropertyItem } from './types/activity';
import type { EquipmentItem } from './types/equipment';
import type { PersonProfile } from './types/personProfile';
import type { TripRecord } from './types/trip';
import type { RegisteredSupplierRecord } from './types/supplierJournal';
import {
  INITIAL_CUSTOMER_REVIEWS,
  type CustomerReviewRecord,
  type DriverMissionRecord,
  type DriverMissionStatus,
  type InTripAddonRequestRecord,
  type ResourceMaintenanceBlock
} from './types/finance';
import type { CustomerSupportInquiry } from './types/support';
import {
  AppUser,
  SYSTEM_USERS,
  canUserAccessNavKey,
  isDriverOrEquipmentOwnerRole,
  resolveUserRoleKey
} from './types/auth';
import { Sidebar, NavigationItemKey } from './components/layout/Sidebar';
import { Navbar } from './components/layout/Navbar';
import { DashboardOverview } from './components/dashboard/DashboardOverview';
import { AdditionsHubView } from './components/additions/AdditionsHubView';
import { ActivitiesSection } from './components/activities/ActivitiesSection';
import { ActivityPreviewModal } from './components/activities/ActivityPreviewModal';
import {
  ActivityCollection,
  INITIAL_COLLECTIONS as INITIAL_ACTIVITY_COLLECTIONS
} from './components/activities/CollectionsManager';
import {
  PricingPropertiesManager,
  INITIAL_PRICING_PROPERTIES
} from './components/activities/PricingPropertiesManager';
import { EquipmentSection } from './components/equipment/EquipmentSection';
import { TripsSection } from './components/trips/TripsSection';
import { BookingsSection } from './components/bookings/BookingsSection';
import { FinanceSection } from './components/finance/FinanceSection';
import { OperationalCostsManager } from './components/finance/OperationalCostsManager';
import { OperationalCostsSummaryView } from './components/finance/OperationalCostsSummaryView';
import { TripCostRecordsView } from './components/finance/TripCostRecordsView';
import {
  PricingToolManager,
  PlatformPricingSettings,
  DEFAULT_PLATFORM_PRICING_SETTINGS
} from './components/pricing/PricingToolManager';
import { AnalyticsConsole } from './components/analytics/AnalyticsConsole';
import { ReportsView } from './components/reports/ReportsView';
import { DecisionGuideModal } from './components/spec/DecisionGuideModal';
import {
  BookingQueueModal,
  BookingRequest,
  INITIAL_BOOKING_REQUESTS
} from './components/trips/BookingQueueModal';
import { TripBooking, INITIAL_TRIP_BOOKINGS } from './components/bookings/BookingsManagerView';
import { FavoritesHub } from './components/favorites/FavoritesHub';
import { LogisticsManagement } from './components/logistics/LogisticsManagement';
import { PlatformAuditLogsView } from './components/audit/PlatformAuditLogsView';
import { SubscriberSiteSettingsView } from './components/theme/SubscriberSiteSettingsView';
import { ThemeAppearanceStudio } from './components/theme/ThemeAppearanceStudio';
import { TemplateDesignerStudio } from './components/theme/TemplateDesignerStudio';
import { UnifiedMasterReferenceHub } from './components/reference/UnifiedMasterReferenceHub';
import { DatabaseSchemasView } from './components/reference/DatabaseSchemasView';
import { PersonProfilesHub } from './components/profiles/PersonProfilesHub';
import {
  LoginOnboardingPage,
  type OnboardingRegistrationPayload,
  type ServerAuthStatus
} from './components/auth/LoginOnboardingPage';
import {
  CustomerMasterLayout,
  CustomerPortalSection
} from './components/storefront/CustomerMasterLayout';
import { CustomerStorefrontView } from './components/storefront/CustomerStorefrontView';
import { DriverFieldPortalView } from './components/logistics/DriverFieldPortalView';
import { PartnerPortalHub, vehicleBelongsToPartner } from './components/partner/PartnerPortalHub';
import {
  PartnerWelcomePortal,
  type PartnerPortalOnboardingPayload
} from './components/partner/PartnerWelcomePortal';
import { OccupancyCalendarView } from './components/equipment/OccupancyCalendarView';
import { UserManagementView } from './components/users/UserManagementView';
import {
  fetchDomainStore,
  saveDomainStore,
  setInMemoryAuthToken
} from './services/serverStoreSync';
import {
  loadPricingPropertiesFromDb,
  loadSupportInquiriesFromDb,
  savePricingPropertiesToDb,
  saveSupportInquiriesToDb
} from './db/localPlatformExtrasDb';
import { idbReadDomainTable, idbWriteDomainTable } from './db/unifiedLocalDb';
import { activityBelongsToOwner, saveActivityToDb } from './db/localActivitiesDb';
import { saveTripToDb } from './db/localTripsDb';
import { equipmentBelongsToEditableUser } from './utils/assetCustodyHelpers';
import {
  computeBookingPartnerAllocations,
  findWalletForParty
} from './utils/financialSettlementEngine';
import { resolveCostProfileForEntityAndDate } from './types/operationalCost';
import {
  isExperienceVisibleForCustomer,
  resolveAudienceByNationality,
  resolveAutoCurrencyByNationality
} from './utils/customerEligibility';
import {
  evaluateCancellationRefund,
  hasActiveOfferForCustomer
} from './utils/bookingPricing';
import {
  normalizeCustomerLanguage,
  resolveCustomerLanguageForNationality
} from './utils/i18nJson';
import { useAuditLogStore } from './hooks/useAuditLogStore';
import { buildBlankActivityForUser, useActivitiesStore } from './hooks/useActivitiesStore';
import { buildBlankTripForUser, useTripsStore } from './hooks/useTripsStore';
import { useTranslationsStore } from './hooks/useTranslationsStore';
import { useSupplierCustodyStore } from './hooks/useSupplierCustodyStore';
import { usePersonProfilesStore } from './hooks/usePersonProfilesStore';
import {
  ACTIVITY_TERMINOLOGY,
  TRIP_TERMINOLOGY
} from './components/reference/creation/entityCreationTerminology';
import { useEquipmentsStore } from './hooks/useEquipmentsStore';
import { useLogisticsStore } from './hooks/useLogisticsStore';
import { useCategoriesStore } from './hooks/useCategoriesStore';
import { useFinanceStore } from './hooks/useFinanceStore';
import { useOperationalCostsStore } from './hooks/useOperationalCostsStore';
import { useTripCostRecordsStore } from './hooks/useTripCostRecordsStore';
import { useFavoritesStore } from './hooks/useFavoritesStore';
import { useMasterAddonsStore } from './hooks/useMasterAddonsStore';
import { useMasterReferenceStore } from './hooks/useMasterReferenceStore';
import { useOwnerThemeStore } from './hooks/useOwnerThemeStore';
import { useSiteSettingsStore } from './hooks/useSiteSettingsStore';
import { useUserPermissionsStore } from './hooks/useUserPermissionsStore';
import { usePartnerPortalStore } from './hooks/usePartnerPortalStore';
import { usePackagesStore } from './hooks/usePackagesStore';
import {
  applySubscriberProfitToExperience,
  isResaleEntryVisibleOnChannel,
  useSubscriberResaleStore
} from './hooks/useSubscriberResaleStore';
import { resolveTemplateDesignTokens } from './types/theme';
import { DEFAULT_PLATFORM_GOVERNANCE_SETTINGS } from './types/coordinator';
import { useCoordinatorStore } from './hooks/useCoordinatorStore';
import { CoordinatorDispatchView } from './components/coordinator/CoordinatorDispatchView';

// Re-export PricingPropertiesManager reference if needed by external consumers
export { PricingPropertiesManager };

const CURRENT_USER_STORAGE_KEY = 'zanoza_current_user_id_v1';
const PLATFORM_PRICING_SETTINGS_KEY = 'zanoza_platform_pricing_settings_v1';
const IN_TRIP_REQUESTS_STORAGE_KEY = 'zanoza_in_trip_requests_v1';
const ACTIVITY_BOOKINGS_STORAGE_KEY = 'zanoza_activity_bookings_v1';
const TRIP_BOOKINGS_STORAGE_KEY = 'zanoza_trip_bookings_v1';
const REVIEWS_STORAGE_KEY = 'zanoza_reviews_v1';
const DRIVER_MISSIONS_STORAGE_KEY = 'zanoza_driver_missions_v1';
const MAINTENANCE_BLOCKS_STORAGE_KEY = 'zanoza_maintenance_blocks_v1';

function readJsonArrayStorage<T>(key: string, fallback: T[]): T[] {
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

function getDefaultNavKeyForUser(user?: AppUser): NavigationItemKey {
  const roleKey = resolveUserRoleKey(user);
  if (roleKey === 'customer') return 'customer_storefront';
  if (roleKey === 'trip_coordinator') return 'coordinator_dispatch';
  if (
    roleKey === 'driver' ||
    roleKey === 'equipment_owner' ||
    roleKey === 'tour_guide' ||
    roleKey === 'delegate' ||
    roleKey === 'bazaar_owner'
  ) {
    return 'partner_portal_home';
  }
  return 'dashboard';
}

function parsePartnerPortalRouteFromWindow(): {
  isPartnerRoute: boolean;
  portalVariantLabel: string;
  inviteSubscriberId?: string;
  inviteCompanyName?: string;
  preselectedRoleCodes: string[];
} {
  if (typeof window === 'undefined') {
    return {
      isPartnerRoute: false,
      portalVariantLabel: 'Service & Operating Partner Portal',
      preselectedRoleCodes: []
    };
  }
  const hostname = (window.location.hostname || '').toLowerCase();
  const pathname = (window.location.pathname || '').toLowerCase();
  const params = new URLSearchParams(window.location.search || '');
  const portalParam = (params.get('portal') || '').trim().toLowerCase();
  const inviteParam = (params.get('invite') || '').trim().slice(0, 80);
  const companyParam = (params.get('company') || '').trim().slice(0, 100);
  const rolesParam = (params.get('roles') || '')
    .split(',')
    .map((s) => s.trim().slice(0, 50))
    .filter(Boolean);

  const isHostPartner = hostname.startsWith('partner.') || hostname.startsWith('partners.');
  const isPathPartner =
    pathname.startsWith('/partner-welcome') ||
    pathname.startsWith('/partner-join') ||
    pathname.startsWith('/service-partner') ||
    pathname.startsWith('/operating-partner');
  const isQueryPartner =
    portalParam === 'partner' ||
    portalParam === 'service-partner' ||
    portalParam === 'operating-partner';

  const variant =
    portalParam === 'service-partner' || pathname.startsWith('/service-partner')
      ? 'Service Partner Portal'
      : portalParam === 'operating-partner' || pathname.startsWith('/operating-partner')
        ? 'Operating Partner Portal'
        : 'Service & Operating Partner Portal';

  return {
    isPartnerRoute: isHostPartner || isPathPartner || isQueryPartner,
    portalVariantLabel: variant,
    inviteSubscriberId: inviteParam || undefined,
    inviteCompanyName: companyParam || undefined,
    preselectedRoleCodes: rolesParam
  };
}

export default function App() {
  const [initialPartnerRoute] = useState(() => parsePartnerPortalRouteFromWindow());
  const [isPartnerOnboardingView, setIsPartnerOnboardingView] = useState<boolean>(
    () => initialPartnerRoute.isPartnerRoute
  );
  const [isPartnerPortalAdminPreview, setIsPartnerPortalAdminPreview] = useState<boolean>(false);
  const [partnerPortalInviteId, setPartnerPortalInviteId] = useState<string | undefined>(
    () => initialPartnerRoute.inviteSubscriberId
  );
  const [currentUser, setCurrentUser] = useState<AppUser>(() => {
    try {
      const savedUserId = window.localStorage.getItem(CURRENT_USER_STORAGE_KEY);
      const matched = SYSTEM_USERS.find((u) => u.id === savedUserId);
      if (matched) return matched;
    } catch {
      // ignore storage access issues
    }
    return SYSTEM_USERS[0];
  });

  const [currentNavKey, setCurrentNavKey] = useState<NavigationItemKey>(() => {
    try {
      const saved = window.localStorage.getItem('zanoza_current_nav_key_v1');
      if (saved) {
        if (
          saved === 'activity_categories' ||
          saved === 'activity_custom_specs' ||
          saved === 'activity_addons_library' ||
          saved === 'activity_meta_library' ||
          saved === 'activity_equipment_types'
        ) {
          return 'unified_reference';
        }
        return saved as NavigationItemKey;
      }
    } catch {
      // ignore storage access issues
    }
    return 'dashboard';
  });

  const [isEditingActivity, setIsEditingActivity] = useState(false);
  const [isEditingTrip, setIsEditingTrip] = useState(false);
  const [marketplaceExcludeOwnDefault, setMarketplaceExcludeOwnDefault] = useState(false);
  const [marketplacePickerNonce, setMarketplacePickerNonce] = useState(0);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showSpecGuideModal, setShowSpecGuideModal] = useState(false);
  const [showBookingsModal, setShowBookingsModal] = useState(false);
  const [customerPortalSection, setCustomerPortalSection] =
    useState<CustomerPortalSection>('catalog');
  const [customerCurrency, setCustomerCurrency] = useState<'EGP' | 'EUR'>('EGP');
  const [customerLang, setCustomerLang] = useState<string>('en');
  const [focusedTripCostRecordId, setFocusedTripCostRecordId] = useState<string | null>(null);
  const [additionsHubInit, setAdditionsHubInit] = useState<{
    block?: 'equipment' | 'vehicle' | 'person' | 'operational_cost';
    personPreset?: 'customer';
    seed: number;
  }>({ seed: 0 });

  const [selectedActivityForEdit, setSelectedActivityForEdit] = useState<Activity | null>(null);
  const [selectedTripForEdit, setSelectedTripForEdit] = useState<TripRecord | null>(null);
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);
  const [previewActivity, setPreviewActivity] = useState<Activity | null>(null);
  const [previewEntityKind, setPreviewEntityKind] = useState<'activity' | 'trip'>('activity');
  const [previewClientMode, setPreviewClientMode] = useState<boolean>(false);
  const [preselectedProfileForAsset, setPreselectedProfileForAsset] = useState<PersonProfile | null>(null);
  const [preselectedCostProductKey, setPreselectedCostProductKey] = useState<string | null>(null);
  const [pausedEquipmentDraftForActivity, setPausedEquipmentDraftForActivity] = useState<{
    item: EquipmentItem;
    isNew: boolean;
    returnToNav: NavigationItemKey;
  } | null>(null);
  const [restoredEquipmentDraftFromActivity, setRestoredEquipmentDraftFromActivity] = useState<{
    item: EquipmentItem;
    isNew: boolean;
  } | null>(null);
  const [partnerAddAssetTrigger, setPartnerAddAssetTrigger] = useState(0);

  const [activityCollections, setActivityCollections] = useState<ActivityCollection[]>(() =>
    readJsonArrayStorage<ActivityCollection>(
      'zanoza_activity_collections_v1',
      INITIAL_ACTIVITY_COLLECTIONS
    )
  );
  const collectionsHydratedRef = useRef(false);
  useEffect(() => {
    let active = true;
    fetchDomainStore<ActivityCollection[]>('activity_collections')
      .then((srvData) => {
        if (!active) return;
        if (Array.isArray(srvData) && srvData.length > 0) {
          setActivityCollections(srvData);
        } else {
          void saveDomainStore('activity_collections', activityCollections);
        }
        collectionsHydratedRef.current = true;
      })
      .catch(() => {
        collectionsHydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    try {
      window.localStorage.setItem(
        'zanoza_activity_collections_v1',
        JSON.stringify(activityCollections)
      );
    } catch {
      // ignore storage errors
    }
    if (collectionsHydratedRef.current) {
      void saveDomainStore('activity_collections', activityCollections);
    }
  }, [activityCollections]);
  const [pricingProperties, setPricingProperties] = useState<PricingPropertyItem[]>(
    INITIAL_PRICING_PROPERTIES
  );
  const pricingPropertiesHydratedRef = useRef(false);
  useEffect(() => {
    let active = true;
    Promise.all([
      loadPricingPropertiesFromDb(INITIAL_PRICING_PROPERTIES),
      fetchDomainStore<PricingPropertyItem[]>('pricing_properties').catch(() => null)
    ])
      .then(([localProps, srvProps]) => {
        if (!active) return;
        if (Array.isArray(srvProps) && srvProps.length > 0) {
          setPricingProperties(srvProps);
          void savePricingPropertiesToDb(srvProps);
        } else if (Array.isArray(localProps) && localProps.length > 0) {
          setPricingProperties(localProps);
          void saveDomainStore('pricing_properties', localProps);
        }
        pricingPropertiesHydratedRef.current = true;
      })
      .catch(() => {
        if (active) pricingPropertiesHydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!pricingPropertiesHydratedRef.current) return;
    void savePricingPropertiesToDb(pricingProperties);
    void saveDomainStore('pricing_properties', pricingProperties);
  }, [pricingProperties]);

  const [supportInquiries, setSupportInquiries] = useState<CustomerSupportInquiry[]>([]);
  const supportInquiriesHydratedRef = useRef(false);
  useEffect(() => {
    let active = true;
    Promise.all([
      loadSupportInquiriesFromDb(),
      fetchDomainStore<CustomerSupportInquiry[]>('support_inquiries').catch(() => null)
    ])
      .then(([localItems, srvItems]) => {
        if (!active) return;
        const map = new Map<string, CustomerSupportInquiry>();
        for (const item of [...(srvItems || []), ...(localItems || [])]) {
          if (item?.id && !map.has(item.id)) {
            map.set(item.id, item);
          }
        }
        const merged = Array.from(map.values()).sort((a, b) =>
          (b.createdAt || '').localeCompare(a.createdAt || '')
        );
        if (merged.length > 0) {
          setSupportInquiries(merged);
          void saveSupportInquiriesToDb(merged);
        }
        supportInquiriesHydratedRef.current = true;
      })
      .catch(() => {
        if (active) supportInquiriesHydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!supportInquiriesHydratedRef.current) return;
    void saveSupportInquiriesToDb(supportInquiries);
    void saveDomainStore('support_inquiries', supportInquiries);
  }, [supportInquiries]);
  const [activityBookings, setActivityBookings] = useState<BookingRequest[]>(() =>
    readJsonArrayStorage<BookingRequest>(ACTIVITY_BOOKINGS_STORAGE_KEY, INITIAL_BOOKING_REQUESTS)
  );
  const [tripBookings, setTripBookings] = useState<TripBooking[]>(() =>
    readJsonArrayStorage<TripBooking>(TRIP_BOOKINGS_STORAGE_KEY, INITIAL_TRIP_BOOKINGS)
  );
  const [inTripRequests, setInTripRequests] = useState<InTripAddonRequestRecord[]>(() =>
    readJsonArrayStorage<InTripAddonRequestRecord>(IN_TRIP_REQUESTS_STORAGE_KEY, [])
  );
  const [reviews, setReviews] = useState<CustomerReviewRecord[]>(() => {
    const stored = readJsonArrayStorage<CustomerReviewRecord>(
      REVIEWS_STORAGE_KEY,
      INITIAL_CUSTOMER_REVIEWS
    );
    return stored.length > 0 ? stored : INITIAL_CUSTOMER_REVIEWS;
  });
  const [driverMissions, setDriverMissions] = useState<DriverMissionRecord[]>(() =>
    readJsonArrayStorage<DriverMissionRecord>(DRIVER_MISSIONS_STORAGE_KEY, [])
  );
  const [maintenanceBlocks, setMaintenanceBlocks] = useState<ResourceMaintenanceBlock[]>(() =>
    readJsonArrayStorage<ResourceMaintenanceBlock>(MAINTENANCE_BLOCKS_STORAGE_KEY, [])
  );

  // Real Server Authentication State (token kept strictly in React/JS memory)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authStatus, setAuthStatus] = useState<ServerAuthStatus>({
    adminConfigured: false,
    envPasscodeConfigured: false,
    claimedAdmin: false,
    accounts: []
  });

  const refreshAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (!res.ok) return;
      const data = (await res.json()) as Partial<ServerAuthStatus>;
      setAuthStatus({
        adminConfigured: Boolean(data.adminConfigured),
        envPasscodeConfigured: Boolean(data.envPasscodeConfigured),
        claimedAdmin: Boolean(data.claimedAdmin),
        accounts: Array.isArray(data.accounts) ? data.accounts : []
      });
    } catch {
      // ignore network error
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  useEffect(() => {
    setInMemoryAuthToken(authToken);
  }, [authToken]);

  // Hydrate & Sync operational domains with server store (/api/store/:domain)
  const hydratedDomainsRef = useRef({
    activityBookings: false,
    tripBookings: false,
    inTripRequests: false,
    reviews: false,
    driverMissions: false,
    maintenanceBlocks: false
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchDomainStore<BookingRequest[]>('bookings_activities'),
      fetchDomainStore<TripBooking[]>('bookings_trips'),
      fetchDomainStore<InTripAddonRequestRecord[]>('in_trip_requests'),
      fetchDomainStore<CustomerReviewRecord[]>('reviews'),
      fetchDomainStore<DriverMissionRecord[]>('driver_missions'),
      fetchDomainStore<ResourceMaintenanceBlock[]>('maintenance_blocks')
    ])
      .then(([srvActBks, srvTripBks, srvInTrip, srvReviews, srvMissions, srvBlocks]) => {
        if (!active) return;
        if (Array.isArray(srvActBks)) setActivityBookings(srvActBks);
        if (Array.isArray(srvTripBks)) setTripBookings(srvTripBks);
        if (Array.isArray(srvInTrip)) setInTripRequests(srvInTrip);
        if (Array.isArray(srvReviews) && srvReviews.length > 0) setReviews(srvReviews);
        if (Array.isArray(srvMissions)) setDriverMissions(srvMissions);
        if (Array.isArray(srvBlocks)) setMaintenanceBlocks(srvBlocks);
        hydratedDomainsRef.current = {
          activityBookings: true,
          tripBookings: true,
          inTripRequests: true,
          reviews: true,
          driverMissions: true,
          maintenanceBlocks: true
        };
      })
      .catch(() => {
        hydratedDomainsRef.current = {
          activityBookings: true,
          tripBookings: true,
          inTripRequests: true,
          reviews: true,
          driverMissions: true,
          maintenanceBlocks: true
        };
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(ACTIVITY_BOOKINGS_STORAGE_KEY, JSON.stringify(activityBookings));
    } catch {
      // ignore storage errors
    }
    if (hydratedDomainsRef.current.activityBookings) {
      void saveDomainStore('bookings_activities', activityBookings);
    }
  }, [activityBookings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TRIP_BOOKINGS_STORAGE_KEY, JSON.stringify(tripBookings));
    } catch {
      // ignore storage errors
    }
    if (hydratedDomainsRef.current.tripBookings) {
      void saveDomainStore('bookings_trips', tripBookings);
    }
  }, [tripBookings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(IN_TRIP_REQUESTS_STORAGE_KEY, JSON.stringify(inTripRequests));
    } catch {
      // ignore storage errors
    }
    if (hydratedDomainsRef.current.inTripRequests) {
      void saveDomainStore('in_trip_requests', inTripRequests);
    }
  }, [inTripRequests]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
    } catch {
      // ignore storage errors
    }
    if (hydratedDomainsRef.current.reviews) {
      void saveDomainStore('reviews', reviews);
    }
  }, [reviews]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DRIVER_MISSIONS_STORAGE_KEY, JSON.stringify(driverMissions));
    } catch {
      // ignore storage errors
    }
    if (hydratedDomainsRef.current.driverMissions) {
      void saveDomainStore('driver_missions', driverMissions);
    }
  }, [driverMissions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MAINTENANCE_BLOCKS_STORAGE_KEY, JSON.stringify(maintenanceBlocks));
    } catch {
      // ignore storage errors
    }
    if (hydratedDomainsRef.current.maintenanceBlocks) {
      void saveDomainStore('maintenance_blocks', maintenanceBlocks);
    }
  }, [maintenanceBlocks]);

  const [platformPricingSettings, setPlatformPricingSettings] = useState<PlatformPricingSettings>(
    () => {
      try {
        const raw = window.localStorage.getItem(PLATFORM_PRICING_SETTINGS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PlatformPricingSettings>;
          if (parsed && typeof parsed === 'object') {
            return {
              serviceFee: {
                ...DEFAULT_PLATFORM_PRICING_SETTINGS.serviceFee,
                ...(parsed.serviceFee || {})
              },
              tax: {
                ...DEFAULT_PLATFORM_PRICING_SETTINGS.tax,
                ...(parsed.tax || {})
              },
              governance: {
                ...DEFAULT_PLATFORM_GOVERNANCE_SETTINGS,
                ...(parsed.governance || {})
              },
              updatedAt: parsed.updatedAt || ''
            };
          }
        }
      } catch {
        // ignore storage errors
      }
      return {
        ...DEFAULT_PLATFORM_PRICING_SETTINGS,
        governance: DEFAULT_PLATFORM_GOVERNANCE_SETTINGS
      };
    }
  );
  const governanceSettings =
    platformPricingSettings.governance || DEFAULT_PLATFORM_GOVERNANCE_SETTINGS;

  // Platform-wide Audit Trail Store (القاعدة الثالثة)
  const { auditLogs, logAuditEvent, deleteAuditLogs } = useAuditLogStore();

  const {
    partnerDocuments,
    partnerRequestDecisions,
    addPartnerDocument,
    updatePartnerDocument,
    updatePartnerDocumentsStatusForUser,
    deletePartnerDocument,
    updateRequestDecision
  } = usePartnerPortalStore(currentUser, logAuditEvent);

  const {
    translationRecords,
    hasLoadedTranslations,
    upsertTranslationRecord,
    syncEntityTranslationsOnSave,
    removeEntityTranslations
  } = useTranslationsStore();

  // Domain Stores
  const {
    activities,
    setActivities,
    hasLoadedActivitiesFromDb,
    saveActivity,
    deleteActivity,
    toggleActivityStatus,
    applyOfferToActivity,
    removeOfferFromActivity,
    updateActivityPricing,
    removeEquipmentReference,
    syncEquipmentActivityLinks,
    renameCategoryPathPrefix
  } = useActivitiesStore(currentUser, logAuditEvent, {
    onSyncEntityTranslations: syncEntityTranslationsOnSave,
    onRemoveEntityTranslations: removeEntityTranslations
  });

  const {
    trips,
    setTrips,
    saveTrip,
    deleteTrip,
    toggleTripStatus,
    removeTripEquipmentReference,
    renameTripCategoryPathPrefix
  } = useTripsStore(currentUser, logAuditEvent, {
    onSyncEntityTranslations: syncEntityTranslationsOnSave,
    onRemoveEntityTranslations: removeEntityTranslations
  });

  const {
    packages: tourPackages,
    upsertPackage,
    deletePackage
  } = usePackagesStore(currentUser, logAuditEvent);

  const {
    registeredSuppliers,
    supplierJournals,
    allPlatformUsers,
    addRegisteredSupplier,
    recordPricingForSupplier,
    subscribeSupplierToPlatform
  } = useSupplierCustodyStore(
    currentUser,
    activities,
    setActivities,
    trips,
    setTrips,
    logAuditEvent
  );

  const {
    equipments,
    hasLoadedCatalogsFromDb,
    equipmentTypes,
    setEquipmentTypes,
    equipmentProperties,
    customTechnicalSpecs,
    setCustomTechnicalSpecs,
    partners,
    createEquipment,
    updateEquipment,
    deleteEquipment,
    changeEquipmentStatus,
    changeEquipmentProperties,
    resetAllSpecsAndEquipmentCatalogs,
    createPartner,
    updatePartner,
    deletePartner
  } = useEquipmentsStore(currentUser, logAuditEvent);

  const {
    logisticsVehicles,
    createVehicle,
    updateVehicle,
    deleteVehicle,
    changeVehicleStatus
  } = useLogisticsStore(currentUser, logAuditEvent);

  const {
    personProfiles,
    bilateralLedger,
    subscribedUsersFromProfiles,
    pendingClaimsForCurrentUser,
    outgoingClaimsForCurrentUser,
    createOrUpdatePersonProfile,
    updatePartnerVerificationStatus,
    requestPlatformSignupAndMatchPhone,
    approveClaimAndIsolateControls,
    rejectClaimRequest,
    syncOperationalCostItemsToLedger,
    syncBookingPartnerLedgerEntries,
    reverseBookingPartnerLedgerEntries,
    addManualBilateralLedgerEntry,
    deleteBilateralLedgerEntry
  } = usePersonProfilesStore({
    currentUser,
    activities,
    setActivities,
    trips,
    setTrips,
    equipments,
    onCreateEquipment: createEquipment,
    onUpdateEquipment: updateEquipment,
    logisticsVehicles,
    onCreateVehicle: createVehicle,
    onUpdateVehicle: updateVehicle,
    partners,
    registeredSuppliers,
    onAuditLog: logAuditEvent
  });

  const basePlatformUsers = React.useMemo<AppUser[]>(() => {
    const map = new Map<string, AppUser>();
    allPlatformUsers.forEach((u) => map.set(u.id, u));
    subscribedUsersFromProfiles.forEach((u) => map.set(u.id, u));
    authStatus.accounts.forEach((u) => map.set(u.id, u));
    return Array.from(map.values());
  }, [allPlatformUsers, subscribedUsersFromProfiles, authStatus.accounts]);

  const {
    fixedTemplates,
    managedUsers,
    managedUsersAsAppUsers,
    addManagedUser,
    updateManagedUser,
    deleteManagedUser,
    updateFixedTemplate,
    applyFixedTemplateToUser,
    savePermissionsChanges,
    resetAllPermissions,
    getAllowedNavKeysForUser,
    upsertCompanyCustomerFromClerk
  } = useUserPermissionsStore(currentUser, basePlatformUsers, logAuditEvent);

  const unifiedPlatformUsers = React.useMemo<AppUser[]>(() => {
    const map = new Map<string, AppUser>();
    basePlatformUsers.forEach((u) => map.set(u.id, u));
    managedUsersAsAppUsers.forEach((u) => map.set(u.id, u));
    return Array.from(map.values());
  }, [basePlatformUsers, managedUsersAsAppUsers]);

  const {
    currentSiteSettings,
    siteSettingsByOwner,
    getSiteSettingsForOwner,
    updateCurrentUserSiteSettings,
    resetCurrentUserSiteSettings
  } = useSiteSettingsStore(currentUser, logAuditEvent);

  const platformCompaniesForSignup = React.useMemo(() => {
    const byCompany = new Map<
      string,
      {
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
    >();
    unifiedPlatformUsers.forEach((u) => {
      const role = resolveUserRoleKey(u);
      if (role === 'customer' || role === 'driver') return;
      const comp = (u.companyName || '').trim();
      if (!comp || byCompany.has(comp)) return;
      const site = getSiteSettingsForOwner(u);
      byCompany.set(comp, {
        id: u.id,
        companyName: comp,
        ownerName: u.name,
        siteName: site.siteName,
        siteTagline: site.siteTagline,
        domain: site.domain,
        logoUrl: site.logoUrl,
        coverImageUrl: site.coverImageUrl,
        sitePolicy: site.sitePolicy,
        cancellationPolicySummary: site.cancellationPolicySummary,
        privacyPolicySummary: site.privacyPolicySummary,
        contactPhone: site.contactPhone,
        contactEmail: site.contactEmail,
        city: site.city
      });
    });
    return Array.from(byCompany.values());
  }, [unifiedPlatformUsers, getSiteSettingsForOwner, siteSettingsByOwner]);

  const registeredSuppliersWithSubscribers = React.useMemo<RegisteredSupplierRecord[]>(() => {
    const result: RegisteredSupplierRecord[] = [...registeredSuppliers];
    const normalizePh = (ph?: string) => (ph || '').replace(/[\s\-()]/g, '').trim();
    unifiedPlatformUsers.forEach((u) => {
      if (u.id === currentUser.id) return;
      if (resolveUserRoleKey(u) !== 'subscriber_owner') return;
      const alreadyExists = result.some(
        (s) =>
          s.id === u.id ||
          s.linkedPlatformUserId === u.id ||
          (normalizePh(u.phone) && normalizePh(s.phone) === normalizePh(u.phone)) ||
          (s.name.trim() === u.name.trim() &&
            s.companyName.trim() === (u.companyName || '').trim())
      );
      if (!alreadyExists) {
        result.push({
          id: u.id,
          name: u.name,
          companyName: u.companyName || u.name,
          phone: u.phone || '',
          tier: u.tier || 'مشترك',
          platformStatus: 'subscribed',
          linkedPlatformUserId: u.id,
          addedByUserId: currentUser.id,
          addedByUserName: currentUser.name,
          createdAt: new Date().toISOString().split('T')[0]
        });
      }
    });
    return result;
  }, [registeredSuppliers, unifiedPlatformUsers, currentUser.id, currentUser.name]);

  const handleCompleteCustomerProfile = useCallback(
    (data: {
      name: string;
      phone: string;
      nationality: string;
      preferredLanguage?: string;
      customerScope: 'platform' | 'company';
      registeredCompanyId?: string;
      registeredCompanyName?: string;
      registrationSource?: 'platform_signup' | 'company_page';
    }) => {
      if (resolveUserRoleKey(currentUser) !== 'customer') return;
      const nextPreferredLang = resolveCustomerLanguageForNationality(
        data.nationality,
        data.preferredLanguage || currentUser.preferredLanguage
      );
      const updatedUser: AppUser = {
        ...currentUser,
        name: data.name,
        phone: data.phone,
        nationality: data.nationality,
        preferredLanguage: nextPreferredLang,
        customerScope: data.customerScope,
        registeredCompanyId:
          data.customerScope === 'company' ? data.registeredCompanyId : undefined,
        registeredCompanyName:
          data.customerScope === 'company' ? data.registeredCompanyName : undefined,
        registrationSource:
          data.registrationSource ||
          (data.customerScope === 'company' ? 'company_page' : 'platform_signup')
      };
      setCurrentUser(updatedUser);
      setCustomerCurrency(resolveAutoCurrencyByNationality(data.nationality));
      setCustomerLang(nextPreferredLang);

      const existingManaged = managedUsers.find((m) => m.userId === currentUser.id);
      if (existingManaged) {
        updateManagedUser(
          currentUser.id,
          {
            personName: data.name,
            phone: data.phone,
            nationality: data.nationality,
            preferredLanguage: nextPreferredLang,
            customerScope: data.customerScope,
            registeredCompanyId: updatedUser.registeredCompanyId,
            registeredCompanyName: updatedUser.registeredCompanyName,
            registrationSource: updatedUser.registrationSource
          },
          `استكمل العميل «${data.name}» تحديد الجنسية (${data.nationality}) واللغة (${nextPreferredLang.toUpperCase()}) ونطاق التسجيل (${data.customerScope === 'company' ? data.registeredCompanyName || 'شركة' : 'منصة'})`
        );
      } else {
        addManagedUser({
          personNumber: `CUS-${1001 + managedUsers.length}`,
          personName: data.name,
          phone: data.phone,
          companyName:
            data.customerScope === 'company'
              ? data.registeredCompanyName || 'عميل شركة'
              : 'عميل منصة SanoSa',
          nationality: data.nationality,
          preferredLanguage: nextPreferredLang,
          customerScope: data.customerScope,
          registeredCompanyId: updatedUser.registeredCompanyId,
          registeredCompanyName: updatedUser.registeredCompanyName,
          registrationSource: updatedUser.registrationSource,
          fixedRole: 'customer',
          subscriptionType: 'customer_free',
          permissionMode: 'fixed_group'
        });
      }
    },
    [addManagedUser, currentUser, managedUsers, updateManagedUser]
  );

  // Lock customerCurrency & customerLang automatically to registered customer profile whenever a customer becomes active
  useEffect(() => {
    if (resolveUserRoleKey(currentUser) === 'customer') {
      if (currentUser.nationality) {
        const autoCurr = resolveAutoCurrencyByNationality(currentUser.nationality);
        if (customerCurrency !== autoCurr) {
          setCustomerCurrency(autoCurr);
        }
      }
      const nextCustomerLang = normalizeCustomerLanguage(
        currentUser.preferredLanguage,
        currentUser.nationality
      );
      setCustomerLang(nextCustomerLang);
    }
  }, [currentUser.id, currentUser.roleKey, currentUser.nationality, currentUser.preferredLanguage]);

  const handleCustomerLangChange = useCallback(
    (nextLang: string) => {
      setCustomerLang(nextLang);
      if (
        resolveUserRoleKey(currentUser) === 'customer' &&
        (nextLang === 'ar' || nextLang === 'en' || nextLang === 'de' || nextLang === 'ru')
      ) {
        const normalized = normalizeCustomerLanguage(nextLang);
        setCurrentUser((prev) => ({ ...prev, preferredLanguage: normalized }));
        const existingManaged = managedUsers.find((m) => m.userId === currentUser.id);
        if (existingManaged && existingManaged.preferredLanguage !== normalized) {
          updateManagedUser(currentUser.id, { preferredLanguage: normalized });
        }
      }
    },
    [currentUser, managedUsers, updateManagedUser]
  );

  const currentUserAllowedNavKeys = React.useMemo(
    () => getAllowedNavKeysForUser(currentUser),
    [getAllowedNavKeysForUser, currentUser]
  );

  // Ensure currentNavKey respects the active user's role & custom permissions
  useEffect(() => {
    const isPartnerRole = isDriverOrEquipmentOwnerRole(currentUser);
    if (
      isPartnerRole &&
      !currentNavKey.startsWith('partner_portal_') &&
      currentNavKey !== 'customer_storefront'
    ) {
      setCurrentNavKey('partner_portal_home');
      return;
    }
    if (!isPartnerRole && currentNavKey.startsWith('partner_portal_')) {
      setCurrentNavKey(getDefaultNavKeyForUser(currentUser));
      return;
    }
    if (!canUserAccessNavKey(currentUser, currentNavKey, currentUserAllowedNavKeys)) {
      const preferred = getDefaultNavKeyForUser(currentUser);
      if (canUserAccessNavKey(currentUser, preferred, currentUserAllowedNavKeys)) {
        setCurrentNavKey(preferred);
      } else if (currentUserAllowedNavKeys && currentUserAllowedNavKeys.size > 0) {
        setCurrentNavKey(Array.from(currentUserAllowedNavKeys)[0] as NavigationItemKey);
      } else {
        setCurrentNavKey('customer_storefront');
      }
    }
  }, [currentUser, currentNavKey, currentUserAllowedNavKeys]);

  // Restore dynamically subscribed supplier / phone-claimed account if last selected before reload
  useEffect(() => {
    try {
      const savedUserId = window.localStorage.getItem(CURRENT_USER_STORAGE_KEY);
      if (savedUserId && savedUserId !== currentUser.id) {
        const matched = unifiedPlatformUsers.find((u) => u.id === savedUserId);
        if (matched) setCurrentUser(matched);
      }
    } catch {
      // ignore storage errors
    }
  }, [unifiedPlatformUsers]);

  const handleSaveActivityWithSupplierJournal = async (updated: Activity): Promise<Activity> => {
    const persisted = await saveActivity(updated);
    await recordPricingForSupplier({ entityType: 'activity', entity: persisted });
    return persisted;
  };

  const handleSaveTripWithSupplierJournal = async (updated: TripRecord): Promise<TripRecord> => {
    const persisted = await saveTrip(updated);
    await recordPricingForSupplier({ entityType: 'trip', entity: persisted });
    return persisted;
  };

  const handleSwitchToSubscribedUser = (user: AppUser) => {
    setIsEditingActivity(false);
    setIsEditingTrip(false);
    setPreviewActivity(null);
    setCurrentUser(user);
    setCurrentNavKey(
      isDriverOrEquipmentOwnerRole(user) ? 'partner_portal_home' : 'activity_manage'
    );
  };

  const handleQuickAddPartnerAsset = () => {
    setCurrentNavKey('partner_portal_assets');
    setPartnerAddAssetTrigger((n) => n + 1);
  };

  const handleSavePartnerProfile = (patch: {
    name: string;
    phone: string;
    email: string;
    companyName: string;
    notes: string;
  }) => {
    const initials = patch.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0] || '')
      .join('') || currentUser.avatarInitials;

    setCurrentUser((prev) => ({
      ...prev,
      name: patch.name,
      phone: patch.phone,
      email: patch.email,
      companyName: patch.companyName || prev.companyName,
      initials,
      avatarInitials: initials
    }));

    const existingManaged = managedUsers.find((m) => m.userId === currentUser.id);
    if (existingManaged) {
      updateManagedUser(
        currentUser.id,
        {
          personName: patch.name,
          phone: patch.phone,
          email: patch.email,
          companyName: patch.companyName || existingManaged.companyName
        },
        `حدّث ${patch.name} بيانات ملفه الشخصي`
      );
    }

    const existingProfile = personProfiles.find(
      (p) => p.linkedUserId === currentUser.id || p.id === `prof-${currentUser.id}`
    );
    createOrUpdatePersonProfile({
      id: existingProfile?.id,
      name: patch.name,
      phone: patch.phone,
      email: patch.email,
      companyName: patch.companyName || currentUser.companyName,
      roles: existingProfile?.roles || [
        resolveUserRoleKey(currentUser) === 'driver'
          ? 'driver_vehicle_owner'
          : 'equipment_owner'
      ],
      notes: patch.notes
    });
  };

  const handleRenameCategoryPathPrefix = (
    prevPath: string[],
    levelIndex: number,
    nextName: string
  ) => {
    renameCategoryPathPrefix(prevPath, levelIndex, nextName);
    renameTripCategoryPathPrefix(prevPath, levelIndex, nextName);
  };

  const {
    categoryTree,
    categoryRecords,
    handleCreateCategoryRecord,
    handleUpdateCategoryRecord,
    handleDeleteCategoryRecord,
    handleAddCategoryToTree,
    handleResetCategories
  } = useCategoriesStore(
    activities,
    hasLoadedActivitiesFromDb,
    handleRenameCategoryPathPrefix,
    currentUser,
    logAuditEvent
  );

  const {
    wallets,
    collections,
    transfers,
    settlements,
    allocations,
    ensureWalletsForParties,
    createManualWallet,
    syncBookingFinance,
    creditWalletsFromTripCostRecord,
    recordPartnerPenaltyDeduction,
    markAllocationRefundSettled,
    handleInitiateTransfer,
    handleApproveTransfer,
    handleRejectTransfer,
    handleAddNewCollection,
    handleRequestSettlement,
    handleAuditSettlement
  } = useFinanceStore(currentUser, logAuditEvent);

  const {
    dispatches: coordinatorDispatches,
    penalties: coordinatorPenalties,
    notifications: coordinatorNotifications,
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
  } = useCoordinatorStore({
    onAuditSummary: (summary, entityId, entityName) => {
      logAuditEvent({
        actor: currentUser,
        action: 'update',
        domain: 'booking',
        entityId,
        entityName,
        summary
      });
    }
  });

  const {
    ownerCostProfiles,
    saveCostProfile,
    deleteCostProfile,
    deleteMultipleCostProfiles
  } = useOperationalCostsStore(currentUser, logAuditEvent);

  const {
    tripCostRecords,
    upsertTripCostRecord,
    markRecordCostsTransferred,
    deleteTripCostRecord
  } = useTripCostRecordsStore(currentUser, logAuditEvent);

  useEffect(() => {
    ensureWalletsForParties(unifiedPlatformUsers, personProfiles);
  }, [ensureWalletsForParties, unifiedPlatformUsers, personProfiles]);

  const {
    platformResources,
    favoriteIds,
    favoriteResourceIds,
    favoriteEquipmentIds,
    favoriteLogisticsIds,
    favoriteFolders,
    userFavoritesCounts,
    totalFavoritesCount,
    handleToggleFavorite,
    handleToggleFavoriteResource,
    handleToggleFavoriteEquipment,
    handleToggleFavoriteLogistics,
    handleCreateFolder,
    handleRenameFolder,
    handleDeleteFolder,
    handleToggleItemInFolder,
    removeDeletedActivityFromAllUsers,
    removeDeletedEquipmentFromAllUsers,
    removeDeletedLogisticsFromAllUsers
  } = useFavoritesStore(
    currentUser,
    activities,
    hasLoadedActivitiesFromDb,
    equipments,
    hasLoadedCatalogsFromDb,
    logisticsVehicles,
    logAuditEvent
  );

  const {
    masterAddons,
    createMasterAddon,
    updateMasterAddon,
    deleteMasterAddon,
    resetMasterAddonsCatalog
  } = useMasterAddonsStore(currentUser, logAuditEvent);

  const {
    specGroups,
    inclusionsCatalog,
    equipmentUnitKinds,
    manufacturers,
    manufacturerModels,
    countriesRef,
    citiesRef,
    meetingPointsRef,
    costCatalogRef,
    costCatalogCategories,
    partnerRoleTypes,
    masterDocumentsCatalog,
    aboutZanoza,
    createSpecGroup,
    updateSpecGroup,
    deleteSpecGroup,
    createInclusionItem,
    updateInclusionItem,
    deleteInclusionItem,
    createEquipmentUnitKind,
    updateEquipmentUnitKind,
    deleteEquipmentUnitKind,
    createManufacturer,
    updateManufacturer,
    deleteManufacturer,
    createManufacturerModel,
    updateManufacturerModel,
    deleteManufacturerModel,
    createCountryRef,
    updateCountryRef,
    deleteCountryRef,
    createCityRef,
    updateCityRef,
    deleteCityRef,
    createMeetingPointRef,
    updateMeetingPointRef,
    deleteMeetingPointRef,
    createCostCatalogCategory,
    createCostCatalogRef,
    updateCostCatalogRef,
    deleteCostCatalogRef,
    createPartnerRoleType,
    updatePartnerRoleType,
    deletePartnerRoleType,
    createMasterDocumentRef,
    updateMasterDocumentRef,
    deleteMasterDocumentRef,
    updateAboutZanozaProfile,
    resetAboutZanozaProfile,
    resetGroupsAndInclusionsCatalogs
  } = useMasterReferenceStore(currentUser, logAuditEvent);

  const {
    currentTheme,
    customTemplates,
    getThemeForOwner,
    getCustomTemplatesForOwner,
    updateCurrentUserTheme,
    resetCurrentUserTheme,
    saveCustomTemplate,
    deleteCustomTemplate
  } = useOwnerThemeStore(currentUser, logAuditEvent);

  const {
    markupsByKey: subscriberResaleMarkups,
    upsertResaleMarkup: upsertSubscriberResaleMarkup,
    removeResaleMarkup: removeSubscriberResaleMarkup
  } = useSubscriberResaleStore(currentUser, logAuditEvent);

  const [storefrontPreviewOwnerId, setStorefrontPreviewOwnerId] = useState<string>(currentUser.id);
  const [editingCustomTemplateId, setEditingCustomTemplateId] = useState<string | null>(null);

  useEffect(() => {
    if (resolveUserRoleKey(currentUser) !== 'customer') {
      setStorefrontPreviewOwnerId(currentUser.id);
    }
  }, [currentUser.id, currentUser.roleKey]);

  const resolvedStorefrontOwner = React.useMemo<AppUser>(() => {
    const roleKey = resolveUserRoleKey(currentUser);
    if (roleKey === 'customer') {
      if (currentUser.customerScope === 'company') {
        const matched = unifiedPlatformUsers.find(
          (u) =>
            resolveUserRoleKey(u) !== 'customer' &&
            ((currentUser.registeredCompanyId && u.id === currentUser.registeredCompanyId) ||
              (currentUser.registeredCompanyName &&
                (u.companyName || '').trim() === currentUser.registeredCompanyName.trim()))
        );
        if (matched) return matched;
        return {
          ...SYSTEM_USERS[0],
          id: currentUser.registeredCompanyId || 'user-ahmed',
          companyName: currentUser.registeredCompanyName || currentUser.companyName
        };
      }
      return unifiedPlatformUsers.find((u) => u.id === 'user-ahmed') || SYSTEM_USERS[0];
    }

    if (currentNavKey === 'customer_storefront') {
      if (storefrontPreviewOwnerId === 'platform') {
        return unifiedPlatformUsers.find((u) => u.id === 'user-ahmed') || SYSTEM_USERS[0];
      }
      return (
        unifiedPlatformUsers.find((u) => u.id === storefrontPreviewOwnerId) || currentUser
      );
    }

    return currentUser;
  }, [currentUser, currentNavKey, storefrontPreviewOwnerId, unifiedPlatformUsers]);

  const effectiveStorefrontSiteSettings = React.useMemo(
    () => getSiteSettingsForOwner(resolvedStorefrontOwner),
    [getSiteSettingsForOwner, resolvedStorefrontOwner]
  );

  const effectiveAppliedTheme = React.useMemo(() => {
    const isCustomerView =
      resolveUserRoleKey(currentUser) === 'customer' || currentNavKey === 'customer_storefront';
    return isCustomerView ? getThemeForOwner(resolvedStorefrontOwner.id) : currentTheme;
  }, [currentUser, currentNavKey, resolvedStorefrontOwner.id, getThemeForOwner, currentTheme]);

  const effectiveDesignTokens = React.useMemo(
    () => resolveTemplateDesignTokens(effectiveAppliedTheme, customTemplates),
    [effectiveAppliedTheme, customTemplates]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty(
      '--zanoza-font',
      `'${effectiveAppliedTheme.fontFamily}', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
    );
    root.setAttribute(
      'data-zanoza-template',
      effectiveDesignTokens.isCustomTemplate ? 'custom' : effectiveAppliedTheme.templateId
    );
    root.setAttribute('data-zanoza-is-light', effectiveDesignTokens.isLight ? 'true' : 'false');
    root.setAttribute('data-zanoza-accent', effectiveAppliedTheme.colorPreset);
    root.setAttribute('data-zanoza-scale', effectiveAppliedTheme.fontScale);
    root.setAttribute('data-zanoza-radius', effectiveAppliedTheme.radiusMode);

    if (effectiveDesignTokens.isCustomTemplate) {
      root.style.setProperty('--zanoza-canvas', effectiveDesignTokens.canvasBg);
      root.style.setProperty('--zanoza-surface', effectiveDesignTokens.cardBg);
      root.style.setProperty('--zanoza-surface-alt', effectiveDesignTokens.subSurfaceBg);
      root.style.setProperty('--zanoza-surface-subtle', effectiveDesignTokens.subSurfaceBg);
      root.style.setProperty('--zanoza-sidebar-bg', effectiveDesignTokens.sidebarHeaderBg);
      root.style.setProperty('--zanoza-header-bg', effectiveDesignTokens.sidebarHeaderBg);
      root.style.setProperty('--zanoza-border', effectiveDesignTokens.borderColor);
      root.style.setProperty('--zanoza-border-width', effectiveDesignTokens.borderWidth);
      root.style.setProperty('--zanoza-text', effectiveDesignTokens.textPrimary);
      root.style.setProperty('--zanoza-text-secondary', effectiveDesignTokens.textSecondary);
      root.style.setProperty('--zanoza-text-muted', effectiveDesignTokens.textMuted);
      root.style.setProperty('--zanoza-button-text', effectiveDesignTokens.buttonTextHex);
      root.style.setProperty('--zanoza-accent', effectiveDesignTokens.accentPrimary);
      root.style.setProperty('--zanoza-accent-hover', effectiveDesignTokens.accentHover);
      root.style.setProperty('--zanoza-accent-soft', effectiveDesignTokens.accentSoft);
      root.style.setProperty('--zanoza-accent-text', effectiveDesignTokens.accentText);
      root.style.setProperty('--zanoza-accent-border', effectiveDesignTokens.accentBorder);
    } else {
      [
        '--zanoza-canvas',
        '--zanoza-surface',
        '--zanoza-surface-alt',
        '--zanoza-surface-subtle',
        '--zanoza-sidebar-bg',
        '--zanoza-header-bg',
        '--zanoza-border',
        '--zanoza-border-width',
        '--zanoza-text',
        '--zanoza-text-secondary',
        '--zanoza-text-muted',
        '--zanoza-button-text'
      ].forEach((prop) => root.style.removeProperty(prop));

      if (effectiveAppliedTheme.colorPreset === 'custom') {
        root.style.setProperty('--zanoza-accent', effectiveDesignTokens.accentPrimary);
        root.style.setProperty('--zanoza-accent-hover', effectiveDesignTokens.accentHover);
        root.style.setProperty('--zanoza-accent-soft', effectiveDesignTokens.accentSoft);
        root.style.setProperty('--zanoza-accent-text', effectiveDesignTokens.accentText);
        root.style.setProperty('--zanoza-accent-border', effectiveDesignTokens.accentBorder);
      } else {
        [
          '--zanoza-accent',
          '--zanoza-accent-hover',
          '--zanoza-accent-soft',
          '--zanoza-accent-text',
          '--zanoza-accent-border'
        ].forEach((prop) => root.style.removeProperty(prop));
      }
    }
  }, [effectiveAppliedTheme, effectiveDesignTokens]);

  // Persist user & nav selection
  useEffect(() => {
    try {
      window.localStorage.setItem(CURRENT_USER_STORAGE_KEY, currentUser.id);
    } catch {
      // ignore storage errors
    }
  }, [currentUser.id]);

  useEffect(() => {
    try {
      window.localStorage.setItem('zanoza_current_nav_key_v1', currentNavKey);
    } catch {
      // ignore storage errors
    }
  }, [currentNavKey]);

  // Load persisted central pricing settings from server (with IndexedDB fallback)
  useEffect(() => {
    let active = true;
    fetch('/api/pricing-settings')
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data: { settings?: PlatformPricingSettings | null } | null) => {
        if (!active) return;
        const rawSettings =
          data?.settings ||
          (await idbReadDomainTable<PlatformPricingSettings>('pricing_settings').catch(() => null));
        if (!active || !rawSettings) return;
        const normalized: PlatformPricingSettings = {
          serviceFee: {
            ...DEFAULT_PLATFORM_PRICING_SETTINGS.serviceFee,
            ...(rawSettings.serviceFee || {}),
            feeType: rawSettings.serviceFee?.feeType === 'fixed' ? 'fixed' : 'percentage'
          },
          tax: {
            ...DEFAULT_PLATFORM_PRICING_SETTINGS.tax,
            ...(rawSettings.tax || {})
          },
          governance: {
            ...DEFAULT_PLATFORM_GOVERNANCE_SETTINGS,
            ...(rawSettings.governance || {})
          },
          updatedAt: rawSettings.updatedAt || ''
        };
        setPlatformPricingSettings(normalized);
        void idbWriteDomainTable('pricing_settings', normalized);
        try {
          window.localStorage.setItem(PLATFORM_PRICING_SETTINGS_KEY, JSON.stringify(normalized));
        } catch {
          // ignore storage errors
        }
      })
      .catch(async () => {
        const localSettings = await idbReadDomainTable<PlatformPricingSettings>(
          'pricing_settings'
        ).catch(() => null);
        if (active && localSettings) {
          setPlatformPricingSettings({
            ...localSettings,
            governance: {
              ...DEFAULT_PLATFORM_GOVERNANCE_SETTINGS,
              ...(localSettings.governance || {})
            }
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmitSupportInquiry = (inquiry: CustomerSupportInquiry) => {
    setSupportInquiries((prev) => {
      const deduped = prev.filter((item) => item.id !== inquiry.id);
      return [inquiry, ...deduped];
    });
    logAuditEvent({
      actor: currentUser,
      action: 'create',
      domain: 'booking',
      entityId: inquiry.id,
      entityName: inquiry.subject,
      summary: `أرسل ${inquiry.customerName || currentUser.name} طلب دعم فني: «${inquiry.subject}»`
    });
  };

  const handleSavePlatformPricingSettings = async (next: PlatformPricingSettings) => {
    setPlatformPricingSettings(next);
    void idbWriteDomainTable('pricing_settings', next);
    logAuditEvent({
      actor: currentUser,
      action: 'update',
      domain: 'pricing',
      entityId: 'platform-pricing-settings',
      entityName: 'إعدادات رسوم المنصة والضرائب',
      summary: `حدّث ${currentUser.name} إعدادات رسوم الخدمة والضرائب في أداة التسعير`
    });
    try {
      window.localStorage.setItem(PLATFORM_PRICING_SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    try {
      const res = await fetch('/api/pricing-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: next })
      });
      if (res.ok) {
        const data = (await res.json()) as { settings?: PlatformPricingSettings };
        if (data.settings) {
          setPlatformPricingSettings(data.settings);
          void idbWriteDomainTable('pricing_settings', data.settings);
          try {
            window.localStorage.setItem(
              PLATFORM_PRICING_SETTINGS_KEY,
              JSON.stringify(data.settings)
            );
          } catch {
            // ignore storage errors
          }
        }
      }
    } catch {
      // localStorage already updated
    }
  };

  // Audited state setters for Collections, Pricing Properties & Custom Technical Specs
  const handleSetActivityCollections: React.Dispatch<React.SetStateAction<ActivityCollection[]>> = (
    updater
  ) => {
    setActivityCollections((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const prevIds = new Set(prev.map((c) => c.id));
      const nextIds = new Set(next.map((c) => c.id));
      next.forEach((c) => {
        if (!prevIds.has(c.id)) {
          logAuditEvent({
            actor: currentUser,
            action: 'create',
            domain: 'collection',
            entityId: c.id,
            entityName: c.name,
            summary: `أضاف ${currentUser.name} مجموعة/باقة «${c.name}»`
          });
        } else {
          const old = prev.find((p) => p.id === c.id);
          if (old && JSON.stringify(old) !== JSON.stringify(c)) {
            logAuditEvent({
              actor: currentUser,
              action: 'update',
              domain: 'collection',
              entityId: c.id,
              entityName: c.name,
              summary: `عدّل ${currentUser.name} المجموعة/الباقة «${c.name}»`
            });
          }
        }
      });
      prev.forEach((c) => {
        if (!nextIds.has(c.id)) {
          logAuditEvent({
            actor: currentUser,
            action: 'delete',
            domain: 'collection',
            entityId: c.id,
            entityName: c.name,
            summary: `حذف ${currentUser.name} المجموعة/الباقة «${c.name}»`
          });
        }
      });
      return next;
    });
  };

  const handleSetPricingProperties: React.Dispatch<React.SetStateAction<PricingPropertyItem[]>> = (
    updater
  ) => {
    setPricingProperties((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const prevIds = new Set(prev.map((p) => p.id));
      const nextIds = new Set(next.map((p) => p.id));
      next.forEach((p) => {
        const propName = p.displayLabel || p.categoryLabel;
        if (!prevIds.has(p.id)) {
          logAuditEvent({
            actor: currentUser,
            action: 'create',
            domain: 'pricing',
            entityId: p.id,
            entityName: propName,
            summary: `أضاف ${currentUser.name} خاصية سعر «${propName}»`
          });
        } else {
          const old = prev.find((o) => o.id === p.id);
          if (old && JSON.stringify(old) !== JSON.stringify(p)) {
            logAuditEvent({
              actor: currentUser,
              action: 'update',
              domain: 'pricing',
              entityId: p.id,
              entityName: propName,
              summary: `عدّل ${currentUser.name} خاصية السعر «${propName}»`
            });
          }
        }
      });
      prev.forEach((p) => {
        if (!nextIds.has(p.id)) {
          const propName = p.displayLabel || p.categoryLabel;
          logAuditEvent({
            actor: currentUser,
            action: 'delete',
            domain: 'pricing',
            entityId: p.id,
            entityName: propName,
            summary: `حذف ${currentUser.name} خاصية السعر «${propName}»`
          });
        }
      });
      return next;
    });
  };

  const handleSetCustomTechnicalSpecs: React.Dispatch<
    React.SetStateAction<typeof customTechnicalSpecs>
  > = (updater) => {
    setCustomTechnicalSpecs((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const prevIds = new Set(prev.map((s) => s.id));
      const nextIds = new Set(next.map((s) => s.id));
      next.forEach((s) => {
        if (!prevIds.has(s.id)) {
          logAuditEvent({
            actor: currentUser,
            action: 'create',
            domain: 'equipment_property',
            entityId: s.id,
            entityName: s.label,
            summary: `أضاف ${currentUser.name} مواصفة فنية مخصصة «${s.label}»`
          });
        } else {
          const old = prev.find((o) => o.id === s.id);
          if (old && JSON.stringify(old) !== JSON.stringify(s)) {
            logAuditEvent({
              actor: currentUser,
              action: 'update',
              domain: 'equipment_property',
              entityId: s.id,
              entityName: s.label,
              summary: `عدّل ${currentUser.name} المواصفة الفنية «${s.label}»`
            });
          }
        }
      });
      prev.forEach((s) => {
        if (!nextIds.has(s.id)) {
          logAuditEvent({
            actor: currentUser,
            action: 'delete',
            domain: 'equipment_property',
            entityId: s.id,
            entityName: s.label,
            summary: `حذف ${currentUser.name} المواصفة الفنية «${s.label}»`
          });
        }
      });
      return next;
    });
  };

  // Coordinated Cross-Domain Handlers
  const handleNavSelect = (key: NavigationItemKey) => {
    if (key !== 'activity_add' && pausedEquipmentDraftForActivity) {
      setPausedEquipmentDraftForActivity(null);
    }
    setMarketplaceExcludeOwnDefault(false);
    setMarketplacePickerNonce((n) => n + 1);
    setIsEditingActivity(false);
    setIsEditingTrip(false);
    setPreviewActivity(null);
    setCurrentNavKey(key);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPartnerActivitiesPicker = () => {
    if (pausedEquipmentDraftForActivity) {
      setPausedEquipmentDraftForActivity(null);
    }
    setMarketplaceExcludeOwnDefault(true);
    setMarketplacePickerNonce((n) => n + 1);
    setIsEditingActivity(false);
    setIsEditingTrip(false);
    setPreviewActivity(null);
    setCurrentNavKey('activity_marketplace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenOperationalCostsForEntity = (
    entityType: 'activity' | 'trip',
    entityId: string
  ) => {
    setPreselectedCostProductKey(`${entityType}:${entityId}`);
    handleNavSelect('operational_costs');
  };

  const handleNewActivity = (presetCategory?: string | string[]) => {
    const blank = buildBlankActivityForUser(currentUser);
    const presetPath = Array.isArray(presetCategory)
      ? presetCategory
      : presetCategory
      ? [presetCategory]
      : [];
    const prepared: Activity =
      presetPath.length > 0 ? { ...blank, categoryPath: presetPath } : blank;
    setSelectedActivityForEdit(prepared);
    setIsEditingActivity(true);
    setCurrentNavKey('activity_add');
  };

  const handleOpenAddActivityFromEquipment = (
    draftItem: EquipmentItem,
    isNew: boolean,
    returnToNav: NavigationItemKey,
    presetCategoryPath: string[]
  ) => {
    setPausedEquipmentDraftForActivity({
      item: draftItem,
      isNew,
      returnToNav
    });
    const blank = buildBlankActivityForUser(currentUser);
    const prepared: Activity = {
      ...blank,
      categoryPath: presetCategoryPath.length > 0 ? presetCategoryPath : blank.categoryPath,
      equipmentIds: !isNew && draftItem.id ? [draftItem.id] : []
    };
    setSelectedActivityForEdit(prepared);
    setIsEditingActivity(true);
    setCurrentNavKey('activity_add');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReturnToEquipmentFromActivity = (persistedActivity?: Activity) => {
    if (!pausedEquipmentDraftForActivity) return;
    const { item, isNew, returnToNav } = pausedEquipmentDraftForActivity;
    const nextLinkedIds = persistedActivity
      ? Array.from(new Set([...(item.linkedActivityIds || []), persistedActivity.id]))
      : item.linkedActivityIds || [];
    setRestoredEquipmentDraftFromActivity({
      item: {
        ...item,
        linkedActivityIds: nextLinkedIds
      },
      isNew
    });
    setPausedEquipmentDraftForActivity(null);
    setSelectedActivityForEdit(null);
    setCurrentNavKey(returnToNav);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewTrip = (_presetCategory?: string) => {
    const blank = buildBlankTripForUser(currentUser);
    setSelectedTripForEdit(blank);
    setIsEditingTrip(true);
    setCurrentNavKey('trip_add');
  };

  const handleDeleteActivity = (activityId: string) => {
    deleteActivity(activityId);
    setSelectedCompareIds((prev) => prev.filter((id) => id !== activityId));
    removeDeletedActivityFromAllUsers(activityId);
  };

  const handleDeleteTrip = (tripId: string) => {
    deleteTrip(tripId);
    removeDeletedActivityFromAllUsers(tripId);
  };

  const handleDeleteEquipment = (equipmentId: string) => {
    deleteEquipment(equipmentId);
    removeEquipmentReference(equipmentId);
    removeTripEquipmentReference(equipmentId);
    removeDeletedEquipmentFromAllUsers(equipmentId);
  };

  const handleDeleteLogisticsVehicle = (vehicleId: string) => {
    deleteVehicle(vehicleId);
    removeDeletedLogisticsFromAllUsers(vehicleId);
  };

  const handleToggleCompare = (activity: Activity) => {
    setSelectedCompareIds((prev) => {
      if (prev.includes(activity.id)) return prev.filter((id) => id !== activity.id);
      if (prev.length >= 3) return [...prev.slice(1), activity.id];
      return [...prev, activity.id];
    });
  };

  const runFinanceSyncForBooking = useCallback(
    (
      booking: BookingRequest | TripBooking,
      bookingKind: 'activity_booking' | 'trip_booking',
      cancelReason?: string
    ) => {
      const entityId = 'activityId' in booking ? booking.activityId : undefined;
      const entityTitle = 'activityName' in booking ? booking.activityName : booking.tripTitle;
      const matchedActivity =
        bookingKind === 'activity_booking'
          ? activities.find((a) => a.id === entityId || a.name === entityTitle)
          : trips.find((t) => t.id === entityId || t.name === entityTitle) ||
            activities.find((a) => a.id === entityId || a.name === entityTitle);
      const bookingDate =
        'tripDate' in booking ? booking.tripDate : booking.departureDate;
      const costProfile = resolveCostProfileForEntityAndDate(
        ownerCostProfiles,
        matchedActivity?.id || entityId || '',
        bookingKind === 'trip_booking' ? 'trip' : 'activity',
        bookingDate
      );

      const allocation = computeBookingPartnerAllocations({
        booking,
        bookingKind,
        activity: matchedActivity,
        costProfile,
        equipments,
        logisticsVehicles,
        personProfiles,
        users: unifiedPlatformUsers,
        wallets,
        platformPricingSettings,
        coordinatorDispatches
      });

      syncBookingFinance(allocation);

      const isCancelledOrRejected =
        booking.status === 'rejected' ||
        booking.status === 'auto_cancelled' ||
        booking.status === 'cancelled';

      if (isCancelledOrRejected && allocation.paidNowEGP <= 0) {
        void reverseBookingPartnerLedgerEntries(
          booking.id,
          cancelReason || booking.rejectionReason || 'إلغاء الحجز ورد المستحقات'
        );
      } else if (allocation.paidNowEGP > 0) {
        void syncBookingPartnerLedgerEntries(allocation);
      }
    },
    [
      activities,
      coordinatorDispatches,
      equipments,
      logisticsVehicles,
      ownerCostProfiles,
      personProfiles,
      platformPricingSettings,
      reverseBookingPartnerLedgerEntries,
      syncBookingFinance,
      syncBookingPartnerLedgerEntries,
      trips,
      unifiedPlatformUsers,
      wallets
    ]
  );

  const resyncBookingById = useCallback(
    (bookingId: string, bookingKind: 'activity_booking' | 'trip_booking') => {
      if (bookingKind === 'activity_booking') {
        const target = activityBookings.find((b) => b.id === bookingId);
        if (target) runFinanceSyncForBooking(target, 'activity_booking');
      } else {
        const target = tripBookings.find((tb) => tb.id === bookingId);
        if (target) runFinanceSyncForBooking(target, 'trip_booking');
      }
    },
    [activityBookings, runFinanceSyncForBooking, tripBookings]
  );

  const notifyCoordinatorForBooking = useCallback(
    (booking: BookingRequest | TripBooking, bookingKind: 'activity_booking' | 'trip_booking') => {
      const entityId = 'activityId' in booking ? booking.activityId : undefined;
      const activityName =
        'activityName' in booking ? booking.activityName : booking.tripTitle;
      const matched =
        bookingKind === 'activity_booking'
          ? activities.find((a) => a.id === entityId || a.name === activityName)
          : trips.find((t) => t.id === entityId || t.name === activityName) ||
            activities.find((a) => a.id === entityId || a.name === activityName);
      const companyOwnerId = matched?.owner?.id || currentUser.parentSubscriberId || currentUser.id;
      const companyName =
        matched?.owner?.companyName ||
        matched?.owner?.name ||
        currentUser.companyName ||
        'الشركة';
      const tripDate = 'tripDate' in booking ? booking.tripDate : booking.departureDate;
      const slotLabel = 'slotLabel' in booking ? booking.slotLabel : booking.departureTime;
      pushNewBookingNotification({
        companyOwnerId,
        companyName,
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        activityName,
        customerName: booking.customerName,
        tripDate,
        slotLabel
      });
    },
    [activities, currentUser.companyName, currentUser.id, currentUser.parentSubscriberId, pushNewBookingNotification, trips]
  );

  const restoreActivitySlotOnCancel = useCallback((req: BookingRequest) => {
    const totalPax = req.adultsCount + req.childrenCount + req.infantsCount;
    setActivities((prev) =>
      prev.map((act) => {
        if (act.id !== req.activityId && act.name !== req.activityName) return act;
        const updatedAct: Activity = {
          ...act,
          slots: act.slots.map((slot) => {
            if (slot.timeLabel !== req.slotLabel) return slot;
            const newBooked = Math.max(0, slot.bookedCount - totalPax);
            return {
              ...slot,
              bookedCount: newBooked,
              availableCount: Math.min(slot.maxCapacity, Math.max(0, slot.maxCapacity - newBooked))
            };
          }),
          stats: {
            ...act.stats,
            bookingsCount: Math.max(0, (act.stats.bookingsCount || 0) - 1),
            revenueEGP: Math.max(0, (act.stats.revenueEGP || 0) - (req.totalPriceEGP || 0)),
            revenueEUR: Math.max(
              0,
              Number(((act.stats.revenueEUR || 0) - (req.totalPriceEUR || 0)).toFixed(2))
            )
          }
        };
        void saveActivityToDb(updatedAct);
        return updatedAct;
      })
    );
  }, [setActivities]);

  const updateTripSlotsAndStats = useCallback(
    (tb: TripBooking, deltaSign: 1 | -1) => {
      const totalPax = tb.adultsCount + tb.childrenCount + tb.infantsCount;
      setTrips((prev) =>
        prev.map((trp) => {
          if (trp.id !== tb.activityId && trp.name !== tb.tripTitle) return trp;
          const updatedTrip: TripRecord = {
            ...trp,
            slots: trp.slots.map((slot) => {
              if (slot.timeLabel !== tb.departureTime) return slot;
              const newBooked = Math.max(0, slot.bookedCount + deltaSign * totalPax);
              return {
                ...slot,
                bookedCount: newBooked,
                availableCount: Math.min(
                  slot.maxCapacity,
                  Math.max(0, slot.maxCapacity - newBooked)
                )
              };
            }),
            stats: {
              ...trp.stats,
              bookingsCount: Math.max(0, (trp.stats.bookingsCount || 0) + deltaSign),
              revenueEGP: Math.max(
                0,
                (trp.stats.revenueEGP || 0) + deltaSign * (tb.totalPriceEGP || 0)
              ),
              revenueEUR: Math.max(
                0,
                Number(
                  ((trp.stats.revenueEUR || 0) + deltaSign * (tb.totalPriceEUR || 0)).toFixed(2)
                )
              )
            }
          };
          void saveTripToDb(updatedTrip);
          return updatedTrip;
        })
      );
    },
    [setTrips]
  );

  const handleApproveBooking = (req: BookingRequest) => {
    const approvedBooking: BookingRequest = { ...req, status: 'approved' };
    setActivityBookings((prev) =>
      prev.map((r) => (r.id === req.id ? approvedBooking : r))
    );
    logAuditEvent({
      actor: currentUser,
      action: 'approve',
      domain: 'booking',
      entityId: req.id,
      entityName: req.activityName,
      summary: `اعتمد ${currentUser.name} حجز النشاط «${req.activityName}» للعميل ${req.customerName}`
    });
    setActivities((prev) =>
      prev.map((act) => {
        if (act.id !== req.activityId) return act;
        const totalPax = req.adultsCount + req.childrenCount + req.infantsCount;
        const updatedAct: Activity = {
          ...act,
          slots: act.slots.map((slot) => {
            if (slot.timeLabel !== req.slotLabel) return slot;
            const newBooked = slot.bookedCount + totalPax;
            return {
              ...slot,
              bookedCount: newBooked,
              availableCount: Math.max(0, slot.maxCapacity - newBooked)
            };
          }),
          stats: {
            ...act.stats,
            bookingsCount: act.stats.bookingsCount + 1,
            revenueEGP: act.stats.revenueEGP + req.totalPriceEGP,
            revenueEUR: act.stats.revenueEUR + req.totalPriceEUR
          }
        };
        void saveActivityToDb(updatedAct);
        return updatedAct;
      })
    );
    runFinanceSyncForBooking(approvedBooking, 'activity_booking');
  };

  const handleRejectBooking = (bookingId: string, reason: string) => {
    const target = activityBookings.find((r) => r.id === bookingId);
    if (!target) return;
    const paidEGP =
      target.paymentStatus === 'paid'
        ? target.totalPriceEGP
        : target.paymentStatus === 'deposit'
          ? target.depositAmountEGP ?? Math.round((target.totalPriceEGP || 0) * 0.3)
          : 0;
    const paidEUR =
      target.paymentStatus === 'paid'
        ? target.totalPriceEUR
        : target.paymentStatus === 'deposit'
          ? target.depositAmountEUR ?? Number(((target.totalPriceEUR || 0) * 0.3).toFixed(2))
          : 0;
    const hasPaid = paidEGP > 0 || paidEUR > 0;
    const updatedRejected: BookingRequest = {
      ...target,
      status: 'rejected',
      rejectionReason: reason,
      ...(hasPaid
        ? {
            refundStatus: 'full_refund_pending',
            refundAmountEGP: paidEGP,
            refundAmountEUR: paidEUR,
            cancellationPolicySummary: 'تم رفض الحجز من الإدارة — استرداد كامل للمبلغ المدفوع'
          }
        : {})
    };
    setActivityBookings((prev) =>
      prev.map((r) => (r.id === bookingId ? updatedRejected : r))
    );
    logAuditEvent({
      actor: currentUser,
      action: 'reject',
      domain: 'booking',
      entityId: bookingId,
      entityName: target.activityName || bookingId,
      summary: `رفض ${currentUser.name} حجز النشاط «${target.activityName || bookingId}»`,
      details: reason ? `السبب: ${reason}` : undefined
    });
    runFinanceSyncForBooking(updatedRejected, 'activity_booking', reason);
  };

  const handleCreateCustomerBooking = (booking: BookingRequest) => {
    setActivityBookings((prev) =>
      prev.some((b) => b.id === booking.id) ? prev : [booking, ...prev]
    );
    logAuditEvent({
      actor: currentUser,
      action: 'create',
      domain: 'booking',
      entityId: booking.id,
      entityName: booking.activityName,
      summary: `حجز مباشر من بوابة العملاء (#${booking.bookingCode}) للعميل «${booking.customerName}»`
    });
    if (booking.paymentStatus === 'paid' || booking.paymentStatus === 'deposit') {
      runFinanceSyncForBooking(booking, 'activity_booking');
    }
    notifyCoordinatorForBooking(booking, 'activity_booking');
    if (!booking.id.startsWith('pub-req-')) {
      void fetch('/api/public/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking)
      }).catch(() => undefined);
    }
  };

  const handleCreateTripBooking = (tripBooking: TripBooking) => {
    setTripBookings((prev) =>
      prev.some((tb) => tb.id === tripBooking.id) ? prev : [tripBooking, ...prev]
    );
    logAuditEvent({
      actor: currentUser,
      action: 'create',
      domain: 'booking',
      entityId: tripBooking.id,
      entityName: tripBooking.tripTitle,
      summary: `حجز رحلة مباشر من بوابة العملاء (#${tripBooking.bookingCode}) للعميل «${tripBooking.customerName}»`
    });
    if (tripBooking.paymentStatus === 'paid' || tripBooking.paymentStatus === 'deposit') {
      runFinanceSyncForBooking(tripBooking, 'trip_booking');
    }
    notifyCoordinatorForBooking(tripBooking, 'trip_booking');
  };

  const handleCancelCustomerBooking = async (
    bookingId: string,
    reason: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const target = activityBookings.find((b) => b.id === bookingId);
    if (target?.status === 'auto_cancelled') {
      return { ok: true };
    }
    const cleanReason = reason.trim() || 'تم الإلغاء بواسطة العميل من بوابة الحجوزات';
    const act = target ? activities.find((a) => a.id === target.activityId) : undefined;
    const paidEGP =
      target?.paymentStatus === 'paid'
        ? target.totalPriceEGP
        : target?.paymentStatus === 'deposit'
          ? target.depositAmountEGP ?? Math.round((target.totalPriceEGP || 0) * 0.3)
          : 0;
    const paidEUR =
      target?.paymentStatus === 'paid'
        ? target.totalPriceEUR
        : target?.paymentStatus === 'deposit'
          ? target.depositAmountEUR ?? Number(((target.totalPriceEUR || 0) * 0.3).toFixed(2))
          : 0;
    const localEval = target
      ? evaluateCancellationRefund({
          policy: act?.cancellationPolicy,
          tripDate: target.tripDate,
          slotLabel: target.slotLabel,
          paidAmountEGP: paidEGP,
          paidAmountEUR: paidEUR
        })
      : null;

    if (target && (target.status === 'approved' || target.status === 'completed')) {
      restoreActivitySlotOnCancel(target);
    }

    const cancelledBooking: BookingRequest | null = target
      ? {
          ...target,
          status: 'auto_cancelled',
          rejectionReason: cleanReason,
          ...(localEval
            ? {
                refundStatus:
                  paidEGP <= 0 && paidEUR <= 0
                    ? 'none'
                    : localEval.tier === 'full'
                      ? 'full_refund_pending'
                      : localEval.tier === 'partial'
                        ? 'partial_refund_pending'
                        : 'none',
                refundAmountEGP: localEval.refundAmountEGP,
                refundAmountEUR: localEval.refundAmountEUR,
                cancellationPolicySummary: localEval.summaryAr
              }
            : {})
        }
      : null;

    if (cancelledBooking) {
      setActivityBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? cancelledBooking : b))
      );
      runFinanceSyncForBooking(cancelledBooking, 'activity_booking', cleanReason);
    }
    logAuditEvent({
      actor: currentUser,
      action: 'status_change',
      domain: 'booking',
      entityId: bookingId,
      entityName: target?.activityName || bookingId,
      summary: `ألغى العميل «${target?.customerName || currentUser.name}» الحجز (#${target?.bookingCode || bookingId})`,
      details: cleanReason
    });

    try {
      const res = await fetch(`/api/public/bookings/${encodeURIComponent(bookingId)}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerPhone: target?.customerPhone || currentUser.phone,
          bookingCode: target?.bookingCode,
          reason: cleanReason
        })
      });
      if (res.ok) {
        const data = (await res.json()) as { booking?: BookingRequest };
        if (data.booking) {
          const merged = target ? { ...target, ...data.booking } : data.booking;
          setActivityBookings((prev) =>
            prev.map((b) => (b.id === bookingId ? { ...b, ...data.booking } : b))
          );
          runFinanceSyncForBooking(merged, 'activity_booking', cleanReason);
        }
      }
      return { ok: true };
    } catch {
      return { ok: true };
    }
  };

  const handleCancelTripBooking = async (
    tripBookingId: string,
    reason: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const target = tripBookings.find((tb) => tb.id === tripBookingId);
    if (target?.status === 'cancelled') {
      return { ok: true };
    }
    const cleanReason = reason.trim() || 'تم الإلغاء بواسطة العميل من بوابة الحجوزات';
    const trp = target
      ? trips.find((t) => t.id === target.activityId || t.name === target.tripTitle)
      : undefined;
    const paidEGP =
      target?.paymentStatus === 'paid'
        ? target.totalPriceEGP
        : target?.paymentStatus === 'deposit'
          ? target.depositAmountEGP ?? Math.round((target.totalPriceEGP || 0) * 0.3)
          : 0;
    const paidEUR =
      target?.paymentStatus === 'paid'
        ? target.totalPriceEUR
        : target?.paymentStatus === 'deposit'
          ? target.depositAmountEUR ?? Number(((target.totalPriceEUR || 0) * 0.3).toFixed(2))
          : 0;
    const localEval = target
      ? evaluateCancellationRefund({
          policy: trp?.cancellationPolicy,
          tripDate: target.departureDate,
          slotLabel: target.departureTime,
          paidAmountEGP: paidEGP,
          paidAmountEUR: paidEUR
        })
      : null;

    if (target && (target.status === 'confirmed' || target.status === 'completed')) {
      updateTripSlotsAndStats(target, -1);
    }

    const cancelledTrip: TripBooking | null = target
      ? {
          ...target,
          status: 'cancelled',
          rejectionReason: cleanReason,
          ...(localEval
            ? {
                refundStatus:
                  paidEGP <= 0 && paidEUR <= 0
                    ? 'none'
                    : localEval.tier === 'full'
                      ? 'full_refund_pending'
                      : localEval.tier === 'partial'
                        ? 'partial_refund_pending'
                        : 'none',
                refundAmountEGP: localEval.refundAmountEGP,
                refundAmountEUR: localEval.refundAmountEUR,
                cancellationPolicySummary: localEval.summaryAr
              }
            : {})
        }
      : null;

    if (cancelledTrip) {
      setTripBookings((prev) =>
        prev.map((tb) => (tb.id === tripBookingId ? cancelledTrip : tb))
      );
      runFinanceSyncForBooking(cancelledTrip, 'trip_booking', cleanReason);
    }
    logAuditEvent({
      actor: currentUser,
      action: 'status_change',
      domain: 'booking',
      entityId: tripBookingId,
      entityName: target?.tripTitle || tripBookingId,
      summary: `ألغى العميل «${target?.customerName || currentUser.name}» حجز الرحلة (#${target?.bookingCode || tripBookingId})`,
      details: cleanReason
    });

    try {
      const res = await fetch(
        `/api/public/trip-bookings/${encodeURIComponent(tripBookingId)}/cancel`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerPhone: target?.customerPhone || currentUser.phone,
            bookingCode: target?.bookingCode,
            reason: cleanReason
          })
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { tripBooking?: TripBooking };
        if (data.tripBooking) {
          const merged = target ? { ...target, ...data.tripBooking } : data.tripBooking;
          setTripBookings((prev) =>
            prev.map((tb) => (tb.id === tripBookingId ? { ...tb, ...data.tripBooking } : tb))
          );
          runFinanceSyncForBooking(merged, 'trip_booking', cleanReason);
        }
      }
      return { ok: true };
    } catch {
      return { ok: true };
    }
  };

  const handleOwnerCancelActivityBooking = (req: BookingRequest, reason: string) => {
    if (req.status === 'auto_cancelled') return;
    const cleanReason = reason.trim() || 'إلغاء إداري من مالك النشاط';
    if (req.status === 'approved' || req.status === 'completed') {
      restoreActivitySlotOnCancel(req);
    }
    const paidEGP =
      req.paymentStatus === 'paid'
        ? req.totalPriceEGP
        : req.paymentStatus === 'deposit'
          ? req.depositAmountEGP ?? Math.round((req.totalPriceEGP || 0) * 0.3)
          : 0;
    const paidEUR =
      req.paymentStatus === 'paid'
        ? req.totalPriceEUR
        : req.paymentStatus === 'deposit'
          ? req.depositAmountEUR ?? Number(((req.totalPriceEUR || 0) * 0.3).toFixed(2))
          : 0;
    const hasPaid = paidEGP > 0 || paidEUR > 0;
    const updated: BookingRequest = {
      ...req,
      status: 'auto_cancelled',
      rejectionReason: cleanReason,
      refundStatus: hasPaid ? 'full_refund_pending' : 'none',
      refundAmountEGP: paidEGP,
      refundAmountEUR: paidEUR,
      cancellationPolicySummary: hasPaid
        ? 'إلغاء من مزوّد الخدمة — استرداد كامل للمبلغ المدفوع'
        : 'إلغاء من مزوّد الخدمة (حجز غير مدفوع)'
    };
    setActivityBookings((prev) => prev.map((b) => (b.id === req.id ? updated : b)));
    runFinanceSyncForBooking(updated, 'activity_booking', cleanReason);
    logAuditEvent({
      actor: currentUser,
      action: 'status_change',
      domain: 'booking',
      entityId: req.id,
      entityName: req.activityName,
      summary: `ألغى ${currentUser.name} حجز النشاط (#${req.bookingCode}) وتم استرداد المقاعد وتسوية المستحقات`,
      details: cleanReason
    });
  };

  const handleOwnerCancelTripBooking = (tb: TripBooking, reason: string) => {
    if (tb.status === 'cancelled') return;
    const cleanReason = reason.trim() || 'إلغاء إداري من مشغل الرحلة';
    if (tb.status === 'confirmed' || tb.status === 'completed') {
      updateTripSlotsAndStats(tb, -1);
    }
    const paidEGP =
      tb.paymentStatus === 'paid'
        ? tb.totalPriceEGP
        : tb.paymentStatus === 'deposit'
          ? tb.depositAmountEGP ?? Math.round((tb.totalPriceEGP || 0) * 0.3)
          : 0;
    const paidEUR =
      tb.paymentStatus === 'paid'
        ? tb.totalPriceEUR
        : tb.paymentStatus === 'deposit'
          ? tb.depositAmountEUR ?? Number(((tb.totalPriceEUR || 0) * 0.3).toFixed(2))
          : 0;
    const hasPaid = paidEGP > 0 || paidEUR > 0;
    const updated: TripBooking = {
      ...tb,
      status: 'cancelled',
      rejectionReason: cleanReason,
      refundStatus: hasPaid ? 'full_refund_pending' : 'none',
      refundAmountEGP: paidEGP,
      refundAmountEUR: paidEUR,
      cancellationPolicySummary: hasPaid
        ? 'إلغاء من مزوّد الخدمة — استرداد كامل للمبلغ المدفوع'
        : 'إلغاء من مزوّد الخدمة (حجز غير مدفوع)'
    };
    setTripBookings((prev) => prev.map((item) => (item.id === tb.id ? updated : item)));
    runFinanceSyncForBooking(updated, 'trip_booking', cleanReason);
    logAuditEvent({
      actor: currentUser,
      action: 'status_change',
      domain: 'booking',
      entityId: tb.id,
      entityName: tb.tripTitle,
      summary: `ألغى ${currentUser.name} حجز الرحلة (#${tb.bookingCode}) وتم استرداد المقاعد وتسوية المستحقات`,
      details: cleanReason
    });
  };

  const handleSettleBookingRefund = (
    bookingId: string,
    kind: 'activity_booking' | 'trip_booking'
  ) => {
    if (kind === 'activity_booking') {
      setActivityBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, refundStatus: 'refund_settled' } : b))
      );
    } else {
      setTripBookings((prev) =>
        prev.map((tb) => (tb.id === bookingId ? { ...tb, refundStatus: 'refund_settled' } : tb))
      );
    }
    markAllocationRefundSettled(bookingId);
    logAuditEvent({
      actor: currentUser,
      action: 'approve',
      domain: 'finance',
      entityId: bookingId,
      entityName: `استرداد الحجز ${bookingId}`,
      summary: `أكد ${currentUser.name} إتمام رد المستحقات المالية للحجز (${bookingId})`
    });
  };

  const handleTripBookingStatusUpdated = (
    updatedTripBooking: TripBooking,
    previousStatus: TripBooking['status']
  ) => {
    if (
      previousStatus === 'pending_approval' &&
      (updatedTripBooking.status === 'confirmed' || updatedTripBooking.status === 'completed')
    ) {
      updateTripSlotsAndStats(updatedTripBooking, 1);
    } else if (
      (previousStatus === 'confirmed' || previousStatus === 'completed') &&
      updatedTripBooking.status === 'cancelled'
    ) {
      updateTripSlotsAndStats(updatedTripBooking, -1);
    }
    if (updatedTripBooking.status === 'completed') {
      coordinatorDispatches.forEach((d) => {
        if (
          d.bookingId === updatedTripBooking.id &&
          (d.overallStatus === 'assigned' || d.overallStatus === 'internal_agreed')
        ) {
          markDispatchCompleted(d.id);
        }
      });
    }
    runFinanceSyncForBooking(updatedTripBooking, 'trip_booking');
  };

  const handleRescheduleCustomerBooking = async (
    bookingId: string,
    tripDate: string,
    slotLabel: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const target = activityBookings.find((b) => b.id === bookingId);
    try {
      const res = await fetch(`/api/public/bookings/${encodeURIComponent(bookingId)}/reschedule`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerPhone: target?.customerPhone || currentUser.phone,
          bookingCode: target?.bookingCode,
          tripDate,
          slotLabel
        })
      });
      if (!res.ok && res.status === 400) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        return { ok: false, error: err?.error || 'الموعد المختار غير متاح.' };
      }
    } catch {
      // fall through to local optimistic state when offline
    }

    setActivityBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              tripDate,
              slotLabel,
              status: 'pending_approval',
              rejectionReason: undefined
            }
          : b
      )
    );
    logAuditEvent({
      actor: currentUser,
      action: 'update',
      domain: 'booking',
      entityId: bookingId,
      entityName: target?.activityName || bookingId,
      summary: `عدّل العميل «${target?.customerName || currentUser.name}» موعد الحجز (#${target?.bookingCode || bookingId}) إلى ${tripDate} · ${slotLabel}`
    });
    return { ok: true };
  };

  const handleRescheduleTripBooking = async (
    tripBookingId: string,
    departureDate: string,
    departureTime: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const target = tripBookings.find((tb) => tb.id === tripBookingId);
    try {
      const res = await fetch(
        `/api/public/trip-bookings/${encodeURIComponent(tripBookingId)}/reschedule`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerPhone: target?.customerPhone || currentUser.phone,
            bookingCode: target?.bookingCode,
            departureDate,
            departureTime
          })
        }
      );
      if (!res.ok && res.status === 400) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        return { ok: false, error: err?.error || 'الموعد المختار غير متاح.' };
      }
    } catch {
      // fall through to local optimistic state when offline
    }

    setTripBookings((prev) =>
      prev.map((tb) =>
        tb.id === tripBookingId
          ? {
              ...tb,
              departureDate,
              departureTime,
              status: 'pending_approval',
              rejectionReason: undefined
            }
          : tb
      )
    );
    logAuditEvent({
      actor: currentUser,
      action: 'update',
      domain: 'booking',
      entityId: tripBookingId,
      entityName: target?.tripTitle || tripBookingId,
      summary: `عدّل العميل «${target?.customerName || currentUser.name}» موعد الرحلة (#${target?.bookingCode || tripBookingId}) إلى ${departureDate} · ${departureTime}`
    });
    return { ok: true };
  };

  const handleCompleteActivityBooking = (req: BookingRequest) => {
    const completedBooking: BookingRequest = {
      ...req,
      status: 'completed',
      paymentStatus: 'paid'
    };
    setActivityBookings((prev) =>
      prev.map((r) => (r.id === req.id ? completedBooking : r))
    );
    coordinatorDispatches.forEach((d) => {
      if (
        d.bookingId === req.id &&
        (d.overallStatus === 'assigned' || d.overallStatus === 'internal_agreed')
      ) {
        markDispatchCompleted(d.id);
      }
    });
    logAuditEvent({
      actor: currentUser,
      action: 'status_change',
      domain: 'booking',
      entityId: req.id,
      entityName: req.activityName,
      summary: `أكد ${currentUser.name} تأدية وإتمام النشاط «${req.activityName}» للعميل ${req.customerName} (#${req.bookingCode})`
    });
    runFinanceSyncForBooking(completedBooking, 'activity_booking');
  };

  const handleAddCustomerReview = (review: CustomerReviewRecord) => {
    setReviews((prev) =>
      prev.some((r) => r.id === review.id) ? prev : [review, ...prev]
    );
    logAuditEvent({
      actor: currentUser,
      action: 'create',
      domain: 'activity',
      entityId: review.id,
      entityName: review.targetTitle,
      summary: `أضاف العميل «${review.customerName}» تقييم (${review.rating}/5) على «${review.targetTitle}»`
    });
  };

  const handleUpdateDriverMissionStatus = (
    bookingId: string,
    bookingKind: 'activity_booking' | 'trip_booking',
    status: DriverMissionStatus
  ) => {
    const updatedAt = new Date().toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit'
    });
    setDriverMissions((prev) => {
      const existing = prev.find((m) => m.bookingId === bookingId);
      if (existing) {
        return prev.map((m) =>
          m.bookingId === bookingId
            ? { ...m, status, assignedDriverName: currentUser.name, updatedAt }
            : m
        );
      }
      const next: DriverMissionRecord = {
        bookingId,
        bookingKind,
        status,
        assignedDriverName: currentUser.name,
        updatedAt
      };
      return [next, ...prev];
    });
    if (status === 'completed') {
      if (bookingKind === 'activity_booking') {
        const existing = activityBookings.find((b) => b.id === bookingId);
        if (existing && (existing.status === 'approved' || existing.status === 'completed')) {
          const completed: BookingRequest = {
            ...existing,
            status: 'completed',
            paymentStatus: 'paid'
          };
          setActivityBookings((prev) => prev.map((b) => (b.id === bookingId ? completed : b)));
          runFinanceSyncForBooking(completed, 'activity_booking');
        }
      } else {
        const existing = tripBookings.find((tb) => tb.id === bookingId);
        if (existing && (existing.status === 'confirmed' || existing.status === 'completed')) {
          const completed: TripBooking = {
            ...existing,
            status: 'completed',
            paymentStatus: 'paid'
          };
          setTripBookings((prev) => prev.map((tb) => (tb.id === bookingId ? completed : tb)));
          runFinanceSyncForBooking(completed, 'trip_booking');
        }
      }
      coordinatorDispatches.forEach((d) => {
        if (
          d.bookingId === bookingId &&
          (d.overallStatus === 'assigned' || d.overallStatus === 'internal_agreed')
        ) {
          markDispatchCompleted(d.id);
        }
      });
    }
    logAuditEvent({
      actor: currentUser,
      action: 'status_change',
      domain: 'logistics',
      entityId: bookingId,
      entityName: `مهمة توصيل ${bookingId}`,
      summary: `حدّث السائق/المندوب ${currentUser.name} حالة المهمة الميدانية إلى «${status}»`
    });
  };

  const handleAddMaintenanceBlock = (block: ResourceMaintenanceBlock) => {
    setMaintenanceBlocks((prev) => [block, ...prev]);
    logAuditEvent({
      actor: currentUser,
      action: 'create',
      domain: 'equipment',
      entityId: block.id,
      entityName: block.resourceName,
      summary: `جدول ${currentUser.name} فترة إيقاف/صيانة لـ «${block.resourceName}» (${block.startDate} → ${block.endDate})`
    });
  };

  const handleDeleteMaintenanceBlock = (blockId: string) => {
    const target = maintenanceBlocks.find((b) => b.id === blockId);
    setMaintenanceBlocks((prev) => prev.filter((b) => b.id !== blockId));
    logAuditEvent({
      actor: currentUser,
      action: 'delete',
      domain: 'equipment',
      entityId: blockId,
      entityName: target?.resourceName || blockId,
      summary: `أزال ${currentUser.name} حجز الصيانة (${target?.resourceName || blockId})`
    });
  };

  // Status counters
  const publishedCount = activities.filter((a) => a.status === 'published').length;
  const pendingReviewCount = activities.filter((a) => a.status === 'pending_review').length;
  const pendingBookingsCount = activityBookings.filter(
    (b) => b.status === 'pending_approval'
  ).length;
  const ownedEquipmentCount = equipments.filter((eq) =>
    equipmentBelongsToEditableUser(eq, currentUser)
  ).length;
  const partnerOwnedVehicles = logisticsVehicles.filter((v) =>
    vehicleBelongsToPartner(v, currentUser)
  );
  const partnerOwnedEquipments = equipments.filter((eq) =>
    equipmentBelongsToEditableUser(eq, currentUser)
  );
  const partnerAssetsCount = partnerOwnedVehicles.length + partnerOwnedEquipments.length;
  const partnerDocumentsCount = partnerDocuments.filter(
    (d) => d.ownerUserId === currentUser.id
  ).length;
  const primaryAssetCodeLabel =
    partnerOwnedVehicles[0]?.plateOrCode ||
    partnerOwnedEquipments[0]?.operationalData.serialOrRegistrationNo ||
    undefined;
  const partnerRequestsCount = React.useMemo(() => {
    const activeActs = activityBookings.filter(
      (b) => b.status !== 'rejected' && b.status !== 'auto_cancelled' && b.status !== 'completed'
    ).length;
    const activeTrips = tripBookings.filter(
      (tb) => tb.status !== 'cancelled' && tb.status !== 'completed'
    ).length;
    return activeActs + activeTrips;
  }, [activityBookings, tripBookings]);

  const coordinatorUnreadCount = React.useMemo(() => {
    const rk = resolveUserRoleKey(currentUser);
    const companyId = currentUser.parentSubscriberId || currentUser.id;
    return coordinatorNotifications.filter((n) => {
      if (n.read) return false;
      if (rk === 'platform_admin') return true;
      return !n.companyOwnerId || n.companyOwnerId === companyId || n.companyOwnerId === currentUser.id;
    }).length;
  }, [coordinatorNotifications, currentUser]);

  const isCustomerShell = resolveUserRoleKey(currentUser) === 'customer';
  const todayIsoForCatalog = new Date().toISOString().split('T')[0];
  const visibleCustomerItems = React.useMemo(() => {
    const base = [...activities, ...trips].filter((item) =>
      isExperienceVisibleForCustomer(item, currentUser)
    );
    if (currentUser.customerScope === 'company' && currentUser.registeredCompanyId) {
      const existingIds = new Set(base.map((it) => it.id));
      const enabledMarkups = Object.values(subscriberResaleMarkups).filter(
        (entry) =>
          entry &&
          entry.subscriberId === currentUser.registeredCompanyId &&
          isResaleEntryVisibleOnChannel(entry, 'company_storefront')
      );
      if (enabledMarkups.length > 0) {
        const resaleMap = new Map(enabledMarkups.map((e) => [e.activityId, e]));
        [...activities, ...trips].forEach((item) => {
          if (item.status !== 'published' || existingIds.has(item.id)) return;
          const entry = resaleMap.get(item.id);
          if (entry) {
            existingIds.add(item.id);
            base.push(
              applySubscriberProfitToExperience(item, entry, {
                assignSubscriberAsOwner: true
              })
            );
          }
        });
      }
    } else if (currentUser.customerScope !== 'company') {
      const platformMarkups = Object.values(subscriberResaleMarkups).filter((entry) =>
        isResaleEntryVisibleOnChannel(entry, 'platform_storefront')
      );
      if (platformMarkups.length > 0) {
        const actById = new Map(activities.map((a) => [a.id, a]));
        const tripById = new Map(trips.map((t) => [t.id, t]));
        const addedPlatformIds = new Set(base.map((it) => it.id));

        platformMarkups.forEach((entry) => {
          const srcItem =
            entry.activityKind === 'trip'
              ? tripById.get(entry.activityId) || actById.get(entry.activityId)
              : actById.get(entry.activityId) || tripById.get(entry.activityId);
          if (!srcItem || srcItem.status !== 'published') return;
          if (srcItem.owner?.id === entry.subscriberId) return;
          if (addedPlatformIds.has(entry.id)) return;

          addedPlatformIds.add(entry.id);
          base.push(
            applySubscriberProfitToExperience(srcItem, entry, {
              overrideCatalogId: entry.id,
              assignSubscriberAsOwner: true
            })
          );
        });
      }
    }
    return base;
  }, [activities, trips, currentUser, subscriberResaleMarkups]);
  const visibleCustomerItemIdSet = React.useMemo(
    () => new Set(visibleCustomerItems.map((it) => it.id)),
    [visibleCustomerItems]
  );
  const customerCatalogCount = visibleCustomerItems.length;
  const customerActiveCollectionsCount = React.useMemo(() => {
    const prefs = effectiveStorefrontSiteSettings?.collectionPreferences || [];
    const prefMap = new Map(prefs.map((p) => [p.collectionId, p]));
    return activityCollections.filter((c) => {
      if (c.status !== 'active') return false;
      const pref = prefMap.get(c.id);
      if (pref && pref.visible === false) return false;
      return c.activityIds.some((id) => visibleCustomerItemIdSet.has(id));
    }).length;
  }, [activityCollections, visibleCustomerItemIdSet, effectiveStorefrontSiteSettings]);
  const customerActivePackagesCount = React.useMemo(
    () =>
      tourPackages.filter((p) => {
        if (p.status !== 'active') return false;
        const isCompClient =
          resolveUserRoleKey(currentUser) === 'customer' &&
          currentUser.customerScope === 'company' &&
          Boolean(currentUser.registeredCompanyId);
        if (isCompClient) {
          return (
            p.ownerId === currentUser.registeredCompanyId || p.channels?.companyWebsite === true
          );
        }
        return p.channels?.zanozaPlatform !== false;
      }).length,
    [tourPackages, currentUser]
  );
  const customerActiveOffersCount = visibleCustomerItems.filter((item) =>
    hasActiveOfferForCustomer(
      item,
      todayIsoForCatalog,
      resolveAudienceByNationality(currentUser.nationality || 'مصر')
    )
  ).length;
  const normalizedCurrentUserPhone = (currentUser.phone || '').replace(/[^\d]/g, '').trim();
  const customerMyBookingsCount = normalizedCurrentUserPhone
    ? activityBookings.filter(
        (b) => (b.customerPhone || '').replace(/[^\d]/g, '').trim() === normalizedCurrentUserPhone
      ).length +
      tripBookings.filter(
        (b) => (b.customerPhone || '').replace(/[^\d]/g, '').trim() === normalizedCurrentUserPhone
      ).length
    : 0;

  const partnerOptionsForBookings = React.useMemo(
    () => [
      ...unifiedPlatformUsers
        .filter((u) => {
          const rk = resolveUserRoleKey(u);
          return rk === 'delegate' || rk === 'bazaar_owner' || rk === 'tour_guide';
        })
        .map((u) => ({ id: u.id, name: u.name, role: u.role })),
      ...personProfiles
        .filter((p) => p.roles.includes('crew_rep'))
        .filter((p) => !unifiedPlatformUsers.some((u) => u.id === p.linkedUserId))
        .map((p) => ({
          id: p.linkedUserId || p.id,
          name: p.name,
          role: 'مندوب / طاقم'
        }))
    ],
    [unifiedPlatformUsers, personProfiles]
  );

  const registeredCustomersForBookings = React.useMemo(() => {
    const byKey = new Map<
      string,
      {
        id: string;
        name: string;
        phone: string;
        nationality?: string;
        preferredLanguage?: string;
        label?: string;
      }
    >();
    const ownerId = currentUser.id;
    const ownerCompanyClean = (currentUser.companyName || '').trim();

    const belongsToCurrentSubscriber = (entry: {
      registeredCompanyId?: string;
      registeredCompanyName?: string;
      addedByUserId?: string;
      customerScope?: 'platform' | 'company';
    }) => {
      if (entry.registeredCompanyId && entry.registeredCompanyId === ownerId) {
        return true;
      }
      if (entry.addedByUserId && entry.addedByUserId === ownerId) {
        return true;
      }
      if (
        entry.customerScope === 'company' &&
        !entry.registeredCompanyId &&
        ownerCompanyClean &&
        (entry.registeredCompanyName || '').trim() === ownerCompanyClean
      ) {
        return true;
      }
      return false;
    };

    const addCustomer = (entry: {
      id: string;
      name: string;
      phone: string;
      nationality?: string;
      preferredLanguage?: string;
    }) => {
      const cleanName = (entry.name || '').trim();
      const cleanPhone = (entry.phone || '').trim();
      if (!cleanName) return;
      const key = cleanPhone ? cleanPhone.replace(/[^\d]/g, '') || cleanName : cleanName;
      if (byKey.has(key)) return;
      byKey.set(key, {
        id: entry.id,
        name: cleanName,
        phone: cleanPhone,
        nationality: entry.nationality,
        preferredLanguage: entry.preferredLanguage,
        label: cleanPhone ? `${cleanName} — ${cleanPhone}` : cleanName
      });
    };

    for (const mu of managedUsers) {
      if (mu.fixedRole === 'customer' && belongsToCurrentSubscriber(mu)) {
        addCustomer({
          id: mu.userId,
          name: mu.personName,
          phone: mu.phone || '',
          nationality: mu.nationality,
          preferredLanguage: mu.preferredLanguage
        });
      }
    }

    for (const u of unifiedPlatformUsers) {
      if (resolveUserRoleKey(u) === 'customer' && belongsToCurrentSubscriber(u)) {
        addCustomer({
          id: u.id,
          name: u.name,
          phone: u.phone || '',
          nationality: u.nationality,
          preferredLanguage: u.preferredLanguage
        });
      }
    }

    return Array.from(byKey.values());
  }, [managedUsers, unifiedPlatformUsers, currentUser.id, currentUser.companyName]);

  const currentUserPersonProfile = React.useMemo(() => {
    const cleanPh = (currentUser.phone || '').replace(/[^\d+]/g, '').trim();
    return (
      personProfiles.find(
        (p) =>
          p.linkedUserId === currentUser.id ||
          (cleanPh && (p.phone || '').replace(/[^\d+]/g, '').trim() === cleanPh)
      ) || null
    );
  }, [personProfiles, currentUser.id, currentUser.phone]);

  const handleOpenPartnerWelcomePreview = useCallback((inviteSubscriberId?: string) => {
    setPartnerPortalInviteId(inviteSubscriberId);
    setIsPartnerPortalAdminPreview(true);
    setIsPartnerOnboardingView(true);
  }, []);

  const exitPartnerOnboardingUrl = useCallback(() => {
    setIsPartnerOnboardingView(false);
    setIsPartnerPortalAdminPreview(false);
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('portal');
        url.searchParams.delete('invite');
        url.searchParams.delete('company');
        url.searchParams.delete('roles');
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore URL cleanup error
      }
    }
  }, []);

  const handleCompletePartnerOnboarding = useCallback(
    async (payload: PartnerPortalOnboardingPayload) => {
      const {
        token,
        user,
        selectedRoles,
        personRoles,
        country,
        city,
        bioNotes,
        onboardingFields,
        uploadedDocuments,
        inviteSubscriberId,
        inviteCompanyName,
        createdVehicle,
        createdEquipment
      } = payload;

      setInMemoryAuthToken(token);
      setAuthToken(token);
      setCurrentUser(user);

      const noteSegments = [
        `الصفات المختارة: ${selectedRoles.map((r) => r.name).join(' + ')}`,
        country ? `الدولة: ${country}` : '',
        city ? `المدينة: ${city}` : '',
        inviteCompanyName ? `بدعوة من: ${inviteCompanyName}` : '',
        bioNotes || ''
      ].filter(Boolean);

      await createOrUpdatePersonProfile({
        id: `prof-${user.id}`,
        name: user.name,
        companyName: user.companyName,
        phone: user.phone,
        email: user.email,
        tier: 'شريك قيد المراجعة',
        roles: personRoles.length > 0 ? personRoles : ['platform_member'],
        notes: noteSegments.join(' · '),
        linkedUserId: user.id,
        subscriptionStatus: 'native_member',
        verificationStatus: 'pending_review',
        partnerRoleTypeIds: selectedRoles.map((r) => r.id),
        partnerOnboardingFields: onboardingFields,
        invitedBySubscriberId: inviteSubscriberId,
        invitedByCompanyName: inviteCompanyName
      });

      for (const doc of uploadedDocuments) {
        addPartnerDocument({
          ...doc,
          ownerUserId: user.id,
          status: 'pending_review'
        });
      }

      if (createdVehicle) {
        createVehicle(createdVehicle);
      }
      if (createdEquipment) {
        createEquipment(createdEquipment);
      }

      void refreshAuthStatus();
      exitPartnerOnboardingUrl();
      setCurrentNavKey(getDefaultNavKeyForUser(user));
    },
    [
      addPartnerDocument,
      createEquipment,
      createOrUpdatePersonProfile,
      createVehicle,
      exitPartnerOnboardingUrl,
      refreshAuthStatus
    ]
  );

  const handleApprovePartnerVerification = useCallback(
    async (profile: PersonProfile, nextStatus: 'verified' | 'rejected') => {
      await updatePartnerVerificationStatus(profile.id, nextStatus);
      const targetUserId = profile.linkedUserId;
      if (targetUserId) {
        updatePartnerDocumentsStatusForUser(
          targetUserId,
          nextStatus === 'verified' ? 'valid' : 'pending_review'
        );
        if (currentUser.id === targetUserId) {
          setCurrentUser((prev) => ({
            ...prev,
            partnerVerificationStatus: nextStatus
          }));
        }
        if (authToken) {
          void fetch('/api/auth/partner-verification', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`
            },
            body: JSON.stringify({ userId: targetUserId, status: nextStatus })
          })
            .then(() => refreshAuthStatus())
            .catch(() => undefined);
        }
      }
    },
    [
      authToken,
      currentUser.id,
      refreshAuthStatus,
      updatePartnerDocumentsStatusForUser,
      updatePartnerVerificationStatus
    ]
  );

  return (
    <div
      data-zanoza-template={
        effectiveDesignTokens.isCustomTemplate ? 'custom' : effectiveAppliedTheme.templateId
      }
      data-zanoza-is-light={effectiveDesignTokens.isLight ? 'true' : 'false'}
      data-zanoza-accent={effectiveAppliedTheme.colorPreset}
      data-zanoza-radius={effectiveAppliedTheme.radiusMode}
      style={{ fontFamily: `'${effectiveAppliedTheme.fontFamily}', sans-serif` }}
      className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-cyan-500/20 selection:text-cyan-200"
    >
      {isPartnerOnboardingView ? (
        <PartnerWelcomePortal
          aboutZanoza={aboutZanoza}
          partnerRoleTypes={partnerRoleTypes}
          allPlatformUsers={unifiedPlatformUsers}
          personProfiles={personProfiles}
          countriesRef={countriesRef}
          citiesRef={citiesRef}
          meetingPointsRef={meetingPointsRef}
          equipmentUnitKinds={equipmentUnitKinds}
          equipmentTypes={equipmentTypes}
          manufacturers={manufacturers}
          manufacturerModels={manufacturerModels}
          portalVariantLabel={initialPartnerRoute.portalVariantLabel}
          inviteSubscriberId={partnerPortalInviteId}
          inviteCompanyNameParam={initialPartnerRoute.inviteCompanyName}
          preselectedRoleCodes={initialPartnerRoute.preselectedRoleCodes}
          isAdminPreview={isPartnerPortalAdminPreview}
          onExitPortal={exitPartnerOnboardingUrl}
          onLoginSuccess={(token, user) => {
            setInMemoryAuthToken(token);
            setAuthToken(token);
            setCurrentUser(user);
            void refreshAuthStatus();
            exitPartnerOnboardingUrl();
            setCurrentNavKey(getDefaultNavKeyForUser(user));
          }}
          onCompletePartnerOnboarding={handleCompletePartnerOnboarding}
        />
      ) : isCustomerShell ? (
        <CustomerMasterLayout
          activeSection={customerPortalSection}
          onSelectSection={setCustomerPortalSection}
          currency={customerCurrency}
          onChangeCurrency={setCustomerCurrency}
          lang={customerLang}
          onChangeLang={handleCustomerLangChange}
          catalogCount={customerCatalogCount}
          collectionsCount={customerActiveCollectionsCount}
          packagesCount={customerActivePackagesCount}
          offersCount={customerActiveOffersCount}
          myBookingsCount={customerMyBookingsCount}
          favoritesCount={favoriteIds.length}
          reviewsCount={reviews.length}
          currentUser={currentUser}
          allUsers={unifiedPlatformUsers}
          onSwitchUser={setCurrentUser}
          onOpenAuthModal={() => setShowAuthModal(true)}
          isAuthenticatedSession={Boolean(authToken)}
          siteSettings={effectiveStorefrontSiteSettings}
        >
          <CustomerStorefrontView
            activities={activities}
            trips={trips}
            activityCollections={activityCollections}
            tourPackages={tourPackages}
            equipments={equipments}
            logisticsVehicles={logisticsVehicles}
            maintenanceBlocks={maintenanceBlocks}
            reviews={reviews}
            platformPricingSettings={platformPricingSettings}
            activityBookings={activityBookings}
            tripBookings={tripBookings}
            driverMissions={driverMissions}
            inTripRequests={inTripRequests}
            currentUser={currentUser}
            allUsers={unifiedPlatformUsers}
            companies={platformCompaniesForSignup}
            siteSettings={effectiveStorefrontSiteSettings}
            onCompleteCustomerProfile={handleCompleteCustomerProfile}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavorite}
            onCreateCustomerBooking={handleCreateCustomerBooking}
            onCreateTripBooking={handleCreateTripBooking}
            onCancelCustomerBooking={handleCancelCustomerBooking}
            onCancelTripBooking={handleCancelTripBooking}
            onRescheduleCustomerBooking={handleRescheduleCustomerBooking}
            onRescheduleTripBooking={handleRescheduleTripBooking}
            onAddReview={handleAddCustomerReview}
            activeSection={customerPortalSection}
            onChangeSection={setCustomerPortalSection}
            currency={customerCurrency}
            onChangeCurrency={setCustomerCurrency}
            lang={customerLang}
            onChangeLang={handleCustomerLangChange}
            onSaveActivity={handleSaveActivityWithSupplierJournal}
            onSaveTrip={handleSaveTripWithSupplierJournal}
            translationRecords={translationRecords}
            hasLoadedTranslations={hasLoadedTranslations}
            onUpsertTranslationRecord={upsertTranslationRecord}
            subscriberResaleMarkups={subscriberResaleMarkups}
            supportInquiries={supportInquiries}
            onSubmitSupportInquiry={handleSubmitSupportInquiry}
            isStandaloneCustomerShell
          />
        </CustomerMasterLayout>
      ) : (
        <>
          <Sidebar
            currentKey={currentNavKey}
            onSelectKey={handleNavSelect}
            isOpenMobile={isMobileSidebarOpen}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
            publishedCount={publishedCount}
            pendingReviewCount={pendingReviewCount}
            tripsCount={trips.length}
            equipmentCount={ownedEquipmentCount}
            partnersCount={partners.length}
            logisticsCount={logisticsVehicles.length}
            pendingBookingsCount={pendingBookingsCount}
            inTripRequestsCount={inTripRequests.length}
            favoritesCount={totalFavoritesCount}
            auditLogsCount={auditLogs.length}
            operationalCostsCount={ownerCostProfiles.length}
            personProfilesCount={personProfiles.length}
            pendingClaimRequestsCount={pendingClaimsForCurrentUser.length}
            managedUsersCount={managedUsers.length}
            partnerRequestsCount={partnerRequestsCount}
            partnerAssetsCount={partnerAssetsCount}
            partnerDocumentsCount={partnerDocumentsCount}
            coordinatorUnreadCount={coordinatorUnreadCount}
            primaryAssetCodeLabel={primaryAssetCodeLabel}
            onQuickAddPartnerAsset={handleQuickAddPartnerAsset}
            currentUser={currentUser}
            customAllowedNavKeys={currentUserAllowedNavKeys}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          />

          <div
            className={`${
              isSidebarCollapsed ? 'lg:mr-20' : 'lg:mr-72'
            } min-h-screen flex flex-col transition-all duration-300`}
          >
            <Navbar
              currentNavKey={currentNavKey}
              onSelectNav={handleNavSelect}
              onQuickAddPartnerAsset={handleQuickAddPartnerAsset}
              onToggleMobileSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
              onNewActivity={() => handleNewActivity()}
              onOpenSpecGuide={() => setShowSpecGuideModal(true)}
              onOpenBookingsQueue={() => setShowBookingsModal(true)}
              pendingBookingsCount={pendingBookingsCount}
              publishedCount={publishedCount}
              pendingReviewCount={pendingReviewCount}
              currentUser={currentUser}
              allUsers={unifiedPlatformUsers}
              onSwitchUser={setCurrentUser}
              userFavoritesCounts={userFavoritesCounts}
              isSidebarCollapsed={isSidebarCollapsed}
              onToggleSidebarCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
              onOpenPersonProfiles={() => handleNavSelect('person_profiles')}
              isAuthenticatedSession={Boolean(authToken)}
              adminConfigured={authStatus.adminConfigured}
              onOpenAuthModal={() => setShowAuthModal(true)}
            />

            <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
              {currentNavKey.startsWith('partner_portal_') && (
                <PartnerPortalHub
                  activeNavKey={currentNavKey}
                  onNavigate={handleNavSelect}
                  currentUser={currentUser}
                  wallets={wallets}
                  allocations={allocations}
                  bilateralLedger={bilateralLedger}
                  personProfiles={personProfiles}
                  settlements={settlements}
                  activities={activities}
                  trips={trips}
                  activityBookings={activityBookings}
                  tripBookings={tripBookings}
                  logisticsVehicles={logisticsVehicles}
                  equipments={equipments}
                  equipmentTypes={equipmentTypes}
                  driverMissions={driverMissions}
                  partnerDocuments={partnerDocuments}
                  partnerRequestDecisions={partnerRequestDecisions}
                  openAddAssetTrigger={partnerAddAssetTrigger}
                  onUpdateMissionStatus={handleUpdateDriverMissionStatus}
                  onUpdateRequestDecision={updateRequestDecision}
                  onRequestSettlement={handleRequestSettlement}
                  onCreateVehicle={createVehicle}
                  onUpdateVehicle={updateVehicle}
                  onDeleteVehicle={handleDeleteLogisticsVehicle}
                  onChangeVehicleStatus={changeVehicleStatus}
                  onCreateEquipment={createEquipment}
                  onUpdateEquipment={updateEquipment}
                  onDeleteEquipment={handleDeleteEquipment}
                  onChangeEquipmentStatus={changeEquipmentStatus}
                  onSaveProfile={handleSavePartnerProfile}
                  onAddDocument={addPartnerDocument}
                  onUpdateDocument={updatePartnerDocument}
                  onDeleteDocument={deletePartnerDocument}
                  coordinatorDispatches={coordinatorDispatches}
                  governanceSettings={governanceSettings}
                  partnerPenalties={coordinatorPenalties}
                  onAcceptCoordinatorOffer={(dispatchId, candidateIds, assetInfo) => {
                    const res = acceptBroadcastOffer(dispatchId, candidateIds, assetInfo);
                    if (res.ok && res.updated) {
                      resyncBookingById(res.updated.bookingId, res.updated.bookingKind);
                    }
                    return { ok: res.ok, error: res.error };
                  }}
                  onRejectCoordinatorOffer={rejectBroadcastOffer}
                  onWithdrawCoordinatorOffer={(dispatchId, candidateIds, reason, gov) => {
                    const res = withdrawAcceptedOffer(dispatchId, candidateIds, reason, gov);
                    if (res.penalty) {
                      recordPartnerPenaltyDeduction(res.penalty);
                    }
                    const target = coordinatorDispatches.find((d) => d.id === dispatchId);
                    if (target) {
                      resyncBookingById(target.bookingId, target.bookingKind);
                    }
                    return { penalty: res.penalty, graceExempt: res.graceExempt };
                  }}
                  onOpenCustomerBooking={() => handleNavSelect('customer_storefront')}
                />
              )}

              {currentNavKey === 'coordinator_dispatch' && (
                <CoordinatorDispatchView
                  currentUser={currentUser}
                  allUsers={unifiedPlatformUsers}
                  activities={activities}
                  trips={trips}
                  activityBookings={activityBookings}
                  tripBookings={tripBookings}
                  resaleMarkupsByKey={subscriberResaleMarkups}
                  personProfiles={personProfiles}
                  equipments={equipments}
                  logisticsVehicles={logisticsVehicles}
                  dispatches={coordinatorDispatches}
                  penalties={coordinatorPenalties}
                  notifications={coordinatorNotifications}
                  governance={governanceSettings}
                  onCreateBroadcastDispatch={(input) => {
                    const created = createBroadcastDispatch(input);
                    resyncBookingById(created.bookingId, created.bookingKind);
                    return created;
                  }}
                  onCreateInternalAgreement={(input) => {
                    const created = createInternalAgreement(input);
                    resyncBookingById(created.bookingId, created.bookingKind);
                    return created;
                  }}
                  onCancelAndReassignDispatch={(dispatchId, reason, applyPenalty, gov) => {
                    const res = cancelAndReassignDispatch(dispatchId, reason, applyPenalty, gov);
                    if (res.penalty) {
                      recordPartnerPenaltyDeduction(res.penalty);
                    }
                    if (res.cancelled) {
                      resyncBookingById(res.cancelled.bookingId, res.cancelled.bookingKind);
                    }
                    return res;
                  }}
                  onMarkDispatchCompleted={(dispatchId) => {
                    markDispatchCompleted(dispatchId);
                    const target = coordinatorDispatches.find((d) => d.id === dispatchId);
                    if (target) {
                      resyncBookingById(target.bookingId, target.bookingKind);
                    }
                  }}
                  onMarkNotificationRead={markNotificationRead}
                  onMarkAllNotificationsRead={markAllNotificationsRead}
                  onCreateCompanyPersonProfile={(inp) =>
                    createOrUpdatePersonProfile({
                      id: inp.id,
                      name: inp.name,
                      phone: inp.phone,
                      companyName: inp.companyName,
                      roles: inp.roles,
                      notes: inp.notes,
                      tier: 'طاقم داخلي',
                      subscriptionStatus: 'external_pending',
                      verificationStatus: 'verified'
                    })
                  }
                />
              )}

              {currentNavKey === 'dashboard' && (
                <DashboardOverview
                  activities={activities}
                  trips={trips}
                  equipments={equipments}
                  partnersCount={partners.length}
                  logisticsVehicles={logisticsVehicles}
                  currentUserId={currentUser.id}
                  currentUser={currentUser}
                  partnerVerificationStatus={
                    currentUserPersonProfile?.verificationStatus ||
                    currentUser.partnerVerificationStatus
                  }
                  wallets={wallets}
                  collections={collections}
                  transfers={transfers}
                  settlements={settlements}
                  platformPricingSettings={platformPricingSettings}
                  subscriberResaleMarkups={subscriberResaleMarkups}
                  onUpsertSubscriberResaleMarkup={upsertSubscriberResaleMarkup}
                  onRemoveSubscriberResaleMarkup={removeSubscriberResaleMarkup}
                  onOpenPartnerActivitiesPicker={handleOpenPartnerActivitiesPicker}
                  onNavigate={setCurrentNavKey}
                />
              )}

              {currentNavKey === 'additions_hub' && (
                <AdditionsHubView
                  currentUser={currentUser}
                  activities={activities}
                  trips={trips}
                  equipments={equipments}
                  equipmentTypes={equipmentTypes}
                  equipmentProperties={equipmentProperties}
                  pricingProperties={pricingProperties}
                  specGroups={specGroups}
                  categoryRecords={categoryRecords}
                  partners={partners}
                  personProfiles={personProfiles}
                  logisticsVehicles={logisticsVehicles}
                  equipmentUnitKinds={equipmentUnitKinds}
                  manufacturers={manufacturers}
                  manufacturerModels={manufacturerModels}
                  countriesRef={countriesRef}
                  citiesRef={citiesRef}
                  meetingPointsRef={meetingPointsRef}
                  costCatalogRef={costCatalogRef}
                  costProfiles={ownerCostProfiles}
                  onCreateEquipment={createEquipment}
                  onSyncEquipmentActivities={syncEquipmentActivityLinks}
                  onCreateVehicle={createVehicle}
                  onCreateOrUpdateProfile={createOrUpdatePersonProfile}
                  onCreateCustomer={(inp) =>
                    upsertCompanyCustomerFromClerk({ ...inp, companyUser: currentUser })
                  }
                  onCreateManagedPersonAccount={(inp) =>
                    addManagedUser({
                      personNumber: `USR-${1001 + managedUsers.length}`,
                      personName: inp.personName,
                      phone: inp.phone,
                      email: inp.email,
                      companyName: inp.companyName,
                      fixedRole: inp.fixedRole,
                      subscriptionType: inp.subscriptionType,
                      permissionMode: 'fixed_group'
                    })
                  }
                  onSaveCostProfile={saveCostProfile}
                  onSyncCostItemsToLedger={syncOperationalCostItemsToLedger}
                  onCreateEquipmentUnitKind={createEquipmentUnitKind}
                  onCreateManufacturer={createManufacturer}
                  onCreateManufacturerModel={createManufacturerModel}
                  onCreateCountryRef={createCountryRef}
                  onCreateCityRef={createCityRef}
                  onCreateMeetingPointRef={createMeetingPointRef}
                  onNavigate={handleNavSelect}
                  onSetPreselectedProfileForAsset={setPreselectedProfileForAsset}
                  initialBlock={additionsHubInit.block}
                  initialPersonPreset={additionsHubInit.personPreset}
                  presetSeed={additionsHubInit.seed}
                />
              )}

              {currentNavKey === 'customer_storefront' && (
                <CustomerStorefrontView
                  activities={activities}
                  trips={trips}
                  activityCollections={activityCollections}
                  tourPackages={tourPackages}
                  equipments={equipments}
                  logisticsVehicles={logisticsVehicles}
                  maintenanceBlocks={maintenanceBlocks}
                  reviews={reviews}
                  platformPricingSettings={platformPricingSettings}
                  activityBookings={activityBookings}
                  tripBookings={tripBookings}
                  driverMissions={driverMissions}
                  inTripRequests={inTripRequests}
                  currentUser={currentUser}
                  allUsers={unifiedPlatformUsers}
                  companies={platformCompaniesForSignup}
                  siteSettings={effectiveStorefrontSiteSettings}
                  previewOwnerId={storefrontPreviewOwnerId}
                  onChangePreviewOwnerId={setStorefrontPreviewOwnerId}
                  onCompleteCustomerProfile={handleCompleteCustomerProfile}
                  favoriteIds={favoriteIds}
                  onToggleFavorite={handleToggleFavorite}
                  onCreateCustomerBooking={handleCreateCustomerBooking}
                  onCreateTripBooking={handleCreateTripBooking}
                  onCancelCustomerBooking={handleCancelCustomerBooking}
                  onCancelTripBooking={handleCancelTripBooking}
                  onRescheduleCustomerBooking={handleRescheduleCustomerBooking}
                  onRescheduleTripBooking={handleRescheduleTripBooking}
                  onAddReview={handleAddCustomerReview}
                  lang={customerLang}
                  onChangeLang={handleCustomerLangChange}
                  onSaveActivity={handleSaveActivityWithSupplierJournal}
                  onSaveTrip={handleSaveTripWithSupplierJournal}
                  translationRecords={translationRecords}
                  hasLoadedTranslations={hasLoadedTranslations}
                  onUpsertTranslationRecord={upsertTranslationRecord}
                  subscriberResaleMarkups={subscriberResaleMarkups}
                  onUpsertSubscriberResaleMarkup={upsertSubscriberResaleMarkup}
                  onRemoveSubscriberResaleMarkup={removeSubscriberResaleMarkup}
                  supportInquiries={supportInquiries}
                  onSubmitSupportInquiry={handleSubmitSupportInquiry}
                />
              )}

          {currentNavKey === 'unified_reference' && (
            <UnifiedMasterReferenceHub
              currentUser={currentUser}
              activities={activities}
              categoryTree={categoryTree}
              categoryRecords={categoryRecords}
              onCreateCategory={handleCreateCategoryRecord}
              onUpdateCategory={handleUpdateCategoryRecord}
              onDeleteCategory={handleDeleteCategoryRecord}
              specGroups={specGroups}
              onCreateSpecGroup={createSpecGroup}
              onUpdateSpecGroup={updateSpecGroup}
              onDeleteSpecGroup={deleteSpecGroup}
              customTechnicalSpecs={customTechnicalSpecs}
              onChangeCustomTechnicalSpecs={handleSetCustomTechnicalSpecs}
              equipmentProperties={equipmentProperties}
              onChangeEquipmentProperties={changeEquipmentProperties}
              inclusionsCatalog={inclusionsCatalog}
              onCreateInclusionItem={createInclusionItem}
              onUpdateInclusionItem={updateInclusionItem}
              onDeleteInclusionItem={deleteInclusionItem}
              equipmentTypes={equipmentTypes}
              onSaveEquipmentTypes={setEquipmentTypes}
              equipments={equipments}
              logisticsVehicles={logisticsVehicles}
              masterAddons={masterAddons}
              onCreateMasterAddon={createMasterAddon}
              onUpdateMasterAddon={updateMasterAddon}
              onDeleteMasterAddon={deleteMasterAddon}
              equipmentUnitKinds={equipmentUnitKinds}
              onCreateEquipmentUnitKind={createEquipmentUnitKind}
              onUpdateEquipmentUnitKind={updateEquipmentUnitKind}
              onDeleteEquipmentUnitKind={deleteEquipmentUnitKind}
              manufacturers={manufacturers}
              onCreateManufacturer={createManufacturer}
              onUpdateManufacturer={updateManufacturer}
              onDeleteManufacturer={deleteManufacturer}
              manufacturerModels={manufacturerModels}
              onCreateManufacturerModel={createManufacturerModel}
              onUpdateManufacturerModel={updateManufacturerModel}
              onDeleteManufacturerModel={deleteManufacturerModel}
              countriesRef={countriesRef}
              onCreateCountryRef={createCountryRef}
              onUpdateCountryRef={updateCountryRef}
              onDeleteCountryRef={deleteCountryRef}
              citiesRef={citiesRef}
              onCreateCityRef={createCityRef}
              onUpdateCityRef={updateCityRef}
              onDeleteCityRef={deleteCityRef}
              meetingPointsRef={meetingPointsRef}
              onCreateMeetingPointRef={createMeetingPointRef}
              onUpdateMeetingPointRef={updateMeetingPointRef}
              onDeleteMeetingPointRef={deleteMeetingPointRef}
              costCatalogRef={costCatalogRef}
              costCatalogCategories={costCatalogCategories}
              onCreateCostCatalogCategory={createCostCatalogCategory}
              onCreateCostCatalogRef={createCostCatalogRef}
              onUpdateCostCatalogRef={updateCostCatalogRef}
              onDeleteCostCatalogRef={deleteCostCatalogRef}
              partnerRoleTypes={partnerRoleTypes}
              onCreatePartnerRoleType={createPartnerRoleType}
              onUpdatePartnerRoleType={updatePartnerRoleType}
              onDeletePartnerRoleType={deletePartnerRoleType}
              masterDocumentsCatalog={masterDocumentsCatalog}
              onCreateMasterDocument={createMasterDocumentRef}
              onUpdateMasterDocument={updateMasterDocumentRef}
              onDeleteMasterDocument={deleteMasterDocumentRef}
              onOpenPartnerWelcomePreview={handleOpenPartnerWelcomePreview}
              aboutZanoza={aboutZanoza}
              onUpdateAboutZanoza={updateAboutZanozaProfile}
              onResetAboutZanoza={resetAboutZanozaProfile}
              onResetAllMasterReference={async () => {
                await Promise.all([
                  handleResetCategories(),
                  resetAllSpecsAndEquipmentCatalogs(),
                  resetGroupsAndInclusionsCatalogs(),
                  Promise.resolve(resetMasterAddonsCatalog())
                ]);
              }}
            />
          )}

          <ActivitiesSection
            currentNavKey={currentNavKey}
            currentUser={currentUser}
            activities={activities}
            trips={trips}
            equipments={equipments}
            equipmentTypes={equipmentTypes}
            equipmentUnitKinds={equipmentUnitKinds}
            equipmentProperties={equipmentProperties}
            logisticsVehicles={logisticsVehicles}
            masterAddons={masterAddons}
            specGroups={specGroups}
            inclusionsCatalog={inclusionsCatalog}
            onCreateInclusionItem={createInclusionItem}
            isEditingActivity={isEditingActivity}
            setIsEditingActivity={setIsEditingActivity}
            selectedActivityForEdit={selectedActivityForEdit}
            setSelectedActivityForEdit={setSelectedActivityForEdit}
            selectedCompareIds={selectedCompareIds}
            favoriteIds={favoriteIds}
            activityCollections={activityCollections}
            setActivityCollections={handleSetActivityCollections}
            pricingProperties={pricingProperties}
            setPricingProperties={handleSetPricingProperties}
            customTechnicalSpecs={customTechnicalSpecs}
            platformPricingSettings={platformPricingSettings}
            categoryTree={categoryTree}
            categoryRecords={categoryRecords}
            onNavigate={setCurrentNavKey}
            onNewActivity={handleNewActivity}
            onSaveActivity={handleSaveActivityWithSupplierJournal}
            onAfterSaveActivity={(persisted) => {
              if (pausedEquipmentDraftForActivity) {
                handleReturnToEquipmentFromActivity(persisted);
              }
            }}
            onCancelActivityEdit={() => {
              if (pausedEquipmentDraftForActivity) {
                handleReturnToEquipmentFromActivity();
              }
            }}
            onDeleteActivity={handleDeleteActivity}
            onToggleStatus={toggleActivityStatus}
            onToggleCompare={handleToggleCompare}
            onClearCompare={() => setSelectedCompareIds([])}
            onToggleFavorite={handleToggleFavorite}
            onApplyOfferToActivity={applyOfferToActivity}
            onRemoveOffer={removeOfferFromActivity}
            onUpdateActivityPricing={updateActivityPricing}
            onAddCategoryToTree={handleAddCategoryToTree}
            onPreviewActivity={(act, clientMode) => {
              const kindHint = (act as { _kind?: 'activity' | 'trip'; entityKind?: 'trip' });
              const resolvedKind =
                kindHint._kind === 'trip' || kindHint.entityKind === 'trip' ? 'trip' : 'activity';
              setPreviewEntityKind(resolvedKind);
              setPreviewClientMode(clientMode);
              setPreviewActivity(act);
            }}
            registeredSuppliers={registeredSuppliersWithSubscribers}
            supplierJournals={supplierJournals}
            onAddRegisteredSupplier={addRegisteredSupplier}
            onSubscribeSupplierToPlatform={subscribeSupplierToPlatform}
            onSwitchToSubscribedUser={handleSwitchToSubscribedUser}
            countriesRef={countriesRef}
            citiesRef={citiesRef}
            meetingPointsRef={meetingPointsRef}
            onCreateCountryRef={createCountryRef}
            onCreateCityRef={createCityRef}
            onCreateMeetingPointRef={createMeetingPointRef}
            costProfiles={ownerCostProfiles}
            personProfiles={personProfiles}
            onSaveCostProfile={saveCostProfile}
            onSyncCostItemsToLedger={syncOperationalCostItemsToLedger}
            onOpenOperationalCosts={handleOpenOperationalCostsForEntity}
            subscriberResaleMarkups={subscriberResaleMarkups}
            onUpsertSubscriberResaleMarkup={upsertSubscriberResaleMarkup}
            onRemoveSubscriberResaleMarkup={removeSubscriberResaleMarkup}
            marketplaceExcludeOwnDefault={marketplaceExcludeOwnDefault}
            marketplacePickerNonce={marketplacePickerNonce}
            onOpenPartnerActivitiesPicker={handleOpenPartnerActivitiesPicker}
          />

          {(currentNavKey === 'person_profiles' ||
            currentNavKey === 'activity_equipment_partners') && (
            <PersonProfilesHub
              currentUser={currentUser}
              allPlatformUsers={unifiedPlatformUsers}
              personProfiles={personProfiles}
              bilateralLedger={bilateralLedger}
              pendingClaimsForCurrentUser={pendingClaimsForCurrentUser}
              outgoingClaimsForCurrentUser={outgoingClaimsForCurrentUser}
              activities={activities}
              trips={trips}
              equipments={equipments}
              logisticsVehicles={logisticsVehicles}
              supplierJournals={supplierJournals}
              onCreateOrUpdateProfile={createOrUpdatePersonProfile}
              onRequestPhoneSignup={requestPlatformSignupAndMatchPhone}
              onApproveClaim={approveClaimAndIsolateControls}
              onRejectClaim={rejectClaimRequest}
              onAddLedgerEntry={addManualBilateralLedgerEntry}
              onDeleteLedgerEntry={deleteBilateralLedgerEntry}
              onOpenAddEquipmentForProfile={(profile) => {
                setPreselectedProfileForAsset(profile);
                handleNavSelect('activity_equipment_add');
              }}
              onOpenAddVehicleForProfile={(profile) => {
                setPreselectedProfileForAsset(profile);
                handleNavSelect('logistics_add');
              }}
              onSwitchUser={handleSwitchToSubscribedUser}
              onNavigate={handleNavSelect}
              partnerDocuments={partnerDocuments}
              onApprovePartnerVerification={handleApprovePartnerVerification}
              onOpenPartnerWelcomePreview={handleOpenPartnerWelcomePreview}
            />
          )}

          <EquipmentSection
            currentNavKey={currentNavKey}
            currentUser={currentUser}
            equipments={equipments}
            equipmentTypes={equipmentTypes}
            equipmentProperties={equipmentProperties}
            pricingProperties={pricingProperties}
            specGroups={specGroups}
            activities={activities}
            categoryRecords={categoryRecords}
            partners={partners}
            personProfiles={personProfiles}
            preselectedProfileForAsset={preselectedProfileForAsset}
            onConsumePreselectedProfile={() => setPreselectedProfileForAsset(null)}
            onCreatePartner={createPartner}
            onUpdatePartner={updatePartner}
            onDeletePartner={deletePartner}
            onCreateEquipment={createEquipment}
            onUpdateEquipment={updateEquipment}
            onDeleteEquipment={handleDeleteEquipment}
            onSyncEquipmentActivities={syncEquipmentActivityLinks}
            onChangeEquipmentStatus={changeEquipmentStatus}
            onSaveEquipmentTypes={setEquipmentTypes}
            equipmentUnitKinds={equipmentUnitKinds}
            manufacturers={manufacturers}
            manufacturerModels={manufacturerModels}
            onCreateEquipmentUnitKind={createEquipmentUnitKind}
            onCreateManufacturer={createManufacturer}
            onCreateManufacturerModel={createManufacturerModel}
            onNavigate={setCurrentNavKey}
            onOpenActivityInEditor={(act) => {
              setSelectedActivityForEdit(act);
              setIsEditingActivity(true);
              setCurrentNavKey('activity_add');
            }}
            externalRestoredDraft={restoredEquipmentDraftFromActivity}
            onConsumeExternalRestoredDraft={() => setRestoredEquipmentDraftFromActivity(null)}
            onOpenAddActivityFromEquipment={handleOpenAddActivityFromEquipment}
          />

          {currentNavKey === 'equipment_occupancy' && (
            <OccupancyCalendarView
              activities={activities}
              equipments={equipments}
              logisticsVehicles={logisticsVehicles}
              activityBookings={activityBookings}
              tripBookings={tripBookings}
              maintenanceBlocks={maintenanceBlocks}
              onAddMaintenanceBlock={handleAddMaintenanceBlock}
              onDeleteMaintenanceBlock={handleDeleteMaintenanceBlock}
            />
          )}

          {(currentNavKey === 'logistics_manage' ||
            currentNavKey === 'logistics_add' ||
            currentNavKey === 'logistics_transfers') && (
            <LogisticsManagement
              mode={
                currentNavKey === 'logistics_add'
                  ? 'add'
                  : currentNavKey === 'logistics_transfers'
                    ? 'transfers'
                    : 'manage'
              }
              currentUser={currentUser}
              logisticsVehicles={logisticsVehicles}
              activities={activities}
              partners={partners}
              personProfiles={personProfiles}
              preselectedProfileForAsset={preselectedProfileForAsset}
              onConsumePreselectedProfile={() => setPreselectedProfileForAsset(null)}
              onCreateVehicle={createVehicle}
              onUpdateVehicle={updateVehicle}
              onDeleteVehicle={handleDeleteLogisticsVehicle}
              onChangeVehicleStatus={changeVehicleStatus}
              onNavigate={setCurrentNavKey}
              onOpenActivityInEditor={(act) => {
                setSelectedActivityForEdit(act);
                setIsEditingActivity(true);
                setCurrentNavKey('activity_add');
              }}
              manufacturers={manufacturers}
              manufacturerModels={manufacturerModels}
              onCreateManufacturer={createManufacturer}
              onCreateManufacturerModel={createManufacturerModel}
              countriesRef={countriesRef}
              citiesRef={citiesRef}
              meetingPointsRef={meetingPointsRef}
              onCreateCountryRef={createCountryRef}
              onCreateCityRef={createCityRef}
              onCreateMeetingPointRef={createMeetingPointRef}
            />
          )}

          {currentNavKey === 'driver_portal' && (
            <DriverFieldPortalView
              currentUser={currentUser}
              wallet={findWalletForParty(
                wallets,
                currentUser.id,
                `prof-${currentUser.id}`,
                currentUser.name,
                'driver'
              )}
              allocations={allocations}
              activities={activities}
              activityBookings={activityBookings}
              tripBookings={tripBookings}
              logisticsVehicles={logisticsVehicles}
              driverMissions={driverMissions}
              onUpdateMissionStatus={handleUpdateDriverMissionStatus}
              onNavigate={handleNavSelect}
            />
          )}

          <TripsSection
            currentNavKey={currentNavKey}
            activities={activities}
            trips={trips}
            isEditingTrip={isEditingTrip}
            setIsEditingTrip={setIsEditingTrip}
            selectedTripForEdit={selectedTripForEdit}
            setSelectedTripForEdit={setSelectedTripForEdit}
            onNewTrip={handleNewTrip}
            onSaveTrip={handleSaveTripWithSupplierJournal}
            onDeleteTrip={handleDeleteTrip}
            onToggleTripStatus={toggleTripStatus}
            onPreviewTrip={(trip, clientMode) => {
              setPreviewEntityKind('trip');
              setPreviewClientMode(clientMode);
              setPreviewActivity(trip);
            }}
            equipments={equipments}
            equipmentTypes={equipmentTypes}
            equipmentUnitKinds={equipmentUnitKinds}
            equipmentProperties={equipmentProperties}
            logisticsVehicles={logisticsVehicles}
            masterAddons={masterAddons}
            specGroups={specGroups}
            inclusionsCatalog={inclusionsCatalog}
            onCreateInclusionItem={createInclusionItem}
            activityCollections={activityCollections}
            setActivityCollections={handleSetActivityCollections}
            pricingProperties={pricingProperties}
            customTechnicalSpecs={customTechnicalSpecs}
            categoryTree={categoryTree}
            categoryRecords={categoryRecords}
            onAddCategoryToTree={handleAddCategoryToTree}
            onNavigate={setCurrentNavKey}
            selectedCompareIds={selectedCompareIds}
            onToggleCompare={handleToggleCompare}
            onClearCompare={() => setSelectedCompareIds([])}
            currentUser={currentUser}
            onAuditLog={logAuditEvent}
            registeredSuppliers={registeredSuppliersWithSubscribers}
            supplierJournals={supplierJournals}
            onAddRegisteredSupplier={addRegisteredSupplier}
            onSubscribeSupplierToPlatform={subscribeSupplierToPlatform}
            onSwitchToSubscribedUser={handleSwitchToSubscribedUser}
            countriesRef={countriesRef}
            citiesRef={citiesRef}
            meetingPointsRef={meetingPointsRef}
            onCreateCountryRef={createCountryRef}
            onCreateCityRef={createCityRef}
            onCreateMeetingPointRef={createMeetingPointRef}
            costProfiles={ownerCostProfiles}
            personProfiles={personProfiles}
            platformPricingSettings={platformPricingSettings}
            onSaveCostProfile={saveCostProfile}
            onSyncCostItemsToLedger={syncOperationalCostItemsToLedger}
            onOpenOperationalCosts={handleOpenOperationalCostsForEntity}
            packages={tourPackages}
            onSavePackage={upsertPackage}
            onDeletePackage={deletePackage}
          />

          <BookingsSection
            currentNavKey={currentNavKey}
            activities={activities}
            trips={trips}
            masterAddons={masterAddons}
            personProfiles={personProfiles}
            equipments={equipments}
            logisticsVehicles={logisticsVehicles}
            maintenanceBlocks={maintenanceBlocks}
            activityBookings={activityBookings}
            setActivityBookings={setActivityBookings}
            tripBookings={tripBookings}
            setTripBookings={setTripBookings}
            inTripRequests={inTripRequests}
            setInTripRequests={setInTripRequests}
            onApproveBooking={handleApproveBooking}
            onCompleteActivityBooking={handleCompleteActivityBooking}
            onRejectBooking={handleRejectBooking}
            onOwnerCancelActivityBooking={handleOwnerCancelActivityBooking}
            onOwnerCancelTripBooking={handleOwnerCancelTripBooking}
            onSettleBookingRefund={handleSettleBookingRefund}
            onBookingMutated={(booking, kind) => {
              runFinanceSyncForBooking(booking, kind);
              notifyCoordinatorForBooking(booking, kind);
            }}
            onTripBookingStatusUpdated={handleTripBookingStatusUpdated}
            partnerOptions={partnerOptionsForBookings}
            currentUser={currentUser}
            onAuditLog={logAuditEvent}
            onRegisterCompanyCustomer={(inp) =>
              upsertCompanyCustomerFromClerk({ ...inp, companyUser: currentUser })
            }
            onSaveActivity={handleSaveActivityWithSupplierJournal}
            onSaveTrip={handleSaveTripWithSupplierJournal}
            registeredCustomers={registeredCustomersForBookings}
            onNavigateToAddCustomer={() => {
              setAdditionsHubInit((prev) => ({
                block: 'person',
                personPreset: 'customer',
                seed: prev.seed + 1
              }));
              handleNavSelect('additions_hub');
            }}
          />

          <FinanceSection
            currentNavKey={currentNavKey}
            currentUser={currentUser}
            wallets={wallets}
            collections={collections}
            transfers={transfers}
            settlements={settlements}
            allocations={allocations}
            bilateralLedger={bilateralLedger}
            personProfiles={personProfiles}
            activities={activities}
            activityBookings={activityBookings}
            onInitiateTransfer={handleInitiateTransfer}
            onApproveTransfer={handleApproveTransfer}
            onRejectTransfer={handleRejectTransfer}
            onCreateWallet={createManualWallet}
            onAddNewCollection={handleAddNewCollection}
            onRequestSettlement={handleRequestSettlement}
            onAuditSettlement={handleAuditSettlement}
            onNavigate={handleNavSelect}
          />

          {currentNavKey === 'operational_costs' && (
            <OperationalCostsManager
              currentUser={currentUser}
              activities={activities}
              trips={trips}
              equipments={equipments}
              costCatalogRef={costCatalogRef}
              costProfiles={ownerCostProfiles}
              platformPricingSettings={platformPricingSettings}
              onSaveCostProfile={saveCostProfile}
              onDeleteCostProfile={deleteCostProfile}
              onDeleteMultipleCostProfiles={deleteMultipleCostProfiles}
              personProfiles={personProfiles}
              activityBookings={activityBookings}
              tripBookings={tripBookings}
              allocations={allocations}
              onSyncCostItemsToLedger={syncOperationalCostItemsToLedger}
              initialProductKey={preselectedCostProductKey}
              onConsumeInitialProductKey={() => setPreselectedCostProductKey(null)}
            />
          )}

          {currentNavKey === 'operational_costs_summary' && (
            <OperationalCostsSummaryView
              currentUser={currentUser}
              activities={activities}
              trips={trips}
              costProfiles={ownerCostProfiles}
              activityBookings={activityBookings}
              tripBookings={tripBookings}
              personProfiles={personProfiles}
              equipments={equipments}
              onOpenOperationalCostsForEntity={handleOpenOperationalCostsForEntity}
              onApproveRecordAndNavigate={(record) => {
                upsertTripCostRecord(record);
                setFocusedTripCostRecordId(record.id);
                handleNavSelect('trip_cost_records');
              }}
            />
          )}

          {currentNavKey === 'trip_cost_records' && (
            <TripCostRecordsView
              currentUser={currentUser}
              records={tripCostRecords}
              focusedRecordId={focusedTripCostRecordId}
              onConsumeFocusedRecord={() => setFocusedTripCostRecordId(null)}
              personProfiles={personProfiles}
              activities={activities}
              trips={trips}
              onMarkRecordTransferred={markRecordCostsTransferred}
              onSyncCostItemsToLedger={syncOperationalCostItemsToLedger}
              onCreditWalletsFromRecord={creditWalletsFromTripCostRecord}
              onDeleteRecord={deleteTripCostRecord}
              onOpenSummaryCalculator={() => handleNavSelect('operational_costs_summary')}
            />
          )}

          {currentNavKey === 'pricing_tool' && (
            <PricingToolManager
              settings={platformPricingSettings}
              onSaveSettings={handleSavePlatformPricingSettings}
            />
          )}

          {currentNavKey === 'activity_favorites' && (
            <FavoritesHub
              key={currentUser.id}
              currentUser={currentUser}
              activities={activities}
              translationRecords={translationRecords}
              favoriteActivityIds={favoriteIds}
              onToggleFavoriteActivity={handleToggleFavorite}
              onPreviewActivity={(act) => {
                const isOwn = activityBelongsToOwner(act, currentUser);
                setPreviewEntityKind('activity');
                setPreviewClientMode(!isOwn);
                setPreviewActivity(act);
              }}
              platformResources={platformResources}
              favoriteResourceIds={favoriteResourceIds}
              onToggleFavoriteResource={handleToggleFavoriteResource}
              equipments={equipments}
              equipmentTypes={equipmentTypes}
              favoriteEquipmentIds={favoriteEquipmentIds}
              onToggleFavoriteEquipment={handleToggleFavoriteEquipment}
              logisticsVehicles={logisticsVehicles}
              favoriteLogisticsIds={favoriteLogisticsIds}
              onToggleFavoriteLogistics={handleToggleFavoriteLogistics}
              onNavigate={handleNavSelect}
              folders={favoriteFolders}
              onCreateFolder={handleCreateFolder}
              onRenameFolder={handleRenameFolder}
              onDeleteFolder={handleDeleteFolder}
              onToggleItemInFolder={handleToggleItemInFolder}
            />
          )}

          {currentNavKey === 'performance_approvals' && (
            <AnalyticsConsole
              activities={activities}
              onApprovePlatformReview={(activityId) =>
                toggleActivityStatus(activityId, 'published')
              }
            />
          )}

          {currentNavKey === 'reports' && (
            <ReportsView
              activities={activities}
              collections={collections}
              wallets={wallets}
            />
          )}

          {currentNavKey === 'platform_audit_logs' && (
            <PlatformAuditLogsView
              auditLogs={auditLogs}
              onDeleteAuditLogs={deleteAuditLogs}
            />
          )}

          {currentNavKey === 'database_schemas' && <DatabaseSchemasView />}

          {(currentNavKey === 'user_management' ||
            currentNavKey === 'user_add' ||
            currentNavKey === 'user_permissions') && (
            <UserManagementView
              viewMode={
                currentNavKey === 'user_add'
                  ? 'user_add'
                  : currentNavKey === 'user_permissions'
                    ? 'user_permissions'
                    : 'full'
              }
              currentUser={currentUser}
              fixedTemplates={fixedTemplates}
              managedUsers={managedUsers}
              onAddUser={addManagedUser}
              onUpdateUser={updateManagedUser}
              onDeleteUser={deleteManagedUser}
              onUpdateFixedTemplate={updateFixedTemplate}
              onApplyFixedTemplateToUser={applyFixedTemplateToUser}
              onSavePermissionsChanges={savePermissionsChanges}
              onResetAllPermissions={resetAllPermissions}
              onSwitchToUser={(uid) => {
                const target = unifiedPlatformUsers.find((u) => u.id === uid);
                if (target) {
                  setIsEditingActivity(false);
                  setIsEditingTrip(false);
                  setPreviewActivity(null);
                  setCurrentUser(target);
                }
              }}
            />
          )}

          {currentNavKey === 'site_basic_settings' && (
            <SubscriberSiteSettingsView
              currentUser={currentUser}
              siteSettings={currentSiteSettings}
              currentTheme={currentTheme}
              customTemplates={getCustomTemplatesForOwner(currentUser.id)}
              activityCollections={activityCollections}
              onUpdateSiteSettings={updateCurrentUserSiteSettings}
              onResetSiteSettings={resetCurrentUserSiteSettings}
              onNavigateToThemeStudio={() => handleNavSelect('owner_theme_studio')}
              onPreviewStorefront={() => {
                setStorefrontPreviewOwnerId(currentUser.id);
                handleNavSelect('customer_storefront');
              }}
            />
          )}

          {currentNavKey === 'owner_theme_studio' && (
            <ThemeAppearanceStudio
              currentUser={currentUser}
              currentTheme={currentTheme}
              customTemplates={getCustomTemplatesForOwner(currentUser.id)}
              siteSettings={currentSiteSettings}
              onUpdateTheme={updateCurrentUserTheme}
              onResetTheme={resetCurrentUserTheme}
              onSaveCustomTemplate={saveCustomTemplate}
              onNavigateToSiteSettings={() => handleNavSelect('site_basic_settings')}
              onNavigateToTemplateDesigner={() => {
                setEditingCustomTemplateId(null);
                handleNavSelect('site_template_designer');
              }}
              onEditCustomTemplate={(tplId) => {
                setEditingCustomTemplateId(tplId);
                handleNavSelect('site_template_designer');
              }}
              onDeleteCustomTemplate={deleteCustomTemplate}
              onPreviewStorefront={() => {
                setStorefrontPreviewOwnerId(currentUser.id);
                handleNavSelect('customer_storefront');
              }}
            />
          )}

          {currentNavKey === 'site_template_designer' && (
            <TemplateDesignerStudio
              currentUser={currentUser}
              currentTheme={currentTheme}
              siteSettings={currentSiteSettings}
              customTemplates={getCustomTemplatesForOwner(currentUser.id)}
              editingTemplateId={editingCustomTemplateId}
              onClearEditingTemplate={() => setEditingCustomTemplateId(null)}
              onSaveCustomTemplate={saveCustomTemplate}
              onDeleteCustomTemplate={deleteCustomTemplate}
              onNavigateToThemeSelector={() => handleNavSelect('owner_theme_studio')}
              onPreviewStorefront={() => {
                setStorefrontPreviewOwnerId(currentUser.id);
                handleNavSelect('customer_storefront');
              }}
            />
          )}
        </main>

        <footer className="border-t border-slate-800/80 bg-slate-950/80 py-4 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span>منصة SanoSa السياحية (Siyahia) · نظام إدارة الأنشطة واليخوت والمحافظ المالية</span>
            <span className="font-mono text-[11px] text-slate-600">
              15 وحدة تشغيلية · 122 نقطة فنية معتمدة
            </span>
          </div>
        </footer>
      </div>

      <ActivityPreviewModal
        activity={previewActivity}
        clientMode={previewClientMode}
        onChangeClientMode={setPreviewClientMode}
        onClose={() => setPreviewActivity(null)}
        onOpenInEditor={(act) => {
          setPreviewActivity(null);
          if ((act as { _resellerProfitApplied?: boolean })._resellerProfitApplied) {
            setCurrentNavKey('activity_manage');
            return;
          }
          if (previewEntityKind === 'trip') {
            setSelectedTripForEdit(act as TripRecord);
            setIsEditingTrip(true);
            setCurrentNavKey('trip_add');
          } else {
            setSelectedActivityForEdit(act);
            setIsEditingActivity(true);
            setCurrentNavKey('activity_add');
          }
        }}
        equipments={equipments}
        equipmentTypes={equipmentTypes}
        platformPricingSettings={platformPricingSettings}
        terms={previewEntityKind === 'trip' ? TRIP_TERMINOLOGY : ACTIVITY_TERMINOLOGY}
      />

      {showSpecGuideModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-base text-white">وثيقة القرارات والمعايير المعتمدة (122 نقطة)</h3>
              <button
                onClick={() => setShowSpecGuideModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <DecisionGuideModal
              onNavigateToTab={(tab) => {
                setShowSpecGuideModal(false);
                if (tab === 'activities') setCurrentNavKey('activity_manage');
                else if (tab === 'editor') setCurrentNavKey('activity_add');
                else if (tab === 'wallets') setCurrentNavKey('finance_wallets');
                else if (tab === 'cashier') setCurrentNavKey('finance_cashier');
                else if (tab === 'compare') setCurrentNavKey('compare_activities');
                else if (tab === 'analytics') setCurrentNavKey('performance_approvals');
                else setCurrentNavKey('dashboard');
              }}
            />
          </div>
        </div>
      )}

      <BookingQueueModal
        isOpen={showBookingsModal}
        onClose={() => setShowBookingsModal(false)}
        activities={activities}
        requests={activityBookings}
        onApproveBooking={handleApproveBooking}
        onRejectBooking={handleRejectBooking}
      />
        </>
      )}

      <LoginOnboardingPage
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        currentUser={currentUser}
        isAuthenticatedSession={Boolean(authToken)}
        authStatus={authStatus}
        companies={platformCompaniesForSignup}
        partnerRoleTypes={partnerRoleTypes}
        activities={activities}
        equipmentTypes={equipmentTypes}
        equipmentProperties={equipmentProperties}
        pricingProperties={pricingProperties}
        specGroups={specGroups}
        categoryRecords={categoryRecords}
        partners={partners}
        personProfiles={personProfiles}
        equipmentUnitKinds={equipmentUnitKinds}
        onCreateEquipmentUnitKind={createEquipmentUnitKind}
        manufacturers={manufacturers}
        manufacturerModels={manufacturerModels}
        onCreateManufacturer={createManufacturer}
        onCreateManufacturerModel={createManufacturerModel}
        countriesRef={countriesRef}
        citiesRef={citiesRef}
        meetingPointsRef={meetingPointsRef}
        onCreateCountryRef={createCountryRef}
        onCreateCityRef={createCityRef}
        onCreateMeetingPointRef={createMeetingPointRef}
        onAuthSuccess={(token, user) => {
          setInMemoryAuthToken(token);
          setAuthToken(token);
          setCurrentUser(user);
          if (resolveUserRoleKey(user) === 'customer' && user.nationality) {
            setCustomerCurrency(resolveAutoCurrencyByNationality(user.nationality));
          }
          const allowed = getAllowedNavKeysForUser(user);
          if (
            isDriverOrEquipmentOwnerRole(user) ||
            !canUserAccessNavKey(user, currentNavKey, allowed)
          ) {
            setCurrentNavKey(getDefaultNavKeyForUser(user));
          }
        }}
        onCompleteOnboarding={async (payload: OnboardingRegistrationPayload) => {
          const {
            token,
            user,
            selectedBlock,
            country,
            city,
            licenseId,
            bioNotes,
            partnerRoleTypeId,
            partnerOnboardingFields,
            uploadedDocuments,
            createdVehicle,
            createdEquipment
          } = payload;

          setInMemoryAuthToken(token);
          setAuthToken(token);
          setCurrentUser(user);

          if (resolveUserRoleKey(user) === 'customer' && user.nationality) {
            setCustomerCurrency(resolveAutoCurrencyByNationality(user.nationality));
          }

          if (selectedBlock.roleKey !== 'customer') {
            const noteSegments = [
              `التخصص: ${selectedBlock.title}`,
              country ? `الدولة: ${country}` : '',
              city ? `المدينة: ${city}` : '',
              licenseId ? `رقم الترخيص / الكود: ${licenseId}` : '',
              bioNotes ? bioNotes : ''
            ].filter(Boolean);

            await createOrUpdatePersonProfile({
              id: `prof-${user.id}`,
              name: user.name,
              companyName: user.companyName,
              phone: user.phone,
              email: user.email,
              tier: user.tier,
              roles:
                selectedBlock.personRoles.length > 0
                  ? selectedBlock.personRoles
                  : ['platform_member'],
              notes: noteSegments.join(' · '),
              linkedUserId: user.id,
              subscriptionStatus: 'native_member',
              verificationStatus:
                selectedBlock.roleKey !== 'subscriber_owner' &&
                selectedBlock.roleKey !== 'trip_coordinator'
                  ? 'pending_review'
                  : uploadedDocuments && uploadedDocuments.length > 0
                    ? 'pending_review'
                    : undefined,
              partnerRoleTypeIds: partnerRoleTypeId ? [partnerRoleTypeId] : undefined,
              partnerOnboardingFields
            });

            if (uploadedDocuments && uploadedDocuments.length > 0) {
              for (const doc of uploadedDocuments) {
                addPartnerDocument({
                  ...doc,
                  ownerUserId: user.id,
                  status: 'pending_review'
                });
              }
            }

            if (createdVehicle) {
              createVehicle(createdVehicle);
            }
            if (createdEquipment) {
              createEquipment(createdEquipment);
              if (createdEquipment.linkedActivityIds && createdEquipment.linkedActivityIds.length > 0) {
                syncEquipmentActivityLinks(createdEquipment.id, createdEquipment.linkedActivityIds);
              }
            }
          }

          setCurrentNavKey(getDefaultNavKeyForUser(user));
        }}
        onLogout={() => {
          setInMemoryAuthToken(null);
          setAuthToken(null);
        }}
        onRefreshStatus={() => void refreshAuthStatus()}
      />
    </div>
  );
}
