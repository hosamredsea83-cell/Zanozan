import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  FolderTree,
  Plus,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Check,
  DollarSign,
  Calendar,
  Truck,
  Tag,
  Globe,
  Store,
  Share2,
  UserPlus,
  Building2,
  Phone,
  Shield,
  Youtube,
  Layers,
  Search,
  X,
  Clock,
  Database,
  Trash2,
  Image,
  BookOpen,
  UserCheck,
  Coins,
  ExternalLink,
  Wrench
} from 'lucide-react';
import { CollapsibleCreationBlock } from './CollapsibleCreationBlock';
import {
  Activity,
  CategoryRecord,
  Waypoint,
  PricingPropertyItem,
  CustomTechnicalSpecItem,
  MetaGroup,
  MetaField
} from '../../../types/activity';
import { AppUser } from '../../../types/auth';
import {
  EquipmentItem,
  EquipmentPropertyItem,
  EquipmentTypeDefinition
} from '../../../types/equipment';
import type { MasterAddonItem } from '../../../types/addon';
import {
  getInclusionKindMeta,
  type CityRecord,
  type CountryRecord,
  type EquipmentUnitKindItem,
  type InclusionCatalogItem,
  type InclusionKind,
  type MeetingPointRecord,
  type SpecGroupRecord
} from '../../../types/masterReference';
import {
  LOGISTICS_CATEGORY_LABELS,
  type LogisticsVehicle
} from '../../../types/logistics';
import type {
  RegisteredSupplierRecord,
  SupplierPricingJournalEntry
} from '../../../types/supplierJournal';
import {
  CategoryNode,
  sortItineraryWithAnchors,
  StoredChannelItem,
  StoredActivityPreset,
  StoredPricingPackage,
  RegisteredOwnerItem,
  StoredWaypointTemplate,
  StoredDurationPreset,
  StoredStatusOption
} from './creationReferenceData';
import { MultiLevelCategoryDropdown } from '../../activities/MultiLevelCategoryDropdown';
import {
  SharedBilingualNameDescBlock,
  StandardMediaUploader,
  type Asset
} from '../../shared';
import { ReferenceSelectWithAdd } from '../../shared/ReferenceSelectWithAdd';
import { INITIAL_COLLECTIONS, ActivityCollection } from '../../activities/CollectionsManager';
import { ActivityEquipmentSelector } from '../../activities/ActivityEquipmentSelector';
import { DynamicPricingRulesEditor } from '../../activities/DynamicPricingRulesEditor';
import { ActivityPaidAddonsEditor } from '../../activities/ActivityPaidAddonsEditor';
import { DirectProfitMarginPanel } from './DirectProfitMarginPanel';
import {
  PROFIT_MARGIN_VALIDATION_TAG,
  formatExternalProfitMarginLabel
} from '../../../utils/externalOwnerProfit';
import { resolveCategoryCompatibility } from '../../../utils/masterReferenceResolver';
import type { PersonProfile } from '../../../types/personProfile';
import {
  type ActivityCostProfile,
  type DepositSettlementMode,
  type OperationalCostLineItem,
  formatCostProfileDateRange
} from '../../../types/operationalCost';
import type { PlatformPricingSettings } from '../../pricing/PricingToolManager';
import {
  ACTIVITY_TERMINOLOGY,
  type EntityCreationOverrides,
  type EntityTerminologyConfig
} from './entityCreationTerminology';

export interface CreationReferenceTwoColumnViewProps {
  terms?: EntityTerminologyConfig;
  overrides?: EntityCreationOverrides;
  formData: Activity;
  setFormData: React.Dispatch<React.SetStateAction<Activity>>;
  categoryTree: CategoryNode[];
  addCategoryToTree: (parentPath: string[], name: string) => void;
  handleRemoveCategoryLevel: (levelIndex: number) => void;
  setShowAddCategoryModal: (show: boolean) => void;
  setTargetParentCategoryPath: (path: string[]) => void;
  setNewSubcategoryTitle: (title: string) => void;
  storedPresets: StoredActivityPreset[];
  applyPreset: (preset: StoredActivityPreset) => void;
  setShowPresetsDrawer: (show: boolean) => void;
  currentImageAssets: Asset[];
  storedMediaLibrary: Asset[];
  setStoredMediaLibrary: React.Dispatch<React.SetStateAction<Asset[]>>;
  handleMediaFilesUpdate: (files: Asset[]) => void;
  newYoutubeUrl: string;
  setNewYoutubeUrl: (url: string) => void;
  handleAddYoutubeVideo: () => void;
  storedPricingPackages: StoredPricingPackage[];
  handleApplyPricingPackage: (pkg: StoredPricingPackage) => void;
  setShowAddPricingPackageModal: (show: boolean) => void;
  storedChannels: StoredChannelItem[];
  setStoredChannels: React.Dispatch<React.SetStateAction<StoredChannelItem[]>>;
  setShowAddChannelModal: (show: boolean) => void;
  isAccountOwner: boolean;
  handleToggleOwnership: (isOwner: boolean) => void;
  registeredOwners: RegisteredOwnerItem[];
  setShowAddOwnerModal: (show: boolean) => void;
  storedWaypointsBank: StoredWaypointTemplate[];
  setStoredWaypointsBank: React.Dispatch<React.SetStateAction<StoredWaypointTemplate[]>>;
  onSaveWaypointToBank: (item: {
    id?: string;
    name: string;
    type: Waypoint['type'];
    durationMinutes?: number;
    departureTime?: string;
    returnTime?: string;
    description?: string;
  }) => void | Promise<void>;
  newWaypointName: string;
  setNewWaypointName: (name: string) => void;
  newWaypointType: Waypoint['type'];
  setNewWaypointType: (type: Waypoint['type']) => void;
  newWaypointDuration: number;
  setNewWaypointDuration: (duration: number) => void;
  newWaypointDepartureTime: string;
  setNewWaypointDepartureTime: (time: string) => void;
  newWaypointReturnTime: string;
  setNewWaypointReturnTime: (time: string) => void;
  handleAddWaypoint: () => void;
  handleMoveWaypoint: (id: string, direction: 'up' | 'down') => void;
  handleRemoveWaypoint: (id: string) => void;
  storedPickupPoints: string[];
  setShowAddPickupModal: (show: boolean) => void;
  storedEquipmentList: string[];
  storedExclusionsList: string[];
  notifyDbSuccess: (msg: string) => void;
  currentUser?: AppUser;
  equipments?: EquipmentItem[];
  equipmentTypes?: EquipmentTypeDefinition[];
  equipmentUnitKinds?: EquipmentUnitKindItem[];
  equipmentProperties?: EquipmentPropertyItem[];
  logisticsVehicles?: LogisticsVehicle[];
  masterAddons?: MasterAddonItem[];
  allActivities?: Activity[];
  onNavigateToEquipment?: () => void;
  activityCollections?: ActivityCollection[];
  onAddActivityCollection?: (col: ActivityCollection) => void;
  pricingProperties?: PricingPropertyItem[];
  customTechnicalSpecs?: CustomTechnicalSpecItem[];
  specGroups?: SpecGroupRecord[];
  inclusionsCatalog?: InclusionCatalogItem[];
  categoryRecords?: CategoryRecord[];
  onCreateInclusionItem?: (input: {
    label: string;
    kind: InclusionKind;
    linkedCategoryIds?: string[];
  }) => InclusionCatalogItem;
  onNavigateToCustomSpecs?: () => void;
  onNavigateToAddonsLibrary?: () => void;
  onNavigateToAddSubscriberUser?: () => void;
  storedDurations?: StoredDurationPreset[];
  setShowAddDurationModal?: (show: boolean) => void;
  storedStatuses?: StoredStatusOption[];
  setShowAddStatusModal?: (show: boolean) => void;
  totalStorageBytes?: number;
  storagePercentage?: number;
  newYoutubeTitle?: string;
  setNewYoutubeTitle?: (title: string) => void;
  handleRemoveMedia?: (id: string) => void;
  storedCountries?: string[];
  handleAddCountryToDb?: (country: string) => void;
  storedCities?: string[];
  setShowAddCityModal?: (show: boolean) => void;
  storedSites?: string[];
  setShowAddSiteModal?: (show: boolean) => void;
  newInclusionInput?: string;
  setNewInclusionInput?: (val: string) => void;
  handleAddInclusionToDb?: (val: string) => void;
  newExclusionInput?: string;
  setNewExclusionInput?: (val: string) => void;
  handleAddExclusionToDb?: (val: string) => void;
  isNewActivity?: boolean;
  validationErrors?: string[];
  registeredSuppliers?: RegisteredSupplierRecord[];
  supplierJournals?: SupplierPricingJournalEntry[];
  onRegisterNewSupplier?: (input: {
    name: string;
    companyName: string;
    phone: string;
    tier: string;
  }) => Promise<RegisteredOwnerItem>;
  onSubscribeSupplierToPlatform?: (supplierId: string) => Promise<{
    supplier: RegisteredSupplierRecord;
    user: AppUser;
    migratedActivitiesCount: number;
    migratedTripsCount: number;
  } | null>;
  onSwitchToSubscribedUser?: (user: AppUser) => void;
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
  draftCostItems?: OperationalCostLineItem[];
  setDraftCostItems?: React.Dispatch<React.SetStateAction<OperationalCostLineItem[]>>;
  draftEurRate?: number;
  setDraftEurRate?: React.Dispatch<React.SetStateAction<number>>;
  draftExpectedPax?: number;
  setDraftExpectedPax?: React.Dispatch<React.SetStateAction<number>>;
  draftDepositSettlementMode?: DepositSettlementMode;
  setDraftDepositSettlementMode?: React.Dispatch<React.SetStateAction<DepositSettlementMode>>;
  personProfiles?: PersonProfile[];
  platformPricingSettings?: PlatformPricingSettings;
  linkedCostProfile?: ActivityCostProfile | null;
  linkedCostProfiles?: ActivityCostProfile[];
  onOpenOperationalCosts?: () => void;
  onDirectOpenOperationalCosts?: () => void;
}

