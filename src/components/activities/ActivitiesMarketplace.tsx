import React, { useState, useMemo, useEffect } from 'react';
import { Activity, CentralCategoryType } from '../../types/activity';
import type { TripRecord } from '../../types/trip';
import { 
  Store, Heart, GitCompare, Search, Filter, MapPin, Clock, Users, 
  DollarSign, Shield, Building2, User, Check, ArrowUpDown, 
  Sparkles, ExternalLink, SlidersHorizontal, CheckCircle2, ChevronDown,
  TrendingUp, RotateCcw, Ship, Compass
} from 'lucide-react';

import { NavigationItemKey } from '../layout/Sidebar';
import { AppUser } from '../../types/auth';
import { EquipmentItem, EquipmentTypeDefinition } from '../../types/equipment';
import { ActivityCardMediaGallery, ActivityCardAllProperties } from './ActivityCardSections';
import { PlatformPricingSettings, computeCustomerFinalPrice } from '../pricing/PricingToolManager';
import { activityBelongsToOwner } from '../../db/localActivitiesDb';
import { isActivityEligibleForPlatformPartnerResale } from '../../utils/customerEligibility';
import {
  applySubscriberProfitToExperience,
  computeSubscriberResalePreview,
  makeResaleEntryId,
  resolveResaleEntryChannels,
  resolveSubscriberBaseCost,
  type SubscriberActivityProfitEntry,
  type UpsertSubscriberResaleInput
} from '../../hooks/useSubscriberResaleStore';
import { SubscriberProfitModal } from '../shared/SubscriberProfitModal';

type MarketplaceItem = (Activity | TripRecord) & { _kind: 'activity' | 'trip' };

interface ActivitiesMarketplaceProps {
  activities: Activity[];
  trips?: TripRecord[];
  currentUser?: AppUser;
  favoriteIds: string[];
  onToggleFavorite: (activityId: string) => void;
  compareIds: string[];
  onToggleCompare: (activity: Activity) => void;
  onClearCompare: () => void;
  onSelectActivity: (activity: Activity) => void;
  onEditActivity?: (activity: Activity) => void;
  onNavigate?: (key: NavigationItemKey) => void;
  equipments?: EquipmentItem[];
  equipmentTypes?: EquipmentTypeDefinition[];
  platformPricingSettings?: PlatformPricingSettings;
  resaleMarkupsByKey?: Record<string, SubscriberActivityProfitEntry>;
  onUpsertResaleMarkup?: (input: UpsertSubscriberResaleInput) => void;
  onRemoveResaleMarkup?: (activityId: string, activityName?: string) => void;
  defaultExcludeOwnActivities?: boolean;
  pickerModeNonce?: number;
}

