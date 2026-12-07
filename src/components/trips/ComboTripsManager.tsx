import React, { useMemo, useRef, useState } from 'react';
import { Activity } from '../../types/activity';
import type { TripRecord } from '../../types/trip';
import { computePackageSavings, TourPackage } from '../../types/package';
import {
  Package,
  Plus,
  CheckCircle2,
  Trash2,
  Bus,
  Edit,
  X,
  Percent,
  Check,
  MapPin,
  Clock,
  Sparkles
} from 'lucide-react';
import { AppUser, resolveUserRoleKey } from '../../types/auth';
import { StandardMediaUploader, type Asset } from '../shared';

interface ComboTripsManagerProps {
  activities: Activity[];
  trips?: TripRecord[];
  packages?: TourPackage[];
  onSavePackage?: (pkg: TourPackage) => void;
  onDeletePackage?: (packageId: string) => void;
  currentUser: AppUser;
}

export const ComboTripsManager: React.FC<ComboTripsManagerProps> = ({
  activities,
  trips = [],
  packages: controlledPackages = [],
  onSavePackage,
  onDeletePackage,
  currentUser
}) => {
  const [localFallback, setLocalFallback] = useState<TourPackage[]>([]);
  const packages = onSavePackage ? controlledPackages : localFallback;

  const roleKey = resolveUserRoleKey(currentUser);
  const isPlatformAdmin = roleKey === 'platform_admin';
  const visiblePackages = useMemo(
    () => (isPlatformAdmin ? packages : packages.filter((p) => p.ownerId === currentUser.id)),
    [packages, isPlatformAdmin, currentUser.id]
  );

  const allCatalogEntries = useMemo(() => {
    const actList = activities.map((a) => ({ item: a, kind: 'activity' as const }));
    const tripList = trips.map((t) => ({ item: t, kind: 'trip' as const }));
    return [...actList, ...tripList];
  }, [activities, trips]);

  const formRef = useRef<HTMLDivElement | null>(null);
  const defaultCoverUrl = '/src/assets/images/zanoza_yacht_hurghada_1794046061468.jpg';

  const [showForm, setShowForm] = useState(false);
  const [editingPkg, setEditingPkg] = useState<TourPackage | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState('');

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('الأقصر وأسوان');
  const [category, setCategory] = useState('باقات سياحية وثقافية');
  const [durationLabel, setDurationLabel] = useState('يومان / ليلة كاملة');
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [customStopsText, setCustomStopsText] = useState('');
  const [regularPriceEGP, setRegularPriceEGP] = useState<number>(3000);
  const [packagePriceEGP, setPackagePriceEGP] = useState<number>(2400);
  const [regularPriceEUR, setRegularPriceEUR] = useState<number>(95);
  const [packagePriceEUR, setPackagePriceEUR] = useState<number>(75);
  const [sharedTransport, setSharedTransport] = useState(true);
  const [sharedTransportVehicle, setSharedTransportVehicle] = useState('أتوبيس سياحي مكيّف VIP');
  const [coverUrl, setCoverUrl] = useState(defaultCoverUrl);
  const [coverAssets, setCoverAssets] = useState<Asset[]>([]);
  const [status, setStatus] = useState<'active' | 'draft'>('active');
  const [zanozaPlatform, setZanozaPlatform] = useState(true);
  const [companyWebsite, setCompanyWebsite] = useState(true);

  const scrollToForm = () => {
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const openCreateForm = () => {
    setEditingPkg(null);
    setTitle('');
    setDescription('');
    setCity('الغردقة');
    setCategory('باقات سياحية متكاملة');
    setDurationLabel('يوم كامل · 10 ساعات');
    setSelectedItemIds([]);
    setCustomStopsText('');
    setRegularPriceEGP(2400);
    setPackagePriceEGP(1950);
    setRegularPriceEUR(75);
    setPackagePriceEUR(59);
    setSharedTransport(true);
    setSharedTransportVehicle('حافلة سياحية مكيّفة خاصة بالباقة');
    setCoverUrl(defaultCoverUrl);
    setCoverAssets([]);
    setStatus('active');
    setZanozaPlatform(true);
    setCompanyWebsite(true);
    setShowForm(true);
    scrollToForm();
  };

  const openEditForm = (pkg: TourPackage) => {
    setEditingPkg(pkg);
    setTitle(pkg.title);
    setDescription(pkg.description);
    setCity(pkg.city);
    setCategory(pkg.category);
    setDurationLabel(pkg.durationLabel);
    setSelectedItemIds([...pkg.itemIds]);
    setCustomStopsText((pkg.customIncludedTitles || []).join('\n'));
    setRegularPriceEGP(pkg.regularPriceEGP);
    setPackagePriceEGP(pkg.packagePriceEGP);
    setRegularPriceEUR(pkg.regularPriceEUR);
    setPackagePriceEUR(pkg.packagePriceEUR);
    setSharedTransport(pkg.sharedTransport);
    setSharedTransportVehicle(pkg.sharedTransportVehicle);
    setCoverUrl(pkg.coverUrl || defaultCoverUrl);
    setCoverAssets(
      pkg.coverUrl
        ? [
            {
              id: `pkg-cov-${pkg.id}`,
              name: `${pkg.title}.jpg`,
              extension: 'jpg',
              sizeBytes: 1200000,
              url: pkg.coverUrl,
              dateAdded: Date.now(),
              activityTag: pkg.category
            }
          ]
        : []
    );
    setStatus(pkg.status);
    setZanozaPlatform(pkg.channels.zanozaPlatform);
    setCompanyWebsite(pkg.channels.companyWebsite);
    setShowForm(true);
    scrollToForm();
  };

  const recalculateTotalsFromSelection = (nextIds: string[]) => {
    let sumEGP = 0;
    let sumEUR = 0;
    nextIds.forEach((id) => {
      const found = allCatalogEntries.find((e) => e.item.id === id);
      if (!found) return;
      const pEgp =
        found.item.pricing?.egyptianB2C?.adultEGP ||
        found.item.pricing?.egyptianB2C?.privateTotalEGP ||
        0;
      const pEur =
        found.item.pricing?.foreignerB2C?.adultEUR ||
        found.item.pricing?.foreignerB2C?.privateTotalEUR ||
        0;
      sumEGP += pEgp;
      sumEUR += pEur;
    });
    if (sumEGP > 0) {
      setRegularPriceEGP(Math.round(sumEGP));
      setPackagePriceEGP(Math.round(sumEGP * 0.8));
    }
    if (sumEUR > 0) {
      setRegularPriceEUR(Number(sumEUR.toFixed(2)));
      setPackagePriceEUR(Number((sumEUR * 0.8).toFixed(2)));
    }
  };

  const toggleItemSelection = (id: string) => {
    const nextIds = selectedItemIds.includes(id)
      ? selectedItemIds.filter((x) => x !== id)
      : [...selectedItemIds, id];
    setSelectedItemIds(nextIds);
    recalculateTotalsFromSelection(nextIds);
  };

  const handleSubmitPackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const customStops = customStopsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: TourPackage = {
      id: editingPkg?.id || `pkg-${Date.now().toString().slice(-5)}`,
      title: title.trim(),
      description: description.trim(),
      coverUrl: coverUrl || defaultCoverUrl,
      city: city.trim() || 'الغردقة',
      category: category.trim() || 'باقات سياحية',
      itemIds: selectedItemIds,
      customIncludedTitles: customStops.length > 0 ? customStops : undefined,
      durationLabel: durationLabel.trim() || 'يوم كامل',
      regularPriceEGP: Math.max(0, Number(regularPriceEGP) || 0),
      packagePriceEGP: Math.max(0, Number(packagePriceEGP) || 0),
      regularPriceEUR: Math.max(0, Number(regularPriceEUR) || 0),
      packagePriceEUR: Math.max(0, Number(packagePriceEUR) || 0),
      sharedTransport,
      sharedTransportVehicle: sharedTransportVehicle.trim() || 'نقل سياحي مكيّف مشترك',
      channels: {
        zanozaPlatform,
        companyWebsite,
        b2cDirect: true
      },
      status,
      ownerId: editingPkg?.ownerId || currentUser.id,
      ownerName: editingPkg?.ownerName || currentUser.name,
      ownerCompanyName: editingPkg?.ownerCompanyName || currentUser.companyName || currentUser.name,
      createdAt: editingPkg?.createdAt || new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0]
    };

    if (onSavePackage) {
      onSavePackage(payload);
    } else {
      setLocalFallback((prev) =>
        prev.some((p) => p.id === payload.id)
          ? prev.map((p) => (p.id === payload.id ? payload : p))
          : [payload, ...prev]
      );
    }

    setSavedBanner(`✓ تم حفظ الباقة «${payload.title}» وتحديثها في صفحة العملاء`);
    setTimeout(() => setSavedBanner(''), 3500);
    setShowForm(false);
  };

  const handleConfirmDelete = (id: string) => {
    if (onDeletePackage) {
      onDeletePackage(id);
    } else {
      setLocalFallback((prev) => prev.filter((p) => p.id !== id));
    }
    setConfirmDeleteId(null);
    setSavedBanner('تم حذف الباقة السياحية بنجاح');
    setTimeout(() => setSavedBanner(''), 3000);
  };

  const liveSavingsEGP = computePackageSavings(
    { regularPriceEGP, packagePriceEGP, regularPriceEUR, packagePriceEUR },
    'EGP'
  );
  const liveSavingsEUR = computePackageSavings(
    { regularPriceEGP, packagePriceEGP, regularPriceEUR, packagePriceEUR },
    'EUR'
  );

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto text-right" dir="rtl">
      {/* Overview Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-amber-400 font-semibold">
            <Package className="w-4 h-4" />
            <span>إدارة الرحلات · الباقات المجمّعة بسعر مخفّض</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white flex flex-wrap items-center gap-2.5">
            <span>إدارة الباقات السياحية (Packages)</span>
            <span className="text-xs bg-amber-950 text-amber-300 border border-amber-700/50 px-2.5 py-0.5 rounded-full font-mono">
              {visiblePackages.length} باقات
            </span>
          </h3>
          <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
            الباقة هي <strong className="text-slate-200">حزمة واحدة متكاملة من عدة رحلات أو أنشطة</strong> تُباع معاً بسعر مخفّض واحد
            (مثل: باقة الأقصر وأسوان الشاملة أو باقة اليخت + السفاري)، وتظهر للعملاء مع مقارنة التوفير وزر حجز للباقة كاملة.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs sm:text-sm font-bold transition-colors shadow-lg shadow-amber-900/30 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>+ إنشاء باقة مخفّضة جديدة</span>
        </button>
      </div>

      {savedBanner && (
        <div className="p-3.5 bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs rounded-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* Inline Create / Edit Package Form */}
      {showForm && (
        <div
          ref={formRef}
          className="bg-slate-900 border border-amber-500/40 rounded-2xl overflow-hidden shadow-2xl"
        >
          <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950">
            <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Package className="w-5 h-5 text-amber-400" />
              <span>{editingPkg ? 'تعديل الباقة السياحية' : 'إنشاء باقة سياحية جديدة بسعر مخفّض'}</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmitPackage} className="p-5 space-y-5 text-xs">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">اسم الباقة *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: باقة الأقصر وأسوان الشاملة — 5 معالم سياحية بسعر موحّد"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">المدينة / الوجهة</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="الأقصر وأسوان"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">المدة الإجمالية</label>
                  <input
                    type="text"
                    value={durationLabel}
                    onChange={(e) => setDurationLabel(e.target.value)}
                    placeholder="يومان / ليلة"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">حالة الباقة</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'active' | 'draft')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white focus:border-amber-500"
                  >
                    <option value="active">نشطة (متاحة للحجز)</option>
                    <option value="draft">مسودة (مخفية)</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">وصف الباقة ومميزاتها</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اشرح ماذا تشمل الباقة وسبب تفوق سعرها على الحجز المنفصل لكل رحلة..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Catalog Activities & Trips Picker */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-300 font-semibold">
                    الأنشطة والرحلات المشمولة من الكتالوج ({selectedItemIds.length})
                  </label>
                  <span className="text-[11px] text-amber-300">
                    يحسب مجموع السعر الفردي تلقائياً عند التحديد
                  </span>
                </div>
                <div className="max-h-48 overflow-y-auto bg-slate-950 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
                  {allCatalogEntries.map(({ item, kind }) => {
                    const checked = selectedItemIds.includes(item.id);
                    const egp =
                      item.pricing?.egyptianB2C?.adultEGP ||
                      item.pricing?.egyptianB2C?.privateTotalEGP ||
                      0;
                    const eur =
                      item.pricing?.foreignerB2C?.adultEUR ||
                      item.pricing?.foreignerB2C?.privateTotalEUR ||
                      0;
                    return (
                      <div
                        key={`pkg-pick-${kind}-${item.id}`}
                        onClick={() => toggleItemSelection(item.id)}
                        className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition ${
                          checked
                            ? 'bg-amber-950/40 border border-amber-600/50 text-white'
                            : 'hover:bg-slate-900 border border-transparent text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {}}
                            className="rounded border-slate-700 text-amber-500 focus:ring-0"
                          />
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                              kind === 'trip'
                                ? 'bg-emerald-950 text-emerald-300'
                                : 'bg-cyan-950 text-cyan-300'
                            }`}
                          >
                            {kind === 'trip' ? 'رحلة' : 'نشاط'}
                          </span>
                          <span className="truncate">{item.name}</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0 mr-2">
                          {egp} ج.م · €{eur}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Custom Itinerary Items */}
              <div>
                <label className="text-slate-300 font-semibold block mb-1.5">
                  بنود / زيارات إضافية ضمن الباقة (سطر لكل نشاط أو مزار — اختياري)
                </label>
                <textarea
                  rows={7}
                  value={customStopsText}
                  onChange={(e) => setCustomStopsText(e.target.value)}
                  placeholder={'مثال:\nمعبد الكرنك وطريق الكباش (الأقصر)\nوادي الملوك ومعبد حتشبسوت\nمعبد فيلة والقرية النوبية (أسوان)'}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-200 leading-relaxed focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Pricing & Savings Calculation */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Percent className="w-4 h-4 text-emerald-400" />
                  <span>تسعير الباقة المخفّض ومقارنة التوفير</span>
                </span>
                {(liveSavingsEGP.savedAmount > 0 || liveSavingsEUR.savedAmount > 0) && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold text-[11px]">
                    توفير للعميل: {liveSavingsEGP.savedAmount.toLocaleString()} ج.م (
                    {liveSavingsEGP.savedPercent}%) · €{liveSavingsEUR.savedAmount} (
                    {liveSavingsEUR.savedPercent}%)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">السعر الفردي قبل التجميع (ج.م)</label>
                  <input
                    type="number"
                    min={0}
                    value={regularPriceEGP}
                    onChange={(e) => setRegularPriceEGP(Number(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 font-mono text-slate-300 text-center"
                  />
                </div>
                <div>
                  <label className="text-emerald-300 font-bold block mb-1">سعر الباقة المخفّض (ج.م) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={packagePriceEGP}
                    onChange={(e) => setPackagePriceEGP(Number(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-emerald-600/60 rounded-xl p-2 font-mono text-emerald-300 font-bold text-center"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">السعر الفردي أجنبي (€)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={regularPriceEUR}
                    onChange={(e) => setRegularPriceEUR(Number(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 font-mono text-slate-300 text-center"
                  />
                </div>
                <div>
                  <label className="text-cyan-300 font-bold block mb-1">سعر الباقة المخفّض (€) *</label>
                  <input
                    type="number"
                    min={1}
                    step="0.5"
                    required
                    value={packagePriceEUR}
                    onChange={(e) => setPackagePriceEUR(Number(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-cyan-600/60 rounded-xl p-2 font-mono text-cyan-300 font-bold text-center"
                  />
                </div>
              </div>
            </div>

            {/* Transport & Channels */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  وسيلة النقل المشتركة ضمن الباقة
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={sharedTransport}
                      onChange={(e) => setSharedTransport(e.target.checked)}
                      className="rounded border-slate-700 text-amber-500"
                    />
                    <span>تشمل انتقالات</span>
                  </label>
                  <input
                    type="text"
                    value={sharedTransportVehicle}
                    onChange={(e) => setSharedTransportVehicle(e.target.value)}
                    disabled={!sharedTransport}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 disabled:opacity-40"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">قنوات نشر الباقة</label>
                <div className="flex flex-wrap items-center gap-4 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2">
                  <label className="inline-flex items-center gap-1.5 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={zanozaPlatform}
                      onChange={(e) => setZanozaPlatform(e.target.checked)}
                      className="rounded border-slate-700 text-amber-500"
                    />
                    <span>منصة SanoSa العامة</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={companyWebsite}
                      onChange={(e) => setCompanyWebsite(e.target.checked)}
                      className="rounded border-slate-700 text-amber-500"
                    />
                    <span>موقع شركتك المباشر</span>
                  </label>
                </div>
              </div>
            </div>

            <StandardMediaUploader
              title="Media / صورة غلاف الباقة"
              initialFiles={coverAssets}
              maxFiles={4}
              ownerTier={currentUser.tier || 'افتراضي'}
              storageDescription="تظهر صورة الغلاف في بطاقة الباقة بصفحة العملاء."
              onUpdate={(files) => {
                setCoverAssets(files);
                setCoverUrl(files[0]?.url || defaultCoverUrl);
              }}
            />

            <div className="pt-2 flex justify-end gap-2.5 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl shadow cursor-pointer"
              >
                {editingPkg ? 'حفظ تعديلات الباقة' : 'نشر وحفظ الباقة'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Packages Grid */}
      {visiblePackages.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-xs text-slate-400">
          لا توجد باقات مخفّضة مسجلة بعد. اضغط «+ إنشاء باقة مخفّضة جديدة» لتجميع رحلاتك في باقة واحدة.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visiblePackages.map((pkg) => {
            const linkedEntries = pkg.itemIds
              .map((id) => allCatalogEntries.find((e) => e.item.id === id))
              .filter(Boolean) as Array<{ item: Activity; kind: 'activity' | 'trip' }>;
            const savingsEGP = computePackageSavings(pkg, 'EGP');
            const savingsEUR = computePackageSavings(pkg, 'EUR');

            return (
              <div
                key={pkg.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow-lg"
              >
                <div>
                  <div className="relative h-44 bg-slate-950 overflow-hidden">
                    <img
                      src={pkg.coverUrl || defaultCoverUrl}
                      alt={pkg.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                    <div className="absolute top-3 right-3 flex items-center gap-2">
                      <span
                        className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                          pkg.status === 'active'
                            ? 'bg-emerald-500/90 text-white'
                            : 'bg-amber-500/90 text-slate-950'
                        }`}
                      >
                        {pkg.status === 'active' ? 'باقة نشطة للحجز' : 'مسودة'}
                      </span>
                      {savingsEGP.savedPercent > 0 && (
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-rose-600 text-white">
                          وفر {savingsEGP.savedPercent}%
                        </span>
                      )}
                    </div>
                    <div className="absolute bottom-3 right-3 flex items-center gap-3 text-[11px] text-slate-200">
                      <span className="inline-flex items-center gap-1 bg-slate-950/80 px-2 py-0.5 rounded">
                        <MapPin className="w-3 h-3 text-amber-400" />
                        {pkg.city}
                      </span>
                      <span className="inline-flex items-center gap-1 bg-slate-950/80 px-2 py-0.5 rounded">
                        <Clock className="w-3 h-3 text-cyan-400" />
                        {pkg.durationLabel}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>{pkg.ownerCompanyName}</span>
                      <span className="font-mono">{pkg.id}</span>
                    </div>

                    <h4 className="text-base font-bold text-white">{pkg.title}</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">{pkg.description}</p>

                    {/* Included experiences */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                      <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>التجارب والمزارات المشمولة في هذه الباقة:</span>
                      </span>
                      <div className="space-y-1">
                        {linkedEntries.map(({ item, kind }, idx) => (
                          <div
                            key={`${pkg.id}-it-${item.id}-${idx}`}
                            className="p-2 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-5 h-5 rounded-full bg-amber-600/20 text-amber-300 border border-amber-500/30 flex items-center justify-center font-mono font-bold text-[10px] shrink-0">
                                {idx + 1}
                              </span>
                              <span className="truncate font-semibold text-white">{item.name}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0 mr-2">
                              {kind === 'trip' ? 'رحلة' : 'نشاط'}
                            </span>
                          </div>
                        ))}
                        {(pkg.customIncludedTitles || []).map((stop, idx) => (
                          <div
                            key={`${pkg.id}-stop-${idx}`}
                            className="p-2 bg-slate-950 border border-slate-800 rounded-xl flex items-center gap-2 text-xs text-slate-200"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>{stop}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {pkg.sharedTransport && (
                      <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs flex items-center gap-2 text-slate-300">
                        <Bus className="w-4 h-4 text-cyan-400 shrink-0" />
                        <span className="text-[11px]">{pkg.sharedTransportVehicle}</span>
                      </div>
                    )}

                    {/* Pricing Box with Savings Comparison */}
                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl grid grid-cols-2 gap-3 text-xs font-mono">
                      <div>
                        <span className="text-[10px] text-slate-400 block">سعر الباقة للمصريين:</span>
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-extrabold text-emerald-300">
                            {pkg.packagePriceEGP.toLocaleString()} ج.م
                          </span>
                          {savingsEGP.savedAmount > 0 && (
                            <span className="text-[11px] text-slate-500 line-through">
                              {pkg.regularPriceEGP.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">سعر الباقة للأجانب:</span>
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-extrabold text-cyan-300">
                            €{pkg.packagePriceEUR}
                          </span>
                          {savingsEUR.savedAmount > 0 && (
                            <span className="text-[11px] text-slate-500 line-through">
                              €{pkg.regularPriceEUR}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 border-t border-slate-800 flex items-center justify-between gap-2 text-xs">
                  {confirmDeleteId === pkg.id ? (
                    <div className="w-full flex items-center justify-between bg-red-950/50 border border-red-800/60 rounded-lg px-2.5 py-1.5">
                      <span className="text-red-300 font-bold">تأكيد حذف الباقة؟</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(pkg.id)}
                          className="px-2.5 py-1 bg-red-600 text-white rounded-md font-bold cursor-pointer"
                        >
                          حذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 bg-slate-800 text-slate-300 rounded-md cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditForm(pkg)}
                        className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-750 text-amber-300 font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>تعديل الباقة والأسعار</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(pkg.id)}
                        className="p-1.5 bg-slate-800 hover:bg-red-950/60 text-slate-400 hover:text-red-400 rounded-lg cursor-pointer"
                        title="حذف الباقة"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