export const CreationReferenceTwoColumnView: React.FC<CreationReferenceTwoColumnViewProps> = ({
  terms = ACTIVITY_TERMINOLOGY,
  overrides,
  formData,
  setFormData,
  categoryTree,
  addCategoryToTree,
  handleRemoveCategoryLevel,
  currentImageAssets,
  storedMediaLibrary,
  setStoredMediaLibrary,
  handleMediaFilesUpdate,
  newYoutubeUrl,
  setNewYoutubeUrl,
  handleAddYoutubeVideo,
  storedChannels,
  setStoredChannels,
  setShowAddChannelModal,
  isAccountOwner,
  handleToggleOwnership,
  registeredOwners,
  storedWaypointsBank,
  onSaveWaypointToBank,
  newWaypointName,
  setNewWaypointName,
  newWaypointType,
  setNewWaypointType,
  newWaypointDuration,
  setNewWaypointDuration,
  newWaypointDepartureTime,
  setNewWaypointDepartureTime,
  newWaypointReturnTime,
  setNewWaypointReturnTime,
  handleAddWaypoint,
  handleMoveWaypoint,
  handleRemoveWaypoint,
  storedPickupPoints,
  setShowAddPickupModal,
  storedEquipmentList,
  storedExclusionsList,
  notifyDbSuccess,
  currentUser,
  equipments = [],
  equipmentTypes = [],
  equipmentUnitKinds = [],
  equipmentProperties = [],
  logisticsVehicles = [],
  masterAddons = [],
  allActivities = [],
  onNavigateToEquipment,
  activityCollections,
  onAddActivityCollection,
  pricingProperties = [],
  customTechnicalSpecs = [],
  specGroups = [],
  inclusionsCatalog = [],
  categoryRecords = [],
  onCreateInclusionItem,
  onNavigateToCustomSpecs,
  onNavigateToAddonsLibrary,
  onNavigateToAddSubscriberUser,
  storedStatuses = [],
  setShowAddStatusModal,
  totalStorageBytes = 0,
  storagePercentage = 0,
  newYoutubeTitle = '',
  setNewYoutubeTitle,
  handleRemoveMedia,
  storedCountries = [],
  handleAddCountryToDb,
  storedCities = [],
  setShowAddCityModal,
  storedSites = [],
  setShowAddSiteModal,
  newInclusionInput = '',
  setNewInclusionInput,
  handleAddInclusionToDb,
  newExclusionInput = '',
  setNewExclusionInput,
  handleAddExclusionToDb,
  isNewActivity = false,
  validationErrors = [],
  registeredSuppliers = [],
  supplierJournals = [],
  onRegisterNewSupplier,
  onSubscribeSupplierToPlatform,
  onSwitchToSubscribedUser,
  countriesRef = [],
  citiesRef = [],
  meetingPointsRef = [],
  onCreateCountryRef,
  onCreateCityRef,
  onCreateMeetingPointRef,
  personProfiles = [],
  linkedCostProfile = null,
  linkedCostProfiles,
  onOpenOperationalCosts,
  onDirectOpenOperationalCosts
}) => {
  const hiddenSections = overrides?.hiddenSections || [];
  type CreationBlockKey =
    | 'basic_info'
    | 'media'
    | 'category'
    | 'highlights'
    | 'pricing'
    | 'inventory'
    | 'logistics'
    | 'variants'
    | 'equipment'
    | 'resources'
    | 'specs'
    | 'inclusions'
    | 'safety'
    | 'seo'
    | 'operationalCosts'
    | 'status'
    | 'duration'
    | 'publishing'
    | 'organization'
    | 'themeTemplate';

  const DEFAULT_OPEN_BLOCKS: Record<CreationBlockKey, boolean> = {
    basic_info: true,
    media: false,
    category: true,
    highlights: false,
    pricing: true,
    inventory: false,
    logistics: false,
    variants: false,
    equipment: false,
    resources: false,
    specs: false,
    inclusions: false,
    safety: false,
    seo: false,
    operationalCosts: false,
    status: true,
    duration: false,
    publishing: true,
    organization: true,
    themeTemplate: false
  };

  const [editorMode, setEditorMode] = useState<'quick' | 'advanced'>('quick');
  const [openBlocks, setOpenBlocks] = useState<Record<CreationBlockKey, boolean>>(DEFAULT_OPEN_BLOCKS);
  const toggleBlock = (key: CreationBlockKey) => {
    setOpenBlocks((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const setAllBlocks = (openVal: boolean) => {
    setOpenBlocks({
      basic_info: openVal,
      media: openVal,
      category: openVal,
      highlights: openVal,
      pricing: openVal,
      inventory: openVal,
      logistics: openVal,
      variants: openVal,
      equipment: openVal,
      resources: openVal,
      specs: openVal,
      inclusions: openVal,
      safety: openVal,
      seo: openVal,
      operationalCosts: openVal,
      status: openVal,
      duration: openVal,
      publishing: openVal,
      organization: openVal,
      themeTemplate: openVal
    });
  };
  const resetEssentialBlocks = () => {
    setOpenBlocks(DEFAULT_OPEN_BLOCKS);
  };

  useEffect(() => {
    if (validationErrors.length === 0) return;
    setOpenBlocks((prev) => {
      const next = { ...prev };
      if (
        validationErrors.some(
          (e) => e.includes(terms.validationNameError) || e.includes(terms.validationDescriptionError)
        )
      ) {
        next.basic_info = true;
      }
      if (validationErrors.some((e) => e.includes('صورة'))) {
        next.media = true;
      }
      if (validationErrors.some((e) => e.includes(terms.validationPriceError))) {
        next.pricing = true;
      }
      if (validationErrors.some((e) => e.includes(PROFIT_MARGIN_VALIDATION_TAG))) {
        next.pricing = true;
        next.organization = true;
      }
      if (validationErrors.some((e) => e.includes(terms.validationStatusError))) {
        next.status = true;
      }
      return next;
    });
  }, [
    validationErrors,
    terms.validationNameError,
    terms.validationDescriptionError,
    terms.validationPriceError,
    terms.validationStatusError
  ]);

  const resolvedCostProfiles = React.useMemo(() => {
    if (linkedCostProfiles && linkedCostProfiles.length > 0) return linkedCostProfiles;
    return linkedCostProfile ? [linkedCostProfile] : [];
  }, [linkedCostProfiles, linkedCostProfile]);
  const [inventoryTracked, setInventoryTracked] = useState(!isNewActivity);
  const [skuCode, setSkuCode] = useState(
    isNewActivity ? '' : formData.id ? `${terms.skuPrefix}-${formData.id.toUpperCase().slice(0, 8)}` : ''
  );
  const [barcode, setBarcode] = useState('');
  const [sellWhenOutOfStock, setSellWhenOutOfStock] = useState(false);
  const [activityType, setActivityType] = useState(formData.tripNature || '');
  const [newHighlightInput, setNewHighlightInput] = useState('');
  type GuidelineFieldKey =
    | 'importantInfo'
    | 'whatToBring'
    | 'notAllowed'
    | 'knowBeforeYouGo'
    | 'notSuitableFor';
  const [newGuidelineInputs, setNewGuidelineInputs] = useState<Record<GuidelineFieldKey, string>>({
    importantInfo: '',
    whatToBring: '',
    notAllowed: '',
    knowBeforeYouGo: '',
    notSuitableFor: ''
  });

  const handleToggleStringArrayItem = (
    field:
      | 'highlights'
      | 'importantInfo'
      | 'whatToBring'
      | 'notAllowed'
      | 'knowBeforeYouGo'
      | 'notSuitableFor',
    label: string,
    sectionTitleAr: string
  ) => {
    const clean = label.trim();
    if (!clean) return;
    const current = (formData[field] as string[] | undefined) || [];
    const exists = current.includes(clean);
    setFormData((prev) => {
      const prevArr = (prev[field] as string[] | undefined) || [];
      return {
        ...prev,
        [field]: exists ? prevArr.filter((v) => v !== clean) : [...prevArr, clean]
      };
    });
    notifyDbSuccess(
      exists
        ? `تمت إزالة "${clean}" من ${sectionTitleAr}`
        : `✓ تمت إضافة "${clean}" إلى ${sectionTitleAr}`
    );
  };

  const handleCreateAndSelectGuideline = (
    field: GuidelineFieldKey,
    kind: InclusionKind,
    sectionTitleAr: string
  ) => {
    const clean = (newGuidelineInputs[field] || '').trim();
    if (!clean) return;
    if (onCreateInclusionItem && masterCompat.selectedCategoryRecord) {
      onCreateInclusionItem({
        label: clean,
        kind,
        linkedCategoryIds: [masterCompat.selectedCategoryRecord.id]
      });
    }
    setFormData((prev) => {
      const prevArr = (prev[field] as string[] | undefined) || [];
      if (prevArr.some((v) => v.trim().toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        [field]: [...prevArr, clean]
      };
    });
    setNewGuidelineInputs((prev) => ({ ...prev, [field]: '' }));
    notifyDbSuccess(`✓ تم حفظ "${clean}" في المرجع الموحد وربطه بالفئة وإضافته إلى ${sectionTitleAr}`);
  };

  const handleAddHighlightItem = (rawValue?: string) => {
    const clean = (rawValue ?? newHighlightInput).trim();
    if (!clean) return;
    if (rawValue === undefined && onCreateInclusionItem && masterCompat.selectedCategoryRecord) {
      onCreateInclusionItem({
        label: clean,
        kind: 'highlights',
        linkedCategoryIds: [masterCompat.selectedCategoryRecord.id]
      });
    }
    setFormData((prev) => {
      const existing = prev.highlights || [];
      if (existing.some((h) => h.trim().toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        highlights: [...existing, clean]
      };
    });
    if (rawValue === undefined) {
      setNewHighlightInput('');
    }
  };

  const handleUpdateHighlightItem = (idx: number, val: string) => {
    setFormData((prev) => ({
      ...prev,
      highlights: (prev.highlights || []).map((h, i) => (i === idx ? val : h))
    }));
  };

  const handleRemoveHighlightItem = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      highlights: (prev.highlights || []).filter((_, i) => i !== idx)
    }));
  };

  // Collections Multi-Select State — Strictly ONLY collections added by the owner
  const targetOwnerId = formData.owner?.id || currentUser?.id;
  const targetOwnerName = formData.owner?.name || currentUser?.name || terms.ownerFallbackLabel;
  const sourceCollections = activityCollections ?? INITIAL_COLLECTIONS;
  const ownerAddedCollections = sourceCollections.filter(
    (c) => targetOwnerId && c.ownerId === targetOwnerId
  );

  const [localAddedCollections, setLocalAddedCollections] = useState<ActivityCollection[]>([]);
  const availableCollections = [
    ...localAddedCollections.filter(
      (lc) => !ownerAddedCollections.some((oc) => oc.name.toLowerCase() === lc.name.toLowerCase())
    ),
    ...ownerAddedCollections
  ];

  const [selectedCollections, setSelectedCollections] = useState<string[]>(() =>
    ownerAddedCollections
      .filter((c) => formData.id && c.activityIds.includes(formData.id))
      .map((c) => c.name)
  );
  const [, setCollectionsTag] = useState(() => selectedCollections.join('، '));
  const [collectionSearchInput, setCollectionSearchInput] = useState('');
  const [isCollectionsDropdownOpen, setIsCollectionsDropdownOpen] = useState(false);
  const collectionsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const validForOwner = sourceCollections
      .filter(
        (c) =>
          targetOwnerId &&
          c.ownerId === targetOwnerId &&
          formData.id &&
          c.activityIds.includes(formData.id)
      )
      .map((c) => c.name);
    setSelectedCollections(validForOwner);
    setCollectionsTag(validForOwner.join('، '));
  }, [targetOwnerId, formData.id]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        collectionsContainerRef.current &&
        !collectionsContainerRef.current.contains(event.target as Node)
      ) {
        setIsCollectionsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleSelectCollection = (name: string) => {
    setSelectedCollections((prev) => {
      const exists = prev.includes(name);
      const next = exists ? prev.filter((c) => c !== name) : [...prev, name];
      setCollectionsTag(next.join('، '));
      return next;
    });
  };

  const handleRemoveCollection = (name: string) => {
    setSelectedCollections((prev) => {
      const next = prev.filter((c) => c !== name);
      setCollectionsTag(next.join('، '));
      return next;
    });
  };

  const handleAddNewCustomCollection = (name: string) => {
    if (!name.trim()) return;
    const trimmed = name.trim();
    if (!availableCollections.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      const created: ActivityCollection = {
        id: `col-${Date.now().toString().slice(-4)}`,
        name: trimmed,
        description: `مجموعة مضافة من قِبل ${targetOwnerName}`,
        coverUrl: '/src/assets/images/zanoza_yacht_hurghada_1794046061468.jpg',
        category: formData.categoryPath[1] || 'مخصصة',
        activityIds: formData.id ? [formData.id] : [],
        status: 'active',
        createdAt: new Date().toISOString().split('T')[0],
        ownerId: targetOwnerId,
        ownerName: targetOwnerName
      };
      if (onAddActivityCollection) {
        onAddActivityCollection(created);
      } else {
        setLocalAddedCollections((prev) => [created, ...prev]);
      }
    }
    if (!selectedCollections.includes(trimmed)) {
      handleToggleSelectCollection(trimmed);
    }
    notifyDbSuccess(terms.collectionsAddSuccessMessage(trimmed, targetOwnerName));
  };

  const filteredAvailableCollections = availableCollections.filter(
    (c) =>
      c.name.toLowerCase().includes(collectionSearchInput.toLowerCase()) ||
      (c.category && c.category.toLowerCase().includes(collectionSearchInput.toLowerCase()))
  );
  const [tagsInput, setTagsInput] = useState('');
  const [themeTemplate, setThemeTemplate] = useState(isNewActivity ? '' : 'default_product');

  // SEO state
  const [isSeoEditing, setIsSeoEditing] = useState(false);
  const [customSeoTitle, setCustomSeoTitle] = useState('');
  const [customSeoDescription, setCustomSeoDescription] = useState('');
  const [customSeoHandle, setCustomSeoHandle] = useState('');

  // Variants list for packages card
  const [variants, setVariants] = useState<
    Array<{ id: string; name: string; priceEGP: number; priceUSD: number }>
  >(() =>
    isNewActivity
      ? []
      : [
          {
            id: 'v-1',
            name: 'باقة فردية (Single Ticket)',
            priceEGP: formData.pricing?.egyptianB2C?.adultEGP || 0,
            priceUSD: formData.pricing?.foreignerB2C?.adultEUR || 0
          },
          {
            id: 'v-2',
            name: 'باقة زوجية (Couple Pack)',
            priceEGP: Math.round((formData.pricing?.egyptianB2C?.adultEGP || 0) * 1.85),
            priceUSD: Math.round((formData.pricing?.foreignerB2C?.adultEUR || 0) * 1.85)
          },
          {
            id: 'v-3',
            name: 'باقة عائلية (Family 4 Pax)',
            priceEGP: Math.round((formData.pricing?.egyptianB2C?.adultEGP || 0) * 3.4),
            priceUSD: Math.round((formData.pricing?.foreignerB2C?.adultEUR || 0) * 3.4)
          },
          {
            id: 'v-4',
            name: 'يخت خاص VIP (Private Cruise)',
            priceEGP: formData.pricing?.egyptianB2C?.privateTotalEGP || 0,
            priceUSD: formData.pricing?.foreignerB2C?.privateTotalEUR || 0
          }
        ]
  );
  const [showAddVariantModal, setShowAddVariantModal] = useState(false);
  const [newVarName, setNewVarName] = useState('');
  const [newVarPriceEGP, setNewVarPriceEGP] = useState(0);
  const [newVarPriceUSD, setNewVarPriceUSD] = useState(0);

  // Owner block state
  const [showAddOwnerBlock, setShowAddOwnerBlock] = useState(false);
  const [newOwnerNameInput, setNewOwnerNameInput] = useState('');
  const [newOwnerCompanyInput, setNewOwnerCompanyInput] = useState('');
  const [newOwnerPhoneInput, setNewOwnerPhoneInput] = useState('');
  const [newOwnerTierInput, setNewOwnerTierInput] = useState('شخصي');
  const [ownerSearchQuery, setOwnerSearchQuery] = useState('');
  const [ownerDropdownOpen, setOwnerDropdownOpen] = useState(false);
  const [ownerSearchError, setOwnerSearchError] = useState<string | null>(null);
  const ownerPickerRef = useRef<HTMLDivElement>(null);
  const [showAllSupplierJournals, setShowAllSupplierJournals] = useState(false);
  const [confirmSubscribeSupplier, setConfirmSubscribeSupplier] = useState(false);
  const [isSubscribingSupplier, setIsSubscribingSupplier] = useState(false);
  const [subscribedResultNotice, setSubscribedResultNotice] = useState<{
    user: AppUser;
    migratedActivitiesCount: number;
    migratedTripsCount: number;
  } | null>(null);

  useEffect(() => {
    const validMatch = registeredOwners.find(
      (o) =>
        o.id === formData.owner?.id ||
        o.name.trim() === (formData.owner?.name || '').trim()
    );
    setOwnerSearchQuery(validMatch ? validMatch.name : '');
    setOwnerSearchError(null);
  }, [formData.owner?.id, formData.owner?.name, registeredOwners]);

  useEffect(() => {
    const handleClickOutsideOwner = (e: MouseEvent) => {
      if (ownerPickerRef.current && !ownerPickerRef.current.contains(e.target as Node)) {
        setOwnerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutsideOwner);
    return () => document.removeEventListener('mousedown', handleClickOutsideOwner);
  }, []);

  const selectRegisteredOwnerStrict = (selected: RegisteredOwnerItem) => {
    const matchedSup = registeredSuppliers.find(
      (s) =>
        s.id === selected.id ||
        s.linkedPlatformUserId === selected.id ||
        (s.name === selected.name && s.companyName === selected.companyName)
    );
    setConfirmSubscribeSupplier(false);
    setSubscribedResultNotice(null);
    setOwnerSearchError(null);
    setOwnerSearchQuery(selected.name);
    setOwnerDropdownOpen(false);
    setFormData((prev) => ({
      ...prev,
      owner: {
        ...prev.owner,
        id: matchedSup?.linkedPlatformUserId || selected.id,
        name: selected.name,
        companyName: selected.companyName,
        phone: selected.phone,
        tier: selected.tier
      },
      supplierCustody: {
        isExternalSupplier: true,
        supplierId: matchedSup?.id || selected.id,
        supplierStatus: matchedSup?.platformStatus || 'pending_signup',
        addedByUserId:
          prev.supplierCustody?.addedByUserId ||
          currentUser?.id ||
          'user-ahmed',
        addedByUserName:
          prev.supplierCustody?.addedByUserName ||
          currentUser?.name ||
          'صاحب الصفحة',
        addedByCompanyName:
          prev.supplierCustody?.addedByCompanyName ||
          currentUser?.companyName,
        claimedUserId: matchedSup?.linkedPlatformUserId,
        creatorProfitMargin: prev.supplierCustody?.creatorProfitMargin ?? {
          profitType: 'percentage',
          profitValueEGP: 0,
          profitValueEUR: 0,
          calculationBasis: 'deduct_from_selling_price'
        }
      }
    }));
    notifyDbSuccess(`✓ تم تعيين المورد: ${selected.name} — ستُحفظ الأسعار في يومياته`);
  };

  const commitStrictOwnerSearch = () => {
    const typed = ownerSearchQuery.trim();
    const currentValid = registeredOwners.find(
      (o) =>
        o.id === formData.owner?.id ||
        o.name.trim() === (formData.owner?.name || '').trim()
    );
    if (!typed) {
      setOwnerSearchQuery(currentValid ? currentValid.name : '');
      setOwnerSearchError(null);
      setOwnerDropdownOpen(false);
      return;
    }
    const exactMatch = registeredOwners.find(
      (o) => o.name.trim().toLowerCase() === typed.toLowerCase()
    );
    if (exactMatch) {
      selectRegisteredOwnerStrict(exactMatch);
      return;
    }
    setOwnerSearchError('يُقبل فقط اختيار اسم موجود في قائمة المسجلين مسبقاً.');
    setOwnerSearchQuery(currentValid ? currentValid.name : '');
    setOwnerDropdownOpen(false);
  };

  const handleAddNewOwner = async () => {
    if (!newOwnerNameInput.trim() || !newOwnerCompanyInput.trim()) return;
    if (onRegisterNewSupplier) {
      const created = await onRegisterNewSupplier({
        name: newOwnerNameInput.trim(),
        companyName: newOwnerCompanyInput.trim(),
        phone: newOwnerPhoneInput.trim() || '+201000000000',
        tier: newOwnerTierInput
      });
      notifyDbSuccess(terms.ownerAssignSuccessMessage(created.name));
    } else {
      const newOwner: RegisteredOwnerItem = {
        id: `own-${Date.now().toString().slice(-4)}`,
        name: newOwnerNameInput.trim(),
        companyName: newOwnerCompanyInput.trim(),
        phone: newOwnerPhoneInput.trim() || '+201000000000',
        tier: newOwnerTierInput
      };
      setFormData((prev) => ({
        ...prev,
        owner: newOwner,
        supplierCustody: {
          isExternalSupplier: true,
          supplierId: newOwner.id,
          supplierStatus: 'pending_signup',
          addedByUserId: currentUser?.id || 'user-ahmed',
          addedByUserName: currentUser?.name || 'صاحب الصفحة',
          addedByCompanyName: currentUser?.companyName,
          creatorProfitMargin: prev.supplierCustody?.creatorProfitMargin ?? {
            profitType: 'percentage',
            profitValueEGP: 0,
            profitValueEUR: 0,
            calculationBasis: 'deduct_from_selling_price'
          }
        }
      }));
      notifyDbSuccess(terms.ownerAssignSuccessMessage(newOwner.name));
      handleToggleOwnership(false);
    }
    setShowAddOwnerBlock(false);
    setNewOwnerNameInput('');
    setNewOwnerCompanyInput('');
    setNewOwnerPhoneInput('');
    setNewOwnerTierInput('شخصي');
    setConfirmSubscribeSupplier(false);
    setSubscribedResultNotice(null);
  };

  // Computed SEO handle
  const defaultSlug = (formData.translations?.en?.name || formData.name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const activeSlug = customSeoHandle || defaultSlug || '';
  const activeSeoTitle = customSeoTitle || formData.name || terms.seoDefaultTitle;
  const activeSeoDesc =
    customSeoDescription ||
    (formData.description ? formData.description.slice(0, 160) : 'لا يوجد وصف تعريفي مدخل بعد.');

  const handleAddVariant = () => {
    if (!newVarName.trim()) return;
    const item = {
      id: `v-${Date.now()}`,
      name: newVarName.trim(),
      priceEGP: newVarPriceEGP,
      priceUSD: newVarPriceUSD
    };
    setVariants((prev) => [...prev, item]);
    setNewVarName('');
    setShowAddVariantModal(false);
    notifyDbSuccess(`✓ تمت إضافة الباقة "${item.name}"`);
  };

  const handleRemoveVariant = (id: string) => {
    setVariants((prev) => prev.filter((v) => v.id !== id));
    notifyDbSuccess('تم حذف الباقة');
  };

  const [activeActivityGroupId, setActiveActivityGroupId] = useState<string | null>(null);

  const activeCustomSpecs = customTechnicalSpecs.filter((s) => s.isActive);

  const masterCompat = React.useMemo(
    () =>
      resolveCategoryCompatibility({
        categoryPath: formData.categoryPath || [],
        categoryRecords,
        specGroups,
        customTechnicalSpecs: activeCustomSpecs,
        equipmentProperties,
        inclusionsCatalog,
        equipmentTypes,
        equipmentUnitKinds,
        equipments,
        logisticsVehicles,
        masterAddons
      }),
    [
      formData.categoryPath,
      categoryRecords,
      specGroups,
      activeCustomSpecs,
      equipmentProperties,
      inclusionsCatalog,
      equipmentTypes,
      equipmentUnitKinds,
      equipments,
      logisticsVehicles,
      masterAddons
    ]
  );

  useEffect(() => {
    if (!masterCompat.hasCategorySelected) {
      setActiveActivityGroupId(null);
    }
  }, [masterCompat.hasCategorySelected]);

  const selectedActivityGroup = activeActivityGroupId
    ? masterCompat.compatibleActivityGroups.find((g) => g.group.id === activeActivityGroupId) ?? null
    : null;

  const handleSelectCategoryPath = (path: string[]) => {
    setActiveActivityGroupId(null);

    if (path.length === 0) {
      setFormData((prev) => ({
        ...prev,
        categoryPath: [],
        equipmentIds: [],
        metaGroups: [],
        highlights: [],
        importantInfo: [],
        whatToBring: [],
        notAllowed: [],
        knowBeforeYouGo: [],
        notSuitableFor: [],
        inclusions: {
          ...prev.inclusions,
          meals: [],
          drinks: [],
          notIncluded: [],
          paidAddons: []
        }
      }));
      notifyDbSuccess('تم إلغاء تحديد التصنيف وإخفاء العناصر المرتبطة به');
      return;
    }

    const nextCompat = resolveCategoryCompatibility({
      categoryPath: path,
      categoryRecords,
      specGroups,
      customTechnicalSpecs: activeCustomSpecs,
      equipmentProperties,
      inclusionsCatalog,
      equipmentTypes,
      equipmentUnitKinds,
      equipments,
      logisticsVehicles,
      masterAddons
    });

    const allowedEqIds = new Set(nextCompat.compatibleEquipments.map((e) => e.id));
    const allowedIncLabels = new Set(nextCompat.compatibleInclusions.map((i) => i.label));
    const allowedExcLabels = new Set(nextCompat.compatibleExclusions.map((e) => e.label));
    const allowedHlLabels = new Set(nextCompat.compatibleHighlights.map((h) => h.label));
    const allowedImpLabels = new Set(nextCompat.compatibleImportantInfo.map((i) => i.label));
    const allowedBringLabels = new Set(nextCompat.compatibleWhatToBring.map((i) => i.label));
    const allowedNotAllowedLabels = new Set(nextCompat.compatibleNotAllowed.map((i) => i.label));
    const allowedKnowLabels = new Set(nextCompat.compatibleKnowBeforeGo.map((i) => i.label));
    const allowedNotSuitableLabels = new Set(
      nextCompat.compatibleNotSuitableFor.map((i) => i.label)
    );
    const allowedAddonIds = new Set(nextCompat.compatibleMasterAddons.map((a) => a.id));

    setFormData((prev) => ({
      ...prev,
      categoryPath: path,
      equipmentIds: (prev.equipmentIds || []).filter((id) => allowedEqIds.has(id)),
      highlights: (prev.highlights || []).filter((h) => allowedHlLabels.has(h)),
      importantInfo: (prev.importantInfo || []).filter((v) => allowedImpLabels.has(v)),
      whatToBring: (prev.whatToBring || []).filter((v) => allowedBringLabels.has(v)),
      notAllowed: (prev.notAllowed || []).filter((v) => allowedNotAllowedLabels.has(v)),
      knowBeforeYouGo: (prev.knowBeforeYouGo || []).filter((v) => allowedKnowLabels.has(v)),
      notSuitableFor: (prev.notSuitableFor || []).filter((v) => allowedNotSuitableLabels.has(v)),
      inclusions: {
        ...prev.inclusions,
        meals: (prev.inclusions.meals || []).filter((m) => allowedIncLabels.has(m)),
        drinks: (prev.inclusions.drinks || []).filter((d) => allowedIncLabels.has(d)),
        notIncluded: (prev.inclusions.notIncluded || []).filter((n) => allowedExcLabels.has(n)),
        paidAddons: (prev.inclusions.paidAddons || []).filter(
          (pa) => !pa.addonId || allowedAddonIds.has(pa.addonId)
        )
      }
    }));

    notifyDbSuccess(`✓ تم تحديد مسار التصنيف: ${path.join(' ← ')}`);
  };

  const handleInsertCustomSpecGroup = (
    groupId: string,
    groupTitle: string,
    specsCount: number
  ) => {
    setActiveActivityGroupId((prev) => (prev === groupId ? null : groupId));
    const nowSuffix = Date.now().toString().slice(-4);

    setFormData((prev) => {
      const existingGroups = prev.metaGroups || [];
      const matched = existingGroups.find(
        (g) => g.title.trim().toLowerCase() === groupTitle.trim().toLowerCase()
      );
      if (matched) {
        return prev;
      }
      const createdGroup: MetaGroup = {
        id: `mg-custom-${nowSuffix}`,
        title: groupTitle,
        fields: []
      };
      return {
        ...prev,
        metaGroups: [...existingGroups, createdGroup]
      };
    });

    if (specsCount > 0) {
      notifyDbSuccess(`✓ تم فتح مجموعة "${groupTitle}" — اختر المواصفات المطلوبة يدوياً`);
    }
  };

  const handleUpdateMetaGroupTitle = (groupId: string, title: string) => {
    setFormData((prev) => ({
      ...prev,
      metaGroups: prev.metaGroups.map((g) => (g.id === groupId ? { ...g, title } : g))
    }));
  };

  const handleRemoveMetaGroup = (groupId: string) => {
    setFormData((prev) => ({
      ...prev,
      metaGroups: prev.metaGroups.filter((g) => g.id !== groupId)
    }));
  };

  const handleUpdateMetaField = (groupId: string, fieldId: string, patch: Partial<MetaField>) => {
    setFormData((prev) => ({
      ...prev,
      metaGroups: prev.metaGroups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              fields: g.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f))
            }
          : g
      )
    }));
  };

  const handleRemoveMetaField = (groupId: string, fieldId: string) => {
    setFormData((prev) => ({
      ...prev,
      metaGroups: prev.metaGroups.map((g) =>
        g.id === groupId
          ? { ...g, fields: g.fields.filter((f) => f.id !== fieldId) }
          : g
      )
    }));
  };

  const handleToggleCustomSpec = (spec: CustomTechnicalSpecItem) => {
    const specKey = `custom_${spec.id}`;
    const newField: MetaField = {
      id: `mf-${spec.id}-${Date.now().toString().slice(-4)}`,
      key: specKey,
      label: spec.label,
      type: spec.type,
      value: spec.defaultValue,
      options: spec.options,
      isRequired: spec.isRequired,
      isPublicForClient: spec.isPublicForClient,
      isLinkedToCentralLibrary: false
    };

    const targetTitle = (spec.groupTitle || terms.customSpecFallbackGroupTitle).trim();
    const existingGroups = formData.metaGroups || [];
    const matchedGroup = existingGroups.find(
      (g) => g.title.trim().toLowerCase() === targetTitle.toLowerCase()
    );

    if (matchedGroup) {
      const alreadyExists = matchedGroup.fields.some((f) => f.key === specKey);
      if (alreadyExists) {
        setFormData((prev) => ({
          ...prev,
          metaGroups: prev.metaGroups.map((g) =>
            g.id === matchedGroup.id
              ? { ...g, fields: g.fields.filter((f) => f.key !== specKey) }
              : g
          )
        }));
        notifyDbSuccess(`تم إلغاء تحديد "${spec.label}" من مجموعة "${targetTitle}"`);
        return;
      }
      setFormData((prev) => ({
        ...prev,
        metaGroups: prev.metaGroups.map((g) =>
          g.id === matchedGroup.id ? { ...g, fields: [...g.fields, newField] } : g
        )
      }));
    } else {
      const createdGroup: MetaGroup = {
        id: `mg-custom-${Date.now().toString().slice(-4)}`,
        title: targetTitle,
        fields: [newField]
      };
      setFormData((prev) => ({
        ...prev,
        metaGroups: [...(prev.metaGroups || []), createdGroup]
      }));
    }

    notifyDbSuccess(`✓ تم تحديد "${spec.label}" داخل مجموعة "${targetTitle}"`);
  };

  const imageCount = formData.media.filter((m) => m.type === 'image').length;
  const videoCount = formData.media.filter((m) => m.type === 'video').length;
  const specsCount = (formData.metaGroups || []).reduce((acc, g) => acc + g.fields.length, 0);
  const inclusionsCount =
    (formData.inclusions.meals?.length || 0) +
    (formData.inclusions.drinks?.length || 0) +
    (formData.inclusions.notIncluded?.length || 0) +
    (formData.inclusions.paidAddons?.length || 0);
  const primaryDisplayPriceEgp =
    formData.pricing?.egyptianB2C?.adultEGP || formData.pricing?.egyptianB2C?.privateTotalEGP || 0;
  const primaryDisplayPriceEur =
    formData.pricing?.foreignerB2C?.adultEUR || formData.pricing?.foreignerB2C?.privateTotalEUR || 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* شريط التحكم في وضع المحرر (سريع / متقدم) وطي وفتح البلوكات */}
      <div className="lg:col-span-12 bg-slate-900/90 border border-slate-800 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-xl p-1">
            <button
              type="button"
              onClick={() => {
                setEditorMode('quick');
                resetEssentialBlocks();
              }}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                editorMode === 'quick'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              الوضع السريع (الأساسيات للنشر)
            </button>
            <button
              type="button"
              onClick={() => setEditorMode('advanced')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                editorMode === 'advanced'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              الوضع المتقدم الشامل
            </button>
          </div>
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            {editorMode === 'quick'
              ? 'يعرض البيانات الأساسية والتسعير وحالة النشر؛ تنسيق الطاقم يتم في صفحة «منسق الرحلات».'
              : 'يعرض جميع البلوكات التفصيلية (المخزون، الباقات، SEO، القالب، والتكاليف).'}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setEditorMode('advanced');
              setAllBlocks(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-cyan-300 transition-colors cursor-pointer"
          >
            فتح جميع البلوكات
          </button>
          <button
            type="button"
            onClick={resetEssentialBlocks}
            className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 transition-colors cursor-pointer"
          >
            الأساسية فقط
          </button>
          <button
            type="button"
            onClick={() => setAllBlocks(false)}
            className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            طي الكل
          </button>
        </div>
      </div>

      {/* ========================================================
          1. MAIN COLUMN (العمود الرئيسي - 8 أعمدة)
      ======================================================== */}
      <div className="lg:col-span-8 space-y-5">
        {/* 1. الاسم والوصف المختصر والوصف الكامل */}
        <CollapsibleCreationBlock
          title="الاسم والوصف المختصر والوصف الكامل"
          subtitle="تُعرض هذه النصوص مباشرة في بطاقة النشاط للعميل"
          icon={<Globe className="w-4 h-4 text-cyan-400" />}
          summary={formData.name.trim() ? 'مكتمل' : 'مطلوب'}
          isOpen={openBlocks.basic_info}
          onToggle={() => toggleBlock('basic_info')}
          hasError={validationErrors.some(
            (e) =>
              e.includes(terms.validationNameError) || e.includes(terms.validationDescriptionError)
          )}
        >
          <SharedBilingualNameDescBlock
            variant="embedded"
            title="الاسم والوصف المختصر والوصف الكامل"
            entityNoun="البيانات"
            nameAr={formData.name}
            summaryAr={formData.summary || ''}
            descriptionAr={formData.description}
            nameArRequired={true}
            descriptionArRequired={true}
            nameArError={validationErrors.some((e) => e.includes(terms.validationNameError))}
            descriptionArError={validationErrors.some((e) =>
              e.includes(terms.validationDescriptionError)
            )}
            nameArPlaceholder={terms.nameArPlaceholder}
            summaryArLabel="الوصف المختصر"
            summaryArPlaceholder="نبذة مختصرة وجاذبة تظهر مباشرة تحت الاسم في بطاقة العميل..."
            summaryRows={2}
            descriptionArLabel="الوصف الكامل"
            descriptionArPlaceholder={terms.descArPlaceholder}
            descriptionRows={4}
            onChangeNameAr={(value) => setFormData((prev) => ({ ...prev, name: value }))}
            onChangeSummaryAr={(value) => setFormData((prev) => ({ ...prev, summary: value }))}
            onChangeDescriptionAr={(value) =>
              setFormData((prev) => ({ ...prev, description: value }))
            }
          />
        </CollapsibleCreationBlock>

        {/* Extension Slot: After Basic Info */}
        {overrides?.renderAfterBasicInfo?.({ formData, setFormData })}

        {/* 2. الوسائط والصور (Media) */}
        <CollapsibleCreationBlock
          title={terms.mediaSectionTitle}
          subtitle={terms.mediaStorageHint}
          icon={<Image className="w-4 h-4 text-cyan-400" />}
          summary={`${imageCount} صور${videoCount > 0 ? ` · ${videoCount} فيديو` : ''}`}
          isOpen={openBlocks.media}
          onToggle={() => toggleBlock('media')}
          hasError={validationErrors.some((e) => e.includes('صورة'))}
          errorLabel="صورة مطلوبة"
        >
        <div className="space-y-4">
          <StandardMediaUploader
            title={terms.mediaSectionTitle}
            initialFiles={currentImageAssets}
            existingLibrary={storedMediaLibrary}
            maxFiles={12}
            onUpdate={handleMediaFilesUpdate}
            onAddToLibrary={(newAsset) => {
              setStoredMediaLibrary((prev) => {
                const exists = prev.some(
                  (item) => item.name === newAsset.name && item.sizeBytes === newAsset.sizeBytes
                );
                return exists ? prev : [newAsset, ...prev];
              });
            }}
            ownerTier={formData.owner?.tier || 'افتراضي'}
            storageDescription={terms.mediaStorageHint}
            maxQuotaMB={2048}
            totalStorageBytes={totalStorageBytes}
            storagePercentage={storagePercentage}
          />

          {/* Attached YouTube Videos List */}
          {formData.media.filter((m) => m.type === 'video').length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-300 font-bold border-b border-slate-800 pb-2">
                <span className="flex items-center gap-2">
                  <Youtube className="w-4 h-4 text-rose-500" />
                  <span>{terms.youtubeListTitle}</span>
                </span>
                <span className="text-[11px] font-mono text-cyan-400">
                  {formData.media.filter((m) => m.type === 'video').length} فيديو
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {formData.media
                  .filter((m) => m.type === 'video')
                  .map((vid) => (
                    <div
                      key={vid.id}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-rose-950/60 border border-rose-800/50 flex items-center justify-center shrink-0">
                          <Youtube className="w-5 h-5 text-rose-500" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-white font-medium truncate">{vid.title}</p>
                          <a
                            href={vid.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] text-cyan-400 hover:underline truncate block font-mono"
                          >
                            {vid.url}
                          </a>
                        </div>
                      </div>
                      {handleRemoveMedia && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMedia(vid.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 rounded hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                          title="حذف الفيديو"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Video Attachment */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Youtube className="w-4 h-4 text-rose-500" />
                <span>فيديو ترويجي (YouTube / Video URL)</span>
              </h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {setNewYoutubeTitle && (
                <input
                  type="text"
                  placeholder="عنوان الفيديو (مثال: جولة كابينة اليخت)..."
                  value={newYoutubeTitle}
                  onChange={(e) => setNewYoutubeTitle(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                />
              )}
              <input
                type="text"
                dir="ltr"
                placeholder="https://www.youtube.com/watch?v=..."
                value={newYoutubeUrl}
                onChange={(e) => setNewYoutubeUrl(e.target.value)}
                className={`${
                  setNewYoutubeTitle ? '' : 'md:col-span-2'
                } bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500`}
              />
              <button
                type="button"
                onClick={handleAddYoutubeVideo}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                + ربط الفيديو
              </button>
            </div>
          </div>
        </div>
        </CollapsibleCreationBlock>

        {/* 3. التصنيف (Category) */}
        <CollapsibleCreationBlock
          title="Category / التصنيف متعدد المستويات"
          subtitle={terms.categorySubtitle}
          icon={<FolderTree className="w-4 h-4 text-cyan-400" />}
          summary={
            formData.categoryPath.length > 0
              ? formData.categoryPath[formData.categoryPath.length - 1]
              : 'غير محدد'
          }
          isOpen={openBlocks.category}
          onToggle={() => toggleBlock('category')}
        >

          {/* Multi-Level Category Flyout Selector */}
          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 shadow-md">
            <MultiLevelCategoryDropdown
              categoryTree={categoryTree}
              selectedPath={formData.categoryPath}
              onSelectPath={handleSelectCategoryPath}
              onAddCategory={(parentPath, name) => {
                addCategoryToTree(parentPath, name);
                notifyDbSuccess(`✓ تم إضافة وحفظ التصنيف "${name}" بنجاح في قاعدة البيانات`);
              }}
              label="Category / التصنيف متعدد المستويات"
              placeholder={terms.categorySelectPlaceholder}
              helperText="Determines tax rates and adds metafields / قائمة هرمية متقدمة مطابقة للنمط المطلوب"
            />
          </div>

          {/* Breadcrumb Trail */}
          {formData.categoryPath.length > 0 && (
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-slate-300">مسار التصنيف المعتمد:</span>
                <span className="text-[11px] text-slate-500">
                  انقر على (×) لحذف المستوى الأخير
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {formData.categoryPath.map((cat, idx) => (
                  <React.Fragment key={idx}>
                    <div className="flex items-center gap-1.5 bg-cyan-950/40 border border-cyan-500/30 px-3 py-1.5 rounded-lg text-cyan-200">
                      <span className="text-cyan-400 font-mono text-[10px] font-bold">
                        L{idx + 1}:
                      </span>
                      <span className="font-medium text-white">{cat}</span>
                      {idx === formData.categoryPath.length - 1 &&
                        formData.categoryPath.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveCategoryLevel(idx)}
                            className="text-slate-400 hover:text-rose-400 mr-1 p-0.5 transition-colors"
                            title="حذف هذا المستوى والرجوع للسابق"
                          >
                            ×
                          </button>
                        )}
                    </div>
                    {idx < formData.categoryPath.length - 1 && (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </CollapsibleCreationBlock>

        {/* 4. ما أبرز النقاط (مربوطة بالمرجع الموحد حسب الفئة) */}
        <CollapsibleCreationBlock
          title={
            <span className="flex flex-wrap items-center gap-1.5">
              <span>ما أبرز النقاط</span>
              {masterCompat.hasCategorySelected && (
                <span className="text-[10px] font-semibold text-cyan-300 bg-cyan-950/40 border border-cyan-500/40 px-2 py-0.5 rounded">
                  متوافق مع:{' '}
                  {masterCompat.selectedCategoryRecord?.name ||
                    formData.categoryPath[formData.categoryPath.length - 1]}
                </span>
              )}
            </span>
          }
          subtitle="اختر النقاط الجاذبة المرتبطة بالفئة من المرجع الموحد لتظهر في بطاقة العميل"
          icon={<Sparkles className="w-4 h-4 text-cyan-400" />}
          summary={`${(formData.highlights || []).length} نقطة`}
          isOpen={openBlocks.highlights}
          onToggle={() => toggleBlock('highlights')}
        >

          {!masterCompat.hasCategorySelected ? (
            <div className="bg-slate-950/70 border border-dashed border-slate-800 rounded-xl p-4 text-center space-y-1 text-xs">
              <p className="font-bold text-slate-200">
                نقاط «ما أبرز النقاط» المرتبطة بالمرجع الموحد تظهر بعد اختيار الفئة
              </p>
              <p className="text-[11px] text-slate-400">
                اختر الفئة أولاً من «التصنيف متعدد المستويات» لإظهار أبرز النقاط المتوافقة معها واختيارها مثل ما يشمله وما لا يشمله.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newHighlightInput}
                  onChange={(e) => setNewHighlightInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddHighlightItem();
                    }
                  }}
                  placeholder="أضف نقطة جديدة لهذه الفئة في المرجع الموحد..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => handleAddHighlightItem()}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ إضافة للمرجع</span>
                </button>
              </div>

              {masterCompat.compatibleHighlights.length === 0 ? (
                <p className="text-[11px] text-slate-500 bg-slate-950/50 border border-dashed border-slate-800 rounded-lg p-3">
                  لا توجد نقاط «ما أبرز النقاط» مرتبطة بهذه الفئة حالياً — أضف نقطة من الحقل أعلاه وسيتم ربطها بالفئة في المرجع الموحد.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {masterCompat.compatibleHighlights.map((hlItem) => {
                    const isSelected = (formData.highlights || []).includes(hlItem.label);
                    return (
                      <button
                        key={hlItem.id}
                        type="button"
                        onClick={() =>
                          handleToggleStringArrayItem('highlights', hlItem.label, 'ما أبرز النقاط')
                        }
                        className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer inline-flex items-center gap-1 ${
                          isSelected
                            ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/50 font-bold'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        <span>{isSelected ? '✓' : '+'}</span>
                        <span>{hlItem.label}</span>
                        {hlItem.inheritance.status === 'inherited' && (
                          <span className="text-[9px] text-cyan-300 opacity-85">(موروث)</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {(formData.highlights || []).length > 0 && (
            <ul className="space-y-1.5 pt-2 border-t border-slate-800/80">
              {(formData.highlights || []).map((hl, idx) => (
                <li
                  key={`hl-${idx}`}
                  className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5"
                >
                  <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <input
                    type="text"
                    value={hl}
                    onChange={(e) => handleUpdateHighlightItem(idx, e.target.value)}
                    className="flex-1 bg-transparent text-xs text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveHighlightItem(idx)}
                    className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                    title="حذف النقطة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CollapsibleCreationBlock>

        {/* 5. التسعير (Pricing) */}
        <CollapsibleCreationBlock
          title="Pricing / التسعير والأسعار"
          subtitle="أفراد B2C: يظهر للعميل · شركات B2B: أسعار جملة داخلية محجوبة عن العميل المباشر"
          icon={<DollarSign className="w-4 h-4 text-cyan-400" />}
          summary={
            primaryDisplayPriceEgp > 0 || primaryDisplayPriceEur > 0
              ? `${primaryDisplayPriceEgp > 0 ? `${primaryDisplayPriceEgp} ج.م` : ''}${
                  primaryDisplayPriceEgp > 0 && primaryDisplayPriceEur > 0 ? ' · ' : ''
                }${primaryDisplayPriceEur > 0 ? `${primaryDisplayPriceEur} €` : ''}`
              : 'غير مسعّر'
          }
          isOpen={openBlocks.pricing}
          onToggle={() => toggleBlock('pricing')}
          hasError={validationErrors.some(
            (e) =>
              e.includes(terms.validationPriceError) || e.includes(PROFIT_MARGIN_VALIDATION_TAG)
          )}
          errorLabel={
            validationErrors.some((e) => e.includes(PROFIT_MARGIN_VALIDATION_TAG)) &&
            !validationErrors.some((e) => e.includes(terms.validationPriceError))
              ? 'هامش الربح مطلوب'
              : 'السعر مطلوب'
          }
        >

          <DynamicPricingRulesEditor
            formData={formData}
            setFormData={setFormData}
            pricingProperties={pricingProperties}
            terms={terms}
          />

          {!isAccountOwner && (
            <DirectProfitMarginPanel
              formData={formData}
              setFormData={setFormData}
              entityDefiniteNoun={terms.definiteNoun}
              creatorUserId={currentUser?.id || 'user-ahmed'}
              creatorDisplayName={currentUser?.name || 'صاحب الصفحة'}
              hasValidationError={validationErrors.some((e) =>
                e.includes(PROFIT_MARGIN_VALIDATION_TAG)
              )}
              validationMessage={validationErrors.find((e) =>
                e.includes(PROFIT_MARGIN_VALIDATION_TAG)
              )}
              variant="compact"
              onAppliedCalculatedPrice={notifyDbSuccess}
            />
          )}

          {/* تحديد السن للفرد والطفل والرضيع للعرض في بطاقة العميل */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-white">
                تحديد العمر (السن) الظاهر ببطاقة العميل (الفرد · الطفل · الرضيع)
              </span>
              <span className="text-[10px] text-cyan-400">يظهر تلقائياً في بطاقات العملاء والمتجر</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">سن الفرد (البالغ)</label>
                <input
                  type="text"
                  value={formData.ageRanges?.adult ?? '12+ سنة'}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      ageRanges: {
                        adult: e.target.value,
                        child: prev.ageRanges?.child ?? '2 – 11 سنة',
                        infant: prev.ageRanges?.infant ?? 'أقل من سنتين'
                      }
                    }))
                  }
                  placeholder="مثال: 12+ سنة"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">سن الطفل</label>
                <input
                  type="text"
                  value={formData.ageRanges?.child ?? '2 – 11 سنة'}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      ageRanges: {
                        adult: prev.ageRanges?.adult ?? '12+ سنة',
                        child: e.target.value,
                        infant: prev.ageRanges?.infant ?? 'أقل من سنتين'
                      }
                    }))
                  }
                  placeholder="مثال: 2 – 11 سنة"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">سن الرضيع</label>
                <input
                  type="text"
                  value={formData.ageRanges?.infant ?? 'أقل من سنتين'}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      ageRanges: {
                        adult: prev.ageRanges?.adult ?? '12+ سنة',
                        child: prev.ageRanges?.child ?? '2 – 11 سنة',
                        infant: e.target.value
                      }
                    }))
                  }
                  placeholder="مثال: أقل من سنتين"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white text-xs"
                />
              </div>
            </div>
          </div>
        </CollapsibleCreationBlock>

        {/* Extension Slot: After Pricing */}
        {overrides?.renderAfterPricing?.({ formData, setFormData })}

        {/* 5. المخزون والسعة (Inventory & Capacity) */}
        <CollapsibleCreationBlock
          title="Inventory & Capacity / المخزون والسعة الاستيعابية"
          subtitle={terms.inventoryDesc}
          icon={<Calendar className="w-4 h-4 text-cyan-400" />}
          summary={`الحد: ${formData.minPax} – ${formData.maxPax} · ${(formData.slots || []).length} مواعيد`}
          isOpen={openBlocks.inventory}
          onToggle={() => toggleBlock('inventory')}
        >

          {/* Inventory Tracked Checkbox */}
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              id="inventory-tracked-cb"
              checked={inventoryTracked}
              onChange={(e) => setInventoryTracked(e.target.checked)}
              className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-cyan-600 focus:ring-cyan-500"
            />
            <label htmlFor="inventory-tracked-cb" className="cursor-pointer font-medium">
              Inventory tracked / تتبع وتحديث سعة الحجز تلقائياً مع كل حجز مؤكد
            </label>
          </div>

          {/* Shop Location / Capacity and SKU / Barcode Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                السعة اليومية الإجمالية (Daily Capacity)
              </label>
              <input
                type="number"
                min={0}
                placeholder="0"
                value={formData.maxPax || ''}
                onChange={(e) =>
                  setFormData({ ...formData, maxPax: parseInt(e.target.value) || 0 })
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-white"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">{terms.skuLabel}</label>
              <input
                type="text"
                placeholder={terms.skuPlaceholder}
                value={skuCode}
                onChange={(e) => setSkuCode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-white text-xs placeholder:font-sans placeholder:text-slate-600"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Barcode (الباركود الدولي إن وجد)
              </label>
              <input
                type="text"
                placeholder="أدخل الباركود..."
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-white text-xs placeholder:font-sans placeholder:text-slate-600"
              />
            </div>
          </div>

          {/* Departure Slots */}
          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <span className="text-xs font-semibold text-slate-300 block">
              فترات التشغيل ومواعيد المغادرة (Departure Slots):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {formData.slots.map((slot) => (
                <div
                  key={slot.id}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-white">
                    <span>{slot.timeLabel}</span>
                    <span className="text-cyan-400 font-mono">{slot.availableCount} شاغر</span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-cyan-500 h-full"
                      style={{ width: `${(slot.bookedCount / slot.maxCapacity) * 100}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>السعة القصوى: {slot.maxCapacity}</span>
                    <span className="text-emerald-400">متاح للحجز</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sell when out of stock toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
            <div>
              <span className="font-semibold text-slate-300 block">
                Sell when out of stock / استمرار قبول الحجز عند اكتمال السعة
              </span>
              <span className="text-[11px] text-slate-500">
                تحويل الحجوزات الإضافية لقائمة الانتظار أو طلب موافقة يدوية
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sellWhenOutOfStock}
              onClick={() => setSellWhenOutOfStock(!sellWhenOutOfStock)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                sellWhenOutOfStock ? 'bg-cyan-600' : 'bg-slate-800'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  sellWhenOutOfStock ? '-translate-x-6' : '-translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Booking Approval Deadlines & Cancellation Policy */}
          <div className="space-y-3 pt-3 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">دورة طلب الحجز ومهل الرد والدفع</span>
              <span className="text-[10px] text-amber-400 font-semibold">
                نظام التدقيق قبل إتمام الدفع
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                <span className="font-semibold text-white block">مهلة الرد على طلب الحجز:</span>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  يبدأ احتسابها فور وصول الطلب؛ وإذا انتهت دون رد يُلغى الطلب تلقائياً.
                </p>
                <div className="flex items-center gap-2 pt-1 font-mono">
                  <span className="text-slate-400">المهلة المحددة:</span>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={formData.approvalDeadlineHours || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        approvalDeadlineHours: parseInt(e.target.value) || 0
                      })
                    }
                    className="w-16 bg-slate-900 border border-slate-800 text-center rounded py-1 text-cyan-300 font-bold"
                  />
                  <span>ساعات</span>
                </div>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                <span className="font-semibold text-white block">مهلة إتمام الدفع:</span>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {terms.paymentDeadlineDesc}
                </p>
                <div className="flex items-center gap-2 pt-1 font-mono">
                  <span className="text-slate-400">المهلة المحددة:</span>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={formData.paymentDeadlineHours || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        paymentDeadlineHours: parseInt(e.target.value) || 0
                      })
                    }
                    className="w-16 bg-slate-900 border border-slate-800 text-center rounded py-1 text-cyan-300 font-bold"
                  />
                  <span>ساعات</span>
                </div>
              </div>
            </div>

            <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-white">
                  سياسة الإلغاء والاسترداد: {formData.cancellationPolicy?.name || 'غير محددة'}
                </span>
                {formData.cancellationPolicy?.isPlatformDefault ? (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                    سياسة المنصة الجاهزة
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[11px] font-semibold">
                    سياسة مخصصة
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  {
                    id: 'platform_flex_24',
                    label: 'مرنة (مجاني حتى 24 س)',
                    name: 'مرنة: إلغاء مجاني حتى 24 ساعة',
                    isPlatformDefault: true,
                    fullRefundHoursNotice: 24,
                    partialRefundPercentage: 50,
                    partialRefundHoursNotice: 12,
                    customTerms:
                      'إلغاء مجاني مع استرداد كامل (100%) قبل الموعد بـ 24 ساعة على الأقل، واسترداد جزئي 50% قبل 12 ساعة.'
                  },
                  {
                    id: 'platform_flex_48',
                    label: 'مرنة جداً (مجاني حتى 48 س)',
                    name: 'مرنة جداً: إلغاء مجاني حتى 48 ساعة',
                    isPlatformDefault: true,
                    fullRefundHoursNotice: 48,
                    partialRefundPercentage: 50,
                    partialRefundHoursNotice: 24,
                    customTerms:
                      'استرداد كامل (100%) عند الإلغاء قبل الموعد بـ 48 ساعة، واسترداد جزئي 50% قبل 24 ساعة.'
                  },
                  {
                    id: 'moderate_72',
                    label: 'متوسطة (قبل 72 س)',
                    name: 'متوسطة: استرداد كامل قبل 72 ساعة',
                    isPlatformDefault: false,
                    fullRefundHoursNotice: 72,
                    partialRefundPercentage: 0,
                    partialRefundHoursNotice: 0,
                    customTerms:
                      'استرداد كامل قبل الموعد بـ 72 ساعة، ولا يوجد استرداد مالي عند الإلغاء بعد ذلك.'
                  },
                  {
                    id: 'non_refundable',
                    label: 'غير قابل للاسترداد',
                    name: 'صارمة: حجز غير قابل للاسترداد',
                    isPlatformDefault: false,
                    fullRefundHoursNotice: 0,
                    partialRefundPercentage: 0,
                    partialRefundHoursNotice: 0,
                    customTerms:
                      'هذا النشاط غير قابل للاسترداد بعد تأكيد الحجز وإصدار التذكرة.'
                  }
                ].map((preset) => {
                  const isActive = formData.cancellationPolicy?.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          cancellationPolicy: {
                            id: preset.id,
                            name: preset.name,
                            isPlatformDefault: preset.isPlatformDefault,
                            fullRefundHoursNotice: preset.fullRefundHoursNotice,
                            partialRefundPercentage: preset.partialRefundPercentage,
                            partialRefundHoursNotice: preset.partialRefundHoursNotice,
                            customTerms: preset.customTerms
                          }
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-slate-400 mb-1">
                    عنوان سياسة الإلغاء (يظهر للعميل)
                  </label>
                  <input
                    type="text"
                    value={formData.cancellationPolicy?.name || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cancellationPolicy: {
                          ...(formData.cancellationPolicy || {
                            id: 'custom',
                            isPlatformDefault: false,
                            fullRefundHoursNotice: 24,
                            partialRefundPercentage: 0,
                            partialRefundHoursNotice: 0
                          }),
                          id: formData.cancellationPolicy?.id || 'custom',
                          name: e.target.value,
                          isPlatformDefault: false
                        }
                      })
                    }
                    placeholder="مثال: مرنة: إلغاء مجاني حتى 24 ساعة"
                    className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-white text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    استرداد كامل (100%) قبل الموعد بـ (ساعة)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.cancellationPolicy?.fullRefundHoursNotice ?? ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cancellationPolicy: {
                          ...(formData.cancellationPolicy || {
                            id: 'custom',
                            name: '',
                            isPlatformDefault: false,
                            partialRefundPercentage: 0,
                            partialRefundHoursNotice: 0
                          }),
                          fullRefundHoursNotice: Math.max(0, parseInt(e.target.value, 10) || 0)
                        }
                      })
                    }
                    placeholder="24"
                    className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-cyan-300 font-mono font-bold text-xs outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      استرداد جزئي (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={formData.cancellationPolicy?.partialRefundPercentage ?? ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          cancellationPolicy: {
                            ...(formData.cancellationPolicy || {
                              id: 'custom',
                              name: '',
                              isPlatformDefault: false,
                              fullRefundHoursNotice: 24,
                              partialRefundHoursNotice: 0
                            }),
                            partialRefundPercentage: Math.min(
                              100,
                              Math.max(0, parseInt(e.target.value, 10) || 0)
                            )
                          }
                        })
                      }
                      placeholder="50"
                      className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-amber-300 font-mono font-bold text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      قبل الموعد بـ (ساعة)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.cancellationPolicy?.partialRefundHoursNotice ?? ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          cancellationPolicy: {
                            ...(formData.cancellationPolicy || {
                              id: 'custom',
                              name: '',
                              isPlatformDefault: false,
                              fullRefundHoursNotice: 24,
                              partialRefundPercentage: 0
                            }),
                            partialRefundHoursNotice: Math.max(0, parseInt(e.target.value, 10) || 0)
                          }
                        })
                      }
                      placeholder="12"
                      className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-amber-300 font-mono font-bold text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] text-slate-400 mb-1">
                    تفاصيل وشروط سياسة الإلغاء للعميل
                  </label>
                  <textarea
                    rows={2}
                    value={formData.cancellationPolicy?.customTerms || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cancellationPolicy: {
                          ...(formData.cancellationPolicy || {
                            id: 'custom',
                            name: '',
                            isPlatformDefault: false,
                            fullRefundHoursNotice: 24,
                            partialRefundPercentage: 0,
                            partialRefundHoursNotice: 0
                          }),
                          customTerms: e.target.value
                        }
                      })
                    }
                    placeholder="اكتب شروط الإلغاء والاسترداد التي تظهر في بطاقة النشاط..."
                    className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-slate-200 text-xs outline-none resize-y"
                  />
                </div>
              </div>
            </div>
          </div>
        </CollapsibleCreationBlock>

        {/* 6. الشحن واللوجستيات والموقع الجغرافي وخط السير */}
        <CollapsibleCreationBlock
          title="الموقع الجغرافي والنقل واللوجستيات وخط السير (GIS & Logistics)"
          subtitle="تحديد الدولة والمدينة وموقع التنفيذ، خدمات التوصيل ونقاط التجمع، وبناء محطات خط السير الملاحي."
          icon={<Truck className="w-4 h-4 text-cyan-400" />}
          summary={`${formData.location?.city || 'بدون مدينة'} · ${formData.location?.itinerary?.length || 0} محطات`}
          isOpen={openBlocks.logistics}
          onToggle={() => toggleBlock('logistics')}
        >
          <div className="mb-3 bg-cyan-950/35 border border-cyan-500/30 rounded-xl px-3.5 py-2.5 text-[11px] text-cyan-200">
            ملاحظة تشغيلية: تعيين السائقين والمركبات والمرشدين وعروض الأسعار لكل حجز يُدار ديناميكياً من شاشة «منسق الرحلات والطاقم» فور وصول الحجز.
          </div>

          {/* Country, City, Primary Site (GIS Location) & Transfer Pickup/Dropoff */}
          {(() => {
            const countryOptions =
              countriesRef.length > 0
                ? countriesRef.map((c) => ({ id: c.id, label: c.name }))
                : storedCountries.map((c) => ({ id: c, label: c }));
            const resolvedCountry = countriesRef.find(
              (c) => c.name === formData.location.country
            );
            const countryValue =
              resolvedCountry?.id || formData.location.country || '';

            const filteredCityRecords =
              citiesRef.length > 0
                ? resolvedCountry
                  ? citiesRef.filter((ct) => ct.countryId === resolvedCountry.id)
                  : citiesRef
                : [];
            const cityOptions =
              citiesRef.length > 0
                ? filteredCityRecords.map((ct) => ({ id: ct.id, label: ct.name }))
                : storedCities.map((c) => ({ id: c, label: c }));
            const resolvedCity =
              filteredCityRecords.find((ct) => ct.name === formData.location.city) ||
              citiesRef.find((ct) => ct.name === formData.location.city);
            const cityValue = resolvedCity?.id || formData.location.city || '';

            const filteredMeetingPoints =
              meetingPointsRef.length > 0
                ? resolvedCity
                  ? meetingPointsRef.filter((mp) => mp.cityId === resolvedCity.id)
                  : meetingPointsRef
                : [];
            const siteOptions =
              meetingPointsRef.length > 0
                ? filteredMeetingPoints.map((mp) => ({ id: mp.id, label: mp.name }))
                : storedSites.map((s) => ({ id: s, label: s }));
            const pickupOptions =
              meetingPointsRef.length > 0
                ? filteredMeetingPoints.map((mp) => ({ id: mp.id, label: mp.name }))
                : storedPickupPoints.map((pt) => ({ id: pt, label: pt }));

            const resolvedSite = filteredMeetingPoints.find(
              (mp) => mp.name === formData.location.primarySite
            );
            const resolvedPickup = filteredMeetingPoints.find(
              (mp) => mp.name === formData.logistics.pickupPoint
            );
            const resolvedDropoff = filteredMeetingPoints.find(
              (mp) => mp.name === formData.logistics.dropoffPoint
            );

            return (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Country */}
                  <ReferenceSelectWithAdd
                    label="الدولة"
                    required
                    value={countryValue}
                    options={countryOptions}
                    placeholder="-- اختر الدولة من قاعدة البيانات --"
                    addLabel="إضافة دولة جديدة"
                    addInputPlaceholder="اسم الدولة الجديدة..."
                    legacyFallbackLabel={formData.location.country}
                    onChange={(selectedId) => {
                      const matched = countriesRef.find((c) => c.id === selectedId);
                      const nextCountryName = matched ? matched.name : selectedId;
                      const nextCities = matched
                        ? citiesRef.filter((ct) => ct.countryId === matched.id)
                        : [];
                      setFormData({
                        ...formData,
                        location: {
                          ...formData.location,
                          country: nextCountryName,
                          city:
                            matched &&
                            !nextCities.some((ct) => ct.name === formData.location.city)
                              ? nextCities[0]?.name || ''
                              : formData.location.city
                        }
                      });
                    }}
                    onAddNew={(newName) => {
                      if (onCreateCountryRef) {
                        const created = onCreateCountryRef({ name: newName });
                        setFormData({
                          ...formData,
                          location: {
                            ...formData.location,
                            country: created.name,
                            city: ''
                          }
                        });
                        notifyDbSuccess(`✓ تمت إضافة دولة «${created.name}» واختيارها`);
                      } else if (handleAddCountryToDb) {
                        handleAddCountryToDb(newName);
                      }
                    }}
                  />

                  {/* City */}
                  <ReferenceSelectWithAdd
                    label="مدينة الانطلاق"
                    required
                    value={cityValue}
                    options={cityOptions}
                    placeholder="-- اختر المدينة من قاعدة البيانات --"
                    addLabel="إضافة مدينة جديدة"
                    addInputPlaceholder="اسم المدينة الجديدة..."
                    legacyFallbackLabel={formData.location.city}
                    onChange={(selectedId) => {
                      const matched =
                        filteredCityRecords.find((ct) => ct.id === selectedId) ||
                        citiesRef.find((ct) => ct.id === selectedId);
                      const nextCityName = matched ? matched.name : selectedId;
                      setFormData({
                        ...formData,
                        location: { ...formData.location, city: nextCityName }
                      });
                    }}
                    onAddNew={(newName) => {
                      if (onCreateCityRef) {
                        const targetCountryId =
                          resolvedCountry?.id || countriesRef[0]?.id || 'cnt-eg';
                        const created = onCreateCityRef({
                          countryId: targetCountryId,
                          name: newName
                        });
                        setFormData({
                          ...formData,
                          location: { ...formData.location, city: created.name }
                        });
                        notifyDbSuccess(`✓ تمت إضافة مدينة «${created.name}» واختيارها`);
                      } else if (setShowAddCityModal) {
                        setShowAddCityModal(true);
                      }
                    }}
                  />

                  {/* Primary Site */}
                  <ReferenceSelectWithAdd
                    label="مكان التنفيذ الأساسي"
                    required
                    value={resolvedSite?.id || formData.location.primarySite || ''}
                    options={siteOptions}
                    placeholder="-- اختر موقع التنفيذ من القوائم --"
                    addLabel="إضافة موقع تنفيذ جديد"
                    addInputPlaceholder="مثال: مارينا الغردقة، أورانج باي..."
                    legacyFallbackLabel={formData.location.primarySite}
                    onChange={(selectedId) => {
                      const matched =
                        filteredMeetingPoints.find((mp) => mp.id === selectedId) ||
                        meetingPointsRef.find((mp) => mp.id === selectedId);
                      setFormData({
                        ...formData,
                        location: {
                          ...formData.location,
                          primarySite: matched ? matched.name : selectedId
                        }
                      });
                    }}
                    onAddNew={(newName) => {
                      if (onCreateMeetingPointRef) {
                        const targetCityId =
                          resolvedCity?.id ||
                          filteredCityRecords[0]?.id ||
                          citiesRef[0]?.id ||
                          'cty-hrg';
                        const created = onCreateMeetingPointRef({
                          countryId: resolvedCountry?.id,
                          cityId: targetCityId,
                          name: newName,
                          pointType: 'site'
                        });
                        setFormData({
                          ...formData,
                          location: { ...formData.location, primarySite: created.name }
                        });
                        notifyDbSuccess(`✓ تمت إضافة موقع «${created.name}» واختياره`);
                      } else if (setShowAddSiteModal) {
                        setShowAddSiteModal(true);
                      }
                    }}
                  />
                </div>

                {/* Transfer & Pickup Logistics */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-800/80">
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">
                        {terms.logisticsRequiresTransferLabel}
                      </span>
                      <input
                        type="checkbox"
                        checked={formData.logistics.requiresTransfer}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            logistics: {
                              ...formData.logistics,
                              requiresTransfer: e.target.checked
                            }
                          })
                        }
                        className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-300">{terms.logisticsOwnerTransferLabel}</span>
                      <input
                        type="checkbox"
                        checked={formData.logistics.transferProvidedByOwner}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            logistics: {
                              ...formData.logistics,
                              transferProvidedByOwner: e.target.checked
                            }
                          })
                        }
                        className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                      />
                    </div>

                    <div className="pt-1">
                      <label className="text-[11px] text-slate-400 block mb-1">
                        {terms.logisticsSeparateFeeLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={formData.logistics.separateTransferFeeEGP || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            logistics: {
                              ...formData.logistics,
                              separateTransferFeeEGP: parseInt(e.target.value) || 0
                            }
                          })
                        }
                        className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 font-mono text-white"
                      />
                    </div>

                    {/* Category-compatible logistics unit kinds & vehicles */}
                    <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-300 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-amber-400" />
                          <span>وسيلة النقل / اللوجستيات المتوافقة</span>
                        </span>
                        {masterCompat.hasCategorySelected && (
                          <span className="text-[10px] text-amber-300/90 font-normal">
                            {masterCompat.compatibleLogisticsVehicles.length} مركبة متوافقة
                          </span>
                        )}
                      </label>

                      {masterCompat.hasCategorySelected &&
                        masterCompat.compatibleLogisticsUnitKinds.length > 0 && (
                          <p className="text-[10px] text-slate-400">
                            الأنواع المعتمدة للفئة:{' '}
                            <span className="text-amber-300">
                              {masterCompat.compatibleLogisticsUnitKinds
                                .map((uk) => uk.name)
                                .join(' · ')}
                            </span>
                          </p>
                        )}

                      <select
                        value={formData.logistics.assignedDriverOrVehicle || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            logistics: {
                              ...formData.logistics,
                              assignedDriverOrVehicle: e.target.value || undefined
                            }
                          })
                        }
                        className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                      >
                        <option value="">
                          {!masterCompat.hasCategorySelected
                            ? '-- اختر الفئة أولاً لعرض وسائل النقل المتوافقة --'
                            : masterCompat.compatibleLogisticsVehicles.length === 0
                              ? '-- لا توجد مركبات متوافقة مسجلة لهذه الفئة --'
                              : '-- اختر المركبة / وسيلة النقل المتوافقة (اختياري) --'}
                        </option>
                        {masterCompat.compatibleLogisticsVehicles.map((veh) => (
                          <option key={veh.id} value={veh.id}>
                            {veh.name} · {LOGISTICS_CATEGORY_LABELS[veh.category]} ({veh.passengerCapacity}{' '}
                            راكب)
                          </option>
                        ))}
                        {formData.logistics.assignedDriverOrVehicle &&
                          !masterCompat.compatibleLogisticsVehicles.some(
                            (v) => v.id === formData.logistics.assignedDriverOrVehicle
                          ) && (
                            <option value={formData.logistics.assignedDriverOrVehicle}>
                              {formData.logistics.assignedDriverOrVehicle} (تخصيص حالي)
                            </option>
                          )}
                      </select>
                    </div>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                    <ReferenceSelectWithAdd
                      label="نقطة استقبال العميل (Pick-up)"
                      value={resolvedPickup?.id || formData.logistics.pickupPoint || ''}
                      options={pickupOptions}
                      placeholder="-- اختر نقطة الالتقاء / الاستقبال --"
                      addLabel="إضافة نقطة التقاء جديدة"
                      addInputPlaceholder="مثال: بوابة الفندق الرئيسية، مارينا..."
                      legacyFallbackLabel={formData.logistics.pickupPoint}
                      selectClassName="bg-slate-900 text-xs"
                      onChange={(selectedId) => {
                        const matched =
                          filteredMeetingPoints.find((mp) => mp.id === selectedId) ||
                          meetingPointsRef.find((mp) => mp.id === selectedId);
                        setFormData({
                          ...formData,
                          logistics: {
                            ...formData.logistics,
                            pickupPoint: matched ? matched.name : selectedId
                          }
                        });
                      }}
                      onAddNew={(newName) => {
                        if (onCreateMeetingPointRef) {
                          const targetCityId =
                            resolvedCity?.id ||
                            filteredCityRecords[0]?.id ||
                            citiesRef[0]?.id ||
                            'cty-hrg';
                          const created = onCreateMeetingPointRef({
                            countryId: resolvedCountry?.id,
                            cityId: targetCityId,
                            name: newName,
                            pointType: 'meeting_point'
                          });
                          setFormData({
                            ...formData,
                            logistics: { ...formData.logistics, pickupPoint: created.name }
                          });
                          notifyDbSuccess(`✓ تمت إضافة نقطة الالتقاء «${created.name}» واختيارها`);
                        } else {
                          setShowAddPickupModal(true);
                        }
                      }}
                    />

                    <ReferenceSelectWithAdd
                      label="نقطة العودة (Drop-off)"
                      value={resolvedDropoff?.id || formData.logistics.dropoffPoint || ''}
                      options={pickupOptions}
                      placeholder="-- نفس نقطة الاستقبال أو اختر أخرى --"
                      addLabel="إضافة نقطة عودة جديدة"
                      addInputPlaceholder="اسم نقطة العودة الجديدة..."
                      legacyFallbackLabel={formData.logistics.dropoffPoint}
                      selectClassName="bg-slate-900 text-xs"
                      onChange={(selectedId) => {
                        const matched =
                          filteredMeetingPoints.find((mp) => mp.id === selectedId) ||
                          meetingPointsRef.find((mp) => mp.id === selectedId);
                        setFormData({
                          ...formData,
                          logistics: {
                            ...formData.logistics,
                            dropoffPoint: matched ? matched.name : selectedId
                          }
                        });
                      }}
                      onAddNew={(newName) => {
                        if (onCreateMeetingPointRef) {
                          const targetCityId =
                            resolvedCity?.id ||
                            filteredCityRecords[0]?.id ||
                            citiesRef[0]?.id ||
                            'cty-hrg';
                          const created = onCreateMeetingPointRef({
                            countryId: resolvedCountry?.id,
                            cityId: targetCityId,
                            name: newName,
                            pointType: 'meeting_point'
                          });
                          setFormData({
                            ...formData,
                            logistics: { ...formData.logistics, dropoffPoint: created.name }
                          });
                          notifyDbSuccess(`✓ تمت إضافة نقطة العودة «${created.name}» واختيارها`);
                        } else {
                          setShowAddPickupModal(true);
                        }
                      }}
                    />
                  </div>
                </div>
              </>
            );
          })()}

          {/* Waypoints Bank & Builder */}
          <div className="space-y-3 pt-2 border-t border-slate-800/80">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">
                محطات خط السير الملاحي ({formData.location.itinerary.length} محطات):
              </span>
              <span className="text-[11px] text-cyan-400">انطلاق ← توقف سنوركلينج ← عودة</span>
            </div>

            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] text-amber-300 font-bold flex items-center gap-1">
                  <Database className="w-3 h-3 text-amber-400" />
                  <span>
                    بنك المحطات والمعالم المحفوظة (آخر 10 محطات — انقر للإضافة لخط السير):
                  </span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {Math.min(storedWaypointsBank.length, 10)} / 10
                </span>
              </div>

              {storedWaypointsBank.length === 0 ? (
                <p className="text-[11px] text-slate-500">
                  لا توجد محطات محفوظة في قاعدة البيانات بعد — سيظهر هنا آخر 10 محطات يتم حفظها
                  تلقائياً.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {storedWaypointsBank.slice(0, 10).map((wpTpl) => (
                    <button
                      key={wpTpl.id}
                      type="button"
                      onClick={() => {
                        const newWp: Waypoint = {
                          id: `wp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                          name: wpTpl.name,
                          type: wpTpl.type,
                          order: formData.location.itinerary.length + 1,
                          lat: 27.2289,
                          lng: 33.8423,
                          durationMinutes:
                            wpTpl.type === 'departure' || wpTpl.type === 'return'
                              ? undefined
                              : wpTpl.durationMinutes,
                          departureTime:
                            wpTpl.type === 'departure' ? wpTpl.departureTime : undefined,
                          returnTime: wpTpl.type === 'return' ? wpTpl.returnTime : undefined,
                          description: wpTpl.description
                        };
                        setFormData((prev) => ({
                          ...prev,
                          location: {
                            ...prev.location,
                            itinerary: sortItineraryWithAnchors([
                              ...prev.location.itinerary,
                              newWp
                            ])
                          }
                        }));
                        notifyDbSuccess(`✓ تمت إضافة محطة "${wpTpl.name}" لخط السير`);
                      }}
                      className="text-[11px] px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 hover:border-amber-500/50 rounded-lg flex items-center gap-1.5 transition-all text-right cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-amber-400" />
                      <span>{wpTpl.name}</span>
                      <span className="text-[9px] text-slate-400 font-mono">
                        {wpTpl.type === 'departure'
                          ? wpTpl.departureTime
                            ? `(ذهاب ${wpTpl.departureTime})`
                            : '(انطلاق)'
                          : wpTpl.type === 'return'
                          ? wpTpl.returnTime
                            ? `(عودة ${wpTpl.returnTime})`
                            : '(عودة)'
                          : `(${wpTpl.durationMinutes || 0}د)`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              {(() => {
                const orderedList = sortItineraryWithAnchors(formData.location.itinerary);
                const typeLabels: Record<Waypoint['type'], string> = {
                  departure: 'نقطة انطلاق',
                  stopover: 'نقطة توقف واستراحة',
                  sightseeing: terms.waypointSightseeingLabel,
                  return: 'نقطة عودة'
                };
                return orderedList.map((wp, idx) => {
                  const prevWp = idx > 0 ? orderedList[idx - 1] : null;
                  const nextWp = idx < orderedList.length - 1 ? orderedList[idx + 1] : null;

                  const canMoveUp =
                    !!prevWp &&
                    !(wp.type !== 'departure' && prevWp.type === 'departure') &&
                    !(wp.type === 'return' && prevWp.type !== 'return');

                  const canMoveDown =
                    !!nextWp &&
                    !(wp.type === 'departure' && nextWp.type !== 'departure') &&
                    !(wp.type !== 'return' && nextWp.type === 'return');

                  const updateWaypointField = (patch: Partial<Waypoint>) => {
                    setFormData((prev) => ({
                      ...prev,
                      location: {
                        ...prev.location,
                        itinerary: prev.location.itinerary.map((item) =>
                          item.id === wp.id ? { ...item, ...patch } : item
                        )
                      }
                    }));
                  };

                  return (
                    <div
                      key={wp.id}
                      className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800/80 rounded-lg px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-cyan-600/20 text-cyan-400 flex items-center justify-center font-mono text-[10px] font-bold shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-medium text-white truncate">{wp.name}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded border shrink-0 ${
                            wp.type === 'departure'
                              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                              : wp.type === 'return'
                              ? 'bg-rose-950/60 text-rose-300 border-rose-500/40'
                              : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}
                        >
                          {typeLabels[wp.type]}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {wp.type === 'departure' ? (
                          <label className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                            <span>ساعة الذهاب:</span>
                            <input
                              type="time"
                              value={wp.departureTime || ''}
                              onChange={(e) =>
                                updateWaypointField({ departureTime: e.target.value })
                              }
                              className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] font-mono text-white focus:outline-none focus:border-cyan-500"
                            />
                          </label>
                        ) : wp.type === 'return' ? (
                          <label className="flex items-center gap-1.5 text-[11px] text-rose-300">
                            <span>ساعة العودة:</span>
                            <input
                              type="time"
                              value={wp.returnTime || ''}
                              onChange={(e) => updateWaypointField({ returnTime: e.target.value })}
                              className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] font-mono text-white focus:outline-none focus:border-cyan-500"
                            />
                          </label>
                        ) : (
                          <span className="font-mono text-slate-400 text-[11px]">
                            {wp.durationMinutes || 0} دقيقة
                          </span>
                        )}

                        <div className="flex items-center gap-0.5 border-r border-slate-800 pr-2 mr-1">
                          <button
                            type="button"
                            disabled={!canMoveUp}
                            onClick={() => handleMoveWaypoint(wp.id, 'up')}
                            title={
                              canMoveUp
                                ? 'تحريك للأعلى'
                                : wp.type === 'departure'
                                ? 'نقطة الانطلاق دائماً في البداية'
                                : 'لا يمكن التحريك لأعلى'
                            }
                            className={`p-1 rounded transition-colors ${
                              canMoveUp
                                ? 'text-slate-300 hover:text-cyan-300 hover:bg-slate-800 cursor-pointer'
                                : 'text-slate-600 opacity-35 cursor-not-allowed'
                            }`}
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={!canMoveDown}
                            onClick={() => handleMoveWaypoint(wp.id, 'down')}
                            title={
                              canMoveDown
                                ? 'تحريك للأسفل'
                                : wp.type === 'return'
                                ? 'نقطة العودة دائماً في النهاية'
                                : 'لا يمكن التحريك لأسفل'
                            }
                            className={`p-1 rounded transition-colors ${
                              canMoveDown
                                ? 'text-slate-300 hover:text-cyan-300 hover:bg-slate-800 cursor-pointer'
                                : 'text-slate-600 opacity-35 cursor-not-allowed'
                            }`}
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveWaypoint(wp.id)}
                          className="text-slate-500 hover:text-rose-400 transition-colors cursor-pointer p-1"
                          title="حذف المحطة"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            {/* Add Custom Waypoint Inline Form */}
            <div className="p-3 bg-slate-950/90 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-[11px] text-cyan-300 font-semibold">
                <span>إضافة محطة أو نقطة جديدة لخط السير:</span>
                <span className="text-[10px] text-slate-400">
                  نقطة الانطلاق بالبداية ونقطة العودة بالنهاية تلقائياً
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  list="two-col-waypoints-autocomplete"
                  placeholder="اسم نقطة التوقف أو المعلم..."
                  value={newWaypointName}
                  onChange={(e) => setNewWaypointName(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-800 text-xs rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500"
                />
                <datalist id="two-col-waypoints-autocomplete">
                  {storedWaypointsBank.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.description}
                    </option>
                  ))}
                </datalist>

                <select
                  value={newWaypointType}
                  onChange={(e) => setNewWaypointType(e.target.value as Waypoint['type'])}
                  className="bg-slate-900 border border-slate-800 text-xs rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="departure">نقطة انطلاق</option>
                  <option value="stopover">نقطة توقف واستراحة</option>
                  <option value="sightseeing">{terms.waypointSightseeingLabel}</option>
                  <option value="return">نقطة عودة</option>
                </select>

                {newWaypointType === 'departure' ? (
                  <label className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-emerald-300 whitespace-nowrap">
                    <span>ساعة الذهاب:</span>
                    <input
                      type="time"
                      value={newWaypointDepartureTime}
                      onChange={(e) => setNewWaypointDepartureTime(e.target.value)}
                      className="bg-transparent text-xs font-mono text-white focus:outline-none"
                    />
                  </label>
                ) : newWaypointType === 'return' ? (
                  <label className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-rose-300 whitespace-nowrap">
                    <span>ساعة العودة:</span>
                    <input
                      type="time"
                      value={newWaypointReturnTime}
                      onChange={(e) => setNewWaypointReturnTime(e.target.value)}
                      className="bg-transparent text-xs font-mono text-white focus:outline-none"
                    />
                  </label>
                ) : (
                  <input
                    type="number"
                    min={0}
                    placeholder="الدقائق"
                    value={newWaypointDuration || ''}
                    onChange={(e) => setNewWaypointDuration(parseInt(e.target.value) || 0)}
                    className="w-24 bg-slate-900 border border-slate-800 text-xs rounded-lg px-2 py-2 text-center font-mono text-white focus:outline-none focus:border-cyan-500"
                  />
                )}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!newWaypointName.trim()) return;
                    const trimmedName = newWaypointName.trim();
                    const snapshotItem = {
                      id: `wp-${Date.now()}`,
                      name: trimmedName,
                      type: newWaypointType,
                      durationMinutes:
                        newWaypointType === 'departure' || newWaypointType === 'return'
                          ? undefined
                          : newWaypointDuration,
                      departureTime:
                        newWaypointType === 'departure'
                          ? newWaypointDepartureTime || undefined
                          : undefined,
                      returnTime:
                        newWaypointType === 'return'
                          ? newWaypointReturnTime || undefined
                          : undefined,
                      description: `محطة ${trimmedName} محفوظة في قاعدة البيانات`
                    };
                    handleAddWaypoint();
                    void onSaveWaypointToBank(snapshotItem);
                    notifyDbSuccess('✓ تمت إضافة المحطة لخط السير وحفظها في بنك المحطات');
                  }}
                  className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shadow-sm cursor-pointer"
                >
                  + إضافة لخط السير
                </button>
              </div>
            </div>
          </div>
        </CollapsibleCreationBlock>

        {/* 7. الخيارات والباقات (Variants) */}
        {editorMode === 'advanced' && !hiddenSections.includes('variants') && (
          <CollapsibleCreationBlock
            title="Variants / الباقات والخيارات المتاحة"
            subtitle="تحديد خيارات مثل: باقة فردية، باقة زوجية، يخت خاص، أو إضافات خاصة."
            icon={<Tag className="w-4 h-4 text-cyan-400" />}
            summary={`${variants.length} خيارات`}
            isOpen={openBlocks.variants}
            onToggle={() => toggleBlock('variants')}
            headerActions={
              <button
                type="button"
                onClick={() => {
                  setOpenBlocks((prev) => ({ ...prev, variants: true }));
                  setShowAddVariantModal(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ إضافة خيار / باقة</span>
              </button>
            }
          >

            {variants.length > 0 ? (
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
                <div className="grid grid-cols-12 px-3.5 py-2 bg-slate-900/90 border-b border-slate-800 text-[11px] font-semibold text-slate-400">
                  <span className="col-span-6">اسم الباقة / الخيار (Variant)</span>
                  <span className="col-span-3 text-center">السعر المصري (EGP)</span>
                  <span className="col-span-2 text-center">الأجنبي (USD)</span>
                  <span className="col-span-1 text-center">إجراء</span>
                </div>
                <div className="divide-y divide-slate-800/80">
                  {variants.map((v) => (
                    <div
                      key={v.id}
                      className="grid grid-cols-12 px-3.5 py-2.5 items-center text-xs"
                    >
                      <span className="col-span-6 font-medium text-white">{v.name}</span>
                      <span className="col-span-3 text-center font-mono text-cyan-400 font-semibold">
                        {v.priceEGP} ج.م
                      </span>
                      <span className="col-span-2 text-center font-mono text-amber-400 font-semibold">
                        ${v.priceUSD}
                      </span>
                      <div className="col-span-1 flex justify-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveVariant(v.id)}
                          className="text-slate-500 hover:text-rose-400 transition-colors"
                          title="حذف الخيار"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 bg-slate-950/60 border border-dashed border-slate-800 rounded-xl p-4 text-center">
                لا توجد باقات أو خيارات مضافة بعد — اضغط على «+ Add options like size or package»
                لإضافة باقة عند الحاجة.
              </div>
            )}
          </CollapsibleCreationBlock>
        )}

        {/* 9. المعدات المستخدمة */}
        {!hiddenSections.includes('equipment') && (
          <CollapsibleCreationBlock
            title={
              <span className="flex flex-wrap items-center gap-2">
                <span>{terms.equipmentSectionTitle}</span>
                {masterCompat.hasCategorySelected &&
                  (masterCompat.selectedCategoryRecord?.name ||
                    formData.categoryPath[formData.categoryPath.length - 1]) && (
                    <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 px-2 py-0.5 rounded">
                      متوافقة مع:{' '}
                      {masterCompat.selectedCategoryRecord?.name ||
                        formData.categoryPath[formData.categoryPath.length - 1]}
                    </span>
                  )}
              </span>
            }
            subtitle="تظهر فقط المعدات المتوافقة مع التصنيف المختار من المرجع الموحد. يتم الربط عبر المعرّف المرجعي فقط."
            icon={<Wrench className="w-4 h-4 text-cyan-400" />}
            summary={`${(formData.equipmentIds || []).length} مرتبطة`}
            isOpen={openBlocks.equipment}
            onToggle={() => toggleBlock('equipment')}
          >
            <ActivityEquipmentSelector
              embedded={true}
              formData={formData}
              setFormData={setFormData}
              equipments={equipments}
              equipmentTypes={equipmentTypes}
              allActivities={allActivities}
              onNavigateToEquipment={onNavigateToEquipment}
              notifyDbSuccess={notifyDbSuccess}
              hasCategorySelected={masterCompat.hasCategorySelected}
              compatibleEquipmentIds={masterCompat.compatibleEquipments.map((e) => e.id)}
              compatibleEquipmentUnitKindNames={masterCompat.compatibleEquipmentUnitKinds.map(
                (u) => u.name
              )}
              selectedCategoryName={
                masterCompat.selectedCategoryRecord?.name ||
                formData.categoryPath[formData.categoryPath.length - 1]
              }
              terms={terms}
            />
          </CollapsibleCreationBlock>
        )}

        {/* 10. الموارد ومنع التعارض المتزامن */}
        {formData.resources.length > 0 && (
          <CollapsibleCreationBlock
            title="الموارد ومنع التعارض المتزامن"
            subtitle={`ربط ${terms.definiteNoun} بمعدات أو مركبات أو يخوت محددة، والتحقق التلقائي من توافرها ومنع ازدواجية الحجز.`}
            icon={<Database className="w-4 h-4 text-cyan-400" />}
            summary={`${formData.resources.length} موارد`}
            isOpen={openBlocks.resources}
            onToggle={() => toggleBlock('resources')}
          >
            <div className="space-y-2">
              {formData.resources.map((res) => (
                <div
                  key={res.id}
                  className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{res.name}</span>
                    <span className="text-[10px] text-cyan-400 font-mono">
                      (مطلوب: {res.quantityRequired} / متاح إجمالي: {res.quantityAvailableTotal})
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-emerald-400 text-[11px]">✓ لا يوجد تعارض مواعيد</span>
                    <span className="text-[10px] bg-slate-900 text-slate-400 px-2 py-0.5 rounded">
                      {res.isMandatory ? 'إلزامي للتشغيل' : 'اختياري'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleCreationBlock>
        )}

        {/* 11. خصائص ومواصفات النشاط / الرحلة (مستقلة تماماً عن صفات المعدات) */}
        <CollapsibleCreationBlock
          title={`خصائص ومواصفات ${terms.definiteNoun} (المرجع الموحد)`}
          subtitle={terms.specsSectionDesc}
          icon={<Layers className="w-4 h-4 text-cyan-400" />}
          summary={`${specsCount} خاصية مسجلة`}
          isOpen={openBlocks.specs}
          onToggle={() => toggleBlock('specs')}
        >

          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3.5">
            {!masterCompat.hasCategorySelected ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 text-xs">
                <div className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-bold text-slate-200">
                      {`مجموعات ومواصفات ${terms.definiteNoun} لا تظهر إلا بعد اختيار الفئة`}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      يرجى اختيار التصنيف أولاً من قسم «Category / التصنيف متعدد المستويات» لتظهر
                      لك مجموعات خصائص {terms.definiteNoun} المتوافقة (أما صفات المعدات فتُدار داخل ملف كل معدة وتظهر تلقائياً في بطاقة {terms.definiteNoun} عند ربطها).
                    </p>
                  </div>
                </div>
                {onNavigateToCustomSpecs && (
                  <button
                    type="button"
                    onClick={onNavigateToCustomSpecs}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 underline cursor-pointer shrink-0 self-end sm:self-center"
                  >
                    المرجع الموحد ←
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      <span>
                        {`مجموعات مواصفات ${terms.definiteNoun} المتوافقة مع الفئة (${
                          masterCompat.selectedCategoryRecord?.name ||
                          formData.categoryPath[formData.categoryPath.length - 1]
                        }):`}
                      </span>
                    </span>
                    <p className="text-[10px] text-slate-400">
                      متوافق تلقائياً (مباشر + موروث من الفئة الأب):{' '}
                      {masterCompat.compatibleActivityGroups.length} مجموعة مواصفات خاصة بـ{terms.definiteNoun}.
                      انقر على أي مجموعة لإظهار خصائصها وتحديدها.
                    </p>
                  </div>

                  {onNavigateToCustomSpecs && (
                    <button
                      type="button"
                      onClick={onNavigateToCustomSpecs}
                      className="text-[11px] text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
                    >
                      إدارة المرجع الموحد ←
                    </button>
                  )}
                </div>

                {/* 1. مجموعات المواصفات المتوافقة */}
                {masterCompat.compatibleActivityGroups.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {masterCompat.compatibleActivityGroups.map((resolvedGrp) => {
                        const grp = resolvedGrp.group;
                        const isSelectedGroup = activeActivityGroupId === grp.id;
                        const isInserted = (formData.metaGroups || []).some(
                          (mg) => mg.title.trim().toLowerCase() === grp.name.trim().toLowerCase()
                        );
                        return (
                          <button
                            key={grp.id}
                            type="button"
                            onClick={() =>
                              handleInsertCustomSpecGroup(
                                grp.id,
                                grp.name,
                                resolvedGrp.specs.length
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                              isSelectedGroup
                                ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 ring-1 ring-cyan-500/40'
                                : isInserted
                                ? 'bg-emerald-950/40 hover:bg-slate-800 border-emerald-500/50 text-emerald-300'
                                : 'bg-slate-900 hover:bg-slate-800 border-cyan-500/40 hover:border-cyan-400 text-cyan-300'
                            }`}
                            title={`عرض خصائص مجموعة "${grp.name}" (${resolvedGrp.specs.length} خاصية)`}
                          >
                            {isInserted ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Plus className="w-3.5 h-3.5 text-cyan-400" />
                            )}
                            <span>{grp.name}</span>
                            {resolvedGrp.inheritance.status === 'inherited' ? (
                              <span className="text-[9px] bg-sky-950/80 text-sky-300 border border-sky-700/40 px-1.5 py-0.2 rounded">
                                موروث
                              </span>
                            ) : (
                              <span className="text-[9px] bg-emerald-950/80 text-emerald-300 border border-emerald-700/40 px-1.5 py-0.2 rounded">
                                مباشر
                              </span>
                            )}
                            <span className="text-[10px] font-mono bg-cyan-950/70 px-1.5 py-0.2 rounded">
                              {resolvedGrp.specs.length}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {selectedActivityGroup && (
                      <div className="pt-2.5 border-t border-slate-800/80 space-y-2.5">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-bold text-cyan-300">
                              خصائص مجموعة «{selectedActivityGroup.group.name}» (انقر لإضافة أو
                              إلغاء الخاصية):
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveActivityGroupId(null)}
                              className="text-[10px] text-slate-400 hover:text-slate-200 cursor-pointer"
                            >
                              إخفاء الخصائص
                            </button>
                          </div>
                          {selectedActivityGroup.specs.length === 0 ? (
                            <p className="text-[11px] text-slate-500">
                              لا توجد خصائص مفعلة داخل هذه المجموعة لهذه الفئة.
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {selectedActivityGroup.specs.map((spec) => {
                                const targetMetaGroup = (formData.metaGroups || []).find(
                                  (mg) =>
                                    mg.title.trim().toLowerCase() ===
                                    selectedActivityGroup.group.name.trim().toLowerCase()
                                );
                                const isSpecIncluded = Boolean(
                                  targetMetaGroup?.fields.some(
                                    (f) => f.key === `custom_${spec.id}`
                                  )
                                );
                                return (
                                  <button
                                    key={spec.id}
                                    type="button"
                                    onClick={() => handleToggleCustomSpec(spec)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                                      isSpecIncluded
                                        ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300'
                                        : 'bg-slate-900 hover:bg-slate-800 border-slate-700 hover:border-cyan-500/50 text-slate-300 hover:text-white'
                                    }`}
                                    title={
                                      isSpecIncluded
                                        ? `انقر لإلغاء تحديد "${spec.label}"`
                                        : `انقر لتحديد "${spec.label}" وإضافتها للمجموعة`
                                    }
                                  >
                                    {isSpecIncluded ? (
                                      <Check className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                      <Plus className="w-3 h-3 text-slate-400" />
                                    )}
                                    <span>{spec.label}</span>
                                    {spec.unit && (
                                      <span className="text-[9px] text-slate-400 font-mono">
                                        ({spec.unit})
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    {`لا توجد مجموعات مواصفات ${terms.noun} مرتبطة بهذه الفئة حالياً. يمكنك ربطها من شاشة «المرجع الموحد».`}
                  </p>
                )}
              </>
            )}
          </div>

          {/* المجموعات والخصائص المضافة مع التعديل المباشر */}
          {formData.metaGroups.length > 0 ? (
            <div className="space-y-3">
              {formData.metaGroups.map((group) => (
                <div
                  key={group.id}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                    <input
                      type="text"
                      value={group.title}
                      onChange={(e) => handleUpdateMetaGroupTitle(group.id, e.target.value)}
                      placeholder="اسم مجموعة المواصفات..."
                      className="flex-1 min-w-[200px] bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-1.5 font-bold text-xs sm:text-sm text-cyan-300 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveMetaGroup(group.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/40 text-rose-300 text-[11px] font-semibold transition-colors cursor-pointer"
                      title="حذف المجموعة"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف المجموعة</span>
                    </button>
                  </div>

                  {group.fields.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {group.fields.map((field) => (
                        <div
                          key={field.id}
                          className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-xs space-y-2"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <input
                              type="text"
                              value={field.label}
                              onChange={(e) =>
                                handleUpdateMetaField(group.id, field.id, {
                                  label: e.target.value
                                })
                              }
                              placeholder="اسم الخاصية..."
                              className="flex-1 min-w-0 bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded px-2 py-1 text-xs font-semibold text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveMetaField(group.id, field.id)}
                              className="p-1 text-slate-500 hover:text-rose-400 rounded hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                              title="حذف الخاصية"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div>
                            {field.type === 'boolean' ? (
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateMetaField(group.id, field.id, { value: true })
                                  }
                                  className={`py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                    field.value === true
                                      ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300'
                                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                                  }`}
                                >
                                  نعم ✓ متوفر
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateMetaField(group.id, field.id, { value: false })
                                  }
                                  className={`py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                    field.value === false
                                      ? 'bg-rose-950/60 border-rose-500/50 text-rose-300'
                                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                                  }`}
                                >
                                  لا ✕ غير متوفر
                                </button>
                              </div>
                            ) : field.type === 'single_choice' &&
                              field.options &&
                              field.options.length > 0 ? (
                              <select
                                value={String(field.value ?? '')}
                                onChange={(e) =>
                                  handleUpdateMetaField(group.id, field.id, {
                                    value: e.target.value
                                  })
                                }
                                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-semibold focus:outline-none"
                              >
                                {field.options.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : field.type === 'number' ? (
                              <input
                                type="number"
                                value={Number(field.value) || 0}
                                onChange={(e) =>
                                  handleUpdateMetaField(group.id, field.id, {
                                    value: parseFloat(e.target.value) || 0
                                  })
                                }
                                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-2.5 py-1.5 text-xs font-mono text-cyan-300 font-bold focus:outline-none"
                              />
                            ) : (
                              <input
                                type="text"
                                value={
                                  Array.isArray(field.value)
                                    ? field.value.join('، ')
                                    : String(field.value ?? '')
                                }
                                onChange={(e) =>
                                  handleUpdateMetaField(group.id, field.id, {
                                    value: e.target.value
                                  })
                                }
                                placeholder="أدخل القيمة..."
                                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-medium focus:outline-none"
                              />
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-800/80 text-[10px]">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateMetaField(group.id, field.id, {
                                  isPublicForClient: !field.isPublicForClient
                                })
                              }
                              className={`px-2 py-0.5 rounded border font-semibold cursor-pointer transition-colors ${
                                field.isPublicForClient
                                  ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300'
                                  : 'bg-amber-950/50 border-amber-600/40 text-amber-300'
                              }`}
                            >
                              {field.isPublicForClient ? 'عام للعميل' : 'داخلي فقط'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateMetaField(group.id, field.id, {
                                  isRequired: !field.isRequired
                                })
                              }
                              className={`px-2 py-0.5 rounded border font-semibold cursor-pointer transition-colors ${
                                field.isRequired
                                  ? 'bg-emerald-950/50 border-emerald-600/40 text-emerald-300'
                                  : 'bg-slate-950 border-slate-800 text-slate-400'
                              }`}
                            >
                              {field.isRequired ? 'إلزامي' : 'اختياري'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-500 bg-slate-900/50 rounded-lg p-2.5 border border-slate-800">
                      غير محددة بعد — اختر المواصفات المطلوبة يدوياً من تفاصيل المجموعة بالأعلى.
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-400 bg-slate-950/60 border border-dashed border-slate-800 rounded-xl p-4 text-center">
              {terms.specsEmptyState}
            </div>
          )}
        </CollapsibleCreationBlock>

        {/* 12. ما يشمله وما لا يشمله + شروط السلامة والتأمين */}
        <div className="grid grid-cols-1 gap-5">
          <CollapsibleCreationBlock
            title={
              <span className="flex flex-wrap items-center gap-1.5">
                <span>ما يشمله وما لا يشمله والإضافات المدفوعة</span>
                {masterCompat.hasCategorySelected && (
                  <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 px-2 py-0.5 rounded">
                    متوافق مع:{' '}
                    {masterCompat.selectedCategoryRecord?.name ||
                      formData.categoryPath[formData.categoryPath.length - 1]}
                  </span>
                )}
              </span>
            }
            subtitle="المرجع الموحد · توريث هرمي للبنود المشمولة والمستثناة والإضافات"
            icon={<Tag className="w-4 h-4 text-emerald-400" />}
            summary={`${inclusionsCount} بند`}
            isOpen={openBlocks.inclusions}
            onToggle={() => toggleBlock('inclusions')}
          >

            {!masterCompat.hasCategorySelected ? (
              <div className="bg-slate-950/70 border border-dashed border-slate-800 rounded-xl p-5 text-center space-y-1.5 text-xs">
                <p className="font-bold text-slate-200">
                  بنود ما يشمله وما لا يشمله لا تظهر إلا بعد اختيار الفئة
                </p>
                <p className="text-[11px] text-slate-400">
                  يرجى اختيار التصنيف أولاً من قسم «Category / التصنيف متعدد المستويات» لإظهار
                  البنود المتوافقة معه فقط.
                </p>
              </div>
            ) : (
              <>
                {/* Inclusions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-cyan-300 font-semibold text-xs">
                      {terms.inclusionsFreeHeaderPrefix} ({masterCompat.compatibleInclusions.length}{' '}
                      متوافق):
                    </span>
                    <span className="text-[10px] text-slate-400">انقر للإضافة أو الإزالة</span>
                  </div>

                  {setNewInclusionInput && handleAddInclusionToDb && (
                    <div className="flex items-center gap-1.5 pb-1">
                      <input
                        type="text"
                        placeholder="أضف بند مشمول جديد لهذه الفئة في المرجع الموحد..."
                        value={newInclusionInput}
                        onChange={(e) => setNewInclusionInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddInclusionToDb(newInclusionInput);
                          }
                        }}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddInclusionToDb(newInclusionInput)}
                        className="px-3 py-1 bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border border-cyan-500/40 rounded text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        + إضافة للمشمول
                      </button>
                    </div>
                  )}

                  {masterCompat.compatibleInclusions.length === 0 ? (
                    <p className="text-[11px] text-slate-500 bg-slate-950/50 border border-dashed border-slate-800 rounded-lg p-3">
                      لا توجد بنود مشمولة مرتبطة بهذه الفئة حالياً — أضف بنداً من الحقل أعلاه أو
                      اربطها من المرجع الموحد.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {(inclusionsCatalog.length > 0
                        ? masterCompat.compatibleInclusions
                        : storedEquipmentList.map((label, idx) => ({
                            id: `fallback-inc-${idx}`,
                            label,
                            inheritance: { status: 'direct' as const }
                          }))
                      ).map((incItem) => {
                        const inc = incItem.label;
                        const isSelected =
                          formData.inclusions.meals.includes(inc) ||
                          formData.inclusions.drinks.includes(inc);
                        return (
                          <button
                            key={incItem.id}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                setFormData((prev) => ({
                                  ...prev,
                                  inclusions: {
                                    ...prev.inclusions,
                                    meals: prev.inclusions.meals.filter((m) => m !== inc),
                                    drinks: prev.inclusions.drinks.filter((d) => d !== inc)
                                  }
                                }));
                              } else {
                                setFormData((prev) => ({
                                  ...prev,
                                  inclusions: {
                                    ...prev.inclusions,
                                    meals: [...prev.inclusions.meals, inc]
                                  }
                                }));
                                notifyDbSuccess(`✓ تمت إضافة "${inc}" إلى المشمولات`);
                              }
                            }}
                            className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer inline-flex items-center gap-1 ${
                              isSelected
                                ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/50 font-bold'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            <span>{isSelected ? '✓' : '+'}</span>
                            <span>{inc}</span>
                            {incItem.inheritance.status === 'inherited' && (
                              <span className="text-[9px] text-cyan-300 opacity-85">(موروث)</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Exclusions */}
                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between">
                    <span className="text-cyan-300 font-semibold text-xs">
                      ✕ غير مشمول ({masterCompat.compatibleExclusions.length} متوافق):
                    </span>
                    <span className="text-[10px] text-slate-400">انقر للتبديل</span>
                  </div>

                  {setNewExclusionInput && handleAddExclusionToDb && (
                    <div className="flex items-center gap-1.5 pb-1">
                      <input
                        type="text"
                        placeholder="أضف بند غير مشمول جديد لهذه الفئة في المرجع الموحد..."
                        value={newExclusionInput}
                        onChange={(e) => setNewExclusionInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddExclusionToDb(newExclusionInput);
                          }
                        }}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddExclusionToDb(newExclusionInput)}
                        className="px-3 py-1 bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border border-cyan-500/40 rounded text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        + إضافة لغير المشمول
                      </button>
                    </div>
                  )}

                  {masterCompat.compatibleExclusions.length === 0 ? (
                    <p className="text-[11px] text-slate-500 bg-slate-950/50 border border-dashed border-slate-800 rounded-lg p-3">
                      لا توجد بنود غير مشمولة مرتبطة بهذه الفئة حالياً.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {(inclusionsCatalog.length > 0
                        ? masterCompat.compatibleExclusions
                        : storedExclusionsList.map((label, idx) => ({
                            id: `fallback-exc-${idx}`,
                            label,
                            inheritance: { status: 'direct' as const }
                          }))
                      ).map((excItem) => {
                        const notInc = excItem.label;
                        const isSelected = formData.inclusions.notIncluded.includes(notInc);
                        return (
                          <button
                            key={excItem.id}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                setFormData((prev) => ({
                                  ...prev,
                                  inclusions: {
                                    ...prev.inclusions,
                                    notIncluded: prev.inclusions.notIncluded.filter(
                                      (n) => n !== notInc
                                    )
                                  }
                                }));
                              } else {
                                setFormData((prev) => ({
                                  ...prev,
                                  inclusions: {
                                    ...prev.inclusions,
                                    notIncluded: [...prev.inclusions.notIncluded, notInc]
                                  }
                                }));
                                notifyDbSuccess(`✓ تمت إضافة "${notInc}" إلى غير المشمول`);
                              }
                            }}
                            className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer inline-flex items-center gap-1 ${
                              isSelected
                                ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/50 font-bold'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            <span>{isSelected ? '✕' : '+'}</span>
                            <span>{notInc}</span>
                            {excItem.inheritance.status === 'inherited' && (
                              <span className="text-[9px] text-cyan-300 opacity-85">(موروث)</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* بنود الإرشادات المرتبطة بالفئة من المرجع الموحد */}
                {(
                  [
                    {
                      field: 'importantInfo' as const,
                      kind: 'important_info' as const,
                      title: 'معلومات مهمة',
                      items: masterCompat.compatibleImportantInfo,
                      colorClass: 'text-cyan-300',
                      activeClass: 'bg-cyan-950/70 text-cyan-300 border-cyan-500/50 font-bold',
                      btnClass:
                        'bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border-cyan-500/40'
                    },
                    {
                      field: 'whatToBring' as const,
                      kind: 'what_to_bring' as const,
                      title: 'يلزم إحضاره',
                      items: masterCompat.compatibleWhatToBring,
                      colorClass: 'text-cyan-300',
                      activeClass:
                        'bg-cyan-950/70 text-cyan-300 border-cyan-500/50 font-bold',
                      btnClass:
                        'bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border-cyan-500/40'
                    },
                    {
                      field: 'notAllowed' as const,
                      kind: 'not_allowed' as const,
                      title: 'غير مسموح به',
                      items: masterCompat.compatibleNotAllowed,
                      colorClass: 'text-cyan-300',
                      activeClass: 'bg-cyan-950/70 text-cyan-300 border-cyan-500/50 font-bold',
                      btnClass:
                        'bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border-cyan-500/40'
                    },
                    {
                      field: 'knowBeforeYouGo' as const,
                      kind: 'know_before_go' as const,
                      title: 'أمور يجب معرفتها أولاً',
                      items: masterCompat.compatibleKnowBeforeGo,
                      colorClass: 'text-cyan-300',
                      activeClass:
                        'bg-cyan-950/70 text-cyan-300 border-cyan-500/50 font-bold',
                      btnClass:
                        'bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border-cyan-500/40'
                    },
                    {
                      field: 'notSuitableFor' as const,
                      kind: 'not_suitable_for' as const,
                      title: 'غير مناسب للفئات التالية',
                      items: masterCompat.compatibleNotSuitableFor,
                      colorClass: 'text-cyan-300',
                      activeClass:
                        'bg-cyan-950/70 text-cyan-300 border-cyan-500/50 font-bold',
                      btnClass:
                        'bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border-cyan-500/40'
                    }
                  ] as const
                ).map((section) => {
                  const kindMeta = getInclusionKindMeta(section.kind);
                  const selectedValues = (formData[section.field] as string[] | undefined) || [];
                  return (
                    <div
                      key={section.field}
                      className="space-y-2 pt-2 border-t border-slate-800/80"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`${section.colorClass} font-semibold text-xs`}>
                          {kindMeta.badgePrefix} {section.title} ({section.items.length} متوافق):
                        </span>
                        <span className="text-[10px] text-slate-400">
                          مختار: {selectedValues.length} · انقر للتبديل
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 pb-1">
                        <input
                          type="text"
                          placeholder={`أضف بند «${section.title}» جديد لهذه الفئة في المرجع الموحد...`}
                          value={newGuidelineInputs[section.field]}
                          onChange={(e) =>
                            setNewGuidelineInputs((prev) => ({
                              ...prev,
                              [section.field]: e.target.value
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleCreateAndSelectGuideline(
                                section.field,
                                section.kind,
                                section.title
                              );
                            }
                          }}
                          className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleCreateAndSelectGuideline(
                              section.field,
                              section.kind,
                              section.title
                            )
                          }
                          className={`px-3 py-1 border rounded text-xs font-semibold whitespace-nowrap cursor-pointer ${section.btnClass}`}
                        >
                          + إضافة للمرجع
                        </button>
                      </div>

                      {section.items.length === 0 ? (
                        <p className="text-[11px] text-slate-500 bg-slate-950/50 border border-dashed border-slate-800 rounded-lg p-3">
                          لا توجد بنود «{section.title}» مرتبطة بهذه الفئة حالياً — أضف بنداً من
                          الحقل أعلاه أو اربطها من المرجع الموحد.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {section.items.map((item) => {
                            const isSelected = selectedValues.includes(item.label);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() =>
                                  handleToggleStringArrayItem(
                                    section.field,
                                    item.label,
                                    section.title
                                  )
                                }
                                className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer inline-flex items-center gap-1 ${
                                  isSelected
                                    ? section.activeClass
                                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                                }`}
                              >
                                <span>{isSelected ? '✓' : '+'}</span>
                                <span>{item.label}</span>
                                {item.inheritance.status === 'inherited' && (
                                  <span className="text-[9px] text-cyan-300 opacity-85">(موروث)</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            )}

            <ActivityPaidAddonsEditor
              paidAddons={formData.inclusions.paidAddons || []}
              masterAddons={masterCompat.compatibleMasterAddons}
              hasCategorySelected={masterCompat.hasCategorySelected}
              selectedCategoryName={
                masterCompat.selectedCategoryRecord?.name ||
                formData.categoryPath[formData.categoryPath.length - 1]
              }
              onChangePaidAddons={(nextPaidAddons) =>
                setFormData((prev) => ({
                  ...prev,
                  inclusions: {
                    ...prev.inclusions,
                    paidAddons: nextPaidAddons
                  }
                }))
              }
              onNavigateToAddonsLibrary={onNavigateToAddonsLibrary}
              notifyDbSuccess={notifyDbSuccess}
              terms={terms}
              personProfiles={personProfiles}
            />
          </CollapsibleCreationBlock>

          {/* Safety Rules */}
          <CollapsibleCreationBlock
            title="شروط السلامة والتأمين"
            subtitle="الحد الأدنى للعمر، تعليمات السلامة، والتغطية التأمينية"
            icon={<Shield className="w-4 h-4 text-cyan-400" />}
            summary={
              formData.safetyRules.minAge > 0 ? `+${formData.safetyRules.minAge} سنة` : 'اختياري'
            }
            isOpen={openBlocks.safety}
            onToggle={() => toggleBlock('safety')}
          >
            <div className="text-xs space-y-2.5 text-slate-300">
              <div>
                <span className="text-slate-400 block mb-1">الحد الأدنى للعمر (سنوات):</span>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={formData.safetyRules.minAge || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      safetyRules: {
                        ...formData.safetyRules,
                        minAge: parseInt(e.target.value) || 0
                      }
                    })
                  }
                  className="w-28 bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 font-mono text-cyan-300 font-bold text-center"
                />
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">
                  تعليمات السلامة الإلزامية (قابلة للتعديل):
                </span>
                <textarea
                  rows={2}
                  placeholder="اكتب تعليمات السلامة..."
                  value={formData.safetyRules.safetyInstructions}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      safetyRules: {
                        ...formData.safetyRules,
                        safetyInstructions: e.target.value
                      }
                    })
                  }
                  className="w-full text-[11px] text-slate-300 bg-slate-950 p-2 rounded border border-slate-800 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">وثيقة التأمين والمسؤولية:</span>
                <textarea
                  rows={2}
                  placeholder="اكتب تفاصيل التأمين إن وجدت..."
                  value={formData.safetyRules.insuranceCoverage}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      safetyRules: { ...formData.safetyRules, insuranceCoverage: e.target.value }
                    })
                  }
                  className="w-full text-[11px] text-slate-400 bg-slate-950 p-2 rounded border border-slate-800 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">
                  المزيد (شروط وملاحظات سلامة إضافية):
                </span>
                <textarea
                  rows={2}
                  placeholder="أضف أي نصوص أو شروط سلامة إضافية..."
                  value={formData.safetyRules.additionalNotes || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      safetyRules: { ...formData.safetyRules, additionalNotes: e.target.value }
                    })
                  }
                  className="w-full text-[11px] text-slate-300 bg-slate-950 p-2 rounded border border-slate-800 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </CollapsibleCreationBlock>
        </div>

        {/* معاينة محركات البحث (Search Engine Listing) */}
        {editorMode === 'advanced' && !hiddenSections.includes('seo') && (
          <CollapsibleCreationBlock
            title="Search Engine Listing / معاينة الظهور في محركات البحث"
            subtitle={terms.seoSubtitle}
            icon={<Search className="w-4 h-4 text-cyan-400" />}
            summary={activeSlug ? `/${activeSlug}` : 'SEO'}
            isOpen={openBlocks.seo}
            onToggle={() => toggleBlock('seo')}
            headerActions={
              <button
                type="button"
                onClick={() => {
                  setOpenBlocks((prev) => ({ ...prev, seo: true }));
                  setIsSeoEditing(!isSeoEditing);
                }}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold px-2 py-1 rounded bg-slate-950 border border-slate-800 cursor-pointer"
              >
                {isSeoEditing ? 'إغلاق التعديل' : 'تعديل SEO'}
              </button>
            }
          >

            {/* Google Live Search Preview Card */}
            <div
              className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1 text-left"
              dir="ltr"
            >
              <div className="text-[11px] text-emerald-400 font-mono truncate">
                https://sanosa-tour.com/{terms.seoBasePath}/{activeSlug}
              </div>
              <div className="text-sm font-semibold text-sky-400 hover:underline cursor-pointer truncate">
                {activeSeoTitle}
              </div>
              <div className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                {activeSeoDesc}
              </div>
            </div>

            {isSeoEditing && (
              <div className="space-y-3 pt-2 border-t border-slate-800 text-xs animate-fade-in">
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-300 block font-semibold">
                    Page title / عنوان الصفحة
                  </label>
                  <input
                    type="text"
                    placeholder="عنوان الصفحة لمحركات البحث..."
                    value={customSeoTitle || formData.name}
                    onChange={(e) => setCustomSeoTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs focus:border-cyan-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-slate-300 block font-semibold">
                    {terms.seoHandleLabel}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder={terms.seoSlugPlaceholder}
                    value={activeSlug}
                    onChange={(e) => setCustomSeoHandle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-cyan-300 text-xs focus:border-cyan-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-slate-300 block font-semibold">
                    Meta description / الوصف التعريفي
                  </label>
                  <textarea
                    rows={2}
                    placeholder="وصف مختصر يظهر أسفل العنوان في بحث جوجل..."
                    value={customSeoDescription || formData.description?.slice(0, 160)}
                    onChange={(e) => setCustomSeoDescription(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 text-xs focus:border-cyan-500"
                  />
                </div>
              </div>
            )}
          </CollapsibleCreationBlock>
        )}

        {/* آخر بلوك: التكلفة التشغيلية المرتبطة */}
        <CollapsibleCreationBlock
          title="التكلفة التشغيلية المرتبطة"
          icon={<Coins className="w-4 h-4 text-amber-400" />}
          summary={
            resolvedCostProfiles.length > 0
              ? `${resolvedCostProfiles.length} ملف تكلفة`
              : 'غير مربوط'
          }
          isOpen={openBlocks.operationalCosts}
          onToggle={() => toggleBlock('operationalCosts')}
        >
          <div className="mb-3 bg-amber-950/35 border border-amber-500/30 rounded-xl px-3.5 py-2 text-[11px] text-amber-200">
            تنبيه التكاليف: ملف التكلفة التشغيلية اختياري للتسعير التقديري؛ وعند تعيين طاقم فعلي عبر «منسق الرحلات والطاقم» تُعتمد أسعار الاتفاق الفعلية تلقائياً في التسوية المالية.
          </div>
          {resolvedCostProfiles.length === 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-sm font-bold text-white">التكلفة التشغيلية المرتبطة</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                    غير مربوط بملف تكلفة
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {isNewActivity
                    ? `احفظ ${terms.definiteNoun} ثم افتح صفحة «التكلفة التشغيلية» لربط بنود التكلفة، والحساب الشامل متاح في «حساب مجمل التكاليف بعد الرحلة / النشاط».`
                    : `لا يوجد ملف تكلفة تشغيلية مربوط بـ ${terms.definiteNoun} حالياً.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {(onOpenOperationalCosts || onDirectOpenOperationalCosts) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenOperationalCosts) onOpenOperationalCosts();
                      else if (onDirectOpenOperationalCosts) onDirectOpenOperationalCosts();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {isNewActivity ? 'حفظ وربط التكلفة التشغيلية' : 'ربط ملف بالتكلفة التشغيلية'}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-sm font-bold text-white">التكلفة التشغيلية المرتبطة</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 inline-flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    <span>
                      {resolvedCostProfiles.length > 1
                        ? `مربوط بـ ${resolvedCostProfiles.length} ملفات تشغيل`
                        : 'مربوط بملف تكلفة'}
                    </span>
                  </span>
                </div>

                {(onOpenOperationalCosts || onDirectOpenOperationalCosts) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenOperationalCosts) onOpenOperationalCosts();
                      else if (onDirectOpenOperationalCosts) onDirectOpenOperationalCosts();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-200 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>فتح التكلفة التشغيلية</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {resolvedCostProfiles.map((prof) => (
                  <span
                    key={prof.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-200"
                  >
                    <Calendar className="w-3 h-3 text-amber-400 shrink-0" />
                    <span className="font-mono text-amber-200 font-semibold">
                      {formatCostProfileDateRange(prof)}
                    </span>
                    {prof.profileName && (
                      <span className="text-cyan-300 font-semibold">· {prof.profileName}</span>
                    )}
                    <span className="text-[10px] text-slate-400">({prof.items.length} بند)</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </CollapsibleCreationBlock>
      </div>

      {/* ========================================================
          2. SIDEBAR COLUMN (العمود الجانبي - 4 أعمدة)
      ======================================================== */}
      <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-4">
        {/* Extension Slot: Sidebar Top */}
        {overrides?.renderSidebarTop?.({ formData, setFormData })}

        {/* 1. الحالة (Status) */}
        <CollapsibleCreationBlock
          title={terms.statusCardTitle}
          summary={
            !formData.status
              ? 'غير محددة *'
              : storedStatuses.find((s) => s.id === formData.status)?.badgeText ||
                (formData.status === 'published'
                  ? 'نشط'
                  : formData.status === 'pending_review'
                  ? 'قيد المراجعة'
                  : 'مسودة')
          }
          isOpen={openBlocks.status}
          onToggle={() => toggleBlock('status')}
          hasError={validationErrors.some((e) => e.includes(terms.validationStatusError))}
          headerActions={
            setShowAddStatusModal ? (
              <button
                type="button"
                onClick={() => {
                  setOpenBlocks((prev) => ({ ...prev, status: true }));
                  setShowAddStatusModal(true);
                }}
                className="text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5 font-semibold cursor-pointer"
                title="إضافة حالة مخصصة جديدة لقاعدة البيانات"
              >
                <Plus className="w-3 h-3" />
                <span>حالة جديدة</span>
              </button>
            ) : undefined
          }
        >

          <div className="space-y-1.5">
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
              className="w-full bg-slate-950 border border-slate-800 text-xs rounded-lg px-3 py-2.5 text-white font-medium focus:outline-none focus:border-cyan-500"
            >
              <option value="">{terms.statusSelectPlaceholder}</option>
              {storedStatuses.length > 0 ? (
                storedStatuses.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label}
                  </option>
                ))
              ) : (
                <>
                  <option value="draft">Draft / مسودة (غير معروض للجمهور)</option>
                  <option value="published">Active (Published) / نشط (متاح للحجز المباشر)</option>
                  <option value="pending_review">
                    Pending Review / قيد المراجعة والاعتماد
                  </option>
                  <option value="paused">Paused / متوقف مؤقتاً</option>
                </>
              )}
            </select>
          </div>
        </CollapsibleCreationBlock>

        {/* 1.5. المدة (Duration) */}
        <CollapsibleCreationBlock
          title={terms.durationCardTitle}
          icon={<Clock className="w-4 h-4 text-cyan-400" />}
          summary={
            [
              formData.duration.days ? `${formData.duration.days} ي` : '',
              formData.duration.hours ? `${formData.duration.hours} س` : '',
              formData.duration.minutes ? `${formData.duration.minutes} د` : ''
            ]
              .filter(Boolean)
              .join(' · ') || 'غير محددة'
          }
          isOpen={openBlocks.duration}
          onToggle={() => toggleBlock('duration')}
        >

          <div>
            <span className="text-[11px] text-slate-400 block mb-1.5 font-medium">
              اكتب المدة بحرية كاملة:
            </span>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1 text-center">أيام</label>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={formData.duration.days || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      duration: { ...formData.duration, days: parseInt(e.target.value) || 0 }
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-center font-mono text-white text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1 text-center">ساعات</label>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={formData.duration.hours || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      duration: { ...formData.duration, hours: parseInt(e.target.value) || 0 }
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-center font-mono text-white text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1 text-center">دقائق</label>
                <input
                  type="number"
                  min={0}
                  max={59}
                  placeholder="0"
                  value={formData.duration.minutes || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      duration: { ...formData.duration, minutes: parseInt(e.target.value) || 0 }
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-center font-mono text-white text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>
        </CollapsibleCreationBlock>

        {/* 2. النشر (Publishing) */}
        <CollapsibleCreationBlock
          title="Publishing / النشر"
          subtitle={terms.publishingSubtitle}
          icon={<Share2 className="w-4 h-4 text-cyan-400" />}
          summary={`${
            [
              formData.channels?.ownerStorefront,
              formData.channels?.tourismMarketplace,
              formData.channels?.mobileApp,
              formData.channels?.b2bAgencies
            ].filter(Boolean).length +
            storedChannels.filter(
              (c) =>
                !['ownerStorefront', 'tourismMarketplace', 'mobileApp', 'b2bAgents'].includes(c.id) &&
                (Array.isArray(formData.channels?.customChannelIds)
                  ? formData.channels.customChannelIds.includes(c.id)
                  : !!c.active)
            ).length
          } قنوات`}
          isOpen={openBlocks.publishing}
          onToggle={() => toggleBlock('publishing')}
          headerActions={
            <button
              type="button"
              onClick={() => {
                setOpenBlocks((prev) => ({ ...prev, publishing: true }));
                setShowAddChannelModal(true);
              }}
              className="text-[10px] text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
            >
              + إضافة قناة
            </button>
          }
        >

          {(() => {
            const activeChannels = storedChannels.filter((chan) =>
              chan.id === 'ownerStorefront'
                ? !!formData.channels?.ownerStorefront
                : chan.id === 'tourismMarketplace'
                ? !!formData.channels?.tourismMarketplace
                : chan.id === 'mobileApp'
                ? !!formData.channels?.mobileApp
                : chan.id === 'b2bAgents'
                ? !!formData.channels?.b2bAgencies
                : Array.isArray(formData.channels?.customChannelIds)
                ? formData.channels.customChannelIds.includes(chan.id)
                : !!chan.active
            );
            const activeChannelsCount = activeChannels.length;
            const channelCountLabel =
              activeChannelsCount === 1 || activeChannelsCount > 10 ? 'قناة نشر' : 'قنوات نشر';

            return (
              <div className="text-[11px] text-slate-400 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80 leading-relaxed">
                {terms.publishingAvailabilityPrefix}{' '}
                <strong className="text-cyan-300">
                  {activeChannelsCount} {channelCountLabel}
                </strong>{' '}
                {activeChannelsCount > 0
                  ? `(${activeChannels.map((c) => c.name).join('، ')})`
                  : '(لم يتم اختيار أي قناة نشر)'}
                .
              </div>
            );
          })()}

          <div className="space-y-2.5">
            {storedChannels.map((chan) => {
              const isChanActive =
                chan.id === 'ownerStorefront'
                  ? !!formData.channels?.ownerStorefront
                  : chan.id === 'tourismMarketplace'
                  ? !!formData.channels?.tourismMarketplace
                  : chan.id === 'mobileApp'
                  ? !!formData.channels?.mobileApp
                  : chan.id === 'b2bAgents'
                  ? !!formData.channels?.b2bAgencies
                  : Array.isArray(formData.channels?.customChannelIds)
                  ? formData.channels.customChannelIds.includes(chan.id)
                  : !!chan.active;

              const toggleChan = () => {
                if (chan.id === 'ownerStorefront') {
                  setFormData({
                    ...formData,
                    channels: {
                      ...formData.channels,
                      ownerStorefront: !formData.channels?.ownerStorefront
                    }
                  });
                } else if (chan.id === 'tourismMarketplace') {
                  setFormData({
                    ...formData,
                    channels: {
                      ...formData.channels,
                      tourismMarketplace: !formData.channels?.tourismMarketplace
                    }
                  });
                } else if (chan.id === 'mobileApp') {
                  setFormData({
                    ...formData,
                    channels: {
                      ...formData.channels,
                      mobileApp: !formData.channels?.mobileApp
                    }
                  });
                } else if (chan.id === 'b2bAgents') {
                  setFormData({
                    ...formData,
                    channels: {
                      ...formData.channels,
                      b2bAgencies: !formData.channels?.b2bAgencies
                    }
                  });
                } else {
                  const nextActive = !isChanActive;
                  setStoredChannels((prev) =>
                    prev.map((c) => (c.id === chan.id ? { ...c, active: nextActive } : c))
                  );
                  const currentIds = Array.isArray(formData.channels?.customChannelIds)
                    ? formData.channels.customChannelIds
                    : storedChannels
                        .filter(
                          (c) =>
                            !['ownerStorefront', 'tourismMarketplace', 'mobileApp', 'b2bAgents'].includes(c.id) &&
                            c.active
                        )
                        .map((c) => c.id);
                  const nextIds = nextActive
                    ? Array.from(new Set([...currentIds, chan.id]))
                    : currentIds.filter((id) => id !== chan.id);
                  setFormData({
                    ...formData,
                    channels: {
                      ...formData.channels,
                      customChannelIds: nextIds
                    }
                  });
                }
                notifyDbSuccess(`✓ تم تحديث حالة قناة النشر: ${chan.name}`);
              };

              return (
                <div
                  key={chan.id}
                  onClick={toggleChan}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isChanActive
                      ? 'bg-cyan-950/30 border-cyan-500/40 shadow-sm'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isChanActive ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-900 text-slate-500'
                      }`}
                    >
                      {chan.id === 'ownerStorefront' ? (
                        <Globe className="w-4 h-4" />
                      ) : (
                        <Store className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{chan.name}</p>
                      <p className="text-[10px] text-slate-400 truncate">{chan.badge}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isChanActive}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      isChanActive ? 'bg-cyan-500' : 'bg-slate-800'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        isChanActive ? '-translate-x-4' : '-translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </CollapsibleCreationBlock>

        {/* 3. التنظيم والمالك (Product Organization) */}
        <CollapsibleCreationBlock
          title={terms.organizationCardTitle}
          icon={<Building2 className="w-4 h-4 text-cyan-400" />}
          summary={
            selectedCollections.length > 0 ? `${selectedCollections.length} مجموعة` : formData.owner?.name || 'المالك'
          }
          isOpen={openBlocks.organization}
          onToggle={() => toggleBlock('organization')}
          hasError={validationErrors.some((e) => e.includes(PROFIT_MARGIN_VALIDATION_TAG))}
          errorLabel="هامش الربح مطلوب"
        >

          <div className="space-y-1">
            <label className="text-[11px] text-slate-400 block font-medium">
              طبيعة الرحلة أو نظام الحجز
            </label>
            <select
              value={activityType}
              onChange={(e) => {
                const value = e.target.value;
                setActivityType(value);
                setFormData((prev) => ({ ...prev, tripNature: value }));
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="">-- اختر طبيعة الرحلة أو نظام الحجز --</option>
              <option value="رحلة خاصة">رحلة خاصة</option>
              <option value="رحلة جماعية">رحلة جماعية</option>
              <option value="يوم كامل">يوم كامل</option>
              <option value="نصف يوم">نصف يوم</option>
            </select>
          </div>

          {/* Vendor / Owner Info */}
          <div className="space-y-3 pt-2 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-[11px] text-slate-400 font-semibold block">
                  Vendor / المالك المسؤول
                </label>
                <span
                  className={`text-[11px] font-medium flex items-center gap-1 mt-0.5 ${
                    isAccountOwner ? 'text-cyan-400' : 'text-amber-400'
                  }`}
                >
                  {isAccountOwner ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-cyan-400" />
                      <span>صاحب الصفحة (الحساب الحالي)</span>
                    </>
                  ) : (
                    <>
                      <Building2 className="w-3.5 h-3.5 text-amber-400" />
                      <span>شخص آخر (مورد / شريك خارجي)</span>
                    </>
                  )}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isAccountOwner}
                onClick={() => {
                  const nextVal = !isAccountOwner;
                  handleToggleOwnership(nextVal);
                }}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
                  isAccountOwner
                    ? 'bg-cyan-950/60 border-cyan-500/60 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                    : 'bg-slate-900 border-slate-700/80 text-slate-400 hover:border-slate-600'
                }`}
                title={
                  isAccountOwner ? 'صاحب الصفحة: مفعّل (ON)' : 'شخص آخر: غير مفعّل (OFF)'
                }
              >
                <span className="text-[11px] font-bold font-mono">
                  {isAccountOwner ? 'ON' : 'OFF'}
                </span>
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    isAccountOwner ? 'bg-cyan-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                      isAccountOwner ? '-translate-x-4' : '-translate-x-1'
                    }`}
                  />
                </span>
              </button>
            </div>

            {!isAccountOwner && (
              <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-3 animate-fade-in text-right">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>اختيار المالك من المسجلين مسبقاً</span>
                  </span>
                </div>

                <div className="space-y-2" ref={ownerPickerRef}>
                  <label className="text-[10px] text-slate-400 block font-medium">
                    ابحث واختر من الملاك / المشتركين المسجلين مسبقاً (يُقبل فقط اسم موجود بالقائمة):
                  </label>
                  {registeredOwners.length === 0 ? (
                    <div className="p-3 rounded-lg bg-slate-900 border border-amber-500/30 text-[11px] text-amber-200 space-y-2">
                      <div>لا يوجد مالك مسجل في القائمة حالياً.</div>
                      <button
                        type="button"
                        onClick={() => {
                          if (onNavigateToAddSubscriberUser) {
                            onNavigateToAddSubscriberUser();
                          } else {
                            setShowAddOwnerBlock(true);
                          }
                        }}
                        className="w-full py-2 px-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>إضافة مالك (فتح صفحة إضافة مستخدم - مشتركين)</span>
                      </button>
                    </div>
                  ) : (
                    (() => {
                      const q = ownerSearchQuery.trim().toLowerCase();
                      const currentSelectedValid = registeredOwners.find(
                        (o) =>
                          o.id === formData.owner?.id ||
                          o.name.trim() === (formData.owner?.name || '').trim()
                      );
                      const isShowingCurrentExact =
                        Boolean(currentSelectedValid) &&
                        q === (currentSelectedValid?.name || '').trim().toLowerCase();
                      const filteredOwners =
                        !q || (ownerDropdownOpen && isShowingCurrentExact)
                          ? registeredOwners
                          : registeredOwners.filter(
                              (o) =>
                                o.name.toLowerCase().includes(q) ||
                                (o.companyName || '').toLowerCase().includes(q) ||
                                (o.phone || '').toLowerCase().includes(q)
                            );

                      return (
                        <div className="relative space-y-1.5">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-2.5 pointer-events-none" />
                            <input
                              type="text"
                              value={ownerSearchQuery}
                              onFocus={() => {
                                setOwnerDropdownOpen(true);
                                setOwnerSearchError(null);
                              }}
                              onChange={(e) => {
                                setOwnerSearchQuery(e.target.value);
                                setOwnerDropdownOpen(true);
                                setOwnerSearchError(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  commitStrictOwnerSearch();
                                } else if (e.key === 'Escape') {
                                  setOwnerSearchQuery(
                                    currentSelectedValid ? currentSelectedValid.name : ''
                                  );
                                  setOwnerDropdownOpen(false);
                                }
                              }}
                              onBlur={() => {
                                setTimeout(() => {
                                  if (
                                    ownerPickerRef.current &&
                                    !ownerPickerRef.current.contains(document.activeElement)
                                  ) {
                                    commitStrictOwnerSearch();
                                  }
                                }, 140);
                              }}
                              placeholder="اكتب للبحث عن اسم المالك أو الشركة..."
                              className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-lg pr-8 pl-8 py-2 text-xs text-white font-medium outline-none"
                            />
                            <button
                              type="button"
                              aria-label="Toggle owners list"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => setOwnerDropdownOpen((v) => !v)}
                              className="absolute left-2 top-2 text-slate-400 hover:text-white cursor-pointer"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                          </div>

                          {ownerSearchError && (
                            <div className="text-[11px] text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-lg px-2.5 py-1.5">
                              {ownerSearchError}
                            </div>
                          )}

                          {ownerDropdownOpen && (
                            <div className="w-full max-h-56 overflow-y-auto bg-slate-900 border border-slate-700 rounded-xl shadow-xl divide-y divide-slate-800/80 z-20">
                              {filteredOwners.length === 0 ? (
                                <div className="p-3 space-y-2 text-[11px] text-amber-200">
                                  <div>لا يوجد مالك بهذا الاسم في القائمة المسجلة.</div>
                                  <button
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => {
                                      setOwnerDropdownOpen(false);
                                      if (onNavigateToAddSubscriberUser) {
                                        onNavigateToAddSubscriberUser();
                                      } else {
                                        setShowAddOwnerBlock(true);
                                      }
                                    }}
                                    className="w-full py-1.5 px-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                  >
                                    <UserPlus className="w-3.5 h-3.5" />
                                    <span>إضافة مالك جديد (صفحة إضافة مستخدم - مشتركين)</span>
                                  </button>
                                </div>
                              ) : (
                                filteredOwners.map((o) => {
                                  const sup = registeredSuppliers.find(
                                    (s) => s.id === o.id || s.linkedPlatformUserId === o.id
                                  );
                                  const isSubscribedOwner = sup?.platformStatus === 'subscribed';
                                  const isSelectedOwner =
                                    currentSelectedValid?.id === o.id &&
                                    currentSelectedValid?.name === o.name;
                                  return (
                                    <button
                                      key={`${o.id}-${o.name}`}
                                      type="button"
                                      onMouseDown={(e) => e.preventDefault()}
                                      onClick={() => selectRegisteredOwnerStrict(o)}
                                      className={`w-full text-right px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                        isSelectedOwner
                                          ? 'bg-cyan-950/70 text-cyan-200'
                                          : 'hover:bg-slate-800/80 text-white'
                                      }`}
                                    >
                                      <div className="min-w-0">
                                        <div className="font-bold truncate">{o.name}</div>
                                        <div className="text-[10px] text-slate-400 truncate">
                                          {o.companyName}
                                          {o.phone ? ` · ${o.phone}` : ''}
                                        </div>
                                      </div>
                                      <span
                                        className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                                          isSubscribedOwner
                                            ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/30'
                                            : 'bg-amber-950/70 text-amber-300 border border-amber-500/30'
                                        }`}
                                      >
                                        {isSubscribedOwner ? '✓ مشترك' : 'غير مشترك'}
                                      </span>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()
                  )}
                </div>

                {formData.owner && formData.owner.name && (() => {
                  const activeSupplier = registeredSuppliers.find(
                    (s) =>
                      s.id === formData.supplierCustody?.supplierId ||
                      s.id === formData.owner?.id ||
                      s.linkedPlatformUserId === formData.owner?.id ||
                      (s.name === formData.owner?.name &&
                        s.companyName === formData.owner?.companyName)
                  );
                  const activeSupplierId =
                    activeSupplier?.id || formData.supplierCustody?.supplierId || formData.owner.id;
                  const isSubscribed =
                    activeSupplier?.platformStatus === 'subscribed' ||
                    formData.supplierCustody?.supplierStatus === 'subscribed';
                  const matchingJournals = supplierJournals.filter(
                    (j) =>
                      j.supplierId === activeSupplierId ||
                      (j.supplierName === formData.owner.name &&
                        j.supplierCompany === formData.owner.companyName)
                  );
                  const visibleJournals = showAllSupplierJournals
                    ? matchingJournals
                    : matchingJournals.slice(0, 2);

                  return (
                    <>
                      <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white">{formData.owner.name}</span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                              isSubscribed
                                ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                                : 'bg-amber-950/70 border-amber-500/40 text-amber-300'
                            }`}
                          >
                            {isSubscribed ? 'مورد مشترك بالمنصة' : 'بانتظار اشتراك المورد'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{formData.owner.companyName}</span>
                        </div>
                        {formData.owner.phone && (
                          <div className="text-[11px] text-cyan-400 font-mono flex items-center gap-1.5 dir-ltr justify-end">
                            <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            <span>{formData.owner.phone}</span>
                          </div>
                        )}
                      </div>

                      {/* Mandatory Direct Profit Margin for External Owner */}
                      <DirectProfitMarginPanel
                        formData={formData}
                        setFormData={setFormData}
                        entityDefiniteNoun={terms.definiteNoun}
                        creatorUserId={currentUser?.id || 'user-ahmed'}
                        creatorDisplayName={currentUser?.name || 'صاحب الصفحة'}
                        hasValidationError={validationErrors.some((e) =>
                          e.includes(PROFIT_MARGIN_VALIDATION_TAG)
                        )}
                        validationMessage={validationErrors.find((e) =>
                          e.includes(PROFIT_MARGIN_VALIDATION_TAG)
                        )}
                        variant="full"
                        onAppliedCalculatedPrice={notifyDbSuccess}
                      />

                      {/* Custody & Journal Policy Banner */}
                      <div
                        className={`p-2.5 rounded-lg border text-[11px] leading-relaxed space-y-1 ${
                          isSubscribed
                            ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
                            : 'bg-amber-950/30 border-amber-500/30 text-amber-200'
                        }`}
                      >
                        <div className="font-bold flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {isSubscribed
                              ? 'ترحيل مباشر ليوميات المورد وصفحته الشخصية'
                              : 'حفظ الأسعار في يوميات المورد المختار لحين اشتراكه'}
                          </span>
                        </div>
                        <p className="text-[10px] opacity-90">
                          {isSubscribed
                            ? 'هذا المورد مشترك بالمنصة ولديه صفحة شخصية؛ أي أسعار تدخلها تُحفظ في يومياته وتخضع لإدارته الكاملة (تعديل وحذف).'
                            : 'المالك المختار يمثل مورداً خارجياً غير مشترك بعد؛ عند الحفظ تُسجّل الأسعار في يوميات هذا المورد ويظل العنصر متاحاً تحت إدارتك لحين دخوله المنصة.'}
                        </p>
                      </div>

                      {/* Selected Supplier Pricing Journal */}
                      <div className="p-2.5 bg-slate-900/80 border border-slate-800 rounded-lg space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                            <DollarSign className="w-3.5 h-3.5 text-cyan-400" />
                            <span>يوميات أسعار المورد ({matchingJournals.length})</span>
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            المصري: {formData.pricing?.egyptianB2C?.adultEGP || 0} ج.م · الأجنبي: €
                            {formData.pricing?.foreignerB2C?.adultEUR || 0}
                          </span>
                        </div>

                        {matchingJournals.length === 0 ? (
                          <div className="text-[10px] text-slate-400 bg-slate-950/80 border border-slate-800/80 rounded-md px-2.5 py-2">
                            سيتم تسجيل أول قيد تسعير في يوميات «{formData.owner.name}» تلقائياً فور حفظ هذا {terms.noun}.
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {visibleJournals.map((entry) => (
                              <div
                                key={entry.id}
                                className="bg-slate-950 border border-slate-800/90 rounded-md px-2.5 py-1.5 text-[10px] space-y-0.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-slate-200 truncate">
                                    {entry.entityType === 'trip' ? 'رحلة: ' : 'نشاط: '}
                                    {entry.entityName}
                                  </span>
                                  <span
                                    className={
                                      entry.status === 'transferred_to_supplier'
                                        ? 'text-emerald-400 shrink-0'
                                        : 'text-amber-400 shrink-0'
                                    }
                                  >
                                    {entry.status === 'transferred_to_supplier'
                                      ? 'مُرحّل لصفحته'
                                      : 'محفوظ لحين الاشتراك'}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-slate-400 font-mono">
                                  <span>
                                    EGP {entry.pricingSnapshot?.egyptianB2C?.adultEGP || 0} · EUR €
                                    {entry.pricingSnapshot?.foreignerB2C?.adultEUR || 0} · B2B{' '}
                                    {entry.pricingSnapshot?.egyptianB2B?.adultEGP || 0}/€
                                    {entry.pricingSnapshot?.foreignerB2B?.adultEUR || 0}
                                    {entry.creatorProfitMarginSnapshot
                                      ? ` · هامش الربح: ${formatExternalProfitMarginLabel(entry.creatorProfitMarginSnapshot)}`
                                      : ''}
                                  </span>
                                  <span>{entry.recordedAt.split('T')[0]}</span>
                                </div>
                              </div>
                            ))}
                            {matchingJournals.length > 2 && (
                              <button
                                type="button"
                                onClick={() => setShowAllSupplierJournals((v) => !v)}
                                className="text-[10px] text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
                              >
                                {showAllSupplierJournals
                                  ? 'إظهار آخر قيدين فقط'
                                  : `عرض كل قيود اليوميات (${matchingJournals.length})`}
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Subscribe Supplier & Claim Migration Action */}
                      {!isSubscribed && onSubscribeSupplierToPlatform && (
                        <div className="pt-1 space-y-2">
                          {!confirmSubscribeSupplier ? (
                            <button
                              type="button"
                              onClick={() => setConfirmSubscribeSupplier(true)}
                              className="w-full py-1.5 px-2.5 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/40 text-[11px] rounded-lg transition font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>اشتراك المورد بالمنصة ونقل أنشطته لصفحته</span>
                            </button>
                          ) : (
                            <div className="p-2.5 bg-slate-900 border border-emerald-500/40 rounded-lg space-y-2 text-[11px]">
                              <p className="text-slate-200 leading-relaxed">
                                عند تفعيل حساب «{formData.owner.name}» على المنصة، سيتم تحميل جميع الأنشطة والرحلات المسجلة باسمه إلى صفحته الشخصية مع كامل صلاحيات التعديل والحذف.
                              </p>
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setConfirmSubscribeSupplier(false)}
                                  className="px-2.5 py-1 bg-slate-800 text-slate-300 rounded-md text-[10px]"
                                >
                                  إلغاء
                                </button>
                                <button
                                  type="button"
                                  disabled={isSubscribingSupplier}
                                  onClick={async () => {
                                    setIsSubscribingSupplier(true);
                                    try {
                                      const res =
                                        await onSubscribeSupplierToPlatform(activeSupplierId);
                                      if (res) {
                                        setFormData((prev) => ({
                                          ...prev,
                                          owner: {
                                            id: res.user.id,
                                            name: res.user.name,
                                            companyName: res.user.companyName,
                                            phone: res.user.phone,
                                            tier: res.user.tier
                                          },
                                          supplierCustody: {
                                            isExternalSupplier: true,
                                            supplierId: res.supplier.id,
                                            supplierStatus: 'subscribed',
                                            addedByUserId:
                                              prev.supplierCustody?.addedByUserId ||
                                              currentUser?.id ||
                                              'user-ahmed',
                                            addedByUserName:
                                              prev.supplierCustody?.addedByUserName ||
                                              currentUser?.name ||
                                              '',
                                            addedByCompanyName:
                                              prev.supplierCustody?.addedByCompanyName ||
                                              currentUser?.companyName,
                                            claimedUserId: res.user.id,
                                            claimedAt: new Date().toISOString(),
                                            creatorProfitMargin:
                                              prev.supplierCustody?.creatorProfitMargin
                                          }
                                        }));
                                        setSubscribedResultNotice({
                                          user: res.user,
                                          migratedActivitiesCount: res.migratedActivitiesCount,
                                          migratedTripsCount: res.migratedTripsCount
                                        });
                                        setConfirmSubscribeSupplier(false);
                                        notifyDbSuccess(
                                          `✓ اشترك المورد "${res.user.name}" وتم ترحيل ${res.migratedActivitiesCount} نشاط و ${res.migratedTripsCount} رحلة لصفحته الشخصية`
                                        );
                                      }
                                    } finally {
                                      setIsSubscribingSupplier(false);
                                    }
                                  }}
                                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold rounded-md text-[10px] cursor-pointer"
                                >
                                  {isSubscribingSupplier ? 'جاري التفعيل والترحيل...' : 'تأكيد التفعيل والترحيل'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {subscribedResultNotice && (
                        <div className="p-2.5 bg-emerald-950/70 border border-emerald-500/50 rounded-lg text-[11px] text-emerald-100 space-y-2">
                          <div className="font-bold text-emerald-300">
                            ✓ تم تفعيل صفحة المورد «{subscribedResultNotice.user.name}»
                          </div>
                          <div className="text-[10px] text-emerald-200/90">
                            تم تحميل {subscribedResultNotice.migratedActivitiesCount} نشاط و{' '}
                            {subscribedResultNotice.migratedTripsCount} رحلة لصفحته الشخصية مع صلاحية التعديل والحذف.
                          </div>
                          {onSwitchToSubscribedUser && (
                            <button
                              type="button"
                              onClick={() => onSwitchToSubscribedUser(subscribedResultNotice.user)}
                              className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-md text-[10px] cursor-pointer"
                            >
                              الانتقال إلى صفحة المورد الشخصية الآن
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  );
                })()}

                <div className="pt-1 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => {
                      if (onNavigateToAddSubscriberUser) {
                        onNavigateToAddSubscriberUser();
                      } else {
                        setShowAddOwnerBlock(!showAddOwnerBlock);
                      }
                    }}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-dashed border-cyan-500/40 hover:border-cyan-400 text-[11px] rounded-lg transition font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>
                      {onNavigateToAddSubscriberUser
                        ? '+ إضافة مالك جديد (صفحة إضافة مستخدم - مشتركين)'
                        : showAddOwnerBlock
                          ? 'إخفاء نموذج الإضافة'
                          : terms.ownerAddButtonLabel}
                    </span>
                  </button>
                </div>

                {showAddOwnerBlock && (
                  <div className="p-3 bg-slate-900 rounded-lg border border-cyan-500/30 space-y-2.5 text-xs">
                    <span className="text-[11px] font-bold text-cyan-300 block mb-1">
                      بيانات المالك / المورد الجديد (يُحفظ لحين دخوله النظام):
                    </span>

                    <div>
                      <label className="text-[10px] text-slate-300 block mb-1 font-semibold">
                        اسم المالك الكامل *
                      </label>
                      <input
                        type="text"
                        value={newOwnerNameInput}
                        onChange={(e) => setNewOwnerNameInput(e.target.value)}
                        placeholder="مثال: كابتن محمود عبد الرحيم"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-cyan-500 placeholder-slate-500"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-300 block mb-1 font-semibold">
                        اسم الشركة / المنشأة *
                      </label>
                      <input
                        type="text"
                        value={newOwnerCompanyInput}
                        onChange={(e) => setNewOwnerCompanyInput(e.target.value)}
                        placeholder="مثال: شركة مارينا هيروز لليخوت"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-cyan-500 placeholder-slate-500"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-300 block mb-1 font-semibold">
                        رقم الهاتف / الواتساب
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={newOwnerPhoneInput}
                        onChange={(e) => setNewOwnerPhoneInput(e.target.value)}
                        placeholder="+201xxxxxxxxx"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500 placeholder-slate-500 text-right"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-300 block mb-1 font-semibold">
                        باقة الاشتراك / التصنيف
                      </label>
                      <select
                        value={newOwnerTierInput}
                        onChange={(e) => setNewOwnerTierInput(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-cyan-500 font-medium"
                      >
                        <option value="شخصي">شخصي (الافتراضية)</option>
                        <option value="باقة الشركاء المعتمدين">باقة الشركاء المعتمدين</option>
                        <option value="باقة المحترفين الفضية">باقة المحترفين الفضية</option>
                        <option value="باقة المحترفين الذهبية">باقة المحترفين الذهبية</option>
                        <option value="باقة كبار الشركاء VIP">باقة كبار الشركاء VIP</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setShowAddOwnerBlock(false)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs rounded-lg transition"
                      >
                        إلغاء
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleAddNewOwner()}
                        disabled={!newOwnerNameInput.trim() || !newOwnerCompanyInput.trim()}
                        className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg shadow-sm transition"
                      >
                        {terms.ownerAssignSaveLabel}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Collections / الباقات والمجموعات */}
          {!hiddenSections.includes('collections') && (
            <div
              className="space-y-2 pt-2 border-t border-slate-800/80 relative"
              ref={collectionsContainerRef}
            >
              <div className="flex items-center justify-between">
                <label className="text-[11px] text-slate-400 font-semibold block">
                  Collections / الباقات والمجموعات
                </label>
                <span className="text-[10px] text-cyan-400 font-mono">
                  {selectedCollections.length} محددة
                </span>
              </div>

              <input
                type="text"
                placeholder={
                  selectedCollections.length === 0
                    ? 'ابحث بالاسم أو اختر مجموعة من القائمة...'
                    : 'ابحث لاختيار مجموعة أخرى...'
                }
                value={collectionSearchInput}
                onChange={(e) => {
                  setCollectionSearchInput(e.target.value);
                  setIsCollectionsDropdownOpen(true);
                }}
                onFocus={() => setIsCollectionsDropdownOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (collectionSearchInput.trim()) {
                      handleAddNewCustomCollection(collectionSearchInput.trim());
                      setCollectionSearchInput('');
                    }
                  }
                }}
                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 transition-colors focus:outline-none"
              />

              {selectedCollections.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {selectedCollections.map((colName) => (
                    <span
                      key={colName}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-cyan-950/80 border border-cyan-800/60 text-cyan-300 text-[11px] font-medium animate-fade-in shadow-sm"
                    >
                      <span>{colName}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCollection(colName)}
                        className="hover:text-white p-0.5 rounded hover:bg-cyan-900/60 transition cursor-pointer"
                        title={terms.collectionsRemoveTooltip}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {isCollectionsDropdownOpen && (
                <div className="absolute z-40 right-0 left-0 top-full mt-1 bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden max-h-56 overflow-y-auto animate-fade-in text-right">
                  <div className="p-2 border-b border-slate-800 flex items-center justify-between text-[10px] text-slate-400 bg-slate-950 sticky top-0 z-10">
                    <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                      <Layers className="w-3 h-3 text-cyan-400" />
                      <span>
                        مجموعات {targetOwnerName} فقط ({availableCollections.length}):
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsCollectionsDropdownOpen(false)}
                      className="text-slate-400 hover:text-white text-xs px-1 cursor-pointer"
                    >
                      إغلاق ✕
                    </button>
                  </div>

                  <div className="p-1 space-y-0.5">
                    {availableCollections.length === 0 && !collectionSearchInput.trim() && (
                      <div className="p-3 text-center text-[11px] text-slate-400 leading-relaxed">
                        {terms.collectionsOwnerEmptyMessage}
                      </div>
                    )}

                    {filteredAvailableCollections.map((col) => {
                      const isSelected = selectedCollections.includes(col.name);
                      return (
                        <div
                          key={col.id}
                          onClick={() => {
                            handleToggleSelectCollection(col.name);
                          }}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer transition text-xs ${
                            isSelected
                              ? 'bg-cyan-950/70 text-cyan-300 font-bold border border-cyan-800/50'
                              : 'hover:bg-slate-800 text-slate-300 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'bg-cyan-600 border-cyan-500 text-white'
                                  : 'border-slate-700 bg-slate-950'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                            <span className="truncate">{col.name}</span>
                          </div>
                          {col.category && (
                            <span className="text-[9px] text-slate-400 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800 shrink-0 mr-1.5">
                              {col.category}
                            </span>
                          )}
                        </div>
                      );
                    })}

                    {filteredAvailableCollections.length === 0 &&
                      collectionSearchInput.trim() && (
                        <div
                          onClick={() => {
                            handleAddNewCustomCollection(collectionSearchInput.trim());
                            setCollectionSearchInput('');
                          }}
                          className="p-2.5 rounded-lg bg-cyan-950/40 border border-cyan-800/50 text-cyan-300 hover:bg-cyan-900/60 cursor-pointer text-xs flex items-center gap-2"
                        >
                          <Plus className="w-4 h-4 shrink-0 text-cyan-400" />
                          <span>
                            {terms.collectionsAddChipPrefix}{' '}
                            <strong>"{collectionSearchInput.trim()}"</strong>
                          </span>
                        </div>
                      )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tags */}
          <div className="space-y-1">
            <label className="text-[11px] text-slate-400 block font-medium">
              Tags / الوسوم والكلمات الدلالية
            </label>
            <input
              type="text"
              placeholder="بحر، يخوت، غوص، VIP..."
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:border-cyan-500"
            />
          </div>
        </CollapsibleCreationBlock>

        {/* 4. قالب العرض (Theme Template) */}
        {editorMode === 'advanced' && !hiddenSections.includes('themeTemplate') && (
          <CollapsibleCreationBlock
            title="Theme Template / قالب العرض"
            summary={themeTemplate || 'افتراضي'}
            isOpen={openBlocks.themeTemplate}
            onToggle={() => toggleBlock('themeTemplate')}
          >
            <div className="space-y-1.5">
              <select
                value={themeTemplate}
                onChange={(e) => setThemeTemplate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="">-- اختر قالب العرض (اختياري) --</option>
                <option value="default_product">{terms.themeDefaultOptionLabel}</option>
                <option value="marine_vip">Marine & Yacht VIP Template (قالب الرحلات البحرية)</option>
                <option value="desert_safari">
                  Desert & Safari Template (قالب رحلات السفاري)
                </option>
              </select>
            </div>

            <p className="text-[10px] text-slate-500 leading-normal">{terms.themeHelperText}</p>
          </CollapsibleCreationBlock>
        )}
      </div>

      {/* Modal: Add New Variant */}
      {showAddVariantModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddVariantModal(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
        >
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-cyan-400" />
                <span>{terms.variantsNewModalTitle}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddVariantModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="text-[11px] text-slate-300 block mb-1 font-semibold">
                  اسم الباقة أو الخيار:
                </label>
                <input
                  type="text"
                  placeholder="مثال: باقة كبار الشخصيات، رحلة خاصة بعد الظهر..."
                  value={newVarName}
                  onChange={(e) => setNewVarName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-300 block mb-1 font-semibold">
                    السعر للمصري (EGP):
                  </label>
                  <input
                    type="number"
                    value={newVarPriceEGP}
                    onChange={(e) => setNewVarPriceEGP(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-300 block mb-1 font-semibold">
                    السعر للأجنبي (USD):
                  </label>
                  <input
                    type="number"
                    value={newVarPriceUSD}
                    onChange={(e) => setNewVarPriceUSD(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white font-mono"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowAddVariantModal(false)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 text-xs rounded-lg"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleAddVariant}
                className="px-3.5 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-lg"
              >
                إضافة الخيار
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
