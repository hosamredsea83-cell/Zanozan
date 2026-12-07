import React, { useMemo, useState } from 'react';
import { Activity } from '../../types/activity';
import type { TripRecord } from '../../types/trip';
import type { AppUser } from '../../types/auth';
import { EquipmentItem } from '../../types/equipment';
import { LogisticsVehicle } from '../../types/logistics';
import {
  Wallet,
  CollectionRecord,
  TransferTransaction,
  FinancialSettlement
} from '../../types/finance';
import { NavigationItemKey } from '../layout/Sidebar';
import { activityBelongsToOwner } from '../../db/localActivitiesDb';
import { isActivityEligibleForPlatformPartnerResale } from '../../utils/customerEligibility';
import {
  computeSubscriberResalePreview,
  makeResaleEntryId,
  resolveSubscriberBaseCost,
  type SubscriberActivityProfitEntry,
  type UpsertSubscriberResaleInput
} from '../../hooks/useSubscriberResaleStore';
import { SubscriberProfitModal } from '../shared/SubscriberProfitModal';
import type { PlatformPricingSettings } from '../pricing/PricingToolManager';
import {
  Compass,
  Wallet as WalletIcon,
  ReceiptText,
  GitCompare,
  ShieldCheck,
  TrendingUp,
  Clock,
  CheckCircle2,
  ArrowRightLeft,
  CreditCard,
  Layers,
  Store,
  Wrench,
  Truck,
  PlusCircle,
  Edit3,
  Users,
  SlidersHorizontal,
  MapPin,
  Search,
  Ship,
  Globe
} from 'lucide-react';