export const ActivitiesMarketplace: React.FC<ActivitiesMarketplaceProps> = ({
  activities,
  trips = [],
  currentUser,
  favoriteIds,
  onToggleFavorite,
  compareIds,
  onToggleCompare,
  onClearCompare,
  onSelectActivity,
  onEditActivity,
  onNavigate,
  equipments = [],
  equipmentTypes = [],
  platformPricingSettings,
  resaleMarkupsByKey = {},
  onUpsertResaleMarkup,
  onRemoveResaleMarkup,
  defaultExcludeOwnActivities = false,
  pickerModeNonce = 0
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKind, setSelectedKind] = useState<'all' | 'activity' | 'trip'>('all');
  const [selectedOwner, setSelectedOwner] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState<boolean>(false);
  const [onlyResaleSelected, setOnlyResaleSelected] = useState<boolean>(false);
  const [onlyB2bEligible, setOnlyB2bEligible] = useState<boolean>(false);
  const [excludeOwnActivities, setExcludeOwnActivities] = useState<boolean>(
    defaultExcludeOwnActivities
  );
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc' | 'cost_asc' | 'duration'>('recommended');
  const [expandedCardIds, setExpandedCardIds] = useState<Record<string, boolean>>({});
  const [profitModalTarget, setProfitModalTarget] = useState<{
    item: Activity | TripRecord;
    kind: 'activity' | 'trip';
  } | null>(null);

  useEffect(() => {
    setExcludeOwnActivities(defaultExcludeOwnActivities);
    if (defaultExcludeOwnActivities) {
      setSelectedOwner('all');
    }
  }, [defaultExcludeOwnActivities, pickerModeNonce]);

  const toggleExpandCard = (id: string) => {
    setExpandedCardIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const marketplaceItems = useMemo<MarketplaceItem[]>(() => {
    const seen = new Set<string>();
    const list: MarketplaceItem[] = [];
    const canViewInMarketplace = (item: Activity | TripRecord) => {
      const isOwn = currentUser ? activityBelongsToOwner(item, currentUser) : false;
      if (excludeOwnActivities && isOwn) {
        return false;
      }
      if (isOwn) {
        return true;
      }
      // Partner items from OTHER subscribers appear strictly according to publishing status & channels
      return isActivityEligibleForPlatformPartnerResale(item);
    };

    activities.forEach((a) => {
      if (!seen.has(`activity::${a.id}`) && canViewInMarketplace(a)) {
        seen.add(`activity::${a.id}`);
        list.push({ ...a, _kind: 'activity' });
      }
    });
    trips.forEach((t) => {
      if (!seen.has(`trip::${t.id}`) && canViewInMarketplace(t)) {
        seen.add(`trip::${t.id}`);
        list.push({ ...t, _kind: 'trip' });
      }
    });
    return list;
  }, [activities, trips, currentUser, excludeOwnActivities]);

  // Extract unique owners from all eligible marketplace items
  const uniqueOwners = useMemo(() => {
    const map = new Map<string, { id: string; name: string; companyName: string; tier: string }>();
    marketplaceItems.forEach((act) => {
      if (act.owner?.name && !map.has(act.owner.name)) {
        map.set(act.owner.name, {
          id: act.owner.id || act.owner.name,
          name: act.owner.name,
          companyName: act.owner.companyName || 'منشأة سياحية معتمدة',
          tier: act.owner.tier || 'باقة الشركاء'
        });
      }
    });
    return Array.from(map.values());
  }, [marketplaceItems]);

  // Extract unique cities
  const uniqueCities = useMemo(() => {
    const set = new Set<string>();
    marketplaceItems.forEach((act) => {
      if (act.location.city) set.add(act.location.city);
    });
    return Array.from(set);
  }, [marketplaceItems]);

  const myResaleCount = useMemo(() => {
    if (!currentUser) return 0;
    return marketplaceItems.filter(
      (act) => resaleMarkupsByKey[makeResaleEntryId(currentUser.id, act.id)]?.enabled
    ).length;
  }, [marketplaceItems, currentUser, resaleMarkupsByKey]);

  // Filtered & Sorted activities & trips
  const filteredActivities = useMemo(() => {
    return marketplaceItems.filter((act) => {
      if (selectedKind !== 'all' && act._kind !== selectedKind) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = act.name.toLowerCase().includes(q);
        const matchesOwner = act.owner?.name?.toLowerCase().includes(q) || false;
        const matchesCompany = act.owner?.companyName?.toLowerCase().includes(q) || false;
        const matchesCity = act.location.city?.toLowerCase().includes(q) || false;
        const matchesSite = act.location.primarySite?.toLowerCase().includes(q) || false;
        if (!matchesName && !matchesOwner && !matchesCompany && !matchesCity && !matchesSite) {
          return false;
        }
      }

      // Owner filter
      if (selectedOwner !== 'all') {
        if (act.owner?.name !== selectedOwner) return false;
      }

      // Category filter
      if (selectedCategory !== 'all') {
        if (act.primaryCategory !== selectedCategory) return false;
      }

      // City filter
      if (selectedCity !== 'all') {
        if (act.location.city !== selectedCity) return false;
      }

      // Favorites only filter
      if (showFavoritesOnly) {
        if (!favoriteIds.includes(act.id)) return false;
      }

      // Only items selected with subscriber's profit
      if (onlyResaleSelected) {
        const hasResale =
          currentUser && resaleMarkupsByKey[makeResaleEntryId(currentUser.id, act.id)]?.enabled;
        if (!hasResale) return false;
      }

      // Only items with dedicated B2B wholesale rates
      if (onlyB2bEligible) {
        const cost = resolveSubscriberBaseCost(act);
        if (!cost.usesB2BRateEGP && !cost.usesB2BRateEUR) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price_asc' || sortBy === 'price_desc') {
        const priceA =
          a.pricing.egyptianB2C.adultEGP > 0
            ? a.pricing.egyptianB2C.adultEGP
            : a.pricing.egyptianB2C.privateTotalEGP || 0;
        const priceB =
          b.pricing.egyptianB2C.adultEGP > 0
            ? b.pricing.egyptianB2C.adultEGP
            : b.pricing.egyptianB2C.privateTotalEGP || 0;
        return sortBy === 'price_asc' ? priceA - priceB : priceB - priceA;
      }
      if (sortBy === 'cost_asc') {
        const costA = resolveSubscriberBaseCost(a);
        const costB = resolveSubscriberBaseCost(b);
        const valA = costA.adultEGP > 0 ? costA.adultEGP : costA.privateTotalEGP;
        const valB = costB.adultEGP > 0 ? costB.adultEGP : costB.privateTotalEGP;
        return valA - valB;
      }
      if (sortBy === 'duration') {
        const durA = (a.duration.hours * 60) + a.duration.minutes;
        const durB = (b.duration.hours * 60) + b.duration.minutes;
        return durB - durA;
      }
      return 0; // recommended default
    });
  }, [
    marketplaceItems,
    selectedKind,
    searchQuery,
    selectedOwner,
    selectedCategory,
    selectedCity,
    showFavoritesOnly,
    onlyResaleSelected,
    onlyB2bEligible,
    favoriteIds,
    sortBy,
    currentUser,
    resaleMarkupsByKey
  ]);

  const getCategoryLabel = (cat: CentralCategoryType) => {
    switch (cat) {
      case 'yacht':
        return 'يخوت بحرية فاخرة';
      case 'safari':
        return 'سفاري وصحراء';
      case 'diving':
        return 'غوص وسكوبا';
      case 'horse_riding':
        return 'خيول البحر الأحمر';
      case 'marine_trip':
        return 'رحلات بحرية';
      default:
        return 'نشاط سياحي';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in font-tajawal text-slate-100 pb-20">
      {/* 1. Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-cyan-600/20 text-cyan-400 border border-cyan-500/30">
                <Store className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-white tracking-tight">
                متجر الأنشطة والرحلات (Marketplace)
              </h2>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              استكشف جميع الأنشطة والرحلات البحرية والبرية المعروضة من كافة أصحاب الأنشطة والشركاء المعتمدين بالمنصة، وحدّد أي نشاط أو رحلة لإضافة هامش ربحك وتخصيص صوره وبياناته وقنوات عرضه.
            </p>
          </div>

          {/* Quick Metrics & Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Favorites Toggle Button */}
            <button
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                showFavoritesOnly
                  ? 'bg-rose-500 text-white border-rose-400 shadow-lg shadow-rose-950/40'
                  : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${showFavoritesOnly ? 'fill-current text-white' : 'text-rose-400'}`} />
              <span>المفضلة</span>
              <span className="px-1.5 py-0.2 rounded-full bg-slate-900/80 text-[10px] font-mono">
                {favoriteIds.length}
              </span>
            </button>

            {/* Comparison Quick Button */}
            <button
              onClick={() => onNavigate?.('compare_activities')}
              disabled={compareIds.length === 0}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                compareIds.length > 0
                  ? 'bg-cyan-600 text-white border-cyan-400 shadow-lg shadow-cyan-950/40 hover:bg-cyan-500'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}
            >
              <GitCompare className="w-4 h-4 text-cyan-300" />
              <span>مقارنة الأنشطة</span>
              <span className="px-1.5 py-0.2 rounded-full bg-slate-900/80 text-[10px] font-mono">
                {compareIds.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Filters & Search Control Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          {/* Search Input */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم، المالك، الشركة، أو المدينة..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* City / Location Filter */}
          <div>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">المكان: جميع المدن ({uniqueCities.length})</option>
              {uniqueCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Owner Filter */}
          <div>
            <select
              value={selectedOwner}
              onChange={(e) => setSelectedOwner(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">جميع أصحاب الأنشطة ({uniqueOwners.length})</option>
              {uniqueOwners.map((owner) => (
                <option key={`${owner.id}-${owner.name}`} value={owner.name}>
                  {owner.name} ({owner.companyName})
                </option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">جميع التصنيفات</option>
              <option value="yacht">يخوت بحرية</option>
              <option value="safari">سفاري وصحراء</option>
              <option value="diving">غوص وسكوبا</option>
              <option value="horse_riding">خيول شاطئية</option>
              <option value="marine_trip">رحلات بحرية</option>
            </select>
          </div>

          {/* Sort Filter */}
          <div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="recommended">الترتيب: الموصى به</option>
              <option value="price_asc">السعر: الأقل سعراً أولاً</option>
              <option value="cost_asc">التكلفة B2B: الأقل تكلفة عليك</option>
              <option value="price_desc">السعر: من الأعلى للأقل</option>
              <option value="duration">المدة: الأطول أولاً</option>
            </select>
          </div>
        </div>

        {/* Type + Subscriber Quick Selection & Profit Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {/* Kind Tabs: All / Activities / Trips */}
            <div className="inline-flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedKind('all')}
                className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                  selectedKind === 'all'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                الكل ({marketplaceItems.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedKind('activity')}
                className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                  selectedKind === 'activity'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Compass className="w-3 h-3" />
                <span>الأنشطة ({marketplaceItems.filter((i) => i._kind === 'activity').length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedKind('trip')}
                className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                  selectedKind === 'trip'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Ship className="w-3 h-3" />
                <span>الرحلات ({marketplaceItems.filter((i) => i._kind === 'trip').length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSortBy((prev) => (prev === 'price_asc' ? 'recommended' : 'price_asc'))}
              className={`px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                sortBy === 'price_asc'
                  ? 'bg-cyan-600 text-white border-cyan-400'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>الأقل سعراً</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setExcludeOwnActivities((prev) => !prev);
                setSelectedOwner('all');
              }}
              className={`px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                excludeOwnActivities
                  ? 'bg-cyan-600 text-white border-cyan-400 shadow-sm'
                  : 'bg-slate-950 border-slate-800 text-cyan-300 hover:border-cyan-500/50'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>أنشطة المشتركين الآخرين فقط (إخفاء أنشطتي)</span>
            </button>

            <button
              type="button"
              onClick={() => setOnlyResaleSelected((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                onlyResaleSelected
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-slate-950 border-slate-800 text-emerald-300 hover:border-emerald-500/50'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>محددة بأرباحي الخاصة ({myResaleCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setOnlyB2bEligible((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer ${
                onlyB2bEligible
                  ? 'bg-amber-600 text-white border-amber-400'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              أسعار جملة B2B للمشتركين
            </button>
          </div>

          <div className="flex items-center gap-2 text-slate-400">
            <span>النتائج المعروضة:</span>
            <span className="font-bold text-white font-mono">{filteredActivities.length}</span>
            <span>عنصر سياحي</span>
            {(searchQuery ||
              selectedKind !== 'all' ||
              selectedOwner !== 'all' ||
              selectedCategory !== 'all' ||
              selectedCity !== 'all' ||
              showFavoritesOnly ||
              onlyResaleSelected ||
              onlyB2bEligible ||
              excludeOwnActivities ||
              sortBy !== 'recommended') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedKind('all');
                  setSelectedOwner('all');
                  setSelectedCategory('all');
                  setSelectedCity('all');
                  setShowFavoritesOnly(false);
                  setOnlyResaleSelected(false);
                  setOnlyB2bEligible(false);
                  setExcludeOwnActivities(false);
                  setSortBy('recommended');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-400 hover:text-cyan-300 mr-2 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>إعادة ضبط</span>
              </button>
            )}
          </div>
        </div>
        {excludeOwnActivities && (
          <div className="bg-emerald-950/35 border border-emerald-500/30 rounded-xl px-3.5 py-2 text-[11px] text-emerald-200 flex items-center justify-between gap-2">
            <span>
              وضع الاختيار من المشتركين: يتم عرض الأنشطة والرحلات المنشورة والمصرح بنشرها من <strong>المشتركين الآخرين فقط</strong> مع استبعاد أنشطتك الخاصة لإضافتها بهامش ربحك.
            </span>
          </div>
        )}
      </div>

      {/* 3. Activities Grid */}
      {filteredActivities.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <Store className="w-12 h-12 mx-auto text-slate-600 mb-2" />
          <h3 className="text-base font-bold text-white">لا توجد أنشطة أو رحلات مطابقة للبحث</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            لم نتمكن من العثور على أي عنصر يطابق الفلاتر المحددة. جرب اختيار مدينة أخرى أو إلغاء بعض الفلاتر.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedKind('all');
              setSelectedOwner('all');
              setSelectedCategory('all');
              setSelectedCity('all');
              setShowFavoritesOnly(false);
              setOnlyResaleSelected(false);
              setOnlyB2bEligible(false);
              setSortBy('recommended');
            }}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
          >
            عرض جميع الأنشطة والرحلات
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredActivities.map((act) => {
            const isFav = favoriteIds.includes(act.id);
            const isCompared = compareIds.includes(act.id);
            const isExpanded = !!expandedCardIds[act.id];
            const isOwnActivity = currentUser
              ? activityBelongsToOwner(act, currentUser)
              : false;

            const finalEgp =
              act.pricing.egyptianB2C.adultEGP > 0
                ? computeCustomerFinalPrice(act.pricing.egyptianB2C.adultEGP, platformPricingSettings, 'EGP').total
                : 0;
            const finalEur =
              act.pricing.foreignerB2C.adultEUR > 0
                ? computeCustomerFinalPrice(act.pricing.foreignerB2C.adultEUR, platformPricingSettings, 'EUR').total
                : 0;
            const rawUsd = act.pricing.foreignerB2C.adultUSD || 0;
            const finalUsd =
              rawUsd > 0
                ? computeCustomerFinalPrice(rawUsd, platformPricingSettings, 'USD').total
                : 0;

            const existingResale = currentUser
              ? resaleMarkupsByKey[makeResaleEntryId(currentUser.id, act.id)]
              : undefined;
            const resaleActive = Boolean(existingResale?.enabled);
            const displayAct =
              resaleActive && existingResale
                ? applySubscriberProfitToExperience(act, existingResale)
                : act;
            const activeChannelLabels =
              resaleActive && existingResale
                ? (() => {
                    const ch = resolveResaleEntryChannels(existingResale);
                    const tags: string[] = [];
                    if (ch.ownerStorefront) tags.push('صفحتك');
                    if (ch.tourismMarketplace) tags.push('المنصة');
                    if (ch.b2cCustomers) tags.push('B2C مباشر');
                    if (ch.mobileApp) tags.push('تطبيق الهاتف');
                    if (ch.b2bAgencies) tags.push('وكالات B2B');
                    return tags;
                  })()
                : [];
            const baseCost = resolveSubscriberBaseCost(act);
            const resalePreview = existingResale
              ? computeSubscriberResalePreview(
                  act,
                  existingResale.profitType,
                  existingResale.profitValueEGP,
                  existingResale.profitValueEUR
                )
              : null;

            return (
              <div
                key={act.id}
                className={`bg-slate-900 border rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-xl hover:border-slate-700 group ${
                  resaleActive
                    ? 'border-emerald-500/70 ring-1 ring-emerald-500/40'
                    : isCompared
                      ? 'border-cyan-500 ring-1 ring-cyan-500/50'
                      : 'border-slate-800'
                }`}
              >
                {!isExpanded ? (
                  /* بطاقة العرض المختصرة: الصورة الرئيسية + الاسم + الوصف المختصر + التكلفة وربح المشترك والقنوات + المزيد */
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="aspect-[16/9] bg-slate-950 relative overflow-hidden">
                        {(() => {
                          const coverImg =
                            displayAct.media?.find((m) => m.isCover && m.type === 'image') ||
                            displayAct.media?.find((m) => m.type === 'image');
                          return coverImg?.url ? (
                            <img
                              src={coverImg.url}
                              alt={displayAct.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950/50 flex flex-col items-center justify-center gap-1.5 text-slate-500">
                              <Store className="w-8 h-8 text-cyan-500/50" />
                              <span className="text-[11px]">
                                {getCategoryLabel(displayAct.primaryCategory)}
                              </span>
                            </div>
                          );
                        })()}
                        {resaleActive && existingResale && (
                          <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-emerald-600/95 text-white text-[11px] font-bold shadow-lg flex items-center gap-1">
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>
                              مخصص لمتجرك · +
                              {existingResale.profitType === 'percentage'
                                ? `${existingResale.profitValueEGP}%`
                                : `${existingResale.profitValueEGP} ج.م`}
                            </span>
                          </span>
                        )}
                        <span
                          className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold border shadow-md backdrop-blur-sm flex items-center gap-1 ${
                            act._kind === 'trip'
                              ? 'bg-indigo-950/90 border-indigo-500/40 text-indigo-200'
                              : 'bg-slate-950/85 border-slate-700 text-cyan-300'
                          }`}
                        >
                          {act._kind === 'trip' ? (
                            <Ship className="w-3 h-3" />
                          ) : (
                            <Compass className="w-3 h-3" />
                          )}
                          <span>{act._kind === 'trip' ? 'رحلة / برنامج' : 'نشاط'}</span>
                        </span>
                      </div>

                      <div className="p-5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1 text-cyan-300 font-semibold">
                            <MapPin className="w-3 h-3" />
                            {displayAct.location.city}
                          </span>
                          <span className="truncate">{act.owner?.companyName || act.owner?.name}</span>
                        </div>

                        <h3 className="font-bold text-base text-white group-hover:text-cyan-300 transition-colors line-clamp-2">
                          {displayAct.name}
                        </h3>

                        <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                          {displayAct.summary || displayAct.description || 'لا يوجد وصف مسجل لهذا النشاط.'}
                        </p>

                        {(baseCost.usesB2BRateEGP || resaleActive) && (
                          <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums">
                            <span className="font-sans text-slate-300">
                              سعر الأصل المقفل:{' '}
                              <strong className="text-cyan-300 font-mono">
                                {(baseCost.adultEGP || baseCost.privateTotalEGP).toLocaleString()} ج.م
                              </strong>
                            </span>
                            {resaleActive && resalePreview && (
                              <span className="font-sans text-emerald-300 font-bold">
                                سعر البيع لعملائك:{' '}
                                <strong className="font-mono">
                                  {resalePreview.finalSellEGP.toLocaleString()} ج.م
                                </strong>
                              </span>
                            )}
                          </div>
                        )}

                        {resaleActive && activeChannelLabels.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="text-slate-400">قنوات العرض:</span>
                            {activeChannelLabels.map((lbl) => (
                              <span
                                key={`${act.id}-ch-${lbl}`}
                                className="px-2 py-0.5 rounded-md bg-cyan-950/60 border border-cyan-700/40 text-cyan-200 font-semibold"
                              >
                                {lbl}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5">
                      <div>
                        <span className="block text-[11px] font-semibold text-slate-400">
                          سعر الفرد · الأساسي
                        </span>
                        <div className="flex flex-wrap items-baseline gap-2.5 font-mono text-sm font-bold tabular-nums mt-0.5">
                          {finalEgp > 0 && (
                            <span className="text-emerald-300">
                              {finalEgp.toLocaleString()} ج.م
                            </span>
                          )}
                          {finalUsd > 0 && (
                            <span className="text-amber-300">
                              ${finalUsd.toLocaleString()}
                            </span>
                          )}
                          {finalEur > 0 && (
                            <span className="text-cyan-300">
                              €{finalEur.toLocaleString()}
                            </span>
                          )}
                          {finalEgp === 0 && finalUsd === 0 && finalEur === 0 && (
                            <span className="text-slate-400 text-xs font-sans">حسب الباقة</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {onUpsertResaleMarkup && (
                          <button
                            type="button"
                            onClick={() =>
                              setProfitModalTarget({ item: act, kind: act._kind })
                            }
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                              resaleActive
                                ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-600/30'
                                : 'bg-slate-950 border-cyan-500/40 text-cyan-300 hover:bg-cyan-950/50'
                            }`}
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>
                              {resaleActive ? 'تخصيص البيانات والقنوات ✓' : 'تحديد وإضافة ربحي'}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleExpandCard(act.id)}
                          className="py-2 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                        >
                          <ChevronDown className="w-4 h-4" />
                          <span>المزيد</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* البطاقة الكاملة عند الضغط على المزيد */
                  <>
                    <ActivityCardMediaGallery
                      activity={displayAct}
                      aspectClass="aspect-[16/9]"
                      topLeftOverlay={
                        <>
                          <span className="px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur-md text-[11px] font-bold text-cyan-300 border border-slate-800/80 shadow-md">
                            {getCategoryLabel(displayAct.primaryCategory)}
                          </span>
                          {isOwnActivity ? (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-950/90 text-emerald-300 border border-emerald-700/50 text-[10px] font-bold shadow-md">
                              نشاطك المباشر
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-slate-950/80 text-slate-300 border border-slate-800 text-[10px] font-medium shadow-md">
                              {act.owner.companyName}
                            </span>
                          )}
                        </>
                      }
                      topRightOverlay={
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(act.id);
                          }}
                          className={`p-2 rounded-xl backdrop-blur-md border transition-all ${
                            isFav
                              ? 'bg-rose-500/90 text-white border-rose-400 shadow-lg shadow-rose-950/50 scale-105'
                              : 'bg-slate-950/70 text-slate-300 hover:text-white border-slate-800/80 hover:bg-slate-950'
                          }`}
                          title={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-current text-white' : ''}`} />
                        </button>
                      }
                      bottomOverlay={
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                            <span className="flex items-center gap-1 bg-slate-950/75 backdrop-blur-sm px-2 py-0.5 rounded border border-slate-800/60">
                              <MapPin className="w-3 h-3 text-cyan-400" />
                              <span>
                                {displayAct.location.city} · {displayAct.location.primarySite}
                              </span>
                            </span>
                            <span className="flex items-center gap-1 bg-slate-950/75 backdrop-blur-sm px-2 py-0.5 rounded border border-slate-800/60 font-mono">
                              <Clock className="w-3 h-3 text-amber-400" />
                              <span>
                                {displayAct.duration.hours} س{' '}
                                {displayAct.duration.minutes > 0
                                  ? `${displayAct.duration.minutes} د`
                                  : ''}
                              </span>
                            </span>
                          </div>
                          <h3 className="font-bold text-base text-white group-hover:text-cyan-300 transition-colors">
                            {displayAct.name}
                          </h3>
                        </div>
                      }
                    />

                    <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
                      <ActivityCardAllProperties
                        activity={displayAct}
                        showStatsAndChannels={isOwnActivity || resaleActive}
                        equipments={equipments}
                        equipmentTypes={equipmentTypes}
                        clientViewOnly={!isOwnActivity && !resaleActive}
                        platformPricingSettings={platformPricingSettings}
                      />

                      <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleExpandCard(act.id)}
                          className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <span>عرض مختصر</span>
                        </button>

                        {onUpsertResaleMarkup && (
                          <button
                            type="button"
                            onClick={() =>
                              setProfitModalTarget({ item: act, kind: act._kind })
                            }
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                              resaleActive
                                ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-600/30'
                                : 'bg-slate-950 border-cyan-500/40 text-cyan-300 hover:bg-cyan-950/50'
                            }`}
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>
                              {resaleActive ? 'تخصيص البيانات والقنوات ✓' : 'تحديد وإضافة ربحي'}
                            </span>
                          </button>
                        )}

                        <button
                          onClick={() => onToggleCompare(act)}
                          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            isCompared
                              ? 'bg-cyan-600/20 text-cyan-300 border-cyan-500/40 shadow-sm'
                              : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800'
                          }`}
                        >
                          <GitCompare className="w-3.5 h-3.5" />
                          <span>{isCompared ? '✓ بالمقارنة' : '+ مقارنة'}</span>
                        </button>

                        {isOwnActivity && onEditActivity ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => onEditActivity(act)}
                              className="py-2 px-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors whitespace-nowrap shadow-sm"
                              title="تعديل هذا النشاط في لوحتك"
                            >
                              تعديل نشاطي
                            </button>
                            <button
                              onClick={() => onSelectActivity(displayAct)}
                              className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors whitespace-nowrap"
                              title="معاينة التفاصيل"
                            >
                              معاينة
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => onSelectActivity(displayAct)}
                            className="py-2 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors whitespace-nowrap shadow-sm"
                          >
                            معاينة التفاصيل
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Floating Comparison Quick Bar (When 1+ activity is selected) */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-6 inset-x-4 sm:inset-x-8 max-w-4xl mx-auto z-40 bg-slate-900/95 backdrop-blur-md border border-cyan-500/40 rounded-2xl p-4 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3 animate-slide-up">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <GitCompare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-white">قائمة مقارنة الأنشطة المختارة</h4>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono text-xs font-bold border border-cyan-500/30">
                  {compareIds.length} أنشطة
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                قارن الأسعار والمواصفات الفنية والمعدات المشمولة وسياسات الإلغاء جنباً إلى جنب.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={onClearCompare}
              className="px-3 py-1.5 text-xs text-slate-400 hover:text-white transition-colors"
            >
              مسح التحديد
            </button>
            <button
              onClick={() => onNavigate?.('compare_activities')}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-xl shadow-lg transition-colors flex items-center gap-1.5"
            >
              <GitCompare className="w-4 h-4" />
              <span>عرض جدول المقارنة التفصيلي</span>
            </button>
          </div>
        </div>
      )}

      {onUpsertResaleMarkup && (
        <SubscriberProfitModal
          open={Boolean(profitModalTarget)}
          item={profitModalTarget?.item || null}
          itemKind={profitModalTarget?.kind || 'activity'}
          existingEntry={
            profitModalTarget && currentUser
              ? resaleMarkupsByKey[makeResaleEntryId(currentUser.id, profitModalTarget.item.id)]
              : undefined
          }
          onClose={() => setProfitModalTarget(null)}
          onSave={onUpsertResaleMarkup}
          onRemove={onRemoveResaleMarkup}
        />
      )}
    </div>
  );
};
