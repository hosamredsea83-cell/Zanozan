import React, { useState, useEffect } from 'react';
import { Activity, CustomerAudiencePricing } from '../../types/activity';
import {
  Tag,
  Percent,
  Coins,
  CheckCircle2,
  ArrowRight,
  Save,
  RotateCcw,
  Home
} from 'lucide-react';

interface DiscountsManagerProps {
  activities: Activity[];
  onUpdateActivityPricing: (activityId: string, updatedPricing: Activity['pricing']) => void;
  onSaveActivity?: (act: Activity) => Promise<Activity> | void;
  onCancel?: () => void;
  onBackToHome?: () => void;
}

type DiscountMode = 'percentage' | 'fixed_price';

function clonePricing(pricing: CustomerAudiencePricing): CustomerAudiencePricing {
  return {
    egyptianB2C: { ...pricing.egyptianB2C },
    foreignerB2C: { ...pricing.foreignerB2C },
    egyptianB2B: { ...pricing.egyptianB2B },
    foreignerB2B: { ...pricing.foreignerB2B }
  };
}

export const DiscountsManager: React.FC<DiscountsManagerProps> = ({
  activities,
  onUpdateActivityPricing,
  onSaveActivity,
  onCancel,
  onBackToHome
}) => {
  const [selectedActivityId, setSelectedActivityId] = useState<string>(activities[0]?.id || '');
  const [discountMode, setDiscountMode] = useState<DiscountMode>('percentage');

  // Percentage mode (3 independent currencies)
  const [discountPercentEGP, setDiscountPercentEGP] = useState<number>(10);
  const [discountPercentUSD, setDiscountPercentUSD] = useState<number>(10);
  const [discountPercentEUR, setDiscountPercentEUR] = useState<number>(10);

  // Fixed direct client-facing price mode (3 independent currencies)
  const [fixedAdultEGP, setFixedAdultEGP] = useState<number>(0);
  const [fixedChildEGP, setFixedChildEGP] = useState<number>(0);
  const [fixedAdultUSD, setFixedAdultUSD] = useState<number>(0);
  const [fixedChildUSD, setFixedChildUSD] = useState<number>(0);
  const [fixedAdultEUR, setFixedAdultEUR] = useState<number>(0);
  const [fixedChildEUR, setFixedChildEUR] = useState<number>(0);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeActivity = activities.find((a) => a.id === selectedActivityId) || activities[0];
  const originalPricing = activeActivity?.preDiscountPricingBackup || activeActivity?.pricing;

  const baseAdultEGP = originalPricing?.egyptianB2C.adultEGP || 0;
  const baseAdultUSD =
    originalPricing?.foreignerB2C.adultUSD ??
    originalPricing?.foreignerB2C.adultEUR ??
    0;
  const baseChildUSD =
    originalPricing?.foreignerB2C.childUSD ??
    originalPricing?.foreignerB2C.childEUR ??
    0;
  const baseAdultEUR = originalPricing?.foreignerB2C.adultEUR || 0;

  useEffect(() => {
    if (!activeActivity) return;
    setFixedAdultEGP(activeActivity.pricing.egyptianB2C.adultEGP || 0);
    setFixedChildEGP(activeActivity.pricing.egyptianB2C.childEGP || 0);
    setFixedAdultUSD(
      activeActivity.pricing.foreignerB2C.adultUSD ??
        activeActivity.pricing.foreignerB2C.adultEUR ??
        0
    );
    setFixedChildUSD(
      activeActivity.pricing.foreignerB2C.childUSD ??
        activeActivity.pricing.foreignerB2C.childEUR ??
        0
    );
    setFixedAdultEUR(activeActivity.pricing.foreignerB2C.adultEUR || 0);
    setFixedChildEUR(activeActivity.pricing.foreignerB2C.childEUR || 0);
    if (activeActivity.discountAppliedMeta?.mode) {
      setDiscountMode(activeActivity.discountAppliedMeta.mode);
    }
  }, [activeActivity?.id]);

  const showNotice = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const buildUpdatedPricing = (): Activity['pricing'] | null => {
    if (!activeActivity || !originalPricing) return null;

    if (discountMode === 'percentage') {
      const calcDisc = (val: number, pct: number) =>
        Math.max(0, Math.round(val * (1 - pct / 100)));

      const origAdultUSD =
        originalPricing.foreignerB2C.adultUSD ?? originalPricing.foreignerB2C.adultEUR ?? 0;
      const origChildUSD =
        originalPricing.foreignerB2C.childUSD ?? originalPricing.foreignerB2C.childEUR ?? 0;

      return {
        ...originalPricing,
        egyptianB2C: {
          ...originalPricing.egyptianB2C,
          adultEGP: calcDisc(originalPricing.egyptianB2C.adultEGP, discountPercentEGP),
          childEGP: calcDisc(originalPricing.egyptianB2C.childEGP, discountPercentEGP),
          privateTotalEGP: originalPricing.egyptianB2C.privateTotalEGP
            ? calcDisc(originalPricing.egyptianB2C.privateTotalEGP, discountPercentEGP)
            : undefined
        },
        foreignerB2C: {
          ...originalPricing.foreignerB2C,
          adultEUR: calcDisc(originalPricing.foreignerB2C.adultEUR, discountPercentEUR),
          childEUR: calcDisc(originalPricing.foreignerB2C.childEUR, discountPercentEUR),
          privateTotalEUR: originalPricing.foreignerB2C.privateTotalEUR
            ? calcDisc(originalPricing.foreignerB2C.privateTotalEUR, discountPercentEUR)
            : undefined,
          adultUSD: calcDisc(origAdultUSD, discountPercentUSD),
          childUSD: calcDisc(origChildUSD, discountPercentUSD),
          privateTotalUSD: originalPricing.foreignerB2C.privateTotalUSD
            ? calcDisc(originalPricing.foreignerB2C.privateTotalUSD, discountPercentUSD)
            : undefined
        }
      };
    }

    // Fixed direct client price mode
    return {
      ...originalPricing,
      egyptianB2C: {
        ...originalPricing.egyptianB2C,
        adultEGP: Math.max(0, Number(fixedAdultEGP) || 0),
        childEGP: Math.max(0, Number(fixedChildEGP) || 0)
      },
      foreignerB2C: {
        ...originalPricing.foreignerB2C,
        adultEUR: Math.max(0, Number(fixedAdultEUR) || 0),
        childEUR: Math.max(0, Number(fixedChildEUR) || 0),
        adultUSD: Math.max(0, Number(fixedAdultUSD) || 0),
        childUSD: Math.max(0, Number(fixedChildUSD) || 0)
      }
    };
  };

  // حفظ وتطبيق التخفيض على النشاط مع الاحتفاظ بالسعر الأصلي للاسترجاع عند الإلغاء
  const handleSaveChanges = async () => {
    if (!activeActivity) return;
    const backup = activeActivity.preDiscountPricingBackup
      ? clonePricing(activeActivity.preDiscountPricingBackup)
      : clonePricing(activeActivity.pricing);
    const updatedPricing = buildUpdatedPricing();
    if (!updatedPricing) return;

    if (onSaveActivity) {
      await onSaveActivity({
        ...activeActivity,
        preDiscountPricingBackup: backup,
        pricing: updatedPricing,
        discountAppliedLock: false,
        discountAppliedMeta: {
          appliedAt: new Date().toISOString(),
          mode: discountMode
        }
      });
    } else {
      onUpdateActivityPricing(activeActivity.id, updatedPricing);
    }
    showNotice('تم حفظ تعديلات الأسعار والتخفيض بنجاح.');
  };

  // إلغاء العرض واسترجاع السعر إلى الأصل وإزالة أي تخفيض
  const handleCancelOfferAndRestoreOriginal = async () => {
    if (!activeActivity) return;
    const restoredPricing = activeActivity.preDiscountPricingBackup
      ? clonePricing(activeActivity.preDiscountPricingBackup)
      : clonePricing(activeActivity.pricing);

    if (onSaveActivity) {
      await onSaveActivity({
        ...activeActivity,
        pricing: restoredPricing,
        preDiscountPricingBackup: undefined,
        seasonalDiscounts: [],
        discountAppliedLock: false,
        discountAppliedMeta: undefined
      });
    } else {
      onUpdateActivityPricing(activeActivity.id, restoredPricing);
    }

    setDiscountPercentEGP(0);
    setDiscountPercentUSD(0);
    setDiscountPercentEUR(0);
    setFixedAdultEGP(restoredPricing.egyptianB2C.adultEGP || 0);
    setFixedChildEGP(restoredPricing.egyptianB2C.childEGP || 0);
    setFixedAdultUSD(
      restoredPricing.foreignerB2C.adultUSD ?? restoredPricing.foreignerB2C.adultEUR ?? 0
    );
    setFixedChildUSD(
      restoredPricing.foreignerB2C.childUSD ?? restoredPricing.foreignerB2C.childEUR ?? 0
    );
    setFixedAdultEUR(restoredPricing.foreignerB2C.adultEUR || 0);
    setFixedChildEUR(restoredPricing.foreignerB2C.childEUR || 0);
    showNotice('تم إلغاء العرض والتخفيض واسترجاع الأسعار الأصلية للنشاط بنجاح.');
  };

  const handleBackHome = () => {
    if (onBackToHome) {
      onBackToHome();
    } else {
      onCancel?.();
    }
  };

  const previewAdultEGP =
    discountMode === 'percentage'
      ? Math.max(0, Math.round(baseAdultEGP * (1 - discountPercentEGP / 100)))
      : fixedAdultEGP;

  const previewAdultUSD =
    discountMode === 'percentage'
      ? Math.max(0, Math.round(baseAdultUSD * (1 - discountPercentUSD / 100)))
      : fixedAdultUSD;

  const previewAdultEUR =
    discountMode === 'percentage'
      ? Math.max(0, Math.round(baseAdultEUR * (1 - discountPercentEUR / 100)))
      : fixedAdultEUR;

  const hasActiveDiscount = Boolean(
    activeActivity?.preDiscountPricingBackup ||
      (activeActivity?.seasonalDiscounts && activeActivity.seasonalDiscounts.length > 0) ||
      activeActivity?.discountAppliedMeta
  );

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base md:text-lg font-bold text-white flex items-center gap-2">
            <Tag className="w-5 h-5 text-rose-400" />
            <span>التخفيضات والأسعار (جنيه مصري · دولار أمريكي · يورو)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            اختر طريقة واحدة للتخفيض: إما نسبة مئوية (%) أو كتابة مبلغ معين (السعر النهائي للعميل) بالعملات الثلاث المستقلة. يمكنك إلغاء العرض في أي وقت لاسترجاع السعر الأصلي.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {toastMessage && (
            <div className="bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 px-3 py-1.5 rounded-lg text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}
          <button
            type="button"
            onClick={handleBackHome}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-xs rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4 text-cyan-400" />
            <span>رجوع</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Selection + Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity Picker List */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="text-xs font-bold text-white border-b border-slate-800 pb-2">
            اختر النشاط لتطبيق أو إلغاء التخفيض:
          </div>

          <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
            {activities.map((act) => {
              const isSelected = act.id === (activeActivity?.id || selectedActivityId);
              const actUsd = act.pricing.foreignerB2C.adultUSD ?? act.pricing.foreignerB2C.adultEUR ?? 0;
              const actHasDiscount = Boolean(
                act.preDiscountPricingBackup || (act.seasonalDiscounts && act.seasonalDiscounts.length > 0)
              );
              return (
                <div
                  key={act.id}
                  onClick={() => setSelectedActivityId(act.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-slate-800 border-cyan-500 ring-1 ring-cyan-500/30'
                      : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-white line-clamp-1">{act.name}</div>
                    {actHasDiscount && (
                      <span className="text-[10px] text-rose-300 font-bold shrink-0">
                        عرض مفعّل
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-cyan-400 mt-0.5">
                    {act.location.city} · {act.categoryPath.slice(-1)[0]}
                  </div>
                  <div className="flex flex-wrap justify-between items-center gap-1.5 text-[10px] font-mono text-slate-400 mt-2 pt-2 border-t border-slate-800/80">
                    <span className="text-emerald-300">{act.pricing.egyptianB2C.adultEGP} ج.م</span>
                    <span className="text-amber-300">${actUsd}</span>
                    <span className="text-cyan-300">€{act.pricing.foreignerB2C.adultEUR}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Activity Discount Calculator */}
        {activeActivity && (
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="border-b border-slate-800 pb-3 flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-[11px] text-cyan-400 font-mono">النشاط المحدد:</span>
                <h3 className="text-lg font-bold text-white">{activeActivity.name}</h3>
                <p className="text-xs text-slate-400 mt-1">{activeActivity.description}</p>
              </div>
              {hasActiveDiscount && (
                <div className="text-xs text-emerald-300 font-semibold">
                  يوجد تخفيض حالي محفوظ — يمكنك التعديل أو الضغط على «إلغاء» لاسترجاع السعر الأصلي
                </div>
              )}
            </div>

            {/* Two Mutually Exclusive Blocks: Percentage OR Fixed Price */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Block 1: Percentage % */}
              <div
                onClick={() => setDiscountMode('percentage')}
                className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-4 ${
                  discountMode === 'percentage'
                    ? 'bg-slate-950 border-cyan-500 ring-1 ring-cyan-500/40'
                    : 'bg-slate-950/40 border-slate-800 opacity-65 hover:opacity-90'
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="discountMode"
                      checked={discountMode === 'percentage'}
                      onChange={() => setDiscountMode('percentage')}
                      className="accent-cyan-500"
                    />
                    <Percent className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-bold text-white">البلوك الأول: التخفيض بنسبة مئوية (%)</span>
                  </div>
                </div>

                <div className={`space-y-3 ${discountMode !== 'percentage' ? 'pointer-events-none' : ''}`}>
                  {/* EGP % */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-emerald-300 font-semibold">نسبة الجنيه المصري (EGP):</span>
                      <span className="font-mono font-bold text-white">{discountPercentEGP}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={70}
                      step={1}
                      value={discountPercentEGP}
                      onChange={(e) => setDiscountPercentEGP(parseInt(e.target.value, 10) || 0)}
                      className="w-full accent-emerald-500"
                    />
                  </div>

                  {/* USD % */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-amber-300 font-semibold">نسبة الدولار الأمريكي (USD $):</span>
                      <span className="font-mono font-bold text-white">{discountPercentUSD}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={70}
                      step={1}
                      value={discountPercentUSD}
                      onChange={(e) => setDiscountPercentUSD(parseInt(e.target.value, 10) || 0)}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  {/* EUR % */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-cyan-300 font-semibold">نسبة اليورو (EUR €):</span>
                      <span className="font-mono font-bold text-white">{discountPercentEUR}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={70}
                      step={1}
                      value={discountPercentEUR}
                      onChange={(e) => setDiscountPercentEUR(parseInt(e.target.value, 10) || 0)}
                      className="w-full accent-cyan-500"
                    />
                  </div>
                </div>
              </div>

              {/* Block 2: Fixed Direct Client Price */}
              <div
                onClick={() => setDiscountMode('fixed_price')}
                className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-4 ${
                  discountMode === 'fixed_price'
                    ? 'bg-slate-950 border-emerald-500 ring-1 ring-emerald-500/40'
                    : 'bg-slate-950/40 border-slate-800 opacity-65 hover:opacity-90'
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="discountMode"
                      checked={discountMode === 'fixed_price'}
                      onChange={() => setDiscountMode('fixed_price')}
                      className="accent-emerald-500"
                    />
                    <Coins className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white">البلوك الثاني: مبلغ معين (سعر العميل المباشر)</span>
                  </div>
                </div>

                <div className={`space-y-2.5 text-xs ${discountMode !== 'fixed_price' ? 'pointer-events-none' : ''}`}>
                  {/* EGP */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-emerald-300 mb-1">بالغ (جنيه مصري)</label>
                      <input
                        type="number"
                        min={0}
                        value={fixedAdultEGP}
                        onChange={(e) => setFixedAdultEGP(Number(e.target.value) || 0)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-emerald-300/80 mb-1">طفل (جنيه مصري)</label>
                      <input
                        type="number"
                        min={0}
                        value={fixedChildEGP}
                        onChange={(e) => setFixedChildEGP(Number(e.target.value) || 0)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                      />
                    </div>
                  </div>

                  {/* USD */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-amber-300 mb-1">بالغ (دولار $)</label>
                      <input
                        type="number"
                        min={0}
                        value={fixedAdultUSD}
                        onChange={(e) => setFixedAdultUSD(Number(e.target.value) || 0)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-amber-300/80 mb-1">طفل (دولار $)</label>
                      <input
                        type="number"
                        min={0}
                        value={fixedChildUSD}
                        onChange={(e) => setFixedChildUSD(Number(e.target.value) || 0)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                      />
                    </div>
                  </div>

                  {/* EUR */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-cyan-300 mb-1">بالغ (يورو €)</label>
                      <input
                        type="number"
                        min={0}
                        value={fixedAdultEUR}
                        onChange={(e) => setFixedAdultEUR(Number(e.target.value) || 0)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-cyan-300/80 mb-1">طفل (يورو €)</label>
                      <input
                        type="number"
                        min={0}
                        value={fixedChildEUR}
                        onChange={(e) => setFixedChildEUR(Number(e.target.value) || 0)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Pricing Comparison (Original vs New across 3 currencies) */}
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
              <span className="text-xs font-bold text-white block">
                معاينة السعر النهائي الذي سيظهر للعميل بالعملات الثلاث (للفرد البالغ):
              </span>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                  <span className="text-[11px] text-slate-400 font-tajawal block">الجنيه المصري (EGP):</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 line-through">
                      {baseAdultEGP} ج.م
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                    <span className="text-base font-bold text-emerald-400">{previewAdultEGP} ج.م</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                  <span className="text-[11px] text-slate-400 font-tajawal block">الدولار الأمريكي (USD $):</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 line-through">${baseAdultUSD}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                    <span className="text-base font-bold text-amber-300">${previewAdultUSD}</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                  <span className="text-[11px] text-slate-400 font-tajawal block">اليورو (EUR €):</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 line-through">
                      €{baseAdultEUR}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                    <span className="text-base font-bold text-cyan-300">€{previewAdultEUR}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons: إلغاء (استرجاع الأصل), رجوع (للصفحة الرئيسية), حفظ */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelOfferAndRestoreOriginal}
                  className="px-4 py-2.5 bg-rose-950/70 hover:bg-rose-900 border border-rose-700/50 text-rose-200 font-bold text-xs rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>إلغاء</span>
                </button>

                <button
                  type="button"
                  onClick={handleBackHome}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  <span>رجوع</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveChanges}
                className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>حفظ</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