interface DashboardOverviewProps {
  activities: Activity[];
  trips?: TripRecord[];
  equipments: EquipmentItem[];
  partnersCount?: number;
  logisticsVehicles: LogisticsVehicle[];
  currentUserId?: string;
  currentUser?: AppUser;
  partnerVerificationStatus?: 'pending_review' | 'verified' | 'rejected';
  wallets: Wallet[];
  collections: CollectionRecord[];
  transfers: TransferTransaction[];
  settlements: FinancialSettlement[];
  platformPricingSettings?: PlatformPricingSettings;
  subscriberResaleMarkups?: Record<string, SubscriberActivityProfitEntry>;
  onUpsertSubscriberResaleMarkup?: (input: UpsertSubscriberResaleInput) => void;
  onRemoveSubscriberResaleMarkup?: (activityId: string, activityName?: string) => void;
  onOpenPartnerActivitiesPicker?: () => void;
  onNavigate: (key: NavigationItemKey) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  activities,
  trips = [],
  equipments,
  partnersCount = 0,
  logisticsVehicles,
  currentUserId,
  currentUser,
  partnerVerificationStatus,
  wallets,
  collections,
  transfers,
  settlements,
  subscriberResaleMarkups = {},
  onUpsertSubscriberResaleMarkup,
  onRemoveSubscriberResaleMarkup,
  onOpenPartnerActivitiesPicker,
  onNavigate
}) => {
  const [platformSearch, setPlatformSearch] = useState('');
  const [platformCity, setPlatformCity] = useState('all');
  const [platformKind, setPlatformKind] = useState<'all' | 'activity' | 'trip'>('all');
  const [profitModalTarget, setProfitModalTarget] = useState<{
    item: Activity | TripRecord;
    kind: 'activity' | 'trip';
  } | null>(null);

  const effectiveUserId = currentUser?.id || currentUserId;

  const isOwnedByCurrentUser = (item: Activity | TripRecord) => {
    if (currentUser) return activityBelongsToOwner(item, currentUser);
    if (effectiveUserId) return item.owner?.id === effectiveUserId;
    return false;
  };

  const ownedActivitiesCount = useMemo(
    () =>
      activities.filter((a) => isOwnedByCurrentUser(a)).length +
      trips.filter((t) => isOwnedByCurrentUser(t)).length,
    [activities, trips, currentUser, effectiveUserId]
  );

  const hasZeroOwnedActivities = Boolean(effectiveUserId) && ownedActivitiesCount === 0;

  // All eligible platform activities & trips published with platform/partner permissions
  const eligiblePlatformCatalog = useMemo(() => {
    const items: Array<(Activity | TripRecord) & { _kind: 'activity' | 'trip' }> = [];
    const seen = new Set<string>();
    activities.forEach((a) => {
      if (!seen.has(`activity::${a.id}`) && isActivityEligibleForPlatformPartnerResale(a)) {
        seen.add(`activity::${a.id}`);
        items.push({ ...a, _kind: 'activity' });
      }
    });
    trips.forEach((t) => {
      if (!seen.has(`trip::${t.id}`) && isActivityEligibleForPlatformPartnerResale(t)) {
        seen.add(`trip::${t.id}`);
        items.push({ ...t, _kind: 'trip' });
      }
    });
    return items;
  }, [activities, trips]);

  const platformCatalogCities = useMemo(() => {
    const set = new Set<string>();
    eligiblePlatformCatalog.forEach((item) => {
      if (item.location?.city) set.add(item.location.city);
    });
    return Array.from(set);
  }, [eligiblePlatformCatalog]);

  const filteredPlatformCatalog = useMemo(() => {
    return eligiblePlatformCatalog.filter((item) => {
      if (platformKind !== 'all' && item._kind !== platformKind) return false;
      if (platformCity !== 'all' && item.location?.city !== platformCity) return false;
      if (platformSearch.trim()) {
        const q = platformSearch.trim().toLowerCase();
        const text = `${item.name} ${item.location?.city || ''} ${item.location?.primarySite || ''} ${item.owner?.companyName || ''} ${item.owner?.name || ''}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [eligiblePlatformCatalog, platformKind, platformCity, platformSearch]);

  const myResaleCount = useMemo(() => {
    if (!effectiveUserId) return 0;
    return eligiblePlatformCatalog.filter(
      (item) => subscriberResaleMarkups[makeResaleEntryId(effectiveUserId, item.id)]?.enabled
    ).length;
  }, [eligiblePlatformCatalog, effectiveUserId, subscriberResaleMarkups]);

  const publishedCount = activities.filter((a) => a.status === 'published').length;
  const pendingReviewCount = activities.filter((a) => a.status === 'pending_review').length;
  const pendingTransfersCount = transfers.filter(
    (t) => t.status === 'waiting_recipient_approval'
  ).length;
  const pendingSettlementsCount = settlements.filter(
    (s) => s.status === 'pending_siyahia_review'
  ).length;

  // Equipment live metrics
  const ownedEquipmentsCount = effectiveUserId
    ? equipments.filter((eq) => eq.ownerId === effectiveUserId).length
    : equipments.length;
  const availableEquipmentsCount = equipments.filter((eq) => eq.status === 'available').length;
  const maintenanceEquipmentsCount = equipments.filter(
    (eq) => eq.status === 'maintenance'
  ).length;

  // Logistics live metrics
  const availableVehiclesCount = logisticsVehicles.filter(
    (v) => v.status === 'available'
  ).length;
  const onRouteVehiclesCount = logisticsVehicles.filter((v) => v.status === 'on_route').length;
  const activitiesWithTransferCount = activities.filter(
    (a) => a.logistics?.requiresTransfer
  ).length;

  return (
    <div className="space-y-6">
      {(partnerVerificationStatus === 'pending_review' ||
        partnerVerificationStatus === 'rejected') && (
        <div
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            partnerVerificationStatus === 'rejected'
              ? 'bg-rose-950/35 border-rose-500/40'
              : 'bg-amber-950/30 border-amber-500/40'
          }`}
        >
          <div className="flex items-start gap-3">
            <Clock
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                partnerVerificationStatus === 'rejected' ? 'text-rose-400' : 'text-amber-400'
              }`}
            />
            <div className="space-y-1 text-xs">
              <div className="font-extrabold text-white">
                {partnerVerificationStatus === 'rejected'
                  ? 'حالة توثيق الحساب: يتطلب مراجعة واستكمال المستندات'
                  : 'حالة حسابك الآن: قيد المراجعة'}
              </div>
              <p className="text-slate-300">
                يمكنك تجهيز أنشطتك ومعداتك وبيانات موقعك داخل لوحة المشترك، وسيتم اعتماد التوثيق من إدارة المنصة فور مراجعة المستندات المرفوعة.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('person_profiles')}
            className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-cyan-300 shrink-0 cursor-pointer"
          >
            عرض ملف التوثيق
          </button>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="zanoza-hero-surface border rounded-2xl p-6 relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
              <span>منصة SanoSa · Siyahia</span>
              <span>·</span>
              <span>
                {hasZeroOwnedActivities
                  ? 'لوحة المنفذ والوسيط (الأنشطة المتاحة بالمنصة)'
                  : 'لوحة التحكم الرئيسية المعتمدة'}
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
              نظام إدارة الأنشطة السياحية والبحرية والمحافظ المالية
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              {hasZeroOwnedActivities
                ? 'نظراً لعدم وجود أنشطة مملوكة لحسابك حالياً، يمكنك مباشرة من هنا استعراض جميع أنشطة المنصة المصرح بنشرها واختيار أي نشاط وإضافته بهامش ربحك الخاص وقنوات عرضك.'
                : 'تحكم كامل في إضافة وتعديل الأنشطة، اختيار أنشطة المشتركين الآخرين بهامش ربح، إدارة المعدات واللوجستيات، والمعاملات المالية والمحافظ.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onOpenPartnerActivitiesPicker
                  ? onOpenPartnerActivitiesPicker()
                  : onNavigate('activity_marketplace')
              }
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg cursor-pointer transition-colors"
            >
              <TrendingUp className="w-4 h-4" />
              <span>إضافة نشاط من المشتركين (بهامش ربح)</span>
            </button>
          </div>
        </div>

        <div className="absolute left-6 top-1/2 -translate-y-1/2 opacity-10 pointer-events-none hidden md:block">
          <Compass className="w-48 h-48 text-cyan-400" />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div
          onClick={() =>
            hasZeroOwnedActivities && onOpenPartnerActivitiesPicker
              ? onOpenPartnerActivitiesPicker()
              : onNavigate('activity_manage')
          }
          className="bg-slate-900 border border-slate-800 hover:border-cyan-500/50 cursor-pointer rounded-2xl p-4 transition-all"
        >
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>
              {hasZeroOwnedActivities ? 'أنشطة المنصة المصرح لها' : 'الأنشطة المنشورة'}
            </span>
            <Compass className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {hasZeroOwnedActivities ? eligiblePlatformCatalog.length : publishedCount}
          </div>
          <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>
              {hasZeroOwnedActivities
                ? `مختار لديك بهامش ربح: ${myResaleCount}`
                : 'جاهزة ومتاحة للحجز'}
            </span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('finance_wallets')}
          className="bg-slate-900 border border-slate-800 hover:border-cyan-500/50 cursor-pointer rounded-2xl p-4 transition-all"
        >
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>رصيد المحافظ المرجعي</span>
            <WalletIcon className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-cyan-300">
            €
            {wallets
              .reduce((acc, w) => acc + w.balanceEUR, 0)
              .toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-mono">
            اليورو (€) كعملة مرجعية موحدة
          </div>
        </div>

        <div
          onClick={() => onNavigate('reports')}
          className="bg-slate-900 border border-slate-800 hover:border-cyan-500/50 cursor-pointer rounded-2xl p-4 transition-all"
        >
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>المتحصلات النقدية</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">
            {wallets.reduce((acc, w) => acc + w.cashOnHandEGP, 0).toLocaleString()} ج.م
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-mono">
            بالإضافة إلى €{wallets.reduce((acc, w) => acc + w.cashOnHandEUR, 0).toLocaleString()} كاش
          </div>
        </div>

        <div
          onClick={() => onNavigate('performance_approvals')}
          className="bg-slate-900 border border-slate-800 hover:border-cyan-500/50 cursor-pointer rounded-2xl p-4 transition-all"
        >
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>بانتظار الاعتماد والتدقيق</span>
            <ShieldCheck className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400">
            {pendingReviewCount + pendingTransfersCount + pendingSettlementsCount}
          </div>
          <div className="text-[11px] text-amber-500/80 mt-1">
            أنشطة · تحويلات · تسويات
          </div>
        </div>
      </div>

      {/* Executor / Broker Showcase: All Platform Activities governed by Publishing Permissions when user owns 0 activities */}
      {hasZeroOwnedActivities && (
        <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <Globe className="w-4 h-4" />
                </span>
                <h3 className="text-base font-bold text-white">
                  أنشطة المنصة المتاحة لك حسب صلاحية النشر ({filteredPlatformCatalog.length})
                </h3>
                {myResaleCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-950 text-emerald-300 border border-emerald-700/50 text-[11px] font-bold">
                    مضاف لقائمتك بهامش ربح: {myResaleCount}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                تظهر هنا جميع الأنشطة والرحلات المنشورة التي سمح أصحابها بنشرها عبر المنصة العامة أو شبكة الوكلاء B2B أو تطبيق الهاتف. اختر أي نشاط لإضافته بهامش ربحك الخاص.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={platformSearch}
                  onChange={(e) => setPlatformSearch(e.target.value)}
                  placeholder="بحث باسم النشاط أو المالك..."
                  className="bg-slate-950 border border-slate-700 rounded-xl pr-8 pl-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-48"
                />
              </div>

              <select
                value={platformCity}
                onChange={(e) => setPlatformCity(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="all">جميع المدن ({platformCatalogCities.length})</option>
                {platformCatalogCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={platformKind}
                onChange={(e) => setPlatformKind(e.target.value as 'all' | 'activity' | 'trip')}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="all">الكل</option>
                <option value="activity">الأنشطة فقط</option>
                <option value="trip">الرحلات فقط</option>
              </select>
            </div>
          </div>

          {filteredPlatformCatalog.length === 0 ? (
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-8 text-center space-y-2">
              <Store className="w-9 h-9 mx-auto text-slate-600" />
              <div className="text-sm font-bold text-white">
                لا توجد أنشطة منشورة بالمنصة مطابقة للبحث حالياً
              </div>
              <p className="text-xs text-slate-400">
                تظهر هنا الأنشطة المنشورة (published) المفعّلة للنشر عبر المنصة أو الوكلاء B2B فقط، وتُستبعد المسودات والأنشطة الموقوفة أو الخاصة بمتجر مالكها فقط.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPlatformCatalog.map((item) => {
                const existingResale = effectiveUserId
                  ? subscriberResaleMarkups[makeResaleEntryId(effectiveUserId, item.id)]
                  : undefined;
                const resaleActive = Boolean(existingResale?.enabled);
                const baseCost = resolveSubscriberBaseCost(item);
                const resalePreview = existingResale
                  ? computeSubscriberResalePreview(
                      item,
                      existingResale.profitType,
                      existingResale.profitValueEGP,
                      existingResale.profitValueEUR
                    )
                  : null;
                const coverImg =
                  item.media?.find((m) => m.isCover && m.type === 'image') ||
                  item.media?.find((m) => m.type === 'image');

                const channelLabels: string[] = [];
                if (item.channels?.tourismMarketplace) channelLabels.push('منصة SanoSa');
                if (item.channels?.b2bAgencies) channelLabels.push('وكلاء B2B');
                if (item.channels?.b2cCustomers) channelLabels.push('B2C مباشر');
                if (item.channels?.mobileApp) channelLabels.push('تطبيق الهاتف');

                return (
                  <div
                    key={`${item._kind}-${item.id}`}
                    className={`bg-slate-950 border rounded-2xl overflow-hidden flex flex-col justify-between transition-all ${
                      resaleActive
                        ? 'border-emerald-500/60 ring-1 ring-emerald-500/30'
                        : 'border-slate-800 hover:border-cyan-500/40'
                    }`}
                  >
                    <div>
                      <div className="aspect-[16/9] bg-slate-900 relative overflow-hidden">
                        {coverImg?.url ? (
                          <img
                            src={coverImg.url}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-600">
                            <Store className="w-8 h-8" />
                          </div>
                        )}
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/85 border border-slate-700 text-[10px] font-bold text-cyan-300 flex items-center gap-1">
                          {item._kind === 'trip' ? (
                            <Ship className="w-3 h-3" />
                          ) : (
                            <Compass className="w-3 h-3" />
                          )}
                          <span>{item._kind === 'trip' ? 'رحلة' : 'نشاط'}</span>
                        </span>
                        {resaleActive && existingResale && (
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-emerald-600/95 text-white text-[10px] font-bold flex items-center gap-1">
                            <TrendingUp className="w-3 h-3" />
                            <span>
                              مضاف بربح +
                              {existingResale.profitType === 'percentage'
                                ? `${existingResale.profitValueEGP}%`
                                : `${existingResale.profitValueEGP} ج.م`}
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="p-4 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1 text-cyan-300 font-semibold">
                            <MapPin className="w-3 h-3" />
                            {item.location?.city}
                          </span>
                          <span className="truncate">
                            {item.owner?.companyName || item.owner?.name}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-white line-clamp-1">{item.name}</h4>

                        <p className="text-[11px] text-slate-400 line-clamp-2">
                          {item.summary || item.description}
                        </p>

                        <div className="flex flex-wrap gap-1">
                          {channelLabels.map((lbl) => (
                            <span
                              key={`${item.id}-${lbl}`}
                              className="px-2 py-0.5 rounded bg-cyan-950/50 border border-cyan-800/40 text-cyan-200 text-[10px] font-semibold"
                            >
                              {lbl}
                            </span>
                          ))}
                        </div>

                        <div className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between text-[11px] font-mono tabular-nums">
                          <span className="font-sans text-slate-400">
                            التكلفة عليك:{' '}
                            <strong className="text-cyan-300 font-mono">
                              {(baseCost.adultEGP || baseCost.privateTotalEGP).toLocaleString()} ج.م
                            </strong>
                          </span>
                          {resaleActive && resalePreview ? (
                            <span className="font-sans text-emerald-300 font-bold">
                              سعرك:{' '}
                              <strong className="font-mono">
                                {resalePreview.finalSellEGP.toLocaleString()} ج.م
                              </strong>
                            </span>
                          ) : (
                            <span className="text-slate-300">
                              €{(baseCost.adultEUR || baseCost.privateTotalEUR).toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2 border-t border-slate-800/80 flex items-center gap-2">
                      {onUpsertSubscriberResaleMarkup ? (
                        <button
                          type="button"
                          onClick={() => setProfitModalTarget({ item, kind: item._kind })}
                          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            resaleActive
                              ? 'bg-emerald-600/20 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-600/30'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          }`}
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                          <span>
                            {resaleActive
                              ? 'تعديل هامش الربح والقنوات ✓'
                              : 'اختيار وإضافة بهامش ربح'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPartnerActivitiesPicker
                              ? onOpenPartnerActivitiesPicker()
                              : onNavigate('activity_marketplace')
                          }
                          className="flex-1 py-2 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                        >
                          عرض في متجر الأنشطة
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Main Modules Quick Access Grid */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-200">
          الأقسام والوحدات الرئيسية بالمنصة:
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          {/* Card 1: إدارة نشاط */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="p-2 rounded-xl bg-cyan-600/20 text-cyan-400">
                  <Compass className="w-5 h-5" />
                </span>
                <span className="text-[10px] text-slate-500 font-mono">6 وحدات فرعية</span>
              </div>
              <h4 className="text-base font-bold text-white">إدارة نشاط</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                إنشاء وتعديل الأنشطة السياحية، اختيار أنشطة المشتركين بهامش ربح، ضبط العروض الموسمية، وجداول التخفيضات.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() =>
                  onOpenPartnerActivitiesPicker
                    ? onOpenPartnerActivitiesPicker()
                    : onNavigate('activity_marketplace')
                }
                className="col-span-2 p-2 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/40 text-center transition-colors flex items-center justify-center gap-1.5 font-bold shadow-sm cursor-pointer"
              >
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span>إضافة نشاط من المشتركين (بهامش ربح)</span>
              </button>
              <button
                onClick={() => onNavigate('activity_marketplace')}
                className="col-span-2 p-2 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 border border-cyan-500/40 text-center transition-colors flex items-center justify-center gap-1.5 font-bold shadow-sm cursor-pointer"
              >
                <Store className="w-3.5 h-3.5 text-cyan-400" />
                <span>متجر الأنشطة (سوق التجارب والمفضلة)</span>
              </button>
              <button
                onClick={() => onNavigate('activity_add')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-slate-800 text-center transition-colors cursor-pointer"
              >
                + إضافة نشاط
              </button>
              <button
                onClick={() => onNavigate('activity_manage')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-cyan-300 border border-slate-800 text-center transition-colors cursor-pointer"
              >
                تعديل الأنشطة
              </button>
              <button
                onClick={() => onNavigate('activity_offers')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-amber-400 border border-slate-800 text-center transition-colors cursor-pointer"
              >
                العروض الموسمية
              </button>
              <button
                onClick={() => onNavigate('activity_discounts')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-rose-400 border border-slate-800 text-center transition-colors cursor-pointer"
              >
                التخفيضات
              </button>
            </div>
          </div>

          {/* Card 2: المعاملات المالية */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="p-2 rounded-xl bg-emerald-600/20 text-emerald-400">
                  <CreditCard className="w-5 h-5" />
                </span>
                <span className="text-[10px] text-slate-500 font-mono">7 محافظ أطراف</span>
              </div>
              <h4 className="text-base font-bold text-white">المعاملات المالية</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                محافظ الأطراف الـ 7، التوريد بالباركود QR، سجل التحصيل اليدوي بسعر الصرف المثبت، وتسويات المدير المالي.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs font-semibold">
              <button
                onClick={() => onNavigate('finance_wallets')}
                className="p-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-cyan-300 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <WalletIcon className="w-3.5 h-3.5" />
                <span>المحفظة والتوريد</span>
              </button>
              <button
                onClick={() => onNavigate('finance_cashier')}
                className="p-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ReceiptText className="w-3.5 h-3.5" />
                <span>التحصيل اليدوي</span>
              </button>
            </div>
          </div>

          {/* Card 3: إدارة الرحلات */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="p-2 rounded-xl bg-cyan-600/20 text-cyan-400">
                  <GitCompare className="w-5 h-5" />
                </span>
                <span className="text-[10px] text-slate-500 font-mono">تصفية تخصصية</span>
              </div>
              <h4 className="text-base font-bold text-white">إدارة الرحلات</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                اختيار الأنشطة والمقارنة التخصصية (يخوت، خيول، سفاري، غوص)، وبناء الرحلات المجمعة المشتركة (Combo).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs font-semibold">
              <button
                onClick={() => onNavigate('compare_activities')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-cyan-300 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>اختيار نشاط</span>
              </button>
              <button
                onClick={() => onNavigate('trips_combo')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-amber-400 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>الرحلات المجمعة</span>
              </button>
              <button
                onClick={() => onNavigate('trips_schedule')}
                className="col-span-2 p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>جدول مواعيد الانطلاق (بند 9)</span>
              </button>
            </div>
          </div>

          {/* Card 4: إدارة المعدات */}
          <div className="lg:col-span-3 bg-slate-900 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-5 space-y-3.5 flex flex-col justify-between transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/20">
                    <Wrench className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="text-base font-bold text-white">إدارة المعدات</h4>
                    <span className="text-[10px] text-slate-400 font-mono">
                      6 وحدات تشغيلية للمعدات والشركاء
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-700/40 text-amber-300 font-mono text-[11px] font-bold">
                  {equipments.length} معدة
                </span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                إدارة أصول ومعدات التشغيل (يخوت، دراجات سفاري، معدات غوص، خيول)، خصائص المعدات الفنية، والشركاء المؤجرين.
              </p>

              {/* Live Equipment Stats Bar */}
              <div className="grid grid-cols-4 gap-2 bg-slate-950/80 border border-slate-800/80 rounded-xl p-2.5 text-center">
                <div>
                  <div className="text-[10px] text-slate-400">معدات شركتك</div>
                  <div className="text-sm font-bold font-mono text-cyan-300">
                    {ownedEquipmentsCount}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">متاحة الآن</div>
                  <div className="text-sm font-bold font-mono text-emerald-400">
                    {availableEquipmentsCount}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">تحت الصيانة</div>
                  <div className="text-sm font-bold font-mono text-amber-400">
                    {maintenanceEquipmentsCount}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">الشركاء</div>
                  <div className="text-sm font-bold font-mono text-white">{partnersCount}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs font-semibold">
              <button
                onClick={() => onNavigate('activity_equipment_add')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ إضافة معدة</span>
              </button>
              <button
                onClick={() => onNavigate('activity_equipment_manage')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-cyan-300 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>تعديل المعدات</span>
              </button>
              <button
                onClick={() => onNavigate('activity_equipment')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-amber-300 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>سجل المعدات</span>
              </button>
              <button
                onClick={() => onNavigate('unified_reference')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-cyan-400 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>إدارة المرجع</span>
              </button>
              <button
                onClick={() => onNavigate('unified_reference')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-emerald-300 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>أنواع المعدات والخصائص</span>
              </button>
              <button
                onClick={() => onNavigate('activity_equipment_partners')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-200 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                <span>سجل الشركاء</span>
              </button>
            </div>
          </div>

          {/* Card 5: إدارة اللوجستيات */}
          <div className="md:col-span-2 lg:col-span-3 bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-5 space-y-3.5 flex flex-col justify-between transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                    <Truck className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="text-base font-bold text-white">إدارة اللوجستيات</h4>
                    <span className="text-[10px] text-slate-400 font-mono">
                      أسطول النقل السياحي وتحركات الأنشطة
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-700/40 text-emerald-300 font-mono text-[11px] font-bold">
                  {logisticsVehicles.length} وسيلة نقل
                </span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                التحكم الكامل في وسائل النقل (أتوبيسات، فان سياحي، ليموزين، دفع رباعي، قوارب توصيل) ومتابعة طلبات النقل ونقاط الالتقاط بالأنشطة.
              </p>

              {/* Live Logistics Stats Bar */}
              <div className="grid grid-cols-4 gap-2 bg-slate-950/80 border border-slate-800/80 rounded-xl p-2.5 text-center">
                <div>
                  <div className="text-[10px] text-slate-400">إجمالي الأسطول</div>
                  <div className="text-sm font-bold font-mono text-white">
                    {logisticsVehicles.length}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">متاحة الآن</div>
                  <div className="text-sm font-bold font-mono text-emerald-400">
                    {availableVehiclesCount}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">في مهمة نقل</div>
                  <div className="text-sm font-bold font-mono text-cyan-300">
                    {onRouteVehiclesCount}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">أنشطة تتطلب نقل</div>
                  <div className="text-sm font-bold font-mono text-amber-400">
                    {activitiesWithTransferCount}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs font-semibold">
              <button
                onClick={() => onNavigate('logistics_add')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ إضافة وسيلة نقل</span>
              </button>
              <button
                onClick={() => onNavigate('logistics_manage')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-cyan-300 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>سجل وإدارة وسائل النقل</span>
              </button>
              <button
                onClick={() => onNavigate('logistics_transfers')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-amber-300 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>تحركات ونقل الأنشطة</span>
              </button>
              <button
                onClick={() => onNavigate('trips_schedule')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-200 border border-slate-800 text-center transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>جدول مواعيد الانطلاق</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Live Recent Transactions & Collections Stream */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-cyan-400" />
            <h4 className="text-sm font-bold text-white">
              آخر التحصيلات والتحويلات المالية المسجلة
            </h4>
          </div>
          <button
            onClick={() => onNavigate('finance_cashier')}
            className="text-xs text-cyan-400 hover:underline cursor-pointer"
          >
            عرض سجل التحصيل الكامل ←
          </button>
        </div>

        <div className="space-y-2">
          {collections.slice(0, 3).map((col) => (
            <div
              key={col.id}
              className="bg-slate-950 border border-slate-800/80 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs"
            >
              <div>
                <span className="font-bold text-white block">{col.activityTitle}</span>
                <span className="text-[11px] text-slate-400">
                  المحصل: {col.collectorName} ({col.collectorOrg}) · {col.collectedAt}
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono">
                <span className="text-slate-300 font-bold">
                  {col.receivedAmount.toLocaleString()} {col.receivedCurrency}
                </span>
                <span className="text-cyan-400 font-bold">
                  (€{col.accountingValueEUR.toFixed(2)})
                </span>
                <span className="text-emerald-400 text-[10px] bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900/50">
                  {col.status === 'confirmed' ? 'مؤكد' : 'قيد المراجعة'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {onUpsertSubscriberResaleMarkup && (
        <SubscriberProfitModal
          open={Boolean(profitModalTarget)}
          item={profitModalTarget?.item || null}
          itemKind={profitModalTarget?.kind || 'activity'}
          existingEntry={
            profitModalTarget && effectiveUserId
              ? subscriberResaleMarkups[makeResaleEntryId(effectiveUserId, profitModalTarget.item.id)]
              : undefined
          }
          onClose={() => setProfitModalTarget(null)}
          onSave={onUpsertSubscriberResaleMarkup}
          onRemove={onRemoveSubscriberResaleMarkup}
        />
      )}
    </div>
  );
};
